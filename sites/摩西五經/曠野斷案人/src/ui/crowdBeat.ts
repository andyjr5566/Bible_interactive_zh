import type { Crowd } from '../scene/contract'

export function settleDestination(options:{phase:string;hasOpenCase:boolean;target:string;camera:string;current:boolean}):string|undefined{
  if(!options.current||options.phase!=='play'||options.hasOpenCase) return undefined
  const target=options.target||''
  return options.camera===target?undefined:target
}

export function shouldDelayCrowd(crowd:Crowd|undefined,queuedSpeaker:boolean,hasOpenCase:boolean,closeUp:boolean,acting:boolean){
  return !!crowd && !queuedSpeaker && !hasOpenCase && crowd!=='leave' && crowd!=='stepBack' && (closeUp || acting)
}

export async function crowdBeat(options:{acting:boolean;returnCamera:string;isCurrent:()=>boolean;focus:(id:string)=>void;react:()=>unknown;sound:()=>void;wait:()=>Promise<void>}){
  const {acting,returnCamera,isCurrent,focus,react,sound,wait}=options
  focus('crowd')
  react()
  sound()
  await wait()
  if(isCurrent()) focus(acting?'':returnCamera)
}

export async function crowdSpeakerBeat(options:{returnCamera:string;isCurrent:()=>boolean;focus:(id:string)=>void;wait:()=>Promise<void>}){
  const {returnCamera,isCurrent,focus,wait}=options
  await wait()
  if(isCurrent()) focus(returnCamera)
}
