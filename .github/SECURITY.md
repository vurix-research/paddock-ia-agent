# Security

Paddock runs on your computer: it has no server of its own, no account and no telemetry. See [Privacy](#privacy) below for everything it reads, writes and sends.

## Reporting a vulnerability

Please do not open a public issue for a security problem. Write to **contact@vurix.site** with the steps to reproduce it, the Paddock version (the release you downloaded) and your distro. We aim to answer within a week and to ship a fix in the next release with credit if you want it.

## Supported versions

Only the [latest release](https://github.com/vurix-research/paddock-linux/releases/latest) gets security fixes.

## Privacy

There is no Paddock server, account, analytics or auto-update: Vurix Research receives nothing. Some features do connect to other services; all of them are listed here.

**What it reads on your machine:** Claude Code session logs (`~/.claude/projects` and the folders of your profiles), your notes folder (only if you pick one) or the local copy of your Notion pages, `git status` / `git log` of the folders you open, the window list from the desktop, and the processes, ports and system numbers in `/proc` and `/sys`.

**What it writes:** its settings, board, presets and pasted images in `~/.config/paddock-terminal-dashboard` (delete that folder to forget them). Memory notes go into your notes folder (`Paddock/Memory` by default). In a git folder where a Claude agent works it saves checkpoints as refs under `refs/paddock/`, and it creates worktrees when you ask for them. Your global Claude settings are never touched: the hooks are passed to each session.

**Network without you doing anything at that moment:**
- **New version check** (on by default): asks `api.github.com` for the latest release 20 seconds after start and every 6 hours. Nothing about you is sent; GitHub sees your IP address. Turn it off in Settings › General › Privacy.
- **CI light**, only if you have the GitHub CLI (`gh`) installed and signed in: for a folder on the board whose repository is on GitHub, it runs `gh run list` with your login, at most every 2 minutes while the window is visible.
- **Now playing** downloads the cover image your music player reports, from the address the player gives. Without `playerctl`, or with nothing playing, nothing is fetched.

**Off until you turn them on:**
- **AI summaries in the Pit wall:** opening the Pit wall sends the title, the last 3 requests and the last answer of each outside Claude Code session to Claude Haiku (Anthropic) through your own `claude` command. It uses your Claude plan. While it is off, nothing is run.
- **Phone notice:** when an agent needs you, fails or finishes, sends its name and project folder name to the channel you set (ntfy, Discord or Telegram). The text of what the agent asks goes only if you also turn that on.
- **Dictation** through an API (OpenAI-compatible): the audio goes to the URL you set, with your key. The "on this computer" option downloads its speech model from Hugging Face once, when you press Download; a local command needs no network.
- **Notion** as your second brain: once you choose it and paste a secret, Paddock reads the pages you shared with your connection from `api.notion.com` (at start, every 30 minutes and on "Sync now"). It never writes to Notion.

**When you ask for it:** Pull, Push and Open PR run your own `git`; links open in your own browser. **Preview cards** load only pages served on this computer (`localhost`, `127.0.0.1`, `[::1]`) or a local `.html` file's folder, in their own in-memory session with no Node, no preload, sandbox on and every permission denied; what those pages load is up to them.

The agents you run are separate programs: each one talks to its own provider with your account, under that provider's policy.

**Keys:** the dictation API key, the Notion secret, the Discord webhook and the Telegram token are encrypted with your system keyring (Electron `safeStorage`), stay in the main process and are never shown again. Agent CLIs keep their own logins; Paddock never sees them.
