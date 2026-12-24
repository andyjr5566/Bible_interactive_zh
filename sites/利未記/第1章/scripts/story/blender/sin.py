import sys
import os
sys.dont_write_bytecode=True
sys.path.insert(0,os.path.dirname(__file__))
from tent import *

def pot(parent,name,r,h,notch=0):
    bm=bmesh.new()
    lathe(bm,[(0,0),(.53*r,0),(.61*r,.055*h),(.74*r,.17*h),(.85*r,.32*h),(.92*r,.53*h),(.97*r,.78*h),
        (r,.92*h),(.99*r,h),(.88*r,h),(.86*r,.87*h),(.82*r,.64*h),
        (.73*r,.44*h),(.64*r,.29*h),(.47*r,.17*h),(0,.17*h)],seg=96,wobble=.018,notch=notch)
    mesh(name,bm,'p_clay',parent)

def log(bm,a,b,r,knots=False):
    a,b=V(a),V(b)
    pts=[a.lerp(b,i/8)+V((0,.012*sin(i*1.7),.009*cos(i*2))) for i in range(9)]
    before=set(bm.verts)
    tube(bm,pts,[r*(1+.095*sin(i*1.5)) for i in range(9)],11)
    for v in set(bm.verts)-before:
        v.co+=V((noise.noise(v.co*28),noise.noise(v.co*28+V((3,0,0))),noise.noise(v.co*28+V((0,3,0)))))*r*.12
    if knots:
        axis=(b-a).normalized()
        q=V((0,0,1)).rotation_difference(axis)
        for j in range(random.randint(1,3)):
            t=random.uniform(.18,.82); angle=random.uniform(0,2*pi)
            radial=q@V((cos(angle),sin(angle),0))
            c=a.lerp(b,t)+radial*r*.87
            tube(bm,[c-radial*r*.15,c+radial*r*.24], [r*.32,r*.19],8)
            ring=[c+radial*r*.24+(axis*cos(i*2*pi/12)+radial.cross(axis)*sin(i*2*pi/12))*r*.21 for i in range(12)]
            tube(bm,ring,r*.035,4,True)

def curved(points,steps=9):
    pts=list(map(V,points)); out=[]
    for i in range(len(pts)-1):
        a,b,c,d=pts[max(0,i-1)],pts[i],pts[i+1],pts[min(len(pts)-1,i+2)]
        for j in range(steps):
            t=j/steps
            out.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t))
    return out+[pts[-1]]

def sack(parent,opened):
    bm=bmesh.new()
    rows=[]
    # Exterior, rounded lip, then interior of the open mouth.
    prof=[(0,0),(.042,.005),(.061,.022),(.065,.053),(.053,.090),(.033,.109),
          (.041 if opened else .022,.124),(.038 if opened else .018,.13),
          (.033 if opened else .009,.125),(.029 if opened else .007,.110),
          (.024,.082),(.039,.052),(.026,.023),(0,.018)]
    for r,z in prof:
        if not r: rows.append([(0,0,z)]); continue
        rows.append([(r*cos(a)*(1+.09*sin(5*a+z*25)),r*.70*sin(a)*(1+.13*cos(7*a-z*15)),
                      z+.003*sin(5*a)*min(1,z/.02)) for a in [2*pi*i/64 for i in range(64)]])
    rings(bm,rows)
    o=mesh(parent.name+'_m',bm,'p_sackcloth',parent)
    bpy.context.view_layer.objects.active=o
    mod=o.modifiers.new('Soft cloth contours','SUBSURF'); mod.levels=1
    bpy.ops.object.modifier_apply(modifier=mod.name)
    # Sewn rectangular repair panel with stitch marks, built as a closed soft patch.
    bm=bmesh.new()
    box(bm,(.006,-.049,.048),(.049,.007,.040))
    patch=mesh('repair',bm,'p_sackcloth',parent,bevel=.004)
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True); patch.select_set(True); bpy.context.view_layer.objects.active=o
    bpy.ops.object.join()
    bm=bmesh.new()
    for i in range(7):
        x=-.015+i*.007
        for z in (.030,.066): tube(bm,[(x,-.053,z),(x+.004,-.054,z+.002)],.001,5)
    for z in [.035,.042,.049,.056,.063]:
        for x in (-.018,.030): tube(bm,[(x,-.053,z),(x+.001,-.054,z+.004)],.001,5)
    if opened:
        tube(bm,[(.029,.012,.110),(.041,.019,.09),(.054,.028,.072),(.058,.025,.05)],.0024,8)
        tube(bm,[(.025,.013,.112),(.044,.009,.093),(.061,.006,.081)],.0024,8)
    else:
        tube(bm,[((.040-.008*i/128)*cos(a),(.030-.006*i/128)*sin(a),.106+.008*i/128) for i,a in enumerate(
            [-pi/2+4*pi*j/128 for j in range(129)])],.0025,10)
        tube(bm,curved([(0,-.022,.114),(.009,-.029,.118),(.009,-.035,.111),(0,-.034,.106),(-.008,-.028,.113),(0,-.023,.115)]),.0027,10)
        tube(bm,curved([(-.003,-.029,.111),(-.017,-.031,.103),(-.020,-.038,.087),(-.014,-.042,.070),(-.019,-.040,.059)]),.0021,9)
        tube(bm,curved([(.004,-.029,.111),(.018,-.030,.104),(.024,-.036,.092),(.028,-.040,.078),(.023,-.044,.065)]),.0021,9)
    mesh(parent.name+'_s',bm,'p_rope',parent)

