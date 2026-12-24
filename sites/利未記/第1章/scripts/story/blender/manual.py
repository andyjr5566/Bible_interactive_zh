import os
import sys
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(__file__))
from tent import *
from sin import curved
from math import sqrt, exp, atan2

COLORS.update({
    'p_broth': (.55,.29,.085), 'p_meat': (.47,.22,.12),
    'p_stone': (.32,.29,.25), 'p_coal': (.065,.052,.043),
    'p_straw': (.58,.42,.19), 'p_water': (.20,.38,.43),
    'p_hide': (.31,.19,.105), 'p_leather': (.68,.48,.29),
    'p_bark': (.23,.115,.047), 'p_wood': (.52,.32,.15),
    'p_mat': (.58,.42,.19),
})

def clamp(t):
    return max(0,min(1,t))

def mix(a,b,t):
    return tuple(x+(y-x)*clamp(t) for x,y in zip(a,b))

def rough(p,scale=40):
    return noise.noise(V(p)*scale)

def tint(o,fn):
    m=o.data.materials[0]
    layer=o.data.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
    for v,c in zip(o.data.vertices,layer.data):
        value=fn(v.co)
        if isinstance(value,(int,float)):
            value=tuple(clamp(x*value) for x in COLORS[m.name])
        c.color=(*value,1)
    nodes=m.node_tree.nodes
    a=nodes.get('Manual color') or nodes.new('ShaderNodeVertexColor')
    a.name='Manual color'; a.layer_name='Color'
    m.node_tree.links.new(a.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color'])
    return o

def lump(bm,c,r,sub=3,power=.75,amp=.14):
    for v in bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1)['verts']:
        d=v.co.normalized()
        p=V([math.copysign(abs(d[i])**power,d[i])*r[i] for i in range(3)])
        v.co=V(c)+p*(1+amp*rough(p+V(c),45))

def recenter(o):
    bm=bmesh.new(); bm.from_mesh(o.data)
    # Volume-weighted centroid, including the actual thickness of the ceramic.
    bm.faces.ensure_lookup_table()
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    center=V((0,0,0)); volume=0
    for f in bm.faces:
        a,b,c=[v.co for v in f.verts]
        w=a.dot(b.cross(c))/6
        center+=(a+b+c)*w/4; volume+=w
    bm.free()
    center/=volume
    for v in o.data.vertices: v.co-=center
    o.location=center

# Corresponding outer and inner profiles allow the broken and intact pots to
# share the very same surface samples. The unequal angular cuts wander with height.
OUTER=[(0,0),(.043,.004),(.079,.014),(.113,.034),(.143,.061),
       (.162,.091),(.170,.122),(.168,.152),(.158,.181),(.141,.207),
       (.119,.227),(.117,.241),(.125,.249),(.132,.255),(.131,.260)]
INNER=[(0,.014),(.040,.017),(.072,.027),(.103,.045),(.132,.071),
       (.151,.098),(.158,.124),(.156,.151),(.146,.178),(.130,.202),
       (.109,.225),(.106,.242),(.113,.249),(.119,.255),(.119,.260)]
CUTS=[-.39,.32,1.18,1.94,2.74,3.48,4.30,5.03]
SECTORS=8
SEG=6

def boundary(i,j):
    return CUTS[i%8]+(2*pi if i==8 else 0)+.10*sin(j*1.8+i%8*2.3)+.045*sin(j*3.1+i%8)

def pot_point(profile,j,i,t):
    a=boundary(i,j)*(1-t)+boundary(i+1,j)*t
    r,z=profile[j]
    rr=r*(1+.008*sin(5*a+z*17)+.005*sin(9*a-z*29))
    return (rr*cos(a),rr*sin(a),z+.0012*sin(a*7)*min(1,r/.07))

def pot_sector(bm,i,lo,hi,closed):
    rows=[]
    for profile in (OUTER,INNER):
        rows.append([[bm.verts.new(pot_point(profile,j,i,k/SEG)) for k in range(SEG+1)] for j in range(lo,hi+1)])
    a,b=rows
    for grid in rows:
        for u,v in zip(grid,grid[1:]):
            for k in range(SEG): bm.faces.new((u[k],u[k+1],v[k+1],v[k]))
    for j in (0,-1):
        if closed or (j==-1 and hi==len(OUTER)-1):
            for k in range(SEG): bm.faces.new((a[j][k],a[j][k+1],b[j][k+1],b[j][k]))
    if closed:
        for k in (0,-1):
            for j in range(len(a)-1): bm.faces.new((a[j][k],a[j+1][k],b[j+1][k],b[j][k]))

