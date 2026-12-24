import bpy
import bmesh
import math
import os
import random
from mathutils import Vector as V, Matrix, noise
from math import sin, cos, pi

RAW = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'raw'))
K = .45
TX0, TX1, TW, TH = -62*K, -32*K, 5*K, 10*K
VX = TX1-20*K
COLORS = {
    't_gold': (.66,.40,.105), 't_silver': (.48,.52,.55),
    't_ceil': (.44,.20,.23), 't_veil': (.27,.12,.31),
    't_sand': (.56,.39,.23), 'g_ember': (.12,.055,.025),
    'g_bread': (.70,.39,.14), 'screen': (.34,.16,.25), 'hide': (.31,.19,.12),
    'p_clay': (.48,.24,.12), 'p_blood': (.31,.018,.015),
    'p_wood': (.32,.17,.075), 'p_bronze': (.46,.27,.09),
    'p_log': (.29,.16,.075), 'p_cloth': (.58,.46,.30),
    'p_ash': (.24,.22,.20), 'p_basket': (.52,.33,.14),
    'p_sackcloth': (.53,.40,.25), 'p_rope': (.40,.27,.13),
    'g_flour': (.93,.85,.64)
}

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(51)

def mat(n):
    m = bpy.data.materials.get(n) or bpy.data.materials.new(n)
    m.diffuse_color = (*COLORS[n],1)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = m.diffuse_color
    p.inputs['Metallic'].default_value = .65 if n in ('t_gold','t_silver','p_bronze') else 0
    p.inputs['Roughness'].default_value = .32 if n == 'p_blood' else .67
    return m

def root(n, pos=(0,0,0)):
    o = bpy.data.objects.new(n,None)
    bpy.context.scene.collection.objects.link(o)
    o.location = pos
    return o

def mesh(n,bm,m,parent=None,smooth=True,bevel=0):
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    if bevel:
        bmesh.ops.bevel(bm,geom=list(bm.edges),offset=bevel,segments=2,affect='EDGES')
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for l in f.loops:
            x,y,z = l.vert.co
            l[uv].uv = (x,y) if abs(f.normal.z)>.6 else ((y,z) if abs(f.normal.x)>.6 else (x,z))
    me = bpy.data.meshes.new(n)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(n,me)
    bpy.context.scene.collection.objects.link(o)
    o.parent = parent
    me.materials.append(mat(m))
    for p in me.polygons: p.use_smooth = smooth
    return o

def box(bm,c,size):
    bmesh.ops.create_cube(bm,size=1,matrix=Matrix.Translation(V(c))@Matrix.Diagonal((*size,1)))

def ell(bm,c,r,seg=16,rings=8):
    bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=rings,radius=1,
        matrix=Matrix.Translation(V(c))@Matrix.Diagonal((*r,1)))

def rings(bm,rows):
    rows = [[bm.verts.new(p) for p in row] for row in rows]
    for a,b in zip(rows,rows[1:]):
        for i in range(max(len(a),len(b))):
            if len(a)==1: face = (a[0],b[(i+1)%len(b)],b[i])
            elif len(b)==1: face = (a[i],a[(i+1)%len(a)],b[0])
            else: face = (a[i],a[(i+1)%len(a)],b[(i+1)%len(b)],b[i])
            bm.faces.new(face)

def lathe(bm,profile,center=(0,0,0),seg=32,wobble=.012,notch=0):
    x,y,z = center
    rows=[]
    for r,h in profile:
        if not r: rows.append([(x,y,z+h)]); continue
        row=[]
        for i in range(seg):
            a=2*pi*i/seg
            rr=r*(1+wobble*(sin(5*a)+.4*cos(9*a+h*38)))
            cut=notch*max(0,1-abs(math.atan2(sin(a),cos(a)))/.24)*max(0,(h-.045)/.03)
            row.append((x+rr*cos(a),y+rr*sin(a),z+h-cut))
        rows.append(row)
    rings(bm,rows)

