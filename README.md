# BigBug Games

Static GitHub Pages site for developers. The homepage links to market trends, a free model library, interactive game mechanics, a challenge generator and the original Android catalog. The generated pages and local viewer bundle are checked in.

## Preview and publish

Run these commands at the project root with Python 3.9+.

```sh
python3 -B scripts/build.py
python3 scripts/check.py
python3 -m http.server 8109 --bind 127.0.0.1
```

Open http://127.0.0.1:8109/ over HTTP so modules, charts and 3D loading work. Edit templates in scripts/build.py, style in assets/style.css and interactions in assets/site.js and assets/mechanics.js. Rebuild after changing templates or catalogs.

Choose GitHub Actions under Settings → Pages → Build and deployment. Push to main or run “Refresh game charts and publish” manually. The workflow also runs daily at 02:23 UTC. It deploys a static artifact and never writes commits. Preview locally before publishing.

## Chart data

Run `python3 -B scripts/trends.py` with curl available to refresh assets/trends.json. Each date holds up to ten titles per source. Each row contains title, store URL, thumbnail URL and optional detail. Images load from the source when viewed.

- Android uses [AppBrain's US Google Play free game chart](https://www.appbrain.com/stats/google-play-rankings/top_free/game/us).
- iOS uses [Apple's US free games feed](https://itunes.apple.com/us/rss/topfreeapplications/limit=25/genre=6014/json).
- Steam uses [most played](https://store.steampowered.com/charts/mostplayed) and store metadata. This can include software.
- Web uses [itch.io's popular browser games feed](https://itch.io/games/platform-web/popular.xml).

Dates are UTC collection dates. A missing or incomplete platform is skipped independently. The weekly view counts 10 to 1 points per appearance and includes every distinct title. Only the latest seven calendar days are shown. GitHub Actions restores recent data from its cache. If evicted, history rebuilds from the checked-in snapshot and subsequent captures. No missing days are fabricated. Source availability, markup changes and rate limits can affect collection.

## Add a 3D model

The site needs no npm install for normal publishing. For asset development install Node.js 22+, Chrome and run `npm ci`. Use an original self-contained GLB, Y up, in meters with embedded materials, triangle meshes and no external dependencies. Keep uploads small. The viewer supports static meshes and animated GLB files. Include usage terms for your own additions.

1. Put the GLB in assets/models, e.g. assets/models/stone-well.glb. Optionally add stone-well.zip containing that same GLB plus OBJ, MTL, textures and license.
2. Keep the local preview server running and use a second terminal.

```sh
npm run add-model -- stone-well "Stone well" "Architecture"
npm run render -- stone-well
python3 -B scripts/build.py
python3 scripts/check.py
npm test
```

3. Review the preview and include the files, updated assets/models/catalog.json and generated pages in your next push. Move an entry into the first four positions to feature it on the homepage. To edit an existing entry update the manifest directly.

The woodland collection uses the terms in assets/models/LICENSE.txt. Run `npm run props` with zip installed to regenerate the seven static props and scene, `npm run viewer` after editing scripts/viewer.js, and `npm run render` to regenerate all thumbnails. The Three.js bundle loads on demand. Browser tests use local Chrome, intercept external images and check a simulated full week without changing any saved charts.

## Animated woodland animals

The [complete pack](assets/models/woodland-animals.zip) and individual animal ZIPs include Blender 4.5 sources, GLB exports, the [editing guide](assets/models/ANIMALS.txt) and license. Edit the native sources in Pose Mode using the Action Editor. Each model uses a single vertex-color material and one skinned mesh. The 19-bone rig uses rigid weights and independent joint controls. Enable looping in your game engine and move the character through the world in code.

To regenerate the entire collection from scratch, use Python with bpy 4.5.3 and run `python scripts/animals.py`. This replaces the generated asset files and will discard edits made directly inside the ZIPs. With the local preview server running, run `npm run render -- animals`, then rebuild the site and run the normal checks. Validate with `node scripts/tests/clips.mjs` and `python scripts/tests/animals.py` in the Blender Python environment. In MCP, search for the Animals category and use the ZIP format for editable files.

## Mechanics and challenges

Each study in assets/mechanics.js includes a Steam reference, a two-state SVG diagram, a design lesson and a prototype prompt. Add corresponding second-round rules in twists. Shared URLs include the study ID, rule variant, art direction and constraint. The generator runs entirely in the browser.

## Studio listings

Use `python3 -B scripts/sync.py` to refresh the public English Google Play developer catalog before building. Scheduled deployments try this too, falling back to checked-in listings on sync failure. The expected app IDs come from catalog.json. For a deliberate removal delete the entry and corresponding detail page. Keep new releases in the checked-in catalog to preserve them during outages. Configure social links in socials.json. Old app URLs and legal redirects are preserved.

## AI connectors

Open [Connect AI](connect.html) on the preview server. This page generates local setup commands for Claude Code, Claude Desktop, Codex and private ChatGPT tunnels. The site itself never receives a project path. The project-enabled server accepts model IDs only. The assistant stages GLBs locally. Use the editor plugin to finish importing or placing them.

- Server source and install instructions live in [connectors/server](connectors/server/README.md). Run `npm ci --ignore-scripts --prefix connectors/server` and `npm test --prefix connectors/server` for protocol checks.
- Unity uses a local UPM package under connectors/unity. Godot uses connectors/godot/addons/bigbug. Unreal uses the editor Python plugin in connectors/unreal and Blender uses the sidebar add-on in connectors/blender. Use --engine to select a project explicitly when a folder has multiple project types.
- The Python build generates assets/models/library.json with sizes and SHA-256 checksums, and all five downloadable ZIPs in assets/connect. The MCP ZIP includes the GLBs for offline access. Only include assets licensed for redistribution. Optional search keywords go in each model's tags array in assets/models/catalog.json.
- GitHub Pages serves static files only. Each user runs the server locally. The optional HTTP transport is loopback-only and read-only.

### Editor integration tests

Run `python3 -B scripts/tests/unreal_import.py` to exercise the packaged plugin against a simulated Unreal API. For native testing, enable the plugin in an Unreal project, import a staged GLB and verify the mesh and materials in Content/BigBug. Repeat to check existing folders are skipped.

With the server dependencies installed and Blender 4.5 Python bindings (bpy) available, run `python scripts/tests/blender_import.py`. This creates a temporary .blend file, calls the MCP server and imports the resulting GLBs with the packaged add-on.

## Triangle controls, resurfacing and LOD packs

Open any of the 13 catalog models to edit geometry locally. Enter a target between 10% and 400% of the original triangle count. The preview reports the measured result. Below 100%, meshoptimizer simplifies separate components and keeps small features. Above 100%, long edges split first. The smoothing slider blends flat subdivision with Loop-style rounding and smooth normals. At 0% subdivision preserves the existing facets. Upscaling cannot reconstruct details missing from the original. Check thin joints, silhouettes and hard edges before using an edited asset.

The edited GLB retains the source skeleton and animations. LOD packs use the selected target and approximately 70%, 45% and 25% of it, each computed directly from the original. Repeated levels are skipped. Check levels.json and set distances in the target engine. ZIPs with Blender sources remain the original files.

Edit scripts/optimizer.js and run `npm run optimizer` to regenerate the shared ES module including dependency licenses. The browser loads it in assets/mesh-worker.js. The Python site build includes the same module in the MCP archive. Run `node scripts/tests/optimizer.mjs` for mesh, skin, animation and LOD checks, and `node scripts/tests/optimizer-ui.mjs` with the preview server running for download and visual checks.

The current pipeline supports the catalog's flat-color props and single-bone-per-vertex animal parts. Avoid arbitrary textured, morph-target or blended-weight meshes until the supported attribute set is expanded. Original downloads are available independently of geometry editing.
