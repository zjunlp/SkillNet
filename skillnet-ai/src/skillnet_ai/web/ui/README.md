# SkillNet browser interface

Open a local library, inspect relationships and trace them to the source lines
that support them. Browsing a saved graph needs no model key or DSH installation.

## Use an installed release

```bash
pip install "skillnet-ai[ui]"
skillnet ui --skills-dir ./my_skills
```

Use an existing directory or omit `--skills-dir` to choose one in the browser.
The server listens on `127.0.0.1:8765`. Use `--no-browser` to suppress opening a
tab or `--port` to change the port. Stop the service with Ctrl+C. Release 0.1.5
ships the earlier browser. The following workbench features are available
[when built from source](#develop-and-build).

## Work with skills

- **My library** opens a folder with one subdirectory per skill, each containing
  `SKILL.md`. Read current files, inspect a saved index or import a complete
  `graph.json`. Follow a connection to its evidence. Evidence refers to the
  snapshot at analysis time. Refresh after external edits and rerun analysis
  to update the graph. Imported graphs are read-only.
- **Discover** searches the public catalog. The SDK default requires explicit
  consent to send terms over unencrypted HTTP. Use public terms only. To use
  a trusted HTTPS catalog, set `SKILLNET_API_URL` before launching the server.
  Check the GitHub repository, file list and instructions before installing.
  Public previews use unauthenticated GitHub requests and can hit rate limits.
- **Create** lets you edit a draft and validate it with the SDK. Connect a
  writable library to install a reviewed skill. Replacing a folder requires
  explicit confirmation and preserves the previous directory as a hidden
  backup. Extra files are retained in that backup. The UI does not run skill scripts.
- **Settings** checks the local SDK configuration without contacting a provider.
  Use `skillnet configure --interactive` in a terminal. Generation sends your
  prompt to the chat provider. Evaluation sends the selected skill. Analysis
  sends skill content to chat and embedding providers and writes the default
  `.skillnet` index. It needs the `graph` extra. Review each request before
  confirming it. Provider fees may apply. Cancelling stops the local job, but
  requests already accepted by a provider may still incur charges.

## Saved data and limits

- Graph imports stay in the browser. IndexedDB and local storage keep connections,
  imported graphs and preferences per origin. Drafts use session storage.
  Disconnecting a library leaves its files on disk.
- A library can contain up to 5,000 skills, 20,000 relationships and 20 MB of
  source text. Package review accepts up to 512 entries, 32 MB total and a
  512 KB `SKILL.md`. Linked paths are excluded from installation.
- One operation runs at a time. Temporary previews expire after 30 minutes or
  when you close the review. A provider failure leaves existing skill files intact.

## Develop and build

From `skillnet-ai/`, install the Python source and optional web dependencies:

```bash
python -m pip install -e ".[ui,graph]"
```

From this `web/ui/` directory, using Node.js 20 or 22+:

```bash
npm ci
npm run build
skillnet ui
```

`npm run build` type-checks the source and writes the website to `../static/`.
For live development, use two terminals:

```bash
skillnet ui --dev --no-browser
npm run dev
```

Vite runs at `127.0.0.1:5173` and proxies `/api` to the Python service on port 8765.
The Python service handles file access.
Use `npm run format:check` to check TypeScript/CSS formatting.

## Release

Build the UI before building the Python package. From `skillnet-ai/`:

```bash
npm --prefix src/skillnet_ai/web/ui ci
npm --prefix src/skillnet_ai/web/ui run build
python -m build
```

The wheel includes Python modules and `web/static/`. The source distribution includes the UI sources and
prebuilt website, so installing an sdist does not require Node. Build output is
ignored by Git; package builds fail explicitly when the website has not been built.
The SDK and website share the Python distribution version. No example libraries,
saved evaluation reports, or research datasets are shipped with the website.