def build():
    reset()
    k=root('bowl')
    pot(k,'bowl_m',.10,.085)
    bm=bmesh.new()
    lathe(bm,[(0,.048),(.080,.048),(.085,.062),(.085,.065),(0,.065)],seg=64,wobble=.009)
    mesh('bowl_f',bm,'p_blood',k)
    k=root('dab'); bm=bmesh.new()
    rows=[[(0,0,-.001)]]
    for side in (-1,1):
        rows.append([(.024*cos(a)*(1+.07*sin(7*a)),.014*sin(a)*(1+.12*cos(5*a)),
                      side*.0006+.0004*cos(a)**2) for a in [2*pi*i/48 for i in range(48)]])
    rows.append([(0,0,.001)])
    rings(bm,rows); mesh('dab_m',bm,'p_blood',k)
    k=root('staff'); bm=bmesh.new()
    tube(bm,[(.012*sin(i*.4),.008*sin(i*.7),-1+i*1.27/24) for i in range(25)],
         [.024+.012*i/24 for i in range(25)],20)
    lathe(bm,[(0,.26),(.032,.26),(.041,.277),(.045,.296),(.035,.323),(.016,.344),(0,.35)],seg=40,wobble=.035)
    for i in range(7):
        a=i*2*pi/7
        tube(bm,curved([(.032*cos(a),.032*sin(a),.267),(.045*cos(a+.1),.045*sin(a+.1),.296),
                 (.032*cos(a+.2),.032*sin(a+.2),.326),(.012*cos(a+.24),.012*sin(a+.24),.345)]),.0028,8)
    mesh('staff_m',bm,'p_wood',k)
    bm=bmesh.new(); lathe(bm,[(.029,-.017),(.034,-.017),(.035,.019),(.029,.019),(.029,-.017)],center=(.008,.004,-.325),seg=32)
    # The ring profile is closed without duplicating the seam.
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000001)
    mesh('staff_b',bm,'p_bronze',k)
    k=root('bier'); bm=bmesh.new()
    for s in (-1,1): log(bm,(-1.5,s*.48,.055),(1.5,s*.48,.055),.053)
    for x in (-.86,-.43,0,.43,.86): log(bm,(x,-.44,.115),(x,.44,.115),.048)
    mesh('bier_m',bm,'p_log',k)
    def cover(u,v):
        # A single draped shell with the shape of the concealed load.
        x=(u-.5)*2.14; y=(v-.5)*1.23
        t=abs(2*v-1); e=abs(2*u-1)
        belly=.46+.21*math.exp(-((x+.28)/.52)**2)+.11*math.exp(-((x-.69)/.24)**2)
        z=-.2+(belly+.2)*max(0,1-t**4.5)*max(0,1-e**8)
        z+=.025*sin(u*46+v*9)*(t**2+e**3)*.5
        return (x+.025*sin(v*25)*e,y+.025*sin(u*31)*t,z)
    o=panel('bier_c',cover,55,42,2.14,1.23,'p_cloth',(0,0,1),.026)
    o.parent=k
    k=root('pyre'); bm=bmesh.new()
    for layer in range(5):
        along=layer%2==0
        count=6 if along else 8
        for j in range(count):
            off=(j/(count-1)-.5)*(1.30 if along else 1.88)+random.uniform(-.08,.08)
            length=random.uniform(.72,1.12) if along else random.uniform(.48,.81)
            z=.12+layer*.145+random.uniform(-.048,.048)
            angle=(0 if along else pi/2)+random.uniform(-.19,.19)
            center=V((random.uniform(-.10,.10),off,z) if along else (off,random.uniform(-.09,.09),z))
            d=V((cos(angle),sin(angle),random.uniform(-.085,.085)))
            log(bm,center-d*length,center+d*length,random.uniform(.05,.11),True)
    for a,b in [((-.95,-.69,.10),(-.50,-.34,.61)),((.92,.60,.08),(.61,.22,.66)),((-.98,.30,.08),(-.62,.06,.63))]:
        log(bm,a,b,random.uniform(.055,.09),True)
    o=mesh('pyre_l',bm,'p_log',k)
    dims=[max(v.co[i] for v in o.data.vertices)-min(v.co[i] for v in o.data.vertices) for i in range(3)]
    for v in o.data.vertices:
        v.co.x*=2.2/dims[0]; v.co.y*=1.6/dims[1]; v.co.z*=.8/dims[2]
    bm=bmesh.new()
    rows=[[(0,0,-.012)]]
    for r,z in [(1,-.009),(1,.005),(.8,.025),(.45,.047),(.15,.060)]:
        rows.append([(1.50*r*cos(a)*(1+.045*sin(9*a)+.023*cos(13*a)),1.20*r*sin(a)*(1+.05*sin(7*a)),z+.009*r*sin(11*a)) for a in [2*pi*i/96 for i in range(96)]])
    rows.append([(0,0,.061)])
    rings(bm,rows); mesh('pyre_a',bm,'p_ash',k)
    k=root('cage'); bm=bmesh.new()
    for i in range(18):
        a=i*2*pi/18
        pts=[(r*cos(a+.035*sin(j)),r*sin(a+.035*sin(j)),z) for j,(r,z) in enumerate(
            [(.115,.014),(.143,.04),(.148,.095),(.140,.155),(.116,.207),(.067,.236),(.018,.247)])]
        tube(bm,pts,.0045,8)
    for z,r in [(j*.007,.12+j*.004) for j in range(7)]+[(.072,.147),(.11,.147),(.147,.141),(.182,.128),(.211,.109),(.235,.067),(.246,.021)]:
        tube(bm,[((r+.003*cos(18*a))*cos(a),(r+.003*cos(18*a))*sin(a),z+.002*sin(18*a)) for a in [2*pi*i/144 for i in range(144)]],.0035,6,True)
    for i in range(11):
        y=(i-5)*.021
        x=math.sqrt(.118**2-y*y)
        tube(bm,[(-x,y,.008),(0,y,.006),(x,y,.008)],.004,7)
    tube(bm,[(.038*cos(i*pi/20),0,.239+.042*sin(i*pi/20)) for i in range(21)],.007,10)
    o=mesh('cage_m',bm,'p_basket',k)
    lo=min(v.co.z for v in o.data.vertices); hi=max(v.co.z for v in o.data.vertices)
    dx=max(v.co.x for v in o.data.vertices)-min(v.co.x for v in o.data.vertices)
    dy=max(v.co.y for v in o.data.vertices)-min(v.co.y for v in o.data.vertices)
    for v in o.data.vertices:
        v.co.z=(v.co.z-lo)*.26/(hi-lo)
        v.co.x*=.30/dx; v.co.y*=.30/dy
    sack(root('pouch'),False); sack(root('pouchopen'),True)
    k=root('handmeal'); bm=bmesh.new()
    lathe(bm,[(0,0),(.055,0),(.059,.001),(.060,.002),(.058,.0035),(.046,.007),(.026,.012),(.013,.014),(0,.015)],seg=96,wobble=.019)
    mesh('handmeal_m',bm,'g_flour',k)
    pot(root('plainbowl'),'plainbowl_m',.085,.075,.013)
    export('sin')
    inspect('sin')
    camera=preview_setup()
    paths=[]
    names=['bowl','dab','staff','bier','pyre','cage','pouch','pouchopen','handmeal','plainbowl']
    for i,n in enumerate(names):
        k=bpy.data.objects[n]
        for o in bpy.context.scene.objects:
            if o.type=='MESH': o.hide_render=o.parent!=k
        pts=[o.matrix_world@v.co for o in k.children if o.type=='MESH' for v in o.data.vertices]
        mn=V([min(p[a] for p in pts) for a in range(3)])
        mx=V([max(p[a] for p in pts) for a in range(3)])
        center=(mn+mx)/2
        size=max(mx-mn)
        distance=max(.5,size*1.9)
        pos=center+V((.55,-.79,.59)).normalized()*distance
        lens=min(85,40*distance/max(.17,size*1.9))
        paths.append(shot(camera,'sin',i,pos,center,lens))
    sheet_image('sin',paths,3)

if __name__=='__main__':
    build()
