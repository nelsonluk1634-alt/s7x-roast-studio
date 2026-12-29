const ink='#1e191b',red='#d71c3b',guide='#cbc9ca',grey='#928e90';
function ctxOf(canvas){
 const w=canvas.clientWidth,h=canvas.clientHeight,r=Math.max(1,Math.min(3,window.devicePixelRatio||1));
 const width=Math.round(w*r),height=Math.round(h*r);
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
 const g=canvas.getContext('2d');
 g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h);
 return {g,w,h};
}
function font(g,size,bold=500){g.font=Math.round(bold/100)*100+' '+size+'px "Helvetica Neue",Arial,"PingFang SC","Heiti TC","Microsoft YaHei",sans-serif'}
function label(g,str,x,y,size,color=ink,bold=500,align='center',halo=false){
 font(g,size,bold);g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;
 if(halo){g.lineWidth=4;g.lineJoin='round';g.strokeStyle='#ffffffee';g.strokeText(str,x,y)}
 g.fillText(str,x,y)
}
function line(g,x,y,a,b,color=guide,width=1,dash=[]){
 g.beginPath();g.setLineDash(dash);g.strokeStyle=color;g.lineWidth=width;
 g.moveTo(x,y);g.lineTo(a,b);g.stroke();g.setLineDash([])
}
function node(g,x,y,color,r){
 g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.strokeStyle=color;g.fillStyle='white';g.lineWidth=r*.48;g.fill();g.stroke();
}
function getScale(n){const k=Math.pow(10,Math.floor(Math.log10(n)));return [1,2,2.5,5,10].find(t=>t*k>=n)*k||k*10}
// Monotone cubic interpolation drives both temperature and rolling RoR. The average rates use exact endpoints.
function slopes(s){
 const m=activeD(s).map((d,i)=>(endValue(s,i)-s.v[i])/d);
 return [0,m[1],...[2,3,4,5].slice(0,m.length-2).map(i=>{
  const a=2*s.d[i]+s.d[i-1],b=s.d[i]+2*s.d[i-1];
  return (a+b)/(a/m[i-1]+b/m[i])
 }),m.at(-1)]
}
let geom=null;
function draw(){
 const top=ctxOf($('tempChart')),low=ctxOf($('rorChart'));
 if(top.w<50||top.h<20||low.h<20)return;
 const s=projected(state),ref=reference(),comparison=ref?projected(ref.s):null,last=s.d.length;
 const w=top.w,small=w<600,tiny=w<420;
 const size=small?10:Math.round(clamp(w/65,14,18)),vSize=small?11.5:Math.round(clamp(w/55,15,21));
 const times=cumulative(s),end=Math.max(times[last],comparison?totalOf(comparison):0);
 const model=trajectory(s),refModel=comparison?trajectory(comparison):null;
 const bounds=[...s.v,beanStart(s),...(model.parts[5]?.bounds||[]),...(comparison?[beanStart(comparison),...comparison.v,...(refModel.parts[5]?.bounds||[])]:[])];
 const vMax=Math.max(...bounds),vMin=Math.min(...bounds);
 let step=getScale((vMax-vMin)/(top.h>220?6:4));
 if(vMax-vMin<=160&&vMax-vMin>=85)step=top.h>165?20:25;
 const bottomDeg=Math.max(0,Math.floor((vMin-step*.3)/step)*step);
 const topDeg=Math.ceil((vMax+step*.2)/step)*step;
 const xl=small?31:Math.max(48,size*3.25),xr=small?18:Math.max(25,size*1.6),span=w-xl-xr;
 const X=t=>xl+t/end*span,xx=times.map(X),active=selected;
 geom={xs:xx,xl,xr,span,end,X,model,ref:refModel};
 const graph=$('topPlot').parentElement;
 graph.style.setProperty('--xl',xl+'px');graph.style.setProperty('--xr',xr+'px');
 const duration=wholePhase(s),maxTime=totalOf(s),phases=$('phase').children;
 // Follow the active control layout, even when the plot itself is narrow on desktop.
 const phone=getComputedStyle($('mInfo')).display==='flex';
 geom.phone=phone;
 $('phase').style.marginRight=(xr+span*(1-maxTime/end))+'px';
 phases[2].hidden=!!s.noCrack;
 for(let j=0;j<duration.length;j++){
  const pct=duration[j]/maxTime*100,name='ABC'[j]+'  '+s.names[j],pctTxt=Number(pct.toFixed(1))+'%',len=small?duration[j]*w/maxTime:duration[j]*span/end;
  const txt=name+'   '+mmss(duration[j])+'   ·   '+pctTxt;
  const btn=phases[j];btn.style.width=pct+'%';btn.title=txt+' · 点击查看分段明细';btn.setAttribute('aria-label',txt);
  btn.className='phaseBtn'+(group(active)===j?' focus':'')+(len<115?' compact':'');
  if(phone&&j===2){
   btn.textContent=len>=104?'【C】'+mmss(duration[j]):'C';
   continue
  }
  if(phone&&j<2){
   const id='ABC'[j],time=mmss(duration[j]);
   btn.textContent='【'+id+'】'+time+' · '+pctTxt;
   btn.title=btn.textContent+' · 点击查看分段明细';
   btn.setAttribute('aria-label',id+' 段总时间 '+time+'，占比 '+pctTxt);
   btn.classList.toggle('compact',w<335);
   continue
  }
  font(top.g,parseFloat(getComputedStyle(btn).fontSize),650);
  const choices=small?[name+'  '+pctTxt,'ABC'[j]+' '+pctTxt,'ABC'[j],'']:[txt,name+'   '+pctTxt,name,'ABC'[j]+' '+pctTxt,'ABC'[j],''];
  btn.textContent=choices.find(q=>top.g.measureText(q).width+(small?4:12)<len)||'';
 }
 const {g,h}=top;
 const bottom=h-(small?26:33),start=small?17:24,Y=v=>bottom-(bottom-start)*(v-bottomDeg)/(topDeg-bottomDeg);
 let ys=s.v.map(Y);geom.Y=Y;const originY=Y(beanStart(s));
 g.lineCap='butt';
 const stepIdx=Math.max(1,Math.ceil((size+4)/Math.abs(Y(step)-Y(0))));
 for(let k=0;k<30&&bottomDeg+k*step<=topDeg+.00001;k+=stepIdx){
  const n=bottomDeg+k*step;const y=Y(n);
  label(g,String(+n.toFixed(2)),xl-9,y,size,ink,450,'right');
  line(g,xl,y,w-xr,y,'#efeded',.75)
 }
 if(!small)label(g,'°C',xl-10,8,13,ink,550,'right');
 if(small){g.fillStyle='#d71c3b0b';g.fillRect(xx[active],start,xx[active+1]-xx[active],bottom-start)}
 for(const x of xx)line(g,x,start-4,x,bottom+1,guide,1,[3,4]);
 function trace(t,ghost){
  const u=cumulative(t).map(X),q=t.v.map(Y),path=ghost?refModel:model;
  g.lineCap='round';
  if(!ghost||t.v[0]!==s.v[0]||t.v[1]!==s.v[1]||t.d[0]!==s.d[0])line(g,u[0],q[0],u[1],q[1],ghost?'#bbb6b9':'#837a7e',ghost?1.6:2,ghost?[2,5]:[5,5]);
  q[0]=Y(beanStart(t));
  for(let i=0;i<t.d.length;i++){
   const count=Math.max(pointCount(t,i)?t.d[i]:0,clamp(Math.ceil(u[i+1]-u[i]),16,1800));
   g.beginPath();g.moveTo(u[i],q[i]);
   for(let k=1;k<=count;k++)g.lineTo(u[i]+(u[i+1]-u[i])*k/count,Y(path.point(i,k/count)));
   g.setLineDash(ghost?[6,5]:[]);g.lineWidth=ghost?2:active===i?3.8:2.9;
   g.strokeStyle=ghost?'#a7a2a4':red;g.stroke()
  }
  g.setLineDash([]);g.lineCap='butt';
  if(ghost)node(g,u.at(-1),q.at(-1),grey,3.2)
 }
 if(comparison)trace(comparison,true);
 trace(s,false);
 node(g,xx[0],originY,red,small?3.6:5);
 for(let i=0;i<=last;i++)node(g,xx[i],ys[i],i===0?'#837a7e':red,small?3.6:clamp(w*.0049,4.3,6.4));
 // Place higher-priority labels first; at compact widths never print labels over one another.
 const occupied=[];
 function place(text,x,y,sz,weight,choices,avoidLine=false){
  font(g,sz,weight);const wd=g.measureText(text).width;
  for(let [a,b] of choices){
   const cx=clamp(x+a,wd/2+(avoidLine?xl-3:1),w-wd/2-1),cy=y+b;
   if(cy<sz/2||cy>h-sz/2)continue;
   if(avoidLine&&cy>bottom+sz*.6)continue;
   if(occupied.some(z=>Math.abs(cx-z.x)<(z.w+wd)/2+4&&Math.abs(cy-z.y)<(z.sz+sz)/2+1))continue;
   if(avoidLine&&xx.some((xj,j)=>Math.abs(cx-xj)<wd/2+3&&Math.abs(cy-ys[j])<sz*.6+3))continue;
   label(g,text,cx,cy,sz,small&&(x===xx[active]||x===xx[active+1])?red:ink,weight,'center',true);
   occupied.push({x:cx,y:cy,w:wd,sz});return true
  }
 }
 const offset=small?13:20;
 place((small?'':'豆表 ')+beanStart(s)+'°',xl,originY,vSize,700,[[1,offset],[1,-offset*1.65],[5,-offset]],true);
 for(const i of new Set([0,last,active,active+1,1,5,2,3,4]))place(mmss(times[i]),xx[i],h-size*.65-1,size,450,[[0,0]]);
 for(const i of new Set([active,active+1,1,last,0,5,2,3,4])){
  const name=(i===0?'投豆 ':i===1?'TP ':i===5&&!s.noCrack?'FC ':i===last&&!small?'下豆 ':'')+s.v[i]+'°';
  const off=i===1?offset:-offset;
  place(name,xx[i],ys[i],vSize,700,[[i===0?8:0,off],[i===1?25:0,i===1?8:off],[0,-off],[-5,off*2],[0,-off*2]],true)
 }
 const badge=ids[active]+'   ·   '+band(s,active),fontSz=small?12:Math.round(clamp(w*.015,14,19));
 font(g,fontSz,650);
 const bw=g.measureText(badge).width+(small?18:34),bh=small?23:fontSz+15;
 const bx=clamp((xx[active]+xx[active+1])/2-bw/2,xl+3,w-xr-bw);
 const avoid=(cy)=>occupied.some(z=>Math.abs(bx+bw/2-z.x)<(z.w+bw)/2+6&&Math.abs(cy-z.y)<(z.sz+bh)/2+4);
 let by=Math.min(bottom-bh/2-4,Math.max(ys[active],ys[active+1])+bh*1.26);
 const above=Math.max(start+bh*.5,Math.min(ys[active],ys[active+1])-bh*1.25);
 const safeY=[by,above,start+bh*.5,bottom-bh*.6].find(cy=>!(bx<xx[1]&&cy>=ys[0]-bh&&cy<=originY+bh)&&!avoid(cy)&&xx.every((x,i)=>x<bx-5||x>bx+bw+5||Math.abs(cy-ys[i])>bh/2+9)&&(cy>Math.max(ys[active],ys[active+1])+bh*.65||cy<Math.min(ys[active],ys[active+1])-bh*.65));
 if(!small&&safeY!==undefined&&w>350&&(!small||h>165)){
  g.fillStyle=red;g.beginPath();if(g.roundRect)g.roundRect(bx,safeY-bh/2,bw,bh,4);else g.rect(bx,safeY-bh/2,bw,bh);
  g.fill();label(g,badge,bx+bw/2,safeY+1,fontSz,'white',650)
 }
 if(dynamic){geom.R=drawRolling(low,model,refModel,X,xl,xr,active,small);return}
 const L=low.g,H=low.h,rr=rates(s),other=comparison?rates(comparison):[],all=rr.concat(other);
 const rMin=Math.min(...all,0),rMax=Math.max(...all,0),topPad=vSize+5,base=H-size-10;
 const R=y=>topPad+(rMax-y)*(base-topPad)/(rMax-rMin),zero=R(0);geom.R=R;
 const gap=getScale((rMax-rMin)/Math.max(2,(base-topPad)/(size+2.5)));
 for(let n=Math.ceil(rMin/gap)*gap;n<=rMax+0.0001;n+=gap){
  const val=String(+n.toFixed(3));
  if(val.length*size*.54<xl-4)label(L,val,xl-7,R(n),size,ink,450,'right');
 }
 line(L,xl,zero,w-xr,zero,'#b5b0b2',1);
 for(let i=0;i<last;i++){
  const a=xx[i],b=xx[i+1],y=R(rr[i]);
  L.fillStyle=i===active?'#f8dce2':'#e4e3e3';
  L.fillRect(a,Math.min(y,zero),b-a,Math.abs(zero-y));
 }
 for(const x of xx)line(L,x,topPad-5,x,base+3,guide,1,[3,3]);
 if(comparison){
  const u=cumulative(comparison).map(X);
  for(let i=0;i<other.length;i++){
   line(L,u[i],R(other[i]),u[i+1],R(other[i]),'#8f888b',1.8,[5,4]);
   if(i>0)line(L,u[i],R(other[i-1]),u[i],R(other[i]),'#a09b9d',1,[3,3])
  }
 }
 for(let i=0;i<last;i++){
  const a=xx[i],b=xx[i+1],y=R(rr[i]),clr=i===active?red:ink;
  line(L,a,y,b,y,clr,small?2:2.65);
  const mid=(a+b)/2,txt=fmt(rr[i]);
  font(L,vSize,700);
  const textY=rr[i]<0?Math.min(y+vSize,base-vSize*.4):y-vSize*.74-1;
  if(L.measureText(txt).width+3<b-a)label(L,txt,mid,textY,vSize,clr,700,'center',true);
  else if(b-a>txt.length*6+1||rr[i]<0)label(L,txt,clamp(mid,xl+20,w-20),textY,12,clr,650,'center',true);
  const bottomLabel=i===5&&b-a>size*5.3?'C  '+Number((s.d[5]/maxTime*100).toFixed(1))+'%':ids[i];if(b-a>size*1.35)label(L,bottomLabel,mid,H-size*.67,size,clr,active===i?700:550)
 }
}
