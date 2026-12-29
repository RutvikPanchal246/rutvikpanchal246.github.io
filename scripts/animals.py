"""Generate the woodland animals with Blender 4.5 (bpy), from the repository root."""
from math import sin, cos, pi, atan2, acos, sqrt
from pathlib import Path
from collections import defaultdict
import json
import struct
import tempfile
import zipfile
import bpy
from mathutils import Vector, Quaternion

PUBLIC = Path('assets/models').resolve()
DEST = Path('.private/models').resolve()
# Body height, rump width, half length, chest depth, head radius, overall scale, coat colors.
SPECIES = {
    'fox':     (.76,.27,.57,.30,.34,.68,'E86623','FFF0CD','462E35'),
    'bear':    (.84,.46,.66,.51,.42,1.14,'8C5034','E9B57C','51302A'),
    'rabbit':  (.44,.28,.34,.30,.30,.39,'D5B18B','FFF6DB','99634D'),
    'deer':    (1.08,.31,.60,.36,.29,.98,'BA6534','FFE6BB','502C26'),
    'raccoon': (.56,.29,.46,.33,.31,.60,'89929B','F4EEE0','333244'),
    'boar':    (.65,.39,.58,.42,.36,.80,'775052','E39C8F','3B2A36'),
}
CLIPS = {'Idle':48, 'Walk':24, 'Run':16, 'Forage':64}
TAU = 2*pi
INK='211C2A'
PINK='FF9E93'


