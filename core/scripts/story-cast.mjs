/** The character sheet of a short, from projects/<name>/cast.js: every new character drawn large, on its own, in its hardest
 * poses, as a solid silhouette, and close up at the places that go wrong. It is checked before any scene is drawn. */
import {startStaticServer} from '../render/server.mjs';
import {launchHeadlessBrowser} from '../render/browser.mjs';

/** The places where a body goes wrong. Each needs a close-up, or a reason in none, like none:{foot:'he has no feet'}. */
export const PARTS=['face','shoulder','hand','foot'];

/** What is missing from a cast list, in plain words. poses are {name}, closeups {part,pose,at,r}. */
export function castProblems(cast) {
  if(!Array.isArray(cast)||!cast.length) return ['cast.js needs: export const cast=[{name, counts, poses, closeups}]'];
  return cast.flatMap((who,i)=>{
    const name=who.name||`Character ${i+1}`,poses=who.poses??[],closeups=who.closeups??[],say=[];
    if(!who.name) say.push('needs a name');
    if(!who.counts) say.push('needs counts, like "four fingers and a thumb". The critic counts them');
    if(poses.length<3) say.push('needs three poses or more: at ease, the furthest reach, and the hardest moment of this short');
    poses.forEach((p,n)=>{if(!p.name||typeof p.draw!=='function') say.push(`pose ${n+1} needs a name and draw(c)`);});
    for(const part of PARTS) if(!closeups.some(z=>String(z.part).startsWith(part))&&!who.none?.[part]) say.push(`needs a close-up of a ${part}, or none:{${part}:'why not'}`);
    closeups.forEach((z,n)=>{if(!poses.some(p=>p.name===z.pose)) say.push(`close-up ${n+1} names the pose "${z.pose}", which isn't there`);
      if(!Array.isArray(z.at)||z.at.length!==2||!z.at.every(Number.isFinite)||!(z.r>0)) say.push(`close-up ${n+1} needs at:[x,y] and r, in the pose's own units`);});
    return say.map(x=>`${name}: ${x}`);
  });
}

/** Runs in the page: draws the checked cast and leaves the sheet in the document. Returns what drew nothing. */
async function drawCast({url,w}) {
  const {cast}=await import(url);
  const sheet=(W,H=W)=>{const o=document.createElement('canvas');o.width=W;o.height=H;return o.getContext('2d',{willReadFrequently:true});};
  const problems=[],body=document.body;body.replaceChildren();
  const add=(tag,text,to=body,cls)=>{const e=document.createElement(tag);if(text) e.textContent=text;if(cls) e.className=cls;to.append(e);return e;};
  const paint=(c,pose,k,x,y)=>{c.save();c.scale(k,k);c.translate(-x,-y);pose.draw(c);c.restore();};
  // A small first drawing finds how much room a pose takes. The page is 6400 units wide, with the ground two thirds down
  const N=1600,k0=.25,probe=sheet(N);
  const room=pose=>{probe.clearRect(0,0,N,N);paint(probe,pose,k0,-3200,-4200);const d=probe.getImageData(0,0,N,N).data;let a=N,b=N,p=-1,q=-1;
    for(let y=0;y<N;y++) for(let x=0;x<N;x++) if(d[(y*N+x)*4+3]>60){if(x<a) a=x;if(x>p) p=x;if(y<b) b=y;if(y>q) q=y;}
    return p<0?null:{x:a/k0-3200,y:b/k0-4200,w:(p-a+1)/k0,h:(q-b+1)/k0};};
  const small=sheet(48);
  for(const who of cast){
    add('h2',who.name);add('p',`Counts: ${who.counts}${Object.entries(who.none??{}).map(([part,why])=>` · no ${part}: ${why}`).join('')}`);
    const row=add('div',null,body,'row'),dark=add('div',null,body,'row'),near=add('div',null,body,'row');
    for(const pose of who.poses){
      const b=room(pose);if(!b){problems.push(`${who.name}: the pose "${pose.name}" draws nothing`);continue;}
      const m=.06*Math.max(b.w,b.h),bw=b.w+2*m,bh=b.h+2*m,k=Math.min(w/bw,1.25*w/bh),c=sheet(Math.ceil(bw*k),Math.ceil(bh*k));
      paint(c,pose,k,b.x-m,b.y-m);const f=add('figure',null,row);f.append(c.canvas);add('figcaption',pose.name,f);
      const s=sheet(Math.ceil(c.canvas.width/2),Math.ceil(c.canvas.height/2));s.drawImage(c.canvas,0,0,s.canvas.width,s.canvas.height);s.globalCompositeOperation='source-in';s.fillStyle='#111';s.fillRect(0,0,9999,9999);add('figure',null,dark).append(s.canvas);
    }
    for(const {part,pose:name,at:[x,y],r} of who.closeups){
      const c=sheet(w),k=w/(2*r);paint(c,who.poses.find(p=>p.name===name),k,x-r,y-r);
      small.clearRect(0,0,48,48);small.drawImage(c.canvas,0,0,48,48);const d=small.getImageData(0,0,48,48).data;let n=0;for(let i=3;i<d.length;i+=4) n+=d[i]>60;
      if(n<48*48*.08) problems.push(`${who.name}: the close-up of the ${part} in "${name}" is almost empty. Move its at`);
      const f=add('figure',null,near);f.append(c.canvas);add('figcaption',`${part}, ${name}`,f);
    }
  }
  return problems;
}

/** Draws cast.js at url (from the repo root, like /projects/x/cast.js) into file. Throws with a list when something is missing. */
export async function saveCast(url,file,{w=560}={}) {
  const srv=await startStaticServer();let browser;
  const stop=list=>{throw Error(`Fix these in cast.js:\n${list.map(x=>`- ${x}`).join('\n')}`);};
  try{
    browser=await launchHeadlessBrowser();const page=await browser.newPage({viewport:{width:2400,height:900}});
    await page.goto(`${srv.baseUrl}/core/stories/cast-page.html`);
    const listed=await page.evaluate(async url=>{const {cast}=await import(url);return Array.isArray(cast)?cast.map(({poses,...rest})=>({...rest,poses:(poses??[]).map(p=>({name:p.name,draws:typeof p.draw==='function'}))})):null;},url).catch(e=>stop([e.message.split('\n')[0]]));
    const wrong=castProblems(listed?.map(who=>({...who,poses:who.poses.map(p=>({name:p.name,draw:p.draws?()=>{}:null}))})));if(wrong.length) stop(wrong);
    const empty=await page.evaluate(drawCast,{url,w}).catch(e=>stop([e.message.split('\n')[0]]));await page.screenshot({path:file,fullPage:true});if(empty.length) stop([...empty,`The sheet so far: ${file}`]);
    return listed.map(who=>who.name);
  }finally{await browser?.close();await srv.close();}
}
