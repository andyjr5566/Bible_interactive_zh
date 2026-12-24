import { V,cues,sp,mix,route,stroll,H } from '../../../film/kit.js';
import { hand } from '../../grain/scenes/a.js';
import { stand,idle,face,watch,bowl,dab,fingerBlood,shot } from '../stage.js';
import { hornFace,ready,smearAt,noDust } from '../stage-ab.js';
// 右手那一側的角面，鏡頭才看得到手指抹上去
const signs=[[1,1],[-1,1],[-1,-1],[1,-1]], faces=[V(1,0,.15),V(-.8,0,.7),V(-.75,0,-.7),V(.7,0,-.7)], tops=[V(.5,1,0),V(0,1,.5),V(-.5,1,0),V(0,1,-.5)], stations=signs.map(([x,z],j)=>[x*[1.45,1.4,1.38,1.4][j],z*[1.45,1.4,1.38,1.4][j]]);
const turns=[route(stations[0],[.8,1.72],[-.8,1.72],stations[1]),route(stations[1],[-1.72,.8],[-1.72,-.8],stations[2]),route(stations[2],[-.8,-1.72],[.8,-1.72],stations[3])];
export default {id:'b',name:'抹在壇角',light:'day',bed:{wind:.22,fire:.17,bgm:.13},build(D){
 const q=cues(D,.8);q.say('n1',1.7);q.say('v1',8.3);q.say('v2',2);const S=q.S,len=q.t;
 const cut=3.5,close=6.55,far=10.8,starts=[6.6,12.6,16.1,19.6],times=[3.15,1.2,1.2,1.2];
 return {S,stops:q.stops,len,shade:[2.4,1],sfx:[{at:.9,n:'pat',v:.24},{at:4.55,n:'cloth',v:.23},...starts.slice(1).map(a=>({at:a-2,n:'steps',v:.23}))],
 act(t,c,W){
 const {ruler:R,goat:G,priest:P,dad,boy}=W;W.show(R,P,dad,boy);noDust(W);W.world.altar({fire:.65,smoke:.8+.5*sp(S.v2[0],len,t)});
 // 官長站在羊頭的北邊，面向鏡頭按手；之後抬頭望著壇上的煙
 const off=sp(2.7,3.35,t),up=sp(S.v2[0]+.2,S.v2[0]+1.6,t),ease=sp(S.v2[0]+1.4,S.v2[1],t);
 stand(R,4.05,.45,mix(mix(0,-1.15,sp(cut,cut+1,t)),-.45,sp(far,far+2,t)),c,3);R.p.bend=mix(.30,.03,sp(3,4.4,t))+.05*sp(S.v2[0]-1,S.v2[0],t)*(1-ease);R.p.look=[0,mix(mix(.42,.22,sp(3.4,4.4,t)),-.55,up)];
 R.p.breath=Math.sin(c*1.4)+1.6*Math.sin(Math.PI*ease);
 if(t<cut){W.show(G);G.put(4.6,1,-H);G.pose(c);const k=sp(.1,.8,t)*(1-off);hand(R,'R',G.top().add(V(0,.01,-.01)),V(.1,-.12,1),V(0,-1,0),.15);R.p.hands.R.mix=k;}
 stand(dad,5.6,.2,face(5.6,.2,0,0),c);stand(boy,5.6,.95,face(5.6,.95,0,0),c,1);
 watch(dad,t<cut?V(4,1,1):t<S.v2[0]?V(1,1.5,1):R.at('head'),t);watch(boy,t<cut?V(4,1,1):t<S.v2[0]+.5?V(1,1.5,1):V(0,3.6,0),t);
 let i=0;while(i<3&&t>=starts[i+1])i++;const yaw=j=>face(...stations[j],0,0);
 if(t<starts[0])stroll(P.p,route([2.6,1.0],[2.2,1.45],stations[0]),5.1,starts[0],t,{stride:.52,from:H,to:yaw(0)});
 else if(i<3&&t>starts[i]+times[i])stroll(P.p,turns[i],starts[i]+times[i],starts[i+1],t,{from:yaw(i),to:yaw(i+1),stride:.55});
 else stand(P,...stations[i],yaw(i),c,2);
 const kneel=sp(3.15,3.95,t)*(1-sp(4.6,5.15,t));P.p.kneel=kneel;P.p.bend=.24*kneel;P.p.lean=.23*kneel;
 idle(P,c,2);const lift=sp(4.5,5.3,t),ground=V(2.9,.03,1.0),at=bowl(W,P,c,ground.clone().lerp(P.toWorld(V(.05,1.0+.09*(1-kneel)-.35*kneel,.39)),lift)),mesh=W.world.set.getObjectByName('horns'),hs=signs.map(([x,z],j)=>hornFace(x,z,faces[j],j?1.5:1.55,mesh));P.p.hands.L.mix=sp(4.05,4.55,t);P.p.look=[0,.18+.35*kneel];
 // 抹完走去下一角時，沾血的手指一直舉在身前
 if(t>=starts[i]&&t<=starts[i]+times[i])smearAt(P,at,hs[i],(t-starts[i])/times[i],i===0);
 else ready(P,sp(starts[0]-.6,starts[0],t)*(1-sp(S.v2[0]-.4,S.v2[0]+.6,t)));
 hs.forEach((h,j)=>{if(t<starts[j]+.72*times[j])return;dab(W,h,j,1.5);const o=dab(W,hornFace(...signs[j],tops[j],1.66,mesh),10+j,1.5);});
 },late(t,c,W){if(starts.some((a,j)=>t>=a+.25*times[j]&&t<a+times[j]))fingerBlood(W,W.priest);},
 shots:[
 shot(0,cut,[[4.45,1.85,3.55],[3.7,1.0,.8],36],[[4.3,1.75,3.25],[3.7,1.0,.8],35],[[5.0,2.2,4.9],[3.55,.95,.8],49],[[4.8,2.1,4.6],[3.55,.95,.8],49]),
 shot(cut,close,[[3.3,1.9,4.3],[2.6,.85,1.1],36],[[2.75,1.85,4.3],[2.0,.95,1.3],36],[[3.5,2.4,5.6],[2.6,.85,1.1],44],[[2.9,2.3,5.6],[2.0,.95,1.3],44]),
 // 沾血、抹在壇角：從壇角外側的側前方近拍
 shot(close,far,[[2.45,2.12,-.15],[1.27,1.34,1.3],33],[[2.2,2.0,-.02],[1.18,1.42,1.22],29],[[2.85,2.45,-.6],[1.25,1.25,1.28],42],[[2.65,2.35,-.5],[1.2,1.3,1.25],40]),
 shot(far,S.v2[0]+.5,[[3.8,6.6,4.9],[-.6,.9,.45],34],[[3.5,6.2,4.5],[-.6,.9,.45],33],[[4.7,9.4,6.8],[0,1.0,0],40],[[4.4,8.8,6.4],[0,1.0,0],40]),
 shot(S.v2[0]+.5,len,[[1.95,1.5,2.3],[3.8,1.38,.45],36],[[2.15,1.45,2.1],[3.85,1.42,.45],35],[[1.0,1.75,3.0],[4.4,1.15,.85],43],[[1.2,1.7,2.8],[4.45,1.2,.85],42]) ]};}};