def clay_ear(bm,s):
    tube(bm,curved([(s*.137,0,.207),(s*.166,0,.213),(s*.191,0,.199),
                    (s*.191,0,.174),(s*.168,0,.164),(s*.158,0,.17)],5),.010,12)

def clean(bm):
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000001)
    bmesh.ops.dissolve_degenerate(bm,edges=list(bm.edges),dist=.0000001)

def clay_color(p):
    soot=clamp((.162-p.z)/.105+.18*rough(p,23))
    base=mix((.47,.225,.105),(.044,.035,.028),soot*.92)
    return tuple(clamp(c*(1+.10*sin(p.z*620)+.10*rough(p,95))) for c in base)

def pots():
    end=len(OUTER)-1
    k=root('claypot'); bm=bmesh.new()
    for i in range(SECTORS): pot_sector(bm,i,0,end,False)
    clean(bm)
    for s in (-1,1): clay_ear(bm,s)
    tint(mesh('claypot_m',bm,'p_clay',k),clay_color)
    k=root('potbroken'); n=0
    for i in range(SECTORS):
        split=7+(i%3) if i in (1,3,5,7) else None
        for lo,hi in ([(0,split),(split,end)] if split else [(0,end)]):
            bm=bmesh.new(); pot_sector(bm,i,lo,hi,True); clean(bm)
            if hi==end and i in (0,4): clay_ear(bm,1 if i==0 else -1)
            o=mesh(f'shard{n}_m',bm,'p_clay',k)
            o.data.set_sharp_from_angle(angle=math.radians(48))
            tint(o,clay_color); recenter(o); n+=1
    k=root('bronzepot'); bm=bmesh.new()
    lathe(bm,[(0,0),(.045,.003),(.085,.012),(.128,.037),(.158,.068),
        (.174,.098),(.180,.128),(.178,.158),(.168,.184),(.151,.208),
        (.140,.218),(.145,.225),(.149,.230),(.147,.235),(.141,.237),
        (.136,.234),(.135,.226),(.137,.217),(.145,.206),(.162,.182),
        (.172,.157),(.174,.128),(.168,.101),(.153,.071),(.124,.041),
        (.082,.018),(.042,.009),(0,.007)],seg=48,wobble=.009)
    for s in (-1,1):
        tube(bm,[(s*(.154+.046*cos(a)),0,.203+.035*sin(a)) for a in [2*pi*j/64 for j in range(64)]],.0065,10,True)
        for z in (.173,.218): lump(bm,(s*.162,0,z),(.010,.021,.012),2)
    tint(mesh('bronzepot_m',bm,'p_bronze',k),lambda p:1+.23*rough(p,38)+.08*sin(p.z*400+atan2(p.y,p.x)*8))

def liquid(bm,r,z=0):
    lathe(bm,[(0,z-.014),(.93*r,z-.011),(r,z-.004),(r,z-.001),
        (.95*r,z+.0008),(.70*r,z),(.4*r,z),(0,z)],seg=72,wobble=.003)

