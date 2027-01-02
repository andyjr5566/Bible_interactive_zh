import { python } from './python.mjs'
import { existsSync, readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs'
import { parse } from 'yaml'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { strict as assert } from 'node:assert'

const vault = '../../../../tools/vault.mjs'
const { IN_VAULT, VAULT_ROOT, SITES_ROOT } = await import(
  existsSync(new URL(vault, import.meta.url)) ? vault : '../../../../../../../tools/vault.mjs'
)

const check = process.argv.includes('--check')
const read = path => readFileSync(path, 'utf8').replace(/^\uFEFF/, '')
const jokeCommon = parse(read('common.yaml')).common
const laws = JSON.parse(read(join(SITES_ROOT, '摩西五經/律法地圖/src/data/explorer.json'))).laws
const files = readdirSync('cases').filter(file => file.endsWith('.yaml')).sort()
const ids = new Set()
// Keep the approved dialogue independent of the generated data.
const dialogue = {
  'ox-gores-ox':'be36f3acfc4d4d7d32e5f43c220542643b091a5e4482e6c2c41eb46b37ee1be2',
  'borrowed-donkey':'0dd1ec990f6eb7067c4588ee1915fccfd06de847991ee67c9b4c3b0b52558101'
}
const lookFields = {
  person: 'kind body pose robe sash skin hair hairColor beard brows extras cloak2 group',
  animal: 'kind model coat dead hornCloth patch wornNeck tethered fakeEars sandals muzzle watch',
  thing: 'kind model knots legs cover bread from to heldBy under strap purse color left right tilt size level donkey impactTruth'
}
const models = {
  animal: 'ox donkey',
  thing: 'rope cloth shoe sacks well table groove bell purse tornRope stake pillow shovel pot ears mat folded prints sackHoles husks date scale weightStone grainBag tugCoat peg yarn mound brokenPot cookingPot tornTent brassHandle wheatSacks chaff tornShoe wolfCloth wolfPad'
}
const extras = 'patches grass board staff bareFoot knot stones cup cloak pen mud bucket handWraps secondCloak waistBag spoon waterJars clayMark ribbon'.split(' ')

function validateLook({id,look},file){
  if(id==='judge'&&look===undefined) return
  const where=file+' '+id+' look.'
  const kind=look?.kind
  assert(Object.hasOwn(lookFields,kind),where+'kind '+kind)
  const keys=lookFields[kind].split(' ')
  for(const key of Object.keys(look)) assert(keys.includes(key),where+key)
  if(kind==='person'){
    if('cloak2' in look) assert(typeof look.cloak2==='string',where+'cloak2')
    assert(look.pose===undefined||['sit','huddle','lie','lean'].includes(look.pose),where+'pose')
    assert(look.extras===undefined||Array.isArray(look.extras),where+'extras')
    for(const item of look.extras??[]) assert(extras.includes(item),where+'extras '+item)
    return
  }
  assert(models[kind].split(' ').includes(look.model),where+'model '+look.model)
  if('level' in look) assert(look.model==='tugCoat'&&Number.isInteger(look.level)&&look.level>=0&&look.level<=4,where+'level')
  if('donkey' in look) assert(['tugCoat','mound'].includes(look.model)&&typeof look.donkey==='string',where+'donkey')
  if('size' in look) assert(look.model==='weightStone'&&['small','large'].includes(look.size),where+'size')
  if('tilt' in look) assert(look.model==='scale'&&['left','right','level'].includes(look.tilt),where+'tilt')
  for(const side of ['left','right']){
    if(side in look) assert(['scale','tugCoat','mound','tornShoe'].includes(look.model)&&typeof look[side]==='string'&&look[side],where+side)
  }
  if('purse' in look) assert(look.model==='pillow'&&typeof look.purse==='boolean',where+'purse')
  if('color' in look) assert(['folded','tugCoat','yarn'].includes(look.model)&&typeof look.color==='string',where+'color')
  for(const key of ['wornNeck','tethered','fakeEars','sandals']){
    if(key in look) assert(look.model==='ox'&&typeof look[key]==='boolean',where+key)
  }
}

function validateEndings(data,file){
  const required = {
    untieRibbon:['who'],tieShoes:['who'],farewell:['who'],newLaces:['who'],ribbonLine:['who'],carryChild:['who'],weddingPair:['who'],betrothed:['who'],
    untieOx:['who'],eatWheat:['who'],thresh:['who'],satisfied:['who'],oxLine:['who'],oxCoins:['who'],leadOx:['who'],passCamp:['who'],restOx:['who'],napOx:['who'],
    passBasins:['who'],carryTent:['who'],patchTent:['who'],moreHoles:['who'],borrowedGoods:['who'],catchThief:['who'],payDonkey:['who'],
    passCoat:['from','to'],offerBread:['from','to'],pickPen:['from','to'],
    carryPot:['who','what'],serveSoup:['who','what'],waitSoup:['who','what'],inspectBreak:['who','what'],
    cloudClaims:['who'],rehearse:['who'],checkMarks:['who'],
    liftTogether:['who'],wipeFaces:['who'],detour:['who'],doorPile:['who'],handReins:['who'],relay:['who'],liftAlone:['who'],
    release:['what'],chase:['what'],trail:['what','who'],halfCoat:['who'],laundry:['who'],
    pour:['who','cups'],give:['from','to','what'],offer:['from','to','what'],take:['who','what'],
    feed:['who','what'],split:['who','what'],pair:['who'],weighBeans:['who','what'],sit:['who'],roll:['who','what','to'],solo:['who'],walk:['who'],wide:[],night:[],wolfLead:[],wolfSew:[],wolfWake:[],wolfEnd:[],wolfRags:[],wolfSleep:[],wolfProof:[]
  }
  const cast=new Map(data.cast.map(m=>[m.id,m]))
  const paths=[
    ...Object.values(data.success.variants).map(v=>[...v,...data.success.scenes]),
    ...Object.values(data.next).flat().map(e=>e.scenes),
    ...data.swaps.filter(s=>s.ending).map(s=>s.ending.scenes)
  ]
  for(const [path,scenes] of paths.entries()){
    const label=file+' 結局 '+(path+1)
    const count=scenes.length
    assert(count>=2&&count<=4 || count===5&&(scenes[0].steps?.[0]?.do==='offer'||scenes[2].steps?.[0]?.do==='night'),label+' 幕數')
    for(const [i,scene] of scenes.entries()){
      const where=label+' 第 '+(i+1)+' 幕'
      assert(scene.steps?.length===1&&!scene.light,where+' 每幕只填一個套式')
      const shot=scene.steps[0]
      const kind=shot.do
      assert(Object.hasOwn(required,kind),where+' 不認得的套式 '+kind)
      for(const key of required[kind]) assert(shot[key],where+' '+kind+' 缺少 '+key)
      const allowed=['do','turns','moods',...required[kind],...(kind==='walk'?['carry']:[]),...(['wolfRags','wolfSleep'].includes(kind)?['who']:[]),...(kind==='wide'?['who','leave','show','stones','bread']:[]),...(kind==='pour'?['pauseAfter','pauseSeconds','watch','fabric']:[])]
      for(const key of Object.keys(shot)) assert(allowed.includes(key),where+' 多餘欄位 '+key)
      const people=shot.who??[shot.from,shot.to].filter(Boolean)
      const group=['tieShoes','farewell','newLaces','ribbonLine','carryChild','weddingPair','betrothed','oxLine','oxCoins','passCamp','napOx','passBasins','borrowedGoods','payDonkey','carryPot','serveSoup','waitSoup','inspectBreak','liftTogether','wipeFaces','detour','doorPile','handReins','relay','halfCoat','laundry','pair','weighBeans','sit','split','walk'].includes(kind)||kind==='wide'&&!!shot.who
      assert(Array.isArray(people)=== (group||!shot.who),where+' who 格式')
      const roles=[people].flat()
      if(['release','chase','trail'].includes(kind)){
        const coat=cast.get(shot.what)?.look
        assert(coat?.model==='tugCoat'&&(kind==='release'||coat.donkey),where+' 外衣與驢')
        if(kind==='trail') assert(shot.who===coat.left||shot.who===coat.right,where+' 穿衣人')
        else roles.push(coat.left,coat.right)
      }
      if(kind==='pour'){
        assert(Number.isInteger(shot.cups)&&shot.cups>0,where+' cups')
        if('pauseAfter' in shot) assert(Number.isInteger(shot.pauseAfter)&&shot.pauseAfter>0&&shot.pauseAfter<shot.cups,where+' pauseAfter')
        if('pauseSeconds' in shot) assert(shot.pauseAfter&&Number.isFinite(shot.pauseSeconds)&&shot.pauseSeconds>0,where+' pauseSeconds')
        assert(shot.cups*1.16+(shot.pauseAfter?shot.pauseSeconds??1.4:0)+1<=16,where+' 倒麥子太久')
        if('watch' in shot){
          assert(Array.isArray(shot.watch),where+' watch')
          roles.push(...shot.watch)
        }
      }
      const potRoles={carryPot:5,serveSoup:1,waitSoup:3,inspectBreak:4}
      if(kind in potRoles){
        assert((roles.length===potRoles[kind]||kind==='inspectBreak'&&roles.length===1)&&cast.get(shot.what)?.look.model===(kind==='inspectBreak'?'brokenPot':'cookingPot'),where+' 陶鍋')
      }
      if(kind==='weighBeans') assert(cast.get(shot.what)?.look.model==='scale',where+' 秤')
      if(shot.bread) assert(shot.stones&&shot.who.includes(shot.bread),where+' 乾餅')
      if('stones' in shot) assert(typeof shot.stones==='boolean'&&(!shot.stones||!shot.leave&&!shot.show),where+' stones')
      assert(new Set(roles).size===roles.length&&roles.every(id=>cast.get(id)?.look.kind==='person'),where+' 人物')
      if(['untieOx','eatWheat','thresh','satisfied','oxLine','oxCoins','leadOx','passCamp','restOx','napOx'].includes(kind)){
        assert(data.cast.some(m=>m.look?.muzzle && cast.get(m.look.watch)?.look.kind==='person'),where+' 牛與主人')
        assert(roles.length===({oxLine:2,passCamp:2,napOx:2}[kind]??1),where+' 人數')
      }else if(['liftTogether','wipeFaces','detour','doorPile','handReins','relay','liftAlone'].includes(kind)){
        assert(data.cast.some(m=>m.look?.model==='mound'),where+' mound')
        assert(roles.length===(kind==='liftAlone'?1:kind==='relay'?3:2),where+' mound')
        if(kind==='liftTogether') roles.push('donkey')
      }else if(['passBasins','borrowedGoods','payDonkey','carryTent','patchTent','moreHoles','catchThief'].includes(kind)){
        assert(cast.get('tent')?.look.model==='tornTent',where+' 破帳棚布')
        assert(roles.length===(kind==='passBasins'&&roles[0]==='thief'||kind==='borrowedGoods'||kind==='payDonkey'?3:kind==='passBasins'?2:1),where+' 人數')
      }else if(['tieShoes','farewell','newLaces','ribbonLine','carryChild','weddingPair','betrothed'].includes(kind)){
        assert(roles.length===3 || roles.length===2 && ['tieShoes','newLaces','weddingPair','betrothed'].includes(kind),where+' 人數')
        assert(roles.every(id=>cast.get(id)?.look.kind==='person'),where+' 人物')
      }else if(group&&!(kind in potRoles)) assert(['halfCoat','laundry','walk','wide'].includes(kind)?roles.length>0:roles.length===2,where+' 人數')
      const item=cast.get(shot.what)?.look
      if(kind==='roll'){
        assert(item?.model==='table'&&cast.get(shot.to)?.look.model==='well',where+' 圓桌和井')
      }else if(shot.what&&!(kind in potRoles)&&!['weighBeans','release','trail','chase'].includes(kind)){
        assert(item?.kind==='animal'||kind==='give'&&['purse','weightStone'].includes(item?.model),where+' 交付物 '+shot.what)
      }
      if(shot.show) assert(Array.isArray(shot.show)&&shot.show.every(id=>cast.get(id)?.look.kind==='thing'||cast.get(id)?.look.pose==='lie'),where+' show 只能放東西或躺著的人')
      if(shot.leave) assert(cast.get(shot.leave)?.look.kind==='person',where+' 離場人物')
      if(shot.carry) assert(cast.get(shot.carry)?.look.model==='sacks',where+' 糧袋')
      for(const faces of [shot.moods,shot.turns]){
        for(const [id,mood] of Object.entries(faces??{})){
          assert(cast.get(id)?.look.kind==='person'&&['calm','smug','guilty','angry','cry','shock','tired'].includes(mood),where+' 表情 '+id)
        }
      }
      // 人是套式自己擺的，照實列出來，說話的人不在就擋下。
      roles.push(...({wolfLead:['owner','keeper'],wolfSew:['keeper'],wolfWake:['keeper'],wolfEnd:['keeper','aaron'],wolfProof:['keeper','owner','aaron'],
        wolfRags:shot.who?[]:['owner'],wolfSleep:shot.who?[]:['boy']}[kind]??[]))
      if(kind==='night') assert(!scene.lines?.length,where+' 夜幕不可說話')
      for(const [name,text,cue] of scene.lines??[]){
        assert(typeof name==='string'&&typeof text==='string'&&text.trim(),where+' 台詞')
        if(name&&name!==data.crowdName&&!cue?.offstage){
          const ids=data.cast.filter(m=>m.name===name).map(m=>m.id) // 同一個人可以有兩個樣子（躺著、拄杖）
          assert(ids.length&&(kind==='wide'||ids.some(id=>roles.includes(id)||kind==='split'&&id==='aaron')),where+' 說話的人不在場 '+name)
        }
        if(cue?.late!==undefined) assert(typeof cue.late==='boolean',where+' late')
      }
    }
  }
  const lines=paths.map(s=>s.flatMap(x=>x.lines??[]).map(l=>l.slice(0,2)))
  const hash=createHash('sha256').update(JSON.stringify(lines)).digest('hex')
  if(dialogue[data.id]) assert.equal(hash,dialogue[data.id],file+' 結局台詞與定稿不同')
}
const cases = files.map(file => {
  const data = parse(read(join('cases', file)))
  data.size ??= 'normal'
  const solemn=data.tone==='莊重'
  if(solemn){
    data.next??={}
    data.swaps??=[]
    data.titles??=[]
    data.best??=[]
    data.counts??=[]
    data.counter??=''
    assert(data.calm===undefined||typeof data.calm==='string'&&data.calm.trim(),file+' calm')
  }
  assert(['ready','draft'].includes(data.status) && ['normal','short'].includes(data.size) &&
    [1,2].includes(data.level) && /^[a-z0-9-]+$/.test(data.id), file+' status / size / level / id')
  const weights=new Set()
  for (const member of data.cast) {
    validateLook(member,file)
    const look=member.look
    if(look?.muzzle || look?.watch) assert(look.model==='ox' && !look.dead && look.muzzle===true &&
      data.cast.some(m=>m.id===look.watch && m.look?.kind==='person'),file+' '+member.id+' muzzle')
    if(look?.group) assert(data.cast.some(m=>m.id===look.group&&m.look?.group===look.group),file+' '+member.id+' group')
    if(look?.impactTruth) assert(['brokenPot','tornShoe'].includes(look.model)&&[look.impactTruth].flat().every(truth=>data.truths.includes(truth)),file+' '+member.id+' impactTruth')
    if(look?.model==='scale'){
      for(const id of [look.left,look.right]){
        if(!id) continue
        assert(!weights.has(id)&&data.cast.some(m=>m.id===id&&m.look?.model==='weightStone'),file+' '+member.id+' 秤盤 '+id)
        weights.add(id)
      }
    }
    if(look?.model==='weightStone'&&'heldBy' in look){
      assert(data.cast.some(m=>m.id===look.heldBy&&m.look?.kind==='person'),file+' '+member.id+' heldBy')
    }
    if(['groove','prints'].includes(look?.model)&&(look.from||look.to)){
      assert(look.from!==look.to&&[look.from,look.to].every(id=>data.cast.some(m=>m.id===id&&m!==member)),file+' '+member.id+' from / to')
    }
    if (!member.place) continue
    for (const [key, position] of Object.entries(member.place)) {
      assert(['wide','tall'].includes(key) && Array.isArray(position) &&
        [3,4].includes(position.length) && position.every(Number.isFinite), file+' '+member.id+' place')
    }
    if (member.id === 'judge') {
      // The canvas fallback also needs the default appearance and spot.
      Object.assign(member, JSON.parse(read('src/scene/judge.json')))
    }
  }
  // Save validation requires each target in the cast. The scene renders this
  // entry on the wearer, so it never needs an independent position.
  for(const id of Object.keys(data.targets)){
    const extra=['secondCloak','waistBag'].find(name=>id.endsWith('.'+name))
    if(!extra) continue
    const wearer=data.cast.find(member=>member.id===id.slice(0,-extra.length-1))
    assert(wearer?.look?.extras?.includes(extra)&&!data.cast.some(member=>member.id===id),file+' '+id)
    data.cast.push({id,name:data.targets[id],spot:'offstage',look:{kind:'thing',model:extra}})
  }
  assert(Array.isArray(data.story) && data.story.length>=2 && data.story.length<=4 &&
    data.story.every(line=>typeof line==='string' && line.trim() && [...line].length<=24),file+' story')
  if(!solemn) data.jokeCommon = jokeCommon
  assert(!ids.has(data.id) && laws.some(law => law.id === data.law), file)
  function validateCueFields(value) {
    if (Array.isArray(value)) return value.forEach(validateCueFields)
    if (!value || typeof value !== 'object') return
    for(const key of [value.hide].flat()){
      if(typeof key!=='string'||!/^.+\.(pull|clip)/.test(key)) continue
      const [id,part]=key.split('.')
      if(data.cast.some(m=>m.id===id&&m.look?.model==='tugCoat')){
        assert(key===id+'.'+part&&/^(pull[0-4]|clip[12])$/.test(part),file+' '+key)
      }
    }
    if([value.act].flat().includes('chase')) assert(data.cast.some(m=>m.look?.model==='tugCoat'&&m.look.donkey===value.on),file+' chase')
    if (Object.hasOwn(value, 'frame')) assert(['feet','waist','whole','cuff','bread'].includes(value.frame), file+' frame')
    if (Object.hasOwn(value, 'wet')) assert(typeof value.wet === 'boolean' && Object.hasOwn(value, 'judge'), file+' wet')
    Object.values(value).forEach(validateCueFields)
  }
  const members=new Map(data.cast.map(m=>[m.id,m]))
  const coats=data.cast.filter(m=>m.look?.model==='tugCoat')
  assert(coats.length<=1,file+' 同時只能拉一件外衣')
  for(const {id,look} of coats){
    for(const side of ['left','right']){
      const person=members.get(look[side])
      assert(person?.spot===side&&person.look?.kind==='person'&&person.look.body!=='child'&&!person.look.pose,file+' '+id+' '+side)
    }
    const donkey=members.get(look.donkey)
    if(look.donkey!==undefined) assert(donkey?.look.model==='donkey'&&!donkey.look.dead&&donkey.spot==='leftBack',file+' '+id+' donkey')
  }
  for(const {id,look} of data.cast){
    if(look?.model==='yarn'&&look.under) assert(coats[0]?.look.donkey===look.under,file+' '+id+' under')
    if(look?.model==='tornShoe'){
      for(const person of [look.left,look.right,look.heldBy]) assert(members.get(person)?.look.kind==='person',file+' '+id+' '+person)
    }
    if(look?.model==='peg'&&look.heldBy) assert(members.get(look.heldBy)?.look.kind==='person',file+' '+id+' heldBy')
  }
  validateCueFields(data)
  validateEndings(data,file)
  assert(data.final===undefined || typeof data.final==='boolean',file+' final')
  if (data.status==='ready' && !data.final) assert(data.leader?.length,file+' 缺少 leader')
  const seen=new Set()
  function spoken(value,member,quote) {
    if (!value || typeof value!=='object') return false
    if (Array.isArray(value) && typeof value[0]==='string' && typeof value[1]==='string' &&
        (value[0]===member.name || value[0]===member.name.split('裡的').at(-1))) {
      return value[1].replace(/{([^|]+)\|[^}]+}/g,'$1').includes(quote)
    }
    return Object.values(value).some(child=>spoken(child,member,quote))
  }
  for (const {id,ok,quote,reply} of data.leader??[]) {
    const member=data.cast.find(m=>m.id===id)
    assert(member?.look.kind==='person' && !['judge','aaron'].includes(id) && !seen.has(id),file+' leader '+id)
    seen.add(id)
    assert(typeof ok==='boolean' && quote?.trim() && reply?.trim(),file+' leader '+id)
    assert(spoken(data,member,quote),file+' 找不到 '+member.name+' 的台詞 '+quote)
  }
  if (data.jokes) {
    const actors = new Set(data.cast.map(member=>member.name).concat(Object.values(data.targets).map(name=>name.split('裡的').at(-1)),[data.crowdName,'']))
    const on = new Set(data.cast.map(member=>member.id).concat(['all']))
    const acts = new Set(['sneeze','pinEars','talk','point','nod','shake','shrug','flinch','wobble','stepBack','lookAway','stare','moo','cough','turnBack','bite','sweat','sitUp','yawn','doze'])
    const moods = new Set(['calm','shock','angry','smug','cry','guilty','tired'])
    const crowds = new Set(['laugh','hush','stepBack','cheer','whisper','leave'])
    const combinations = data.slots.slice(1).reduce((n,[,options])=>n*Object.keys(options).length,1)
    const endings = data.rules.filter(rule=>rule.match?.law===data.solutions[0][0] &&
      (!rule.when||rule.when===data.truths[0]) && (rule.win||rule.next))
    const minimum = Math.min(20,combinations-endings.length)
    assert(solemn||data.jokes.length>=minimum, file+' 笑話少於 '+minimum+' 種')
    for (const [index,joke] of data.jokes.entries()) {
      assert(Object.keys(joke.match).length && Object.entries(joke.match).every(([key,value])=>data.slots.some(([slot])=>slot===key)&&[value].flat().every(id=>Object.hasOwn(data.slots.find(([slot])=>slot===key)[1],id))), file+' 笑話 match '+index)
      if(joke.seat) assert(joke.match.stone==='self'&&data.cast.some(m=>m.id===joke.seat&&m.look.kind==='person'),file+' 坐秤')
      assert(joke.show.length>=2 && joke.show.length<=3, file+' 笑話句數 '+index)
      for (const [speaker,line,cue={}] of joke.show) {
        assert(actors.has(speaker) && [...line].length<=22, file+' 笑話台詞 '+index)
        if (cue.on) assert([cue.on].flat().every(id=>on.has(id)), file+' 笑話 on '+index)
        if (cue.act) assert([cue.act].flat().every(id=>acts.has(id)), file+' 笑話 act '+index)
        if (cue.mood) assert([cue.mood].flat().every(id=>moods.has(id)), file+' 笑話 mood '+index)
        if (cue.crowd) assert(crowds.has(cue.crowd), file+' 笑話 crowd '+index)
      }
    }
  }
  ids.add(data.id)
  for (const swap of data.swaps) {
    if (swap.link) assert(laws.some(law=>law.id===swap.link), file+' '+swap.link)
  }
  for (const key of ['happened','lawAsk']) {
    assert(typeof data[key] === 'string' && data[key].trim(), file+' 缺少 '+key)
  }
  const {events,point} = data.account ?? {}
  assert(events?.length>=3 && events.length<=5 && events.every(([when,what])=>[...when].length<=5 && [...what].length<=40) &&
    point && [...point].length<=25, file+' 案件始末 account：三到五件事，時間五個字內、每件四十字內，重點二十五字內')
  const saved = IN_VAULT ? null : JSON.parse(read('src/data/cases.json')).find(c => c.id === data.id || (!c.law && c.id === data.law))
  function extract(verse, previous) {
    if (IN_VAULT) {
      const lines = read(join(VAULT_ROOT, 'raw_scripture', verse.book ?? data.book, '第'+verse.chapter+'章.txt')).split(/\r?\n/)
      verse.text = verse.verses.map(n => {
        assert(lines[n-1], verse.ref)
        return lines[n-1]
      }).join('')
    } else {
      verse.text = previous?.text
      assert(verse.text, file+' '+verse.ref+'：沒有知識庫，抽不到新的經文。先跑 bash scripts/setup.sh')
    }
    assert(verse.text && (verse.marks ?? []).every(word => verse.text.includes(word)), verse.ref)
  }
  extract(data.openingVerse, saved?.openingVerse)
  for (const [index, rule] of data.rules.entries()) {
    const verse = rule.verse
    if (!verse) continue
    extract(verse, saved?.rules[index]?.verse)
    const start = verse.text.indexOf(verse.marks[0])
    const end = verse.text.indexOf(verse.marks.at(-1),start)
    assert(start>=0 && end>=start && rule.again[verse.insert],verse.ref)
    const quote = verse.text.slice(start,end+verse.marks.at(-1).length)
    rule.again.splice(verse.insert,0,['亞倫',quote+'（'+verse.ref+'）'])
  }
  const uses = Object.values(data.laws).map(law => law.use)
  assert(new Set(uses).size === uses.length, file+' 律法用途重複')
  const solutions = [...data.solutions, ...data.swaps.flatMap(swap => swap.solution ? [swap.solution] : [])]
  for (const [id] of solutions) {
    const use = data.laws[id].use
    assert(!uses.some(other => other !== use && other.startsWith(use)), file+' 律法用途是另一條的開頭 '+id)
  }
  for (const [id, verse] of Object.entries(data.laws)) extract(verse, saved?.laws[id])
  function validateAfter(entry) {
    if ('once' in entry) assert(entry.once===true && entry.after && !entry.cards && !entry.item && !entry.confess,file+' once')
    if (!Object.hasOwn(entry,'after')) return
    const conditions = [entry.after].flat()
    assert(conditions.length, file+' after')
    for (const condition of conditions) {
      const [kind,id,extra] = String(condition).split('/')
      const valid = kind==='card' ? Object.hasOwn(data.cards,id) :
        kind==='follow' ? Object.hasOwn(data.follow,id) :
        kind==='item' ? Object.hasOwn(data.items,id) :
        ['ask','confess'].includes(kind) && data.cast.some(member=>member.id===id && member.look.kind==='person')
      assert(valid && extra===undefined, file+' after '+condition)
    }
  }
  const reactions = [...Object.values(data.scene).flatMap(group=>Object.values(group)), ...Object.values(data.follow)]
  for (const entry of [...reactions,...Object.values(data.next),...data.replies??[]].flat(2)) validateAfter(entry)
  for (const item of Object.values(data.items)) if (item.show) validateAfter(item.show)
  if (data.readings) {
    const readingIds = Object.keys(data.readings)
    const cardIds = Object.keys(data.cards ?? {})
    assert.equal(new Set([...readingIds, ...cardIds]).size, readingIds.length + cardIds.length, file+' 字卡與讀法識別碼重複')
    for (const [id, card] of Object.entries(data.cards)) {
      assert(card.from && card.text && Object.keys(card.reads).every(slot => data.readings[card.reads[slot]]?.slot === Number(slot)), file+' '+id)
    }
    for (const beat of reactions.flat(2)) {
      if (beat && typeof beat === 'object' && beat.cards) for (const id of beat.cards) assert(data.cards[id], file+' '+id)
    }
  }
  return data
})
assert(cases.length)
const journey = parse(read('journey.yaml'))
for(const member of journey.home) validateLook(member,'journey.yaml')
const first = cases.find(c=>c.id===journey.first && c.status==='ready')
assert(first && journey.days.length===3)
for (const id of journey.cases) assert(cases.some(c=>c.id===id && c.status==='ready' && !c.final),'journey.yaml cases 找不到 '+id)
assert(journey.cases.length>=journey.days.reduce((n,d)=>n+d.waiting.length-1,0),'三天的案子不夠')
for (const day of journey.days) assert(day.waiting.length===day.lights.length && day.waiting.length>1)
Object.assign(journey.home.find(m=>m.id==='judge'),JSON.parse(read('src/scene/judge.json')))
journey.openingVerse = first.openingVerse
const verse = journey.verse
verse.text = IN_VAULT
  ? read(join(VAULT_ROOT,'raw_scripture',first.book,'第'+verse.chapter+'章.txt')).split(/\r?\n/)[verse.verses[0]-1]
  : JSON.parse(read('src/data/journey.json')).verse.text
