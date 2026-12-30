/* Moves worth keeping from finished shorts: a face-first crash, quick-cut openings, anticipation/overshoot easing,
 * curved flight arcs, delayed cloth/hair trails, and glowing anime/manga slash arcs. */
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,k)=>a+(b-a)*k,ease=v=>{v=clamp(v);return v*v*(3-2*v);};
/** A big body falling face first. u is the moment in the scene, 0-1, and L the scene's length in seconds. The head gathers speed
 * from `from` until it hits at `face`; the body swings over it and slams flat at `land`. tall is head to feet as drawn.
 * Draw with at(c,x,y,s,()=>figure with pose {lean,nod},{a,flip:-1}); put dust and a sound on hit and on fell. */
export function crash(u,L,{face=.3,land=.4,from=[450,250],to=[400,1124],tall=760}={}) {
  const hit=u>=face,fell=u>=land,f=clamp(u/face),m=Math.pow(clamp((u-face)/(land-face)),1.8),q=(u-land)*L,
    lean=mix(.3,-.08,m),a=mix(mix(-2,-2.3,ease(f)),-1.62,m)+(fell?.05*Math.exp(-q*7)*Math.sin(q*16):0),ae=a-lean*.55,
    hx=mix(from[0],to[0],f),hy=mix(from[1],to[1],Math.pow(f,1.9))+(hit?-20*Math.sin(Math.PI*clamp((u-face)*L/.16)):0)+(fell?-26*Math.sin(Math.PI*clamp(q/.22)):0);
  return {x:hx-tall*Math.sin(ae),y:hy+tall*Math.cos(ae),a,lean,nod:mix(.12,-.3,m),head:[hx,hy],hit,fell,over:m,
    settle:fell?ease(q/.45):0,shake:hit&&!fell?12*Math.exp(-(u-face)*30):u>land?24*Math.exp(-(u-land)*16):0};
}
/** One scene in quick shots: cuts(c,p,[[.34,grab],[.62,eyes],[1,lift]]). Each is drawn until its share of the scene is over, as
 * fn(c,p,k), k 0-1 through that shot. */
export function cuts(c,p,list) {
  const u=clamp(p.t/p.length);let start=0;
  for(const [i,[end,fn]] of list.entries()) {if(u<end||i===list.length-1) return fn(c,p,clamp((u-start)/(end-start)));start=end;}
}
/** Anticipation -> fast snap -> overshoot -> settle curve. Maps u (0..1) into [from, to] with a wind-up dip (-dip)
 * over [0, wind], a fast drive to 1+over by snapAt, and a smooth settle to 1 over [snapAt, 1]. */
export function anticipate(u,{from=0,to=1,dip=.14,over=.10,wind=.28,snapAt=.62}={}) {
  u=clamp(u);
  let k;
  if(u<wind){const w=u/Math.max(1e-4,wind);k=-dip*Math.sin(w*Math.PI);}
  else if(u<snapAt){const s=(u-wind)/Math.max(1e-4,snapAt-wind);k=mix(-dip*.15,1+over,ease(s));}
  else{const r=(u-snapAt)/Math.max(1e-4,1-snapAt);k=mix(1+over,1,ease(r));}
  return mix(from,to,k);
}
/** Curved quadratic Bezier path from p0 through control point ctrl to p1. Returns {x, y, a} where a is the tangent angle
 * in radians so ships, dragons, arrows and leaps pitch naturally along the arc instead of sliding straight. */
export function arcPath(p0,ctrl,p1,u) {
  u=clamp(u);const inv=1-u;
  const x=inv*inv*p0[0]+2*inv*u*ctrl[0]+u*u*p1[0];
  const y=inv*inv*p0[1]+2*inv*u*ctrl[1]+u*u*p1[1];
  const dx=2*inv*(ctrl[0]-p0[0])+2*u*(p1[0]-ctrl[0]);
  const dy=2*inv*(ctrl[1]-p0[1])+2*u*(p1[1]-ctrl[1]);
  return {x,y,a:Math.atan2(dy,dx)};
}
/** Delayed secondary-motion wave for capes, hair, banners and sails. Index 0 stays pinned at the root while later
 * points trail with quadratic amplitude and phase lag. */
export function clothTrail(pts,t,{wind=1,amp=18,freq=5.5,lag=1.6,dir=[0,1]}={}) {
  const n=Math.max(1,pts.length-1),len=Math.hypot(dir[0],dir[1])||1,nx=dir[0]/len,ny=dir[1]/len;
  return pts.map(([x,y],i)=>{
    const k=i/n,wave=Math.sin(t*freq-k*lag)*amp*wind*k*k;
    return [x+nx*wave,y+ny*wave];
  });
}
/** Tapered glowing anime/manga slash arc whipping from angle a0 to a1 around (cx, cy) as u runs 0..1.
 * Gives Castlevania/sakuga-style sword or starlight trails with additive bloom and a white-hot core. */
export function slashArc(c,T,cx,cy,r,a0,a1,u,{col='#4fc3ff',core='#ffffff',w=42,flat=1,glow=.85}={}) {
  u=clamp(u);if(u<=.01||u>=.99) return;
  const head=mix(a0,a1,ease(clamp(u/.72))),tail=mix(a0,a1,ease(clamp((u-.16)/.84)));
  const fade=clamp(1-(u-.62)/.38);if(fade<=.02||Math.abs(head-tail)<.02) return;
  const steps=18,outer=[],inner=[],mid=[];
  for(let i=0;i<=steps;i++){
    const f=i/steps,ang=mix(tail,head,f),taper=Math.sin(Math.PI*Math.pow(f,.7))*w*fade;
    const ox=cx+Math.cos(ang)*r,oy=cy+Math.sin(ang)*r*flat;
    const ix=cx+Math.cos(ang)*(r-taper),iy=cy+Math.sin(ang)*(r-taper)*flat;
    outer.push([ox,oy]);inner.unshift([ix,iy]);mid.push([cx+Math.cos(ang)*(r-taper*.42),cy+Math.sin(ang)*(r-taper*.42)*flat]);
  }
  const poly=[...outer,...inner];
  const d=`M${poly[0][0].toFixed(1)},${poly[0][1].toFixed(1)}${poly.slice(1).map(([x,y])=>`L${x.toFixed(1)},${y.toFixed(1)}`).join('')}Z`;
  c.save();
  c.globalAlpha*=fade;
  if(glow>0){
    c.save();c.globalCompositeOperation='lighter';c.shadowColor=col;c.shadowBlur=38*glow;
    c.fillStyle=col;c.fill(new Path2D(d));c.restore();
  }
  c.fillStyle=col;c.fill(new Path2D(d));
  T.ink(mid,Math.max(3,w*.26*fade),core,{dry:0});
  c.restore();
}
/** Maps scene progress u (0..1) directly to a story.txt sound/Impact percentage (0..100).
 * Example: `const hit = beatSync(u, 52, 0.35)` starts at 0 at 52% (dead-on `deep hit at 52%`) and reaches 1 after `span`. */
export function beatSync(u,pct,span=.32) {
  const start=clamp(pct/100);
  return clamp((u-start)/Math.max(1e-4,span));
}
