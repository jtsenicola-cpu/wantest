/* Reusable rough-brush Balrog (demon of shadow and flame) in two camera angles:
 *   balrog     - asymmetric towering shadow-and-flame demon with ragged bat-wings, curved horns & whip-arm
 *   balrogFace - extreme close-up roaring horned head with molten eyes & furnace jaws */
import {INK,closed,tools,bough,supple,mix} from '../runtime/rough-brush.js';
import {noteFace,noteFist} from '../runtime/figure-log.js';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const soft=q=>supple(supple(q));
const shine=(c,x,y,r,col,a)=>{
  if(a<=0) return;
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');
  c.save();c.globalAlpha*=a;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
};

/** Asymmetric towering Balrog (feet at 0,0, crown of horns near -560). whip 0..1 raises the fiery whip-arm. */
export function balrog(c,{x=0,y=0,s=1,flip=1,t=0,nib=1,whip=.6,flare=.8,lean=.12}={}) {
  const T=tools(c,nib),{fill,line,ink,inside}=T,w=clamp(whip),fl=clamp(flare);
  c.save();c.translate(x,y);c.transform(s*flip,0,lean*s,s,0,0);
  const done=noteFace(c,'the Balrog',[-75,-510,150,120],[[x,y],[w*100,fl*100]]);

  shine(c,0,-320,380,'#ff6a1c',.75*fl);

  // Ragged asymmetric shadow-and-flame wings
  const wings=closed(soft([
    [-35,-365],[-345,-615],[-410,-420],[-275,-215],[-125,-165],
    [95,-195],[245,-455],[315,-320],[185,-185],[45,-345]
  ]));
  line(wings,14,INK);fill(wings,'#140b11');
  inside(wings,()=>{
    ink([[-335,-585],[-135,-345],[35,-275],[225,-425]],13,'#ff7a24',{dry:.35});
    ink([[-365,-415],[-225,-255]],9,'#ffbe55',{dry:.4});
  });

  // Muscular dark legs & torso with glowing inner furnace cracks
  const body=closed(soft([
    [-105,0],[-125,-185],[-135,-375],[-55,-475],[65,-465],[135,-355],[115,-175],[95,0],
    [35,0],[15,-145],[-25,-145],[-45,0]
  ]));
  line(body,14,INK);fill(body,'#11090e');
  inside(body,()=>{
    ink([[-75,-355],[0,-265],[75,-345]],11,'#ff9436',{dry:.25});
    ink([[-35,-245],[15,-185],[-15,-115]],8,'#ff621c',{dry:.3});
  });

  // Raised muscular whip-arm gripping fiery whip handle!
  const sh=[105,-345],el=[215+35*w,-395-65*w],hd=[275+75*w,-465-115*w];
  const arm=bough(soft([[sh[0],sh[1],42],[el[0],el[1],34],[hd[0],hd[1],26]]));
  line(arm,12,INK);fill(arm,'#180d13');
  noteFist(c,hd[0],hd[1],45);
  ink([[hd[0],hd[1]],[hd[0]+65,hd[1]-65]],14,'#ff8c28',{dry:0});
  ink([[hd[0],hd[1]],[hd[0]+65,hd[1]-65]],6,'#ffffff',{dry:0});

  // Swept curved demon horns, blazing molten eyes & roaring furnace mouth
  for(const [m,k] of [[-1,1.05],[1,.92]]){
    const h=bough([[m*42,-465,16],[m*105*k,-555*k,11],[m*155*k,-510*k,4]]);
    line(h,9,INK);fill(h,'#24161b');
    fill(closed([[m*20,-430],[m*46,-420],[m*24,-408]]),'#ffe680');
  }
  fill(closed([[-32,-388],[32,-388],[24,-358],[-24,-358]]),'#ff7820');
  done();c.restore();
}

/** Extreme close-up roaring horned Balrog head (0,0 = between eyes). */
export function balrogFace(c,{x=0,y=0,s=1,a=0,t=0,nib=1,roar=.7,flare=.9}={}) {
  const T=tools(c,nib),{fill,line,ink,inside}=T,r=clamp(roar),J=85*r;
  c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
  const done=noteFace(c,'the Balrog',[-120,-120,240,240+J],[[x,y],[r*100,flare*100]]);
  shine(c,0,20,280,'#ff6a1c',.8*flare);
  for(const m of [-1,1]){
    const h=bough([[m*75,-95,32],[m*195,-215,22],[m*295,-145,8]]);
    line(h,12,INK);fill(h,'#211418');
  }
  const skull=closed(soft([[-115,-85],[0,-135],[115,-85],[125,45],[75,145+J],[-75,145+J],[-125,45]]));
  line(skull,14,INK);fill(skull,'#120a0f');
  inside(skull,()=>{
    for(const m of [-1,1]){
      shine(c,m*52,-12,68,'#ff9830',.9);
      fill(closed([[m*20,-12],[m*84,-28],[m*72,8],[m*22,4]]),'#fff2a0');
    }
    const maw=closed(soft([[-62,58],[0,42],[62,58],[48,118+J],[-48,118+J]]));
    fill(maw,'#ff7a20');
    fill(closed([[-38,72],[38,72],[28,108+J*.7],[-28,108+J*.7]]),'#fff0a8');
  });
  done();c.restore();
}