assert(verse.text,verse.ref)
const previous=IN_VAULT?null:JSON.parse(read('src/data/journey.json'))
assert.deepEqual(journey.finale.map(b=>b.beat),Array.from({length:11},(_,i)=>i+1))
for (const beat of journey.finale) {
  if (!beat.verse) continue
  const chapter=beat.chapter??18
  const lines=IN_VAULT?read(join(VAULT_ROOT,'raw_scripture',first.book,'第'+chapter+'章.txt')).split(/\r?\n/):null
  beat.text=[beat.verse].flat().map((n,i)=>lines?lines[n-1]:previous?.finale?.[beat.beat-1]?.text?.[i])
  assert(beat.text.every(Boolean),'出 '+chapter+' '+beat.verse)
  beat.speech=beat.text.map(text=>text.slice(text.indexOf('：')+1))
  if (beat.beat===5) {
    const end=beat.speech[0].indexOf('恨不義之財的人')
    assert(end>=0)
    beat.speech[0]=beat.speech[0].slice(0,end+'恨不義之財的人'.length)
  }
}
journey.finale[1].choices.unshift(journey.finale[3].speech[0].split('因').at(-1))
assert(cases.filter(c=>c.status==='ready' && c.final).length<=1,'最後一案只能有一件')
const catalog = cases.map(({id,law,title,number,status,size,level,follows,stamps,book,laws,leader,cast,final,tone,titles,jokes})=>{
  assert(follows===undefined || (ids.has(follows) && follows!==id),id+' follows')
  let previousBook
  const ref = Object.values(laws).map(v=>{
    const current = v.book ?? book
    const prefix = current===previousBook ? '' : current+' '
    previousBook = current
    return prefix+v.ref.replace(/^[^ ]+ /,'')
  }).join('、')
  const candidates=leader?.map(item=>{
    const {name,look}=cast.find(m=>m.id===item.id)
    return {...item, name,look}
  })
  return {id,law,title,number,status,size,level,follows,stamps,ref,final,tone,
    titleCount:tone==='莊重'?0:titles?.length??0,
    titles:tone==='莊重'?[]:titles??[],jokeCount:tone==='莊重'?0:jokes?.length??0,leader:candidates}
})
const lab = Object.fromEntries(cases.map(({id,next,swaps})=>{
  const endings=Object.entries(next).flatMap(([key,value])=>[value].flat().map((ending,index)=>({
    key,index,label:[...(ending.news??ending.scenes.at(-1)?.lines?.[0]?.[1]??key)].slice(0,8).join('')
  })))
  return [id,{endings,trials:swaps.flatMap((s,i)=>s.ending?[i]:[])}]
}))
const publicIndex=cases.filter(c=>c.status==='ready').map(({id,law,title,number,tone})=>({id,law,title,number,tone}))
const outputs=[['src/data/cases.json',cases],['public/cases.json',publicIndex],['src/data/catalog.json',catalog],['src/data/lab.json',lab],['src/data/journey.json',journey]]
for (const c of cases) {
  const version=createHash('sha256').update(JSON.stringify(c, (key,value)=>key==='leader'?undefined:value)).digest('hex').slice(0,12)
  outputs.push(['public/case-files/'+c.id+'.json',{...c,version}])
}
for (const [path,value] of outputs) {
  const json = JSON.stringify(value, null, path.endsWith('catalog.json')?0:2) + '\n'
  if (check) assert.equal(read(path).replace(/\r\n/g, '\n'), json, path)
  else {
    mkdirSync(join(path, '..'), { recursive: true })
    writeFileSync(path, json)
  }
}
if (check) python(['scripts/build-fonts.py', '--check'])
console.log(cases.length, '案')
