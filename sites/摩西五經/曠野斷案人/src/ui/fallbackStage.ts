import type { CastMember, CreateStage, Spot, Light } from '../scene/contract'

import { timeline } from '../scene/timing'

const positions:Record<Spot,[number,number]> = {
  left:[.34,.36],right:[.66,.36],queue:[.82,.1],judge:[.16,.68],
  leftBack:[.16,.1],rightBack:[.84,.68],center:[.5,.69],offstage:[0,0]
}
export const createStage:CreateStage = canvas => {
  const ctx = canvas.getContext('2d')!
  let cast:CastMember[] = []
  let focus:string|null = null
  let insets = {top:0,left:0,right:0,bottom:0}
  let bright:string[] = []
  const callbacks = new Set<()=>void>()
  const points = new Map<string,{x:number,y:number,r:number}>()
  const talking = new Set<string>()
  const hidden = new Set<string>()
  let roles:string[]|undefined
  let progress=0
  let light:Light='dawn'
  let waiting=12
  let aisle=false
  let division:ReturnType<typeof setTimeout>|undefined
  let finishDivision:()=>void=()=>{}
  let playback:ReturnType<typeof timeline>|undefined
  // 隊伍裡不只一個人時往左排開，名牌才不會疊在一起
  function apart(member:CastMember):[number,number] {
    const [u,v]=positions[member.spot]
    const line=cast.filter(m=>m.spot==='queue' && m.look?.kind==='person')
    return [u-.14*Math.max(0,line.indexOf(member)),v]
  }
  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight
    const scale = Math.min(2,devicePixelRatio)
    canvas.width = w*scale
    canvas.height = h*scale
    ctx.scale(scale,scale)
    const colors={
      dawn:['#c1d5d2','#f9da9c','#e3b97f','#b98152'],
      noon:['#87c4da','#ffedbf','#e8c281','#bd8755'],
      sunset:['#b57775','#ffcb7d','#ca925b','#99583b'],
      night:['#1b2745','#485173','#67566a','#3c3241']
    }[light]
    const sky = ctx.createLinearGradient(0,0,0,h)
    sky.addColorStop(0,colors[0])
    sky.addColorStop(.35,colors[1])
    sky.addColorStop(.36,colors[2])
    sky.addColorStop(1,colors[3])
    ctx.fillStyle = sky
    ctx.fillRect(0,0,w,h)
    const width = w-insets.left-insets.right, height = h-insets.top-insets.bottom
    points.clear()
    if (!roles && !focus) {
      const count=Math.min(waiting,Math.max(12,Math.floor(width/12)))
      for (let i=0;i<count;i++) {
        if (aisle && Math.abs(i-count/2)<3) continue
        const x=insets.left+width*(i+.5)/count
        const y=insets.top+height*(.08+.04*(i%3))
        ctx.fillStyle=['#926344','#7a7964','#68617a'][i%3]
        ctx.fillRect(x-5,y,10,14)
        ctx.fillStyle='#714532'
        ctx.beginPath()
        ctx.arc(x,y,5,0,Math.PI*2)
        ctx.fill()
      }
    }
    for (const member of cast) {
      const {id,spot,look} = member
      if (!look || (roles ? !roles.includes(id) : spot==='offstage' || hidden.has(id) || (focus && focus!==id))) continue
      const [u,v] = roles ? [(roles.indexOf(id)+1)/(roles.length+1),.45] : focus ? [.5,.4] : apart(member)
      const r = Math.max(12,Math.min(focus?65:38,width*.09,height*(focus?.17:.085)))
      const x = insets.left+width*(u+(roles?progress*.06:0)), y = insets.top+48+Math.max(0,height-65)*v
      points.set(id,{x,y,r})
      ctx.fillStyle = bright.includes(id) ? '#ffda52' : '#694c393d'
      ctx.beginPath()
      ctx.ellipse(x,y+r,r*1.25,r*.42,0,0,Math.PI*2)
      ctx.fill()
      ctx.fillStyle = look.kind==='person' ? look.robe : look.kind==='animal' ? look.coat : '#8c6332'
      ctx.beginPath()
      ctx.roundRect(x-r,y-r*.5,2*r,1.6*r,r*.4)
      ctx.fill()
      ctx.fillStyle = look.kind==='person' ? look.skin : '#5c402f'
      ctx.beginPath()
      ctx.arc(x,y-r*.6,r*.6,0,Math.PI*2)
      ctx.fill()
      if (talking.has(id)) {
        ctx.fillStyle = '#fff3c0'
        ctx.fillRect(x-r*.25,y-r*.45,r*.5,5)
      }
    }
    callbacks.forEach(fn=>fn())
  }
  const resize = new ResizeObserver(draw)
  resize.observe(canvas)
  const stage:ReturnType<CreateStage> & {setWaiting:(n:number)=>void}={
    ready:Promise.resolve(),
    async setCast(list) { stage.skip(); aisle=false; roles=undefined; cast=structuredClone(list); hidden.clear(); focus=null; draw() },
    setLight(value){light=value;draw()},
    setWaiting(n){waiting=n;draw()},
    setAisle(open){aisle=open;draw()},
    divide(ids){
      stage.skip()
      bright=ids
      return new Promise<void>(resolve=>{
        finishDivision=()=>{
          clearTimeout(division)
          division=undefined
          bright=[]
          waiting=0
          draw()
          resolve()
        }
        division=setTimeout(finishDivision,8000)
      })
    },
    skip(){
      playback?.skip()
      playback=undefined
      if (division) finishDivision()
      talking.clear()
      draw()
    },
    focus(id){focus=id==='crowd'||id?.startsWith('over:')?null:id; canvas.dataset.camera=id??''; draw()},
    async crowd(){},
    focusJudge(_mood,_wet){focus=null; canvas.dataset.camera='judge'; draw()},
    mood(){},
    async act(id,gesture) {
      if (gesture!=='talk') {
        const p = points.get(id)
        if (!p) return
        ctx.strokeStyle='#f3c063'
        ctx.lineWidth=4
        ctx.beginPath()
        ctx.arc(p.x,p.y,p.r*1.6,0,Math.PI*2)
        ctx.stroke()
        await new Promise(resolve=>setTimeout(resolve,480))
        draw()
        return
      }
      talking.add(id)
      draw()
      await new Promise<void>(resolve=>{
        const end = ()=>{
          if (!talking.has(id)) {
            callbacks.delete(end)
            resolve()
          }
        }
        callbacks.add(end)
      })
    },
    talkEnd(id){talking.delete(id); draw()},
    setTruth(truth){
      if(!cast.some(m=>m.look?.kind==='thing'&&m.look.model==='tornShoe')) return
      if(truth==='married') hidden.delete('child')
      else hidden.add('child')
      draw()
    },
    show(id,visible){if (visible) hidden.delete(id); else hidden.add(id); draw()},
    play([shot],options){
      roles='from' in shot?[shot.from,shot.to]:'who' in shot?[shot.who??[]].flat():[]
      if ('what' in shot && !roles.includes(shot.what)) roles.splice('from' in shot?1:roles.length,0,shot.what)
      if (shot.do==='split') roles.push('aaron')
      if (shot.do==='wide') roles=shot.who??cast.filter(m=>m.look.kind==='person'&&m.spot!=='offstage').map(m=>m.id)
      const play=timeline(shot,options,{
        move(p){progress=p;draw()},
        speak([name,,cue]){
          for(const id of cue?.hide??[]) hidden.add(id)
          talking.add(cast.find(m=>m.name===name)?.id??'')
        },
        finish(){talking.clear()},
        turns(){}
      })
      playback=play
      let last=performance.now()
      play.advance(0)
      const timer=setInterval(()=>{
        const now=performance.now()
        play.advance((now-last)/1000)
        last=now
      },30)
      void play.done.then(()=>clearInterval(timer))
      return play
    },
    report(){roles=undefined;draw()},
    pick(x,y){
      for (const [id,p] of points) if (Math.abs(x-p.x)<=p.r && Math.abs(y-p.y)<=p.r*1.3) return id
      return null
    },
    anchor(id){
      const p = points.get(id)
      return p ? {x:p.x,y:p.y-p.r,visible:true} : {x:0,y:0,visible:false}
    },
    onFrame(fn){callbacks.add(fn); return ()=>callbacks.delete(fn)},
    setInsets(value){insets=value; draw()},
    highlight(ids){bright=ids??[]; draw()},
    dispose(){stage.skip();resize.disconnect(); callbacks.clear()}
  }
  return stage
}
