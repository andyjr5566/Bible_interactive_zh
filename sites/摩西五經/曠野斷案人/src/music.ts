import { context, soundOn } from './sound'

type Sting = 'win'|'lose'
type Situation = {
  enabled:boolean, paused?:boolean, started:boolean, speaking:boolean, folder:boolean, hush:boolean,
  acting:boolean, result:boolean, sting:Sting|null
}

export function levels(state:Situation) {
  if (state.paused) return {beat:0,tune:0,sting:0}
  const quiet = !state.enabled || !state.started || state.acting || state.sting || state.hush
  const scale = quiet ? 0 : (state.result ? .7 : 1) * (state.speaking ? .45 : 1)
  return {beat:.20*scale, tune:state.folder ? 0 : .14*scale,
    sting:state.enabled && state.sting ? .22 : 0}
}

const state:Situation = {
  enabled:false, started:false, speaking:false, folder:false, hush:false,
  acting:false, result:false, sting:null
}
let tracks: {beat:GainNode,tune:GainNode}|undefined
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
  loading = true
  const [beat,tune] = await Promise.all([load(audio,'bgm-beat'),load(audio,'bgm-tune')])
  const time = audio.currentTime + .02
  const loop = (buffer:AudioBuffer)=>{
    const {source,gain} = channel(audio,buffer)
    source.loop = true
    source.loopStart = .2
    source.loopEnd = .2+160*60/104
    source.start(time,.3)
    return gain
  }
  tracks = {beat:loop(beat),tune:loop(tune)}
  fadeIn = true
  mix()
}

function mix() {
  const audio = context
  if (!audio) return
  const next = levels(state)
  const duration = !state.enabled || state.hush || state.acting || state.sting ? .03 :
    wasHushed ? .3 : fadeIn ? 1.5 : state.speaking && !wasSpeaking ? .15 :
    wasSpeaking && !state.speaking ? .8 : .6
  for (const key of ['beat','tune'] as const) {
    const gain = tracks?.[key].gain
    if (gain && (fadeIn || last[key]!==next[key])) {
      gain.cancelScheduledValues(audio.currentTime)
      gain.setTargetAtTime(next[key],audio.currentTime,duration/6)
    }
  }
  last = next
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
  Object.assign(state,now,{enabled:soundOn()})
  if (state.enabled && state.started && context && !loading) void start(context).catch(()=>{})
  if ((!state.result || !state.enabled) && state.sting) {
    ticket++
    if (accent && accentGain && context) {
      accentGain.gain.setTargetAtTime(levels(state).sting,context.currentTime,.004)
      accent.stop(context.currentTime+.03)
    }
    accent = accentGain = undefined
    state.sting = null
  }
  if (ending && state.enabled && context) {
    state.sting = ending
    void playSting(context,ending,++ticket)
  }
  mix()
}

export function music() {
  const {beat,tune} = levels({...state,paused:!tracks || context?.state!=='running'})
  return {playing:!!(beat || tune),beat,tune,sting:state.sting}
}
