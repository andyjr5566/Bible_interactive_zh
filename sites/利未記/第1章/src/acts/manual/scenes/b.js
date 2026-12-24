import { V, cues, sp, mix, during, held, lin } from '../../../film/kit.js';
import { prop, person, look, low, hand, both, shot } from '../stage.js';
import { noDust, dimCloud, glowCurtain, dawn, lamp, step } from '../stage-abe.js';

// 壇南面：祭司坐在西南看得到臉的地方，柴堆在壇東南，添柴時站在壇南邊
const SEAT=V(1.72,0,2.55), STACK=V(2.3,0,1.9), READY=V(1.43,0,.08), END=V(1.62,0,.86);
// 抱柴時面向東南（側臉朝鏡頭），柴跟著這個方向橫著排
const PICK=.75, logs=[-.17,0,.17].map(d=>V(2.3+d*Math.cos(PICK),.5,1.9-d*Math.sin(PICK)));
// 放在燒著的柴堆上面：兩根並排，第三根疊在中間
const burn=[V(.63,1.52,.08),V(.80,1.52,.08),V(.72,1.65,.08)];
// 站起來後往旁邊讓一步，柴堆才看得到
const ASIDE=V(1.32,0,2.08), WATCH=1.15;
const turn=-2.5, WEST=-Math.PI/2, TRIP=3.6;
export default {
  id:'b', name:'看火的祭司', light:'night', bed:{wind:.08,fire:.25,bgm:.1},
  build(D) {
    const q=cues(D,1); q.say('n1',.9); q.say('v1',1.0); q.wait(2.2,'dim');
    q.stop({id:'wood',kind:'tap',g:'g1',text:'點木柴，幫祭司添火',spots:logs.map((p,i)=>({label:`添第${i+1}根柴`,at:p.toArray()}))});
    q.wait(TRIP*3+.3,'feed'); q.say('v2',2.6);
    const S=q.S,len=q.t, stop=S.wood[0], feed=S.feed[0], cut=S.v1[0]-.15, after=S.v1[1]+.8, high=S.v2[0]-.15;
    return {S,len,stops:q.stops,shade:[2,1],
      sfx:[{at:3,n:'log',v:.3},...[0,1,2].map(i=>({at:feed+3.15+i*TRIP,n:'log',v:.35})),{at:feed+10.6,n:'flare',v:.35}],
      act(t,c,W) {
        noDust(W); dimCloud(W); glowCurtain(W,.07);
        const P=W.priest; W.show(P); prop(W,'woodstack',STACK,0,PICK); prop(W,'stool',SEAT.clone().add(V(-.24*Math.sin(turn),0,-.24*Math.cos(turn))),0,turn);
        const rising=sp(after+.05,stop-.55,t), small=sp(after-.9,stop,t);
        // 前兩根放上去火只竄一點（手還在旁邊），第三根放好、手收回來才旺起來
        const last=sp(feed+TRIP*2+3.8,feed+TRIP*2+5.4,t);
        const feeding=.09*sp(feed+3.5,feed+4.5,t)+.09*sp(feed+TRIP+3.5,feed+TRIP+4.5,t)+.82*last;
        const fire=.86-.72*small+1.16*feeding;
        W.manualFire(fire,.22+.1*feeding);
        dawn(W,.85*sp(S.v2[0],len-.3,t));
        // 火光照臉：跟著火大小變
        W.manualGlow(V(.3,2.4,2.5),.7+3.4*Math.min(1,fire));
        lamp(W,0,V(-.2,.5,3.1),.5+.5*Math.min(1,fire),{h:0,lift:.6,reach:4.5,dish:false});

        const a=t-feed, chosen=logs.findIndex((_,i)=>W.did('wood',i)>0 && W.did('wood',i)<1e5), first=chosen<0?0:chosen;
        const order=[first,...[0,1,2].filter(i=>i!==first)];
        // ── 祭司 ──
        const seated=1-rising;
        person(P,SEAT,turn,c);
        P.p.kneel=.96*seated; P.p.crouch=.22*seated; P.p.lean=.04*seated+.22*during(after-1,after+.35,t,.7,.5);
        if(a>=0 && a<TRIP*3) {
          const j=Math.min(2,Math.floor(a/TRIP)), dt=a-j*TRIP, pick=logs[order[j]], near=V(pick.x-.5*Math.sin(PICK),0,pick.z-.5*Math.cos(PICK));
          const start=j===0?ASIDE:READY, from=j===0?WATCH:WEST;
          if(dt<1.3) step(P.p,start,near,lin(0,1.15,dt),from,PICK);
          else {
            step(P.p,near,READY,lin(1.75,2.95,dt),PICK,WEST);
            // 抱著柴轉身慢一點，手和柴才不會甩出去
            P.p.yaw=mix(PICK,WEST+Math.PI*2,sp(1.4,3.05,dt));
          }
          const bend=during(.75,2.05,dt,.45,.45);
          low(P,bend*.85,.26);
          const place=during(2.45,3.65,dt,.45,.4);
          P.p.lean+=.34*place; P.p.bend+=.3*place;
          look(P,dt<1.8?pick:burn[j],c);
        } else if(a>=TRIP*3) {
          person(P,END,WEST,c);
          step(P.p,READY,END,lin(.5,2.0,a-TRIP*3),WEST,WEST);
          // 抬頭看火
          const up=sp(S.v2[0]+.3,S.v2[0]+1.6,t);
          look(P,V(.2,1.6+1.6*up,0),c,undefined);
          P.p.look[1]-=.1*up;
          for(const [n,s] of [['L',1],['R',-1]]) hand(P,n,P.toWorld(V(s*.2,.82,.1)),sp(TRIP*3+1,TRIP*3+1.8,a),.3);
        } else if(rising>.97) {
          step(P.p,SEAT,ASIDE,lin(stop-.7,stop,t),turn,WATCH);
          look(P,logs[1],c); P.p.look[0]*=.6;
        } else {
          // 坐著看火：抬頭看一下，撥一撥，再低頭
          const stir=during(1.6,6.2,t,.9,.9), up=during(cut-.2,cut+3.2,t,.7,.8);
          look(P,V(.7,1.7+.7*up-.5*during(6.8,8.6,t),.6),t,S.n1);
          P.p.look[1]=Math.max(-.3,Math.min(.35,P.p.look[1]));
          P.p.look[0]+=.06*Math.sin(c*.7)*seated;
          P.p.lean+=.07*stir*(.6+.4*Math.sin(t*2.1));
          hand(P,'L',P.toWorld(V(.14,.68,.24)),seated,.3,true);
        }
        // ── 長鉤：右手握柄，鉤子伸到火裡 ──
        const stir=during(1.6,6.2,t,.9,.9), drop=sp(after-.9,after,t);
        const grip=P.toWorld(V(-.2,.80+.03*Math.sin(t*2.1)*stir,.34));
        const tip=V(1.05+.14*Math.sin(t*2.1)*stir,1.46+.07*(1-stir),1.12+.1*Math.cos(t*2.1)*stir);
        const hook=prop(W,'poker',grip);
        const aim=tip.clone().sub(grip), length=aim.length(); aim.normalize();
        hook.quaternion.setFromUnitVectors(V(1,0,0),aim); hook.scale.x=length/1.13;
        const rest=V(2.0,.5,2.22), lie=V(.9,-.43,.3).normalize();
        hook.position.lerp(rest,drop); hook.scale.x=mix(hook.scale.x,1,drop);
        const flat=hook.quaternion.clone().setFromUnitVectors(V(1,0,0),lie); hook.quaternion.slerp(flat,drop);
        if(t<after+.5) hand(P,'R',hook.position,1-sp(after+.02,after+.5,t),.8);
        // ── 三根柴 ──
        for(const [j,i] of order.entries()) {
          const u=a-j*TRIP;
          const carry=P.toWorld(V(0,mix(.62,1.12,sp(1.8,2.5,u)),.36));
          const at=logs[i].clone().lerp(carry,sp(1.3,1.9,u));
          at.lerp(burn[j],sp(2.7,3.15,u));
          const o=prop(W,'firelog',at,i,mix(PICK,P.p.yaw,sp(1.3,2.1,u)));
          if(u>=3.05) o.rotation.y=WEST;
          if(a>=0 && u>0 && u<TRIP+(j===2?.9:0)) {
            const k=held(1.3,3.15,u,.55,j===2?.9:.45);
            if(k>0) both(P,at.clone().add(V(0,-.06,0)),.23,k,true);
          }
          // 火從新添的柴上長出來
          const grow=sp(3.45,4.4,u);
          if(a>=0 && grow>0) for(const n of [0,1])
            W.manualFlame(burn[j].clone().add(V(0,.04,n?.2:-.2)),(.11+.02*n+.24*last)*grow,4+j*2+n);
        }
      },
      shots:[
        // 壇的西南側，看祭司被火照亮的臉
        shot(0,cut,[[-1.05,1.85,4.25],[1.0,1.02,1.8],39],[[-.8,1.75,4.0],[1.05,1.0,1.85],38],[[-1.7,2.25,5.1],[1.2,1.08,1.9],52],[[-1.5,2.15,4.9],[1.25,1.08,1.9],52]),
        shot(cut,after,[[-1.55,2.95,4.35],[-.75,1.6,.2],40],[[-1.35,2.8,4.0],[-.7,1.62,.2],39],[[-.9,3.5,5.9],[-.15,1.75,0],50],[[-.8,3.35,5.6],[-.1,1.75,0],50]),
        shot(after,high,[[.65,3.55,5.15],[1.2,.85,1.35],39],[[.75,3.4,4.8],[1.17,.95,1.15],37],[[.8,4.2,7.0],[1.45,.85,1.3],44],[[.9,4.05,6.7],[1.4,.85,1.25],44]),
        shot(high,len,[[-.45,.75,5.3],[-.2,1.85,.6],38],[[-.3,.72,4.95],[-.1,1.9,.6],37],[[.3,.8,7.0],[.8,1.75,.8],45],[[.3,.78,6.7],[.8,1.8,.8],44]),
      ],
    };
  },
};
