import http from 'node:http';
import crypto from 'node:crypto';
import { loadEnv } from './env.mjs';
import {
  db,
  hashPassword,
  verifyPassword,
  createSession,
  getSessionUser,
  deleteSession,
  getUserConnectedAccounts,
  upsertConnectedAccount,
  sanitizeAccountRow,
  upsertOAuthApp,
} from './db.mjs';
import {
  PLATFORMS,
  getOrigin,
  getProviderConfigs,
  buildOAuthAuthorizeUrl,
  exchangeOAuthCode,
  fetchAccountWithToken,
  fetchPublicYouTubeChannel,
} from './providers.mjs';

loadEnv();

const PORT = Number(process.env.API_PORT || 3001);

function parseCookies(req) {
  const raw = req.headers.cookie || '';
  const map = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    map[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return map;
}

function sendJson(res, status, data, headers = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(JSON.stringify(data));
}

function redirect(res, location, headers = {}) {
  res.writeHead(302, { Location: location, ...headers });
  res.end();
}

async function readJsonBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1_000_000) throw new Error('Payload too large');
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString('utf8').trim();
  return text ? JSON.parse(text) : {};
}

function setSessionCookie(token, expiresAt) {
  const maxAge = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
  return `hp_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost:3001'}`);
    const pathname = url.pathname;
    const method = (req.method || 'GET').toUpperCase();
    const cookies = parseCookies(req);
    const sessionToken = cookies.hp_session || '';
    let currentUser = getSessionUser(sessionToken);

    // Also accept verified Supabase Auth Bearer sessions seamlessly
    if (!currentUser && req.headers.authorization?.startsWith('Bearer ')) {
      const sbToken = req.headers.authorization.slice(7).trim();
      const sbUrl = String(process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || req.headers['x-supabase-url'] || '').trim().replace(/\/$/, '');
      const sbKey = String(process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || req.headers['x-supabase-anon-key'] || '').trim();
      if (sbToken && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(sbUrl) && sbKey) {
        try {
          const sbRes = await fetch(`${sbUrl}/auth/v1/user`, {
            headers: { Authorization: `Bearer ${sbToken}`, apikey: sbKey },
          });
          if (sbRes.ok) {
            const sbUser = await sbRes.json();
            const sbEmail = String(sbUser?.email || '').trim().toLowerCase();
            if (sbEmail) {
              let row = db.prepare('SELECT id, name, email FROM users WHERE email = ?').get(sbEmail);
              if (!row) {
                const sbName = String(sbUser?.user_metadata?.full_name || sbUser?.user_metadata?.name || sbEmail.split('@')[0]);
                const info = db
                  .prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
                  .run(sbName, sbEmail, `supabase:${crypto.randomUUID()}`);
                row = { id: Number(info.lastInsertRowid), name: sbName, email: sbEmail };
              }
              currentUser = row;
            }
          }
        } catch {
          // ignore invalid supabase verification
        }
      }
    }

    if (pathname === '/api/health' && method === 'GET') {
      return sendJson(res, 200, { ok: true, time: new Date().toISOString() });
    }

    // ---------- AUTH ----------
    if (pathname === '/api/auth/signup' && method === 'POST') {
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim() || String(body.email || '').split('@')[0];
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      if (!email || !email.includes('@')) {
        return sendJson(res, 400, { error: 'Please enter a valid email address.' });
      }
      if (password.length < 6) {
        return sendJson(res, 400, { error: 'Password must be at least 6 characters.' });
      }

      const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
      if (existing) {
        return sendJson(res, 409, { error: 'An account with this email already exists. Please Log In instead.' });
      }

      const passHash = hashPassword(password);
      const info = db
        .prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
        .run(name, email, passHash);
      const userId = Number(info.lastInsertRowid);
      const session = createSession(userId);

      return sendJson(
        res,
        201,
        {
          user: { id: userId, name, email },
          accounts: [],
        },
        { 'Set-Cookie': setSessionCookie(session.token, session.expiresAt) }
      );
    }

    if (pathname === '/api/auth/login' && method === 'POST') {
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
      if (!row || !verifyPassword(password, row.password_hash)) {
        return sendJson(res, 401, { error: 'Invalid email or password.' });
      }

      const session = createSession(row.id);
      const accounts = getUserConnectedAccounts(row.id);

      return sendJson(
        res,
        200,
        {
          user: { id: row.id, name: row.name, email: row.email },
          accounts,
        },
        { 'Set-Cookie': setSessionCookie(session.token, session.expiresAt) }
      );
    }

    if (pathname === '/api/auth/logout' && method === 'POST') {
      deleteSession(sessionToken);
      return sendJson(
        res,
        200,
        { ok: true },
        { 'Set-Cookie': 'hp_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0' }
      );
    }

    if (pathname === '/api/auth/me' && method === 'GET') {
      if (!currentUser) {
        return sendJson(res, 200, { user: null, accounts: [] });
      }
      return sendJson(res, 200, {
        user: currentUser,
        accounts: getUserConnectedAccounts(currentUser.id),
      });
    }

    if (pathname === '/api/auth/supabase-sync' && method === 'POST') {
      if (!currentUser) {
        return sendJson(res, 401, { error: 'Valid Supabase session required.' });
      }
      const session = createSession(currentUser.id);
      return sendJson(
        res,
        200,
        { ok: true, user: currentUser },
        { 'Set-Cookie': setSessionCookie(session.token, session.expiresAt) }
      );
    }

    // ---------- PROVIDERS STATUS & CONFIGURE ----------
    if (pathname === '/api/providers/status' && method === 'GET') {
      return sendJson(res, 200, {
        providers: getProviderConfigs(getOrigin(req)),
      });
    }

    if (pathname === '/api/providers/configure' && method === 'POST') {
      if (!currentUser) {
        return sendJson(res, 401, { error: 'Please sign in first.' });
      }
      const body = await readJsonBody(req);
      const platform = String(body.platform || '').toLowerCase();
      const clientId = String(body.clientId || '').trim();
      const clientSecret = String(body.clientSecret || '').trim();
      if (!PLATFORMS.includes(platform)) {
        return sendJson(res, 400, { error: 'Unsupported platform.' });
      }
      if (!clientId || !clientSecret) {
        return sendJson(res, 400, { error: 'Both Client / App ID and Client / App Secret are required.' });
      }
      upsertOAuthApp(platform, clientId, clientSecret);
      return sendJson(res, 200, {
        providers: getProviderConfigs(getOrigin(req)),
      });
    }

    // ---------- OAUTH 2.0 START & CALLBACK ----------
    const oauthStartMatch = pathname.match(/^\/api\/oauth\/([a-z]+)\/start$/);
    if (oauthStartMatch && method === 'GET') {
      const platform = oauthStartMatch[1];
      if (!PLATFORMS.includes(platform)) {
        return sendJson(res, 404, { error: `Unknown platform: ${platform}` });
      }
      if (!currentUser) {
        return redirect(res, '/?tab=settings&oauth_error=Please+sign+in+first');
      }
      const origin = getOrigin(req);
      const cfg = getProviderConfigs(origin)[platform];
      if (!cfg?.oauthConfigured) {
        const msg = encodeURIComponent(
          `${cfg.label} OAuth requires ${cfg.envKeys.join(' & ')} in .env`
        );
        return redirect(res, `/?tab=settings&oauth_error=${msg}&platform=${platform}`);
      }

      const nonce = crypto.randomBytes(20).toString('hex');
      const needsHttpsLocalBridge =
        !cfg.redirectUri.startsWith(origin) && origin.startsWith('http://');
      const state = needsHttpsLocalBridge
        ? `hp_local|${platform}|${encodeURIComponent(origin)}|${nonce}`
        : nonce;
      const codeVerifier = crypto.randomBytes(32).toString('base64url');
      db.prepare(
        'INSERT INTO oauth_states (state, user_id, platform, code_verifier, created_at) VALUES (?, ?, ?, ?, ?)'
      ).run(state, currentUser.id, platform, codeVerifier, Date.now());

      const authUrl = buildOAuthAuthorizeUrl(platform, state, codeVerifier, origin);
      return redirect(res, authUrl);
    }

    const oauthCbMatch = pathname.match(/^\/api\/oauth\/([a-z]+)\/callback$/);
    if (oauthCbMatch && method === 'GET') {
      const platform = oauthCbMatch[1];
      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state');
      const errParam = url.searchParams.get('error_description') || url.searchParams.get('error');

      if (errParam) {
        return redirect(res, `/?tab=settings&oauth_error=${encodeURIComponent(errParam)}&platform=${platform}`);
      }
      if (!code || !state) {
        return redirect(res, `/?tab=settings&oauth_error=${encodeURIComponent('Missing OAuth code or state')}&platform=${platform}`);
      }

      const savedState = db.prepare('SELECT * FROM oauth_states WHERE state = ? AND platform = ?').get(state, platform);
      if (!savedState || Date.now() - savedState.created_at > 15 * 60 * 1000) {
        return redirect(res, `/?tab=settings&oauth_error=${encodeURIComponent('OAuth state expired. Please try again.')}&platform=${platform}`);
      }
      db.prepare('DELETE FROM oauth_states WHERE state = ?').run(state);

      try {
        const origin = getOrigin(req);
        const accessToken = await exchangeOAuthCode(platform, code, savedState.code_verifier, origin);
        const account = await fetchAccountWithToken(platform, accessToken);
        upsertConnectedAccount(savedState.user_id, account);
        return redirect(res, `/?tab=dashboard&connected=${platform}`);
      } catch (err) {
        return redirect(
          res,
          `/?tab=settings&oauth_error=${encodeURIComponent(err.message || 'OAuth failed')}&platform=${platform}`
        );
      }
    }

    // ---------- PROTECTED ACCOUNT ROUTES ----------
    if (!currentUser && pathname.startsWith('/api/accounts')) {
      return sendJson(res, 401, { error: 'Please log in or sign up first.' });
    }

    // Connect with a real OAuth Access Token (verifies directly against Instagram/Facebook/YouTube/TikTok/X/LinkedIn/Pinterest API)
    if (pathname === '/api/accounts/connect-token' && method === 'POST') {
      const body = await readJsonBody(req);
      const platform = String(body.platform || '').toLowerCase();
      const accessToken = String(body.accessToken || '').trim();
      if (!PLATFORMS.includes(platform)) {
        return sendJson(res, 400, { error: 'Unsupported platform.' });
      }
      if (!accessToken) {
        return sendJson(res, 400, { error: 'Please paste a valid OAuth Access Token.' });
      }

      try {
        const account = await fetchAccountWithToken(platform, accessToken);
        upsertConnectedAccount(currentUser.id, account);
        const saved = db
          .prepare('SELECT * FROM connected_accounts WHERE user_id = ? AND platform = ?')
          .get(currentUser.id, platform);
        return sendJson(res, 200, { account: sanitizeAccountRow(saved) });
      } catch (err) {
        return sendJson(res, 400, { error: err.message || 'Failed to verify token with platform API.' });
      }
    }

    // Connect via real public API lookup (currently supported live for YouTube; other platforms require OAuth)
    if (pathname === '/api/accounts/connect-public' && method === 'POST') {
      const body = await readJsonBody(req);
      const platform = String(body.platform || '').toLowerCase();
      const handle = String(body.handle || '').trim();
      if (!PLATFORMS.includes(platform)) {
        return sendJson(res, 400, { error: 'Unsupported platform.' });
      }
      if (!handle) {
        return sendJson(res, 400, { error: 'Please enter a handle or channel username.' });
      }

      if (platform === 'youtube') {
        try {
          const account = await fetchPublicYouTubeChannel(handle);
          upsertConnectedAccount(currentUser.id, account);
          const saved = db
            .prepare('SELECT * FROM connected_accounts WHERE user_id = ? AND platform = ?')
            .get(currentUser.id, platform);
          return sendJson(res, 200, { account: sanitizeAccountRow(saved) });
        } catch (err) {
          return sendJson(res, 422, { error: err.message || 'Could not fetch YouTube channel.' });
        }
      }

      const cfg = getProviderConfigs(getOrigin(req))[platform];
      return sendJson(res, 422, {
        requiresOAuth: true,
        error: `${cfg.label} does not allow unauthenticated public follower/post queries without an official API token. Connect via ${cfg.label} OAuth 2.0 (requires ${cfg.envKeys.join(' & ')} in .env) or paste an official Access Token.`,
      });
    }

    // Refresh real live stats for an already-connected account
    const refreshMatch = pathname.match(/^\/api\/accounts\/([a-z]+)\/refresh$/);
    if (refreshMatch && method === 'POST') {
      const platform = refreshMatch[1];
      const existing = db
        .prepare('SELECT * FROM connected_accounts WHERE user_id = ? AND platform = ?')
        .get(currentUser.id, platform);
      if (!existing) {
        return sendJson(res, 404, { error: 'Account not connected.' });
      }

      try {
        let updated;
        if (existing.access_token) {
          updated = await fetchAccountWithToken(platform, existing.access_token);
        } else if (platform === 'youtube') {
          updated = await fetchPublicYouTubeChannel(existing.handle);
        } else {
          return sendJson(res, 422, { error: 'No OAuth token stored for live refresh.' });
        }
        upsertConnectedAccount(currentUser.id, updated);
        const saved = db
          .prepare('SELECT * FROM connected_accounts WHERE user_id = ? AND platform = ?')
          .get(currentUser.id, platform);
        return sendJson(res, 200, { account: sanitizeAccountRow(saved) });
      } catch (err) {
        return sendJson(res, 400, { error: err.message || 'Refresh failed.' });
      }
    }

    // Disconnect an account
    const deleteMatch = pathname.match(/^\/api\/accounts\/([a-z]+)$/);
    if (deleteMatch && method === 'DELETE') {
      const platform = deleteMatch[1];
      db.prepare('DELETE FROM connected_accounts WHERE user_id = ? AND platform = ?').run(currentUser.id, platform);
      return sendJson(res, 200, { ok: true, accounts: getUserConnectedAccounts(currentUser.id) });
    }

    return sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    console.error('[API ERROR]', err);
    return sendJson(res, 500, { error: err.message || 'Internal server error' });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Hiveposters API server listening on http://127.0.0.1:${PORT}`);
});
