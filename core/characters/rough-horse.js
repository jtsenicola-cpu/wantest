/* Reusable rough-brush warhorse (Rochallor, Shadowfax, Snowmane) in two camera angles:
 *   horseSide  - galloping or rearing 3/4 side profile with jointed legs, hooves, and billowing clothTrail mane & tail
 *   horseFront - charging 3/4 front approach foreshortened toward the viewer */
import {INK,closed,tools,bough,supple,mix} from '../runtime/rough-brush.js';
import {noteFace} from '../runtime/figure-log.js';
import {clothTrail} from '../runtime/rough-moves.js';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const soft=q=>supple(supple(q));

/** Galloping/rearing warhorse in side profile (hooves near y=0, back saddle near y=-220). */
export function horseSide(c,{x=0,y=0,s=1,flip=1,t=0,nib=1,coat='#dce6f2',shade='#9fb2c8',mane='#b8d4f0',gallop=1,rear=0}={}) {
  const T=tools(c,nib),{fill,line,ink,inside}=T;
  const g=Math.sin(t*11)*gallop,g2=Math.cos(t*11)*gallop,r=clamp(rear);
  c.save();c.translate(x,y-Math.abs(g)*18);c.rotate(-0.42*r);c.scale(s*flip,s);
  const done=noteFace(c,'the horse',[195,-395,125,125],[[x,y],[g*50,r*100]]);

  // Billowing tail via clothTrail
  const tailPts=clothTrail([[-190,-195],[-285,-175],[-365,-118],[-425,-85]],t,{wind:1.4+gallop,amp:24,freq:6.5,lag:1.5,dir:[0,1]});
  const tail=bough(tailPts.map(([tx,ty],i)=>[tx,ty,mix(24,5,i/3)]));
  line(tail,10,INK);fill(tail,mane);

  // Far-side jointed legs (darker shade for depth)
  const leg=(hipX,hipY,ph,back,col)=>{
    const sw=ph*115*(1-.4*r),lift=Math.max(0,ph)*68+r*(back?0:95);
    const kx=hipX+sw*.52,ky=hipY+78-lift*.45,fx=hipX+sw,fy=-lift;
    const p=bough(soft([[hipX,hipY,24],[kx,ky,16],[fx,fy,11]]));
    line(p,9,INK);fill(p,col);
    const hoof=closed([[fx-14,fy],[fx+18,fy],[fx+22,fy+16],[fx-12,fy+16]]);
    line(hoof,6,INK);fill(hoof,'#242834');
  };
  leg(-130,-145,-g,true,shade);
  leg(135,-150,-g2,false,shade);

  // Muscular horse barrel, hindquarters, arched neck & sculpted head
  const body=closed(soft([
    [-205,-195],[-145,-255],[-25,-238],[125,-250],[195,-365],[248,-395],
    [318,-335],[288,-282],[212,-275],[188,-165],[125,-118],[-125,-122],[-198,-152]
  ]));
  line(body,13,INK);fill(body,coat);
  inside(body,()=>{
    fill(closed([[-210,-155],[-125,-122],[125,-118],[195,-170],[170,-195],[45,-165],[-145,-180]]),shade);
    ink([[125,-245],[195,-355],[242,-385]],7,'#ffffff',{dry:.25});
    ink([[255,-342],[275,-336]],7,INK,{dry:0}); // fierce eye
  });

  // Flowing mane along arched neck
  const manePts=clothTrail([[222,-375],[172,-325],[126,-272],[88,-242]],t,{wind:1.2+gallop,amp:14,freq:7.5,lag:1.3,dir:[0,1]});
  ink(manePts,24,INK,{dry:0});ink(manePts,16,mane,{dry:.2});

  // Near-side jointed legs (brighter coat)
  leg(-155,-145,g,true,coat);
  leg(155,-150,g2,false,coat);

  done();c.restore();
}

/** Charging 3/4 front approach warhorse (hooves near y=0, chest/head foreshortened toward camera). */
export function horseFront(c,{x=0,y=0,s=1,flip=1,t=0,nib=1,coat='#dce6f2',shade='#9fb2c8',mane='#b8d4f0',gallop=1}={}) {
  const T=tools(c,nib),{fill,line,ink,inside}=T,g=Math.sin(t*11)*gallop;
  c.save();c.translate(x,y-Math.abs(g)*16);c.scale(s*flip,s);
  const done=noteFace(c,'the horse',[-65,-410,130,150],[[x,y],[g*50,0]]);

  // Foreshortened barrel & broad muscular chest
  const body=closed(soft([[-115,-225],[-95,-125],[0,-95],[105,-130],[120,-245],[65,-315],[-65,-315]]));
  line(body,13,INK);fill(body,coat);
  inside(body,()=>{fill(closed([[20,-310],[125,-245],[110,-125],[15,-100]]),shade);});

  // Reaching front legs kicking toward the viewer
  for(const [m,ph] of [[-1,g],[1,-g]]){
    const lift=Math.max(0,ph)*75;
    const p=bough(soft([[m*65,-145,24],[m*78,-65-lift*.5,18],[m*58,12-lift,13]]));
    line(p,9,INK);fill(p,m>0?shade:coat);
    const hoof=closed([[m*58-16,12-lift],[m*58+16,12-lift],[m*58+18,30-lift],[m*58-18,30-lift]]);
    line(hoof,6,INK);fill(hoof,'#242834');
  }

  // Foreshortened noble head & streaming mane
  const manePts=clothTrail([[-25,-395],[-95,-355],[-145,-285]],t,{wind:1.5,amp:18,freq:7,lag:1.4,dir:[0,1]});
  ink(manePts,24,INK,{dry:0});ink(manePts,16,mane,{dry:.2});
  const head=closed(soft([[-48,-395],[48,-395],[62,-320],[32,-235],[-32,-235],[-62,-320]]));
  line(head,11,INK);fill(head,coat);
  for(const m of [-1,1]) fill(closed([[m*32,-345],[m*48,-335],[m*34,-325]]),INK);
  done();c.restore();
}
