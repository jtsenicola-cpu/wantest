/* Hybrid painted-plate & anime keyframe compositor for Canvas 2D and 3D diorama scenes.
 * Lets a scene load high-res painted matte backgrounds or AI/hand-drawn character plates deterministically,
 * then animate camera moves, 2.5D parallax, glowing VFX, impact frames and captions on top. */
const cache=new Map(),pending=[];

/** Preload an image plate by URL (pass `new URL('./bg.png', import.meta.url).href` for project-local assets).
 * Returns a handle `{ url, img, ready, promise }` that `drawPlate` and `diorama`'s `add.plate` accept. */
export function loadPlate(url) {
  const key=String(url);
  if(cache.has(key)) return cache.get(key);
  const handle={url:key,img:null,ready:false,error:null,promise:null};
  if(typeof Image==='undefined'){handle.promise=Promise.resolve(handle);cache.set(key,handle);return handle;}
  const img=new Image();
  img.crossOrigin='anonymous';
  handle.img=img;
  handle.promise=new Promise(resolve=>{
    img.onload=()=>{handle.ready=true;resolve(handle);};
    img.onerror=err=>{handle.error=err||new Error(`Failed to load plate: ${key}`);resolve(handle);};
    img.src=key;
  });
  pending.push(handle.promise);
  cache.set(key,handle);
  return handle;
}

/** Wait for every plate registered via `loadPlate()` to finish decoding before frame 0 capture. */
export async function waitPlates() {
  if(!pending.length) return;
  await Promise.all(pending.splice(0,pending.length));
}

/** Draw a loaded image plate in Canvas 2D with optional cover sizing, transform, color-grade tint and dark vignette. */
export function drawPlate(c,plate,{x=540,y=960,w=null,h=null,scale=1,a=0,flip=1,alpha=1,anchor=[.5,.5],tint=null,tintAlpha=.22,blend='source-over',vignette=0}={}) {
  const img=plate?.img??plate;
  if(!img||!(img.naturalWidth||img.width)) return false;
  const nw=img.naturalWidth||img.width,nh=img.naturalHeight||img.height;
  const dw=w??(h?h*(nw/nh):nw),dh=h??(w?w*(nh/nw):nh);
  const ox=-dw*anchor[0],oy=-dh*anchor[1];
  c.save();
  c.globalAlpha*=alpha;
  c.globalCompositeOperation=blend;
  c.translate(x,y);
  c.rotate(a);
  c.scale(scale*flip,scale);
  c.imageSmoothingQuality='high';
  c.drawImage(img,ox,oy,dw,dh);
  if(tint&&tintAlpha>0){
    c.save();
    c.globalAlpha=tintAlpha;
    c.fillStyle=tint;
    c.fillRect(ox,oy,dw,dh);
    c.restore();
  }
  if(vignette>0){
    const r=Math.hypot(dw,dh)*.55,g=c.createRadialGradient(ox+dw/2,oy+dh/2,r*.32,ox+dw/2,oy+dh/2,r);
    g.addColorStop(0,'rgba(0,0,0,0)');
    g.addColorStop(1,`rgba(6,5,10,${Math.min(1,vignette)})`);
    c.fillStyle=g;
    c.fillRect(ox,oy,dw,dh);
  }
  c.restore();
  return true;
}

const chromaCache=new Map();
/** Key out a flat chroma-green (#00FF00) background from an AI/hand-drawn character plate with smooth edge feathering
 * and green-spill suppression (cached once per plate!), then draw it via drawPlate. */
