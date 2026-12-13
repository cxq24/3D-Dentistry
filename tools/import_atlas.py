"""Build atlas surfaces from BodyParts3D 4.0 IS-A OBJ files. No synthetic tissue layers."""
from pathlib import Path
from zipfile import ZipFile
import re, sys, json
import numpy as np
import trimesh

# Database Center for Life Science, isa_element_parts.txt and isa_parts_list_e.txt.
# Each arch is ordered from the central incisor to the second molar.
elements = {
    1: [1279,1280,1281,1277,1278,1276,1275],
    2: [1265,1266,1267,1262,1264,1261,1263],
    3: [1258,1259,1260,1255,1257,1254,1256],
    4: [1272,1273,1274,1269,1271,1268,1270],
}
names = ['中切牙','侧切牙','尖牙','第一前磨牙','第二前磨牙','第一磨牙','第二磨牙']
terms = ['central incisor','lateral incisor','canine','first premolar','second premolar','first molar','second molar']
kinds = ['切牙','切牙','尖牙','前磨牙','前磨牙','磨牙','磨牙']
catalog = []
meshes = {}
root=Path(sys.argv[1])
archive=ZipFile(root) if root.is_file() else None

def export(key, parts, yaw=0, upright=False, extras=()):
    # Source coordinates are patient-left, posterior, superior. Keep anatomical sides.
    scene=trimesh.Scene()
    for fdi in parts:
        scene.add_geometry(meshes[fdi].copy(),node_name='fdi'+fdi,geom_name='fdi'+fdi)
    for key_id in extras:
        scene.add_geometry(meshes[key_id].copy(),node_name=key_id,geom_name=key_id)
    def rotate(deg,axis):
        scene.apply_transform(trimesh.transformations.rotation_matrix(np.deg2rad(deg),axis))
    rotate(-90,[1,0,0])
    rotate(yaw,[0,1,0])
    if upright:
        # Align the longitudinal axis in a labial / buccal view by rigid rotation only.
        verts=scene.to_geometry().vertices
        y=verts[:,1]
        delta=verts[y>np.quantile(y,.78)].mean(0)-verts[y<np.quantile(y,.22)].mean(0)
        scene.apply_transform(trimesh.geometry.align_vectors(delta,[0,1,0]))
    scene.apply_translation(-scene.bounds.mean(axis=0))
    scene.apply_scale(3.93/max(scene.extents))
    data=scene.to_geometry()
    assert np.isfinite(data.vertices).all() and len(data.faces)>500
    Path('public/models/'+key+'.glb').write_bytes(scene.export(file_type='glb',include_normals=True))

for q,items in elements.items():
    side='左' if q in [2,3] else '右'
    jaw='上颌' if q<=2 else '下颌'
    for i,num in enumerate(items):
        fdi=str(q)+str(i+1)
        key='fdi'+fdi
        filename='FJ'+str(num)+'.obj'
        raw=archive.read('isa_BP3D_4.0_obj_99/'+filename) if archive else (root/filename).read_bytes()
        header=raw[:600].decode()
        assert '# File ID : FJ'+str(num)+'\n' in header
        original=re.search('English name : (.+)',header)[1]
        expected=('left' if side=='左' else 'right')+' '+('upper' if q<=2 else 'lower')+' '+terms[i]+' tooth'
        assert original.lower().replace('secondary ','')==expected,(key,original)
        from io import BytesIO
        mesh=trimesh.load(BytesIO(raw),file_type='obj',process=False)
        assert (mesh.centroid[0]>0)==(side=='左') and (mesh.centroid[2]>1456)==(q<=2)
        meshes[fdi]=mesh
        export(key,[fdi],(1 if side=='右' else -1)*[10,30,49,62,71,76,81][i],True)
        catalog.append(dict(id=key,title=jaw+side+names[i],english=expected.replace(' tooth','').title(),fdi=fdi,jaw=jaw,kind=kinds[i],
            file='FJ'+str(num),fma=re.search('Concept ID : (FMA[0-9]+)',header)[1],original=original))
for key,title,en,jaw,qs in [('upperArch','上颌恒牙列','Maxillary arch','上颌','12'),('lowerArch','下颌恒牙列','Mandibular arch','下颌','34'),('bothArches','上下颌恒牙列','Permanent dentition','','1234')]:
    ids=[s for s in meshes if s[0] in qs]
    export(key,ids)
    catalog.append(dict(id=key,title=title,english=en,fdi='',jaw=jaw,kind='牙列',parts=ids))

# Keep the original right/left coordinate system and inter-structure positions.
structures = {
    'FJ1252': ('FMA59763','Gingiva of upper jaw'),
    'FJ1253': ('FMA59764','Gingiva of lower jaw'),
    'FJ3269': ('FMA53650','Left maxilla'),
    'FJ3375': ('FMA53649','Right maxilla'),
    'FJ3289': ('FMA52748','Mandible'),
}
for code,(fma,name) in structures.items():
    filename = code+'.obj'
    raw = archive.read('isa_BP3D_4.0_obj_99/'+filename) if archive else (root/filename).read_bytes()
    header=raw[:600].decode().splitlines()
    assert all('# '+key+' : '+value in header for key,value in [
        ('File ID',code), ('Concept ID',fma), ('English name',name)])
    meshes[code]=trimesh.load(BytesIO(raw),file_type='obj',process=False)

def group(key,title,en,category,quadrants,positions='1234567',extras=(),yaw=0):
    ids=[q+n for q in quadrants for n in positions]
    export(key,ids,yaw=yaw,extras=extras)
    jaw='上颌' if set(quadrants)<=set('12') else '下颌' if set(quadrants)<=set('34') else ''
    side='右侧' if set(quadrants)<=set('14') else '左侧' if set(quadrants)<=set('23') else ''
    catalog.append(dict(id=key,title=title,english=en,fdi='',jaw=jaw,side=side,
                        kind='牙列',topic=category,parts=ids,
                        extras={k:structures[k][0] for k in extras}))

for level,prefix,qs in [('upper','上颌','12'), ('lower','下颌','34'), ('both','上下颌','1234')]:
    gums={'upper':['FJ1252'],'lower':['FJ1253'],'both':['FJ1252','FJ1253']}[level]
    bone={'upper':['FJ3269','FJ3375'],'lower':['FJ3289'],'both':['FJ3269','FJ3375','FJ3289']}[level]
    group(level+'ArchGum',prefix+'牙龈与牙列',level.title()+' gingiva and dentition','牙龈',qs,extras=gums)
    group(level+'ArchBone',prefix+'骨与牙列',level.title()+' jaw and dentition','颌骨',qs,extras=bone)
    if level!='both':
        group(level+'ArchFront',prefix+'前牙区',level.title()+' anterior teeth','分区观察',qs,'123')
        for q in qs:
            side='Right' if q in '14' else 'Left'
            group(level+'Arch'+side,prefix+('右' if side=='Right' else '左')+'后牙区',
                  level.title()+' '+side.lower()+' posterior teeth','分区观察',q,'4567',yaw=72 if q in '14' else -72)
group('frontArchPair','前牙咬合关系','Anterior occlusion','咬合关系','1234','123')
group('rightArchPair','右后牙咬合关系','Right posterior occlusion','咬合关系','14','4567',yaw=72)
group('leftArchPair','左后牙咬合关系','Left posterior occlusion','咬合关系','23','4567',yaw=-72)
Path('atlas.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+'\n')