def tube(bm,points,radius,seg=10,closed=False):
    points=list(map(V,points))
    rows=[]
    for i,p in enumerate(points):
        d=points[(i+1)%len(points)]-points[(i-1)%len(points)] if closed else points[min(i+1,len(points)-1)]-points[max(i-1,0)]
        q=V((0,0,1)).rotation_difference(d.normalized())
        r=radius[i] if isinstance(radius,list) else radius
        rows.append([p+q@V((r*cos(2*pi*j/seg),r*sin(2*pi*j/seg),0)) for j in range(seg)])
    if not closed: rings(bm,[[points[0]]]+rows+[[points[-1]]]); return
    vs=[[bm.verts.new(p) for p in row] for row in rows]
    for a,b in zip(vs,vs[1:]+vs[:1]):
        for j in range(seg): bm.faces.new((a[j],a[(j+1)%seg],b[(j+1)%seg],b[j]))

def panel(n,fn,nu,nv,su,sv,m,normal,thick=.018):
    # Closed two-sided fabric, with identical UV coordinates on both faces.
    verts=[]; faces=[]; uv=[]
    for side in (-1,1):
        for j in range(nv+1):
            for i in range(nu+1):
                verts.append(V(fn(i/nu,j/nv))+V(normal)*side*thick/2)
                uv.append((su*i/nu,sv*j/nv))
    stride=nu+1; count=stride*(nv+1)
    for j in range(nv):
        for i in range(nu):
            a=j*stride+i
            f=(a,a+1,a+stride+1,a+stride)
            faces.extend([f,tuple(k+count for k in f[::-1])])
    boundary=list(range(stride))+[j*stride+nu for j in range(1,nv+1)]+[nv*stride+i for i in range(nu-1,-1,-1)]+[j*stride for j in range(nv-1,0,-1)]
    for a,b in zip(boundary,boundary[1:]+boundary[:1]): faces.append((a,b,b+count,a+count))
    bm=bmesh.new()
    vs=[bm.verts.new(v) for v in verts]
    for f in faces: bm.faces.new([vs[i] for i in f])
    o=mesh(n,bm,m)
    layer=o.data.uv_layers.active.data
    for p in o.data.polygons:
        for i in p.loop_indices: layer[i].uv=uv[o.data.loops[i].vertex_index]
    return o

def export(stem):
    os.makedirs(RAW,exist_ok=True)
    bpy.context.preferences.filepaths.save_version=0
    for o in bpy.context.scene.objects:
        if o.type!='MESH': continue
        bm=bmesh.new(); bm.from_mesh(o.data)
        bad=sum(not e.is_manifold for e in bm.edges)
        volume=bm.calc_volume(signed=True)
        print('TOPOLOGY',o.name,'nonmanifold',bad,'signed volume',round(volume,7))
        bm.free()
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(RAW,stem+'.blend'))
    bpy.ops.export_scene.gltf(filepath=os.path.join(RAW,stem+'.glb'),export_format='GLB',
        export_yup=True,export_animations=False,export_morph=True)

def inspect(stem):
    reset()
    bpy.ops.import_scene.gltf(filepath=os.path.join(RAW,stem+'.glb'))
    bpy.context.view_layer.update()
    total=0
    for o in sorted(bpy.context.scene.objects,key=lambda o:o.name):
        if o.type=='EMPTY':
            print('ROOT',o.name,tuple(round(x,3) for x in o.location)); continue
        if o.type!='MESH': continue
        o.data.calc_loop_triangles()
        t=len(o.data.loop_triangles); total+=t
        pts=[o.matrix_world@v.co for v in o.data.vertices]
        dims=tuple(round(max(p[i] for p in pts)-min(p[i] for p in pts),4) for i in range(3))
        print('MESH',o.name,[m.name for m in o.data.materials],
              dims,t,
              list(o.data.shape_keys.key_blocks.keys()) if o.data.shape_keys else '')
    print('TOTAL',stem,total)

def preview_setup():
    sc=bpy.context.scene
    sc.render.engine='BLENDER_WORKBENCH'
    sc.display.shading.light='STUDIO'
    sc.display.shading.color_type='MATERIAL'
    sc.display.shading.show_shadows=True
    sc.display.shading.show_cavity=True
    sc.display.shading.cavity_type='BOTH'
    sc.display.shading.background_type='WORLD'
    sc.world=bpy.data.worlds.new('Preview world')
    sc.world.color=(.12,.10,.085)
    sc.render.resolution_x=640; sc.render.resolution_y=480
    sc.render.resolution_percentage=100
    sc.render.image_settings.file_format='PNG'
    camera=bpy.data.objects.new('Preview camera',bpy.data.cameras.new('Preview camera'))
    sc.collection.objects.link(camera); sc.camera=camera
    return camera

