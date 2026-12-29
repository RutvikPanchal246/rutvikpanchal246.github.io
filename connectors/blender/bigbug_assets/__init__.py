"""A local inbox for GLBs delivered beside a saved Blender project."""
bl_info = {
    "name": "BigBug Assets",
    "author": "BigBug Games",
    "version": (1, 1, 0),
    "blender": (4, 2, 0),
    "location": "3D Viewport > Sidebar > BigBug",
    "description": "Import BigBug models into the current scene",
    "category": "Import-Export",
}

from pathlib import Path
import re
import bpy


def inbox():
    if not bpy.data.filepath:
        return None
    path = Path(bpy.data.filepath).resolve().parent / "BigBug"
    return path if path.is_dir() and path.resolve() == path else None


def models():
    folder = inbox()
    if folder:
        for path in sorted(folder.glob("*.glb")):
            if (re.fullmatch(r"[a-z][a-z0-9-]{0,63}\.glb", path.name)
                    and not path.is_symlink() and path.is_file()):
                yield path


class BIGBUG_OT_import(bpy.types.Operator):
    bl_idname = "bigbug.import_glb"
    bl_label = "Import BigBug model"
    bl_options = {'REGISTER', 'UNDO'}
    filename: bpy.props.StringProperty(options={'HIDDEN'})

    def execute(self, context):
        path = next((p for p in models() if p.name == self.filename), None)
        if not path or context.mode != 'OBJECT':
            self.report({'WARNING'}, "Select an available model in Object Mode")
            return {'CANCELLED'}
        try:
            result = bpy.ops.import_scene.gltf(filepath=str(path))
        except (RuntimeError, AttributeError, OSError) as exc:
            self.report({'ERROR'}, f"Check the glTF importer. {exc}")
            return {'CANCELLED'}
        if 'FINISHED' not in result:
            return {'CANCELLED'}
        self.report({'INFO'}, f"Imported {path.name}")
        return {'FINISHED'}


class BIGBUG_OT_refresh(bpy.types.Operator):
    bl_idname = "bigbug.refresh"
    bl_label = "Refresh models"

    def execute(self, context):
        for area in context.screen.areas:
            if area.type == 'VIEW_3D':
                area.tag_redraw()
        return {'FINISHED'}


class BIGBUG_PT_models(bpy.types.Panel):
    bl_label = "BigBug Assets"
    bl_idname = "BIGBUG_PT_models"
    bl_space_type = 'VIEW_3D'
    bl_region_type = 'UI'
    bl_category = "BigBug"

    def draw(self, context):
        layout = self.layout
        if not bpy.data.filepath:
            layout.label(text="Save this .blend file first.")
            return
        layout.operator("bigbug.refresh", icon='FILE_REFRESH')
        entries = list(models())
        if not entries:
            layout.label(text="Waiting for GLBs in //BigBug")
            return
        if context.mode != 'OBJECT':
            layout.label(text="Switch to Object Mode to import.")
        col = layout.column()
        col.enabled = context.mode == 'OBJECT'
        for entry in entries:
            op = col.operator("bigbug.import_glb", text="Import " + entry.stem, icon='IMPORT')
            op.filename = entry.name


classes = (BIGBUG_OT_import, BIGBUG_OT_refresh, BIGBUG_PT_models)


def register():
    for cls in classes:
        bpy.utils.register_class(cls)


def unregister():
    for cls in reversed(classes):
        bpy.utils.unregister_class(cls)
