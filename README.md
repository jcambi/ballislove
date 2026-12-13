# Ball Is Love — highlights hub

A free site on GitHub Pages. Every player gets a page with all their YouTube
highlights, sorted by game.

**Site:** <https://jcambi.github.io/ballislove/>
**Title check** (videos the site can't read): <https://jcambi.github.io/ballislove/#check>
**Update now:** [Actions → Update videos → Run workflow](https://github.com/jcambi/ballislove/actions/workflows/update-videos.yml)

## Video title format

```
Player clip:      2026-12-12 - Player - Game 1 - Jojo
Player day reel:  2026-12-12 - Player - Day - Jojo
Whole game:       2026-12-12 - All - Game 1
```

- Date = the day the game was played (year-month-day).
- Game # = the game's order that day.
- One player per "Player" clip. Spaces around every dash.

For "All" videos, list everyone who played in the description:

```
players:
* Jojo
* LJ
```

Videos must be **Unlisted** and in the highlights playlist. Full details in
[Day to day: uploading a video](#day-to-day-uploading-a-video) and
[UPLOADING.md](UPLOADING.md).

## How it works

1. Videos go in one unlisted YouTube playlist, titled in a set format.
2. A GitHub Action ("Update videos") runs every 5 minutes, or when you
   click **Run workflow**. It reads the playlist
   using hidden repository secrets (the YouTube API key and the playlist ID),
   **encrypts** the list with the team passcode (a third secret), saves it as
   `videos.enc.json`, and publishes the site.
3. The site asks for the team passcode and decrypts the list in the browser.
   Without the passcode, the site and the public repository only hold
   scrambled data: no video IDs, titles or names. The key, playlist ID and
   passcode are never in the site or the repository files.

| File | What it is |
|---|---|
| `index.html` | The site |
| `data.js` | Team name |
| `videos.enc.json` | The encrypted video list, written by the Action (don't edit) |
| `sample-videos.json` | Sample videos, shown only before `videos.enc.json` exists |
| `scripts/fetch-videos.mjs` | Reads the playlist (used by the Action) |
| `.github/workflows/update-videos.yml` | The Action: timer, manual run, publish |
| `UPLOADING.md` | Instructions for whoever uploads videos |

---

## Day to day: uploading a video

1. Upload to YouTube as **Unlisted**.
2. Give it a title in this format:

   | Kind of video | Title |
   |---|---|
   | One player's highlight | `2026-12-12 - Player - Game 1 - Jojo` |
   | One player, every game that day | `2026-12-12 - Player - Day - Jojo` |
   | Whole-game highlights | `2026-12-12 - All - Game 1` |

   - Dates are year-month-day: `2026-12-12` (the day the game was played).
   - Separate the parts with a dash that has spaces around it (` - `).
   - Name capitals don't matter (`LJ` = `lj`), but spell each name the same
     way every time.
   - On an "All" video, anything after the game number is ignored, so
     `2026-12-12 - All - Game 1 - with stats` is fine.
3. Add it to the team's highlights playlist (you can pick the playlist on the
   upload screen).

The site shows it the next time someone opens it.

### "All" videos: list the players in the description

```
players:

* Jojo
* LJ
```

Every listed player gets the video on their page. `- Jojo` bullets or
`players: Jojo, LJ` on one line also work. Players with their own clip from
that game get it too, even if they aren't listed.

Optional: lines with a time first send that player to their moment, and show
as jump buttons on the game page. Anything after ` - ` is a note.

```
0:45 Jojo - corner three
1:20 LJ
```

### Title check

The footer link **Title check** (`…/#check`) lists playlist videos the site
couldn't read, and names spelled more than one way. Rename on YouTube to fix.

---

## One-time setup

### 1. The playlist

In YouTube Studio → Playlists → **New playlist**, set visibility to
**Unlisted** (not Private: the API can't read private playlists). Copy its
link from **Share**. The ID is the part after `list=`, usually 34 characters
starting with `PL`.

### 2. A YouTube API key (free)

1. Go to <https://console.cloud.google.com/> and create a project (e.g. "ballislove").
2. **APIs & Services → Library**, search **YouTube Data API v3**, click **Enable**.
3. **APIs & Services → Credentials → Create credentials → API key**.
4. Click the new key, set **API restrictions → Restrict key → YouTube Data
   API v3**, and save. Leave application restrictions at **None**: the key is
   used by GitHub's servers, not by a browser.

### 3. The GitHub repository

1. Create a repository on github.com (it must be **public** for free GitHub
   Pages; the secrets stay hidden either way) and upload everything in this
   folder, including the `.github` and `scripts` folders.
2. **Settings → Secrets and variables → Actions → New repository secret**, three times:
   - `YOUTUBE_API_KEY`: the key from step 2
   - `PLAYLIST_ID`: the playlist link or ID from step 1
   - `SITE_PASSCODE`: the team passcode. Use a phrase of a few words
     (e.g. `four random easy words`), not a short code: the encrypted list
     is public, so a short passcode could be guessed by trying many.
3. **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. **Actions** tab → **Update videos** → **Run workflow**.

After about a minute the site is live at `https://<your-username>.github.io/<repo>/`
(the run's page shows the link).

## Updating the site

- **New videos** appear within about 5–10 minutes. To show them
  right away:
  **Actions → Update videos → Run workflow** (about 1–2 minutes).
- **If the timer stops:** GitHub pauses scheduled Actions after 60 days with no
  repository activity, and emails you first. The Action saves `videos.enc.json`
  whenever the playlist changes, which should count as activity. If it does
  pause, open the Actions tab and click **Enable workflow**.
- **If a run fails** (red ✗ in the Actions tab), open it and read the
  "Fetch playlist from YouTube" step: it says whether the key or playlist is
  wrong. The site keeps showing the last good list meanwhile.

## Backup timer (cron-job.org)

GitHub's own 5-minute schedule can be slow to start and can skip runs, so an
outside timer also starts the workflow every 5 minutes. Those runs pass
`timer=true`, so they only republish the site when the videos changed.

1. **A GitHub token that can only start this workflow.** At
   <https://github.com/settings/personal-access-tokens/new>:
   - Name: `ballislove-timer`, Expiration: 1 year (set a reminder to renew)
   - Repository access: **Only select repositories** → `ballislove`
   - Permissions → Repository permissions → **Actions: Read and write**
     (nothing else)
   - Generate, and copy the token (starts with `github_pat_`).
2. **A cron job** at <https://cron-job.org> (free account) → Create cronjob:
   - URL: `https://api.github.com/repos/jcambi/ballislove/actions/workflows/update-videos.yml/dispatches`
   - Execution schedule: every 5 minutes
   - Advanced → Request method: **POST**
   - Advanced → Headers:
     - `Accept`: `application/vnd.github+json`
     - `Authorization`: `Bearer <the token>`
     - `X-GitHub-Api-Version`: `2022-11-28`
     - `Content-Type`: `application/json`
   - Advanced → Request body: `{"ref":"main","inputs":{"timer":"true"}}`
   - Save, then **Test run**: it should answer **204**, and a new run
     appears in the repository's Actions tab.

If the token expires or is revoked, cron-job.org shows errors (401) and the
site simply stops auto-updating until a new token is pasted in. Revoke it
any time at <https://github.com/settings/personal-access-tokens>.

## The team passcode

- Teammates enter it once per device; "Remember on this device" keeps them
  unlocked. **Lock this device** (site footer) forgets it.
- **To change it** (e.g. to lock someone out): update the `SITE_PASSCODE`
  secret, then **Run workflow**. Everyone is asked for the new passcode on
  their next visit.
- Anyone who has the passcode can share it, and anyone who can watch a video
  can copy its link: unlisted videos play for anyone with the link.

## Previewing on your computer

From this folder:

```bash
python3 -m http.server 8765
```

then open <http://localhost:8765>. It shows the sample videos unless a
`videos.enc.json` is present.
