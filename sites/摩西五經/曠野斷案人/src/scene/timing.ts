import type { EndingLine, Shot, ShotOptions } from './contract'

export function duration(shot:Shot,lines:EndingLine[]) {
  const motion = {give:2.1,offer:2.1,take:2.25,feed:2.1,split:1.65,walk:2.95,
    roll:3.2,sit:2.5,pair:1.3,solo:1.3,wide:1.3,night:.9}[shot.do]
  let end=0
  const cues=lines.map(line=>{
    const [,text,cue]=line
    const start=cue?.late?Math.max(end,motion):end
    const length=shot.do==='walk'?Math.min(1,3/lines.length):Math.min(2.2,.55+text.length*.052)
    end=shot.do==='roll'?Math.min(4,start+length):start+length
    return {start,end,line}
  }).filter(cue=>cue.start<cue.end)
  const action=shot.do==='roll'?motion:Math.max(motion,...cues.map(({start,line:[,,cue]})=>cue?.act==='oath'?start+3.5:cue?.act==='drape'?start+2.4:cue?.act==='drink'?start+2.15:cue?.act==='worn'?start+1.65:0))
  return {action,cues,length:shot.do==='roll'?Math.min(4,Math.max(motion,end)+.5):shot.do==='night'?.9:Math.max(1.8,Math.max(action,end)+.5)}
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
