"""走路：所有衣服用同一個位移場，層和層之間不會穿過去。"""
import bpy,math,bmesh
from garments import np
from mathutils import Matrix,Euler,Vector
ZH=.93
def hide_shin(o,lo=.17,hi=1.0):
    """裙子裡面看不到的小腿、大腿拿掉。"""
    me=o.data.copy(); bm=bmesh.new(); bm.from_mesh(me); mw=o.matrix_world
    bmesh.ops.delete(bm,geom=[q for q in bm.faces if lo<(mw@q.calc_center_median()).z<hi and abs((mw@q.calc_center_median()).x)<.20],context='FACES'); bm.to_mesh(me); bm.free(); o.data=me
class Walker:
    def __init__(s,skip=()):
        s.o=[];s.b=[]; 
        for o in bpy.data.objects:
            if o.type!='MESH' or o.name in skip: continue
            n=o.name.split('.')[0]
            if n in ('bell36','pom36'): s.b.append((o,np.array(o.location,float),o.rotation_euler.z,'bell' if n=='bell36' else 'pom')); continue
            if n.endswith('_body') or 'body' in n: hide_shin(o)
            o.data=o.data.copy(); me=o.data; mw=np.array(o.matrix_world); v=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',v); v=v.reshape(-1,3); v=v@mw[:3,:3].T+mw[:3,3]; o.parent=None; o.matrix_world=Matrix.Identity(4); s.o.append((o,v,n.endswith('_body') or 'body' in n))
        s.prev=None
    def field(s,p,ph,A,foot=False,amp=1.0):
        """ph：步伐相位（弧度）。右腳往前是 sin(ph)。"""
        x,y,z=p[:,0],p[:,1],p[:,2]; t=np.clip((ZH-z)/ZH,0,1.05); lag=.0 if foot else .55*t; g=t**1.15*(1 if foot else .97)
        r=np.sin(ph-lag); l=-r; wr=np.clip(.5+x/.22,0,1); wr=wr*wr*(3-2*wr); a=r*wr+l*(1-wr)
        if foot: a=np.where(x>0,r,l)
        else:
            f=np.clip(y/.12,-1,1); a=a*.74+f*np.abs(r)*.46     # 前面被伸出去的腿頂開，後面被後腿帶住
            R=math.sin(ph); al=1.10*(R*wr-R*(1-wr)); d=np.sqrt((a-al)**2+.02); mx=.5*(a+al+d); mn=.5*(a+al-d)     # 腿頂到的那一面立刻跟著走，只有離開時才慢半拍；不然小腿會穿出來
            f=np.clip(y/.07,-1,1); a=a+np.maximum(f,0)*(mx-a)+np.maximum(-f,0)*(mn-a)
        q=p.copy(); q[:,1]+=A*a*g*amp; q[:,0]+=.010*math.sin(ph)*np.clip(1-t*.6,0,1)*amp
        c=np.cos(ph-lag)
        if foot:      # 往前擺的那隻腳抬起來
            sw=np.where(x>0,np.maximum(0,np.cos(ph)),np.maximum(0,-np.cos(ph))); q[:,2]+=.055*sw*np.clip(t*1.4-.4,0,1)*amp
        q[:,2]+=(-.011*np.abs(math.sin(ph))+.004)*np.clip(1-t,0,1)*amp
        if not foot:      # 腳背把前襬帶起來一點
            c0=math.cos(ph); q[:,2]+=.034*(wr*max(0,c0)+(1-wr)*max(0,-c0))*np.clip((t-.84)/.11,0,1)*np.clip(y/.05+.6,0,1)*amp
        if not foot: q[:,0]+=np.sign(x)*.012*np.abs(np.cos(ph-lag*1.5))*t*amp+.006*np.sin(ph*1.0+z*9)*t*amp
        return q
    def pose(s,ph,A,pos,yaw=0,amp=1.0,bell=1.0):
        cy,sy=math.cos(yaw),math.sin(yaw); R=np.array([[cy,-sy,0],[sy,cy,0],[0,0,1]]); T=np.array(pos,float)
        for o,v,foot in s.o:
            q=(s.field(v,ph,A,False,amp) if not foot else np.where((v[:,2]>.35)[:,None],s.field(v,ph,A,False,amp),s.field(v,ph,A,True,amp)))@R.T+T; o.data.vertices.foreach_set('co',q.astype('f4').ravel()); o.data.update()
        for i,(o,l,rz,k) in enumerate(s.b):
            q=s.field(l[None],ph,A,False,amp)[0]@R.T+T; o.location=Vector(q); h=(i*37%11)/11
            sw=.42*bell*math.sin(ph*1.0-1.25+h*.7)*math.sin(rz)+.12*bell*math.sin(ph*2+h*6); o.rotation_euler=Euler((sw*.35+.10*bell*math.sin(ph*2.0+h*5),-sw,rz+yaw),'XYZ')
