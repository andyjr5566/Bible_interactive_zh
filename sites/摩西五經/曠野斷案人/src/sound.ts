import type { Crowd } from './scene/contract'
export let context:AudioContext | undefined
let gain:GainNode
let enabled = true
const key = 'wilderness-judge:sound'
try { enabled = localStorage.getItem(key) !== 'off' } catch {}
export function soundOn(){ return enabled }
export function startSound(){
  if (!enabled || !window.AudioContext) return
  if (!context) {
    context = new window.AudioContext()
    gain = context.createGain()
    gain.connect(context.destination)
    for (const name of ['whisper']) {
      fetch(import.meta.env.BASE_URL+'audio/'+name+'.mp3')
        .then(response=>response.arrayBuffer())
        .then(bytes=>context!.decodeAudioData(bytes))
        .then(buffer=>clips.set(name,buffer))
        .catch(()=>{})
    }
  }
  gain.gain.setTargetAtTime(.085,context.currentTime,.005)
  if (!document.hidden && context.state!=='running') void context.resume()
}
if (typeof document!=='undefined') document.addEventListener('visibilitychange',()=>{
  if (!context) return
  if (document.hidden) void context.suspend()
  else if (enabled) void context.resume()
})
export function toggleSound(started:boolean,testing=false){
  enabled = !enabled
  if (gain) gain.gain.setTargetAtTime(enabled ? .085 : 0,context!.currentTime,.005)
  if (started) startSound()
  if (!testing) try { localStorage.setItem(key,enabled?'on':'off') } catch {}
}
export function murmur(index:number,text:string,moo:boolean){
  if (!context || !enabled) return
  const audio = context
  function note(time:number,length:number,pitch:number,end:number,volume:number){
    const voice = audio.createOscillator()
    const envelope = audio.createGain()
    voice.type = 'triangle'
    voice.frequency.setValueAtTime(pitch,time)
    voice.frequency.exponentialRampToValueAtTime(end,time+length)
    envelope.gain.setValueAtTime(0,time)
    envelope.gain.linearRampToValueAtTime(volume,time+length*.22)
    envelope.gain.linearRampToValueAtTime(0,time+length)
    voice.connect(envelope).connect(gain)
    voice.start(time)
    voice.stop(time+length)
  }
  const now = audio.currentTime
  if (moo && text.startsWith('唔')) {
    note(now,.57,104,75,.6)
    note(now+.65,.52,97,63,.45)
    return
  }
  if (moo) {
    note(now,1.26,155,69,1)
    note(now,1.26,162,73,.7)
    return
  }
  const count = text.replace(/[\s，。！？、；：…「」『』]/g,'').length
  let offset = 0
  for (let i=0;i<count && offset<=1.72;i++) {
    const length = Math.min(1.8-offset,.07+Math.random()*.06)
    const pitch = (104+index*23)*(.91+Math.random()*.18)
    const rising = /？[」』]?$/.test(text) && (i===count-1 || offset+length>1.72)
    note(now+offset,length,pitch,pitch*(rising?1.38:.94),1)
    offset += length
  }
}

export function rumble(){
  if (!context || !enabled) return
  const voice=context.createOscillator()
  const pulse=context.createOscillator()
  const depth=context.createGain()
  const envelope=context.createGain()
  const now=context.currentTime
  voice.type='triangle'
  voice.frequency.setValueAtTime(88,now)
  voice.frequency.exponentialRampToValueAtTime(49,now+1.15)
  pulse.frequency.setValueAtTime(13,now)
  pulse.frequency.linearRampToValueAtTime(6,now+1.15)
  depth.gain.value=17
  pulse.connect(depth).connect(voice.frequency)
  envelope.gain.setValueAtTime(0,now)
  envelope.gain.linearRampToValueAtTime(1.25,now+.2)
  envelope.gain.exponentialRampToValueAtTime(.001,now+1.25)
  voice.connect(envelope).connect(gain)
  for(const oscillator of [voice,pulse]){
    oscillator.start(now)
    oscillator.stop(now+1.25)
  }
}

export function effect(kind:'click'|'stamp'|'scroll'){
  if (!context || !enabled) return
  const audio = context
  const time = audio.currentTime
  const length = {click:.045,stamp:.16,scroll:.35}[kind]
  const envelope = audio.createGain()
  envelope.gain.setValueAtTime(0,time)
  envelope.gain.linearRampToValueAtTime(kind==='scroll'?.18:.42,time+(kind==='scroll'?.09:.003))
  envelope.gain.exponentialRampToValueAtTime(.001,time+length)
  envelope.connect(gain)
  if (kind==='scroll') {
    const noise = audio.createBufferSource()
    noise.buffer = audio.createBuffer(1,Math.ceil(audio.sampleRate*length),audio.sampleRate)
    const samples = noise.buffer.getChannelData(0)
    for (let i=0;i<samples.length;i++) samples[i] = Math.random()*2-1
    const filter = audio.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1500
    noise.connect(filter).connect(envelope)
    noise.start()
    return
  }
  const hit = audio.createOscillator()
  hit.type = 'triangle'
  hit.frequency.setValueAtTime(kind==='click'?1450:175,time)
  hit.frequency.exponentialRampToValueAtTime(kind==='click'?520:52,time+length)
  hit.connect(envelope)
  hit.start()
  hit.stop(time+length)
}

