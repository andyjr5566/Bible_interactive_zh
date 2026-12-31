import { context, soundOn, startSound } from './sound'

type Sting = 'win'|'lose'
type Situation = {
  enabled:boolean, solemn?:boolean, paused?:boolean, started:boolean, speaking:boolean, folder:boolean, hush:boolean,
  acting:boolean, result:boolean, sting:Sting|null
}

export function levels(state:Situation) {
  if (state.paused || !state.enabled || !state.started) return {beat:0,tune:0,sting:0,solemn:0}
  if (state.solemn) return {beat:0,tune:0,sting:0,
    solemn:.12*(state.speaking ? .45 : 1)*(state.acting ? .5 : 1)}
  const quiet = state.acting || state.sting || state.hush
  const scale = quiet ? 0 : (state.result ? .7 : 1) * (state.speaking ? .45 : 1)
  return {solemn:0,beat:.20*scale, tune:state.folder ? 0 : .14*scale,
    sting:state.enabled && state.sting ? .22 : 0}
}

const state:Situation = {
  enabled:false, started:false, speaking:false, folder:false, hush:false,
  acting:false, result:false, sting:null
}
let tracks: {beat:GainNode,tune:GainNode}|undefined
let solemn:GainNode|undefined
let loadingSolemn=false
let loading = false
let accent:AudioBufferSourceNode|undefined
let accentGain:GainNode|undefined
let last = levels(state)
let fadeIn = false
let wasHushed = false
let wasSpeaking = false

async function load(audio:AudioContext,name:string) {
  const response = await fetch(import.meta.env.BASE_URL+'audio/'+name+'.mp3')
  if (!response.ok) throw Error(response.statusText)
  return audio.decodeAudioData(await response.arrayBuffer())
}
function channel(audio:AudioContext,buffer:AudioBuffer) {
  const source = audio.createBufferSource()
  source.buffer = buffer
  const gain = audio.createGain()
  gain.gain.value = 0
  source.connect(gain).connect(audio.destination)
  return {source,gain}
}
async function start(audio:AudioContext) {
  const [beat,tune] = await Promise.all([load(audio,'bgm-beat'),load(audio,'bgm-tune')])
  const time = audio.currentTime + .02
  const loop = (buffer:AudioBuffer)=>loopTrack(audio,buffer,time,160*60/104)
  tracks = {beat:loop(beat),tune:loop(tune)}
  fadeIn = true
  mix()
}
function loopTrack(audio:AudioContext,buffer:AudioBuffer,time:number,length:number) {
  const {source,gain} = channel(audio,buffer)
  source.loop = true
  source.loopStart = .2
  source.loopEnd = .2+length
  source.start(time,.3)
  return gain
}

export function listenForSound(target:EventTarget) {
  for (const event of ['click','touchend','keydown']) {
    target.addEventListener(event,()=>{
      startSound()
      refreshMusic()
    },true)
  }
}

export function refreshMusic() {
  const audio=context
  if (audio && state.enabled && state.started) {
    if (state.solemn && !solemn && !loadingSolemn) {
      loadingSolemn=true
      void load(audio,'bgm-solemn').then(buffer=>{
        solemn=loopTrack(audio,buffer,audio.currentTime+.02,64)
        fadeIn=true
        mix()
      }).catch(()=>{}).finally(()=>{loadingSolemn=false})
    } else if (!state.solemn && !tracks && !loading) {
      loading=true
      void start(audio).catch(()=>{}).finally(()=>{loading=false})
    }
  }
  mix()
}

let wasSolemn=false
function mix() {
  const audio = context
  if (!audio) return
  const next = levels(state)
  const switching=!!state.solemn!==wasSolemn || fadeIn
  const duration = !state.enabled ? .03 : switching ? 1.5 :
    !state.solemn && (state.hush || state.acting || state.sting) ? .03 :
    wasHushed ? .3 : state.speaking && !wasSpeaking ? .15 :
    wasSpeaking && !state.speaking ? .8 : .6
  for (const key of ['beat','tune','solemn'] as const) {
    const gain = (key==='solemn'?solemn:tracks?.[key])?.gain
    if (gain && (fadeIn || last[key]!==next[key])) {
      gain.cancelScheduledValues(audio.currentTime)
      gain.setTargetAtTime(next[key],audio.currentTime,duration/6)
    }
  }
  last = next
  wasSolemn=!!state.solemn
  wasHushed = state.hush
  wasSpeaking = state.speaking
  fadeIn = false
}

let ticket = 0
async function playSting(audio:AudioContext,name:Sting,token:number) {
  try {
    const buffer = await load(audio,'sting-'+name)
    if (ticket!==token || !state.enabled) return
    const {source,gain} = channel(audio,buffer)
    accent = source
    accentGain = gain
    gain.gain.setTargetAtTime(levels(state).sting,audio.currentTime,.004)
    source.onended = ()=>{
      if (ticket!==token) return
      accent = accentGain = undefined
      state.sting = null
      mix()
    }
    source.start()
  } catch {
    if (ticket===token) {
      state.sting = null
      mix()
    }
  }
}

export function updateMusic(now:Omit<Situation,'enabled'|'sting'|'paused'>,ending?:Sting) {
  Object.assign(state,{solemn:false},now,{enabled:soundOn()})
  if ((state.solemn || !state.result || !state.enabled) && state.sting) {
    ticket++
    if (accent && accentGain && context) {
      accentGain.gain.setTargetAtTime(0,context.currentTime,.004)
      accent.stop(context.currentTime+.03)
    }
    accent = accentGain = undefined
    state.sting = null
  }
  if (ending && !state.solemn && state.enabled && context) {
    state.sting = ending
    void playSting(context,ending,++ticket)
  }
  refreshMusic()
}

export function music() {
  const {beat,tune,solemn:volume} = levels({...state,paused:!(state.solemn?solemn:tracks) || context?.state!=='running'})
  return {playing:!!(beat || tune || volume),beat,tune,solemn:volume,sting:state.sting}
}
