import { V, cues, sp, mix, during, held, route, stroll } from '../../../film/kit.js';
import { camp, local, YAW, person, look, low, hand, both, prop, shot, WIDE } from '../stage.js';
import { nightCamp, lamp, noDust, dimCloud, glowCurtain, WIDE_TALL as WIDE_T } from '../stage-abe.js';
import { blanket } from '../../guilt/stage-ab.js';

// 孩子橫躺在帳棚口（頭朝 local +x），爸爸跪在他裡側、面向外面
const FOOT=local(.05,.12,1.3), BED=local(.65,0,1.3), DAD=local(.72,0,.74);
const WALK=route([.15,5.2],[.15,3.45],[.15,1.47]);
const L=(x,y,z)=>local(x,y,z).toArray();
export default {
  id:'e',name:'又到晚上',light:'dusk',bed:{wind:.11,fire:.10,bgm:.15},
  build(D) {
    const q=cues(D,1.0); q.say('n4',2.4); q.say('b3',1.0); q.say('f3',1.4); q.wait(5,'out');
    const S=q.S,len=q.t, cut=S.b3[0]-.9, out=S.out[0];
    const pull=S.f3[0]+.6, set=pull+1.5;
    return {S,len,stops:q.stops,shade:[.4,2.7],lightAt:t=>t<cut?'dusk':'night',sfx:[{at:1.6,n:'steps',v:.25},{at:5.2,n:'flare',v:.25},{at:pull,n:'cloth',v:.18}],
      act(t,c,W) {
        if(t<cut) {
          const P=W.priest; W.show(P); W.manualRamp(); W.manualFire(.75+.35*sp(4.8,5.8,t),.6); noDust(W);
          person(P,V(.15,0,5.2),Math.PI,c); stroll(P.p,WALK,.5,4.8,t,{from:Math.PI,to:Math.PI,stride:.47});
          P.p.y=1.08*(5.2-P.p.z)/(5.2-1.16);
          const carry=P.toWorld(V(0,1,.34)), at=carry.clone().lerp(V(.15,1.56,1.15),sp(4.6,5.65,t));
          prop(W,'chunk',at); both(P,at,.16,1-sp(5.65,6.25,t),true); look(P,V(.1,1.8,.1),c);
        } else if(t<out) {
          camp(W); W.manualFire(.8,.16); dimCloud(W); glowCurtain(W,.42); noDust(W);
          const {dad,boy}=W; W.show(dad,boy);
          const bed=prop(W,'bedding',BED,0,YAW); bed.getObjectByName('bedding_b').visible=false;
          person(boy,FOOT,YAW-Math.PI/2,c,3); boy.p.breath*=1.4;
          person(dad,DAD,YAW+.06,c,1); low(dad,1,.1);
          const tuck=sp(pull,set,t), k=held(pull,set,t,.7,.7);
          dad.p.lean+=.3*k; dad.p.bend+=.22*k;
          const edge=local(mix(.66,.99,tuck),0,1.3), end=local(.0,0,1.3);
          blanket(W,0,edge,end,.86);
          for(const [n,s] of [['L',1],['R',-1]]) {
            const rest=dad.toWorld(V(s*.14,.36,.2));
            // 左手在頭那側、右手在腳那側，沿著孩子身體放，不交叉
            const g2=edge.clone().add(V(s*.15,.33,-.13).applyAxisAngle(V(0,1,0),YAW));
            hand(dad,n,rest.lerp(g2,k),1,mix(.25,.65,k),k<.5);
          }
          // 掖好以後，右手在孩子胸口輕拍兩下
          const pat=during(set+.9,set+3.2,t,.6,.6);
          if(pat>0) hand(dad,'R',local(.74,.40+.035*Math.abs(Math.sin((t-set)*4.2)),1.18),pat,.2);
          look(dad,local(1.12,.55,1.5),t,S.f3); dad.p.look[0]*=.7; dad.p.look[1]=Math.min(.28,dad.p.look[1]);
          dad.p.tilt=.07*during(S.f3[0],S.f3[1]+1,t);
          // 孩子半睜著眼：頭慢慢轉向爸爸說話，聽完轉回來
          const ask=during(S.b3[0]-.3,S.f3[1]+.4,t,1.0,1.2);
          boy.p.look=[-mix(.85,.4,ask)+.03*Math.sin(t*.9), .08+.05*sp(set,set+2,t)]; boy.p.tilt=.06;
          lamp(W,0,local(1.28,.02,1.98),1.5,{lift:.5,reach:3.5,h:.07});
          W.manualGlow(local(.2,1.3,2.8),2.4);
        } else {
          nightCamp(W);
        }
      },
      late(t,c,W) {
        if(t>=cut && t<out) { const B=W.boy; B.root.rotation.order='YXZ'; B.root.rotation.x=-Math.PI/2; B.root.updateMatrixWorld(true); }
      },
      shots:[
        shot(0,cut,[[4.7,2.75,5.7],[.2,1.45,1.9],40],[[4.3,2.65,5.3],[.2,1.55,1.6],39],[[3.4,3.8,10.2],[.15,1.3,2.8],50],[[3.0,3.6,9.4],[.15,1.45,1.9],49]),
        shot(cut,out,[L(.75,.98,4.3),L(.82,.57,1.15),29],[L(.8,.95,4.0),L(.86,.56,1.15),28],[L(1.05,1.0,5.0),L(.8,.6,1.1),37],[L(1.05,.96,4.7),L(.84,.6,1.1),36]),
        shot(out,len,WIDE,WIDE,WIDE_T),
      ],
    };
  },
};