const clips = new Map<string,AudioBuffer>()
let crowdBus:GainNode|undefined

export function crowdSound(kind:Crowd) {
  if (!context || !enabled) return
  const audio = context
  const now = audio.currentTime
  if (crowdBus) crowdBus.gain.setTargetAtTime(0,now,.008)
  const bus = audio.createGain()
  crowdBus = bus
  bus.connect(gain)
  const clip = clips.get(kind)
  if (clip) {
    const source = audio.createBufferSource()
    source.buffer = clip
    bus.gain.value = .32
    source.connect(bus)
    source.start()
    return
  }
  if (kind==='whisper') return

  function pulse(offset:number,length:number,volume:number,frequency:number,voice=0,rise=false) {
    const start = now+offset
    const envelope = audio.createGain()
    envelope.gain.setValueAtTime(0,start)
    envelope.gain.linearRampToValueAtTime(volume,start+length*(kind==='hush' ? .78 : .18))
    envelope.gain.exponentialRampToValueAtTime(.001,start+length)
    envelope.connect(bus)
    const filter = audio.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    filter.Q.value = .8
    filter.connect(envelope)
    if (voice) {
      const vowel = audio.createOscillator()
      vowel.type = 'sawtooth'
      vowel.frequency.setValueAtTime(voice,start)
      vowel.frequency.exponentialRampToValueAtTime(voice*(rise?1.28:.79),start+length)
      vowel.connect(filter)
      vowel.start(start)
      vowel.stop(start+length)
    }
    const noise = audio.createBufferSource()
    noise.buffer = audio.createBuffer(1,Math.ceil(audio.sampleRate*length),audio.sampleRate)
    const samples = noise.buffer.getChannelData(0)
    for (let i=0;i<samples.length;i++) samples[i] = Math.random()*2-1
    const air = audio.createGain()
    air.gain.value = voice ? .18 : 1
    noise.connect(air).connect(filter)
    noise.start(start)
  }
  if (kind==='cheer') {
    for (let person=0;person<15;person++) {
      const start=Math.random()*.62
      const length=.62+Math.random()*.23
      const pitch=190+Math.random()*95+person*3
      pulse(start,length,.13,1250,pitch,true)
    }
    for (let clap=0;clap<8;clap++) {
      const start=.18+Math.random()*1.02
      const length=.045+Math.random()*.035
      const envelope=audio.createGain()
      envelope.gain.setValueAtTime(.16,start)
      envelope.gain.exponentialRampToValueAtTime(.001,start+length)
      const filter=audio.createBiquadFilter()
      filter.type='bandpass'
      filter.frequency.value=1100+Math.random()*1000
      filter.Q.value=.7
      const noise=audio.createBufferSource()
      noise.buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*length),audio.sampleRate)
      const samples=noise.buffer.getChannelData(0)
      for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1
      noise.connect(filter).connect(envelope).connect(bus)
      noise.start(now+start)
      noise.stop(now+start+length)
    }
  } else if (kind==='laugh') {
    for (let person=0;person<9;person++) {
      const pitch = 125+Math.random()*170
      const start = Math.random()*.45
      const pace = .15+Math.random()*.08
      for (let ha=0;ha<4;ha++) pulse(start+ha*pace,.16,.13,820,pitch*(1-ha*.06))
    }
  } else if (kind==='hush') {
    pulse(0,.68,.65,1250)
  } else if (kind==='stepBack') {
    for (const offset of [0,.25,.53]) pulse(offset,.18,.85,130)
  } else {
    for (let i=0;i<7;i++) pulse(i*.19,.21,.4,i%2?280:550)
  }
}

export function clang(){
  if(!enabled||!context)return
  const now=context.currentTime
  for(const [pitch,volume] of [[835,.18],[1410,.09],[2260,.055],[3440,.023]]){
    const tone=context.createOscillator()
    const level=context.createGain()
    tone.frequency.value=pitch
    level.gain.setValueAtTime(0,now)
    level.gain.linearRampToValueAtTime(volume,now+.004)
    level.gain.exponentialRampToValueAtTime(.0001,now+.68)
    tone.connect(level).connect(gain)
    tone.start(now)
    tone.stop(now+.72)
  }
}
export function snore(){
  if(!enabled||!context)return
  const audio=context
  const voice=audio.createOscillator()
  const envelope=audio.createGain()
  const now=audio.currentTime
  voice.type='sawtooth'
  voice.frequency.setValueAtTime(76,now)
  voice.frequency.exponentialRampToValueAtTime(143,now+.39)
  voice.frequency.exponentialRampToValueAtTime(58,now+.97)
  envelope.gain.setValueAtTime(0,now)
  envelope.gain.linearRampToValueAtTime(.55,now+.26)
  envelope.gain.linearRampToValueAtTime(0,now+1)
  voice.connect(envelope).connect(gain)
  voice.start(now)
  voice.stop(now+1)
}
