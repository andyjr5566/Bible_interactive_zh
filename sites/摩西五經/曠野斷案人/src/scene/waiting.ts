import * as T from 'three'

const scale = [[12,11],[19,16],[47,28],[86,40],[156,54],[312,72]]
export function waitingSize(count:number){
  if(!Number.isFinite(count)||count<=0) return 0
  let from=0, size=0
  for(const [to,next] of scale){
    if(count<=to) return Math.round(T.MathUtils.lerp(size,next,(count-from)/(to-from)))
    from=to
    size=next
  }
  return size
}

type Seat = [number,number]
export function rows(front:Seat[],portrait=false):Seat[]{
  const seats=[...front]
  // Fill each row from the middle, then extend the wings towards the tents.
  for(const [length,z] of [[13,-7.46],[12,-8.47]]){
    const row:Seat[]=Array.from({length},(_,i)=>[(i-(length-1)/2)*.94,z])
    seats.push(...row.sort((a,b)=>Math.abs(a[0])-Math.abs(b[0])))
  }
  const edge=portrait?3.65:6.55
  for(let column=0;column<3;column++){
    for(let i=0;i<5;i++){
      for(const side of [-1,1]) seats.push([side*(edge+column*.96),-2.26-i*.96])
    }
  }
  for(let i=0;i<6;i++) seats.push([(i-2.5)*.94,-9.47])
  return seats
}

export const smooth=(t:number)=>T.MathUtils.smoothstep(t,0,1)
export const radius=.37
export function aisleX(x:number,open:number){
  return x+Math.sign(x||1)*open*Math.max(0,1.24-Math.abs(x)*.24)
}

export interface Lane {
  x:number
  side:number
  rank:number
  total?:number
  origin:T.Vector3
}
export function lanes(positions:T.Vector3[],count:number){
  const order=positions.map((p,i)=>({p,i})).slice(3).sort((a,b)=>a.p.x-b.p.x)
  const paths:Lane[]=[]
  for(let k=0;k<count;k++){
    const start=Math.round(k*order.length/count)
    const end=Math.round((k+1)*order.length/count)
    const group=order.slice(start,end).sort((a,b)=>b.p.z-a.p.z)
    const x=(k-(count-1)/2)*2.65
    group.forEach(({p,i},rank)=>paths[i]={x,side:x<0?-1:1,rank:rank+1,total:group.length,origin:p.clone()})
  }
  return paths
}

export function route(lane:Lane,seconds:number){
  const {x,side,rank,origin}=lane
  const gather=smooth(seconds/2.35)
  const spacing=lane.total&&lane.total>20?.55:.94
  const travel=Math.max(0,seconds-2.15)*Math.max(4.5,((lane.total??0)*spacing+13)/5.85)
  const distance=travel-rank*spacing
  const point=new T.Vector3(x+side*Math.max(0,distance)*.72,0,
    -3.55+Math.min(0,distance)-Math.max(0,distance)*.69)
  if(spacing<.94) point.x+=(rank%2?.43:-.43)
  return point.lerp(origin,1-gather)
}

// Keep a clear space around the cast, even when a custom place sits inside a row.
export function separate(points:T.Vector3[],obstacles:{position:T.Vector3;radius:number}[],size=radius){
  function push(p:T.Vector3,q:T.Vector3,gap:number){
    const x=p.x-q.x,z=p.z-q.z
    const d=Math.hypot(x,z)
    if(d>=gap) return false
    const factor=(gap-d)/Math.max(.0001,d)
    p.x+=d?x*factor:gap
    p.z+=z*factor
    return true
  }
  for(let pass=0;pass<32;pass++){
    let changed=false
    for(let i=0;i<points.length;i++){
      const point=points[i]
      for(let j=0;j<i;j++){
        const other=points[j]
        const oldX=point.x,oldZ=point.z
        if(!push(point,other,size*2+.025)) continue
        other.x-=(point.x-oldX)*.5
        other.z-=(point.z-oldZ)*.5
        point.x=(oldX+point.x)*.5
        point.z=(oldZ+point.z)*.5
        changed=true
      }
      for(const other of obstacles) changed=push(point,other.position,other.radius+size+.025)||changed
    }
    if(!changed) break
  }
}
