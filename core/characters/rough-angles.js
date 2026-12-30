/* Multi-angle reusable poses for LOTR / dark-fantasy shorts in the "rough brush" style:
 *   morgoth34        - asymmetric 3/4 turned Dark Lord (non-mirrored, 2 or 3 Silmarils, clear commanding arm)
 *   warriorOverhead  - straight-down bird's-eye warrior with shield, sword/spear and trailing cloak
 *   eyeCloseUp       - extreme close-up intense eye, furrowed brow and wind-whipped hair strands
 *   handGripCloseUp  - extreme close-up fingers & thumb curling onto a sword/spear hilt
 *   dragonOverhead   - straight-down bird's-eye soaring/plunging dragon with beating wings & whipping tail
 *   dragon34Head     - asymmetrical 3/4 close-up dragon head with curved scaled neck & wing-shoulder */
import {INK,closed,tools,bough,supple,mix,noise} from '../runtime/rough-brush.js';
import {noteFace,noteFist} from '../runtime/figure-log.js';
import {clothTrail} from '../runtime/rough-moves.js';
import {DRAGON} from './rough-dragon.js';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const soft=q=>supple(supple(q));
const shine=(c,x,y,r,col,a)=>{
  if(a<=0) return;
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');
  c.save();c.globalAlpha*=a;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
};

