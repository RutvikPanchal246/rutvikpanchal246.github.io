@tool
extends EditorPlugin

const REFRESH := "BigBug - Refresh Models"
const PLACE := "BigBug - Place Selected Model"

func _enter_tree() -> void:
	add_tool_menu_item(REFRESH, _refresh)
	add_tool_menu_item(PLACE, _place)

func _exit_tree() -> void:
	remove_tool_menu_item(REFRESH)
	remove_tool_menu_item(PLACE)

func _refresh() -> void:
	var fs := EditorInterface.get_resource_filesystem()
	if not fs.is_scanning():
		fs.scan()

func _place() -> void:
	var root := EditorInterface.get_edited_scene_root()
	var files := EditorInterface.get_selected_paths()
	if not root is Node3D:
		push_warning("Open a scene with a Node3D root first.")
		return
	if files.size() != 1 or files[0].get_base_dir() != "res://BigBug" or files[0].get_extension() != "glb":
		push_warning("Select one GLB in res://BigBug in the FileSystem dock.")
		return
	var model := load(files[0]) as PackedScene
	if not model:
		push_warning("Wait for Godot to finish importing the GLB.")
		return
	var instance := model.instantiate()
	var undo := get_undo_redo()
	undo.create_action("Place BigBug model")
	undo.add_do_method(root, "add_child", instance, true)
	undo.add_do_property(instance, "owner", root)
	undo.add_do_reference(instance)
	undo.add_undo_method(root, "remove_child", instance)
	undo.commit_action()
