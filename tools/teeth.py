"""Illustrative permanent teeth. All lengths normalized to the viewer."""
import numpy as np
from skimage.measure import marching_cubes
import trimesh
from pathlib import Path

def join(a,b,k):
    return np.minimum(a,b)-np.maximum(k-np.abs(a-b),0)**2/(4*k)

def build(name,width,depth,roots,cusps):
    step=.024
    x,y,z=np.ogrid[-60:61,-105:106,-56:57]
    x,y,z=[a.astype('f')*step for a in (x,y,z)]
    u,v=x/width,z/depth
    # A rounded rectangular crown with separate lobes, cusps and occlusal grooves.
    neck=.32+.07*(v*v-u*u)
    inc=name in ('incisor','upperLateral','lowerCentral','lowerLateral')
    canine=name in ('canine','lowerCanine')
    front=inc or canine
    if front:
        taper=1+(.23 if inc else .08)*(y-1)
        v=(v-.28*(y-1))/(1-.52*(y-1))
        h=1.95-(.57 if canine else .09)*np.abs(u)**1.4-.09*v*v
        h+=.025*np.cos(u*8)*inc
        if name=='upperLateral':
            h-=.18*u**2+.09*u
        if name=='lowerLateral':
            h-=.095*u
            v=v+.23*u*(y-1)
        if name=='lowerCanine':
            h+=.10*u-.04
    else:
        taper=1-.25*(y-1.06)**2
        h=1.45
        for a,b,amp in cusps:
            d=((u-a)/(.39 if len(cusps)==5 else .5))**2+((v-b)/.49)**2
            h=h+amp*np.exp(-d)
        h+=.065*(u*u+v*v)
        h-=.058*np.exp(-((u+.05*np.sin(7*v))/.055)**2)*np.exp(-v*v*2)
        if len(cusps)>=4:
            h-=.056*np.exp(-((v+.08*np.sin(6*u))/.047)**2)*np.exp(-u*u*2)
    p=3.8 if inc else 2.9
    radial=((np.abs(u)**p+np.abs(v)**p)**(1/p)-taper)*min(width,depth)
    if not front:
        radial+=.04*np.exp(-((u+.06)/.1)**2)*v**2
    crown=-join(-radial,h-y,.31 if not inc else .16)
    crown=-join(-crown,y-.25,.27)
    root=100
    canal=100
    t=np.clip((.4-y)/2.53,0,1)
    for i,(base,tip,length) in enumerate(roots):
        center=(base+(tip-base)*np.sin(t*2.02)+.118*t**4)*width
        r=(.485 if len(roots)==2 else .86)*width*(1-.61*t-.27*t**3)
        rz=depth*(.87-.49*t-.3*t*t)
        side=np.sqrt((x-center)**2+(z*r/rz)**2)-r
        root=join(root,-join(-side,y+length,.145),.22)
        tube=np.sqrt((x-center)**2+(z*.86)**2)-(.116-.088*t**.66)
        canal=join(canal,np.maximum(tube,-length+.035-y),.12)
    root=-join(-root,.525-y,.135)
    tooth=join(root,crown,.125)
    # Pulp chamber, horns and radicular extensions
    chamber=((np.abs(u/.404)**2.35+np.abs(z/(depth*.32))**3+np.abs((y-.62)/.402)**2.35)**(1/2.35)-1)*.4
    for a in ([-.375,.39] if not front else ([-.39,0,.39] if inc else [0])):
        horn=np.sqrt(((u-a)*width)**2+z*z)-(.113-.093*np.clip((y-.77)/.56,0,1))
        chamber=join(chamber,np.maximum(np.maximum(horn,.67-y),y-((1.39 if front else 1.31)-.11*a)),.16)
    pulp=join(chamber,np.maximum(canal,y-.64),.22)
    pulp=np.maximum(pulp,tooth+.018)
    if name == 'incisor':
        # Reuse the DBCLS left upper central incisor envelope, crown up in the
        # cutaway convention. Only the exterior is from BodyParts3D (FJ1265).
        from scipy.ndimage import distance_transform_edt, gaussian_filter
        surface = trimesh.load('public/models/fdi21.glb').to_geometry()
        surface.apply_transform(trimesh.transformations.rotation_matrix(np.pi, [0,0,1]))
        assert surface.is_watertight
        occupied = np.zeros(tooth.shape, dtype=bool)
        voxels = surface.voxelized(step).fill()
        indices = np.rint(voxels.points / step).astype(int) + [60,105,56]
        occupied[tuple(indices.T)] = True
        field = distance_transform_edt(~occupied) - distance_transform_edt(occupied)
        tooth = (gaussian_filter(field,2.25)*step + step*.48).astype('f')
        neck = .26 + .065*((z/.45)**2-(x/.54)**2)
        # Schematic pulp in the coronal section, not segmented patient data.
        offset = -.14*np.exp(-((y+.83)/.82)**2)
        canal = np.sqrt((x-offset)**2+z*z) - np.clip(.12+.052*y,.022,.14)
        canal = np.maximum(np.maximum(canal, y-.50), -1.84-y)
        chamber = (np.sqrt((x/.30)**2+(z/.137)**2+((y-.60)/.53)**2)-1)*.17
        for a in [-.23,0,.23]:
            horn = np.sqrt((x-a)**2+z*z)-np.clip(.097-.108*(y-.65),.020,.097)
            chamber=join(chamber,np.maximum(np.maximum(horn,.60-y),y-1.32+.11*a),.13)
        pulp = np.maximum(join(chamber,canal,.095),tooth+.052)
    save_layers(name, step, y, z, neck, tooth, pulp)


