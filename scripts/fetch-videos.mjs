// Reads the highlights playlist from YouTube and writes videos.enc.json:
// the video list, encrypted with the team passcode. Runs in GitHub Actions
// with three repository secrets:
//   YOUTUBE_API_KEY  — YouTube Data API v3 key
//   PLAYLIST_ID      — the playlist ID, or the full playlist link
//   SITE_PASSCODE    — the passcode teammates type to unlock the site
// None of them end up in the site or the repository; the video IDs, titles
// and descriptions only exist there in encrypted form.
//
// Encryption: AES-256-GCM, key derived from the passcode with PBKDF2-SHA256.
// index.html decrypts the same format in the browser.

import { readFileSync, writeFileSync, existsSync, appendFileSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';

const key = (process.env.YOUTUBE_API_KEY || '').trim();
const raw = (process.env.PLAYLIST_ID || '').trim();
const pass = process.env.SITE_PASSCODE || '';
const base = process.env.YOUTUBE_API_BASE || 'https://www.googleapis.com'; // override only for local testing
const out = process.argv[2] || 'videos.enc.json';
const ITERATIONS = 300000;

const fail = msg => { console.error(msg); process.exit(1); };
if (!key || !raw) fail('Missing YOUTUBE_API_KEY or PLAYLIST_ID. Add both under Settings → Secrets and variables → Actions.');
if (!pass) fail('Missing SITE_PASSCODE. Add it under Settings → Secrets and variables → Actions.');
if (pass.length < 8) fail('SITE_PASSCODE is too short: use at least 8 characters (a few words works well).');
const playlistId = raw.match(/[?&]list=([\w-]+)/)?.[1] || raw;

// ── Fetch the playlist ──────────────────────────────────────
const videos = [];
let page = '';
do {
  const q = new URLSearchParams({ part: 'snippet,status', maxResults: '50', playlistId, key });
  if (page) q.set('pageToken', page);
  const res = await fetch(`${base}/youtube/v3/playlistItems?${q}`);
  const data = await res.json().catch(() => ({}));
  // Never print the request URL: it contains the key.
  if (!res.ok) fail(`YouTube API error (HTTP ${res.status}): ${data.error?.message || 'no details'}`);
  for (const it of data.items || []) {
    const s = it.snippet || {}, id = s.resourceId?.videoId;
    if (!id || it.status?.privacyStatus === 'private' || s.title === 'Private video' || s.title === 'Deleted video') continue;
    videos.push({ id, title: s.title || '', description: s.description || '' });
  }
  page = data.nextPageToken;
} while (page);
const plain = JSON.stringify({ videos });

// ── Encrypt ─────────────────────────────────────────────────
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = u8 => Buffer.from(u8).toString('base64');
const unb64 = s => new Uint8Array(Buffer.from(s, 'base64'));
const deriveKey = async (salt, iterations) => crypto.subtle.deriveKey(
  { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
  await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']),
  { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);

// Each encryption looks different (random salt), so compare by decrypting
// the current file. A changed passcode can't decrypt it, which counts as a change.
let previous = null;
if (existsSync(out)) {
  try {
    const e = JSON.parse(readFileSync(out, 'utf8'));
    const k = await deriveKey(unb64(e.salt), e.iter);
    previous = dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(e.iv) }, k, unb64(e.data)));
  } catch { previous = null; }
}
const changed = previous !== plain;

if (changed) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const k = await deriveKey(salt, ITERATIONS);
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, enc.encode(plain)));
  writeFileSync(out, JSON.stringify({ v: 1, kdf: 'PBKDF2-SHA256', iter: ITERATIONS, salt: b64(salt), iv: b64(iv), data: b64(data) }) + '\n');
}
console.log(changed ? `Wrote ${videos.length} videos (encrypted) to ${out}.` : `No changes (${videos.length} videos).`);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `videos=${changed}\n`);
