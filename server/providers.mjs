import crypto from 'node:crypto';
import { getSavedOAuthApp } from './db.mjs';

export const PLATFORMS = [
  'instagram',
  'youtube',
  'facebook',
  'twitter',
  'threads',
  'tiktok',
  'linkedin',
  'pinterest',
];

const ENV_CRED_MAP = {
  instagram: ['INSTAGRAM_APP_ID', 'INSTAGRAM_APP_SECRET'],
  facebook: ['META_APP_ID', 'META_APP_SECRET'],
  threads: ['THREADS_APP_ID', 'THREADS_APP_SECRET'],
  youtube: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
  tiktok: ['TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET'],
  twitter: ['X_CLIENT_ID', 'X_CLIENT_SECRET'],
  linkedin: ['LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET'],
  pinterest: ['PINTEREST_APP_ID', 'PINTEREST_APP_SECRET'],
};

export function getOAuthCredentials(platform) {
  const saved = getSavedOAuthApp(platform);
  if (saved?.clientId && saved?.clientSecret) {
    return {
      clientId: saved.clientId,
      clientSecret: saved.clientSecret,
      instagramLogin: platform === 'instagram',
    };
  }
  const [idKey, secretKey] = ENV_CRED_MAP[platform] || [];
  if (idKey && secretKey && process.env[idKey] && process.env[secretKey]) {
    return {
      clientId: process.env[idKey].trim(),
      clientSecret: process.env[secretKey].trim(),
      instagramLogin: platform === 'instagram',
    };
  }
  if ((platform === 'instagram' || platform === 'threads') && process.env.META_APP_ID && process.env.META_APP_SECRET) {
    return {
      clientId: process.env.META_APP_ID.trim(),
      clientSecret: process.env.META_APP_SECRET.trim(),
      instagramLogin: false,
    };
  }
  return null;
}

export function formatCount(val) {
  if (val === undefined || val === null || val === '') return '0';
  if (typeof val === 'string' && /[KMB]/i.test(val)) return val.trim();
  const n = Number(String(val).replace(/,/g, ''));
  if (!Number.isFinite(n)) return String(val);
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return n.toLocaleString('en-US');
}

export function getOrigin(req) {
  if (process.env.APP_ORIGIN) return process.env.APP_ORIGIN.replace(/\/$/, '');
  const proto = req?.headers?.['x-forwarded-proto'] || 'http';
  const host = req?.headers?.['x-forwarded-host'] || req?.headers?.host || 'localhost:5173';
  return `${proto}://${host}`;
}

export function getMetaRedirectUri(origin, platform) {
  if (process.env.META_REDIRECT_URI?.trim()) {
    return process.env.META_REDIRECT_URI.trim();
  }
  if (origin.startsWith('https://')) {
    return `${origin}/api/oauth/${platform}/callback`;
  }
  return 'https://fhanidhammanikanta.github.io/oneclickstudio/';
}

export function getProviderConfigs(origin = 'http://localhost:5173') {
  return {
    instagram: {
      id: 'instagram',
      label: 'Instagram',
      oauthConfigured: Boolean(getOAuthCredentials('instagram')),
      envKeys: ['META_APP_ID', 'META_APP_SECRET'],
      redirectUri: getMetaRedirectUri(origin, 'instagram'),
      docsHint: 'Meta Developer App (Instagram API Unified / Facebook Login for Business)',
    },
    facebook: {
      id: 'facebook',
      label: 'Facebook',
      oauthConfigured: Boolean(getOAuthCredentials('facebook')),
      envKeys: ['META_APP_ID', 'META_APP_SECRET'],
      redirectUri: getMetaRedirectUri(origin, 'facebook'),
      docsHint: 'Meta Developer App (Facebook Login + Pages API)',
    },
    threads: {
      id: 'threads',
      label: 'Threads',
      oauthConfigured: Boolean(getOAuthCredentials('threads')),
      envKeys: ['META_APP_ID', 'META_APP_SECRET'],
      redirectUri: getMetaRedirectUri(origin, 'threads'),
      docsHint: 'Meta Developer App (Threads API)',
    },
    youtube: {
      id: 'youtube',
      label: 'YouTube',
      oauthConfigured: Boolean(getOAuthCredentials('youtube')),
      publicLookupSupported: true,
      envKeys: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'YOUTUBE_API_KEY'],
      redirectUri: `${origin}/api/oauth/youtube/callback`,
      docsHint: 'Google Cloud Console (YouTube Data API v3)',
    },
    tiktok: {
      id: 'tiktok',
      label: 'TikTok',
      oauthConfigured: Boolean(getOAuthCredentials('tiktok')),
      envKeys: ['TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET'],
      redirectUri: `${origin}/api/oauth/tiktok/callback`,
      docsHint: 'TikTok for Developers (Login Kit + Display API)',
    },
    twitter: {
      id: 'twitter',
      label: 'Twitter / X',
      oauthConfigured: Boolean(getOAuthCredentials('twitter')),
      envKeys: ['X_CLIENT_ID', 'X_CLIENT_SECRET'],
      redirectUri: `${origin}/api/oauth/twitter/callback`,
      docsHint: 'X Developer Portal (OAuth 2.0 PKCE)',
    },
    linkedin: {
      id: 'linkedin',
      label: 'LinkedIn',
      oauthConfigured: Boolean(getOAuthCredentials('linkedin')),
      envKeys: ['LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET'],
      redirectUri: `${origin}/api/oauth/linkedin/callback`,
      docsHint: 'LinkedIn Developer Portal (Sign In + Member/Org API)',
    },
    pinterest: {
      id: 'pinterest',
      label: 'Pinterest',
      oauthConfigured: Boolean(getOAuthCredentials('pinterest')),
      envKeys: ['PINTEREST_APP_ID', 'PINTEREST_APP_SECRET'],
      redirectUri: `${origin}/api/oauth/pinterest/callback`,
      docsHint: 'Pinterest Developers (v5 OAuth API)',
    },
  };
}