/** Asymmetric 3/4 turned Morgoth (feet at 0,0, crown at ~-1520). Facing right by default (flip:-1 for left). */
export function morgoth34(c,{x=0,y=0,s=1,flip=1,t=0,nib=1,raise=.55,wind=1,crown=true,silmarils=2,rim='#8fa3d8'}={}) {
  const T=tools(c,nib),{fill,line,ink,inside}=T,r=clamp(raise);
  c.save();c.translate(x,y);c.scale(s*flip,s);
  const done=noteFace(c,'Morgoth',[-56,-1405,134,250],[[x,y],[r*100,wind*20]]);

  // Asymmetric torn wing-cloak streaming back-left (zero mirrored symmetry!)
  const backEdge=clothTrail([[-65,-1180],[-250,-1280],[-430,-1020],[-480,-560],[-410,-40]],t,{wind:wind*1.3,amp:28,freq:3.2,lag:1.4,dir:[.8,.6]});
  const cloak=closed([...backEdge,[-120,40],[110,30],[160,-420],[140,-980],[45,-1140]]);
  line(cloak,14,INK);fill(cloak,'#13101a');
  inside(cloak,()=>{
    for(let i=0;i<4;i++) ink([[-80-i*65,-1060+i*60],[-190-i*70,-540],[-260-i*50,-40]],9,i%2?'#362f4a':'#252035',{dry:.35,k:i});
    ink(backEdge.slice(0,4),8,rim,{dry:.35});
  });

  // 3/4 angled iron-ribbed torso leaning slightly forward-right
  const torso=closed([[-95,-1120],[95,-1100],[135,-760],[195,40],[-185,50],[-130,-680]]);
  line(torso,13,INK);fill(torso,'#211c2b');
  inside(torso,()=>{
    for(let i=0;i<4;i++){
      const yy=-940+i*68;
      ink([[-60,yy+12],[30,yy-20],[110,yy-54]],9,'#a5b0d4',{dry:.25,k:i});
    }
    ink([[88,-1080],[126,-740],[170,-120]],8,rim,{dry:.35});
  });

  // Commanding outstretched right arm extending forward-right into open sky (tapered sleeve + curled dark hand)
  const sh=[95,-1035],el=[245+40*r,-925-85*r],wr=[395+95*r,-995-190*r];
  const arm=bough(soft([[sh[0],sh[1],54],[el[0],el[1],46],[wr[0],wr[1],38]]));
  line(arm,12,INK);fill(arm,'#292236');
  ink([[sh[0]+22,sh[1]-20],[el[0]+18,el[1]-22],[wr[0]+8,wr[1]-18]],6,rim,{dry:.35});
  // Burned commanding hand curled organically at the wrist (no detached peg fingers!)
  const hx=wr[0],hy=wr[1];
  noteFist(c,hx+24,hy,60);
  const palm=closed(soft([[hx-18,hy-16],[hx+38,hy-28],[hx+64,hy-6],[hx+48,hy+28],[hx-8,hy+24]]));
  line(palm,8,INK);fill(palm,'#2f2328');
  for(let i=0;i<4;i++){
    const fy=hy-22+i*14,fx=hx+48+(i===1||i===2?12:4);
    const fin=bough([[fx-6,fy,8],[fx+24,fy-10+i*4,6],[fx+44,fy+2+i*6,4.5]]);
    line(fin,6,INK);fill(fin,'#2a1f24');
  }
  const thumb=bough([[hx+10,hy-18,9],[hx+28,hy-46,7],[hx+46,hy-42,5]]);
  line(thumb,6,INK);fill(thumb,'#2a1f24');

  // 3/4 angled pale face + dark flowing hair + towering Iron Crown
  const hairBack=clothTrail([[-45,-1380],[-125,-1240],[-175,-980],[-215,-740]],t,{wind,amp:22,freq:4.0,lag:1.5,dir:[1,.2]});
  const hairPoly=closed([...hairBack,[-60,-1060],[30,-1180],[55,-1380]]);
  line(hairPoly,10,INK);fill(hairPoly,'#100c16');
  const face=closed(soft([[-46,-1395],[38,-1405],[74,-1340],[78,-1255],[58,-1180],[12,-1155],[-48,-1195],[-56,-1300]]));
  line(face,10,INK);fill(face,'#c6c8d4');
  inside(face,()=>{
    fill(closed([[-60,-1410],[-6,-1410],[-12,-1150],[-60,-1150]]),'#9194aa');
    ink([[48,-1320],[66,-1272],[50,-1260]],5,'#3c3a4f',{dry:0}); // 3/4 nose bridge
    ink([[18,-1218],[44,-1222],[64,-1212]],6,'#382f3f',{dry:0}); // stern mouth
    // Fierce glowing white eyes set in 3/4 perspective
    for(const [ex,ey,ew] of [[12,-1324,18],[54,-1322,13]]){
      shine(c,ex,ey,36,'rgba(200,230,255,.9)',.75);
      const eye=closed([[ex-ew,ey],[ex,ey-7],[ex+ew,ey],[ex,ey+6]]);
      line(eye,5,INK);fill(eye,'#f4f9ff');
      ink([[ex-ew-4,ey-14],[ex+ew+2,ey-6]],10,INK,{dry:0});
    }
  });
  if(crown){
    const cr=closed([[-64,-1370],[-76,-1435],[-48,-1515],[-24,-1440],[6,-1565],[34,-1440],[68,-1515],[82,-1420],[66,-1375],[12,-1395]]);
    line(cr,9,INK);fill(cr,'#2a2534');
    inside(cr,()=>{ink([[-62,-1386],[12,-1406],[68,-1388]],5,rim,{dry:.2});});
    const gems=[[-22,-1414,silmarils>=1],[46,-1412,silmarils>=2],[12,-1442,silmarils>=3]];
    for(const [gx,gy,lit] of gems){
      const d=closed([[gx,gy-13],[gx+10,gy-4],[gx+10,gy+5],[gx,gy+13],[gx-10,gy+5],[gx-10,gy-4]]);
      if(lit){shine(c,gx,gy,65,'rgba(214,236,255,.95)',.88);line(d,4,INK);fill(d,'#ffffff');}
      else{line(d,4,INK);fill(d,'#08070b');}
    }
  }
  done();c.restore();
}

