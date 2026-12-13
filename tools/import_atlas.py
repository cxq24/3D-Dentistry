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
    'FJ3273': ('FMA53656','Left palatine bone'),
    'FJ3379': ('FMA53655','Right palatine bone'),
    'FJ3281': ('FMA52739','Left temporal bone'),
    'FJ3386': ('FMA52738','Right temporal bone'),
    'FJ3287': ('FMA52893','Left zygomatic bone'),
    'FJ3392': ('FMA52892','Right zygomatic bone'),
    'FJ3394': ('FMA52736','Sphenoid bone'),
    'FJ2761': ('FMA54640','Tongue'),
    'FJ2765': ('FMA59805','Left sublingual gland'),
    'FJ2766': ('FMA59803','Left submandibular gland'),
    'FJ2767': ('FMA59804','Right sublingual gland'),
    'FJ2768': ('FMA59802','Right submandibular gland'),
    'FJ3201': ('FMA52749','Hyoid bone'),
    'FJ1562': ('FMA46322','Left mylohyoid'),
    'FJ1583': ('FMA46321','Right mylohyoid'),
    'FJ1559': ('FMA46327','Left geniohyoid'),
    'FJ1580': ('FMA46326','Right geniohyoid'),
    'FJ2738': ('FMA46702','Left genioglossus'),
    'FJ2750': ('FMA46698','Right genioglossus'),
    'FJ2739': ('FMA46704','Left hyoglossus'),
    'FJ2751': ('FMA46703','Right hyoglossus'),
    'FJ1555': ('FMA46293','Left digastric'),
    'FJ1556': ('FMA46292','Right digastric'),
    'FJ1560': ('FMA46293','Left digastric'),
    'FJ1578': ('FMA46293','Left digastric'),
    'FJ1579': ('FMA46292','Right digastric'),
    'FJ1576': ('FMA45827','Left stylohyoid'),
    'FJ1598': ('FMA45826','Right stylohyoid'),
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

# Highlight a structure within its original anatomical context. Keep teeth and
# surrounding bones separate from the highlight material in the viewer.
def region(key,title,en,topic,focus,highlight,context,note,qs='34',yaw=-30):
    highlighted=['FJ'+str(i) for i in highlight]
    group(key+'Arch',title,en,topic,qs,extras=highlighted+['FJ'+str(i) for i in context],yaw=yaw)
    tint={'口底与舌':'#bc6265','舌骨上肌':'#b75656','唾液腺':'#e4a949'}.get(topic,'#d0a673')
    catalog[-1].update(kind='区域解剖',focus=focus,highlight=highlighted,tint=tint,note=note)

upper=[3269,3375]
lower=[3289]
temporal=[3281,3386]
zygomatic=[3287,3392]
hyoid=[3201]
region('palate','上颌骨与腭骨','Hard palate','颌面骨','腭骨',[3273,3379],upper,
       '从下方观察硬腭，沿上颌骨腭突向后找到着色的腭骨水平板。','12')
region('zygoma','颧骨与上颌骨','Zygomatic bones and maxillae','颌面骨','颧骨',zygomatic,upper,
       '沿上颌骨的颧突向外辨认颧骨，再转到侧面观察眶外侧缘与上颌后牙区的关系。','12')
region('skullBase','蝶骨与颌面骨','Sphenoid and facial skeleton','颌面骨','蝶骨',[3394],upper+lower+temporal+zygomatic,
       '从后方辨认蝶骨翼突，比较翼突、上颌后缘和下颌支的位置。这里只展示部分颅骨。','1234')
region('tmj','颞下颌关节 · 骨性关系','TMJ bony landmarks','颞下颌关节','颞骨',temporal,lower,
       '转到侧面，找到下颌髁突、颞骨下颌窝和关节结节。本地仅展示骨性关系，关节盘、韧带见院校参考。',yaw=-68)
region('tongue','舌与下牙弓','Tongue and mandibular arch','口底与舌','舌',[2761],lower,
       '从上方辨认舌尖、舌体和舌背，沿舌侧缘观察其与下颌牙弓的空间关系。')
region('genioglossus','颏舌肌','Genioglossus','口底与舌','颏舌肌',[2738,2750],lower+hyoid,
       '从内侧观察颏舌肌呈扇形展开的方向，比较颏部、舌体与舌骨的位置。双侧收缩参与伸舌。')
region('hyoglossus','舌骨舌肌','Hyoglossus','口底与舌','舌骨舌肌',[2739,2751],hyoid,
       '以舌骨大角为标志，沿肌束向上寻找其进入舌侧部的方向。舌骨舌肌参与降舌。')
mylo=[1562,1583]
genio=[1559,1580]
digastric=[1555,1556,1560,1578,1579]
stylo=[1576,1598]
region('mylohyoid','下颌舌骨肌','Mylohyoid','舌骨上肌','下颌舌骨肌',mylo,lower+hyoid,
       '从下方观察两侧下颌舌骨肌形成的口底肌性支架，辨认其与下颌骨和舌骨的关系。')
region('geniohyoid','颏舌骨肌','Geniohyoid','舌骨上肌','颏舌骨肌',genio,lower+hyoid,
       '沿中线两侧观察颏部至舌骨的成对肌束。下颌固定时可牵引舌骨向前上方运动。')
region('digastric','二腹肌与舌骨','Digastric and hyoid','舌骨上肌','二腹肌',digastric,lower+hyoid,
       '比较二腹肌前腹与后腹的走行及其在舌骨附近的转折。仅示肌束位置，中间腱细节不完整。')
region('stylohyoid','茎突舌骨肌','Stylohyoid','舌骨上肌','茎突舌骨肌',stylo,temporal+hyoid+lower,
       '由颞骨茎突向前下方追踪至舌骨，观察茎突舌骨肌的走行与牵拉方向。')
region('suprahyoid','舌骨上肌群','Suprahyoid muscles','舌骨上肌','肌群',mylo+genio+digastric+stylo,lower+hyoid,
       '从下方辨认二腹肌前腹及下颌舌骨肌，再从上方寻找邻近中线的颏舌骨肌。')
for key,title,en,ids,note in [
    ('sublingual','舌下腺','Sublingual glands',[2765,2767],'从上方观察舌下腺位于下颌舌骨肌上方，沿下牙弓内侧辨认其长轴。'),
    ('submandibular','下颌下腺','Submandibular glands',[2766,2768],'从下方观察下颌下腺与下颌舌骨肌后缘的关系。腺体轮廓有简化，未展示导管。'),
    ('salivary','口底唾液腺','Salivary glands of the oral floor',[2765,2767,2766,2768],'以下颌舌骨肌为标志，对照舌下腺与下颌下腺的位置。可移动剖切面观察两者的高度差。')]:
    region(key,title,en,'唾液腺',title,ids,lower+mylo,note)
    catalog[-1]['muscles']=['FJ'+str(i) for i in mylo]

Path('atlas.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+'\n')