def cooking():
    k=root('potsoup'); bm=bmesh.new(); liquid(bm,.1175)
    o=mesh('potsoup_w',bm,'p_broth',k); o.data.materials[0].node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.24
    bm=bmesh.new()
    for i,(x,y) in enumerate([(-.057,-.025),(.014,-.058),(.066,-.008),(.034,.056),(-.044,.052),(-.006,.008)]):
        lump(bm,(x,y,.002),(.025+random.random()*.009,.024+random.random()*.006,.017+random.random()*.01),3,.58,.19)
    tint(mesh('potsoup_m',bm,'p_meat',k),lambda p:1+.24*rough(p,75))
    k=root('potstones'); bm=bmesh.new()
    for i in range(3):
        a=i*2*pi/3; lump(bm,(.143*cos(a),.143*sin(a),.074),(.090,.081,.074),3,.63,.18)
    tint(mesh('potstones_s',bm,'p_stone',k,True),lambda p:1+.19*rough(p,45))
    bm=bmesh.new()
    for i in range(21):
        a=i*2.399963; r=.093*sqrt((i+.4)/21)
        lump(bm,(r*cos(a),r*sin(a),.016+random.random()*.01),(.018,.013,.015),2,.65,.25)
    tint(mesh('potstones_c',bm,'p_coal',k,False),lambda p:1+.45*rough(p,90))
    k=root('scourer'); bm=bmesh.new()
    for i in range(76):
        a=random.uniform(0,2*pi); r=.018*sqrt(random.random()); x,y=r*cos(a),r*sin(a)
        z0=-random.uniform(.065,.080); z1=random.uniform(.067,.080)
        tube(bm,[(x*1.3+.003*sin(i),y*1.3,z0),(x,y,-.015),(x*.85,y*.85,.025),(x*1.35,y*1.35,z1)],random.uniform(.0008,.0016),6)
    tint(mesh('scourer_m',bm,'p_straw',k),lambda p:1+.23*rough(p,95))
    bm=bmesh.new(); tube(bm,[(.021*cos(a),.021*sin(a),-.008+.016*j/144) for j,a in enumerate([6*pi*i/144 for i in range(145)])],.002,7)
    tube(bm,curved([(0,-.022,.002),(.012,-.028,.009),(.017,-.025,.018),(.008,-.023,.011)],5),.002,7)
    mesh('scourer_s',bm,'p_rope',k)
    k=root('dipper'); bm=bmesh.new()
    lathe(bm,[(0,-.037),(.026,-.032),(.042,-.022),(.052,-.005),(.055,.009),(.054,.015),
        (.049,.015),(.047,.008),(.043,-.008),(.033,-.019),(.019,-.026),(0,-.028)],(.115,0,0),64,.011)
    tube(bm,curved([(-.060,0,.004),(-.035,0,.004),(.025,0,.001),(.067,0,-.006)],5),.010,12)
    tint(mesh('dipper_m',bm,'p_clay',k),lambda p:1+.10*rough(p,80))
    bm=bmesh.new(); liquid(bm,.046,.005)
    for v in bm.verts: v.co.x+=.115
    o=mesh('dipper_w',bm,'p_water',k); o.data.materials[0].node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.13

