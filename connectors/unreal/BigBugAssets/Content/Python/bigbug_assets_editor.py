"""Editor-only ingestion of BigBug files using the engine's registered GLB importer."""
from pathlib import Path
import re
import unreal


def import_models():
    folder = Path(unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_dir())).resolve() / "BigBug"
    if not folder.is_dir() or folder.resolve() != folder:
        unreal.log_warning("BigBug: use import_model to stage GLBs in the project's BigBug folder.")
        return
    tools = unreal.AssetToolsHelpers.get_asset_tools()
    imported = skipped = failed = 0
    for path in sorted(folder.glob("*.glb")):
        if (not re.fullmatch(r"[a-z][a-z0-9-]{0,63}\.glb", path.name)
                or path.is_symlink() or not path.is_file()):
            continue
        dest = "/Game/BigBug/" + path.stem.replace("-", "_")
        if unreal.EditorAssetLibrary.does_directory_exist(dest):
            skipped += 1
            continue
        try:
            task = unreal.AssetImportTask()
            for key, value in {
                "filename": str(path), "destination_path": dest,
                "automated": True, "replace_existing": False, "save": True
            }.items():
                task.set_editor_property(key, value)
            tools.import_asset_tasks([task])
            if not task.get_editor_property("imported_object_paths"):
                raise RuntimeError("No imported objects. Check the Interchange glTF importer.")
            imported += 1
        except Exception as error:
            failed += 1
            unreal.log_error(f"BigBug: {path.name}: {error}")
    unreal.log(f"BigBug: {imported} imported, {skipped} existing folders skipped, {failed} failed. See Content/BigBug.")


def register():
    menus = unreal.ToolMenus.get()
    if not menus:
        return
    menu = menus.extend_menu("LevelEditor.MainMenu.Tools")
    entry = unreal.ToolMenuEntry(
        name="BigBugImportModels", type=unreal.MultiBlockType.MENU_ENTRY)
    entry.set_label("BigBug: Import New Models")
    entry.set_tool_tip("Import new project BigBug GLBs into Content/BigBug")
    entry.set_string_command(unreal.ToolMenuStringCommandType.PYTHON, "",
                             "import bigbug_assets_editor; bigbug_assets_editor.import_models()")
    menu.add_menu_entry("BigBug", entry)
    menus.refresh_all_widgets()