/** True straight-down bird's-eye overhead warrior (head at 0,0, facing along angle `a` where 0 = right). */
export function warriorOverhead(c,{x=0,y=0,s=1,a=0,t=0,nib=1,cloak='#244b86',armor='#c4d2e0',hair='#dde7f2',shield=true,weapon='sword',swing=0,wind=1}={}) {
  const T=tools(c,nib),{fill,line,ink,inside}=T;
  c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
  const done=noteFace(c,'the warrior',[-44,-36,88,72],[[x,y],[a*100,swing*100]]);

  // Flowing cloak streaming behind the shoulders using delayed clothTrail
  const cTop=clothTrail([[-25,-48],[-95,-68],[-175,-55],[-245,-28]],t,{wind,amp:20,freq:6,lag:1.6,dir:[0,1]});
  const cBot=clothTrail([[-25,48],[-95,68],[-175,55],[-245,28]],t,{wind,amp:20,freq:6,lag:1.6,dir:[0,1]}).reverse();
  const cp=closed([...cTop,...cBot]);
  line(cp,9,INK);fill(cp,cloak);
  inside(cp,()=>{
    ink([[-35,-24],[-120,-30],[-205,-14]],5,'#152c52',{dry:.3});
    ink([[-35,20],[-125,28],[-210,12]],5,'#4b78b8',{dry:.3});
  });

  // Armored shoulders & pauldrons seen from directly above
  const sh=closed(soft([[-36,-76],[26,-84],[46,-36],[46,36],[26,84],[-36,76],[-52,0]]));
  line(sh,10,INK);fill(sh,armor);
  inside(sh,()=>{
    ink([[-22,-68],[22,-72],[34,-28]],6,'#ffffff',{dry:.25});
    ink([[-22,68],[22,72],[34,28]],6,'#7a8ea4',{dry:.25});
  });

  // Left arm + angled kite/round shield
  if(shield){
    const sd=closed(soft([[10,-72],[95,-118],[152,-88],[118,-36],[38,-48]]));
    line(sd,9,INK);fill(sd,'#1f3c6b');
    inside(sd,()=>{
      ink([[26,-70],[95,-106],[136,-82]],6,'#d8e6f5',{dry:.15});
      const gem=closed([[86,-86],[104,-78],[86,-70],[68,-78]]);
      fill(gem,'#52c8ff');
    });
  }

  // Right arm extending forward/sweeping with gleaming sword or spear
  const wa=.25-1.15*swing;
  c.save();c.translate(22,64);c.rotate(wa);
  const arm=bough([[0,0,22],[52,18,18],[96,12,14]]);
  line(arm,8,INK);fill(arm,armor);
  const len=weapon==='spear'?340:235;
  const blade=closed([[88,4],[88+len,-2],[88+len+38,10],[88+len,22],[88,18]]);
  line(blade,7,INK);fill(blade,'#e6f4ff');
  ink([[96,10],[88+len+18,10]],4,'#ffffff',{dry:0});
  c.restore();

  // Crown of head + wind-swept hair locks seen from straight above
  const head=closed(soft([[-36,-28],[12,-36],[40,-14],[40,14],[12,36],[-36,28],[-46,0]]));
  line(head,9,INK);fill(head,hair);
  const tail=clothTrail([[-36,0],[-86,-8],[-142,4]],t,{wind:wind*1.2,amp:14,freq:7,lag:1.8,dir:[0,1]});
  ink(tail,14,hair,{dry:.15});ink(tail,4,INK,{dry:.4});
  done();c.restore();
}

