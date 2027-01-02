// 介面（src/ui）和場景（src/scene）的接點。兩邊只透過這裡溝通；要改先講好兩邊。
export type Mood = 'calm' | 'smug' | 'guilty' | 'angry' | 'cry' | 'shock' | 'tired';
/** 人和牲畜共用一份名單；做不到的動作就當 'idle' */
export type Gesture =
  | 'nap'|'flip'|'liftPad'|'raiseCloth'|'fakeSleep'|'peek'|'pullRibbon' | 'takeShoe' | 'callDad' | 'avoidEyes' | 'raiseShoe' | 'tugHem' | 'dropBow'
  | 'pickChaff' | 'pressGaze' | 'rumble' | 'petOx'
  | 'clang' | 'fitTent' | 'pickHandle' | 'guardBasin' | 'revealBasin'
  | 'veil' | 'answer' | 'unveil' | 'fitShard' | 'tapPot' | 'guardBack' | 'guardSpoon' | 'hideSpoon' | 'tremble' | 'bowTogether' | 'halfStep'
  | 'sneeze' | 'pinEars' | 'chase' | 'drink' | 'drape' | 'worn'
  | 'idle' | 'talk' | 'shrug' | 'point' | 'nod' | 'shake' | 'cough' | 'flinch' | 'sweat'
  | 'turnBack'            // 轉身讓人看見背後，再轉回來
  | 'stepBack'            // 小跳三步往後退，停一下，再走回原位；人和牛都會
  | 'moo' | 'lick' | 'bite' | 'lookAway' | 'stare' | 'wobble' | 'oath' | 'sitUp' | 'yawn' | 'doze';

/** 排隊的人一起做的反應。leave＝隊伍最後面的三個人起身離開，不再回來（至少留五個人），setCast 後恢復 */
export type Crowd = 'stepBack' | 'hush' | 'laugh' | 'whisper' | 'cheer' | 'leave';

/** 人物用零件組成，由案子檔決定；新人物不必做新模型 */
export interface PersonLook {
  kind: 'person'; group?:string;
  body: 'slim' | 'round' | 'old' | 'child';
  pose?: 'sit' | 'huddle' | 'lie' | 'lean';
  robe: string; cloak2?: string; sash: string; skin: string;
  hair: 'short' | 'curly' | 'bald' | 'wrap' | 'scarf' | 'veil'; hairColor: string;
  beard: 'none' | 'short' | 'long' | 'mustache';
  brows: 'thin' | 'thick' | 'bushy';
  /** patches＝背後三個補丁、grass＝手裡一把草、board＝寫字板和蘆葦筆、staff＝杖 */
  extras?: ('patches' | 'grass' | 'board' | 'staff' | 'bareFoot' | 'knot' | 'stones' | 'cup' | 'cloak' | 'pen' | 'mud' | 'bucket' | 'handWraps' | 'secondCloak' | 'waistBag' | 'spoon' | 'waterJars' | 'clayMark' | 'ribbon')[];
}
export interface AnimalLook { kind: 'animal'; model: 'ox' | 'donkey'; coat: string; dead?: boolean; hornCloth?: boolean; patch?: boolean; wornNeck?: boolean; tethered?: boolean; fakeEars?: boolean; sandals?: boolean; muzzle?:boolean; watch?:string }
export interface ThingLook { kind: 'thing'; model: 'rope' | 'cloth' | 'shoe' | 'sacks' | 'well' | 'table' | 'groove' | 'bell' | 'purse' | 'tornRope' | 'stake' | 'pillow' | 'shovel' | 'pot' | 'ears' | 'mat' | 'folded' | 'prints' | 'sackHoles' | 'husks' | 'date' | 'secondCloak' | 'waistBag' | 'scale' | 'weightStone' | 'grainBag' | 'tugCoat' | 'peg' | 'yarn' | 'mound' | 'brokenPot' | 'cookingPot' | 'tornTent' | 'brassHandle' | 'chaff' | 'wheatSacks' | 'wolfCloth'|'wolfPad'|'tornShoe'
  impactTruth?:string | string[];
  level?:number; donkey?:string
  size?: 'small'|'large'; left?:string; right?:string; tilt?:'left'|'right'|'level'
  purse?: boolean; color?: string
  knots?: number; legs?: boolean; cover?: boolean; bread?: boolean; from?: string; to?: string
  heldBy?: string; under?: string; strap?: string }
export type Look = PersonLook | AnimalLook | ThingLook;

/** 站的位置：judge＝摩西的座位旁；left／right＝兩造；queue＝隊伍裡；offstage＝還沒出場 */
export type Spot = 'judge' | 'left' | 'right' | 'leftBack' | 'rightBack' | 'center' | 'queue' | 'offstage';
type Position = [number, number, number, number?]
export interface CastMember {
  id: string; name: string; look: Look; spot: Spot
  place?: { wide?: Position; tall?: Position }
  mood?: Mood
}
export type FocusPart = 'bread'|'cuff' | 'face' | 'whole' | 'feet' | 'waist'