def shot(camera,stem,i,pos,target,lens=38):
    camera.location=pos
    camera.rotation_euler=(V(target)-V(pos)).to_track_quat('-Z','Y').to_euler()
    camera.data.lens=lens
    p=os.path.join(RAW,f'{stem}-preview-{i}.png')
    bpy.context.scene.render.filepath=p
    bpy.ops.render.render(write_still=True)
    return p

def sheet_image(stem,paths,cols):
    import numpy as np
    w,h=640,480
    rows=math.ceil(len(paths)/cols)
    pixels=np.ones((rows*h,cols*w,4),dtype=np.float32)*.12
    pixels[:,:,3]=1
    for i,p in enumerate(paths):
        image=bpy.data.images.load(p,check_existing=False)
        a=np.empty(w*h*4,dtype=np.float32)
        image.pixels.foreach_get(a)
        y=(rows-1-i//cols)*h; x=i%cols*w
        pixels[y:y+h,x:x+w]=a.reshape(h,w,4)
        bpy.data.images.remove(image)
        os.remove(p)
    image=bpy.data.images.new(stem+' sheet',width=cols*w,height=rows*h,alpha=True)
    image.pixels.foreach_set(pixels.ravel())
    image.filepath_raw=os.path.join(RAW,stem+'-sheet.png')
    image.file_format='PNG'; image.save()

def build():
    reset()
    feet=bmesh.new()
    for n,side,count in [('wall_n',1,20),('wall_s',-1,20),('wall_w',0,8)]:
        bm=bmesh.new()
        for i in range(count):
            w=1.5*K if side else 2*TW/8
            x=TX0+(i+.5)*w if side else TX0+.05
            y=side*(TW-.05) if side else -TW+(i+.5)*w
            box(bm,(x,y,(TH+.12)/2),(w-.012,.10,TH-.12) if side else (.10,w-.012,TH-.12))
            for s in (-1,1):
                box(feet,(x+s*w*.25 if side else x,y if side else y+s*w*.25,.064),(.22,.17,.128) if side else (.17,.20,.128))
        for z in (.9,2.25,3.6):
            box(bm,((TX0+TX1)/2,side*(TW+.035),z),(TX1-TX0,.09,.11)) if side else box(bm,(TX0-.035,0,z),(.09,2*TW,.11))
        mesh(n,bm,'t_gold',smooth=False,bevel=.012)
    mesh('feet',feet,'t_silver',smooth=False,bevel=.008)
    floor=panel('floor',lambda u,v:(TX0+(TX1-TX0)*u,-TW+2*TW*v,.009*noise.noise(V((u*22,v*15,3)))),60,20,13.5,4.5,'t_sand',(0,0,1),.035)
    ceil=panel('ceil',lambda u,v:(TX0+.10+(TX1-TX0-.30)*u,TW-.65-(2*TW-1.30)*v,TH-.23-.09*sin(pi*v)-.045*sin(u*pi*10)**2),90,16,13.2,3.20,'t_ceil',(0,0,1))
    color=ceil.data.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='CORNER')
    palette=[(.10,.20,.47),(.31,.12,.40),(.57,.08,.09),(.84,.77,.60)]
    for p in ceil.data.polygons:
        x=sum(ceil.data.vertices[i].co.x for i in p.vertices)/len(p.vertices)
        band=int(max(0,(x-TX0-.10)/13.2*90))//3%4
        for i in p.loop_indices: color.data[i].color=(*palette[band],1)
    m=ceil.data.materials[0]; a=m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name='Color'
    m.node_tree.links.new(a.outputs['Color'],m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    veil=panel('veil',lambda u,v:(VX+.13+.04*sin(2*pi*(u*16+.24*sin(19*u)+.12*sin(31*u+v))) ,TW-4.5*u,TH*(1-v)),160,18,4.5,4.5,'t_veil',(1,0,0))
    bm=bmesh.new(); f=bmesh.new()
    for y in (-1.69,-.56,.56,1.69):
        tube(bm,[(VX-.05,y,.15),(VX-.05,y,TH-.09)], [.092,.085],16)
        ell(bm,(VX-.05,y,TH-.14),(.125,.125,.10))
        box(f,(VX-.05,y,.075),(.30,.30,.15))
    mesh('veil_posts',bm,'t_gold'); mesh('veil_feet',f,'t_silver',bevel=.012)
    x=VX+.85
    bm=bmesh.new()
    # The horn roots share the very same vertices as the altar rim.
    # A shallow continuous grid forms the recessed top.
    grid=[]
    for j in range(11):
        row=[]
        for i in range(11):
            a=(i-5)*.045; b=(j-5)*.045
            dip=.02*max(0,1-(max(abs(a),abs(b))/.14)**4)
            row.append(bm.verts.new((x+a,b,.90-dip)))
        grid.append(row)
    for j in range(10):
        for i in range(10):
            if (i<2 or i>=8) and (j<2 or j>=8): continue
            bm.faces.new((grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]))
    boundary=grid[0]+[grid[j][10] for j in range(1,11)]+grid[10][-2::-1]+[grid[j][0] for j in range(9,0,-1)]
    underside=[bm.verts.new((v.co.x,v.co.y,0)) for v in boundary]
    for i in range(len(boundary)):
        j=(i+1)%len(boundary)
        bm.faces.new((boundary[i],boundary[j],underside[j],underside[i]))
    bm.faces.new(underside[::-1])
    for i in (0,8):
        for j in (0,8):
            prev=[grid[j][i],grid[j][i+1],grid[j][i+2],grid[j+1][i+2],grid[j+2][i+2],grid[j+2][i+1],grid[j+2][i],grid[j+1][i]]
            sx=-1 if i==0 else 1; sy=-1 if j==0 else 1
            cx=x+sx*.18; cy=sy*.18
            for off,z,r in [(0,.915,.049),(.014,.946,.043),(.040,.978,.029),(.067,.997,.017),(.075,1.005,.009),(.078,1.008,.004)]:
                row=[bm.verts.new((cx+sx*off+r*cos(-3*pi/4+k*pi/4),cy+sy*off+r*sin(-3*pi/4+k*pi/4),z)) for k in range(8)]
                for k in range(8): bm.faces.new((prev[k],prev[(k+1)%8],row[(k+1)%8],row[k]))
                prev=row
            bm.faces.new(prev)
    # Remove unused vertices inside the horn footprints.
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
    trim=bmesh.new()
    for z,w,h in [(.06,.49,.12),(.81,.49,.06),(.863,.49,.035)]:
        box(trim,(x,0,z),(w,w,h))
    bmesh.ops.bevel(trim,geom=list(trim.edges),offset=.006,segments=2,affect='EDGES')
    # A fine braided relief runs around the crown, below the horn roots.
    for phase in (0,pi):
        path=[]
        for k in range(160):
            t=k/40; s=int(t); f=t-s
            corners=[(-.242,-.242),(.242,-.242),(.242,.242),(-.242,.242)]
            a=V((*corners[s],.881)); b=V((*corners[(s+1)%4],.881))
            p=a.lerp(b,f); p.z+=.005*cos(k*pi/2+phase)
            path.append((x+p.x,p.y,p.z))
        tube(trim,path,.0045,6,True)
    # Transfer the closed trim components into the single gold mesh.
    mapping={v:bm.verts.new(v.co) for v in trim.verts}
    for f in trim.faces: bm.faces.new([mapping[v] for v in f.verts])
    trim.free()
    for sx in (-1,1):
        for yy in (-.265,.265):
            tube(bm,[(x+sx*.15+.042*cos(i*2*pi/24),yy,.65+.042*sin(i*2*pi/24)) for i in range(24)],.012,closed=True)
        tube(bm,[(x-.75,sx*.265,.65),(x+.75,sx*.265,.65)],.022,12)
    mesh('incense',bm,'t_gold',smooth=True)
    bm=bmesh.new()
    for i in range(35):
        a=random.uniform(0,2*pi); r=.065*random.random()**.65
        center=V((x+r*cos(a),r*sin(a),.888+random.uniform(0,.014)*(1-r/.09)))
        size=random.uniform(.005,.015)
        geo=bmesh.ops.create_icosphere(bm,subdivisions=1,radius=size,matrix=Matrix.Translation(center))
        for v in geo['verts']: v.co=center+(v.co-center)*random.uniform(.68,1.2)
    mesh('incense_e',bm,'g_ember',smooth=False)
    x=TX1-6.4; y=-1.45
    bm=bmesh.new()
    lathe(bm,[(0,0),(.20,0),(.21,.035),(.14,.075),(.055,.12),(.045,.20),(0,.20)],(x,y,0))
    tube(bm,[(x,y,.11),(x,y,1.36)],.023,14)
    for j in range(-3,4):
        xx=x+j*.16
        if j:
            start=.28+(3-abs(j))*.22
            pts=[(x+(xx-x)*sin(t*pi/2),y,start+(1.36-start)*(1-cos(t*pi/2))) for t in [i/24 for i in range(25)]]
            tube(bm,pts,.019,12)
            for t in (.42,.70,.95):
                p=V(pts[round(t*24)])
                ell(bm,p,(.033,.028,.049),12,8)
        else:
            for z in (.42,.72,1.04): ell(bm,(x,y,z),(.036,.036,.055))
        lathe(bm,[(0,0),(.024,0),(.037,.025),(.055,.07),(.045,.078),(.036,.067),(.023,.03),(0,.03)],(xx,y,1.365),24)
        for i in range(5):
            a=i*2*pi/5
            tube(bm,[(xx+.024*cos(a),y+.024*sin(a),1.37),
                     (xx+.038*cos(a+.12),y+.038*sin(a+.12),1.39),
                     (xx+.052*cos(a),y+.052*sin(a),1.425)],.004,6)
        tube(bm,[(xx,y,1.40),(xx,y,1.45)],.007,8)
        root('wick'+str(j+3),(xx,y,1.45))
    mesh('lampstand',bm,'t_gold')
    y=1.45
    bm=bmesh.new()
    for dx in (-.36,.36):
        for dy in (-.15,.15):
            box(bm,(x+dx,y+dy,.30),(.065,.065,.60))
    box(bm,(x,y,.64),(.90,.45,.07))
    for dy in (-.215,.215): box(bm,(x,y+dy,.59),(.90,.035,.07))
    for dx in (-.433,.433): box(bm,(x+dx,y,.59),(.035,.45,.07))
    mesh('table',bm,'t_gold',smooth=False,bevel=.009)
    bm=bmesh.new()
    for dx in (-.22,.22):
        for i in range(6):
            lathe(bm,[(0,0),(.125,0),(.145,.009),(.15,.02),(.135,.034),(0,.035)],(x+dx,y,.675+i*.035),32,.035)
    mesh('bread',bm,'g_bread')
    for i in range(4):
        ya=-TW+.28+i*(2*TW-.56)/4; width=(2*TW-.56)/4
        def door(u,v):
            gather=1 if i!=2 else 1-.92*min(1,v/.40)**.6
            yy=ya+width*(1-(1-u)*gather)
            return (TX1-.40+.052*sin(u*10*pi+v*2)*(.4+.6*v),yy,.1+(TH-.32)*(1-v))
        o=panel('dooropen' if i==0 else 'dooropen_part'+str(i),door,30,18,width,TH-.22,'screen',(1,0,0))
        if i==0: first=o
    bm=bmesh.new()
    yc=-TW+.28+3*(2*TW-.56)/4-.04
    for z in (2.05,2.075):
        tube(bm,[(TX1-.40+.075*cos(a),yc+.049*sin(a),z) for a in [2*pi*i/32 for i in range(32)]],.014,8,True)
    tube(bm,[(TX1-.32,yc,2.06),(TX1-.30,yc+.06,1.98),(TX1-.32,yc+.035,1.85)],.012)
    mesh('dooropen_tie',bm,'screen')
    bpy.ops.object.select_all(action='DESELECT')
    for o in bpy.context.scene.objects:
        if o.name.startswith('dooropen'): o.select_set(True)
    bpy.context.view_layer.objects.active=first; bpy.ops.object.join()
    def roof(u,v):
        s=v; drop=TH-.25; d=abs(s)*(TW+drop); r=.35
        x=TX0-.12+(TX1-TX0+.42)*u
        n=.05*noise.noise(V((x*.9,s*3,1)))+.018*noise.noise(V((x*4,s*7,2)))
        if d<TW-r: y,z=d,TH+.10-.05*sin(pi*u*5)**2-.03*d/TW+n*.8
        elif d<TW-r+r*pi/2:
            a=(d-(TW-r))/r; y,z=TW-r+r*sin(a)+n*.3,TH+.10-r*(1-cos(a))+n*.3
        else:
            e=d-(TW-r+r*pi/2)
            y,z=TW+.02+e*.10+n*2*min(1,e)+.035*sin(x*4.1+noise.noise(V((x,3,0)))*3)*min(1,e*.7),TH+.10-r-e
        return (x,y if s>=0 else -y,z)
    edge=(TW-.35)/(TW+TH-.25)
    o=panel('cutroof',lambda u,v:roof(u,-edge+(1+edge)*v),90,42,13.92,10,'hide',(0,0,1))
    back=panel('back_part',lambda u,v:(TX0-.1+.03*noise.noise(V((u*6,v*5,0))),-TW+2*TW*u,.05+TH*v),40,30,4.5,4.5,'hide',(1,0,0))
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); back.select_set(True)
    bpy.context.view_layer.objects.active=o; bpy.ops.object.join()
    flap=panel('flap',lambda u,v:roof(u,-edge-(1-edge)*v),80,100,13.92,4.5,'hide',(0,1,0),.022)
    flap.shape_key_add(name='Basis')
    stride=81; count=stride*101
    # Roll from the lower hem upward while preserving the unrolled upper portion.
    for k in range(1,5):
        fraction=k/4; key=flap.shape_key_add(name='r'+str(k))
        for i,b in enumerate(flap.data.vertices):
            j=(i%count)//stride; u=(i%stride)/80; v=j/100
            start=1-fraction
            if v<=start: continue
            anchor=V(roof(u,-edge-(1-edge)*start))
            length=(v-start)*4.5
            radius=.16+.085*fraction
            angle=length/radius
            radius-=.023*angle/(2*pi)
            side=-1 if i<count else 1
            radius+=side*.011
            key.data[i].co=(b.co.x,anchor.y-radius*(1-cos(angle)),anchor.z-radius*sin(angle))
    export('tent')
    inspect('tent')
    camera=preview_setup()
    sc=bpy.context.scene
    # Workbench cannot display a vertex-color material and ordinary materials together.
    # Give the ceiling its stripe colors for the inspection renders only.
    ceiling=bpy.data.objects['ceil']
    for j,c in enumerate(palette):
        m=bpy.data.materials.new('Preview stripe '+str(j)); m.diffuse_color=(*c,1)
        ceiling.data.materials.append(m)
    for p in ceiling.data.polygons:
        xx=sum(ceiling.data.vertices[i].co.x for i in p.vertices)/len(p.vertices)
        p.material_index=1+int(max(0,(xx-TX0-.10)/13.2*90))//3%4
    def hide(names,hidden=True):
        for n in names: bpy.data.objects[n].hide_render=hidden
    hide(['flap'])
    paths=[shot(camera,'tent',0,(TX1-.43,.49,1.6),(VX,0,1.7),24)]
    paths.append(shot(camera,'tent',1,(VX+.65,0,1.65),(TX1-6.4,0,.85),16))
    paths.append(shot(camera,'tent',2,(VX+1.55,-.38,1.24),(VX+.85,0,.88),49))
    paths.append(shot(camera,'tent',3,(TX1-4.8,.1,1.5),(TX1-6.4,-1.45,.78),32))
    hide(['wall_s','dooropen']); hide(['flap'],False)
    flap=bpy.data.objects['flap']
    for i,k in enumerate((0,2,4)):
        for key in flap.data.shape_keys.key_blocks[1:]: key.value=0
        if k: flap.data.shape_keys.key_blocks['r'+str(k)].value=1
        paths.append(shot(camera,'tent',4+i,((TX0+TX1)/2,-12,5.6),((TX0+TX1)/2,0,2.0),22))
    sheet_image('tent',paths,2)

if __name__=='__main__':
    build()