export function buildOAuthAuthorizeUrl(platform, state, codeVerifier, origin) {
  const cfg = getProviderConfigs(origin)[platform];
  const creds = getOAuthCredentials(platform);
  if (!cfg || !creds) {
    throw new Error(
      `${cfg?.label || platform} OAuth is not configured yet. Add ${cfg?.envKeys?.join(' & ')} to .env and restart the server.`
    );
  }
  const redirectUri = cfg.redirectUri;
  const codeChallenge = crypto
    .createHash('sha256')
    .update(codeVerifier)
    .digest('base64url');

  switch (platform) {
    case 'instagram': {
      if (creds.instagramLogin) {
        const p = new URLSearchParams({
          enable_fb_login: '0',
          force_authentication: '1',
          client_id: creds.clientId,
          redirect_uri: redirectUri,
          response_type: 'code',
          scope: 'instagram_business_basic,instagram_business_manage_insights',
          state,
        });
        return `https://www.instagram.com/oauth/authorize?${p}`;
      }
      const p = new URLSearchParams({
        client_id: creds.clientId,
        redirect_uri: redirectUri,
        state,
        response_type: 'code',
      });
      if (process.env.META_IG_CONFIG_ID?.trim()) {
        p.set('config_id', process.env.META_IG_CONFIG_ID.trim());
        p.set('override_default_response_type', 'true');
        p.set('prompt', 'login');
        return `https://www.facebook.com/dialog/oauth?${p}`;
      }
      p.set('scope', 'instagram_basic,pages_show_list,pages_read_engagement,instagram_manage_insights');
      return `https://www.facebook.com/v21.0/dialog/oauth?${p}`;
    }
    case 'facebook': {
      const p = new URLSearchParams({
        client_id: creds.clientId,
        redirect_uri: redirectUri,
        state,
        scope: 'public_profile,pages_show_list,pages_read_engagement',
        response_type: 'code',
      });
      return `https://www.facebook.com/v21.0/dialog/oauth?${p}`;
    }
    case 'threads': {
      const p = new URLSearchParams({
        client_id: creds.clientId,
        redirect_uri: redirectUri,
        state,
        scope: 'threads_basic,threads_manage_insights',
        response_type: 'code',
      });
      return `https://threads.net/oauth/authorize?${p}`;
    }
    case 'youtube': {
      const p = new URLSearchParams({
        client_id: creds.clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'https://www.googleapis.com/auth/youtube.readonly',
        access_type: 'offline',
        prompt: 'consent',
        state,
      });
      return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
    }
    case 'tiktok': {
      const p = new URLSearchParams({
        client_key: creds.clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'user.info.basic,user.info.stats,video.list',
        state,
      });
      return `https://www.tiktok.com/v2/auth/authorize/?${p}`;
    }
    case 'twitter': {
      const p = new URLSearchParams({
        response_type: 'code',
        client_id: creds.clientId,
        redirect_uri: redirectUri,
        scope: 'tweet.read users.read offline.access',
        state,
        code_challenge: codeChallenge,
        code_challenge_method: 'S256',
      });
      return `https://twitter.com/i/oauth2/authorize?${p}`;
    }
    case 'linkedin': {
      const p = new URLSearchParams({
        response_type: 'code',
        client_id: creds.clientId,
        redirect_uri: redirectUri,
        state,
        scope: 'openid profile email',
      });
      return `https://www.linkedin.com/oauth/v2/authorization?${p}`;
    }
    case 'pinterest': {
      const p = new URLSearchParams({
        client_id: creds.clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'user_accounts:read,pins:read,boards:read',
        state,
      });
      return `https://www.pinterest.com/oauth/?${p}`;
    }
    default:
      throw new Error(`Unsupported OAuth platform: ${platform}`);
  }
}

