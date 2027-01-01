import { scenesFor, endJoke, returnToReport, type Case, type State } from '../engine/game'
import { crowdSound } from '../sound'
import type { Mood, Stage, Step, ShotOptions } from '../scene/contract'

// 案件結局和葉忒羅共用場景的時間軸、台詞和跳過操作。
export function playShot(stage:Stage,steps:Step[],index:number,lines:ShotOptions['lines'],say:ShotOptions['say']) {
  return stage.play(steps,{index,lines,say,react(reaction){
    void stage.crowd(reaction)
    crowdSound(reaction)
  }})
}

export async function play({c,s,stage,canvas,signal,focus,clearDialogue,setPlayback,skipped,speak,
  moodsBefore,setMood,syncMusic,render,showTrial,testing}:{
  testing?:boolean
  c:Case, s:State, stage:Stage, canvas:HTMLCanvasElement, signal:AbortSignal,
  focus:(id:string)=>void, clearDialogue:()=>void, setPlayback:(value?:ReturnType<Stage['play']>)=>void,
  skipped:()=>boolean, speak:(lines:State['dialogue'])=>Promise<void>,
  moodsBefore:Map<string,Mood>, setMood:(id:string,mood:Mood)=>void,
  syncMusic:(ending?:'win'|'lose')=>void, render:()=>void, showTrial:()=>void
}) {
  const scenes = scenesFor(c,s)
  const joke = !!s.jokeAfter
  focus('')
  if (joke && !scenes[0].steps.length) {
    await speak(scenes[0].lines??[])
  } else {
    for (const [index,scene] of scenes.entries()) {
      if (signal.aborted || skipped()) break
      clearDialogue()
      const night = scene.steps[0].do==='night'
      if (night) {
        canvas.style.transition = 'filter .4s'
        canvas.style.filter = 'brightness(0)'
        stage.setLight('night')
      }
      const playback = playShot(stage,scene.steps,index,scene.lines??[],([who,text],pause)=>{
        // The scene owns gestures and timing. Use the existing dialogue and voice renderer.
        void speak([[who,text,{offstage:true, pause}]])
      })
      setPlayback(playback)
      await playback.done
      if (night) {
        canvas.style.filter = ''
        stage.setLight('dawn')
        canvas.style.transition = ''
      }
    }
  }
  if (signal.aborted) return
  setPlayback(undefined)
  focus('')
  const trial = !!s.original
  if (joke) {
    if(scenes[0].steps.length){
      await stage.setCast(c.cast)
      if(signal.aborted) return
      for(const id of s.hidden) stage.show(id,false)
    }
    endJoke(c,s,!testing)
    for (const [id,mood] of moodsBefore) setMood(id,mood)
  }
  else {
    returnToReport(s,true)
    stage.report()
  }
  syncMusic(joke ? undefined : trial || !s.next ? 'win' : 'lose')
  render()
  if (trial) showTrial()
}
