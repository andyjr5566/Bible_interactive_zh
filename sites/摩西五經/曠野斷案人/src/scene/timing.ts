import type { EndingLine, Shot, ShotOptions } from './contract'

// 一句話停多久（秒）：先看人、再讀字，一般讀者每秒約八個字。台詞、演出、開場都用這一個。
export const reading=(text:string)=>Math.max(1.8,1+text.length*.12)

export const cupSeconds=1.16
export function pourDuration(shot:Extract<Shot,{do:'pour'}>){
  return shot.cups*cupSeconds+(shot.pauseAfter?(shot.pauseSeconds??1.4):0)
}

export function duration(shot:Shot,lines:EndingLine[]) {
  const motion = shot.do==='pour'?pourDuration(shot):{give:2.8,offer:2.8,take:3,feed:2.7,split:2.2,walk:3.6,
    untieRibbon:3.2,tieShoes:6.9,farewell:5.2,newLaces:2.8,ribbonLine:2.6,carryChild:5.5,weddingPair:2.4,betrothed:2.4,
    untieOx:3.6,eatWheat:4.4,thresh:6.6,satisfied:2.6,oxLine:1.6,oxCoins:1.6,leadOx:3.8,passCamp:3.6,restOx:3.6,napOx:2.8,
    passBasins:3.6,carryTent:3.6,patchTent:1.3,moreHoles:1.3,borrowedGoods:1.3,catchThief:2.4,payDonkey:3.4,
    carryPot:4.6,serveSoup:2,waitSoup:2.8,inspectBreak:1.4,cloudClaims:3,rehearse:3,checkMarks:3.6,
    passCoat:2.8,offerBread:1.6,pickPen:2.4,
    liftTogether:4.8,liftAlone:3.8,wipeFaces:1.8,detour:3.6,doorPile:1.8,handReins:3.4,relay:1.3,
    chase:3.6,trail:3.6,release:2.4,halfCoat:1.3,laundry:2.4,roll:4.2,sit:2.8,sitScale:2.6,weighBeans:1.3,pair:1.3,solo:1.3,wide:1.3,night:1.4,wolfLead:3.8,wolfSew:4.3,wolfWake:4.2,wolfEnd:2.6,wolfRags:2.3,wolfSleep:2.3,wolfProof:2.4}[shot.do]
  let end=0
  const cues=lines.map(line=>{
    const [,text,cue]=line
    const start=cue?.late||shot.do==='sitScale'?Math.max(end,motion):end
    end=start+reading(text)
    return {start,end,line}
  })
  const action=Math.max(motion,...cues.map(({start,line:[,,cue]})=>cue?.act==='oath'?start+3.5:cue?.act==='drape'?start+2.4:cue?.act==='drink'?start+2.15:cue?.act==='worn'?start+1.65:0))
  return {action,cues,length:shot.do==='night'?Math.max(motion,end):Math.max(2.6,Math.max(action,end)+1)} // 做完、講完再留一秒才換下一格
}

export function timeline(shot:Shot,options:ShotOptions,callbacks:{
  move:(p:number)=>void
  speak:(line:EndingLine)=>void
  finish:(line:EndingLine)=>void
  turns:()=>void
}) {
  const {action,cues,length}=duration(shot,options.lines)
  let time=0, index=0, started=false, turned=false, reactionAt=-1, reactionLineEnd=-1
  let resolve:()=>void
  const done=new Promise<void>(finish=>resolve=finish)
  function advance(dt:number,skip=false){
    time=Math.min(length,time+dt)
    callbacks.move(Math.min(1,time/action))
    if(!turned&&time>=action){
      turned=true
      callbacks.turns()
    }
    while(index<cues.length){
      const {line,start,end}=cues[index]
      if(time<start) break
      if(!started&&!skip){
        started=true
        callbacks.speak(line)
        options.say(line,(end-start)*1000)
      }
      if(time<end) break
      if(started) callbacks.finish(line)
      if(!skip&&line[2]?.crowd){
        reactionAt=time
        reactionLineEnd=end
        options.react(line[2].crowd)
      }
      started=false
      index++
    }
    if(time===length) resolve()
  }
  return {done,advance,skip:()=>advance(Infinity,true),get status(){
    const current=cues[index]
    const line=started?current?.line:undefined
    return {index:options.index,shot:shot.do,time,duration:length,action,
      text:line?.[1]??'',speaker:line?.[2]?.offstage?'':line?.[0]??'',
      lineEnd:current?.end??cues.at(-1)?.end??0,reactionAt,reactionLineEnd}
  }}
}