export async function exchangeOAuthCode(platform, code, codeVerifier, origin) {
  const redirectUri = getProviderConfigs(origin)[platform].redirectUri;
  const creds = getOAuthCredentials(platform);
  if (!creds) throw new Error(`${platform} OAuth credentials are not configured.`);

  switch (platform) {
    case 'instagram': {
      if (creds.instagramLogin) {
        const body = new URLSearchParams({
          client_id: creds.clientId,
          client_secret: creds.clientSecret,
          grant_type: 'authorization_code',
          redirect_uri: redirectUri,
          code,
        });
        const r = await fetch('https://api.instagram.com/oauth/access_token', { method: 'POST', body });
        const d = await r.json();
        if (!r.ok || d.error_message || d.error || !d.access_token) {
          throw new Error(d.error_message || d.error?.message || 'Instagram OAuth did not return an access token');
        }
        return d.access_token;
      }
      const p = new URLSearchParams({
        client_id: creds.clientId,
        client_secret: creds.clientSecret,
        redirect_uri: redirectUri,
        code,
      });
      const r = await fetch(`https://graph.facebook.com/v21.0/oauth/access_token?${p}`);
      const d = await r.json();
      if (!r.ok || d.error || !d.access_token) {
        throw new Error(d.error?.message || 'Meta OAuth did not return a valid access token');
      }
      return d.access_token;
    }
    case 'facebook': {
      const p = new URLSearchParams({
        client_id: creds.clientId,
        client_secret: creds.clientSecret,
        redirect_uri: redirectUri,
        code,
      });
      const r = await fetch(`https://graph.facebook.com/v21.0/oauth/access_token?${p}`);
      const d = await r.json();
      if (!r.ok || d.error || !d.access_token) {
        throw new Error(d.error?.message || 'Facebook OAuth did not return a valid access token');
      }
      return d.access_token;
    }
    case 'threads': {
      const body = new URLSearchParams({
        client_id: creds.clientId,
        client_secret: creds.clientSecret,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
        code,
      });
      const r = await fetch('https://graph.threads.net/oauth/access_token', { method: 'POST', body });
      const d = await r.json();
      if (!r.ok || d.error) throw new Error(d.error?.message || 'Threads OAuth exchange failed');
      return d.access_token;
    }
    case 'youtube': {
      const body = new URLSearchParams({
        client_id: creds.clientId,
        client_secret: creds.clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
        code,
      });
      const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body });
      const d = await r.json();
      if (!r.ok || d.error) throw new Error(d.error_description || d.error || 'Google OAuth exchange failed');
      return d.access_token;
    }
    case 'tiktok': {
      const body = new URLSearchParams({
        client_key: creds.clientId,
        client_secret: creds.clientSecret,
        code,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
      });
      const r = await fetch('https://open.tiktokapis.com/v2/oauth/token/', { method: 'POST', body });
      const d = await r.json();
      if (!r.ok || d.error) throw new Error(d.error_description || d.error || 'TikTok OAuth exchange failed');
      return d.access_token;
    }
    case 'twitter': {
      const basic = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString('base64');
      const body = new URLSearchParams({
        code,
        grant_type: 'authorization_code',
        client_id: creds.clientId,
        redirect_uri: redirectUri,
        code_verifier: codeVerifier,
      });
      const r = await fetch('https://api.twitter.com/2/oauth2/token', {
        method: 'POST',
        headers: { Authorization: `Basic ${basic}`, 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      });
      const d = await r.json();
      if (!r.ok || d.error) throw new Error(d.error_description || d.error || 'X OAuth exchange failed');
      return d.access_token;
    }
    case 'linkedin': {
      const body = new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: creds.clientId,
        client_secret: creds.clientSecret,
        redirect_uri: redirectUri,
      });
      const r = await fetch('https://www.linkedin.com/oauth/v2/accessToken', { method: 'POST', body });
      const d = await r.json();
      if (!r.ok || d.error) throw new Error(d.error_description || d.error || 'LinkedIn OAuth exchange failed');
      return d.access_token;
    }
    case 'pinterest': {
      const basic = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString('base64');
      const body = new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
      });
      const r = await fetch('https://api.pinterest.com/v5/oauth/token', {
        method: 'POST',
        headers: { Authorization: `Basic ${basic}`, 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      });
      const d = await r.json();
      if (!r.ok || d.error) throw new Error(d.message || d.error || 'Pinterest OAuth exchange failed');
      return d.access_token;
    }
    default:
      throw new Error(`Unsupported platform: ${platform}`);
  }
}

