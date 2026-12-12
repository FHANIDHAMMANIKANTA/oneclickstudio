import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import path from 'node:path';

const dbPath = path.join(process.cwd(), 'server', 'hiveposters.db');
export const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS connected_accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    platform TEXT NOT NULL,
    handle TEXT NOT NULL,
    display_name TEXT NOT NULL DEFAULT '',
    avatar_url TEXT NOT NULL DEFAULT '',
    bio TEXT NOT NULL DEFAULT '',
    followers TEXT NOT NULL DEFAULT '0',
    following TEXT NOT NULL DEFAULT '0',
    posts_count TEXT NOT NULL DEFAULT '0',
    views_count TEXT NOT NULL DEFAULT '',
    engagement_rate TEXT NOT NULL DEFAULT '—',
    account_type TEXT NOT NULL DEFAULT 'Creator Account',
    account_url TEXT NOT NULL DEFAULT '',
    verified INTEGER NOT NULL DEFAULT 0,
    source_type TEXT NOT NULL DEFAULT 'oauth',
    recent_posts_json TEXT NOT NULL DEFAULT '[]',
    access_token TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(user_id, platform),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS oauth_states (
    state TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    platform TEXT NOT NULL,
    code_verifier TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS oauth_apps (
    platform TEXT PRIMARY KEY,
    client_id TEXT NOT NULL DEFAULT '',
    client_secret TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  const [salt, keyHex] = String(storedHash || '').split(':');
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + 1000 * 60 * 60 * 24 * 14; // 14 days
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(token, userId, expiresAt);
  return { token, expiresAt };
}

export function getSessionUser(token) {
  if (!token) return null;
  const row = db
    .prepare(`
      SELECT u.id, u.name, u.email, u.created_at, s.expires_at
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token = ?
    `)
    .get(token);
  if (!row) return null;
  if (row.expires_at < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }
  return { id: row.id, name: row.name, email: row.email, createdAt: row.created_at };
}

export function deleteSession(token) {
  if (!token) return;
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

export function sanitizeAccountRow(row) {
  let recentPosts = [];
  try {
    recentPosts = JSON.parse(row.recent_posts_json || '[]');
  } catch {
    recentPosts = [];
  }
  return {
    platform: row.platform,
    handle: row.handle,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    bio: row.bio,
    followers: row.followers,
    following: row.following,
    postsCount: row.posts_count,
    viewsCount: row.views_count,
    engagementRate: row.engagement_rate,
    accountType: row.account_type,
    accountUrl: row.account_url,
    verified: Boolean(row.verified),
    sourceType: row.source_type,
    recentPosts,
    updatedAt: row.updated_at,
  };
}

export function getUserConnectedAccounts(userId) {
  const rows = db
    .prepare('SELECT * FROM connected_accounts WHERE user_id = ? ORDER BY updated_at DESC')
    .all(userId);
  return rows.map(sanitizeAccountRow);
}

export function upsertConnectedAccount(userId, account) {
  db.prepare(`
    INSERT INTO connected_accounts (
      user_id, platform, handle, display_name, avatar_url, bio,
      followers, following, posts_count, views_count, engagement_rate,
      account_type, account_url, verified, source_type, recent_posts_json,
      access_token, updated_at
    ) VALUES (
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, datetime('now')
    )
    ON CONFLICT(user_id, platform) DO UPDATE SET
      handle = excluded.handle,
      display_name = excluded.display_name,
      avatar_url = excluded.avatar_url,
      bio = excluded.bio,
      followers = excluded.followers,
      following = excluded.following,
      posts_count = excluded.posts_count,
      views_count = excluded.views_count,
      engagement_rate = excluded.engagement_rate,
      account_type = excluded.account_type,
      account_url = excluded.account_url,
      verified = excluded.verified,
      source_type = excluded.source_type,
      recent_posts_json = excluded.recent_posts_json,
      access_token = CASE WHEN excluded.access_token != '' THEN excluded.access_token ELSE connected_accounts.access_token END,
      updated_at = datetime('now')
  `).run(
    userId,
    account.platform,
    account.handle,
    account.displayName || account.handle,
    account.avatarUrl || '',
    account.bio || '',
    String(account.followers ?? '0'),
    String(account.following ?? '0'),
    String(account.postsCount ?? '0'),
    String(account.viewsCount ?? ''),
    String(account.engagementRate ?? '—'),
    account.accountType || 'Creator Account',
    account.accountUrl || '',
    account.verified ? 1 : 0,
    account.sourceType || 'oauth',
    JSON.stringify(account.recentPosts || []),
    account.accessToken || ''
  );
}

export function getSavedOAuthApp(platform) {
  const row = db
    .prepare('SELECT platform, client_id, client_secret FROM oauth_apps WHERE platform = ?')
    .get(String(platform || '').toLowerCase());
  if (!row || !row.client_id || !row.client_secret) return null;
  return { clientId: row.client_id, clientSecret: row.client_secret };
}

export function upsertOAuthApp(platform, clientId, clientSecret) {
  db.prepare(`
    INSERT INTO oauth_apps (platform, client_id, client_secret, updated_at)
    VALUES (?, ?, ?, datetime('now'))
    ON CONFLICT(platform) DO UPDATE SET
      client_id = excluded.client_id,
      client_secret = excluded.client_secret,
      updated_at = datetime('now')
  `).run(String(platform || '').toLowerCase(), String(clientId || '').trim(), String(clientSecret || '').trim());
}