/** Get or build the cached chroma-keyed offscreen canvas for a character plate (so waveMeshPlate can animate it!). */
export function getChromaCanvas(plate,{threshold=26,feather=32,despill=1,grade=null}={}) {
  const img=plate?.img??plate;
  if(!img||!(img.naturalWidth||img.width)) return null;
  const gKey=grade?grade.join(','):'';
  const key=`${plate?.url??'img'}|${threshold}|${feather}|${despill}|${gKey}`;
  let cv=chromaCache.get(key);
  if(!cv&&typeof document!=='undefined'){
    const nw=img.naturalWidth||img.width,nh=img.naturalHeight||img.height;
    cv=document.createElement('canvas');cv.width=nw;cv.height=nh;
    const g=cv.getContext('2d',{willReadFrequently:true});
    g.drawImage(img,0,0,nw,nh);
    const id=g.getImageData(0,0,nw,nh),d=id.data;
    const [grR,grG,grB]=grade??[1,1,1];
    for(let i=0;i<d.length;i+=4){
      let r=d[i],gr=d[i+1],b=d[i+2];
      const maxRB=Math.max(r,b),excess=gr-maxRB;
      if(excess>threshold){
        const k=Math.min(1,(excess-threshold)/Math.max(1,feather));
        d[i+3]=Math.round(d[i+3]*(1-k));
      }
      if(excess>4&&despill>0){
        gr=Math.max(0,Math.round(gr-excess*despill));
        if(d[i+3]<240){r=Math.round(r*.88);gr=Math.round(gr*.84);b=Math.round(b*.92);}
      }
      if(grade){
        r=Math.min(255,Math.round(r*grR));
        gr=Math.min(255,Math.round(gr*grG));
        b=Math.min(255,Math.round(b*grB));
      }
      d[i]=r;d[i+1]=gr;d[i+2]=b;
    }
    g.putImageData(id,0,0);
    chromaCache.set(key,cv);
  }
  return cv??img;
}

export function chromaPlate(c,plate,{x=540,y=960,w=null,h=null,scale=1,a=0,flip=1,alpha=1,anchor=[.5,1],threshold=26,feather=32,despill=1,grade=null}={}) {
  const cv=getChromaCanvas(plate,{threshold,feather,despill,grade});
  if(!cv) return false;
  return drawPlate(c,cv,{x,y,w,h,scale,a,flip,alpha,anchor});
}

/** Deterministic anime stepped-frame selector: maps normalized progress u in [0,1] to frame index 0..count-1.
 * Pass `timings` (e.g. [0, 0.24, 0.36, 0.46, 0.60, 0.80]) for authentic anime anticipation holds & fast snaps. */
export function animeStepIndex(u,count,timings=null) {
  const n=Math.max(1,count|0),cu=Math.max(0,Math.min(1,u));
  if(Array.isArray(timings)&&timings.length>=n){
    let idx=0;
    for(let i=0;i<n;i++){if(cu>=timings[i]) idx=i;}
    return idx;
  }
  return Math.min(n-1,Math.floor(cu*n));
}

const sheetCache=new Map();
/** Automated multi-frame anime sprite-sheet compositor (`cols x rows` sequential poses on #00FF00 chroma green).
 * Keys out chroma green once with zero-halo despill, auto-slices each row along true transparent valleys (so wide
 * lunges & extended sword tips never clip across uniform grid lines!), auto-detects each frame's foot baseline so the
 * character never floats or jitters, and plays frames deterministically via `u` + optional anime `timings`. */