def upper_molar(second=False):
    """Schematic three-root form. Buccal pair in the cut plane, palatal root behind it."""
    name = 'upperMolar2' if second else 'upperMolar'
    step = .024
    x,y,z = [a.astype('f')*step for a in np.ogrid[-60:61,-105:106,-56:57]]
    w,d = (.89,.99) if second else (.97,1.04)
    # The positive z axis points buccally. The distal half narrows palatally.
    v = (z+.245)/d
    u = (x/w - .12*v) / (1+.09*v)
    neck = .37+.04*(v*v-u*u)
    taper = 1-.20*(y-1.05)**2
    radial = ((np.abs(u)**3.15+np.abs(v)**3.15)**(1/3.15)-taper)*w
    radial += .055*np.exp(-((u-.02)/.09)**2)*np.maximum(v,0)**2
    if second:
        radial += .22*np.maximum(u-v-.78,0)**2
    # Mesiobuccal, distobuccal, mesiopalatal, distopalatal cusps and oblique ridge.
    cusps=[(-.51,.51,.49),(.46,.49,.405),(-.41,-.46,.55),
           (.45,-.43,.18 if second else .36)]
    h=1.39+.07*(u*u+v*v)
    for a,b,amp in cusps:
        h=h+amp*np.exp(-((u-a)/.46)**2-((v-b)/.46)**2)
    h+=.115*np.exp(-((v-u)/.20)**2-(u*u+v*v)*2)
    h-=.066*np.exp(-((v+.035*np.sin(6*u))/.07)**2-((u+.36)/.33)**2)
    h-=.06*np.exp(-((u-.04)/.06)**2-((v-.56)/.41)**2)
    crown = -join(-radial,h-y,.275)
    crown = -join(-crown,y-.27,.25)
    t=np.clip((.36-y)/2.54,0,1)
    spread=.56 if second else 1
    root,canals=100,100
    for cx,cz,dx,dz,rx,rz,length in [
        (-.33,0,-.40,0,.353,.40,1.99),
        (.35,0,.36,0,.333,.36,1.85),
        (-.04,-.54,.05,-.32,.445,.396,2.17)]:
        # The second molar has less divergent roots and a smaller distal cusp.
        s=np.sin(t*1.92)*spread
        px=cx+dx*s+.098*t**3
        pz=cz+dz*s
        r=(1-.58*t-.30*t**3)
        wall=np.sqrt((x-px)**2+((z-pz)*rx/rz)**2)-rx*r
        root=join(root,-join(-wall,y+length,.14),.16)
        canal=np.sqrt((x-px)**2+(z-pz)**2)-(.093-.074*t**.67)
        canals=join(canals,np.maximum(canal,-length+.065-y),.10)
    root=-join(-root,.58-y,.15)
    tooth=join(crown,root,.16)
    chamber=(((x/.505)**2+((z+.208)/.447)**2+((y-.59)/.39)**2)**.5-1)*.40
    for a,b,amp in cusps:
        horn=np.sqrt((x-a*w*.8)**2+(z-(0 if b>0 else -.53))**2)
        horn=horn-np.clip(.14-.19*(y-.73),.031,.14)
        chamber=join(chamber,np.maximum(np.maximum(horn,.60-y),y-.826-amp*.93),.18)
    pulp=np.maximum(join(chamber,np.maximum(canals,y-.60),.16),tooth+.084)
    save_layers(name,step,y,z,neck,tooth,pulp)


