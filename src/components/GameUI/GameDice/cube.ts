type Vec = { x:number; y:number; z:number };
type Face = { center:Vec; u:Vec; v:Vec; normal:Vec; value:number };
const marks:Record<number,number[][]> = {
  1:[[0,0]], 2:[[-.46,-.46],[.46,.46]], 3:[[-.46,-.46],[0,0],[.46,.46]],
  4:[[-.46,-.46],[.46,-.46],[-.46,.46],[.46,.46]],
  5:[[-.46,-.46],[.46,-.46],[0,0],[-.46,.46],[.46,.46]],
  6:[[-.46,-.46],[.46,-.46],[-.46,0],[.46,0],[-.46,.46],[.46,.46]]
};
function rotate(p:Vec,x:number,y:number,z:number):Vec {
  const yy = p.y*Math.cos(x)-p.z*Math.sin(x), zz=p.y*Math.sin(x)+p.z*Math.cos(x);
  const xx=p.x*Math.cos(y)+zz*Math.sin(y), zzz=-p.x*Math.sin(y)+zz*Math.cos(y);
  return {x:xx*Math.cos(z)-yy*Math.sin(z),y:xx*Math.sin(z)+yy*Math.cos(z),z:zzz};
}
function roundedPolygon(ctx:CanvasRenderingContext2D,points:{x:number;y:number}[],amount=.13) {
  ctx.beginPath();
  for(let i=0;i<points.length;i++) {
    const p=points[i],prev=points[(i+points.length-1)%points.length],next=points[(i+1)%points.length];
    const a={x:p.x+(prev.x-p.x)*amount,y:p.y+(prev.y-p.y)*amount};
    const b={x:p.x+(next.x-p.x)*amount,y:p.y+(next.y-p.y)*amount};
    if(i===0)ctx.moveTo(a.x,a.y);else ctx.lineTo(a.x,a.y);
    ctx.quadraticCurveTo(p.x,p.y,b.x,b.y);
  }
  ctx.closePath();
}
export interface DiceCubePalette { ink?: string; pipEdge?: string; edge?: string }
export function drawDiceCube(ctx:CanvasRenderingContext2D,cx:number,cy:number,size:number,value:number,rx:number,ry:number,rz:number,palette:DiceCubePalette = {}) {
  const front = value;
  value = value || 1;
  const other=[1,2,3,4,5,6].filter(v=>v!==value&&v!==7-value);
  const side=other[0],top=other.find(v=>v!==side&&v!==7-side)!;
  const faces:Face[]=[
    {center:{x:0,y:0,z:1},u:{x:1,y:0,z:0},v:{x:0,y:1,z:0},normal:{x:0,y:0,z:1},value},
    {center:{x:0,y:0,z:-1},u:{x:-1,y:0,z:0},v:{x:0,y:1,z:0},normal:{x:0,y:0,z:-1},value:7-value},
    {center:{x:1,y:0,z:0},u:{x:0,y:0,z:-1},v:{x:0,y:1,z:0},normal:{x:1,y:0,z:0},value:side},
    {center:{x:-1,y:0,z:0},u:{x:0,y:0,z:1},v:{x:0,y:1,z:0},normal:{x:-1,y:0,z:0},value:7-side},
    {center:{x:0,y:-1,z:0},u:{x:1,y:0,z:0},v:{x:0,y:0,z:1},normal:{x:0,y:-1,z:0},value:top},
    {center:{x:0,y:1,z:0},u:{x:1,y:0,z:0},v:{x:0,y:0,z:-1},normal:{x:0,y:1,z:0},value:7-top}
  ];
  if (!front) faces.forEach(face => { face.value = 0; });
  const projectedExtent = Math.max(...[-1,1].flatMap(x=>[-1,1].flatMap(y=>[-1,1].flatMap(z=>{
    const r=rotate({x,y,z},rx,ry,rz), perspective=7/(7-r.z);
    return [Math.abs(r.x*perspective),Math.abs(r.y*perspective)];
  }))));
  const fit=Math.min(1,1.18/projectedExtent);
  const project=(p:Vec)=>{const r=rotate(p,rx,ry,rz);const perspective=7/(7-r.z);return {x:cx+r.x*size*.44*perspective*fit,y:cy+r.y*size*.44*perspective*fit};};
  const visible=faces.map(f=>({...f,n:rotate(f.normal,rx,ry,rz),depth:rotate(f.center,rx,ry,rz).z})).filter(f=>f.n.z>.02).sort((a,b)=>a.depth-b.depth);
  for(const f of visible) {
    const at=(u:number,v:number)=>({x:f.center.x+f.u.x*u+f.v.x*v,y:f.center.y+f.u.y*u+f.v.y*v,z:f.center.z+f.u.z*u+f.v.z*v});
    const vertices=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>project(at(u,v)));
    const light=Math.min(1,Math.max(.62,.76+f.n.z*.22-f.n.y*.1-f.n.x*.04));
    const gradient=ctx.createLinearGradient(cx-size*.4,cy-size*.5,cx+size*.4,cy+size*.5);
    gradient.addColorStop(0,`rgb(${Math.round(255*light)},${Math.round(252*light)},${Math.round(240*light)})`);
    gradient.addColorStop(1,`rgb(${Math.round(249*light)},${Math.round(242*light)},${Math.round(220*light)})`);
    roundedPolygon(ctx,vertices);ctx.fillStyle=gradient;ctx.fill();ctx.lineWidth=.8;ctx.strokeStyle=palette.edge ?? 'rgba(189,172,147,.46)';ctx.stroke();
    for(const [u,v] of marks[f.value] ?? []) {
      ctx.beginPath();
      for(let i=0;i<=16;i++) {const a=i/16*Math.PI*2;const p=project(at(u+Math.cos(a)*.107,v+Math.sin(a)*.107));if(i===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);}
      ctx.closePath();ctx.fillStyle=palette.ink ?? '#594963';ctx.fill();ctx.lineWidth=.45;ctx.strokeStyle=palette.pipEdge ?? 'rgba(43,29,58,.24)';ctx.stroke();
    }
  }
}

export const DICE_ROLL_DURATION = 930;
export const DICE_ROLL_STEP = 710;
export const DICE_ROLL_STAGGER = 42;
export function diceRestPose(index: number) {
  return { lift: 0, rx: -.13, ry: -.13, rz: index % 2 ? -.014 : .014, scale: 1 };
}
export function diceRollPose(progress: number, index: number) {
  const p = Math.max(0, Math.min(1, progress)), decay = (1 - p) ** 2, rest = diceRestPose(index);
  return {
    lift: Math.sin(p * Math.PI) * 8,
    rx: rest.rx + Math.sin(p * Math.PI * 2.5) * 4.2 * decay,
    ry: rest.ry + Math.sin(p * Math.PI * 2.8) * 4.8 * decay,
    rz: rest.rz + Math.sin(p * Math.PI * 3.5) * (index % 2 ? -1 : 1) * 1.5 * (1 - p),
    scale: 1 + Math.sin(p * Math.PI) * .045,
  };
}
