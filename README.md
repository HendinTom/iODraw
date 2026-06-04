# iODraw

Draw on your iPad with Apple Pencil and embed the result directly into your Obsidian notes.

iODraw runs a small local HTTP receiver inside Obsidian on your Mac. You run the **Draw on iPad** command, draw on your iPad, and the finished drawing is POSTed back over your local WiFi and embedded as a transparent PNG in your active note — usually in under a second. No cloud, no syncing services.

> **Desktop only / macOS.** iODraw uses Node's HTTP server and shells out to image tools, so it does not run on Obsidian mobile.

## How it works

1. Run **Draw on iPad** from the command palette (or the pencil ribbon icon).
2. iODraw inserts a placeholder embed `![[drawing-<timestamp>.png]]` at your cursor and starts waiting.
3. You draw on the iPad and tap **Done** in your Shortcut, which POSTs the PNG to your Mac.
4. iODraw validates the request, optionally removes the white background, and saves the file into your attachments folder.
5. Because the saved filename matches the embed, Obsidian renders it automatically.

The status bar shows the current state: `iPad: ready` → `iPad: waiting...` → `iPad: embedded`.

The outbound trigger (telling the iPad to start drawing) is **manual** — you tap your own iPad widget/Shortcut. iODraw is purely the receiver.

## Installation

Until this is in the community plugin store, install manually:

1. Clone or copy this folder into `<your vault>/.obsidian/plugins/iodraw/`.
2. From that folder, build the plugin:
   ```bash
   npm install
   npm run build
   ```
   This produces `main.js` next to `manifest.json`.
3. In Obsidian: **Settings → Community plugins**, enable community plugins if needed, then toggle **iODraw** on.

During development, use `npm run dev` for an esbuild watch build, and reload the plugin (toggle off/on) after each change.

## Configuration

Open **Settings → iODraw**:

| Setting | Default | Notes |
|---|---|---|
| **Server port** | `51748` | Restart Obsidian (or toggle the plugin) after changing. |
| **Server token** | auto-generated UUID | The shared secret. Read-only; use **Regenerate** to rotate it. |
| **Attachment subfolder** | `attachments` | Created automatically inside the vault if missing. |
| **Remove white background** | on | Makes the white drawing background transparent. |
| **Background removal method** | ImageMagick | ImageMagick, then Python (Pillow) fallback, or None. |

### Setting up the iPad Shortcut

The iPad side is a separate iOS Shortcut (not included here). Configure it to send an HTTP request:

- **URL:** `http://<your-mac-hostname>.local:51748/drawing`
  (find your hostname with `scutil --get LocalHostName` on the Mac; match the port to your setting)
- **Method:** `POST`
- **Header:** `x-drawing-token` set to the **exact token** shown in iODraw settings
- **Body:** the drawing exported as **PNG** (raw file data)

Requests are rejected if the token is missing or wrong (`403`), the body is larger than 20 MB (`413`), or the body is not a valid PNG (`400`).

### Background removal

iODraw tries to make the white background transparent using, in order:

1. **ImageMagick** — `convert <in> -fuzz 5% -transparent white <out>`
2. **Python 3 + Pillow** — fallback if ImageMagick isn't installed

If neither is available it saves the drawing unchanged and shows a notice. Install one of:

```bash
brew install imagemagick   # for the ImageMagick path
pip3 install pillow        # for the Python path
```

## Security notes

- Every request must carry the correct `x-drawing-token` header; others are rejected with `403`.
- The server binds to your LAN so the iPad can reach it. There is no TLS — this is intentional for a fast, local, peer-to-peer transfer on a trusted network.
- Keep your token private and regenerate it (and update the Shortcut) if it leaks.