type Faces = Record<string,Mood>
type Two = [string,string]
export type Shot = { moods?:Faces; turns?:Faces } & (
  | { do:'wolfLead'|'wolfSew'|'wolfWake'|'wolfEnd'|'wolfProof' }
  | { do:'wolfRags'|'wolfSleep'; who?:string }
  | { do:'give'|'offer'; from:string; to:string; what:string }
  | { do:'take'|'feed'; who:string; what:string }
  | { do:'split'; who:Two; what:string }
  | { do:'pair'|'sit'; who:Two }
  | { do:'roll'; who:string; what:string; to:string }
  | { do:'solo'; who:string }
  | { do:'walk'; who:string[]; carry?:string }
  | { do:'pour'; who:string; cups:number; fabric?:boolean; pauseAfter?:number; pauseSeconds?:number; watch?:string[] }
  | { do:'sitScale'; who:string }
  | { do:'weighBeans'; who:Two; what:string }
  | { do:'wide'; stones?:boolean; bread?:string; who?:string[]; leave?:string; show?:string[] }
  | { do:'passCoat'|'offerBread'|'pickPen'; from:string; to:string }
  | { do:'release'|'chase'; what:string }
  | { do:'trail'; what:string; who:string }
  | { do:'halfCoat'|'laundry'; who:string[] }
  | { do:'liftTogether'|'wipeFaces'|'detour'|'doorPile'|'handReins'|'relay'; who:string[] }
  | { do:'liftAlone'; who:string }
  | { do:'carryPot'|'serveSoup'|'waitSoup'|'inspectBreak'; who:string[]; what:string }
  | { do:'cloudClaims'|'rehearse'|'checkMarks'; who:string }
  | { do:'passBasins'|'borrowedGoods'|'payDonkey'; who:string[] }
  | { do:'carryTent'|'patchTent'|'moreHoles'|'catchThief'; who:string }
  | { do:'untieRibbon'; who:string }
  | { do:'tieShoes'|'farewell'|'newLaces'|'ribbonLine'|'carryChild'|'weddingPair'|'betrothed'; who:string[] }
  | { do:'untieOx'|'eatWheat'|'thresh'|'satisfied'|'leadOx'|'restOx'; who:string }
  | { do:'oxLine'|'oxCoins'|'passCamp'|'napOx'; who:string[] }
  | { do:'night' }
)
// game.ts uses Step[] for both a single shot and an empty joke sequence.
export type Step = Shot
export type EndingLine = [string,string,{
  late?:boolean; offstage?:boolean; crowd?:Crowd; mood?:Mood|Mood[]; act?:Gesture|Gesture[]
  hide?:string[]
}?]
export interface ShotOptions {
  index:number
  lines:EndingLine[]
  say:(line:EndingLine,ms:number)=>void
  react:(reaction:Crowd)=>void
}
export interface Probe {
  index:number; shot:Shot['do']|'report'|null
  time:number; duration:number; action:number
  speaker:string; text:string; lineEnd:number; reactionAt:number; reactionLineEnd:number
  camera:number[]
  bodies:{id:string; feet:number[]; radius:number; head:number[]; angle:number; blocked:boolean; visible:boolean}[]
  linked:string[][]
}

export type Light = 'dawn' | 'noon' | 'sunset' | 'night';

export interface Stage {
  /** 第一格真的畫出來才算好 */
  ready: Promise<void>;
  setCast(cast: CastMember[]): Promise<void>;
  setLight(light: Light): void;
  setWaiting(count: number): void;
  setAisle(open: boolean): void;
  divide(leaders: string[]): Promise<void>;
  skip(): void;
  /** 鏡頭靠近某一個；'crowd' 是排隊的那群人；null 回到全景 */
  /** 'alone' 從正面遠看並排的摩西和亞倫。 */
  setTruth?(truth:string, confessed?:boolean):void
  present?(item:string):void
  endGesture?():void
  focus(id: string | null, part?: FocusPart): void;
  /** 特寫摩西的臉（例如被牛舔了一臉） */
  focusJudge(mood?: Mood, wet?: boolean): void;
  mood(id: string, mood: Mood): void;
  /** 做完一個動作才 resolve；'talk' 會一直到 talkEnd */
  act(id: string, gesture: Gesture): Promise<void>;
  talkEnd(id: string): void;
  /** 排隊的人一起反應，做完才 resolve；再叫一次就換成新的反應 */
  crowd(reaction: Crowd): Promise<void>;
  /** 收起或露出某樣東西，也可用 人物id.extra名 控制配件 */
  show(id: string, visible: boolean): void;
  /** 照順序演完；skip() 之後立刻跳到最後的樣子 */
  play(steps: Step[], options:ShotOptions): { done: Promise<void>; skip(): void };
  /** 這個畫面座標點到誰（CSS px）；沒有就 null */
  pick(x: number, y: number): string | null;
  /** 玩家拖動視角：dx、dy 是手指移動的像素。只有立體場景有，替身場景沒有。 */
  orbit?(dx: number, dy: number): void;
  /** 拉近拉遠：大於 1 是拉近 */
  zoom?(factor: number): void;
  /** 目前的視角比安排好的角度左右多轉了多少（弧度，取絕對值，最大 π）；換對象或看全景時歸零 */
  turned?(): number;
  /** 名牌要放的位置（頭頂，CSS px）；不在畫面裡 visible＝false */
  anchor(id: string): { x: number; y: number; visible: boolean };
  /** 每畫一格呼叫一次，介面用來移動名牌 */
  onFrame(callback: () => void): () => void;
  /** 被文字和按鈕蓋住的邊（CSS px）；鏡頭把主體放在剩下那一塊的中間 */
  /** whole：審案以外的頁面，畫面再窄也要看到所有人 */
  setInsets(insets: { top: number; right: number; bottom: number; left: number; whole?: boolean }): void;
  /** 把這幾個稍微亮起來，表示可以點；null 全部取消 */
  highlight(ids: string[] | null): void;
  report():void
  probe?():Probe
  dispose(): void;
}
/** 打不開 WebGL 就丟出錯誤，介面改用文字清單 */
export type CreateStage = (canvas: HTMLCanvasElement, options: { base: string }) => Stage;