/** Extreme close-up of an intense anime/rough-brush eye & brow (0,0 = center of iris; ~520 wide). */
export function eyeCloseUp(c,{x=0,y=0,s=1,a=0,flip=1,t=0,nib=1,skin='#d4d0cc',iris='#4fa8e8',hair='#d8e2ee',brow=.65,narrow=.2,look=0,glow=.75}={}) {
  const T=tools(c,nib),{fill,line,ink,inside}=T,h=mix(56,28,clamp(narrow));
  c.save();c.translate(x,y);c.rotate(a);c.scale(s*flip,s);
  const done=noteFace(c,'the face',[-140,-100,280,180],[[brow*100,narrow*100],[look*100,t*10]]);

  // Surrounding skin plane with subtle cheekbone shadow & nose bridge
  const bg=closed([[-320,-220],[320,-220],[320,220],[-320,220]]);
  fill(bg,skin);
  fill(closed([[-320,-220],[-130,-220],[-165,220],[-320,220]]),'#9aa0ae'); // nose bridge shadow
  ink([[-155,-110],[-178,10],[-162,135]],8,'#565c6b',{dry:.25});

  // Sharp expressive almond eye
  const eye=closed(soft([[-115,18],[-48,-h],[46,-h*.88],[122,-8],[62,h*.72],[-38,h*.78],[-115,18]]));
  line(eye,11,INK);fill(eye,'#f4f7fb');
  inside(eye,()=>{
    const ix=look*34,iy=2,ir=38;
    if(glow>0) shine(c,ix,iy,74,iris,.55*glow);
    const id=closed(soft([[ix-ir,iy],[ix,iy-ir],[ix+ir,iy],[ix,iy+ir],[ix-ir,iy]]));
    line(id,6,INK);fill(id,iris);
    const pu=closed(soft([[ix-13,iy],[ix,iy-13],[ix+13,iy],[ix,iy+13],[ix-13,iy]]));
    fill(pu,INK);
    const hi=closed([[ix-18,iy-18],[ix-4,iy-18],[ix-4,iy-6],[ix-18,iy-6]]);
    fill(hi,'#ffffff');
    // Upper lid cast shadow across top of sclera & iris
    fill(closed([[-130,-80],[140,-80],[140,-h*.35],[-130,-h*.22]]),'rgba(22,28,42,.38)');
  });
  // Heavy upper lash line
  ink([[-122,18],[-52,-h-3],[48,-h*.9],[128,-10]],15,INK,{dry:0});

  // Furrowed intense eyebrow angling down toward the nose bridge
  const dip=38*clamp(brow);
  const br=closed(soft([[-155,-52+dip],[-55,-88+dip*.3],[65,-106-dip*.2],[168,-74],[152,-54],[58,-80-dip*.2],[-54,-62+dip*.3],[-144,-32+dip]]));
  line(br,8,INK);fill(br,hair);
  ink([[-170,-16+dip],[-152,-42+dip]],6,'#4b505e',{dry:.2}); // brow furrow crease

  // Wind-whipped foreground hair locks crossing the outer edge (clear of the iris!)
  const strand=clothTrail([[210,-220],[178,-60],[162,75],[192,220]],t,{wind:1.2,amp:16,freq:5,lag:1.4,dir:[1,0]});
  ink(strand,22,INK,{dry:0});ink(strand,14,hair,{dry:.15});
  done();c.restore();
}

