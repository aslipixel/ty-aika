// Ball-physics loops for the lower half of a ReelX split screen.
// Each simulation runs in unit space (circle of radius 1) with a fixed step, so preview and export match.
(function(){
 const DT=1/120,WARM=6;
 function rng(seed){let s=seed%2147483647||7;return ()=>(s=s*16807%2147483647)/2147483647}
 const hsl=(h,s=90,l=60,a=1)=>'hsla('+(h%360)+','+s+'%,'+l+'%,'+a+')';

 // 1. A ball bouncing inside a ring and leaving a glowing coloured trail.
 const trail={
  init(){return {p:[0,-.45],v:[.55,0],hue:0,pts:[],n:0}},
  step(s){
   const br=.045;s.v[1]+=1.7*DT;s.p[0]+=s.v[0]*DT;s.p[1]+=s.v[1]*DT;
   const r=Math.hypot(s.p[0],s.p[1]);
   if(r>1-br){const nx=s.p[0]/r,ny=s.p[1]/r,vn=s.v[0]*nx+s.v[1]*ny;s.p=[nx*(1-br),ny*(1-br)];s.v=[s.v[0]-2*vn*nx,s.v[1]-2*vn*ny];
    const sp=Math.hypot(s.v[0],s.v[1]),k=Math.min(3.1,sp*1.02)/sp;s.v=[s.v[0]*k,s.v[1]*k];s.hue=(s.hue+47)%360}
   if(++s.n%2===0){s.pts.push(s.p[0],s.p[1],s.hue);if(s.pts.length>3*1100)s.pts.splice(0,3)}
  },
  draw(ctx,s,cx,cy,R){
   ctx.lineCap='round';ctx.lineJoin='round';
   for(const [wid,alpha] of [[.11,.18],[.075,.85]]){
    ctx.lineWidth=R*wid;ctx.globalAlpha=alpha;
    for(let i=3;i<s.pts.length;i+=3*12){
     ctx.beginPath();ctx.moveTo(cx+s.pts[i-3]*R,cy+s.pts[i-2]*R);
     const end=Math.min(s.pts.length,i+3*12);for(let j=i;j<end;j+=3)ctx.lineTo(cx+s.pts[j]*R,cy+s.pts[j+1]*R);
     ctx.strokeStyle=hsl(s.pts[i+2]??s.hue,85,55);ctx.stroke();
    }
   }
   ctx.globalAlpha=1;ctx.lineWidth=R*.022;ctx.strokeStyle=hsl(s.hue,90,62);ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.stroke();
   ctx.fillStyle=hsl(s.hue,95,65);ctx.beginPath();ctx.arc(cx+s.p[0]*R,cy+s.p[1]*R,R*.045,0,Math.PI*2);ctx.fill();
  }
 };

 // 2. Escape the rings: rotating rings with a gap; passing a gap shatters that ring.
 const escape={
  init(seed=1){const r=rng(seed);return {seed,r,p:[0,0],v:[.7,-.4],rings:Array.from({length:10},(_,i)=>({rad:.28+i*.077,gc:r()*Math.PI*2,sp:(i%2?1:-1)*(.7+i*.09),alive:true})),parts:[],t:0,done:0}},
  step(s){
   s.t+=DT;const br=.035;s.v[1]+=1.1*DT;s.p[0]+=s.v[0]*DT;s.p[1]+=s.v[1]*DT;
   for(const q of s.parts){q.v[1]+=1.4*DT;q.p[0]+=q.v[0]*DT;q.p[1]+=q.v[1]*DT;q.life-=DT}
   if(s.parts.length&&s.parts[0].life<=0)s.parts=s.parts.filter(q=>q.life>0);
   const ring=s.rings.find(g=>g.alive);
   if(!ring){s.done+=DT;if(s.done>1.6){const fresh=escape.init(s.seed+1);Object.assign(s,fresh)}return}
   const r=Math.hypot(s.p[0],s.p[1]);
   if(r>ring.rad-br){
    const a=Math.atan2(s.p[1],s.p[0]),gap=ring.gc+ring.sp*s.t;let d=Math.abs(((a-gap)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI);
    if(d<.32){ring.alive=false;for(let k=0;k<90;k++){const ang=s.r()*Math.PI*2,sp=.2+s.r()*.6;s.parts.push({p:[Math.cos(ang)*ring.rad,Math.sin(ang)*ring.rad],v:[Math.cos(ang)*sp,Math.sin(ang)*sp],life:1+s.r()*1.2,hue:180+ring.rad*130})}}
    else{const nx=s.p[0]/r,ny=s.p[1]/r,vn=s.v[0]*nx+s.v[1]*ny;s.p=[nx*(ring.rad-br),ny*(ring.rad-br)];s.v=[s.v[0]-2*vn*nx,s.v[1]-2*vn*ny];const sp=Math.hypot(s.v[0],s.v[1]),k=Math.min(2.4,Math.max(1.1,sp*1.01))/sp;s.v=[s.v[0]*k,s.v[1]*k]}
   }
  },
  draw(ctx,s,cx,cy,R){
   ctx.lineWidth=R*.016;ctx.lineCap='butt';
   s.rings.forEach((g,i)=>{if(!g.alive)return;const gap=g.gc+g.sp*s.t;ctx.strokeStyle=hsl(180+i*13,85,60);ctx.beginPath();ctx.arc(cx,cy,g.rad*R,gap+.32,gap-.32+Math.PI*2);ctx.stroke()});
   for(const q of s.parts){ctx.globalAlpha=Math.max(0,Math.min(1,q.life));ctx.fillStyle=hsl(q.hue,90,75);ctx.fillRect(cx+q.p[0]*R,cy+q.p[1]*R,R*.012,R*.012)}
   ctx.globalAlpha=1;const glow=ctx.createRadialGradient(cx+s.p[0]*R,cy+s.p[1]*R,0,cx+s.p[0]*R,cy+s.p[1]*R,R*.09);glow.addColorStop(0,'rgba(255,240,255,.9)');glow.addColorStop(1,'rgba(255,120,255,0)');
   ctx.fillStyle=glow;ctx.beginPath();ctx.arc(cx+s.p[0]*R,cy+s.p[1]*R,R*.09,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(cx+s.p[0]*R,cy+s.p[1]*R,R*.035,0,Math.PI*2);ctx.fill();
  }
 };

 // 3. Balls bouncing inside a rotating hexagon, each with a short trail.
 const hexa={
  init(){const r=rng(5);return {rot:0,balls:Array.from({length:6},(_,i)=>({p:[(r()-.5)*.6,(r()-.5)*.6],v:[(r()-.5)*1.4,(r()-.5)*1.4],hue:i*60,tr:[]}))}},
  step(s){
   s.rot+=.55*DT;const ap=Math.cos(Math.PI/6),br=.05;
   for(const b of s.balls){
    b.v[1]+=1.5*DT;b.p[0]+=b.v[0]*DT;b.p[1]+=b.v[1]*DT;
    for(let k=0;k<6;k++){const ang=s.rot+k*Math.PI/3+Math.PI/6,nx=Math.cos(ang),ny=Math.sin(ang),d=b.p[0]*nx+b.p[1]*ny;
     if(d>ap-br){b.p[0]-=(d-ap+br)*nx;b.p[1]-=(d-ap+br)*ny;const vn=b.v[0]*nx+b.v[1]*ny;if(vn>0){b.v[0]-=2*vn*nx;b.v[1]-=2*vn*ny;b.v[0]+=-ny*.55*ap*.6;b.v[1]+=nx*.55*ap*.6;b.hue=(b.hue+25)%360}}}
    const sp=Math.hypot(b.v[0],b.v[1]);if(sp>2.6){b.v[0]*=2.6/sp;b.v[1]*=2.6/sp}
    b.tr.push(b.p[0],b.p[1]);if(b.tr.length>2*40)b.tr.splice(0,2);
   }
  },
  draw(ctx,s,cx,cy,R){
   ctx.lineWidth=R*.02;ctx.strokeStyle=hsl(s.rot*60,80,62);ctx.beginPath();
   for(let k=0;k<=6;k++){const a=s.rot+k*Math.PI/3;const x=cx+Math.cos(a)*R,y=cy+Math.sin(a)*R;k?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();
   ctx.lineCap='round';
   for(const b of s.balls){ctx.strokeStyle=hsl(b.hue,90,60,.35);ctx.lineWidth=R*.06;ctx.beginPath();for(let j=0;j<b.tr.length;j+=2){const x=cx+b.tr[j]*R,y=cy+b.tr[j+1]*R;j?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();
    ctx.fillStyle=hsl(b.hue,95,65);ctx.beginPath();ctx.arc(cx+b.p[0]*R,cy+b.p[1]*R,R*.05,0,Math.PI*2);ctx.fill()}
  }
 };


 // 4. Sound membrane: a dot grid on a speaker that swells into a dome, then rings and standing waves.
 const MEM=(()=>{const pts=[];const rings=34;for(let i=0;i<=rings;i++){const r=i/rings,n=Math.max(1,Math.round(r*150));for(let j=0;j<n;j++)pts.push([r,j/n*Math.PI*2])}return pts})();
 function membrane(ctx,w,h,t){
  ctx.fillStyle='#05060F';ctx.fillRect(0,0,w,h);
  const R=Math.min(w*.42,h*.62),cx=w/2,cy=h*.56,tilt=.34;
  // pedestal
  const ped=ctx.createLinearGradient(0,cy,0,cy+R*.5);ped.addColorStop(0,'#1A1F33');ped.addColorStop(1,'#07080F');
  ctx.fillStyle=ped;ctx.beginPath();ctx.ellipse(cx,cy+R*.16,R*1.12,R*1.12*tilt,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#0C0F1C';ctx.beginPath();ctx.ellipse(cx,cy+R*.05,R*1.06,R*1.06*tilt,0,0,Math.PI*2);ctx.fill();
  // pattern changes every 6 seconds: dome, then more and more rings
  const cycle=6,stage=Math.floor(t/cycle)%6,local=(t%cycle)/cycle,blend=Math.min(1,local*3);
  const beat=.55+.45*Math.abs(Math.sin(t*Math.PI*1.6));
  const k=[0,1.5,2.5,3.5,4.5,6][stage],amp=(stage===0?.32:.18+stage*.05)*beat;
  const height=r=>{const dome=Math.cos(r*Math.PI/2)*.35*beat;if(!k)return dome;const wave=Math.cos(k*Math.PI*r-t*2.2)*(1-r*.35);return dome*(1-blend)+wave*amp*blend+(stage>3?Math.max(0,Math.sin(k*Math.PI*r))*.25*blend*beat:0)};
  const size=Math.max(1.2,R*.011);
  // back half first, then the front half, so the near dots sit on top
  for(const front of [false,true])for(const [r,a] of MEM){
   const sy=Math.sin(a);if((sy>0)!==front)continue;
   const z=height(r),x=cx+Math.cos(a)*r*R,y=cy+sy*r*R*tilt-z*R*.9;
   const m=Math.max(0,Math.min(1,(z+.25)/.7));
   ctx.fillStyle='hsl('+(320-m*130+Math.sin(a+t*.4)*12)+',90%,'+(52+m*18)+'%)';ctx.fillRect(x,y,size,size);
   // faint reflection on the floor
   if(front&&r>.55){ctx.globalAlpha=.12;ctx.fillRect(x,cy+R*.62+(cy-y)*.25,size,size);ctx.globalAlpha=1}
  }
 }
 const KINDS={trail,escape,hexa},sims={};
 function at(kind,t){
  const k=KINDS[kind];let s=sims[kind];t+=WARM;
  if(!s||t<s.time-.05){s=sims[kind]=k.init();s.time=0}
  let steps=0;while(s.time+DT<=t&&steps<12000){k.step(s);s.time+=DT;steps++}
  if(steps>=12000)s.time=t;
  return s;
 }
 window.rxPhysicsKinds=[['membrane','Звуковая мембрана'],['trail','Шар в круге со следом'],['escape','Побег из колец'],['hexa','Шары в шестиугольнике']];
 window.rxPhysicsDraw=function(kind,ctx,w,h,t){
  if(kind==='membrane'){ctx.save();membrane(ctx,w,h,t+WARM);ctx.restore();return true}
  if(!KINDS[kind])return false;
  ctx.save();ctx.fillStyle='#05060F';ctx.fillRect(0,0,w,h);
  const R=Math.min(w,h)*.44;KINDS[kind].draw(ctx,at(kind,t),w/2,h/2,R);ctx.restore();return true;
 };
})();
