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
    'FJ3395': ('FMA9710','Vomer'),
    'FJ3199': ('FMA52740','Ethmoid'),
    'FJ3378': ('FMA53647','Right nasal bone'),
    'FJ3272': ('FMA53648','Left nasal bone'),
    'FJ3369': ('FMA54737','Right inferior nasal concha'),
    'FJ3263': ('FMA54738','Left inferior nasal concha'),
    'FJ2741': ('FMA46729','Left levator veli palatini'),
    'FJ2753': ('FMA46728','Right levator veli palatini'),
    'FJ2760': ('FMA46731','Right tensor veli palatini'),
    'FJ2748': ('FMA46732','Left tensor veli palatini'),
    'FJ2762': ('FMA46733','Uvular muscle'),
    'FJ2755': ('FMA46671','Right palatopharyngeus'),
    'FJ2743': ('FMA46672','Left palatopharyngeus'),
    'FJ2747': ('FMA46632','Left superior pharyngeal constrictor'),
    'FJ2759': ('FMA46631','Right superior pharyngeal constrictor'),
    'FJ2742': ('FMA46633','Right middle pharyngeal constrictor'),
    'FJ2754': ('FMA46634','Left middle pharyngeal constrictor'),
    'FJ2752': ('FMA46635','Right inferior pharyngeal constrictor'),
    'FJ2740': ('FMA46636','Left inferior pharyngeal constrictor'),
    'FJ2758': ('FMA46667','Right stylopharyngeus'),
    'FJ2746': ('FMA46668','Left stylopharyngeus'),
    'FJ2808': ('FMA55099','Thyroid cartilage'),
    'FJ2769': ('FMA9615','Cricoid cartilage'),
    'FJ2770': ('FMA55130','Epiglottis'),
    'FJ2771': ('FMA55227','Hyo-epiglottic ligament'),
    'FJ2807': ('FMA55230','Thyro-epiglottic ligament'),
    'FJ2756': ('FMA55619','Right pterygomandibular raphe'),
    'FJ2744': ('FMA55620','Left pterygomandibular raphe'),
    'FJ2764': ('FMA72309','Right stylohyoid ligament'),
    'FJ2763': ('FMA72311','Left stylohyoid ligament'),
}
for code,(fma,name) in structures.items():
    filename = code+'.obj'
    raw = archive.read('isa_BP3D_4.0_obj_99/'+filename) if archive else (root/filename).read_bytes()
    header=raw[:600].decode().splitlines()
    assert all('# '+key+' : '+value in header for key,value in [
        ('File ID',code), ('Concept ID',fma), ('English name',name)])
    meshes[code]=trimesh.load(BytesIO(raw),file_type='obj',process=False)

    # Bound the size of the larger pharyngeal meshes for mobile downloads.
    if len(meshes[code].faces)>30000 and 'FJ2740' <= code <= 'FJ2762':
        meshes[code]=meshes[code].simplify_quadric_decimation(face_count=30000)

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
       '转到侧面，找到下颌髁突、颞骨下颌窝和关节结节。本地仅展示骨性关系，关节盘、韧带见教学参考。',yaw=-68)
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

# The selected dental arch is a spatial landmark, not an indication of muscle origin.
palate=upper+[3273,3379]
elevators=[2741,2753]
tensors=[2748,2760]
raphe=[2744,2756]
larynx=[2808,2769]
superior=[2747,2759]
middle=[2754,2742]
inferior=[2740,2752]
def oral(key,title,en,topic,focus,ids,bones,note,yaw,qs='12',soft=(),color='#bf6364'):
    region(key,title,en,topic,focus,ids,bones+list(soft),note,qs,yaw)
    catalog[-1].update(tint=color,muscles=['FJ'+str(i) for i in soft])

nose='鼻腔与上颌'
oral('septum','骨性鼻中隔与硬腭','Bony nasal septum and hard palate',nose,'筛骨与犁骨',[3199,3395],palate,
     '从后方辨认筛骨垂直板与犁骨，向下追踪到硬腭。着色包括整个筛骨，鼻中隔软骨未展示。',155,color='#cf925f')
