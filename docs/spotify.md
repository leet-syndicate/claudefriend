<div align="center">

<img src="../assets/Anims/idle/other_idle/dj/loop.gif" alt="Claude DJing" width="160">

# ClaudeFriend + Spotify

**Run your music by voice.**
Pause, unpause, skip, and play songs or playlists by name.

[![Platform](https://img.shields.io/badge/platform-Windows-0078d4)](../INSTALL.md)
[![Spotify](https://img.shields.io/badge/Spotify-desktop%20app-1db954)](https://www.spotify.com/download/)
[![Premium](https://img.shields.io/badge/Premium-only%20for%20play%20by%20name-d97757)](#what-needs-what)

[Turn it on](#turn-on-the-commands) · [Connect](#connect-your-account) · [What to say](#what-to-say) · [Troubleshooting](#troubleshooting)

</div>

---

## What needs what

| You want to | Spotify account connected? | Premium? |
|---|---|---|
| Pause, unpause, next, previous | No | No |
| Play a song or playlist by name | Yes | Yes |

> [!NOTE]
> Both need the Spotify desktop app and Windows.

## Turn on the commands

1. Open ClaudeFriend's settings.
2. On **Dictation**, turn dictation on.
3. On **Voice commands**, turn on **Voice commands**, then **Spotify commands**.

Pause, unpause and skip work now. Continue below to play things by name.

## Connect your account

You create your own free Spotify "app". It only gives ClaudeFriend an ID to sign in with.

```mermaid
flowchart LR
    app["Create a Spotify app"] --> id["Copy the Client ID"] --> connect["Connect Spotify"] --> done(["Say: play song ..."])
```

### 1. Create the app

1. Go to <https://developer.spotify.com/dashboard> and log in with your Spotify account.
   Accept the developer terms if asked. Your email address must be verified.
2. Click **Create app**.
3. Fill in:
   - **App name:** anything, for example `My ClaudeFriend` (Spotify may refuse names containing "Spotify").
   - **App description:** anything.
   - **Redirect URIs:** `http://127.0.0.1:8888/callback`, then click **Add**.
   - **APIs used:** tick **Web API**.
4. Accept the terms and click **Save**.

> [!IMPORTANT]
> The redirect URI must match exactly: `http`, not `https`; `127.0.0.1`, not `localhost`; no slash at the end.

### 2. Copy the Client ID

Open your new app, go to **Settings** (or **Basic Information**) and copy the **Client ID**.
> [!WARNING]
> You do not need the Client secret. Never paste it into ClaudeFriend.

### 3. Connect

1. In ClaudeFriend, open **Voice commands → Spotify commands**.
2. Paste the Client ID and press Enter.
3. Click **Connect Spotify**. Your browser opens.
4. Click **Agree**. The page says "Done. You can close this tab."
5. **Account** in ClaudeFriend now says **Connected**.

You have three minutes to approve before it gives up.

## What to say

<img src="../assets/Anims/special/celebrate/full.gif" align="right" width="96" alt="Claude celebrating">

| Say | Does |
|---|---|
| "pause Spotify", "pause music", "stop music" | Pauses |
| "unpause Spotify", "resume music", "play this song" | Carries on |
| "next song", "skip song" | Next track |
| "previous song", "last song" | Previous track |
| "play song Blinding Lights" | Plays that song |
| "play Blinding Lights on Spotify" | Plays that song |
| "play playlist Chill Vibes" | Plays that playlist |
| "play my workout playlist" | Plays that playlist |

> [!TIP]
> Say the whole command on its own. Inside a longer sentence it is typed as text.
> Your own playlists are checked first (the first 50), then public ones.

## Troubleshooting

<img src="../assets/Anims/working/thinking/full.gif" align="right" width="96" alt="Claude thinking">

| Problem | Fix |
|---|---|
| `INVALID_CLIENT: Invalid redirect URI` in the browser | The redirect URI in the dashboard is not exactly `http://127.0.0.1:8888/callback`. |
| `INVALID_CLIENT: Invalid client` | The Client ID is wrong. Copy it again. |
| "Spotify refused: playing by name needs Premium" | You need Premium. If you have it, add your account under **User Management** in your app on the dashboard. |
| "Couldn't wait for Spotify" | Another program is using port 8888. Close it and try again. |
| "Spotify didn't answer in time" | Click **Connect Spotify** again and approve within three minutes. |
| "Spotify login failed, connect again" | Click **Connect Spotify** again. |
| "Spotify isn't running" | Open the Spotify app and play something once. |
| "Open Spotify and try again" | Open the Spotify app, then repeat the command. |
| The command is typed instead of run | Check that **Spotify commands** is on. The typed text is what was heard. |

## Privacy

- Your speech is recognized on your PC.
- Song and playlist names you ask for are sent to Spotify.
- The login token is stored in Windows Credential Manager, not in the settings file.
- ClaudeFriend asks to see and control playback and to read your private playlists.

## Disconnect

1. Remove ClaudeFriend's access at <https://www.spotify.com/account/apps/>.
2. To delete the stored token: Windows **Credential Manager → Windows Credentials → ClaudeFriend:spotify → Remove**.

## Sharing

Spotify limits a developer app to a handful of users, so everyone should create their own.

---

<div align="center">

<img src="../assets/Anims/idle/idle_heart/full.gif" width="96" alt="Claude with a heart">

[Back to ClaudeFriend](../README.md) · [Report a bug](https://github.com/leet-syndicate/claudefriend/issues/new/choose)

</div>
