import os
import sys
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(__file__))
from tent import *
from sin import curved
from math import sqrt, exp

COLORS.update({
    'g_wheat': (.76,.51,.22), 'g_silver': (.64,.65,.61),
    'p_leather': (.25,.12,.065), 'p_mat': (.54,.39,.19),
})

def sack_shape(bm, opened=False, transform=lambda p:p, detail=False):
    # A continuous thick shell, with a rounded base and a visible inner lining.
    if opened:
        profile=[(0,0),(.70,.001),(.86,.007),(.92,.022),(.89,.047),(.80,.076),(.78,.100),
                 (.88,.123),(.96,.141),(1,.148),(.95,.150),(.88,.145),(.82,.128),
                 (.72,.101),(.68,.070),(.72,.035),(.64,.014),(0,.012)]
    else:
        profile=[(0,0),(.70,.001),(.90,.008),(.99,.029),(1,.052),(.96,.075),(.83,.096),
                 (.56,.112),(.38,.119),(.40,.126),(.59,.140),(.64,.148),(.57,.150),
                 (.48,.146),(.34,.134),(.29,.123),(.26,.117),(0,.115)]
    if detail:
        dense=[]
        for i,(a,b) in enumerate(zip(profile,profile[1:])):
            dense.append(a)
            if a[0] and b[0]:
                p=profile[max(0,i-1)]; q=profile[min(len(profile)-1,i+2)]
                dense.append(tuple(max(min(a[j],b[j]),min(max(a[j],b[j]),(9*(a[j]+b[j])-p[j]-q[j])/16)) for j in range(2)))
        dense.append(profile[-1]); profile=dense
    rows=[]
    for i,(r,z) in enumerate(profile):
        if not r:
            rows.append([transform(V((0,0,z)))]); continue
        row=[]
        segments=64 if detail else 48
        for j in range(segments):
            a=j*2*pi/segments
            gather=max(0,min(1,(z-.085)/.052))
            wrinkle=(.025*sin(5*a+z*18)+.018*cos(9*a-z*26)) + gather*(.082*sin(9*a+.2*sin(3*a))+.022*sin(15*a))
            rr=r*(1+wrinkle)
            rx=.055 if not opened else .050
            ry=.040 if not opened else .050
            zz=z+gather*.0035*sin(9*a+.5)
            row.append(transform(V((rx*rr*cos(a),ry*rr*sin(a),zz))))
        rows.append(row)
    rings(bm,rows)

def tied(bm,transform=lambda p:p, radius=.00165):
    points=[]
    for i in range(41):
        t=i/40; a=-pi/2+4*pi*t
        points.append(transform(V(((.024-.003*t)*cos(a),(.019-.002*t)*sin(a),.115+.006*t))))
    tube(bm,points,radius,6)
    for path in [
        [(0,-.021,.120),(.006,-.026,.125),(.010,-.028,.120),(.006,-.03,.113),(-.005,-.028,.116),(0,-.021,.120)],
        [(-.004,-.025,.117),(-.015,-.028,.111),(-.019,-.034,.094),(-.017,-.038,.080)],
        [(.004,-.026,.117),(.017,-.030,.110),(.024,-.034,.100),(.023,-.039,.089)]
    ]:
        tube(bm,[transform(p) for p in curved(path,3)],radius*.83,6)

