function curvePath(g,series,X,Y,color,width,dash=[]){
 if(!series.length)return;
 if(series.length===1){node(g,X(series[0][0]),Y(series[0][1]),color,3);return}
 g.save();g.beginPath();g.lineJoin='round';g.lineCap='round';g.setLineDash(dash);
 for(let i=0;i<series.length;i++){
  const [x,y]=series[i];if(i===0)g.moveTo(X(x),Y(y));else g.lineTo(X(x),Y(y))
 }
 g.strokeStyle=color;g.lineWidth=width;g.stroke();g.restore()
}
let dynamic=true;
function drawRolling(low,current,ref,X,xl,xr,active,small){
 const {g,w,h}=low,samples=m=>rollSeries(m,30,m.last,X(m.last)-X(30));
 const series=samples(current),other=ref?samples(ref):[];
 const rr=rates(current.s),times=current.times,xx=times.map(X);
 const top=small?10:18,bottom=Math.max(top+5,h-(small?18:25)),sz=small?10:13;
 const peak=Math.max(.01,...series.map(a=>a[1]),...other.map(a=>a[1]));
 // Very short intervals can have large average rates. Don't squash the rolling trace.
 const limit=series.length?peak*1.16:Math.max(peak,...rr)*1.15;
 const trough=Math.min(0,...series.map(a=>a[1]),...other.map(a=>a[1]));
 const floor=trough<0?Math.min(trough*1.18,-limit*.12):0;
 const Y=v=>bottom-(v-floor)/(limit-floor)*(bottom-top);
 const gap=getScale((limit-floor)/Math.max(2,(bottom-top)/(sz+5)));
 g.fillStyle='#fff1f4';g.fillRect(xx[active],top,xx[active+1]-xx[active],bottom-top);
 for(let i=Math.ceil(floor/gap);i*gap<limit;i++){
  const val=+(gap*i).toFixed(3);
  line(g,xl,Y(val),w-xr,Y(val),val===0?(floor<0?'#8c8689':'#c6c3c4'):'#eeebec',val===0&&floor<0?1.45:.9);
  label(g,String(val),xl-5,Y(val),sz,grey,500,'right')
 }
 for(const x of xx)line(g,x,top,x,bottom,guide,.8,[2,3]);
 for(let i=0;i<rr.length;i++){
  const a=xx[i],b=xx[i+1],mid=(a+b)/2;
  if(times[i+1]>30&&rr[i]>=floor&&rr[i]<=limit)line(g,Math.max(a,X(30)),Y(rr[i]),b,Y(rr[i]),'#8b8789',1.5,[4,4]);
  if(b-a>sz*1.42)label(g,ids[i],mid,h-sz*.69,sz,i===active?red:ink,i===active?700:550)
 }
 if(ref)curvePath(g,other,X,Y,'#554f52',2,[8,4,2,4]);
 curvePath(g,series,X,Y,red,small?2.3:2.8);
 if(series.length){
  const t0=series[0][0],x=X(t0);
  if(x-xl>68&&!ref)label(g,'前 30 秒',(xl+x)/2,(bottom+top)/2,sz,grey,500);
  const spans=[];
  for(const t of new Set([times[active+1],times[active],t0,current.tp,...times.slice(2)])){
   const v=current.rolling(t);if(v===null)continue;
   const px=X(t),py=Y(v),hot=t===times[active]||t===times[active+1];
   node(g,px,py,red,small?2.8:3.6);
   const str=(t===current.tp&&!small?'TP ':'')+fmt(v),fontSize=small?11:14;
   font(g,fontSize,700);const wd=g.measureText(str).width;
   const cx=clamp(px,xl+wd/2,w-wd/2-1);
   const dy=fontSize*1.1;
   const candidates=t===current.tp?[py+dy,py-dy]:[py-dy,py+dy];
   const cy=candidates.find(y=>y>=fontSize/2&&y<=bottom-fontSize/2&&!spans.some(a=>Math.abs(cx-a.x)<(wd+a.w)/2+5&&Math.abs(y-a.y)<fontSize+3));
   if(cy===undefined)continue;
   label(g,str,cx,cy,fontSize,hot?red:ink,700,'center',true);
   spans.push({x:cx,y:cy,w:wd})
  }
 }else label(g,'投豆后不足 30 秒，暂无动态 RoR',w/2,(bottom+top)/2,sz,ink,550,'center',true);
 return Y
}
function renderModes(){
 $('showDynamic').setAttribute('aria-pressed',String(dynamic));
 $('showAverage').setAttribute('aria-pressed',String(!dynamic));
 $('rorKey').hidden=!dynamic;
 $('rorChart').setAttribute('aria-label',dynamic?'动态 RoR，红色实线为最近 30 秒温差，灰色短虚线为区间平均':'各区间平均 RoR');
 const v=pointCount(state,selected);
 $('shapeValue').textContent=ids[selected]+' 曲率'+(state.baseline==='classic'?' · 旧':v?' · '+v:'');
 $('shape').classList.toggle('accent',!!v);
 if(dynamic&&comp<0&&selected!==0)$('hint').textContent='拖动图表查看逐秒目标，灰色短虚线表示区间平均值'
}
function changeMode(value){
 dynamic=value;hideTip();renderModes();draw();persist()
}
function bindCharts(){
 $('showDynamic').onclick=()=>changeMode(true);
 $('showAverage').onclick=()=>changeMode(false);
 $('shape').onclick=shapePanel;
 for(const canvas of [$('tempChart'),$('rorChart')]){
  canvas.tabIndex=0;
  let pressed=false,moved=false,origin=0;
  const seek=e=>{
   if(!geom)return;
   const x=e.clientX-canvas.getBoundingClientRect().left;
   const t=Math.round((x-geom.xl)/geom.span*geom.end);
   if(!pressed&&(t<0||t>geom.end))return hideTip();
   showTime(clamp(t,0,geom.end))
  };
  canvas.addEventListener('pointerdown',e=>{
   if(!e.isPrimary&&e.isPrimary!==undefined)return;
   pressed=true;moved=false;origin=e.clientX;
   if(canvas.setPointerCapture&&e.pointerId!==undefined)canvas.setPointerCapture(e.pointerId);
   seek(e)
  });
  canvas.addEventListener('pointermove',e=>{
   if(pressed&&Math.abs(e.clientX-origin)>4)moved=true;
   if(pressed||e.pointerType==='mouse')seek(e)
  });
  canvas.addEventListener('pointerup',e=>{
   if(!pressed)return;pressed=false;
   if(!moved&&geom){
    const i=geom.model.index(cursorTime);if(i>=0)choose(i)
   }
   seek(e)
  });
  canvas.addEventListener('pointerleave',e=>{if(!pressed&&e.pointerType==='mouse')hideTip()});
  canvas.addEventListener('pointercancel',()=>{pressed=false;hideTip()});
  canvas.addEventListener('keydown',e=>{
   if(!geom)return;
   if(e.key==='Escape')return hideTip();
   if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
   e.preventDefault();
   const n=cursorTime??geom.model.times[selected];
   showTime(e.key==='Home'?0:e.key==='End'?geom.end:clamp(n+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?10:1),0,geom.end))
  });
  canvas.addEventListener('blur',hideTip);
 }
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('.plot,#mProbe'))hideTip()});
 window.addEventListener('scroll',hideTip,{passive:true});
 const watch=new ResizeObserver(()=>{hideTip();draw()});watch.observe($('topPlot'));watch.observe($('lowPlot'));
}
let cursorTime=null;
function hideTip(){
 cursorTime=null;$('tooltip').hidden=true;
 $('mProbe').hidden=true;$('mInfo').classList.remove('readingNow');
 for(const c of document.querySelectorAll('.probe'))c.hidden=true
}
function showTime(time){
 const {model,ref,X,Y,R}=geom,t=clamp(time,0,geom.end),i=model.index(t),v=model.temp(t),speed=model.rolling(t);
 cursorTime=t;
 const mark=(id,value,scale)=>{
  const el=$(id);el.hidden=false;el.style.left=X(t)+'px';
  const dot=el.firstElementChild;dot.hidden=value===null;
  if(value!==null)dot.style.top=scale(value)+'px'
 };
 mark('tempProbe',v,Y);mark('rorProbe',dynamic?speed:i<0?null:rate(state,i),R);
 const tip=$('tooltip');
 if(geom.phone){
  tip.hidden=true;phoneProbe(t,i,v,speed,ref);
  return
 }
 let msg='<b>'+mmss(t)+'　'+(i>=0?ids[i]:'对照')+'</b>';
 if(v!==null)msg+='　豆表 '+fmt(v)+'°C';
 if(i>=0){
  if(speed!==null)msg+='<div class="live">动态 '+fmt(speed)+'　<span>平均 '+fmt(rate(state,i))+'</span></div><div>30 秒前　'+fmt(model.temp(t-30))+'°C</div>';
  else msg+='<div>投豆后不足 30 秒</div><div>区间平均 '+fmt(rate(state,i))+'</div>';
  if(i===0)msg+='<div>投豆设定 '+state.v[0]+'°C</div>'
 }
 if(ref&&t<=ref.last){
  const q=ref.temp(t),z=ref.rolling(t);
  msg+='<div>对照　'+(q===null?'—':fmt(q)+'°C')+'　'+(z===null?'—':fmt(z))+'</div>'
 }
 tip.innerHTML=msg;tip.hidden=false;
 const rect=$('tempChart').getBoundingClientRect(),px=rect.left+X(t);
 tip.style.left=clamp(px+(X(t)>rect.width/2?-tip.offsetWidth-12:12),5,innerWidth-tip.offsetWidth-5)+'px';
 tip.style.top=clamp(rect.top+5,5,innerHeight-tip.offsetHeight-6)+'px'
}
