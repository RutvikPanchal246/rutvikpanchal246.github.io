"""Reopen every shipped source, evaluate its poses, then change a key in memory."""
import bpy, mathutils
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

with TemporaryDirectory() as tmp:
    with ZipFile('.private/models/woodland-animals.zip') as source:
        source.extractall(tmp)
    files=list(Path(tmp).glob('*.blend'))
    assert len(files)==6
    for path in files:
        bpy.ops.wm.open_mainfile(filepath=str(path))
        rig=bpy.context.object
        scene=bpy.context.scene
        assert rig.type=='ARMATURE' and len(rig.pose.bones)==19
        assert len(bpy.data.materials)>=1 and len(bpy.data.meshes)==1
        assert set(bpy.data.actions.keys())=={'Idle','Walk','Run','Forage'}
        for action in bpy.data.actions:
            rig.animation_data.action=action
            assert action.use_fake_user
            start,end=map(int,action.frame_range)
            def pose(frame):
                scene.frame_set(frame)
                return [v for bone in rig.pose.bones for row in bone.matrix for v in row]
            initial,mid,final=pose(start),pose(start+(end-start)//4),pose(end)
            assert max(abs(a-b) for a,b in zip(initial,final))<.0001
            assert max(abs(a-b) for a,b in zip(initial,mid))>.005
            head=rig.pose.bones['Head']
            head.rotation_quaternion.rotate(mathutils.Euler((.15,0,0)))
            assert head.keyframe_insert(data_path='rotation_quaternion',frame=start+1,group='Head')
        print(path.name,'four editable looping actions')