/**
 * Fetches REAL account metrics & recent posts from official APIs using an OAuth Access Token.
 */
export async function fetchAccountWithToken(platform, accessToken) {
  const token = String(accessToken || '').trim();
  if (!token) throw new Error('Access token is required.');

  switch (platform) {
    case 'instagram': {
      const formatIgAccount = async (igObj, mediaBaseUrl) => {
        const mediaRes = await fetch(
          `${mediaBaseUrl}/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count&limit=9&access_token=${encodeURIComponent(token)}`
        );
        const mediaJson = await mediaRes.json().catch(() => ({}));
        const recentPosts = (mediaJson?.data || []).map((m) => ({
          id: m.id,
          title: (m.caption || '').slice(0, 90) || 'Instagram Post',
          mediaType: m.media_type,
          thumbnailUrl: m.thumbnail_url || m.media_url || '',
          permalink: m.permalink || `https://instagram.com/${igObj.username}`,
          likes: m.like_count ?? 0,
          comments: m.comments_count ?? 0,
          timestamp: m.timestamp || '',
        }));
        const avgLikes = recentPosts.length
          ? recentPosts.reduce((s, p) => s + (p.likes || 0) + (p.comments || 0), 0) / recentPosts.length
          : 0;
        const engRate = igObj.followers_count ? `${((avgLikes / igObj.followers_count) * 100).toFixed(1)}%` : '—';
        return {
          platform: 'instagram',
          handle: igObj.username,
          displayName: igObj.name || igObj.username,
          avatarUrl: igObj.profile_picture_url || '',
          bio: igObj.biography || '',
          followers: formatCount(igObj.followers_count ?? 0),
          following: formatCount(igObj.follows_count ?? 0),
          postsCount: formatCount(igObj.media_count ?? 0),
          engagementRate: engRate,
          accountType: igObj.account_type || 'Instagram Business / Creator',
          accountUrl: `https://instagram.com/${igObj.username}`,
          verified: true,
          sourceType: 'oauth',
          recentPosts,
          accessToken: token,
        };
      };

      // 0. If direct Instagram Login token (starts with IGA...), query graph.instagram.com directly
      if (token.startsWith('IGA')) {
        const igRes = await fetch(
          `https://graph.instagram.com/v21.0/me?fields=id,username,name,account_type,profile_picture_url,followers_count,follows_count,media_count,biography&access_token=${encodeURIComponent(token)}`
        );
        const igData = await igRes.json();
        if (!igRes.ok || igData.error) {
          throw new Error(igData.error?.message || 'Instagram Login Graph API rejected the token.');
        }
        return formatIgAccount(igData, 'https://graph.instagram.com/v21.0/me');
      }

      // 1. Facebook Pages -> linked instagram_business_account
      const pagesRes = await fetch(
        `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,instagram_business_account{id,username,name,profile_picture_url,followers_count,follows_count,media_count,biography}&access_token=${encodeURIComponent(token)}`
      );
      const pagesData = await pagesRes.json().catch(() => ({}));
      const igBiz = pagesData?.data?.find((p) => p.instagram_business_account)?.instagram_business_account;
      if (igBiz) {
        return formatIgAccount(igBiz, `https://graph.facebook.com/v21.0/${igBiz.id}`);
      }

      // 2. Inspect Business Login granular_scopes target_ids (finds Instagram Pro ID selected in Meta popup even without a linked Page)
      const metaCreds = getOAuthCredentials('facebook') || getOAuthCredentials('instagram');
      let targetIgId = '';
      let grantedScopesInfo = '';
      if (metaCreds?.clientId && metaCreds?.clientSecret) {
        const appToken = `${metaCreds.clientId}|${metaCreds.clientSecret}`;
        const dbgRes = await fetch(
          `https://graph.facebook.com/v21.0/debug_token?input_token=${encodeURIComponent(token)}&access_token=${encodeURIComponent(appToken)}`
        );
        const dbgData = await dbgRes.json().catch(() => ({}));
        const granular = dbgData?.data?.granular_scopes || [];
        grantedScopesInfo = granular.map((g) => `${g.scope}(${(g.target_ids || []).length})`).join(', ');
        for (const g of granular) {
          if (g.scope?.includes('instagram') && Array.isArray(g.target_ids) && g.target_ids.length > 0) {
            targetIgId = String(g.target_ids[0]);
            break;
          }
        }
      }

      if (targetIgId) {
        const targetRes = await fetch(
          `https://graph.facebook.com/v21.0/${targetIgId}?fields=id,username,name,profile_picture_url,followers_count,follows_count,media_count,biography&access_token=${encodeURIComponent(token)}`
        );
        const targetObj = await targetRes.json().catch(() => ({}));
        if (targetRes.ok && targetObj?.username) {
          return formatIgAccount(targetObj, `https://graph.facebook.com/v21.0/${targetIgId}`);
        }
      }

      // 3. Meta Business Portfolio -> owned_instagram_accounts
      const bizRes = await fetch(
        `https://graph.facebook.com/v21.0/me/businesses?fields=id,name,owned_instagram_accounts{id,username,name,profile_picture_url,followers_count,follows_count,media_count,biography}&access_token=${encodeURIComponent(token)}`
      );
      const bizData = await bizRes.json().catch(() => ({}));
      const ownedIg = bizData?.data?.find((b) => b.owned_instagram_accounts?.data?.length)?.owned_instagram_accounts?.data?.[0];
      if (ownedIg) {
        return formatIgAccount(ownedIg, `https://graph.facebook.com/v21.0/${ownedIg.id}`);
      }

      // 4. Last fallback for unknown token formats (never send EAA Facebook tokens to graph.instagram.com)
      if (!token.startsWith('EAA')) {
        const igRes = await fetch(
          `https://graph.instagram.com/v21.0/me?fields=id,username,name,account_type,profile_picture_url,followers_count,follows_count,media_count,biography&access_token=${encodeURIComponent(token)}`
        );
        const igData = await igRes.json();
        if (igRes.ok && !igData.error) {
          return formatIgAccount(igData, 'https://graph.instagram.com/v21.0/me');
        }
      }

      throw new Error(
        `Meta authorized the login, but no Instagram Business/Creator account was accessible (${grantedScopesInfo || 'no instagram target_ids'}). Make sure your Instagram Business/Creator account is linked to a Facebook Page or selected in the Meta asset popup.`
      );
    }

    case 'facebook': {
      const r = await fetch(
        `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,username,about,fan_count,followers_count,picture{url},posts.limit(6){message,full_picture,permalink_url,created_time}&access_token=${encodeURIComponent(token)}`
      );
      const d = await r.json().catch(() => ({}));
      let page = r.ok && !d.error ? d.data?.[0] : null;
      if (!page) {
        const meRes = await fetch(`https://graph.facebook.com/v21.0/me?fields=id,name,picture{url}&access_token=${encodeURIComponent(token)}`);
        const me = await meRes.json().catch(() => ({}));
        if (!meRes.ok || me.error) {
          throw new Error(d.error?.message || me.error?.message || 'Facebook Graph API rejected the token.');
        }
        return {
          platform: 'facebook',
          handle: me.id,
          displayName: me.name,
          avatarUrl: me.picture?.data?.url || '',
          bio: 'Personal Facebook Profile (Link a Facebook Page for fan & post metrics)',
          followers: '0',
          following: '0',
          postsCount: '0',
          accountType: 'Personal Profile',
          accountUrl: `https://facebook.com/${me.id}`,
          verified: true,
          sourceType: 'oauth',
          recentPosts: [],
          accessToken: token,
        };
      }
      const recentPosts = (page.posts?.data || []).map((p) => ({
        id: p.id,
        title: (p.message || 'Facebook Post').slice(0, 90),
        thumbnailUrl: p.full_picture || '',
        permalink: p.permalink_url || `https://facebook.com/${page.id}`,
        timestamp: p.created_time || '',
      }));
      return {
        platform: 'facebook',
        handle: page.username || page.id,
        displayName: page.name,
        avatarUrl: page.picture?.data?.url || '',
        bio: page.about || '',
        followers: formatCount(page.followers_count ?? page.fan_count ?? 0),
        following: '0',
        postsCount: formatCount(recentPosts.length),
        accountType: 'Facebook Page',
        accountUrl: `https://facebook.com/${page.username || page.id}`,
        verified: true,
        sourceType: 'oauth',
        recentPosts,
        accessToken: token,
      };
    }

    case 'threads': {
      const r = await fetch(
        `https://graph.threads.net/v1.0/me?fields=id,username,name,threads_profile_picture_url,threads_biography&access_token=${encodeURIComponent(token)}`
      );
      const d = await r.json();
      if (!r.ok || d.error) throw new Error(d.error?.message || 'Threads API rejected the token.');
      const tRes = await fetch(
        `https://graph.threads.net/v1.0/me/threads?fields=id,text,media_url,permalink,timestamp&limit=9&access_token=${encodeURIComponent(token)}`
      );
      const tJson = await tRes.json();
      const recentPosts = (tJson?.data || []).map((p) => ({
        id: p.id,
        title: (p.text || 'Threads Post').slice(0, 90),
        thumbnailUrl: p.media_url || '',
        permalink: p.permalink || `https://threads.net/@${d.username}`,
        timestamp: p.timestamp || '',
      }));
      return {
        platform: 'threads',
        handle: d.username,
        displayName: d.name || d.username,
        avatarUrl: d.threads_profile_picture_url || '',
        bio: d.threads_biography || '',
        followers: 'Connected',
        following: '—',
        postsCount: formatCount(recentPosts.length),
        accountType: 'Threads Profile',
        accountUrl: `https://threads.net/@${d.username}`,
        verified: true,
        sourceType: 'oauth',
        recentPosts,
        accessToken: token,
      };
    }

    case 'youtube': {
      const r = await fetch(
        'https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&mine=true',
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const d = await r.json();
      if (!r.ok || d.error) throw new Error(d.error?.message || 'YouTube API rejected the token.');
      const ch = d.items?.[0];
      if (!ch) throw new Error('No YouTube channel found on this Google account.');
      const handle = (ch.snippet?.customUrl || ch.id).replace(/^@/, '');
      const uploadsId = ch.contentDetails?.relatedPlaylists?.uploads;
      let recentPosts = [];
      if (uploadsId) {
        const plRes = await fetch(
          `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=9&playlistId=${encodeURIComponent(uploadsId)}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const plJson = await plRes.json();
        recentPosts = (plJson?.items || []).map((it) => ({
          id: it.snippet?.resourceId?.videoId || it.id,
          title: it.snippet?.title || 'YouTube Video',
          thumbnailUrl: it.snippet?.thumbnails?.medium?.url || it.snippet?.thumbnails?.default?.url || '',
          permalink: `https://youtube.com/watch?v=${it.snippet?.resourceId?.videoId || ''}`,
          timestamp: it.snippet?.publishedAt || '',
        }));
      }
      return {
        platform: 'youtube',
        handle,
        displayName: ch.snippet?.title || handle,
        avatarUrl: ch.snippet?.thumbnails?.high?.url || ch.snippet?.thumbnails?.default?.url || '',
        bio: ch.snippet?.description || '',
        followers: formatCount(ch.statistics?.subscriberCount ?? 0),
        following: formatCount(ch.statistics?.viewCount ?? 0),
        postsCount: formatCount(ch.statistics?.videoCount ?? 0),
        viewsCount: formatCount(ch.statistics?.viewCount ?? 0),
        accountType: 'YouTube Channel',
        accountUrl: `https://youtube.com/@${handle}`,
        verified: true,
        sourceType: 'oauth',
        recentPosts,
        accessToken: token,
      };
    }

    case 'tiktok': {
      const r = await fetch(
        'https://open.tiktokapis.com/v2/user/info/?fields=open_id,union_id,avatar_url,display_name,bio_description,profile_deep_link,is_verified,follower_count,following_count,likes_count,video_count',
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const d = await r.json();
      if (!r.ok || d.error?.code !== 'ok') {
        throw new Error(d.error?.message || 'TikTok API rejected the token.');
      }
      const u = d.data?.user || {};
      return {
        platform: 'tiktok',
        handle: u.display_name || u.open_id || 'tiktok_user',
        displayName: u.display_name || 'TikTok Creator',
        avatarUrl: u.avatar_url || '',
        bio: u.bio_description || '',
        followers: formatCount(u.follower_count ?? 0),
        following: formatCount(u.following_count ?? 0),
        postsCount: formatCount(u.video_count ?? 0),
        viewsCount: formatCount(u.likes_count ?? 0),
        accountType: 'TikTok Creator',
        accountUrl: u.profile_deep_link || 'https://www.tiktok.com',
        verified: Boolean(u.is_verified),
        sourceType: 'oauth',
        recentPosts: [],
        accessToken: token,
      };
    }

    case 'twitter': {
      const r = await fetch(
        'https://api.twitter.com/2/users/me?user.fields=profile_image_url,description,public_metrics,verified',
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const d = await r.json();
      if (!r.ok || d.errors || !d.data) {
        throw new Error(d.detail || d.errors?.[0]?.message || 'X API rejected the token.');
      }
      const u = d.data;
      const m = u.public_metrics || {};
      return {
        platform: 'twitter',
        handle: u.username,
        displayName: u.name || u.username,
        avatarUrl: u.profile_image_url || '',
        bio: u.description || '',
        followers: formatCount(m.followers_count ?? 0),
        following: formatCount(m.following_count ?? 0),
        postsCount: formatCount(m.tweet_count ?? 0),
        accountType: 'X Account',
        accountUrl: `https://x.com/${u.username}`,
        verified: Boolean(u.verified),
        sourceType: 'oauth',
        recentPosts: [],
        accessToken: token,
      };
    }

    case 'linkedin': {
      const r = await fetch('https://api.linkedin.com/v2/userinfo', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const d = await r.json();
      if (!r.ok || d.error) throw new Error(d.message || d.error_description || 'LinkedIn API rejected the token.');
      return {
        platform: 'linkedin',
        handle: (d.name || d.sub || 'linkedin_user').toLowerCase().replace(/\s+/g, '-'),
        displayName: d.name || 'LinkedIn Member',
        avatarUrl: d.picture || '',
        bio: d.email || 'Connected LinkedIn Profile',
        followers: 'Connected',
        following: '—',
        postsCount: '—',
        accountType: 'LinkedIn Member',
        accountUrl: 'https://www.linkedin.com',
        verified: true,
        sourceType: 'oauth',
        recentPosts: [],
        accessToken: token,
      };
    }

    case 'pinterest': {
      const r = await fetch('https://api.pinterest.com/v5/user_account', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const d = await r.json();
      if (!r.ok || d.code) throw new Error(d.message || 'Pinterest API rejected the token.');
      return {
        platform: 'pinterest',
        handle: d.username,
        displayName: d.business_name || d.username,
        avatarUrl: d.profile_image || '',
        bio: d.about || '',
        followers: formatCount(d.follower_count ?? 0),
        following: formatCount(d.following_count ?? 0),
        postsCount: formatCount(d.pin_count ?? 0),
        viewsCount: formatCount(d.monthly_views ?? 0),
        accountType: d.account_type || 'Pinterest Business',
        accountUrl: `https://pinterest.com/${d.username}`,
        verified: true,
        sourceType: 'oauth',
        recentPosts: [],
        accessToken: token,
      };
    }

    default:
      throw new Error(`Unsupported platform: ${platform}`);
  }
}

/**
 * Fetches REAL public YouTube channel metrics + recent videos (via YouTube Data API v3 or live channel page).
 */
export async function fetchPublicYouTubeChannel(rawHandle) {
  const clean = String(rawHandle || '').trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?youtube\.com\/@?/i, '').split(/[/?#]/)[0];
  if (!clean) throw new Error('Please enter a valid YouTube handle.');

  // 1. Official YouTube Data API v3 if YOUTUBE_API_KEY is configured in .env
  const ytKey = process.env.YOUTUBE_API_KEY;
  if (ytKey) {
    const res = await fetch(
      `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&forHandle=${encodeURIComponent(clean)}&key=${encodeURIComponent(ytKey)}`
    );
    const json = await res.json();
    const ch = json?.items?.[0];
    if (ch) {
      const uploadsId = ch.contentDetails?.relatedPlaylists?.uploads;
      let recentPosts = [];
      if (uploadsId) {
        const pl = await fetch(
          `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=9&playlistId=${encodeURIComponent(uploadsId)}&key=${encodeURIComponent(ytKey)}`
        );
        const plJson = await pl.json();
        recentPosts = (plJson?.items || []).map((it) => ({
          id: it.snippet?.resourceId?.videoId || it.id,
          title: it.snippet?.title || 'YouTube Video',
          thumbnailUrl: it.snippet?.thumbnails?.medium?.url || '',
          permalink: `https://youtube.com/watch?v=${it.snippet?.resourceId?.videoId || ''}`,
          timestamp: it.snippet?.publishedAt || '',
        }));
      }
      return {
        platform: 'youtube',
        handle: (ch.snippet?.customUrl || clean).replace(/^@/, ''),
        displayName: ch.snippet?.title || clean,
        avatarUrl: ch.snippet?.thumbnails?.high?.url || '',
        bio: ch.snippet?.description || '',
        followers: formatCount(ch.statistics?.subscriberCount ?? 0),
        following: formatCount(ch.statistics?.viewCount ?? 0),
        postsCount: formatCount(ch.statistics?.videoCount ?? 0),
        viewsCount: formatCount(ch.statistics?.viewCount ?? 0),
        accountType: 'YouTube Channel (API v3)',
        accountUrl: `https://youtube.com/@${clean}`,
        verified: true,
        sourceType: 'public_api',
        recentPosts,
      };
    }
  }

  // 2. Live YouTube Public Channel Page fetch (@handle/videos)
  const res = await fetch(`https://www.youtube.com/@${encodeURIComponent(clean)}/videos`, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });
  if (!res.ok) {
    throw new Error(`YouTube channel @${clean} could not be loaded (HTTP ${res.status}).`);
  }
  const html = await res.text();
  const match = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
  if (!match) {
    throw new Error(`Could not parse public YouTube data for @${clean}. Try connecting via YouTube OAuth or setting YOUTUBE_API_KEY in .env.`);
  }
  const data = JSON.parse(match[1]);
  const meta = data?.metadata?.channelMetadataRenderer;
  if (!meta) {
    throw new Error(`YouTube channel @${clean} was not found.`);
  }

  // Extract subscriber & video count from header metadata rows (supports both standard & A/B icon layout)
  let subscribers = '0';
  let videoCount = '0';
  const hdr = data?.header?.pageHeaderRenderer?.content?.pageHeaderViewModel;
  const rows = hdr?.metadata?.contentMetadataViewModel?.metadataRows || [];
  for (const row of rows) {
    for (const part of row?.metadataParts || []) {
      const txt = part?.text?.content || '';
      const a11y = part?.accessibilityLabel || '';
      if (/subscriber/i.test(txt)) {
        subscribers = txt.replace(/\s*subscribers?/i, '').trim();
      } else if (/video/i.test(txt)) {
        videoCount = txt.replace(/\s*videos?/i, '').trim();
      } else if (/subscriber/i.test(a11y)) {
        const splitIdx = part?.text?.attachmentRuns?.[0]?.startIndex;
        if (typeof splitIdx === 'number' && splitIdx > 0 && splitIdx < txt.length) {
          subscribers = txt.slice(0, splitIdx).trim();
          videoCount = txt.slice(splitIdx).trim();
        } else {
          const subMatch = a11y.match(/([\d.,]+\s*(?:billion|million|thousand|[KMB])?)\s*subscribers?/i);
          if (subMatch) {
            subscribers = subMatch[1]
              .replace(/\s*million/i, 'M')
              .replace(/\s*billion/i, 'B')
              .replace(/\s*thousand/i, 'K')
              .trim();
          }
          const vidMatch = a11y.match(/([\d.,]+\s*(?:billion|million|thousand|[KMB])?)\s*videos?/i);
          if (vidMatch) {
            videoCount = vidMatch[1]
              .replace(/\s*million/i, 'M')
              .replace(/\s*billion/i, 'B')
              .replace(/\s*thousand/i, 'K')
              .trim();
          }
        }
      }
    }
  }
  if (subscribers === '0') {
    const subTxt = data?.header?.c4TabbedHeaderRenderer?.subscriberCountText?.simpleText;
    if (subTxt) subscribers = subTxt.replace(/\s*subscribers?/i, '').trim();
  }

  // Extract real recent videos (supports both legacy videoRenderer and newer lockupViewModel)
  const tabs = data?.contents?.twoColumnBrowseResultsRenderer?.tabs || [];
  const videosTab = tabs.find((t) => t.tabRenderer?.selected) || tabs[1] || tabs[0];
  const gridItems = videosTab?.tabRenderer?.content?.richGridRenderer?.contents || [];
  const recentPosts = [];
  for (const item of gridItems) {
    const content = item?.richItemRenderer?.content;
    if (!content) continue;

    if (content.videoRenderer) {
      const v = content.videoRenderer;
      recentPosts.push({
        id: v.videoId,
        title: v.title?.runs?.[0]?.text || 'YouTube Video',
        mediaType: 'VIDEO',
        thumbnailUrl: v.thumbnail?.thumbnails?.slice(-1)?.[0]?.url || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
        permalink: `https://youtube.com/watch?v=${v.videoId}`,
        views: v.shortViewCountText?.simpleText || v.viewCountText?.simpleText || '',
        timestamp: v.publishedTimeText?.simpleText || '',
      });
    } else if (content.lockupViewModel && content.lockupViewModel.contentId) {
      const lv = content.lockupViewModel;
      const parts = lv.metadata?.lockupMetadataViewModel?.metadata?.contentMetadataViewModel?.metadataRows?.[0]?.metadataParts || [];
      const viewsTxt = parts[0]?.text?.content ? `${parts[0].text.content} views` : '';
      const timeTxt = parts[1]?.text?.content || '';
      recentPosts.push({
        id: lv.contentId,
        title: lv.metadata?.lockupMetadataViewModel?.title?.content || 'YouTube Video',
        mediaType: 'VIDEO',
        thumbnailUrl:
          lv.contentImage?.thumbnailViewModel?.image?.sources?.slice(-1)?.[0]?.url ||
          `https://i.ytimg.com/vi/${lv.contentId}/hqdefault.jpg`,
        permalink: `https://youtube.com/watch?v=${lv.contentId}`,
        views: viewsTxt,
        timestamp: timeTxt,
      });
    }
    if (recentPosts.length >= 9) break;
  }

  return {
    platform: 'youtube',
    handle: clean,
    displayName: meta.title || clean,
    avatarUrl: meta.avatar?.thumbnails?.[0]?.url || '',
    bio: meta.description || '',
    followers: subscribers,
    following: recentPosts[0]?.views || 'Public',
    postsCount: videoCount !== '0' ? videoCount : String(recentPosts.length),
    accountType: 'YouTube Public Channel',
    accountUrl: meta.channelUrl || `https://youtube.com/@${clean}`,
    verified: true,
    sourceType: 'public_api',
    recentPosts,
  };
}
