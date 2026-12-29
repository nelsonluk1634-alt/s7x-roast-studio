// All editor actions share one draft. Applying it creates a single undo step.
function shapePanel(){
 let idx=selected,focus=0,model,plot,dragPoint=null,sliderBounds,axis=null;
 const draft=cleanState(state),before=trajectory(state);
 panel('编辑区间曲率',`<div class="curveTabs">${activeIds(state).map((id,i)=>'<button data-part="'+i+'">'+id+'</button>').join('')}</div>
 <div id="curveStats"></div>
 <label id="ptNegativeRow" class="mCheck negative" hidden><input id="ptNegative" type="checkbox">允许 C 段负 RoR</label>
 ${state.baseline==='classic'?'<div class="migration"><span>旧版曲线 · 保留时长及温度</span><button id="smoothOld" aria-pressed="false">预览全程平滑</button></div>':''}
 <div class="curveLegend"><b>RoR</b><small>°C / 30 秒</small><span>调整前</span><span>调整后</span></div>
 <div id="curveBox"><canvas tabindex="0" id="previewCurve" aria-label="点按曲线添加控制点，左右移动时间，上下调整 RoR。方向键微调"></canvas></div>
 <div id="pointControls">
 <div class="pointTools"><b>控制点 <span id="pointCount"></span></b><button id="removePoint">− 删除选中</button><button id="addPoint" class="primary">＋ 添加一点</button></div>
 <div id="pointEdit">
 <div class="ptRead"><div id="pointIds" aria-label="选择控制点"></div><div id="timeStep"><button id="ptEarlier" aria-label="提前一秒">−1s</button><b id="ptTime"></b><button id="ptLater" aria-label="推迟一秒">+1s</button></div><output id="bendLabel" for="bend"></output></div>
 <div class="ptSlider"><button id="ptDown" aria-label="降低 RoR">−0.1</button><input id="bend" type="range" step="0.01" aria-label="控制点动态 RoR"><button id="ptUp" aria-label="提高 RoR">+0.1</button></div>
 <p class="mini" id="curveTip"></p>
 </div></div>${tail('应用曲率','<button id="flat">本段恢复默认</button>')}`);
 $('panel').classList.add('shaping');
 const canvas=$('previewCurve'),slider=$('bend');
 const list=()=>draft.points[idx],part=()=>model.parts[idx];
 function read(){
  const p=part(),start=model.times[idx],t=start+p.points[focus],r=model.rolling(t),range=p.ranges[focus];
  if(p.signed)return {p,t,r,lo:r+range[0],hi:r+range[1]};
  return {p,t,r,lo:Math.max(0,r+p.rise*range[0]),hi:r+p.rise*range[1]}
 }
 function refreshEditor(reset=false){
  if(!canvas.isConnected||!$('panel').open)return;
  model=trajectory(draft);
  const p=part(),n=p.points.length,has=n>0;
  focus=clamp(focus,0,Math.max(n-1,0));
  for(const b of document.querySelectorAll('[data-part]'))b.setAttribute('aria-pressed',String(+b.dataset.part===idx));
  $('curveStats').innerHTML='<div>豆表温度<b>'+band(draft,idx)+'</b></div><div>区间时长<b>'+mmss(draft.d[idx])+'</b></div><div>平均 RoR<b>'+fmt(rate(draft,idx))+'</b></div>';
  $('ptNegativeRow').hidden=idx!==5;
  $('ptNegative').checked=signedC(draft);
  $('ptNegative').disabled=draft.noCrack;
  $('error').textContent='';
  $('pointCount').textContent=list().length+' / 5';
  $('addPoint').disabled=list().length>=p.capacity;
  $('removePoint').disabled=!has;
  $('flat').disabled=!list().length&&!curvature(draft,idx);
  const hidden=list().length-n;
  let tip=hidden?hidden+' 个点因时长不足暂停使用，拉长区间后可恢复。':
   !p.capacity?'本段没有可用的整秒位置。投豆满 30 秒后才能调节，区间端点固定。':
   has?'左右拖动改时间，上下拖动改 RoR，也可斜向拖动。':'点按图表或选择「添加一点」，每段最多 5 个点。';
  if(p.signed&&p.capacity&&!hidden)tip=has?'左右改时间，上下改 RoR，允许降至零以下。':'添加控制点后可调至负值。前 30 秒的读数可能包含 B2 的升温。';
  if(p.signed&&p.shiftScale<.999999)tip='调整幅度已缩小，确保豆表温度在可用范围内。';
  if(!p.signed&&p.scale<.999999)tip='时长或温区已变，调整幅度已缩小以保持豆表温度递增。';
  $('pointEdit').classList.toggle('empty',!has);
  $('pointIds').innerHTML=p.points.map((u,j)=>'<button aria-label="控制点 '+(j+1)+'，'+mmss(model.times[idx]+u)+'" aria-pressed="'+(focus===j)+'" data-index="'+j+'">'+(j+1)+'</button>').join('');
  if(has){
   const {t,r,lo,hi}=read();
   $('ptTime').textContent=mmss(t);
   const [early,late]=timeRange();
   $('ptEarlier').disabled=p.points[focus]<=early;
   $('ptLater').disabled=p.points[focus]>=late;
   $('bendLabel').innerHTML='<span>'+fmt(before.rolling(t))+' → </span><b>'+fmt(r)+'</b>';
   const min=Math.ceil(lo*100-1e-7)/100,max=Math.floor(hi*100+1e-7)/100;
   if(reset||!sliderBounds){
    const span=Math.max(6,Math.ceil(Math.abs(r)+2));
    sliderBounds=p.signed?[Math.max(min,-span),Math.min(max,span)]:[min,max]
   }
   slider.min=sliderBounds[0];slider.max=Math.max(sliderBounds[0],sliderBounds[1]);
   slider.value=r.toFixed(2);slider.disabled=sliderBounds[1]<=sliderBounds[0];
   slider.setAttribute('aria-valuetext',fmt(r)+' °C / 30 秒');
   $('ptDown').disabled=r-lo<.005;$('ptUp').disabled=hi-r<.005;
   if(hi-lo<.01)tip='本点可调幅度不足 0.01，请减少控制点或调整时长。';
   else if(Math.min(hi-r,r-lo)<.005)tip='已到当前可调边界，时长、温差和区间平均 RoR 保持不变。'
  }else{
   $('ptTime').textContent='--:--';$('bendLabel').textContent='RoR  —';
   $('ptEarlier').disabled=$('ptLater').disabled=$('ptUp').disabled=$('ptDown').disabled=slider.disabled=true;
   slider.min=-1;slider.max=1;slider.value=0;slider.removeAttribute('aria-valuetext')
  }
  $('curveTip').textContent=tip;
  renderPreview()
 }
 function renderPreview(){
  if(!canvas.isConnected||!$('panel').open||!model)return;
  const {g,w,h}=ctxOf(canvas);if(w<60||h<60)return;
  const start=model.times[idx],end=model.times[idx+1],a=rollSeries(model,start,end,w),b=rollSeries(before,start,end,w);
  plot=null;
  if(!a.length){label(g,'投豆后不足 30 秒，暂无动态 RoR',w/2,h/2,13,grey);return}
  const pad=w>400?43:38,right=w-22,top=22,bottom=h-33;
  const speeds=a.concat(b).map(p=>p[1]),low=Math.min(...speeds),high=Math.max(...speeds);
  const span=Math.max(.16,high-low),mid=(high+low)/2;
  if(!axis||!dragPoint){
   const signed=!!part().signed||low<0;
   const margin=Math.max(.25,span*.13);
   axis=signed?[Math.min(0,low)-margin,Math.max(0,high)+margin]:[Math.max(0,mid-span*.63),mid+span*.63]
  }
  const [min,max]=axis;
  const X=t=>pad+(t-start)/(end-start)*(right-pad),Y=v=>bottom-(v-min)/(max-min)*(bottom-top);
  const gap=getScale((max-min)/Math.max(2,Math.floor((bottom-top)/29)));
  for(let i=Math.ceil(min/gap);i*gap<=max+1e-8;i++){
   const v=+(i*gap).toFixed(4);
   line(g,pad,Y(v),right,Y(v),v===0&&min<0?'#8c8689':'#e7e4e5',v===0&&min<0?1.4:1);label(g,String(v),pad-7,Y(v),11,grey,500,'right')
  }
  const pts=part().points.map(u=>({x:X(start+u),y:Y(model.rolling(start+u)),t:start+u}));
  const hot=pts[focus];
  if(hot){
   line(g,hot.x,top,hot.x,bottom,'#e4a6b2',1);
   if(dragPoint)line(g,pad,clamp(hot.y,top,bottom),right,clamp(hot.y,top,bottom),'#e4a6b2',1,[4,4])
  }
  g.save();g.beginPath();g.rect(pad-3,top-10,right-pad+6,bottom-top+20);g.clip();
  curvePath(g,b,X,Y,'#8b8588',2,[5,5]);curvePath(g,a,X,Y,red,2.6);g.restore();
  for(const t of [start,end])if(t>=30)node(g,X(t),Y(model.rolling(t)),ink,3);
  const labels=[];
  for(const t of new Set([hot?.t,start,end,...pts.map(v=>v.t)])){
   if(t===undefined)continue;
   const x=clamp(X(t),24,w-24);
   if(labels.some(px=>Math.abs(px-x)<47))continue;
   labels.push(x);
   label(g,mmss(t),x,h-11,11,t===hot?.t?red:ink,t===hot?.t?700:500)
  }
  for(const j of [...pts.keys()].filter(j=>j!==focus).concat(hot?[focus]:[])){
   const {x,y}=pts[j],cy=clamp(y,12,bottom+6);
   g.beginPath();g.arc(x,cy,10,0,Math.PI*2);g.lineWidth=2;g.strokeStyle=red;g.fillStyle=j===focus?red:'white';g.fill();g.stroke();
   label(g,String(j+1),x,cy+.5,12,j===focus?'white':red,700)
  }
  plot={pts,start,secPerX:(end-start)/(right-pad),perY:(max-min)/(bottom-top),pad,right,top,bottom}
 }
 function choosePoint(j){focus=j;refreshEditor(true)}
 function editValue(value,reset=false){
  if(!part().points.length||!Number.isFinite(value))return;
  const {p,r,lo,hi}=read(),goal=clamp(value,lo,hi);
  if(p.signed){
   for(let j=0;j<p.points.length;j++)list()[j].shift=(list()[j].shift||0)*p.shiftScale;
   list()[focus].shift=clamp(list()[focus].shift+goal-r,-1000,1000);
   return refreshEditor(reset)
  }
  for(let j=0;j<p.points.length;j++)list()[j].delta*=p.scale;
  list()[focus].delta=clamp(list()[focus].delta+(goal-r)/p.rise,-1,1);
  refreshEditor(reset)
 }
 function timeRange(){
  const {points,first}=part();
  return [focus?points[focus-1]+1:first,(points[focus+1]??draft.d[idx])-1]
 }
 function snapshotPoints(){
  const p=part(),d=draft.d[idx],arr=copy(list());
  for(let j=0;j<p.points.length;j++){
   arr[j].x=p.points[j]/d;arr[j].delta*=p.scale;
   if(p.signed)arr[j].shift=(arr[j].shift||0)*p.shiftScale;
  }
  // Keep temporarily dormant points ordered even on very short segments.
  if(arr.length>p.points.length){
   const n=p.points.length,last=arr[n-1]?.x||0;
   for(let j=n;j<arr.length;j++)arr[j].x=Math.max(arr[j].x,last+(1-last)*(j-n+1)/(arr.length-n+1))
  }
  return arr
 }
 function reposition(seconds,target,original){
  const p=part(),d=draft.d[idx],u=clamp(seconds,...timeRange());
  const arr=copy(original),q=arr[focus],old=list();
  q.x=u/d;
  const key=p.signed?'shift':'delta';
  q[key]=0;
  draft.points[idx]=arr;
  const test=trajectory(draft),check=test.parts[idx],range=check.feasible(focus);
  if(!range){
   draft.points[idx]=old;
   $('curveTip').textContent='这里无法同时保留其他点的读数，请将控制点移远一点。';
   return
  }
  // The window can start in the preceding segment. Use the actual
  // baseline difference at the new time, not the previous point offset.
  const time=test.times[idx]+u;
  const left=Math.max(0,u-30)/d;
  const raw=p.signed?check.at:check.base;
  const trailing=u<30?check.start-test.temp(time-30):0;
  const natural=trailing+check.rise*(raw(u/d)-raw(left));
  const value=(target-natural)/(p.signed?1:check.rise);
  q[key]=clamp(value,...range);
  refreshEditor(true);
  if(Math.abs(read().r-target)>.005)$('curveTip').textContent='已限制 RoR 幅度，以保留区间端点和其他控制点。'
 }
 function nudgeTime(step){
  if(!part().points.length)return;
  reposition(part().points[focus]+step,read().r,snapshotPoints())
 }
 $('ptEarlier').onclick=()=>nudgeTime(-1);
 $('ptLater').onclick=()=>nudgeTime(1);
 canvas.onkeydown=e=>{
  if(!part().points.length||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')nudgeTime((e.key==='ArrowLeft'?-1:1)*(e.shiftKey?5:1));
  else editValue(read().r+(e.key==='ArrowUp'?1:-1)*(e.shiftKey?.01:.1),true)
 };
 function addPoint(wanted){
  const p=part(),d=draft.d[idx],arr=list();
  if(arr.length>=p.capacity)return;
  let best=-Infinity,at;
  for(let t=p.first;t<d;t++){
   const distance=Math.min(...p.points.map(x=>Math.abs(x-t)),d-t,t-(p.first-1));
   if(distance<1)continue;
   const score=wanted===undefined?distance:-Math.abs(t-wanted);
   if(score>best){at=t;best=score}
  }
  const x=at/d,left=Math.max(0,at-30)/d;
  const from=p.at(x)-p.at(left),base=p.base(x)-p.base(left);
  const inserted={x,delta:clamp(from-base,-1,1)};
  if(p.signed&&p.temperature)inserted.shift=p.temperature(x)-p.temperature(left)-p.rise*from;
  const next=snapshotPoints();
  next.push(inserted);next.sort((a,b)=>a.x-b.x);
  draft.points[idx]=next;choosePoint(next.indexOf(inserted))
 }
 $('ptNegative').onchange=e=>{
  draft.negativeC=e.target.checked;
  const message=invalid(draft);
  if(message){draft.negativeC=!draft.negativeC;e.target.checked=draft.negativeC;$('error').textContent=message;return}
  refreshEditor(true)
 };
 if($('smoothOld'))$('smoothOld').onclick=()=>{
  const on=draft.baseline!=='smooth';
  draft.baseline=on?'smooth':'classic';
  $('smoothOld').textContent=on?'返回旧版走势':'预览全程平滑';
  $('smoothOld').setAttribute('aria-pressed',String(on));
  $('smoothOld').previousElementSibling.textContent=on?'平滑预览 · 原曲线不变':'旧版曲线 · 保留时长及温度';
  refreshEditor(true)
 };
 $('addPoint').onclick=()=>addPoint();
 $('removePoint').onclick=()=>{if(part().points.length){list().splice(focus,1);refreshEditor(true)}};
 $('flat').onclick=()=>{draft.points[idx]=[];draft.curve[idx]=0;choosePoint(0)};
 $('pointIds').onclick=e=>{const b=e.target.closest('[data-index]');if(b)choosePoint(+b.dataset.index)};
 slider.oninput=()=>editValue(+slider.value);
 for(const [id,step] of [['ptUp',.1],['ptDown',-.1]])$(id).onclick=()=>editValue(Math.round((read().r+step)*100)/100,true);
 for(const btn of document.querySelectorAll('[data-part]'))btn.onclick=()=>{idx=+btn.dataset.part;choosePoint(0)};
 canvas.onpointerdown=e=>{
  if(!plot||e.isPrimary===false||e.button>0)return;
  const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
  const {pts,pad,right,top,bottom,secPerX}=plot;
  const touch=e.pointerType==='touch';
  let pick=-1,dist=touch?28:23;
  pts.forEach((p,j)=>{const d=Math.min(Math.hypot(x-p.x,y-p.y),Math.abs(x-p.x)+(touch?15:13));if(d<dist||d===dist&&j===focus){dist=d;pick=j}});
  if(pick<0){
   if(x<pad-5||x>right+5||y<top-10||y>bottom+12||$('addPoint').disabled)return;
   addPoint(Math.round((x-pad)*secPerX))
  }else choosePoint(pick);
  if(!part().points.length)return;
  dragPoint={id:e.pointerId,x:e.clientX,y:e.clientY,r:read().r,perY:plot.perY,
   t:part().points[focus],secPerX:plot.secPerX,original:snapshotPoints(),slop:touch?4:2,lastX:0,lastY:0};
  canvas.style.cursor='grabbing';
  canvas.setPointerCapture?.(e.pointerId)
 };
 canvas.onpointermove=e=>{
  const d=dragPoint;if(!d||d.id!==e.pointerId)return;
  const dx=e.clientX-d.x,dy=d.y-e.clientY;
  // A small dead band absorbs finger jitter on either axis independently.
  const shift=Math.abs(dx)<d.slop?0:Math.round(dx*d.secPerX);
  const change=Math.abs(dy)<d.slop?0:Math.round(dy*d.perY*100)/100;
  if(shift===d.lastX&&change===d.lastY)return;
  d.lastX=shift;d.lastY=change;
  reposition(d.t+shift,d.r+change,d.original)
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(dragPoint&&e.pointerId===dragPoint.id){dragPoint=null;canvas.style.cursor='';refreshEditor(true)}};
 const watcher=new ResizeObserver(()=>{
  if(dragPoint){dragPoint=null;canvas.style.cursor=''}
  renderPreview()
 });
 $('panel').addEventListener('close',()=>watcher.disconnect(),{once:true});
 refreshEditor(true);watcher.observe($('curveBox'));
 handles(()=>{selected=idx;dynamic=true;if(apply(draft))closePanel()})
}
