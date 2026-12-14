// Writes update.enc.json for the site's "Update videos" page: a GitHub token
// that can only start this repo's Actions, encrypted with the update key.
// Anyone who knows the update key can start the "Update videos" Action from
// the site; without it the file is useless. Runs in GitHub Actions with two
// optional repository secrets:
//   DISPATCH_TOKEN — fine-grained token: this repo only, Actions: Read and write
//   UPDATE_KEY     — the key uploaders type on the site (not the team passcode)
// If either is missing, nothing is written and the page says it isn't set up.
//
// Same encryption as scripts/fetch-videos.mjs: AES-256-GCM, PBKDF2-SHA256 key.

import { writeFileSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';

const token = (process.env.DISPATCH_TOKEN || '').trim();
const pass = process.env.UPDATE_KEY || '';
const out = process.argv[2] || 'update.enc.json';
const ITERATIONS = 300000;

if (!token || !pass) {
  console.log('Update button not set up (no DISPATCH_TOKEN or UPDATE_KEY secret); skipping.');
  process.exit(0);
}
if (pass.length < 8) { console.error('UPDATE_KEY is too short: use at least 8 characters.'); process.exit(1); }
if (pass === process.env.SITE_PASSCODE) {
  console.error('UPDATE_KEY must be different from SITE_PASSCODE, or every viewer could start updates.');
  process.exit(1);
}

const plain = JSON.stringify({
  token,
  repo: process.env.GITHUB_REPOSITORY || 'jcambi/ballislove',
  workflow: 'update-videos.yml',
  ref: process.env.GITHUB_REF_NAME || 'main',
});

const enc = new TextEncoder();
const b64 = u8 => Buffer.from(u8).toString('base64');
const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
const key = await crypto.subtle.deriveKey(
  { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
  await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']),
  { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(plain)));
writeFileSync(out, JSON.stringify({ v: 1, kdf: 'PBKDF2-SHA256', iter: ITERATIONS, salt: b64(salt), iv: b64(iv), data: b64(data) }) + '\n');
console.log(`Wrote ${out} (encrypted with the update key).`);