/** Extreme close-up of a hand curling around a sword/spear hilt (0,0 = hilt center). grip 0=open, 1=tightly clenched. */
export function handGripCloseUp(c,{x=0,y=0,s=1,a=0,flip=1,t=0,nib=1,skin='#cfd4dc',sleeve='#243852',grip=.85,gem='#4fc3ff',blade='#e2f2ff'}={}) {
  const T=tools(c,nib),{fill,line,ink,inside}=T,g=clamp(grip);
  c.save();c.translate(x,y);c.rotate(a);c.scale(s*flip,s);
  noteFist(c,20,0,120);

  // Sword/spear hilt, crossguard with glowing gem, and blade extending left
  const bPoly=closed([[-420,-24],[-155,-30],[-155,30],[-420,24]]);
  line(bPoly,9,INK);fill(bPoly,blade);
  ink([[-410,0],[-160,0]],5,'#ffffff',{dry:0});
  const hilt=closed([[-155,-22],[180,-20],[180,20],[-155,22]]);
  line(hilt,8,INK);fill(hilt,'#1c2540');
  for(let i=-120;i<=140;i+=32) ink([[i,-20],[i+14,20]],4,'#3c4e7a',{dry:.15});
  const guard=closed([[-175,-95],[-132,-78],[-122,0],[-132,78],[-175,95],[-158,0]]);
  line(guard,9,INK);fill(guard,'#b8c6d6');
  const gemD=closed([[-168,0],[-148,-24],[-128,0],[-148,24]]);
  shine(c,-148,0,65,gem,.75);line(gemD,5,INK);fill(gemD,gem);

  // Organic curved forearm & armored vambrace entering from right seamlessly into the palm (heavier outer silhouette!)
  const arm=bough(soft([[440,-38,82],[295,-12,66],[190,6,54],[115,4,48]]));
  line(arm,14,INK);fill(arm,sleeve);
  ink([[415,-76],[285,-54],[190,-36],[135,-28]],7,'#9bb2cc',{dry:.25});
  const palm=closed(soft([[132,-46],[28,-58],[-58,-34],[-72,22],[18,56],[138,44]]));
  line(palm,13,INK);fill(palm,skin);

  // Four fanned, organically angled jointed fingers curling over the hilt (never parallel planks!)
  const fans=[[-52,-46,-.24,1.02],[-14,-52,-.08,1.08],[24,-50,.08,1.04],[60,-44,.22,.92]];
  for(const [fx,fy,ang,lenK] of fans){
    const curl=mix(-26,56,g),reach=mix(82,38,g)*lenK;
    const dx=Math.sin(ang)*reach,dy=-Math.cos(ang)*reach;
    const fPoly=bough(soft([[fx,fy,17],[fx+dx*.55,fy+dy*.55,15],[fx+dx*.25,fy+dy*.25+curl*.75,13],[fx-dx*.12,fy+curl+18,10.5]]));
    line(fPoly,9,INK);fill(fPoly,skin);
    ink([[fx+dx*.35-6,fy+dy*.35],[fx+dx*.35+8,fy+dy*.35+3]],3,'#5c6474',{dry:.15});
  }

  // Prominent thumb wrapping firmly across the front of the hilt and over the fingers!
  const ty=mix(62,4,g);
  const th=bough(soft([[82,42,25],[18,58,22],[-44,ty+18,18],[-86,ty-4,14]]));
  line(th,10,INK);fill(th,skin);
  ink([[32,42],[-34,ty+6]],4.5,'#ffffff',{dry:.25});
  c.restore();
}

/** True straight-down bird's-eye soaring/plunging dragon (head at 0,-180 pointing UP when a=0; f=-1..1 wing flap). */
export function dragonOverhead(c,{x=0,y=0,s=1,a=0,t=0,nib=1,f=0,col='black',open=.5}={}) {
  const D=DRAGON[col]??DRAGON.black,T=tools(c,nib),{fill,line,ink,inside}=T,E=D.edge;
  c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
  const done=noteFace(c,'the dragon',[-48,-305,96,155],[[x,y],[f*100,open*100]]);

  // Wide asymmetric scalloped bat-wings beating with f
  const span=mix(340,460,(f+1)/2),sweep=mix(140,-45,(f+1)/2);
  for(const m of [-1,1]){
    const w=closed(soft([
      [m*32,-70],[m*(185+35*f),-145+sweep*.4],[m*span,-65+sweep],
      [m*(span*.82),115+sweep*.7],[m*(span*.56),68+sweep*.4],
      [m*(span*.38),135+sweep*.3],[m*48,82]
    ]));
    line(w,12,E);fill(w,D.wing);
    inside(w,()=>{
      ink([[m*36,-66],[m*(185+35*f),-135+sweep*.4],[m*(span*.94),-55+sweep]],10,D.skin,{dry:.25});
      ink([[m*(175+30*f),-120+sweep*.4],[m*(span*.78),98+sweep*.7]],7,E,{dry:.2});
      ink([[m*(165+25*f),-105+sweep*.4],[m*(span*.38),122+sweep*.3]],6,E,{dry:.2});
    });
  }

  // Whipping tail trailing behind with delayed wave
  const tailPts=clothTrail([[0,115],[0,230],[0,350],[0,475]],t,{wind:1.2,amp:58,freq:4.8,lag:1.7,dir:[1,0]});
  const tail=bough(tailPts.map(([tx,ty],i)=>[tx,ty,mix(46,7,i/3)]));
  line(tail,11,E);fill(tail,D.skin);

  // Armored torso, ridged spine, neck & horned dragon head pointing forward (-y)
  const body=closed(soft([[-58,-85],[-48,95],[0,145],[48,95],[58,-85],[24,-155],[-24,-155]]));
  line(body,12,E);fill(body,D.skin);
  for(let yy=-130;yy<=120;yy+=34) ink([[0,yy-10],[0,yy+12]],9,D.fire,{dry:.15});
  const head=closed(soft([[-36,-150],[-44,-225],[0,-305-20*open],[44,-225],[36,-150]]));
  line(head,11,E);fill(head,D.skin);
  // Swept horns & fiery eyes
  for(const m of [-1,1]){
    const horn=bough([[m*28,-168,11],[m*68,-118,8],[m*94,-64,3]]);
    line(horn,7,E);fill(horn,D.horn);
    fill(closed([[m*20,-228],[m*34,-216],[m*22,-206]]),D.eye);
  }
  if(open>.25) shine(c,0,-295,62,D.fire,.75*open);
  done();c.restore();
}

