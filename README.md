# BigBug Games

Static GitHub Pages site for developers. The homepage links to market trends, a free model library, interactive game mechanics, a challenge generator and game templates. The generated pages and local viewer bundle are checked in.

## Preview and publish

Use Python 3.9+ and Node.js 22+ in the project root.

```sh
python3 -B scripts/build.py
python3 scripts/check.py
npm ci
npm run dashboard
```

Open http://127.0.0.1:8109/ over HTTP so modules, charts and 3D loading work. Edit templates in scripts/build.py, style in assets/style.css and interactions in assets/site.js and assets/mechanics.js. Rebuild after changing templates or catalogs.

Choose GitHub Actions under Settings → Pages → Build and deployment. Push to main or run “Refresh game charts and publish” manually. The workflow also runs daily at 02:23 UTC. It deploys a static artifact and never writes commits. Preview locally before publishing.

## Content studio

Open [the dashboard](http://127.0.0.1:8110/) on the computer running `npm run dashboard`. It binds to loopback, trusts the local machine and stays out of the Pages artifact. Keep it off public tunnels. Use [the public preview](http://127.0.0.1:8109/) for the website. Never serve the whole repository with a generic file server because it contains .private.

- **Game templates** accept Unity version, supported platforms, description, cover image and a source ZIP up to 300 MiB. Remove secrets, signing keys, Library and caches. Include a README and license.
- **3D models** accept a self-contained GLB, image, category, tags, license notes and an optional ZIP containing the same GLB at the root. Animal sources must be regenerated as a pack.
- **Mechanics** include before/after text, an existing interactive diagram and a matching idea-generator challenge. Built-in references used by template previews are protected from removal.
- All three support public MP4/WebM video and either a hosted HTTPS game or a trusted WebGL ZIP. Export one index.html with its assets and enable Unity Decompression Fallback or disable compression. Browser code runs on the same origin as the site. Only upload your own trusted builds. Use separately hosted URLs for third-party games. Anything delivered for public playback can be saved by visitors.
- Save validates a temporary copy before updating local files. Move an item to the top to feature it. Removal deletes managed local files after confirmation. Back up .private independently. Storage sync is additive and does not purge old objects.
- Run `npm test` against the local preview for guest and simulated member flows. Run `node scripts/tests/dashboard.mjs` for isolated upload and edit tests. Use a real Google account for the final sign-in and policy checks.

## Google sign-in and protected downloads

1. Create a Supabase project and run [scripts/storage.sql](scripts/storage.sql) in its SQL editor. Enable Google under Authentication → Providers. Follow the [Google provider guide](https://supabase.com/docs/guides/auth/social-login/auth-google) to set the client ID and secret there. Use the callback URL displayed by Supabase in Google Cloud. Disable anonymous sign-ins and unused providers.
2. Set the site URL to `https://rutvikpanchal246.github.io`. Allow redirects to `https://rutvikpanchal246.github.io/login.html` and `http://127.0.0.1:8109/login.html`. Add the project URL and public `sb_publishable_…` key to assets/supabase.json. Rebuild the bundled SDK with `npm run auth` after dependency changes.
3. Set SUPABASE_URL and SUPABASE_SECRET_KEY in the local editor process environment only. Never put the secret in the public configuration, Git or a browser. Run `npm run sync-private` or use the dashboard sync button. On a new machine restore missing files with `npm run sync-private -- --restore` before editing.
4. Verify guest requests to a storage object are denied. Test Google login, download, sign-out, and another denied request before publishing. Push the updated public files and manifests only after sync succeeds. Existing historical Git copies and prior downloads cannot be revoked by this change.

The public build uses checked-in manifests. The private build also creates MCP packs and splits files into 40 MB objects for Supabase Storage. Signed-in clients verify each part and rebuild a single download. Check [storage limits](https://supabase.com/docs/guides/storage/uploads/file-limits) and monitor storage and egress. Guests see model images. Interactive 3D needs sign-in because it loads the original GLB. CSV export requires sign-in in the UI, while chart data itself remains public.

## Chart data

Run `python3 -B scripts/trends.py` with curl available to refresh assets/trends.json. Each date holds up to 100 titles per source. Each row contains title, store URL, thumbnail URL and optional detail and source rank. When the rank is omitted, the position in the list gives the rank. Images load from the source when viewed.

- Android uses [AppBrain's US Google Play free game chart](https://www.appbrain.com/stats/google-play-rankings/top_free/game/us).
- iOS uses [Apple's US free games feed](https://itunes.apple.com/us/rss/topfreeapplications/limit=100/genre=6014/json).
- Steam uses [most played](https://store.steampowered.com/charts/mostplayed) with artwork from the chart. This can include software.
- Web uses [itch.io's popular browser games feed](https://itch.io/games/platform-web/popular.xml).

Dates are UTC collection dates. A failed source is skipped independently. AppBrain sometimes skips ranks, so we accept 95–100 entries and preserve source positions. The weekly view awards 100 to 1 points per appearance and shows the highest-scoring 100 titles. Daily and weekly views offer 10 or 20 rows per page. CSV exports include all daily observations in the selected range. Only the latest seven calendar days are shown. GitHub Actions restores recent data from its cache. If evicted, history rebuilds from the checked-in snapshot and subsequent captures. No missing days are fabricated. Source availability, markup changes and rate limits can affect collection.

## Add a 3D model

The site needs no npm install for normal publishing. For asset development install Node.js 22+, Chrome and run `npm ci`. Use an original self-contained GLB, Y up, in meters with embedded materials, triangle meshes and no external dependencies. Keep uploads small. The viewer supports static meshes and animated GLB files. Include usage terms for your own additions.

1. Put the GLB in .private/models, e.g. .private/models/stone-well.glb. Optionally add stone-well.zip containing that same GLB plus OBJ, MTL, textures and license.
2. Keep the local preview server running and use a second terminal.

```sh
npm run add-model -- stone-well "Stone well" "Architecture"
npm run render -- stone-well
python3 -B scripts/build.py
python3 scripts/check.py
npm test
```

3. Review the preview and sync private files, then include thumbnails, updated assets/models/catalog.json and generated pages in your next push. Move an entry into the first four positions to feature it on the homepage. To edit an existing entry update the manifest directly.

The woodland collection uses the terms in assets/models/LICENSE.txt. Run `npm run props` with zip installed to regenerate the seven static props and scene, `npm run viewer` after editing scripts/viewer.js, and `npm run render` to regenerate all thumbnails. The Three.js bundle loads on demand. Browser tests use local Chrome, intercept external images and check a simulated full week without changing any saved charts.

## Animated woodland animals

The [complete pack](login.html?asset=models/woodland-animals.zip) and individual animal ZIPs include Blender 4.5 sources, GLB exports, the [editing guide](assets/models/ANIMALS.txt) and license. Edit the native sources in Pose Mode using the Action Editor. Each model uses a single vertex-color material and one skinned mesh. The 19-bone rig uses rigid weights and independent joint controls. Enable looping in your game engine and move the character through the world in code.

To regenerate the entire collection from scratch, use Python with bpy 4.5.3 and run `python scripts/animals.py`. This replaces the generated asset files and will discard edits made directly inside the ZIPs. With the local preview server running, run `npm run render -- animals`, then rebuild the site and run the normal checks. Validate with `node scripts/tests/clips.mjs` and `python scripts/tests/animals.py` in the Blender Python environment. In MCP, search for the Animals category and use the ZIP format for editable files.

## Mechanics and challenges

Each entry in assets/mechanics.json includes an optional Steam reference, a diagram ID, a design lesson, a prototype prompt and two second-round rules. The interactive diagrams live in assets/mechanics.js. Shared URLs include the study ID, rule variant, art direction and constraint. The generator runs entirely in the browser.

## Legacy app links

The studio page provides support and contact information. Individual app pages remain available at their original URLs. Use `python3 -B scripts/sync.py` to refresh the public English Google Play developer catalog before building. Scheduled deployments try this too, falling back to checked-in listings on sync failure. The expected app IDs come from catalog.json. For a deliberate removal delete the entry and corresponding detail page. Keep new releases in the checked-in catalog to preserve them during outages. Configure social links in socials.json. Old app URLs and legal redirects are preserved.

## AI connectors

Open [Connect AI](connect.html) on the preview server. This page generates local setup commands for Claude Code, Claude Desktop, Codex and private ChatGPT tunnels. The site itself never receives a project path. The project-enabled server accepts model IDs only. The assistant stages GLBs locally. Use the editor plugin to finish importing or placing them.

- Server source and install instructions live in [connectors/server](connectors/server/README.md). Run `npm ci --ignore-scripts --prefix connectors/server` and `npm test --prefix connectors/server` for protocol checks.
- Unity uses a local UPM package under connectors/unity. Godot uses connectors/godot/addons/bigbug. Unreal uses the editor Python plugin in connectors/unreal and Blender uses the sidebar add-on in connectors/blender. Use --engine to select a project explicitly when a folder has multiple project types.
- The Python build generates assets/models/library.json with sizes and SHA-256 checksums, and all five downloadable ZIPs in .private/connect. The MCP ZIP includes the GLBs for offline access. Only include assets licensed for redistribution. Optional search keywords go in each model's tags array in assets/models/catalog.json.
- GitHub Pages serves static files only. Each user runs the server locally. The optional HTTP transport is loopback-only and read-only.

### Editor integration tests

Run `python3 -B scripts/tests/unreal_import.py` to exercise the packaged plugin against a simulated Unreal API. For native testing, enable the plugin in an Unreal project, import a staged GLB and verify the mesh and materials in Content/BigBug. Repeat to check existing folders are skipped.

With the server dependencies installed and Blender 4.5 Python bindings (bpy) available, run `python scripts/tests/blender_import.py`. This creates a temporary .blend file, calls the MCP server and imports the resulting GLBs with the packaged add-on.

## Publish a game template

The homepage and [Game templates](templates.html) share a card deck. While assets/templates/catalog.json is empty, they display five preview concepts from scripts/build.py with artwork from scripts/covers.py. Once it has entries, the card row lists those templates with download links instead. Add an optional `"icon"` path to show a custom card icon. To publish a template:

1. Put the project source in a ZIP at .private/templates/<id>.zip, e.g. .private/templates/endless-runner.zip. Use a lowercase ID with hyphens. Include a README and license, and leave out build output and editor caches.
2. Add an entry to assets/templates/catalog.json:

```json
[{"id": "endless-runner", "name": "Endless runner", "engine": "Unity 2022.3", "platforms": ["Android","WebGL"], "description": "Lane switching, obstacles, coins and a score screen."}]
```

3. Run `python3 scripts/build.py` and `python3 scripts/check.py`, sync private files, then push. The page lists each template with a download button. Templates appear in the order of the catalog.