def hide():
    k=root('hide')
    # A single long spiral with a loose flat flap, laid along the ground.
    def path(t):
        if t<.78:
            q=t/.78; a=-pi/2-q*4*pi; r=.028+.065*q
            return r*cos(a),.10+r*sin(a)
        q=(t-.78)/.22
        return -.25*q,.007+.006*sin(pi*q)
    def skin(u,v,side):
        y,z=path(v); y0,z0=path(max(0,v-.0002)); y1,z1=path(min(1,v+.0002))
        normal=V((0,z1-z0,-(y1-y0))).normalized()
        x=(u-.5)*(.60-.025*v)+.006*sin(v*25)*abs(2*u-1)**5
        p=V((x,y,z+.0025*sin(u*35+v*21)))+normal*side
        return p
    # Adjacent closed layers keep the pale leather visible on the reverse.
    for name,material,offset in [('hide_m','p_hide',-.0018),('hide_i','p_leather',.0018)]:
        bm=bmesh.new(); nu,nv=12,56
        grids=[[[bm.verts.new(skin(i/nu,j/nv,offset+side*.0016)) for i in range(nu+1)] for j in range(nv+1)] for side in (-1,1)]
        for grid in grids:
            for j in range(nv):
                for i in range(nu): bm.faces.new((grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]))
        a,b=grids
        for j in (0,nv):
            for i in range(nu): bm.faces.new((a[j][i],a[j][i+1],b[j][i+1],b[j][i]))
        for i in (0,nu):
            for j in range(nv): bm.faces.new((a[j][i],a[j+1][i],b[j+1][i],b[j][i]))
        o=mesh(name,bm,material,k)
        for loop in o.data.loops:
            index=loop.vertex_index%((nu+1)*(nv+1))
            o.data.uv_layers.active.data[loop.index].uv=(.60*(index%(nu+1))/nu,1.12*(index//(nu+1))/nv)
        tint(o,lambda p:1+.22*rough(p,160)+.10*rough(p,21))
    bm=bmesh.new()
    for x in (-.19,.19):
        rows=[]
        for j in range(65):
            a=j*2*pi/64
            phase=(a+pi/2)%(2*pi)
            # Follow the outermost turn of the actual spiral, with the join
            # easing across the small step at the underside of the roll.
            r=.028+.065*(1-phase/(4*pi))+.005
            if phase>5.65: r+=(.033*clamp((phase-5.65)/(2*pi-5.65)))
            rows.append([(x+.004*cos(b), (r+.004*sin(b))*cos(a),.10+(r+.004*sin(b))*sin(a)) for b in [k*2*pi/8 for k in range(8)]])
        rings(bm,rows); clean(bm)
        tube(bm,curved([(x,0,.182),(x-.012,.012,.187),(x+.005,.020,.181),(x+.014,.006,.184),(x-.006,-.008,.187),(x,.0,.182)],3),.004,7)
    mesh('hide_s',bm,'p_rope',k)

def log_parts(bark,ends,c,length,r,angle=0,knob=False,split=False):
    q=Matrix.Rotation(angle,3,'Z'); c=V(c)
    seed=random.uniform(0,20); bend=random.uniform(-.018,.018); taper=random.uniform(-.19,.19)
    def at(x,y,z):
        t=x/length+.5
        return c+q@V((x,y+bend*sin(pi*t),z+.009*sin(pi*t+seed)))
    def radius(a,t): return r*(1+taper*(t-.5)+.06*sin(3*a+seed+t*3)+.035*sin(7*a+seed*2+t*5)+.12*rough((cos(a),sin(a),t*2+seed),3)+.05*rough((cos(a),sin(a),t+seed),9))
    def cross(a,t,f=1):
        rr=radius(a,t)*f; y,z=rr*cos(a),rr*sin(a)
        if split: z=max(z,-.12*r)
        return y,z
    rows=[]
    segments=48
    for j in range(7):
        t=j/6; x=length*(t-.5)
        rows.append([at(x,*cross(a,t)) for a in [2*pi*i/segments for i in range(segments)]])
    rings(bark,[[at(-length/2,0,0)]]+rows+[[at(length/2,0,0)]])
    # Each cross-section is a thin closed disc with irregular concentric growth bands.
    for s in (-1,1):
        t=(s+1)/2; x=s*(length/2+.0006)
        rr=[.12,.24,.36,.48,.60,.72,.84,.92] if knob else [.56,.92]
        rows=[[at(x-s*.001,0,0)]]
        for f in [rr[-1]]+rr[::-1]+([.04] if knob else []):
            xx=x-s*.001 if len(rows)==1 else x
            rows.append([at(xx,*cross(a,t,f)) for a in [2*pi*i/segments for i in range(segments)]])
        rows.append([at(x,0,0)]); rings(ends,rows)
    if knob:
        tube(bark,[at(.13,0,r*.72),at(.15,0,r*1.12),at(.166,0,r*1.3)], [.017,.014,.010],12)

def wood():
    for name,items in [('firelog',[( (0,0,0),.748,.052,0,True)]),('woodstack',[
        ((random.uniform(-.025,.025), (j-2)*.131,.071+layer*.145),random.uniform(.76,.85),random.uniform(.059,.076),random.uniform(-.045,.045),False)
        for layer in range(3) for j in range(5)])]:
        k=root(name); bm=bmesh.new(); ends=bmesh.new()
        for i,(c,l,r,a,knob) in enumerate(items): log_parts(bm,ends,c,l,r,a,knob,name=='woodstack' and i in (2,6,11,14))
        tint(mesh(name+'_m',bm,'p_bark',k),lambda p:1+.35*rough((p.x*2,p.y*20,p.z*20),7)+.15*rough(p,90))
        o=mesh(name+'_e',ends,'p_wood',k)
        # Ring colors are assigned while the ring order is still preserved.
        layer=o.data.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
        ring_count=10 if name=='firelog' else 3
        for v,c in zip(o.data.vertices,layer.data):
            j=(v.index%(ring_count*48+2)-1)//48
            f=.49 if j>=2 and j%2==0 else 1.06
            c.color=(*(clamp(x*f*(1+.10*rough(v.co,75))) for x in COLORS['p_wood']),1)
        o.data.set_sharp_from_angle(angle=math.radians(40))
        m=o.data.materials[0]; a=m.node_tree.nodes.get('Manual color') or m.node_tree.nodes.new('ShaderNodeVertexColor')
        a.name='Manual color'; a.layer_name='Color'; m.node_tree.links.new(a.outputs['Color'],m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    k=root('stool'); bm=bmesh.new()
    for j in range(3): box(bm,(0,(j-1)*.101,.317),(.418,.097,.046))
    for x in (-1,1):
        for y in (-1,1):
            rows=[[(x*cx+dx*.022,y*cy+dy*.022,z) for dx,dy in ((-1,-1),(1,-1),(1,1),(-1,1))] for cx,cy,z in ((.175,.117,0),(.147,.091,.302))]
            rings(bm,rows); bm.faces.new(tuple(list(bm.verts)[-8:-4])); bm.faces.new(tuple(list(bm.verts)[-4:]))
    for y in (-1,1): box(bm,(0,y*.105,.13),(.325,.027,.034))
    for x in (-1,1): box(bm,(x*.16,0,.16),(.027,.20,.033))
    o=mesh('stool_m',bm,'p_wood',k,False,bevel=.006)
    tint(o,lambda p:1+.16*sin(p.y*180+rough(p,18)*2)+.11*rough(p,50))

def tools_and_mat():
    k=root('poker'); bm=bmesh.new()
    tube(bm,[(-.115+.039*cos(a),.039*sin(a),0) for a in [2*pi*j/64 for j in range(64)]],.009,12,True)
    tube(bm,curved([(-.079,0,0),(.20,0,0),(.79,0,.001),(1.06,0,0),(1.116,0,-.027),
                   (1.123,0,-.073),(1.095,0,-.098)],6),.009,12)
    tint(mesh('poker_m',bm,'p_bronze',k),lambda p:1+.13*rough(p,75))
    k=root('portionmat'); bm=bmesh.new()
    # Dense parallel rushes, with alternating crosswise binding rows.
    for i in range(25):
        x=-.528+i*1.056/24
        tube(bm,[(x+.0013*sin(j*1.7+i),-.895+j*1.790/14,.022+.0036*cos(j*pi+i*pi)) for j in range(15)],.022,5)
    for j in range(15):
        y=-.895+j*1.790/14
        tube(bm,[(x,y,.043+.005*cos(i*pi+j*pi)) for i,x in enumerate([-.547+i*1.094/24 for i in range(25)])],.005,4)
    for x in (-.548,.548): tube(bm,[(x,-.90,.008),(x,0,.009),(x,.90,.008)],.004,8)
    tint(mesh('portionmat_m',bm,'p_mat',k),lambda p:1+.18*rough(p,125)+.09*sin(p.x*430))
    bm=bmesh.new()
    for y in (-.30,.30):
        tube(bm,[(-.548+i*1.096/28,y+.002*sin(i),.055+.001*sin(i*2)) for i in range(29)],.008,8)
    tint(mesh('portionmat_s',bm,'p_rope',k),lambda p:.20)

def build():
    reset(); pots(); cooking(); hide(); wood(); tools_and_mat()
    for o in bpy.context.scene.objects:
        if o.type=='MESH' and not o.data.color_attributes:
            tint(o,lambda p:1.0)
    export('manual'); inspect('manual')
    total=0
    for o in bpy.context.scene.objects:
        if o.type!='MESH': continue
        assert o.data.uv_layers, o.name
        o.data.calc_loop_triangles(); total+=len(o.data.loop_triangles)
    assert total<=70000,total
    camera=preview_setup()
    bpy.context.scene.display.shading.color_type='VERTEX'
    names=['claypot','potbroken','bronzepot','potsoup','potstones','scourer','dipper','hide','firelog','woodstack','stool','poker','portionmat']
    paths=[]
    for i,n in enumerate(names):
        k=bpy.data.objects[n]
        for o in bpy.context.scene.objects:
            if o.type=='MESH': o.hide_render=o.parent!=k
        pts=[o.matrix_world@v.co for o in k.children for v in o.data.vertices]
        mn=V([min(p[a] for p in pts) for a in range(3)]); mx=V([max(p[a] for p in pts) for a in range(3)])
        print('ASSEMBLY',n,tuple(round(v,4) for v in mx-mn))
        # The fracture preview spreads the pieces just enough to reveal the break edges.
        if n=='potbroken':
            for o in k.children: o.location+=V((o.location.x*.004,o.location.y*.004,0))
        bpy.context.view_layer.update()
        pts=[o.matrix_world@v.co for o in k.children for v in o.data.vertices]
        mn=V([min(p[a] for p in pts) for a in range(3)]); mx=V([max(p[a] for p in pts) for a in range(3)])
        center=(mn+mx)/2; size=max(mx-mn)
        distance=max(.50,size*1.65)
        direction=V((.52,-.85,.78)).normalized()
        if n in ('firelog','woodstack'): direction=V((1.15,-.75,.58)).normalized()
        if n in ('portionmat','potsoup','dipper','potstones'): direction=V((.30,-.48,1.25)).normalized()
        lens=min(95,28*distance/max(.12,size*1.23))
        paths.append(shot(camera,'manual',i,center+direction*distance,center,lens))
    sheet_image('manual',paths,3)

if __name__=='__main__':
    build()
