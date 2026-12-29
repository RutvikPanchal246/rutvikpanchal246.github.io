# BigBug Asset MCP

Requires Node.js 22 or later. Extract this folder somewhere permanent, outside your game project. In a terminal in this folder run `npm ci --ignore-scripts`, then `npm test`. Keep this folder together.

## Connect

Use absolute paths in the following commands. Omit `--project "/absolute/project"` for read-only browsing. Replace example paths before running. Choose a project you trust. A connected assistant with project access can add catalog models without asking you for the destination again. Only share the connection with trusted users.

Claude Code

    claude mcp add --transport stdio --scope user bigbug -- node "/absolute/server.mjs" --project "/absolute/project"

Codex

    codex mcp add bigbug -- node "/absolute/server.mjs" --project "/absolute/project"

Claude Desktop

Merge this entry into the existing mcpServers object in your desktop config and restart. Use forward slashes for Windows paths.

    {"bigbug":{"command":"node","args":["/absolute/server.mjs","--project","/absolute/project"]}}

ChatGPT

Use the [OpenAI Secure MCP Tunnel guide](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels) to provision a private tunnel and configure the tunnel client credentials locally. Select the stdio sample with `node /absolute/server.mjs --project /absolute/project` as the MCP command, quoting paths with spaces. In ChatGPT add a custom MCP server under Plugins, select Tunnel, choose your tunnel and review access. Availability depends on your plan and workspace permissions. Keep the tunnel running. Do not publish a project-enabled endpoint.

## Tools and behavior

Ask “Search for a pine under 200 triangles and import it into my configured project.” Use search_models (query, category, max_triangles, offset), get_model_details (id), download_model (id, format glb or zip) or import_model (id). Download returns a link. Import writes a GLB into Assets/BigBug in Unity or res://BigBug in Godot. For Unreal or Blender, choose the folder containing a .uproject or saved .blend file. The server stages GLBs in the adjacent BigBug directory. If multiple engines share a folder, add --engine unity, godot, unreal or blender to the launch command. The editor handles actual import. Use the corresponding BigBug plugin to refresh and place the selected model. Existing differing files are left unchanged. Publishing a new model file uses a hard link within the target directory, so use a filesystem that supports hard links.

In Unreal Engine, extract the BigBugAssets plugin folder into your project’s Plugins folder, enable BigBug Assets and its Python and editor scripting dependencies, and restart. Tools → BigBug: Import New Models imports staged GLBs via Interchange into /Game/BigBug. It skips existing model directories. Drag the new assets into your level.

In Blender, install the Blender ZIP with Preferences → Add-ons → Install from Disk. Enable BigBug Assets. Save your .blend file first, then use the 3D Viewport sidebar → BigBug in Object Mode. Click Refresh models, then Import for the model you want. Each click creates another instance.

The server refreshes the public manifest on demand every five minutes. It uses matching bundled GLBs when possible and verifies each GLB against the manifest before writing. It trusts the BigBug site as asset publisher. Pass --offline to pin the included catalog. Run `node server.mjs --http` for read-only local Streamable HTTP at http://127.0.0.1:8787/mcp. This loopback address cannot be used directly as a public ChatGPT URL.

[Setup and plugins](https://rutvikpanchal246.github.io/connect.html) · [Model library](https://rutvikpanchal246.github.io/models.html)

## Optimizer tools (v1.2)

- `optimize_model` accepts id and target_triangles (10% to 400% of the source). It returns the measured count, file size and browser preview URL. Above the original count, use smoothing from 0 (flat subdivision) to 100 (rounded surface). The default is 80. Detail targets are approximate.
- `generate_lods` accepts id, optional target_triangles and smoothing. It reports up to four decreasing levels. Use Download LOD pack in the linked preview, or set save_to_project to true in a project-enabled session to export the ZIP and individual GLBs.
- Both tools default to preview only. Set save_to_project to true to stage assets under new filenames. Alternatively, pass target_triangles and optional smoothing to import_model to stage a single edited GLB. The editor still controls placement and LOD switching.
- Example request: “Resurface the fox to 6,592 triangles with smoothing 90 and save the resulting LODs in my project.”

The service runs on your machine. Geometry changes preserve the catalog rigs and animation tracks. The original Blender source files remain available in the original asset ZIPs. For sharp-edged props, try smoothing 0 before increasing it.