def save_layers(name,step,y,z,neck,tooth,pulp):
    # Partition a continuous tooth into four non-overlapping tissues.
    enamel_limit=tooth+np.clip(.035+.169*(y-neck),.035,.28)
    enamel=np.maximum.reduce([tooth,-enamel_limit,neck-y])
    cement=np.maximum.reduce([tooth,-tooth-.059,y-neck])
    dentin=np.maximum.reduce([tooth,-enamel,-cement,-pulp])
    scene=trimesh.Scene()
    for key,field in dict(enamel=enamel,dentin=dentin,pulp=pulp,cement=cement).items():
        for suffix,vol in [('Full',field),('Cut',np.maximum(field,z-.006))]:
            if key=='pulp' and suffix=='Cut': continue
            verts,faces,_,_=marching_cubes(vol,0,gradient_direction='ascent',allow_degenerate=False)
            mesh=trimesh.Trimesh((verts-[60,105,56])*step,faces,process=False)
            if mesh.volume<0: mesh.invert()
            mesh=mesh.simplify_quadric_decimation(face_count=min(len(faces),27000 if key!='pulp' else 11500))
            scene.add_geometry(mesh,node_name=key+suffix,geom_name=key+suffix)
    Path('public/models/'+name+'.glb').write_bytes(scene.export(file_type='glb',include_normals=True))
    print(name,flush=True)

if __name__=='__main__':
    roots=[(-.4,-.78,2.21),(.41,.72,2.04)]
    single=[(0,.12,2.2)]
    build('molar',1.12,.98,roots,[(-.56,-.49,.49),(.38,-.5,.43),(-.61,.46,.44),(.06,.49,.39),(.68,.35,.3)])
    build('incisor',.78,.54,single,[])
    build('canine',.62,.61,[(0,.19,2.32)],[])
    build('premolar',.85,.62,[(-.36,-.58,2.21),(.36,.53,2.03)],[(-.57,0,.57),(.54,0,.42)])
    build('premolar2',.79,.68,single,[(-.52,0,.52),(.47,-.39,.36),(.5,.39,.31)])
    build('molar2',1.03,.95,[(-.4,-.52,2.02),(.4,.53,1.95)],[(a,b,.46) for a in [-.5,.5] for b in [-.5,.5]])

    build('upperLateral',.63,.54,[(0,.26,2.12)],[])
    build('lowerCentral',.465,.535,[(0,.025,1.97)],[])
    build('lowerLateral',.52,.535,[(0,.14,2.08)],[])
    build('lowerCanine',.56,.59,[(0,.07,2.22)],[])
    build('lowerFirst',.72,.615,[(0,.08,2.11)],[(-.50,0,.62),(.54,0,.15)])
    build('upperSecond',.84,.63,[(0,.14,2.1)],[(-.56,0,.48),(.52,0,.44)])
    upper_molar()
    upper_molar(second=True)
