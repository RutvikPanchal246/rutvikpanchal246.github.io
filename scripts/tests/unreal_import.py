"""Exercise the packaged Unreal Python plugin with a fake editor API, without UE."""
from pathlib import Path
import json
import runpy
import shutil
import sys
from tempfile import TemporaryDirectory
from unittest.mock import MagicMock, patch
from zipfile import ZipFile

with TemporaryDirectory() as tmp:
    root = Path(tmp).resolve()
    with ZipFile(".private/connect/bigbug-unreal.zip") as package:
        package.extractall(root)
    plugin = root / "BigBugAssets"
    descriptor = json.loads((plugin / "BigBugAssets.uplugin").read_text())
    assert descriptor['CanContainContent']
    assert 'PythonScriptPlugin' in {p['Name'] for p in descriptor['Plugins']}
    scripts = plugin / 'Content/Python'
    sys.path.insert(0, str(scripts))
    inbox = root / 'BigBug'
    inbox.mkdir()
    for name in ['pine', 'tent', 'fire', 'unexpected file']:
        shutil.copyfile('.private/models/pine.glb', inbox / (name + '.glb'))
    (inbox / 'redirect.glb').symlink_to(inbox / 'pine.glb')
    unreal = MagicMock()
    unreal.Paths.convert_relative_path_to_full.return_value = tmp
    existing = {'/Game/BigBug/tent'}
    unreal.EditorAssetLibrary.does_directory_exist.side_effect = existing.__contains__
    calls = []

    def ingest(tasks):
        for task in tasks:
            args = dict(c.args for c in task.set_editor_property.call_args_list)
            assert args['automated'] and args['save'] and not args['replace_existing']
            assert Path(args['filename']).parent == inbox
            assert args['destination_path'] == '/Game/BigBug/' + Path(args['filename']).stem
            existing.add(args['destination_path'])
            calls.append(args['destination_path'])
            task.get_editor_property.return_value = [args['destination_path'] + '/mesh']

    unreal.AssetToolsHelpers.get_asset_tools.return_value.import_asset_tasks.side_effect = ingest
    with patch.dict(sys.modules, {'unreal': unreal}):
        runpy.run_path(str(scripts / 'init_unreal.py'))
        menu = unreal.ToolMenus.get.return_value.extend_menu
        menu.assert_called_once_with('LevelEditor.MainMenu.Tools')
        menu.return_value.add_menu_entry.assert_called_once()
        command = unreal.ToolMenuEntry.return_value.set_string_command.call_args.args[2]
        assert command == 'import bigbug_assets_editor; bigbug_assets_editor.import_models()'
        import bigbug_assets_editor
        bigbug_assets_editor.import_models()
        bigbug_assets_editor.import_models()
        assert calls == ['/Game/BigBug/fire', '/Game/BigBug/pine']
        unreal.log_error.assert_not_called()
        print("Simulated Unreal menu, import, duplicate and symlink checks passed")
