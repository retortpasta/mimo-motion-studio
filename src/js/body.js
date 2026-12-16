let B={x:0,y:0,roll:0,rise:0,lean:0,tilt:0,wave:0,wrist:0,hand:0,blink:0,lip:0,look:0},spr={},tick4=0,lastMove=-10
function preset(i){Object.assign(s,levels[i]);if(reviewStart!==null)rewindMotion();ui()}
function ease(x){x=bound(x);return x*x*(3-2*x)}
function bump(x,a,b,c,d){return ease((x-a)/(b-a))*(1-ease((x-c)/(d-c)))}
function stepBody(dt,perform,m,bl){
 let time=t-start,seq=autoClock%15,amp=s.body/100,hgt=s.shoulder/100,R=s.breath/100
 function spring(key,target,f=10,damp=.85){
 let r=spr[key]??={x:0,v:0}
 const rate=baseMotion.has(key)?responseProfile().body:key==='lip'?1.35:1;
 return oscillator(r,target,dt,f*rate,damp)
 }
 const sin=Math.sin,pi=Math.PI
 let free=perform&&time>2.7&&s.face===0&&!split,active=free?seq:-5
 let phase=(n,offset)=>time<2.7&&action===n?time:active-offset
 let waveTime=phase(4,.22),wave=bump(waveTime,0,.52,1.96,2.5)
 let bow=bump(phase(5,7.6),0,.57,.94,1.67)
 let lift=bump(phase(6,11.7),0,.25,.43,1)
 let un=phase(1,4.25),nod=sin(bound(un/.83)*pi)**2
 let sh=phase(2,13.3),shake=bump(sh,0,.18,.75,1.13)*sin(12*sh)
 const jp=phase(3,30);
 const airborne=bound((jp-.24)/.54);
 const jump=4*airborne*(1-airborne);
 const launch=bump(jp,0,.14,.15,.24);
 const landing=bump(jp,.78,.885,.90,1.16);
 const squash=launch+.81*landing;
 B.flight=jump;B.crouch=squash;B.bow=bow;B.nod=nod;
 B.tuck=bump(jp,.29,.51,.58,.77);
 B.impact=spring('impact',landing,22,.72);
 let curious=bump(phase(7,5.55),0,.42,1.07,1.58)
 let laughTime=phase(8,9.7),laugh=bump(laughTime,0,.16,.94,1.34)
 let bounce=laugh*(.5+.5*sin(17*laughTime)),talk=spring('speak',m,16)
 let air=R*(.74*sin(1.92*t-.4)+.26*sin(3.84*t-1.2))
 let sway=(!touchTest&&reviewStart===null&&bodyTarget&&feed?.10:1)*amp*(.67*sin(t*1.34)+.25*sin(2.54*t+.4)+.29*sin(.64*t-.83))
 if(closeReview||touchTest)sway*=.23;
 let intent=sway+.42*amp*u+.57*wave-.7*curious+.16*shake
 if(helloNow)intent=helloNow.lean+.155*helloNow.shoulder+.082*sway;
 let weight=spring('weight',intent,6.4,.83)
 let turn=spring('turn',.65*weight+.36*u+.22*shake,8)
 let inhale=spring('air',air,10)
 if(helloNow)bow=helloNow.bow*.82;
 let torsoY=55*bow+17*nod+24*squash-88*jump-14*lift-13*bounce-12*inhale-6*talk
 const tracked=!touchTest&&reviewStart===null&&bodyTarget&&feed&&performance.now()-lastBodyAt<420?bodyTarget:null
 if(tracked){weight=weight*.22+tracked.shift*1.8;torsoY-=tracked.rise*75}
 let unfold=1-split
 B.x=unfold*spring('spine',79*weight,10)
 B.y=unfold*spring('height',torsoY,19)
 B.roll=unfold*spring('bank',(tracked?tracked.roll*.88:0)+.104*weight+.062*wave-.05*curious+.025*turn,9)
 B.rise=unfold*spring('shoulder',hgt*((tracked?tracked.rise*55:0)+25*inhale+11*talk+20*bounce+67*lift+29*wave-12*bow),12,.72)
 B.lean=unfold*spring('lean',bow+.55*curious+.12*talk,9)
 B.tilt=unfold*spring('neck',.066*weight-.13*wave-.21*curious+.065*shake+.042*lift,10,.73)
 B.headY=unfold*spring('dip',19*bow+32*nod+18*lift-5*inhale-10*bounce-17*jump,15,.72)
 B.headX=unfold*spring('reach',18*turn+13*shake,10)
 B.hand=unfold*spring('hand',Math.max(wave,tracked?.right.lift||0),15,.9)
 B.otherHand=unfold*spring('otherHand',tracked?.left.lift||0,15,.9)
 B.otherAngle=spring('otherAngle',tracked?.left.angle||0,14)
 B.inputAngle=spring('inputAngle',tracked?.right.angle||0,14)
 B.wave=unfold*spring('wave',sin(waveTime*9.8)*wave,15,.7)
 B.wrist=unfold*spring('wrist',sin(waveTime*9.8-1.2)*wave,19,.69)
 B.eyeJoy=ease(laugh/.76)
 B.smile=laugh>.25
 B.blink=bound(Math.max(bl,bow*1.3,laugh*1.35))
 B.lip=bound(spring('lip',Math.max(m*(1-bow),bounce*.69),34,.85))
 B.look=shake*.72;B.down=bow*.79+nod*.56
 B.torque=spr.neck.v+.45*spr.bank.v+.14*spr.turn.v;
 if(s.sheetModel!==false&&portrait&&!split)return;
 const strength=s.wind/100;
 const wind=sin(t*2.35)+.38*sin(t*3.71+.45);
 const drag=bound(-.045*spr.spine.v-12*B.torque+4*wind,-19,19);
 B.bobX=spring('bobX',strength*drag,13,.59);
 B.bobY=spring('bobY',strength*bound(-.035*spr.height.v+1.8*sin(2*t),-18,18),15,.55);
 B.sway=spring('sway',strength*(3.5*sin(2.1*t+.6)+4*B.torque),10,.57);
}
const outline=new Path2D('M414 700 L410 634 C409 597 376 596 346 404 C331 350 259 231 264 187 C269 165 289 172 302 188 C341 230 381 348 391 359 C424 389 374 225 358 112 C342 32 389 45 399 86 C435 186 448 328 461 326 C483 336 449 65 457 34 C466 -10 495 12 505 48 C525 144 516 314 527 315 C549 324 557 141 597 64 C620 32 643 70 628 144 C602 300 572 334 618 438 C631 448 694 298 756 319 C787 331 701 385 668 487 C649 546 581 604 579 632 L568 704 Z')
const sleevePath=new Path2D('M410 684 Q378 688 390 716 L396 769 Q321 784 316 818 L318 920 L272 977 Q270 990 307 1180 L248 1391 L287 1536 H689 L676 1472 L721 1351 L662 1110 L693 985 L652 916 L661 818 Q651 786 589 772 L595 700 Q592 685 564 682 L550 702 L421 702 Z')
const upperLength=485, foreLength=465;
const armStates=[-1,1].map(side=>({side,upper:.12,bend:-.09,wrist:0,upperScale:1,foreScale:1,velocity:{}}));
let skeletonView=false,armExercise='',exerciseStart=-20;
function driveArm(state,key,goal,dt,rate,angular=false){
 const old=state[key],d=goal-old;
 const p={x:old,v:state.velocity[key]||0};
 const delta=angular?Math.atan2(Math.sin(d),Math.cos(d)):d;
 const live=!touchTest&&reviewStart===null&&feed&&bodyTarget&&performance.now()-lastBodyAt<420;
 const scale=live?responseProfile().arm:responseProfile().action;
 state[key]=oscillator(p,old+delta,dt,rate*scale,.945);
 state.velocity[key]=p.v
}

