/* Reusable rough-brush giant wolf (Carcharoth, Huan, Wargs) in two camera angles:
 *   wolfSide - prowling/lunging giant wolf with shaggy ruff, bent legs, snarling fangs & glowing eye
 *   wolfJaws - extreme close-up snapping wolf jaws with jagged white fangs & glowing throat */
import {INK,closed,tools,bough,supple,mix} from '../runtime/rough-brush.js';
import {noteFace} from '../runtime/figure-log.js';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const soft=q=>supple(supple(q));
const shine=(c,x,y,r,col,a)=>{
  if(a<=0) return;
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');
  c.save();c.globalAlpha*=a;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
};

/** Prowling/lunging giant wolf facing left by default (flip:-1 for right). Feet near y=0, head near (-220,-220). */
export function wolfSide(c,{x=0,y=0,s=1,flip=1,t=0,nib=1,fur='#181218',ruff='#2f2228',eye='#ff5820',open=.6,lunge=0}={}) {
  const T=tools(c,nib),{fill,line,ink,inside}=T,J=65*clamp(open),L=clamp(lunge);
  c.save();c.translate(x,y);c.scale(s*flip,s);
  const done=noteFace(c,'the wolf',[-315,-315,180,170+J],[[x,y],[open*100,L*100]]);

  // Shaggy tail & far legs
  const tail=bough(soft([[195,-165],[295,-215],[375,-155]]));
  line(tail,10,INK);fill(tail,fur);
  for(const [lx,sw] of [[155,-45*L],[-115,-85*L]]){
    const lg=bough(soft([[lx,-145,26],[lx+sw*.5,-65,18],[lx+sw,0,13]]));
    line(lg,9,INK);fill(lg,'#0e0a0f');
  }

  // Arched shaggy wolf torso & heavy shoulder ruff
  const body=closed(soft([[-165,-245],[-45,-285],[125,-235],[215,-165],[175,-95],[-135,-105]]));
  line(body,14,INK);fill(body,fur);
  inside(body,()=>{
    ink([[-145,-225],[-45,-255],[85,-215]],11,ruff,{dry:.35});
  });

  // Near muscular bent legs
  for(const [lx,sw] of [[125,35*L],[-135,-115*L]]){
    const lg=bough(soft([[lx,-145,28],[lx+sw*.5,-65,20],[lx+sw,0,14]]));
    line(lg,10,INK);fill(lg,fur);
  }

  // Open lower jaw + fiery inner maw
  const jaw=closed(soft([[-145,-195],[-285,-170+J],[-265,-125+J],[-125,-145+J*.4]]));
  line(jaw,11,INK);fill(jaw,'#120c12');
  fill(closed([[-145,-198],[-275,-178+J*.75],[-245,-148+J*.8],[-135,-168+J*.35]]),'#b82414');

  // Snarling wolf upper snout, pointed ears & burning eye
  const head=closed(soft([[-95,-275],[-55,-365],[-135,-305],[-225,-285],[-315,-215],[-295,-175],[-145,-185]]));
  line(head,13,INK);fill(head,fur);
  shine(c,-195,-235,58,eye,.9);
  fill(closed([[-225,-235],[-195,-252],[-168,-235],[-195,-222]]),eye);
  for(let i=0;i<3;i++){
    const fx=-285+i*36;
    fill(closed([[fx,-180],[fx+9,-150],[fx+18,-180]]),'#f4edd8');
  }
  done();c.restore();
}

/** Extreme close-up snapping wolf jaws (0,0 = bite center; gap 0=shut, 1=wide open). */
export function wolfJaws(c,{x=0,y=0,s=1,flip=1,t=0,nib=1,fur='#181118',eye='#ff5820',gap=.7,glowCol=null}={}) {
  const T=tools(c,nib),{fill,line}=T,g=clamp(gap),jawY=mix(8,215,g);
  c.save();c.translate(x,y);c.scale(s*flip,s);
  const done=noteFace(c,'the wolf',[-120,-340,420,520],[[x,y],[g*100,0]]);

  if(glowCol) shine(c,45,0,420,glowCol,.88);

  const up=closed(soft([[520,-380],[320,-480],[240,-350],[75,-285-jawY*.4],[-115,-65-jawY],[-85,-5-jawY],[260,-15-jawY*.4],[520,-65]]));
  line(up,15,INK);fill(up,fur);
  shine(c,95,-205-jawY*.3,85,eye,.95);
  fill(closed([[55,-205-jawY*.3],[95,-230-jawY*.3],[135,-205-jawY*.3],[95,-185-jawY*.3]]),eye);
  for(let i=0;i<4;i++){
    const fx=-70+i*52,fy=-10-jawY;
    const f=closed([[fx,fy],[fx+14,fy+58],[fx+28,fy]]);
    line(f,5,INK);fill(f,'#f4edd8');
  }

  const lo=closed(soft([[520,380],[140,320+jawY*.4],[-95,65+jawY],[-70,15+jawY],[280,30+jawY*.4],[520,95]]));
  line(lo,15,INK);fill(lo,'#140e14');
  for(let i=0;i<3;i++){
    const fx=-45+i*56,fy=25+jawY;
    const f=closed([[fx,fy],[fx+14,fy-52],[fx+28,fy]]);
    line(f,5,INK);fill(f,'#f4edd8');
  }
  done();c.restore();
}
