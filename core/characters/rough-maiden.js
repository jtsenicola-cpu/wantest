/* Reusable rough-brush cloaked heroine (Lúthien, Éowyn, Galadriel) with flowing clothTrail cloak & hair
 * and singing / stepping / sword-raised poses. */
import {INK,closed,tools,bough,supple,mix} from '../runtime/rough-brush.js';
import {noteFace} from '../runtime/figure-log.js';
import {clothTrail} from '../runtime/rough-moves.js';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const soft=q=>supple(supple(q));

/** Cloaked heroine (feet at 0,0, head near -560). pose: 'sing' | 'step' | 'sword'. */
export function maiden(c,{x=0,y=0,s=1,flip=1,t=0,nib=1,cloak='#1f355c',gown='#d8e4f0',hair='#12101a',skin='#e8dcd2',pose='sing',raise=.5,wind=1.2}={}) {
  const T=tools(c,nib),{fill,line,ink,inside}=T,r=clamp(raise);
  c.save();c.translate(x,y);c.scale(s*flip,s);
  const done=noteFace(c,'the maiden',[-45,-625,95,115],[[x,y],[r*100,wind*20]]);

  // Flowing cloak streaming behind via clothTrail
  const backEdge=clothTrail([[-25,-485],[-135,-415],[-195,-215],[-225,-15]],t,{wind:wind*1.3,amp:22,freq:4.5,lag:1.5,dir:[1,.2]});
  const cp=closed([...backEdge,[-45,10],[55,5],[65,-245],[35,-475]]);
  line(cp,10,INK);fill(cp,cloak);
  inside(cp,()=>{ink([[-55,-415],[-125,-215],[-165,-25]],6,'#4a70a8',{dry:.3});});

  // Flowing gown & graceful upright torso
  const dress=closed(soft([[-42,-485],[42,-485],[75,-185],[105,10],[-95,10],[-65,-185]]));
  line(dress,10,INK);fill(dress,gown);
  inside(dress,()=>{ink([[-15,-345],[-35,-125],[-45,0]],5,'#98acc4',{dry:.35});});

  // Raised arm (singing gesture, reaching step, or gleaming sword!)
  const sh=[28,-455],el=[95+35*r,-415-45*r],hd=[155+65*r,-455-95*r];
  const arm=bough(soft([[sh[0],sh[1],22],[el[0],el[1],18],[hd[0],hd[1],14]]));
  line(arm,8,INK);fill(arm,gown);
  if(pose==='sword'){
    const bl=closed([[hd[0],hd[1]-10],[hd[0]+245,hd[1]-185],[hd[0]+275,hd[1]-168],[hd[0]+14,hd[1]+8]]);
    line(bl,7,INK);fill(bl,'#e6f4ff');
  }

  // Head & flowing clothTrail hair locks
  const hairPts=clothTrail([[-18,-605],[-85,-525],[-125,-365],[-145,-215]],t,{wind:wind*1.4,amp:18,freq:5,lag:1.4,dir:[1,.1]});
  const hPoly=closed([...hairPts,[-45,-385],[18,-515],[35,-605]]);
  line(hPoly,9,INK);fill(hPoly,hair);
  const head=closed(soft([[-32,-608],[28,-612],[48,-562],[38,-508],[-8,-498],[-36,-535]]));
  line(head,8,INK);fill(head,skin);
  ink([[18,-562],[34,-560]],5,INK,{dry:0}); // calm eye
  done();c.restore();
}
