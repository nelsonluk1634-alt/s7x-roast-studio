function panel(name,body,big=false){
 hideTip();$('notice').hidden=true;
 const p=$('panel');p.className=big?'big':'';
 $('heading').textContent=name;$('content').innerHTML=body;
 if(!p.open)p.showModal();
 $('content').scrollTop=0;
}
function closePanel(){$('panel').close()}
const tail=(ok,left='',cancel='取消')=>`<div id="error" class="msg" role="alert"></div><div class="actions"><div>${left}</div><div><button id="cancel">${cancel}</button><button id="ok" class="primary">${ok}</button></div></div>`;
function handles(ok,cancel=closePanel){
 $('ok').onclick=ok;$('cancel').onclick=cancel
}
function restoreFC(next,locked){
 const pool=state.d[4],tempOK=next.v[5]>next.v[4]&&(signedC(next)||next.v[5]<next.v[6]);
 const timeOK=next.d[4]>=1;
 panel('恢复一爆事件',`<p>当前 B2 从 ${next.v[4]}°C 到 ${next.v[6]}°C。请确认一爆后 C 段的起点和时长。</p>
 <label class="full">一爆(FC)事件温度 °C<input id="restoreTemp" inputmode="decimal" value="${next.v[5]}"></label>
 <label class="mCheck negative"><input type="checkbox" id="restoreNegative" ${next.negativeC?'checked':''}>允许 C 段负 RoR</label>
 <label class="full">C 段时长<input id="restoreTime" value="${mmss(next.d[5])}"></label>
 <p class="mini">${locked?'总时间已锁定，恢复后的 B2 和 C 合计 '+mmss(pool)+'。':'恢复后，C 段时长会加入总时间。'}</p>${tail('恢复 FC 和 C 段')}`);
 function check(){
  const fc=celsius($('restoreTemp').value),sec=seconds($('restoreTime').value);
  const ready=copy(next);ready.negativeC=$('restoreNegative').checked;ready.v[5]=fc;ready.d[5]=sec;
  if(locked)ready.d[4]=pool-sec;
  let err=invalid(ready);
  if(!(fc>next.v[4]))err='FC 温度应高于 '+next.v[4]+'°C。';
  else if(locked&&sec>=pool)err='请为 B2 留出至少 1 秒，或先解除总时长锁定。';
  $('error').textContent=err;$('ok').disabled=!!err;return err?null:ready
 }
 $('restoreNegative').oninput=$('restoreTemp').oninput=$('restoreTime').oninput=check;check();
 handles(()=>{const ready=check();if(ready&&apply(ready))closePanel()});
 const field=$(tempOK&&!timeOK?'restoreTime':'restoreTemp');field.focus();field.select()
}
function settings(){
 const old=copy(state);let edit=copy(state);
 panel('区间设置',`<p>相邻区间共用同一个温度边界。修改后保留每段时长，按新温差计算平均 RoR。</p>
 <div class="sectionEdit"><div>
 <div class="editor"><label for="startBT">起始豆表 <small>°C</small></label><input inputmode="decimal" autocomplete="off" id="startBT" value="${beanStart(old)}">${boundaries.map((name,i)=>`<label for="bound${i}">${name} <small>°C</small></label><input inputmode="decimal" autocomplete="off" aria-label="${i===5?name:name+' 温度'}" id="bound${i}" value="${old.v[i]}">`).join('')}</div>
 <label class="mCheck negative"><input type="checkbox" id="boundNegative" ${old.negativeC?'checked':''} ${old.noCrack?'disabled':''}>允许 C 段负 RoR</label>
 <h3>阶段名称</h3><div class="names">${old.names.map((s,i)=>`<label for="name${i}">${'ABC'[i]}</label><input maxlength="18" aria-label="${'ABC'[i]} 阶段名称" id="name${i}" value="${html(s)}">`).join('')}</div></div>
 <div><div class="rowline"><strong>修改预览</strong><small>°C / 30 秒</small></div><div id="preview"></div>
 <div class="subtle">已保存的曲线会保留原有的区间和时长。修改仅应用到当前模拟。</div></div></div>
 ${tail('应用到模拟器','<button id="standard">恢复默认分区</button>')}`,true);
 if(old.noCrack){
  for(const id of ['bound5','name2']){
   $(id).disabled=true;$(id).classList.add('dormant');
   $('content').querySelector('label[for="'+id+'"]').classList.add('dormant')
  }
  $('content').querySelector('.subtle').textContent='No-Crack 已开启，B2 直接到下豆。FC 和 C 段暂停使用，已保存的曲线不受影响。';
 }
 function update(){
  edit.negativeC=$('boundNegative').checked;edit.beanStart=celsius($('startBT').value);
  edit.v=boundaries.map((_,i)=>old.noCrack&&i===5?old.v[i]:celsius($('bound'+i).value));edit.names=old.names.map((_,i)=>$('name'+i).value.trim());
  const err=invalid(edit);
  $('error').textContent=err;$('ok').disabled=!!err;
  edit.v.forEach((n,i)=>$('bound'+i).classList.toggle('changed',old.v[i]!==n));
  if(err){$('preview').innerHTML='<p class="mismatch">'+err+'</p>';return}
  $('preview').innerHTML=`<div class="tableWrap"><table><thead><tr><th>区间</th><th>温度范围</th><th>修改前</th><th>修改后</th></tr></thead><tbody>${activeIds(edit).map((id,i)=>`<tr class="${sameBounds(old,edit,i)?'':'changed'}"><td>${id}</td><td>${band(edit,i)}</td><td>${fmt(rate(old,i))}</td><td>${fmt(rate(edit,i))}</td></tr>`).join('')}</tbody></table></div>`+
  '<p class="mini">'+['A0 + A1 + A2','B1 + B2','C'].slice(0,old.noCrack?2:3).map((a,i)=>a+'　'+html(edit.names[i])).join('<br>')+'</p>'
 }
 $('standard').onclick=()=>{
  for(let i=2;i<=(old.noCrack?4:5);i++)$('bound'+i).value=initial.v[i];
  initial.names.slice(0,old.noCrack?2:3).forEach((n,i)=>$('name'+i).value=n);update()
 };
 $('content').querySelectorAll('input').forEach(el=>{el.oninput=update;if(el.type!=='checkbox')el.onfocus=()=>el.select()});
 handles(()=>{update();if(!invalid(edit)&&apply(edit))closePanel()});
 update()
}
function totalPanel(){
 panel('设定总时间',`<p>输入目标时长，选择如何分配与当前曲线的时间差。</p>
 <label class="full">目标总时间<input class="compactTotal" autocomplete="off" id="goal" value="${mmss(totalOf(state))}"></label><p class="mini">可输入分:秒，也可直接输入秒数。</p>
 <label class="full">调整方式<select id="assign"><option value="after">保持回温时间，按比例调整 A1 至 ${state.noCrack?'B2':'C'}</option><option value="all">按原比例调整所有区间</option>${activeIds(state).map((id,i)=>`<option value="${i}">只调整 ${id}（${band(state,i)}）</option>`).join('')}</select></label>
 <div id="newTime"></div>${tail('应用时间')}`);
 if(comp>=0)$('assign').value=String(comp);
 function update(){
  const obj=distribute(state,seconds($('goal').value),$('assign').value);
  $('newTime').innerHTML=obj?'<div class="tableWrap"><table><thead><tr><th>区间</th><th>原时长</th><th>新时长</th><th>新 RoR</th></tr></thead><tbody>'+activeIds(state).map((id,i)=>`<tr><td>${id}</td><td>${mmss(state.d[i])}</td><td class="${obj.d[i]!==state.d[i]?'accent':''}">${mmss(obj.d[i])}</td><td>${fmt(rate(obj,i))}</td></tr>`).join('')+'</tbody></table></div>':'';
  $('ok').disabled=!obj;$('error').textContent=obj?'':'请检查时间格式或更换分配方式，每个区间至少保留 1 秒。';
  return obj
 }
 $('goal').oninput=update;$('assign').onchange=update;update();
 handles(()=>{let next=update();if(next&&apply(next))closePanel()});
 $('goal').onkeydown=e=>{if(e.key==='Enter')$('ok').click()};
 $('goal').focus();$('goal').select()
}
function namePanel(id){
 const rec=records.find(r=>r.id===id),s=rec?rec.s:state;
 let suggested=(s.noCrack?'无一爆 · ':'')+s.v[0]+'°C · '+mmss(totalOf(s)),n=1,unique=suggested;
 while(records.some(r=>r.name===unique))unique=suggested+' ('+(++n)+')';
 panel(rec?'重命名曲线':'保存当前曲线',`<label class="full">曲线名称<input id="profileName" maxlength="60" autocomplete="off" value="${html(rec?rec.name:unique)}"></label>
 <div class="snapshot"><span>投豆 ${s.v[0]}°C</span><span>回温 ${mmss(s.d[0])}</span><span>${s.noCrack?'无一爆':'FC '+s.v[5]+'°C'}</span><span>下豆 ${s.v[6]}°C</span>${signedC(s)?'<span>允许 C 段负 RoR</span>':''}<span>总时间 ${mmss(totalOf(s))}</span></div>
 <p class="mini" style="margin-top:16px">${rec?'原有参数不会改变。':'保存一份独立的模拟曲线，包括起始豆表温度、控制点、一爆设置、区间时长、温度边界和阶段名称。保存后可在「选择对照」中调取。'}</p>${tail(rec?'保存名称':'保存到曲线库')}`);
 const el=$('profileName');el.focus();el.select();
 handles(()=>{
  const name=el.value.trim();
  if(!name||records.some(r=>r.id!==id&&r.name===name)){$('error').textContent=name?'该名称已存在，请换一个名称。':'请输入曲线名称。';return}
  const ok=writeRecords(rec?records.map(r=>r.id===id?{...r,name}:r):[{id:uid(),name,at:Date.now(),s:copy(state)},...records]);
  refresh();if(rec)library(false);else closePanel();
  note(!ok?'仅在此页面临时保留，请导出备份。':rec?'名称已更新':'已保存「'+name+'」')
 },rec?()=>library(false):closePanel);
 el.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('ok').click()}
}
function library(pick=false){
 panel(pick?'选择对照曲线':'曲线库',`<div class="tools"><input id="search" type="search" placeholder="搜索曲线名称" aria-label="搜索曲线名称"><button id="import">@@Upload@@导入</button><button id="export" ${records.length?'':'disabled'}>@@Download@@导出备份</button></div>
 <div id="syncBar" hidden><span id="syncStatus"></span><button id="syncNow">立即同步</button></div><div id="items"></div><p class="mini">${pick?'选择后用虚线叠加，当前模拟参数保持不变。':'' + (hosted?'已保存的曲线在设备间同步。未保存的调整仅保留在此设备。':'曲线保存在当前浏览器中，换设备前请先导出备份。') + ''}</p>
 <div class="actions"><div>${reference()?'<button id="unset" class="danger">取消对照</button><button id="more">对照明细</button>':''}</div><button class="primary" id="fromShelf">保存当前曲线</button></div>`,true);
 $('import').onclick=()=>{$('importer').click()};$('export').onclick=exportRecords;
 $('fromShelf').onclick=()=>namePanel();
 if(reference()){$('unset').onclick=unset;$('more').onclick=details}
 function list(){
  const query=$('search').value.trim().toLowerCase();
  const arr=records.filter(r=>r.name.toLowerCase().includes(query));
  $('items').innerHTML='';
  if(!arr.length){$('items').innerHTML='<p class="empty">'+(query?'没有匹配的曲线':'曲线库是空的。先保存当前模拟，再选择它作为对照。')+'</p>';return}
  arr.forEach(r=>{
   const entry=document.createElement('div'),s=r.s;
   entry.className='entry'+(refId===r.id?' activeRef':'');
   const changed=ids.filter((_,i)=>present(state,i)&&present(s,i)&&!sameBounds(state,s,i));
   const stamp=new Date(r.at).toLocaleString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
   entry.innerHTML=`<div class="meta"><strong>${html(r.name)} ${refId===r.id?'<span class="accent"> · 对照中</span>':''}</strong>
   <div class="details">${stamp}　${s.baseline==='smooth'?'平滑':'旧版'}　投豆 ${s.v[0]}°C　总时间 ${mmss(totalOf(s))}　A2　${band(s,2)}　${s.noCrack?'无一爆':'FC '+s.v[5]+'°C'}
   ${changed.length?'<br><span class="accent">'+changed.join('、')+' 温区不同</span>':''}</div></div>
   <div class="tools">${pick?'':'<button class="edit">重命名</button><button class="delete">删除</button><button class="load">载入</button>'}
   <button class="pick primary">${pick?'选为对照':'对照'}</button></div>`;
   entry.querySelector('.pick').onclick=()=>{refId=r.id;closePanel();refresh();note('正在对照「'+r.name+'」')};
   if(!pick){
    entry.querySelector('.load').onclick=()=>{refId=refId===r.id?null:refId;comp=-1;closePanel();apply(cleanState(s));note('已载入副本，修改不会覆盖原曲线')};
    entry.querySelector('.edit').onclick=()=>namePanel(r.id);
    entry.querySelector('.delete').onclick=()=>{
     panel('删除曲线',`<p>确定从曲线库删除「${html(r.name)}」？当前模拟不会改变。${hosted?'删除也会同步到其他设备。':''}</p>${tail('确认删除')}`);
     handles(()=>{if(refId===r.id)refId=null;writeRecords(records.filter(x=>x.id!==r.id));refresh();library()},()=>library())
    }
   }
   $('items').append(entry)
  })
 }
 $('search').oninput=list;list();openSync()
}
function unset(){refId=null;closePanel();refresh();note('已取消对照')}
function details(){
 const r=reference();if(!r)return;
 const s=r.s,rows=state.noCrack&&s.noCrack?activeIds(state):ids;
 const timing=(r,i)=>present(r,i)?mmss(r.d[i]):'—';
 const speed=(r,i)=>present(r,i)?fmt(rate(r,i)):'—';
 const mode=r=>r.noCrack?'无一爆':'FC '+r.v[5]+'°C';
 panel('对照明细',`<div class="rowline"><strong>${html(r.name)}</strong><button id="changeRef" class="accent">更换对照</button></div>
 <div class="snapshot"><span>对照 ${mmss(totalOf(s))} · ${mode(s)}</span><span>当前 ${mmss(totalOf(state))} · ${mode(state)}</span><em>相差 ${signedTime(totalOf(state)-totalOf(s))}</em></div>
 ${sameSizes(s,state)?'':'<p class="mismatch">部分区间温度边界不同，保留各自的原始定义。不同温区不计算 RoR 差值。</p>'}
 <div class="tableWrap"><table><thead><tr><th>区间</th><th>对照温区</th><th>当前温区</th><th>对照时长</th><th>当前时长</th><th>对照 RoR</th><th>当前 RoR</th><th>Δ RoR</th></tr></thead><tbody>
 ${rows.map((id,i)=>`<tr class="${i===selected?'changed':''}"><td>${id}</td><td>${band(s,i)}</td><td>${band(state,i)}</td><td>${timing(s,i)}</td><td>${timing(state,i)}</td><td>${speed(s,i)}</td><td>${speed(state,i)}</td><td>${sameBounds(s,state,i)?delta(rate(state,i)-rate(s,i)):'—'}</td></tr>`).join('')}
 </tbody></table></div><p class="mini">Δ RoR = 当前区间平均值 − 对照区间平均值，单位为 °C / 30 秒。A0 使用起始豆表温度计算。</p>
 <div class="actions"><button id="clearRef" class="danger">取消对照</button><button class="primary" id="done">返回模拟器</button></div>`,true);
 $('changeRef').onclick=()=>library(true);$('clearRef').onclick=unset;$('done').onclick=closePanel
}
function exportRecords(){
 const file=JSON.stringify({format:'s7x-roast-library',version:1,records},null,2);
 const url=URL.createObjectURL(new Blob([file],{type:'application/json'})),a=document.createElement('a');
 a.href=url;a.download='S7X-Library-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
async function importRecords(){
 const input=$('importer'),file=input.files[0];if(!file)return;
 input.value='';
 try{
  if(file.size>1.5e7)throw Error();
  const parsed=JSON.parse(await file.text());
  if(parsed.format!=='s7x-roast-library'||parsed.version!==1||!Array.isArray(parsed.records)||!parsed.records.every(recordValid))throw Error();
  const next=[],seen=new Map(records.map(r=>[r.id,r])),names=new Set(records.map(r=>r.name));
  for(const r of parsed.records){
   if(seen.has(r.id)&&JSON.stringify(cleanState(seen.get(r.id).s))===JSON.stringify(cleanState(r.s)))continue;
   let name=r.name,idx=1;while(names.has(name))name=r.name.slice(0,48)+' ('+(++idx)+')';
   const rec={id:seen.has(r.id)?uid():r.id,at:r.at,name,s:cleanState(r.s)};
   next.push(rec);names.add(name);seen.set(rec.id,rec)
  }
  if(!next.length){library();$('items').insertAdjacentHTML('beforebegin','<p class="subtle">备份中没有新曲线。</p>');return}
  const ok=writeRecords([...next,...records]);library();
  $('items').insertAdjacentHTML('beforebegin','<p class="subtle">已导入 '+next.length+' 条曲线。'+(ok?'':'浏览器存储不足，请保留备份。')+'</p>')
 }catch{
  library();$('items').insertAdjacentHTML('beforebegin','<p class="mismatch">无法读取，请使用本工具导出的 JSON 备份文件。</p>')
 }
}
function help(){
 panel('计算说明',`<p class="lead">平均 RoR =（终点温度 − 起点温度）× 30 ÷ 区间秒数</p>
 <ul><li>动态 RoR = 当前模拟豆表温度 − 30 秒前的模拟豆表温度。红线从投豆后 30 秒开始，跨区间时连续计算。灰色短虚线是平均值，深灰点划线是对照。</li>
 <li>沿图表拖动可查看时刻、温度和两种 RoR。选中图表后左右键移动一秒。区间卡片始终显示平均值。</li>
 <li>每段可在红线上点按或用「添加一点」增加最多 5 个控制点。左右拖动控制点改时间，上下拖动改 RoR，斜向同时调整。可用 ±1s 按钮或键盘方向键微调，控制点不可越过相邻点。滑条和 ±0.1 按钮调整同一读数，保持本段温差和时长。区间边界固定，30 秒窗口可以跨段。缩短时长后按相对位置换算，空间不足时暂停多余点。</li>
 <li>豆表温度全程为实线。投豆设定至 TP 的虚线只作参考。A0 起始豆表默认取示例炉的 64.4°C，可在区间设置中修改。默认曲线按所有区间的时长和温差共同计算。区间平均 RoR 逐段降低时，未手动调节的动态 RoR 也平滑下降。若后段平均值更高，曲线会保留所需的回升。</li>
 <li>旧曲线沿用原来的时长、温度与控制点设置。新版会重新计算点间走势，动态读数可能与旧版不同。使用旧版基线的曲线仍可在「曲率」中预览全程平滑。</li>
 <li>温度图平滑连接模拟节点，体现目标节奏。实际设备的热力响应、火力与一爆时刻仍需实测。</li>
 <li>A = A0 + A1 + A2，B = B1 + B2，C 从一爆(FC)事件温度到下豆。区间边界可在「区间设置」修改。</li>
 <li>勾选 No-Crack（无一爆）会停用 FC 和 C 段，B2 直至下豆。自由调整时总时间只计 A + B。锁定总时长时，C 的时间并入 B2，恢复一爆时再从 B2 划回。</li><li>保存和重新载入时保留一爆设置。</li>
 <li>允许 C 段负 RoR 后，下豆温度可以低于或等于 FC，也可在 C 段用控制点模拟局部降温。关闭后暂停这部分控制点调整，重新勾选即可恢复。C 段开头仍取过去 30 秒温差，可能包含 B2 的升温。</li>
 <li>各段时间滑条默认可调至 05:00。锁定总时长时还受补时区间限制。时间输入支持分:秒或纯秒数。用方向键微调，按住 Shift 每次调 10 秒。若要超过滑条量程，请直接输入时间。</li>
 <li>「自由调整」只改变当前区间。「锁定总时长」由指定区间自动补时，每段至少保留 1 秒。点击总时间可按比例重新分配。</li>
 <li>「保存当前曲线」会创建快照。选择对照后，灰色虚线及滑条上的细线显示已保存的方案。关闭页面前可在曲线库中导出备份。</li></ul>
 <p class="mini">独立模拟工具，未连接烘焙机。机型标志取自 <a href="https://www.stronghold.coffee/product/s7x.sq" target="_blank" rel="noopener noreferrer">Stronghold S7X 产品页</a>。</p>`)
}
init();

function segments(focus){
 const s=state,t=totalOf(s),ts=cumulative(s),dur=wholePhase(s);
 panel('分段明细',`<div class="rowline"><strong>总时间　${mmss(t)}　${s.noCrack?'无一爆':'FC '+s.v[5]+'°C'}</strong><button id="goSettings" class="accent">区间设置</button></div>
 <div class="tableWrap"><table><thead><tr><th>阶段</th><th>区间</th><th>时长</th><th>占比</th></tr></thead><tbody>
 ${dur.map((d,i)=>`<tr class="${i===focus?'changed':''}"><td><span class="phaseLong">${'ABC'[i]}　${html(s.names[i])}</span><span class="phaseShort">${i<2?'【'+'AB'[i]+'】':'C　'+html(s.names[i])}</span></td><td>${['A0 + A1 + A2','B1 + B2','C'][i]}</td><td>${mmss(d)}</td><td>${(100*d/t).toFixed(1)}%</td></tr>`).join('')}</tbody></table></div>
 <h3>时间与温度</h3><div class="tableWrap"><table><thead><tr><th>区间</th><th>温度范围</th><th>起始</th><th>结束</th><th>时长</th><th>平均 RoR</th><th>控制点</th></tr></thead><tbody>
 ${activeIds(s).map((id,i)=>`<tr class="${group(i)===focus?'changed':''}"><td>${id}</td><td>${band(s,i)}</td><td>${mmss(ts[i])}</td><td>${mmss(ts[i+1])}</td><td>${mmss(s.d[i])}</td><td>${fmt(rate(s,i))}</td><td>${pointCount(s,i)}</td></tr>`).join('')}</tbody></table></div>
 <p class="mini">平均 RoR 的单位为 °C / 30 秒。A0 使用起始豆表温度。投豆设定为 ${s.v[0]}°C，仅作虚线参考。</p>
 <div class="actions"><div>${reference()?'<button id="goDiff">对照明细</button>':''}</div><button class="primary" id="done">返回模拟器</button></div>`,true);
 $('done').onclick=closePanel;$('goSettings').onclick=settings;
 if(reference())$('goDiff').onclick=details
}
