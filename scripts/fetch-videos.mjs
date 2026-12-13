// Reads the highlights playlist from YouTube and writes videos.json.
// Runs in GitHub Actions with two repository secrets:
//   YOUTUBE_API_KEY  — YouTube Data API v3 key
//   PLAYLIST_ID      — the playlist ID, or the full playlist link
// The key and playlist never end up in the site; only the videos do.

import { writeFileSync } from 'node:fs';

const key = (process.env.YOUTUBE_API_KEY || '').trim();
const raw = (process.env.PLAYLIST_ID || '').trim();
const base = process.env.YOUTUBE_API_BASE || 'https://www.googleapis.com'; // override only for local testing
const out = process.argv[2] || 'videos.json';

if (!key || !raw) {
  console.error('Missing YOUTUBE_API_KEY or PLAYLIST_ID. Add both under Settings → Secrets and variables → Actions.');
  process.exit(1);
}
const playlistId = raw.match(/[?&]list=([\w-]+)/)?.[1] || raw;

const videos = [];
let page = '';
do {
  const q = new URLSearchParams({ part: 'snippet,status', maxResults: '50', playlistId, key });
  if (page) q.set('pageToken', page);
  const res = await fetch(`${base}/youtube/v3/playlistItems?${q}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Never print the request URL: it contains the key.
    console.error(`YouTube API error (HTTP ${res.status}): ${data.error?.message || 'no details'}`);
    process.exit(1);
  }
  for (const it of data.items || []) {
    const s = it.snippet || {}, id = s.resourceId?.videoId;
    if (!id || it.status?.privacyStatus === 'private' || s.title === 'Private video' || s.title === 'Deleted video') continue;
    videos.push({ id, title: s.title || '', description: s.description || '' });
  }
  page = data.nextPageToken;
} while (page);

writeFileSync(out, JSON.stringify({ videos }, null, 1) + '\n');
console.log(`Wrote ${videos.length} videos to ${out}.`);
