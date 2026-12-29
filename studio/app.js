const $=id=>document.getElementById(id),html=str=>String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const draftKey='s7x.studio.draft.24',libraryKey='s7x.studio.library.24';
let selected=2,comp=-1,receiver=4,refId=null,records=[],state=copy(initial),undoStack=[],redoStack=[],noteTimer;
const reference=()=>records.find(x=>x.id===refId);
const recordValid=r=>r&&typeof r.id==='string'&&r.id.length>0&&r.id.length<120&&typeof r.name==='string'&&r.name.length<=60&&r.name.trim()&&Number.isSafeInteger(r.at)&&r.at>=0&&r.at<8e15&&!invalid(r.s);
const cleanState=s=>({baseline:s.baseline??'classic',beanStart:beanStart(s),points:s.points?.map(list=>list.map(({x,delta,shift})=>shift===undefined?{x,delta}:{x,delta,shift}))??emptyPoints(),noCrack:!!s.noCrack,negativeC:!!s.negativeC,v:s.v.slice(),d:s.d.slice(),names:s.names.slice(),curve:s.curve?.slice()??[0,0,0,0,0,0]});
const uid=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,11);
function note(message){
 clearTimeout(noteTimer);$('notice').hidden=false;$('notice').textContent=message;
 noteTimer=setTimeout(()=>$('notice').hidden=true,3500)
}
function loadLocal(){
 try{
  let raw=JSON.parse(localStorage.getItem(libraryKey)??localStorage.getItem('s7x.studio.library.23')??localStorage.getItem('s7x.studio.library.22')??localStorage.getItem('s7x.studio.library.21')??localStorage.getItem('s7x.studio.library.2')??localStorage.getItem('s7x.studio.library.1')??'[]');
  if(!Array.isArray(raw)||!raw.every(recordValid))throw Error('records');
  records=raw;
  let d=JSON.parse(localStorage.getItem(draftKey)??localStorage.getItem('s7x.studio.draft.23')??localStorage.getItem('s7x.studio.draft.22')??localStorage.getItem('s7x.studio.draft.21')??localStorage.getItem('s7x.studio.draft.2')??localStorage.getItem('s7x.studio.draft.1')??'null');
  if(d&&!invalid(d.s)){
   dynamic=d.dynamic!==false;state=cleanState(d.s);
   if(!d.s.baseline&&!state.curve.some(Boolean)&&!state.points.some(a=>a.length))state.baseline='smooth';
   if(ids[d.selected])selected=Number(d.selected);
   if(ids[d.receiver])receiver=Number(d.receiver);
   comp=d.locked?receiver:-1;refId=records.some(r=>r.id===d.refId)?d.refId:null;
  }
 }catch{$('storageWarn').hidden=false}
}
function persist(){
 try{localStorage.setItem(draftKey,JSON.stringify({s:state,dynamic,selected,receiver,locked:comp!==-1,refId}))}
 catch{$('storageWarn').hidden=false}
}
function writeRecords(next){
 queueChanges(records,next);records=next;
 try{localStorage.setItem(libraryKey,JSON.stringify(next));return true}
 catch{$('storageWarn').hidden=false;return false}
}
function saveHistory(old){
 if(JSON.stringify(old)===JSON.stringify(state))return;
 undoStack.push(old);if(undoStack.length>100)undoStack.shift();redoStack=[]
}
function apply(next){
 const err=invalid(next);if(err){note(err);refresh();return false}
 const old=copy(state);state=next;saveHistory(old);refresh();return true
}
function travel(from,to){
 if(!from.length)return;
 to.push(copy(state));state=from.pop();refresh()
}
function choose(i){if(present(state,i)&&selected!==i){selected=i;refresh()}}
function toggleNoCrack(checked){
 endDrag();
 const next=copy(state),locked=comp>=0;
 if(checked===!!state.noCrack)return;
 next.noCrack=checked;
 if(locked)next.d[4]+=checked?next.d[5]:-next.d[5];
 if(checked&&next.d[4]>3599){
  refresh(false);note('合并后 B2 超过 59:59，请先调整总时长或切换到自由调整。');return
 }
 if(!checked&&invalid(next)){
  refresh(false);restoreFC(next,locked);return
 }
 if(apply(next)){
  if(checked)note(locked?'无一爆 · C 段时间已并入 B2，总时长不变':'无一爆 · 总时间仅计 A + B，B2 直接到下豆');
  else note('已恢复 FC 和 C 段');
 }
}
function refresh(save=true){
 const off=!!state.noCrack;
 if(off){
  if(selected===5)selected=4;
  if(receiver===5)receiver=4;
  if(comp===5)comp=4;
 }
 $('noCrack').checked=off;
 $('negativeC').disabled=off;$('negativeC').checked=signedC(state);
 $('fcSlot').classList.toggle('inactive',off);
 $('comp').options[5].disabled=off;$('comp').options[5].hidden=off;
 $('tempChart').setAttribute('aria-label',off?'无一爆，B2 直接到下豆，共五个区间':'豆表温度模拟曲线，标出一爆事件和下豆');
 $('phase').children[2].hidden=off;
 $('bank').setAttribute('aria-label',off?'A、B 各区间时长，C 段停用':'各区间时长，点击可输入分秒或拖动滑条调整');
 const ref=reference(),a=selected;
 $('total').lastElementChild.textContent=mmss(totalOf(state));
 $('total').lastElementChild.classList.toggle('long',totalOf(state)>=6000);
 $('total').setAttribute('aria-label','设置总时间，当前 '+mmss(totalOf(state)));
 for(const [i] of fields){
  const el=$('param'+i);
  if(document.activeElement!==el)el.value=i==='time'?mmss(state.d[0]):state.v[i]+'°C';
  el.disabled=(i==='time'&&comp===0)||(i===5&&off)
 }
 $('compWrap').hidden=comp<0;$('comp').value=String(receiver);
 $('free').setAttribute('aria-pressed',String(comp<0));$('lock').setAttribute('aria-pressed',String(comp>=0));
 $('compare').firstElementChild.textContent=ref?'对照 · '+ref.name:'选择对照';
 $('compare').title=ref?'更换或取消对照 · '+ref.name:'选择已保存的曲线';
 $('refName').hidden=$('difference').hidden=!ref;
 if(ref){
  $('refName').innerHTML='<span>'+html(ref.name)+'</span> '+mmss(totalOf(ref.s));
  $('refName').title='查看对照明细';
  const v=ref.s,matched=sameBounds(v,state,a);
  $('difference').innerHTML=matched?`<b>${ids[a]}</b><span>${fmt(rate(v,a))} → ${fmt(rate(state,a))}</span> ${delta(rate(state,a)-rate(v,a))}　明细`:'温区不同 · 查看对照';
  $('difference').title='对照曲线与当前曲线的区间明细';
 }
 $('undo').disabled=!undoStack.length;$('redo').disabled=!redoStack.length;
 $('hint').textContent=comp>=0?ids[comp]+' 自动补时，其他区间可调':a===0?'A0 使用起始豆表温度，投豆设定仅作虚线参考':ref&&!sameSizes(state,ref.s)?'两条曲线的温度边界不同，已保留各自分区':'点击数字直接编辑，拖动滑条按秒调整';
 for(let i=0;i<6;i++){
  const el=$('seg'+i),r=$('slider'+i),time=$('time'+i),sec=state.d[i],fixed=comp===i;
  el.classList.toggle('active',i===a);
  if(i===5){
   el.classList.toggle('inactive',off);el.setAttribute('aria-disabled',String(off));el.tabIndex=off?-1:0;
   if(off){
    time.disabled=r.disabled=true;
    el.querySelector('small').textContent='已停用';
    el.querySelector('.interval').textContent='无一爆';
    time.value='—';r.setAttribute('aria-valuetext','已停用');
    el.querySelector('.level').style.setProperty('--pct','0%');
    el.querySelector('em').hidden=true;
    el.querySelector('.reading b').textContent='—';
    el.querySelector('.reading').title='无一爆，不计算 C 段';
    continue
   }
  }
  el.querySelector('small').textContent=fixed?'自动补时':pointCount(state,i)?pointCount(state,i)+' 个点':curvature(state,i)?'旧版曲率':'';
  el.querySelector('.interval').textContent=band(state,i);
  el.querySelector('.interval').classList.toggle('wide',band(state,i).length>12);
  let n=fmt(rate(state,i));
  el.querySelector('.reading b').textContent=n;el.querySelector('.reading b').classList.toggle('wide',n.length>7);
  if(time!==document.activeElement)time.value=mmss(sec);
  time.disabled=r.disabled=fixed;
  if(!drag||drag.i!==i){
   let max=Math.max(sliderSeconds,Math.ceil(sec/60)*60,ref&&present(ref.s,i)?Math.ceil(ref.s.d[i]/60)*60:0),min=1;
   if(comp>=0&&!fixed){max=Math.min(max,sec+state.d[comp]-1);min=Math.max(1,sec+state.d[comp]-3599)}
   r.min=min;r.max=Math.min(max,3599);
  }
  r.value=String(sec);r.setAttribute('aria-valuetext',mmss(sec));
  const ratio=(sec-r.min)/Math.max(1,r.max-r.min),pct=v=>'calc('+v*100+'% + '+(9.5-19*v)+'px)';
  const control=el.querySelector('.level');
  control.style.setProperty('--pct',pct(ratio));
  const showBase=ref&&present(ref.s,i)&&ref.s.d[i]!=sec&&ref.s.d[i]>=Number(r.min)&&ref.s.d[i]<=Number(r.max);
  control.querySelector('em').hidden=!showBase;
  if(showBase)control.style.setProperty('--baseline',pct((ref.s.d[i]-r.min)/(r.max-r.min)));
  el.querySelector('.reading').title=i===0?'起始豆表温度至回温点的平均 RoR（°C / 30 秒）':'平均 RoR（°C / 30 秒）';
 }
 hideTip();renderPhone();renderModes();draw();if(save)persist()
}
const fields=[[0,'投豆温度','Charge Temp'],[1,'回温点','Turning Point'],['time','回温时间','Turning Time'],[5,'一爆(FC)事件温度',''],[6,'下豆温度','Drop Temp']];
let drag=null;
function editable(el,idx,asTime){
 el.addEventListener('focus',()=>{
  if(asTime)choose(idx);
  el.value=asTime?mmss(state.d[idx]):String(state.v[idx]);
  el.select()
 });
 el.addEventListener('click',()=>{if(el.selectionStart===el.selectionEnd)el.select()});
 el.addEventListener('keydown',e=>{
  if(e.key==='Enter'){e.preventDefault();el.blur()}
  if(e.key==='Escape'){el.value=asTime?mmss(state.d[idx]):String(state.v[idx]);el.blur()}
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){
   e.preventDefault();const k=(e.key==='ArrowUp'?1:-1)*(e.shiftKey?10:1);
   let out=copy(state),err='';
   if(asTime)err=durationChange(out,idx,out.d[idx]+k,comp);
   else out.v[idx]=+(out.v[idx]+(e.altKey?0.1:1)*k).toFixed(1);
   if(err||invalid(out))return note(err||invalid(out));
   el.value=asTime?mmss(out.d[idx]):String(out.v[idx]);apply(out);el.select()
  }
 });
 el.addEventListener('blur',()=>{
  const out=copy(state);let err='';
  if(asTime)err=durationChange(out,idx,seconds(el.value),comp);
  else out.v[idx]=celsius(el.value);
  if(err){note(err);refresh()}else apply(out);
  el.value=asTime?mmss(state.d[idx]):state.v[idx]+'°C'
 });
}
function endDrag(){
 if(drag){saveHistory(drag.old);drag=null;refresh()}
}
function init(){
 loadLocal();
 $('fields').innerHTML=fields.map(([i,cn,en])=>i===5?`<div class="param" id="fcSlot">
 <label for="param5" class="fcHead">${cn}</label>
 <div class="fcControls"><input type="text" autocomplete="off" id="param5" inputmode="decimal" aria-label="${cn}" title="一爆时的豆表温度，单位 °C"><label class="noCrack" title="无一爆，B2 直至下豆，仅计算 A 和 B"><input type="checkbox" id="noCrack" autocomplete="off" aria-label="No-Crack 无一爆"><span>No-Crack</span></label></div>
 </div>`:i===6?`<div class="param" id="dropSlot">
 <label for="param6" class="fcHead">${cn}</label>
 <div class="fcControls"><input autocomplete="off" aria-label="${cn}" id="param6" inputmode="decimal" title="下豆时的豆表温度 °C"><label class="noCrack negative" title="允许 C 段局部降温，或让下豆温度等于或低于 FC"><input id="negativeC" type="checkbox" autocomplete="off" aria-label="允许 C 段负 RoR"><span><span class="allowWord">允许 </span>C 段负 RoR</span></label></div>
 </div>`:`<label class="param"><span>${cn}<small>${en}</small></span><input autocomplete="off" aria-label="${cn}" id="param${i}" inputmode="${i==='time'?'text':'decimal'}" title="${i==='time'?'分:秒，或直接输入秒数':'温度 °C，支持一位小数'}"></label>`).join('');
 $('noCrack').onchange=e=>toggleNoCrack(e.target.checked);
 $('negativeC').onchange=e=>{
  if(state.noCrack)return;
  const next=copy(state);next.negativeC=e.target.checked;
  if(apply(next)&&!next.negativeC&&next.points[5].some(p=>p.shift))note('已暂停 C 段负 RoR 调整，重新勾选即可恢复。')
 };
 for(const [i] of fields)editable($('param'+i),i==='time'?0:i,i==='time');
 $('phase').innerHTML=[0,1,2].map(i=>'<button class="phaseBtn"></button>').join('');
 [...$('phase').children].forEach((el,i)=>el.onclick=()=>segments(i));
 $('comp').innerHTML=ids.map((id,i)=>`<option value="${i}">${id}</option>`).join('');
 $('bank').innerHTML=ids.map((id,i)=>`<div id="seg${i}" class="channel" tabindex="0" role="group" aria-label="${id} 区间"><strong>${id}<small></small></strong><span class="interval"></span>
 <input type="text" autocomplete="off" class="time digits" aria-label="${id} 时长" title="分:秒，或直接输入秒数" id="time${i}">
 <div class="level"><i></i><em hidden></em><input type="range" aria-label="${id} 秒数" step="1" min="1" max="${sliderSeconds}" id="slider${i}"></div>
 <div class="reading">平均 RoR <b></b></div></div>`).join('');
 ids.forEach((id,i)=>{
  const c=$('seg'+i),r=$('slider'+i);
  c.addEventListener('click',()=>choose(i));
  c.addEventListener('keydown',e=>{if(e.target===c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();choose(i)}});
  editable($('time'+i),i,true);
  r.addEventListener('focus',()=>choose(i));
  r.addEventListener('pointerdown',()=>{if(r.disabled)return;endDrag();choose(i);drag={i,old:copy(state)}});
  r.addEventListener('input',()=>{
   if(r.disabled)return;
   const next=copy(state),err=durationChange(next,i,Number(r.value),comp);
   if(err){note(err);refresh(false);return}
   selected=i;
   if(drag){state=next;refresh(false)}else apply(next)
  });
  r.addEventListener('change',endDrag);r.addEventListener('blur',endDrag)
 });
 window.addEventListener('pointerup',endDrag);window.addEventListener('pointercancel',endDrag);
 $('free').onclick=()=>{comp=-1;refresh()};$('lock').onclick=()=>{comp=receiver;refresh()};
 $('comp').onchange=()=>{receiver=comp=Number($('comp').value);refresh()};
 $('undo').onclick=()=>travel(undoStack,redoStack);$('redo').onclick=()=>travel(redoStack,undoStack);
 $('reset').onclick=()=>{comp=-1;selected=2;refId=null;apply(copy(initial));note('已恢复初始参数，曲线库保持不变')};
 $('close').onclick=closePanel;
 $('panel').addEventListener('click',e=>{if(e.target===$('panel')){const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closePanel()}});
 $('segments').onclick=()=>segments(group(selected));$('settings').onclick=settings;$('total').onclick=totalPanel;
 $('library').onclick=()=>library(false);$('compare').onclick=()=>library(true);
 $('save').onclick=()=>namePanel();$('difference').onclick=$('refName').onclick=details;
 $('importer').onchange=importRecords;$('help').onclick=help;
 document.addEventListener('keydown',e=>{
  if(e.isComposing||$('panel').open||e.target.matches('input,select,textarea'))return;
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
 });
 initPhone();bindCharts();refresh(false);initCloud();
 window.addEventListener('pagehide',persist);
 window.addEventListener('storage',e=>{if(e.key===libraryKey){
  try{const data=JSON.parse(e.newValue||'[]');if(Array.isArray(data)&&data.every(recordValid)){records=data;if(!reference())refId=null;refresh(false)}}catch{}
 }});
}
