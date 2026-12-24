import { V, cues, sp, mix, during } from '../../../film/kit.js';
import { local, YAW, person, look, low, hand, shot, WIDE } from '../stage.js';
import { nightCamp, lamp, WIDE_TALL as WIDE_T } from '../stage-abe.js';

// 坐在帳棚口：孩子靠會幕那一側，手指出去不會擋到爸爸
const BOY=local(-1.26,0,2.74), DAD=local(-.52,0,2.52);
const L=(x,y,z)=>local(x,y,z).toArray();
const FIRE=V(0,2.0,0);
export default {
  id:'a', name:'那邊有光', light:'night', bed:{wind:.12,fire:.03,bgm:.12},
  build(D) {
    const q=cues(D,2.3); q.say('b1',.9); q.say('f1',1.2); q.wait(6.2,'push');
    const S=q.S,len=q.t, cut=2.1, push=S.push[0];
    return { S,len,stops:q.stops,shade:[30,-4],
      act(t,c,W) {
        const close=t>=cut && t<push+3;
        nightCamp(W);
        const {dad,boy}=W; W.show(dad,boy);
        // 越肩那一下，正前方鄰居的帳棚會擋住院子，先收起來
        if(t>=push && t<push+3) W.prop('home',1).visible=false;
        const point=during(S.b1[0]-.6,S.f1[0]+1.4,t,.8,1.0);
        const see=sp(S.f1[0]-.6,S.f1[0]+.3,t), down=during(S.f1[0]+1.6,S.f1[1]+.7,t,.9,.8);
        person(dad,DAD,YAW-.62,t); person(boy,BOY,YAW-.72,t,2);
        low(dad,1,.08); low(boy,.9,.06);
        // 孩子：看著光伸手指，問爸爸時轉頭看他，聽完再看回去
        const ask=during(S.b1[0]+1.5,S.f1[0]-.2,t,.6,.6), hear=during(S.f1[0]+.6,S.f1[1]+.5,t,.8,.8);
        look(boy,FIRE.clone().lerp(DAD.clone().setY(1.25),Math.max(ask,hear)),t,S.b1);
        const dadEye=V(dad.p.x,1.2,dad.p.z).lerp(FIRE,see).lerp(BOY.clone().setY(.9),down);
        look(dad,dadEye,t,S.f1);
        dad.p.look[1]=Math.min(.32,dad.p.look[1]); boy.p.look[1]=Math.max(-.3,boy.p.look[1]);
        for(const [n,s] of [['L',1],['R',-1]]) hand(dad,n,dad.toWorld(V(s*.14,.36+.006*Math.sin(t*1.3),.2)),1,.22,true);
        hand(boy,'L',boy.toWorld(V(.09,.27,.18)),1,.2,true);
        const rest=boy.toWorld(V(-.09,.27,.18)), out=boy.toWorld(V(-.19,.71,.33));
        hand(boy,'R',rest.lerp(out,point),1,.16);
        boy.p.curl.R=[.3,mix(.3,.06,point),mix(.3,.92,point),mix(.3,.92,point),mix(.3,.92,point)];
        boy.p.lean=.07*point; dad.p.tilt=.05*down; dad.p.lean+=.06*down;
        if(close) {
          // 遠處的火照在臉上，腳邊一盞小油燈
          lamp(W,0,local(-.76,.03,3.24),1.25,{lift:.45,reach:3.5});
          W.manualGlow(local(-2.24,1.25,3.96),2.8);
        }
      },
      shots:[
        shot(0,cut,WIDE,WIDE,WIDE_T),
        shot(cut,push,[L(-2.49,1.22,5.56),L(-.88,.74,2.62),30],[L(-2.29,1.18,5.26),L(-.88,.74,2.62),30],[L(-2.54,1.45,6.26),L(-.88,.66,2.62),37],[L(-2.39,1.4,5.96),L(-.88,.66,2.62),37]),
        shot(push,push+3,[L(1.3,1.5,2.4),[8,-2.2,-3.8],46],[L(.85,1.5,2.45),[8,-2.1,-3.8],45],[L(1.7,1.6,2.35),[8,-2.2,-5.4],60],[L(1.65,1.6,2.4),[8,-2.1,-5.6],58]),
        shot(push+3,len,[[23.5,3.4,-3.6],[0,1.4,0],37],[[20,4.6,-3.1],[0,1.6,0],36],[[24.5,3.8,-3.4],[0,1.4,0],48],[[21,5.2,-2.9],[0,1.6,0],48]),
      ],
    };
  },
};
