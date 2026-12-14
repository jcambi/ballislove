# Ball Is Love — highlights hub

A free site on GitHub Pages. Every player gets a page with all their YouTube
highlights, sorted by day and game.

**Site:** <https://jcambi.github.io/ballislove/>
**Title check** (videos the site can't read): <https://jcambi.github.io/ballislove/#check>
**Update now:** [Actions → Update videos → Run workflow](https://github.com/jcambi/ballislove/actions/workflows/update-videos.yml)

## Video title format

```
Whole game:              2026-12-12 - All - Game 1
One player, whole day:   2026-12-12 - Player - Day - Jojo
```

- Date = the day the game was played (year-month-day).
- Game # = the game's order that day.
- One player per "Player - Day" video. Spaces around every dash.
- Per-game videos of one player (`Player - Game 1 - Jojo`) aren't supported:
  they show up in Title check instead of on the site.

For "All" videos, list everyone who played in the description:

```
players:
- Jojo
- LJ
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
| `scripts/seal-token.mjs` | Encrypts the update button's token with the update key (used by the Action) |
| `.github/workflows/update-videos.yml` | The Action: timer, manual run, publish |
| `UPLOADING.md` | Instructions for whoever uploads videos |

---

## Day to day: uploading a video

1. Upload to YouTube as **Unlisted**.
2. Give it a title in this format:

   | Kind of video | Title |
   |---|---|
   | Whole-game highlights | `2026-12-12 - All - Game 1` |
   | One player, every game that day | `2026-12-12 - Player - Day - Jojo` |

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

- Jojo
- LJ
```

Every listed player gets the video on their page. `* Jojo` bullets or
`players: Jojo, LJ` on one line also work. Without a list, the video only
shows on its game page.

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
  **Actions → Update videos → Run workflow**, or the site's **Update videos**
  page (footer link; needs the update key). About 1–2 minutes either way.
- **If the timer stops:** GitHub pauses scheduled Actions after 60 days with no
  repository activity, and emails you first. The Action saves `videos.enc.json`
  whenever the playlist changes, which should count as activity. If it does
  pause, open the Actions tab and click **Enable workflow**.
- **If a run fails** (red ✗ in the Actions tab), open it and read the
  "Fetch playlist from YouTube" step: it says whether the key or playlist is
  wrong. The site keeps showing the last good list meanwhile.

## The team passcode

- Teammates enter it once per device; "Remember on this device" keeps them
  unlocked. **Lock this device** (site footer) forgets it.
- **To change it** (e.g. to lock someone out): update the `SITE_PASSCODE`
  secret, then **Run workflow**. Everyone is asked for the new passcode on
  their next visit.
- Anyone who has the passcode can share it, and anyone who can watch a video
  can copy its link: unlisted videos play for anyone with the link.

## Update button

The site's **Update videos** page (footer link) starts the Action right away.
It only works for people who know the **update key**, a second secret that's
separate from the team passcode, so viewers can't start updates.

How it works: the Action encrypts a GitHub token with the update key and
publishes it as `update.enc.json` (never committed). The page decrypts it in
the browser with the key someone types, then asks GitHub to start the Action.
Without the key, the file is useless.

**Set it up once:**

1. **Make the token.** GitHub → your profile picture → **Settings → Developer
   settings → Personal access tokens → Fine-grained tokens → Generate new
   token**.
   - Name: `ballislove-update`. Expiration: up to 1 year (set a reminder).
   - Repository access: **Only select repositories → ballislove**.
   - Permissions → Repository permissions → **Actions: Read and write**.
     Nothing else.
   - Generate it and copy it.
2. **Add two secrets** in the repository (**Settings → Secrets and variables
   → Actions → New repository secret**):
   - `DISPATCH_TOKEN`: the token from step 1.
   - `UPDATE_KEY`: the key uploaders will type, at least 8 characters and
     different from `SITE_PASSCODE`.
3. **Run workflow** once to publish the button's file.

Give the update key only to the people who upload. They enter it once per
device ("Remember on this device"); **Forget the update key** on that page,
or **Lock this device**, removes it.

- **To change the key** (e.g. someone shouldn't have it anymore): update
  `UPDATE_KEY`, then **Run workflow**.
- **When the token expires** the page says so: make a new one (step 1),
  replace `DISPATCH_TOKEN`, then **Run workflow**.
- Worst case if the key leaks: someone can start extra runs (free for a
  public repository, and each costs 1 unit of the 10,000 daily YouTube quota)
  or cancel runs. They can't see secrets or change code. Change the key.

## Previewing on your computer

From this folder:

```bash
python3 -m http.server 8765
```

then open <http://localhost:8765>. It shows the sample videos unless a
`videos.enc.json` is present.