def animal(kind, out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.render.fps=24
    height,width,length,depth,r,scale,coat,cream,dark=SPECIES[kind]
    rabbit,fox,bear,deer,mask,boar=[kind==k for k in ('rabbit','fox','bear','deer','raccoon','boar')]
    verts,faces,colors=[],[],[]
    weights=defaultdict(list)
    skeleton={}
    def bone(name,start,end,parent=None):
        skeleton[name]=(Vector(start)*scale,Vector(end)*scale,parent)

    def face(points,c):
        faces.append(points)
        colors.append(c)

    # Cross sections are listed from base to tip. End caps share their edge vertices.
    def sweep(owner,sections,c,n=8,axis=(0,0,1)):
        direction=Vector(axis).normalized()
        u=Vector((1,0,0))
        if abs(direction.x)>.9:
            u=Vector((0,1,0))
        v=direction.cross(u).normalized()
        u=v.cross(direction)
        for j,(point,a,b) in enumerate(sections):
            start=len(verts)
            for i in range(n):
                angle=(i+.5)*TAU/n
                weights[owner].append(len(verts))
                verts.append((Vector(point)+a*cos(angle)*u+b*sin(angle)*v)*scale)
            if not j:
                face(list(range(start,start+n))[::-1],c[0] if isinstance(c,list) else c)
            else:
                for i in range(n):
                    p=start+i
                    q=start+(i+1)%n
                    face([p-n,q-n,q,p],c[j-1] if isinstance(c,list) else c)
        face(list(range(start,start+n)),c[-1] if isinstance(c,list) else c)

    def oval(owner,p,dims,c,n=8):
        x,y,z=p
        a,b,h=dims
        sweep(owner,[((x,y,z+h*t),a*w,b*w) for t,w in
             [(-1,.38),(-.48,.91),(.18,1.05),(.79,.71),(1,.29)]],c,n)

    def limb(owner,a,b,w1,w2,color,n=6):
        sweep(owner,[(a,w1,w1),(b,w2,w2)],color,n,Vector(b)-Vector(a))

    bone('Root',(0,0,0),(0,-.2,0))
    bone('Body',(0,0,height),(0,-length*.6,height),'Root')
    oval('Body',(0,0,height),(width,length*1.25,depth),coat,10)
    # The neck and head have independent controls, including on the short-necked species.
    neck=(0,-length*.66,height+.08)
    hy=-length*1.19
    hz=height+(.56 if deer else .11 if boar else .26 if rabbit else .20)
    head=(0,hy,hz)
    bone('Neck',neck,head,'Body')
    bone('Head',head,(0,hy-r,hz),'Neck')
    limb('Neck',neck,head,width*.92,r*.73,coat,8)
    if fox or deer or bear:
        oval('Neck',(0,neck[1]-.10,height-.02),(width*.76,.155,depth*.81),cream,8)
    oval('Head',head,(r*1.09,r*.96,r),coat,10)

    def local(x,y,z):
        return (x*r,hy+y*r,hz+z*r)

    reach=1.55 if fox or boar or deer else 1.24 if not rabbit else 1.04
    if boar:
        limb('Head',local(0,-.52,-.18),local(0,-1.41,-.23),r*.62,r*.41,coat,8)
        oval('Head',local(0,-1.42,-.24),(r*.49,r*.19,r*.37),cream,8)
    else:
        oval('Head',local(0,-.78,-.31),(r*.68,(reach-.75)*r,r*.43),cream,8)
        oval('Head',local(0,-reach,-.15),(r*.23,r*.15,r*.145),PINK if rabbit else INK,6)
    for sign,side in ((1,'L'),(-1,'R')):
        if mask:
            oval('Head',local(sign*.55,-.72,.09),(r*.51,r*.23,r*.39),dark,7)
            oval('Head',local(sign*.55,-.62,.46),(r*.40,r*.16,r*.14),cream,6)
        if fox:
            oval('Head',local(sign*.65,-.48,-.33),(r*.55,r*.35,r*.31),cream,6)
        if boar:
            oval('Head',local(sign*.21,-1.58,-.22),(r*.083,r*.06,r*.125),dark,5)
            limb('Head',local(sign*.52,-.95,-.49),local(sign*.78,-1.17,.04),.047,.009,'FFF3D5')
        eye_y=-1.002 if mask else -.81
        oval('Head',local(sign*.57,eye_y,.115),(r*.139,r*.122,r*.18),INK,7)
        oval('Head',local(sign*.55,eye_y-.116,.18),(r*.064,)*3,'FFFFFF',5)
        ear='Ear.'+side
        start=local(sign*.59,-.03,.60)
        end=local(sign*(1.49 if deer else 1 if not rabbit else .87),.20,
                  2.88 if rabbit else 1.12 if deer or boar else 1.68 if fox else 1.36)
        bone(ear,start,end,'Head')
        if bear:
            oval(ear,local(sign*.84,0,.82),(r*.39,r*.23,r*.39),coat)
            oval(ear,local(sign*.84,-.18,.82),(r*.245,r*.08,r*.23),dark,7)
        else:
            mid=Vector(start).lerp(Vector(end),.46)
            sweep(ear,[(start,r*.37,r*.24),(mid,r*.34,r*.22),(end,r*.07,r*.07)],
                  [coat,dark if fox or mask else coat],6,Vector(end)-Vector(start))
            a=Vector(start).lerp(Vector(end),.14)
            b=Vector(start).lerp(Vector(end),.81)
            a.y-=r*.224
            b.y-=r*.125
            limb(ear,a,b,r*.16,r*.04,PINK if rabbit or fox else cream,5)
        if deer:
            a=local(sign*.42,.16,.72)
            b=local(sign*.81,.39,1.87)
            limb('Head',a,b,.056,.036,dark)
            limb('Head',b,local(sign*1.19,.36,2.46),.039,.009,dark)
            limb('Head',Vector(a).lerp(Vector(b),.68),local(sign*.43,.1,2.17),.036,.008,dark)
            for j in range(5):
                y=(j-2)*.136
                oval('Body',(sign*width*.936,y,height+.08+.056*(j%2)),(.024,.043,.042),cream,5)
        if boar:
            for i in range(3):
                y=.04+i*.128
                limb('Body',(sign*.12,y,height+depth*.75),(sign*.11,y+.17,height+depth*1.21),.092,.008,dark)

    tailstart=(0,length*.94,height+.10)
    tip=(0,length+(.90 if fox else .79 if mask else .21),height+(.42 if fox else -.15 if mask else .24))
    bone('Tail',tailstart,tip,'Body')
    if fox or mask:
        widths=[.083,.146,.185,.19,.17,.128,.06,.015]
        stripes=[coat]*5+[cream]*2 if fox else [dark,coat,dark,coat,dark,coat,dark]
        sections=[]
        for i,w in enumerate(widths):
            p=Vector(tailstart).lerp(Vector(tip),i/7)
            p.z-=.14*sin(pi*i/7)
            sections.append((p,w,w))
        sweep('Tail',sections,stripes,8,Vector(tip)-Vector(tailstart))
    else:
        oval('Tail',Vector(tailstart).lerp(Vector(tip),.53),(.116,.14,.121),cream if deer or rabbit else coat,7)

    legs=[]
    for front in (True,False):
        for sign,side in ((1,'L'),(-1,'R')):
            prefix='Front' if front else 'Hind'
            thigh,shin,foot=[prefix+s+'.'+side for s in ('Upper','Lower','Paw')]
            x=sign*width*.63
            y=length*(-.72 if front else .70)
            ankle=.058 if rabbit else .085
            hip=height-.02
            bend=1 if front else -1
            offset=(hip-ankle)*(.24 if not rabbit else .34)
            a=(x,y,hip)
            b=(x,y+bend*offset,(hip+ankle)*.5)
            c=(x,y,ankle)
            bone(thigh,a,b,'Body')
            bone(shin,b,c,thigh)
            bone(foot,c,(x,y-.11,ankle),shin)
            thick=width*(.31 if deer else .41 if fox else .455)
            if rabbit and not front:
                thick*=1.29
            limb(thigh,a,b,thick*1.16,thick*.76,coat,7)
            oval(thigh,b,(thick*.78,)*3,coat,6)
            limb(shin,b,c,thick*.69,thick*.50,dark if fox or mask else coat)
            pawlen=thick*(1.57 if rabbit and not front else .89 if deer else 1.17)
            oval(foot,(x,y-pawlen*.27,ankle),(thick*.77,pawlen,ankle),
                 cream if rabbit else dark,7)
            legs.append((front,sign,thigh,shin,foot,hip-ankle,offset,bend))

    arm=bpy.data.armatures.new('Woodland FK')
    rig=bpy.data.objects.new(kind.title()+' Rig',arm)
    scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig
    rig.select_set(True)
    rig.show_in_front=True
    arm.display_type='STICK'
    bpy.ops.object.mode_set(mode='EDIT')
    for name,(a,b,parent) in skeleton.items():
        bone_data=arm.edit_bones.new(name)
        bone_data.head,bone_data.tail=a,b
        if parent:
            bone_data.parent=arm.edit_bones[parent]
        bone_data.use_deform=name!='Root'
    bpy.ops.object.mode_set(mode='OBJECT')
    mesh=bpy.data.meshes.new(kind.title()+' Geometry')
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    obj=bpy.data.objects.new(kind.title()+' Skin',mesh)
    scene.collection.objects.link(obj)
    obj.parent=rig
    mod=obj.modifiers.new('Woodland rig','ARMATURE')
    mod.object=rig
    for name,indices in weights.items():
        obj.vertex_groups.new(name=name).add(indices,1,'REPLACE')
    attr=mesh.color_attributes.new(name='Coat',type='BYTE_COLOR',domain='CORNER')
    for poly,c in zip(mesh.polygons,colors):
        color=[int(c[i:i+2],16)/255 for i in (0,2,4)]+[1]
        for i in poly.loop_indices:
            attr.data[i].color_srgb=color
    mat=bpy.data.materials.new('Coat • Vertex Colors')
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    shader=nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value=.88
    color=nodes.new('ShaderNodeVertexColor')
    color.layer_name='Coat'
    color.location=(-420,230)
    mat.node_tree.links.new(color.outputs[0],shader.inputs['Base Color'])
    mesh.materials.append(mat)
    # Author sparse FK keys. Convert desired parent-relative turns to bone-local axes.
    rig.animation_data_create()
    def turn(name,angle,axis,frame):
        pose=rig.pose.bones[name]
        vec=pose.bone.matrix_local.to_quaternion().inverted() @ Vector(axis)
        pose.rotation_quaternion=Quaternion(vec,angle)
        pose.keyframe_insert(data_path='rotation_quaternion',frame=frame,group=name)
    X=(1,0,0)
    Z=(0,0,1)
    for clip,frames in CLIPS.items():
        action=bpy.data.actions.new(clip)
        action.use_fake_user=True
        rig.animation_data.action=action
        running=clip=='Run'
        moving=running or clip=='Walk'
        steps=16 if moving else 12
        for i in range(steps+1):
            t=i/steps
            f=1+frames*t
            phase=t*TAU
            sniff=(.5-.5*cos(phase)) if clip=='Forage' else 0
            drop=.015*sin(phase)-.10*sniff
            if moving:
                drop=-(.055 if running else .021)*(.5+.5*cos(phase*2))
            if rabbit and moving:
                drop=.115*max(0,sin(phase))-.032*max(0,-sin(phase))
            body=rig.pose.bones['Body']
            body.location=body.bone.matrix_local.to_quaternion().inverted() @ Vector((0,0,drop*scale))
            body.keyframe_insert(data_path='location',frame=f,group='Body')
            turn('Neck',.048*sin(phase*2)+sniff*(1.78 if deer else .91),X,f)
            turn('Head',.053*sin(phase+.4)+sniff*((-.22 if deer else .44)+.11*sin(6*phase)),X,f)
            turn('Tail',(.19 if moving else .32)*sin(phase*2),Z,f)
            for side,sign in (('L',1),('R',-1)):
                turn('Ear.'+side,.11*sin(phase*2+sign)+.20*sniff,X,f)
            for front,sign,upper,lower,paw,h,offset,bend in legs:
                # Equal-length two-link solve keeps planted paws level during the stance.
                dy=lift=0
                if moving:
                    p=(t+(0 if front else .5)+(0 if sign>0 else .5))%1
                    if not running and not rabbit and not front:
                        p=(p+.20)%1
                    if rabbit:
                        p=(t+.04 if front else t-.08)%1
                    stride=(.49 if running else .30)*h
                    dy=-stride*((1-4*p) if p<.5 else -cos((p-.5)*TAU))
                    lift=(.33 if running else .20)*h*max(0,-sin(p*TAU))
                    if rabbit:
                        lift+=max(0,drop)
                vertical=h+drop-lift
                half=sqrt((h/2)**2+offset**2)
                delta=bend*(acos(min(1,sqrt(vertical**2+dy**2)/(2*half)))-atan2(offset,h/2))
                swing=atan2(dy,vertical)
                turn(upper,swing+delta,X,f)
                turn(lower,-2*delta,X,f)
                turn(paw,-swing+delta+.32*lift/h,X,f)
    rig.animation_data.action=bpy.data.actions['Idle']
    scene.frame_start=1
    scene.frame_end=49
    scene.frame_set(1)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.shading.color_type='VERTEX'
                space.region_3d.view_location=(0,0,height*scale)
                space.region_3d.view_distance=3.5*scale
                space.region_3d.view_rotation=Quaternion((0,0,1),.65) @ Quaternion((1,0,0),1.25)
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(kind+'.blend')),compress=True)
    glb=DEST/(kind+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',export_animation_mode='ACTIONS',
                              export_armature_object_remove=True,export_anim_slide_to_zero=True,export_frame_range=False,export_frame_step=1,export_vertex_color='MATERIAL',
                              export_optimize_animation_keep_anim_armature=False)
    data=glb.read_bytes()
    doc=json.loads(data[20:20+struct.unpack_from('<I',data,12)[0]])
    assert {a['name'] for a in doc['animations']}==set(CLIPS)
    assert len(doc['meshes'])==len(doc['meshes'][0]['primitives'])==len(doc['skins'])==1
    primitive=doc['meshes'][0]['primitives'][0]
    assert 'COLOR_0' in primitive['attributes']
    tris=doc['accessors'][primitive['indices']]['count']//3
    print(kind,tris,len(data))
    return dict(id=kind,name={'fox':'Red fox','bear':'Brown bear','rabbit':'Wild rabbit','deer':'Woodland stag','raccoon':'Raccoon','boar':'Wild boar'}[kind],
                category='Animals',triangles=tris,zip=True,animations=list(CLIPS),
                tags=['animal','wildlife','forest','animated','rigged','mobile','blender','low poly',*CLIPS])


if __name__=='__main__':
    manifest=PUBLIC/'catalog.json'
    old=[m for m in json.loads(manifest.read_text()) if m['id'] not in SPECIES]
    with tempfile.TemporaryDirectory() as tmp:
        folder=Path(tmp)
        items=[animal(key,folder) for key in SPECIES]
        with zipfile.ZipFile(DEST/'woodland-animals.zip','w',zipfile.ZIP_DEFLATED) as pack:
            for key in SPECIES:
                with zipfile.ZipFile(DEST/(key+'.zip'),'w',zipfile.ZIP_DEFLATED) as single:
                    for file in (folder/(key+'.blend'),DEST/(key+'.glb'),PUBLIC/'LICENSE.txt',PUBLIC/'ANIMALS.txt'):
                        single.write(file,file.name)
                        if file.suffix!='.txt' or key=='fox':
                            pack.write(file,file.name)
    manifest.write_text(json.dumps(old+items,indent=2)+'\n')