def tint(o,fn):
    base=COLORS[o.data.materials[0].name]
    layer=o.data.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
    for v,c in zip(o.data.vertices,layer.data):
        f=fn(v.co)
        c.color=(*(max(0,min(1,b*f)) for b in base),1)
    m=o.data.materials[0]; nodes=m.node_tree.nodes
    a=nodes.get('Guilt color')
    if not a:
        a=nodes.new('ShaderNodeVertexColor'); a.name='Guilt color'; a.layer_name='Color'
        m.node_tree.links.new(a.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color'])

def grain(bm,c,size,angle):
    # Plump tapered kernels, with a shallow crease on the longitudinal face.
    q=Matrix.Rotation(angle,3,'Z')
    rows=[]
    for x,w in [(-1,0),(-.55,.85),(.48,1),(1,0)]:
        if not w: rows.append([V(c)+q@V((x*size,0,0))]); continue
        rows.append([V(c)+q@V((x*size,w*size*.43*cos(a),
             w*size*.36*sin(a)-w*size*.10*max(0,sin(a))**12)) for a in [2*pi*i/6 for i in range(6)]])
    rings(bm,rows)

def wheat(bm,rx,ry,bottom,top,count,center=(0,0)):
    # The solid tapered interior remains present when the web scales z from zero.
    rows=[[(center[0],center[1],bottom)]]
    for r,t in [(0.62,0),(.92,.02),(.91,.45),(1,1),(.75,1),(.5,1),(.25,1)]:
        row=[]
        for i in range(48):
            a=2*pi*i/48; x=rx*r*cos(a); y=ry*r*sin(a)
            z=bottom+(max(bottom+.002,top(x,y)-.0015)-bottom)*t
            row.append((center[0]+x,center[1]+y,z))
        rows.append(row)
    rows.append([(center[0],center[1],top(0,0)-.0015)])
    rings(bm,rows)
    for j in range(count):
        a=j*2.399963; r=sqrt((j+.5)/count)*.96
        x=rx*r*cos(a); y=ry*r*sin(a)
        size=random.uniform(.0035,.0046) if rx<.06 else random.uniform(.007,.010)
        grain(bm,(x+center[0],y+center[1],top(x,y)),size,random.random()*2*pi)

def soft_box(bm,c,r,seg=64,n=18):
    rows=[]
    for j in range(n+1):
        a=-pi/2+pi*j/n
        if j in (0,n): rows.append([(c[0],c[1],c[2]+r[2]*sin(a))]); continue
        row=[]
        for i in range(seg):
            b=i*2*pi/seg
            sp=lambda t,p:math.copysign(abs(t)**p,t)
            x=r[0]*sp(cos(a),.42)*sp(cos(b),.40)
            y=r[1]*sp(cos(a),.42)*sp(sin(b),.40)
            z=r[2]*sp(sin(a),.45)
            d=.007*sin(b*7+a*9)*sin(pi*j/n)
            row.append((c[0]+x+d*cos(b),c[1]+y+d*sin(b),c[2]+z+.005*sin(b*5+a*7)))
        rows.append(row)
    rings(bm,rows)

def fit(o,dims):
    pts=[v.co for v in o.data.vertices]
    for i,t in enumerate(dims):
        if t is None: continue
        lo=min(p[i] for p in pts); hi=max(p[i] for p in pts)
        f=t/(hi-lo)
        for v in o.data.vertices: v.co[i]*=f

def build():
    reset()
    k=root('sack'); bm=bmesh.new(); sack_shape(bm,detail=True)
    o=mesh('sack_m',bm,'p_sackcloth',k); fit(o,(.11,.08,.15))
    bm=bmesh.new(); tied(bm); mesh('sack_s',bm,'p_rope',k)
    k=root('sackopen'); bm=bmesh.new(); sack_shape(bm,True,detail=True)
    o=mesh('sackopen_m',bm,'p_sackcloth',k); fit(o,(.10,.10,.15))
    k=root('sackfill'); bm=bmesh.new()
    wheat(bm,.039,.038,0,lambda x,y:.126+.003*noise.noise(V((x*80,y*80,1))),85)
    mesh('sackfill_m',bm,'g_wheat',k)
    k=root('sackrow'); cloth=bmesh.new(); rope=bmesh.new()
    for i,(x,y,z,a) in enumerate([(-.103,.025,-.32,-.15),(.065,.060,-.35,.45),
                                 (-.012,-.060,-.35,-.3),(.105,-.055,-.29,.15),(-.076,-.075,-.27,.4)]):
        q=Matrix.Rotation(a,3,'Z')
        def transform(p): return q@p+V((x,y,z))
        sack_shape(cloth,False,transform); tied(rope,transform)
        tube(rope,curved([(0,0,-.008),(x*.35,y*.35,-.05),(x*.85,y*.85,z+.15),(x,y,z+.120)],5),.0024,7)
    tube(rope,curved([(-.019,0,-.02),(-.022,0,.002),(0,0,.019),(.022,0,.002),(.019,0,-.02),(0,0,-.025)],8),.0025,8)
    mesh('sackrow_m',cloth,'p_sackcloth',k); mesh('sackrow_s',rope,'p_rope',k)
    k=root('rowrope'); bm=bmesh.new()
    path=[V(((.055+.024*i/110)*cos(t),(.035+.019*i/110)*sin(t),.004+.0015*sin(t*2))) for i,t in enumerate([i*4*pi/110 for i in range(111)])]
    path += [V((.079+.075*i/18,-.025*sin(i*pi/18),.004)) for i in range(1,19)]
    length=sum((b-a).length for a,b in zip(path,path[1:]))
    tube(bm,[V((p.x*.7/length,p.y*.7/length,p.z)) for p in path],.0024,8)
    mesh('rowrope_m',bm,'p_rope',k)
    k=root('grainjar'); bm=bmesh.new()
    lathe(bm,[(0,0),(.126,0),(.148,.012),(.178,.047),(.208,.112),(.226,.188),(.23,.270),
              (.225,.346),(.210,.414),(.184,.471),(.145,.525),(.140,.565),(.150,.586),
              (.154,.605),(.150,.620),(.133,.620),(.129,.607),(.130,.585),(.125,.562),
              (.133,.532),(.169,.470),(.197,.412),(.212,.345),(.217,.27),(.207,.190),
              (.179,.112),(.132,.040),(0,.024)],seg=96,wobble=.012)
    for s in (-1,1):
        tube(bm,curved([(s*.168,0,.485),(s*.201,0,.488),(s*.229,0,.460),(s*.232,0,.424),(s*.207,0,.401)],8),.017,12)
    o=mesh('grainjar_m',bm,'p_clay',k)
    o.data.materials[0].diffuse_color=(*COLORS['p_clay'],1)
    bm=bmesh.new()
    def jar_top(x,y): return .53-.036*exp(-((x+.035)**2+(y-.018)**2)/.037**2)+.003*noise.noise(V((x*24,y*24,1)))
    wheat(bm,.128,.128,.03,jar_top,260)
    mesh('grainjar_f',bm,'g_wheat',k)
    k=root('jarlid'); bm=bmesh.new()
    lathe(bm,[(0,0),(.158,0),(.169,.006),(.170,.015),(.165,.026),(.148,.030),(0,.030)],seg=80)
    tube(bm,curved([(-.037,0,.026),(-.034,0,.057),(0,0,.069),(.034,0,.057),(.037,0,.026)],8),.010,12)
    mesh('jarlid_m',bm,'p_wood',k)
    k=root('scoop'); bm=bmesh.new()
    lathe(bm,[(0,-.011),(.025,-.009),(.036,-.003),(.042,.012),(.0425,.021),
              (.039,.023),(.035,.018),(.031,.007),(.020,.001),(0,0)],(.118,0,0),64,.012)
    tube(bm,curved([(-.081,0,.006),(-.063,0,.006),(0,0,.004),(.065,0,.002),(.084,0,0)],7),
          .009,12)
    mesh('scoop_m',bm,'p_wood',k)
    bm=bmesh.new(); wheat(bm,.034,.034,.001,lambda x,y:.017+.006*max(0,1-(x*x+y*y)/.034**2),55,(.118,0))
    mesh('scoop_f',bm,'g_wheat',k)
    k=root('bundle'); bm=bmesh.new(); soft_box(bm,(0,.21,0),(.305,.205,.195),64,22)
    o=mesh('bundle_m',bm,'p_cloth',k); fit(o,(.62,.42,.40))
    bm=bmesh.new()
    # Two crossed loops follow the angular, softly rounded package.
    for axis in (0,1):
        pts=[]
        for i in range(96):
            a=i*2*pi/96; sp=lambda t:math.copysign(abs(t)**.25,t)
            pts.append((.307*sp(cos(a)),.21+.207*sp(sin(a)),0) if axis==0 else
                       (0,.21+.207*sp(cos(a)),.198*sp(sin(a))))
        tube(bm,pts,.006,9,True)
    tube(bm,curved([(-.014,.426,.005),(0,.438,.019),(.016,.431,0),(0,.438,-.015),(-.012,.426,.005)],6),.006,8)
    mesh('bundle_s',bm,'p_rope',k)
    k=root('scale'); bm=bmesh.new()
    tube(bm,[(-.17,0,-.056),(0,0,-.052),(.17,0,-.056)],[.006,.009,.006],12)
    tube(bm,[(0,0,-.052),(0,0,-.014)],.006,12)
    tube(bm,[(.014*cos(a),0,.014*sin(a)) for a in [i*2*pi/48 for i in range(48)]],.0035,10,True)
    for s in (-1,1):
        lathe(bm,[(0,-.222),(.026,-.222),(.042,-.215),(.050,-.203),(.050,-.199),
                  (.046,-.198),(.041,-.207),(.025,-.216),(0,-.217)],(s*.17,0,0),64)
    mesh('scale_m',bm,'p_bronze',k)
    bm=bmesh.new()
    for s in (-1,1):
        for j in range(3):
            a=j*2*pi/3+.3
            tube(bm,[(s*.17,0,-.060),(s*.17+.047*cos(a),.047*sin(a),-.20)],.0016,7)
    mesh('scale_s',bm,'p_rope',k)
    k=root('silver'); bm=bmesh.new()
    for i,(x,y,r,z) in enumerate([(-.022,.004,.012,.007),(.012,.012,.011,.006),(.016,-.014,.010,.005),
                                 (-.007,-.016,.008,.004),(-.002,.018,.006,.003)]):
        geo=bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1)
        for v in geo['verts']:
            p=v.co.copy(); v.co=V((x+r*p.x*(1+.25*noise.noise(p*3)),y+r*.72*p.y,
                                   z*(1+p.z*.8)))
    o=mesh('silver_m',bm,'g_silver',k,smooth=False); fit(o,(.07,None,None))
    o.data.materials[0].node_tree.nodes.get('Principled BSDF').inputs['Metallic'].default_value=.8
    k=root('purse'); bm=bmesh.new()
    def tiny(p): return V((p.x*.70,p.y*.75,p.z*.60))
    sack_shape(bm,False,tiny); tied(bm,tiny,.0014)
    mesh('purse_m',bm,'p_leather',k)
    k=root('bedding'); bm=bmesh.new()
    # Rounded woven mat with visible alternating reeds and tied edges.
    box(bm,(0,0,.010),(1.9,.8,.020))
    for i in range(70):
        x=-.94+i*1.88/69
        tube(bm,[(x,-.397,.019),(x+.003*sin(i),0,.024),(x,.397,.019)],.006,6)
    for y in (-.38,-.19,0,.19,.38):
        tube(bm,[(x,y,.024+.002*cos(i*pi)) for i,x in enumerate([-.94+j*1.88/35 for j in range(36)])],.003,5)
    mesh('bedding_m',bm,'p_mat',k)
    def blanket(u,v):
        x=-.88+u*1.68; y=-.34+v*.68
        fold=max(0,(u+v-1.50)/.50)
        return (x-.20*fold**2,y-.07*fold**2,.034+.18*fold**1.7+.009*sin(u*20+v*5)*sin(pi*v))
    o=panel('bedding_b',blanket,36,18,1.68,.68,'p_cloth',(0,0,1),.012); o.parent=k
    k=root('flapcorner')
    o=panel('flapcorner_m',lambda u,v:(1.1*(u-.5),.045*sin(2*pi*(u*6+.20*sin(u*17)+.05*v))*(.45+.55*v),
           -1.2*v+.007*sin(u*19)*v),48,16,1.1,1.2,'p_cloth',(0,1,0),.008); o.parent=k
    # Vertex colors are consistent for every mesh using a tinted material.
    for o in bpy.context.scene.objects:
        if o.type=='MESH' and o.data.materials[0].node_tree.nodes.get('Guilt color') and not o.data.color_attributes:
            tint(o,lambda p:1)
    export('guilt'); inspect('guilt')
    camera=preview_setup()
    paths=[]
    names=['sack','sackopen','sackfill','sackrow','rowrope','grainjar','jarlid','scoop','bundle','scale','silver','purse','bedding','flapcorner']
    for i,n in enumerate(names):
        k=bpy.data.objects[n]
        for o in bpy.context.scene.objects:
            if o.type=='MESH': o.hide_render=o.parent!=k
        pts=[o.matrix_world@v.co for o in k.children for v in o.data.vertices if o.type=='MESH']
        mn=V([min(p[a] for p in pts) for a in range(3)])
        mx=V([max(p[a] for p in pts) for a in range(3)])
        center=(mn+mx)/2; size=max(mx-mn)
        distance=max(.5,size*1.8)
        direction=V((.55,-.85,.63)).normalized()
        if n=='grainjar': direction=V((.40,-.65,1.18)).normalized()
        if n=='flapcorner': direction=V((.25,-1,.08)).normalized()
        lens=min(105,40*distance/max(.14,size*1.8))
        paths.append(shot(camera,'guilt',i,center+direction*distance,center,lens))
    sheet_image('guilt',paths,3)

if __name__=='__main__':
    build()