export function chromaSpriteSheet(c,plate,{
  x=540,y=960,w=null,h=null,scale=1,a=0,flip=1,alpha=1,anchor=[.5,1],
  cols=3,rows=2,count=cols*rows,order=null,u=0,frame=null,timings=null,
  threshold=26,feather=32,despill=1,grade=null,alignY='foot',alignX='center',padCrop=2
}={}) {
  const img=plate?.img??plate;
  if(!img||!(img.naturalWidth||img.width)) return false;
  const gKey=grade?grade.join(','):'';
  const key=`${plate?.url??'sheet'}|${cols}x${rows}|${threshold}|${feather}|${despill}|${gKey}|${padCrop}`;
  let sheet=sheetCache.get(key);
  if(!sheet&&typeof document!=='undefined'){
    const nw=img.naturalWidth||img.width,nh=img.naturalHeight||img.height;
    const full=document.createElement('canvas');full.width=nw;full.height=nh;
    const fg=full.getContext('2d',{willReadFrequently:true});
    fg.drawImage(img,0,0,nw,nh);
    const fid=fg.getImageData(0,0,nw,nh),fd=fid.data;
    const [grR,grG,grB]=grade??[1,1,1];
    // 1. Chroma-key & despill the entire sheet once
    for(let i=0;i<fd.length;i+=4){
      let r0=fd[i],g0=fd[i+1],b0=fd[i+2];
      const maxRB=Math.max(r0,b0),excess=g0-maxRB;
      if(excess>threshold){
        const k=Math.min(1,(excess-threshold)/Math.max(1,feather));
        fd[i+3]=Math.round(fd[i+3]*(1-k));
      }
      if(excess>4&&despill>0){
        g0=Math.max(0,Math.round(g0-excess*despill));
        if(fd[i+3]<240){r0=Math.round(r0*.88);g0=Math.round(g0*.84);b0=Math.round(b0*.92);}
      }
      if(grade){
        r0=Math.min(255,Math.round(r0*grR));
        g0=Math.min(255,Math.round(g0*grG));
        b0=Math.min(255,Math.round(b0*grB));
      }
      fd[i]=r0;fd[i+1]=g0;fd[i+2]=b0;
    }
    fg.putImageData(fid,0,0);

    // 2. Find clean horizontal row cuts along lowest-opacity valleys near expected row boundaries
    const rowCuts=[0];
    for(let r=1;r<rows;r++){
      const target=Math.round((r*nh)/rows),span=Math.round((nh/rows)*0.22);
      let bestY=target,bestScore=Infinity;
      for(let y0=Math.max(1,target-span);y0<=Math.min(nh-2,target+span);y0++){
        let cnt=0;
        for(let x0=0;x0<nw;x0+=2){if(fd[(y0*nw+x0)*4+3]>40) cnt++;}
        if(cnt<bestScore||(cnt===bestScore&&Math.abs(y0-target)<Math.abs(bestY-target))){bestScore=cnt;bestY=y0;}
      }
      rowCuts.push(bestY);
    }
    rowCuts.push(nh);

    // 3. Within each row, find clean vertical column cuts along lowest-opacity valleys (prevents clipping wide swords!)
    const frames=[];
    for(let r=0;r<rows;r++){
      const yA=rowCuts[r],yB=rowCuts[r+1],rh=Math.max(1,yB-yA);
      const colCuts=[0];
      for(let col=1;col<cols;col++){
        const target=Math.round((col*nw)/cols),span=Math.round((nw/cols)*0.28);
        let bestX=target,bestScore=Infinity;
        for(let x0=Math.max(1,target-span);x0<=Math.min(nw-2,target+span);x0++){
          let cnt=0;
          for(let y0=yA;y0<yB;y0+=2){if(fd[(y0*nw+x0)*4+3]>40) cnt++;}
          if(cnt<bestScore||(cnt===bestScore&&Math.abs(x0-target)<Math.abs(bestX-target))){bestScore=cnt;bestX=x0;}
        }
        colCuts.push(bestX);
      }
      colCuts.push(nw);

      for(let col=0;col<cols;col++){
        const xA=colCuts[col]+padCrop,xB=colCuts[col+1]-padCrop;
        const cw=Math.max(1,xB-xA),ch=Math.max(1,rh-padCrop*2);
        const cv=document.createElement('canvas');cv.width=cw;cv.height=ch;
        const g=cv.getContext('2d');
        g.drawImage(full,xA,yA+padCrop,cw,ch,0,0,cw,ch);
        // Compute tight alpha bounds for foot-grounding & horizontal center alignment
        let minX=cw,maxX=0,minY=ch,maxY=0,found=false;
        for(let py=0;py<ch;py++){
          const sy=yA+padCrop+py;
          for(let px=0;px<cw;px++){
            if(fd[(sy*nw+(xA+px))*4+3]>48){
              found=true;
              if(px<minX) minX=px;
              if(px>maxX) maxX=px;
              if(py<minY) minY=py;
              if(py>maxY) maxY=py;
            }
          }
        }
        frames.push({
          cv,cw,ch,
          footY:found?maxY/ch:0.95,
          cx:found?(minX+maxX)/(2*cw):0.5,
          charH:found?(maxY-minY):ch*0.85,
        });
      }
    }
    const baseRowH=nh/rows;
    sheet={frames,baseRowH};
    sheetCache.set(key,sheet);
  }
  if(!sheet||!sheet.frames.length) return false;
  const seq=Array.isArray(order)&&order.length?order:Array.from({length:Math.min(count,sheet.frames.length)},(_,i)=>i);
  const rawIdx=frame!==null?Math.max(0,Math.min(seq.length-1,frame|0)):animeStepIndex(u,seq.length,timings);
  const f=sheet.frames[Math.max(0,Math.min(sheet.frames.length-1,seq[rawIdx]))];
  const ax=alignX==='center'?f.cx:anchor[0];
  const ay=alignY==='foot'?f.footY:anchor[1];
  // Scale by consistent row height so wider lunging cells keep exact same character proportion!
  const targetH=h?(h*(f.ch/sheet.baseRowH)):null;
  return drawPlate(c,f.cv,{x,y,w,h:targetH,scale,a,flip,alpha,anchor:[ax,ay]});
}