oral('nasalBones','鼻骨与上颌骨额突','Nasal bones and frontal processes of maxillae',nose,'鼻骨',[3272,3378],upper,
     '从正面找到成对鼻骨，沿外侧缘辨认上颌骨额突，再向下定位梨状孔。',-20,color='#cc9856')
oral('conchae','下鼻甲与鼻底','Inferior nasal conchae and nasal floor',nose,'下鼻甲',[3263,3369],palate+[3395],
     '从前方看下鼻甲自鼻腔外侧壁向内卷曲的位置，对照鼻底与下鼻道的高度。',12,color='#d98758')
velum='软腭与咽'
oral('levator','腭帆提肌','Levator veli palatini',velum,'腭帆提肌',elevators,palate+temporal,
     '从后方沿左右肌束向内下方追踪，辨认腭帆提肌在软腭处会合的方向。',160)
oral('tensor','腭帆张肌','Tensor veli palatini',velum,'腭帆张肌',tensors,palate+[3394],
     '从侧后方观察肌束与蝶骨翼突的关系，再转到下方寻找向内转折的区域。',128)
oral('uvula','悬雍垂肌与腭帆肌','Musculus uvulae and soft palate muscles',velum,'悬雍垂肌',[2762],palate,
     '辨认硬腭后方正中的小肌束，比较其与两侧腭帆提肌和腭帆张肌的走向。未展示黏膜外形。',165,soft=elevators+tensors,color='#e2a037')
oral('palatopharyngeus','腭咽肌','Palatopharyngeus',velum,'腭咽肌',[2743,2755],palate+larynx,
     '沿硬腭后方观察向下延伸的成对肌束，辨认软腭、咽壁与甲状软骨之间的关系。',135)
oral('stylopharyngeus','茎突咽肌','Stylopharyngeus',velum,'茎突咽肌',[2746,2758],temporal+hyoid+larynx,
     '从侧面追踪茎突附近向下延伸的肌束，比较其与舌骨和喉软骨的高度。',118,'34')
oral('constrictors','咽缩肌群','Pharyngeal constrictors',velum,'咽缩肌群',superior+middle+inferior,hyoid+larynx,
     '从后方由上至下寻找三对咽缩肌的重叠边缘，再从侧面辨认其与舌骨和喉软骨的关系。',148,'34')
oral('raphe','翼下颌缝与咽上缩肌','Pterygomandibular raphe and superior constrictor',velum,'翼下颌缝',raphe,lower+[3394],
     '转至后外侧，沿最后方磨牙后方寻找翼下颌缝及其与咽上缩肌的衔接。此处未显示颊肌。',-119,'34',superior,'#e6af43')
swallow='舌骨与吞咽'
oral('styloidLigament','茎突舌骨韧带','Stylohyoid ligament',swallow,'茎突舌骨韧带',[2763,2764],temporal+hyoid,
     '沿细长的韧带追踪颞骨茎突与舌骨小角之间的连线，和茎突舌骨肌对比。',-68,'34',color='#cf9941')
oral('epiglottis','舌根与会厌','Tongue base and epiglottis',swallow,'会厌',[2770],hyoid+larynx,
     '从侧后方观察会厌与舌根、舌骨和甲状软骨的关系。模型只展示静态位置。',123,'34',[2761],'#e4a640')
oral('epiglotticLigaments','会厌韧带','Hyoepiglottic and thyroepiglottic ligaments',swallow,'会厌韧带',[2771,2807],hyoid+[2808,2770],
     '放大侧面，辨认会厌与舌骨、甲状软骨之间两处长短不同的韧带。',70,'34',color='#cf772c')
oral('larynx','舌骨与喉软骨','Hyoid and laryngeal cartilages',swallow,'喉软骨',larynx,hyoid,
     '自上而下定位舌骨、甲状软骨与环状软骨，转到后方对照环状软骨板和前方软骨弓。',-44,'34',color='#69b4ac')
oral('middleConstrictor','舌骨与咽中缩肌','Middle pharyngeal constrictor and hyoid',swallow,'咽中缩肌',middle,hyoid+larynx,
     '以舌骨大角为标志，观察咽中缩肌向后展开的位置及与上下两组咽缩肌的重叠。',109,'34',superior+inferior,'#d99a35')
Path('atlas.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+'\n')