/** Asymmetrical 3/4 close-up dragon head with curved scaled neck & sweeping wing-shoulder (replaces mirrored mask). */
export function dragon34Head(c,{x=0,y=0,s=1,a=0,flip=1,t=0,nib=1,open=.6,fire=.7,col='black'}={}) {
  const D=DRAGON[col]??DRAGON.black,T=tools(c,nib),{fill,line,ink,inside}=T,E=D.edge,J=95*clamp(open);
  c.save();c.translate(x,y);c.rotate(a);c.scale(s*flip,s);
  const done=noteFace(c,'the dragon',[-250,-125,350,235+J],[[x,y],[open*100,fire*100]]);

  // Sweeping background wing-shoulder arching up-right
  const wing=closed(soft([[55,-40],[245,-310],[475,-180],[390,140],[150,240]]));
  line(wing,14,E);fill(wing,D.wing);
  inside(wing,()=>{ink([[75,-35],[240,-285],[445,-165]],11,D.skin,{dry:.25});});

  // Curved thick scaled neck running down-right
  const neck=closed(soft([[-35,45],[95,-75],[285,85],[355,340],[115,395],[-10,185]]));
  line(neck,14,E);fill(neck,D.skin);
  inside(neck,()=>{
    for(let i=0;i<4;i++) ink([[20+i*35,55+i*65],[135+i*32,75+i*65],[225+i*25,35+i*65]],8,E,{dry:.25,k:i});
  });

  // Open lower jaw + fiery maw
  const jaw=closed(soft([[-25,28],[-195,55+J],[-245,35+J],[-185,115+J],[15,105+J*.5],[75,45]]));
  line(jaw,12,E);fill(jaw,D.skin);
  if(fire>.1){
    shine(c,-135,38+J*.4,155,D.fire,.8*fire);
    const maw=closed([[-18,16],[-195,28+J*.75],[-165,68+J*.85],[10,55+J*.35]]);
    fill(maw,D.fire);
  }

  // Asymmetric 3/4 upper skull & snout pointing left (-x)
  const skull=closed(soft([[85,-95],[-25,-128],[-155,-72],[-265,-16],[-235,32],[-95,26],[55,18],[115,-35]]));
  line(skull,13,E);fill(skull,D.skin);
  inside(skull,()=>{
    ink([[-235,-10],[-115,-48],[45,-80]],8,D.fire,{dry:.45});
  });
  // Swept horns, glowing slit eye & jagged teeth
  for(const [hy,hs] of [[-110,1],[-75,.72]]){
    const h=bough([[45,hy,18*hs],[165,hy-95*hs,12*hs],[275,hy-125*hs,4*hs]]);
    line(h,9,E);fill(h,D.horn);
  }
  shine(c,-78,-42,58,D.glow,.85);
  const eye=closed([[-118,-36],[-78,-62],[-38,-38],[-78,-22]]);
  line(eye,6,E);fill(eye,D.eye);
  fill(closed([[-82,-54],[-74,-54],[-76,-28],[-80,-28]]),E);
  for(let i=0;i<4;i++){
    const tx=-225+i*42,ty=24-i*2;
    const f1=closed([[tx,ty],[tx+10,ty+30],[tx+20,ty]]);
    line(f1,4,E);fill(f1,'#f2ebd6');
  }
  done();c.restore();
}
