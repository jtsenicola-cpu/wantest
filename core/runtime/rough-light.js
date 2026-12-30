/* Cel-shading, directional anime rim-lighting, contact shadows and volumetric light beams for Canvas 2D scenes.
 * Gives rough-brush characters heavy Castlevania-style 3D weight and grounded staging in 1 line per call. */
let lightBuf=null;
const scratch=(W,H)=>{
  lightBuf??=document.createElement('canvas');
  if(lightBuf.width!==W||lightBuf.height!==H){lightBuf.width=W;lightBuf.height=H;}
  return lightBuf;
};

/** Grounded elliptical contact shadow under feet, hooves, craters or fallen bodies. */
export function groundContact(c,x,y,rx,ry=rx*.24,{col='#050408',alpha=.58}={}) {
  if(rx<=0||ry<=0||alpha<=0) return;
  const g=c.createRadialGradient(x,y,rx*.15,x,y,rx);
  g.addColorStop(0,col);
  g.addColorStop(1,'rgba(5,4,8,0)');
  c.save();
  c.globalAlpha*=alpha;
  c.translate(x,y);
  c.scale(1,ry/rx);
  c.fillStyle=g;
  c.beginPath();c.arc(0,0,rx,0,Math.PI*2);c.fill();
  c.restore();
}

/** Directional volumetric light shaft (god-ray, dawn break, starlight or molten chasm beam). */
export function volumetricBeam(c,x0,y0,x1,y1,w0,w1,{col='#b8dcff',alpha=.32,blend='lighter'}={}) {
  if(alpha<=0) return;
  const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
  const g=c.createLinearGradient(x0,y0,x1,y1);
  g.addColorStop(0,col);
  g.addColorStop(1,'rgba(0,0,0,0)');
  c.save();
  c.globalAlpha*=alpha;
  c.globalCompositeOperation=blend;
  c.fillStyle=g;
  c.beginPath();
  c.moveTo(x0+nx*w0*.5,y0+ny*w0*.5);
  c.lineTo(x1+nx*w1*.5,y1+ny*w1*.5);
  c.lineTo(x1-nx*w1*.5,y1-ny*w1*.5);
  c.lineTo(x0-nx*w0*.5,y0-ny*w0*.5);
  c.closePath();
  c.fill();
  c.restore();
}

/** Draws `fn(c)` with a crisp directional anime rim-light halo along one side of its silhouette. */
export function rimLight(c,col,{dx=7,dy=-4,blur=12,alpha=.85}={},fn) {
  if(typeof document==='undefined'||!c?.canvas) return fn(c);
  const {width:W,height:H}=c.canvas,cv=scratch(W,H),g=cv.getContext('2d',{willReadFrequently:true}),m=c.getTransform();
  g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,W,H);
  g.save();g.setTransform(m);fn(g);g.restore();
  g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,W,H);
  c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='lighter';c.globalAlpha*=alpha;
  if(blur>0){c.shadowColor=col;c.shadowBlur=blur;}
  c.drawImage(cv,dx,dy);
  c.restore();
  fn(c);
}

/** Projects a grounded directional silhouette shadow under `fn(c)` before drawing the subject on top. */
export function castShadow(c,x,y,{dx=18,dy=10,squash=.26,skew=-.35,col='#06050a',alpha=.42}={},fn) {
  if(typeof document==='undefined'||!c?.canvas) return fn(c);
  const {width:W,height:H}=c.canvas,cv=scratch(W,H),g=cv.getContext('2d',{willReadFrequently:true}),m=c.getTransform();
  g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,W,H);
  g.save();g.setTransform(m);g.translate(x+dx,y+dy);g.transform(1,0,skew,squash,0,0);g.translate(-x,-y);fn(g);g.restore();
  g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,W,H);
  c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha*=alpha;c.drawImage(cv,0,0);c.restore();
  fn(c);
}
