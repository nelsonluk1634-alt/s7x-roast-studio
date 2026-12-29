function phoneProbe(t,i,temp,speed,ref){
 const pair=ref&&t<=ref.last,unit=v=>v==null?'—':fmt(v);
 $('mAt').textContent=(i<0?'对照':ids[i])+' · 时间';
 $('mClock').textContent=mmss(t);
 $('mBean').textContent=unit(temp);
 $('mSpeed').textContent=unit(speed);
 $('mRefBean').textContent=pair?'对照 '+unit(ref.temp(t)):'';
 $('mRefSpeed').textContent=pair?unit(ref.rolling(t)):'';
 $('mProbe').hidden=false;
 $('mInfo').classList.add('readingNow')
}
function renderPhone(){
 const a=selected,sec=state.d[a],fixed=comp===a,ref=reference(),s=$('slider'+a),r=$('mRange');
 $('mTotal').lastElementChild.textContent=mmss(totalOf(state));
 $('mMode').classList.toggle('locked',comp>=0);
 $('mMode').querySelector('span').textContent=comp<0?'自由调整':ids[comp]+' 补时';
 $('mUndo').disabled=!undoStack.length;
 for(const i of ['mCompare','mCompareWide'])$(i).classList.toggle('accent',!!ref);
 $('mCurve').setAttribute('aria-label','编辑 '+ids[a]+' 区间曲率');
 $('mBand').textContent=ids[a]+'　'+band(state,a);
 $('mRate').textContent=fmt(rate(state,a));
 $('mRate').classList.toggle('longRate',$('mRate').textContent.length>5);
 const t=$('mTime');
 if(document.activeElement!==t)t.value=mmss(sec);
 t.disabled=fixed;
 $('mSlide').hidden=fixed;$('mFixed').hidden=!fixed;
 r.min=s.min;r.max=s.max;r.disabled=fixed;r.value=sec;r.setAttribute('aria-valuetext',mmss(sec));
 r.style.setProperty('--fill',100*(sec-Number(r.min))/Math.max(1,r.max-r.min)+'%');
 $('mMinus').disabled=fixed||sec<=Math.max(1,+r.min);
 $('mPlus').disabled=fixed||sec>=3599||comp>=0&&state.d[comp]===1;
 for(const [i,btn] of [...$('mTabs').children].entries()){
  btn.disabled=!present(state,i);btn.setAttribute('aria-pressed',String(i===a));
  btn.lastElementChild.textContent=btn.disabled?'—':mmss(state.d[i]);
  btn.setAttribute('aria-label',ids[i]+' '+(btn.disabled?'停用':band(state,i)+' '+mmss(state.d[i]))+(comp===i?' 自动补时':''));
 }
 $('mDelta').hidden=!ref;
 if(ref){
  const same=sameBounds(state,ref.s,a);
  $('mDelta').innerHTML=same?'对照差值 <b>'+ids[a]+'　'+signedTime(sec-ref.s.d[a])+'</b><b class="accent">RoR　'+delta(rate(state,a)-rate(ref.s,a))+'</b>':'温区不同 · 查看对照明细';
 }
}
function phoneParams(){
 const before=copy(state),locked=comp>=0;
 panel('烘焙参数',`<div class="mForm"><label for="mpBT">起始豆表 · °C</label><input id="mpBT" inputmode="decimal" value="${beanStart(before)}">
 ${fields.map(([i,cn])=>`<label for="mp${i}">${cn}${i==='time'?'':' · °C'}</label><input id="mp${i}" inputmode="${i==='time'?'text':'decimal'}" value="${i==='time'?mmss(before.d[0]):before.v[i]}" ${i==='time'&&comp===0?'disabled':''}>${i===5?'<label class="mCheck"><input type="checkbox" id="mOff" '+(before.noCrack?'checked':'')+'>No-Crack · 无一爆</label>':''}`).join('')}
 <label class="mCheck negative"><input type="checkbox" id="mNegative" ${before.negativeC?'checked':''}>允许 C 段负 RoR</label>
 </div><p class="mini" id="mExplain"></p>${tail('应用','<button id="mBounds">区间设置</button>')}`);
 function check(){
  const next=copy(before),off=$('mOff').checked;
  $('mp5').disabled=off;
  $('mNegative').disabled=off;next.negativeC=$('mNegative').checked;
  $('mp5').previousElementSibling.classList.toggle('dormant',off);
  $('mExplain').textContent=off?'B2 直接到下豆，FC 和 C 段停用。'+(locked?'锁定总时间时 C 的时长并入 B2。':'仅计 A、B 两段。'):'一爆至下豆为发展期，时长 '+mmss(before.d[5])+'。';
  if(!off&&next.negativeC)$('mExplain').textContent='下豆温度可等于或低于 FC。也可以在 C 段曲率中将控制点调至零以下。';
  for(const i of [0,1,5,6])if(i!==5||!off)next.v[i]=celsius($('mp'+i).value);
  next.beanStart=celsius($('mpBT').value);next.noCrack=off;
  if(locked&&off!==before.noCrack)next.d[4]+=off?before.d[5]:-before.d[5];
  let err='';
  if(comp!==0)err=durationChange(next,0,seconds($('mptime').value),off&&comp===5?4:comp);
  if(!off&&next.d[4]<1)err='B2 用时不足，请先延长 B2 或解除总时间锁定。';
  err=err||invalid(next);
  $('error').textContent=err;$('ok').disabled=$('mBounds').disabled=!!err;
  return err?null:next
 }
 $('content').querySelectorAll('input').forEach(el=>{el.oninput=check;if(el.type!=='checkbox')el.onfocus=()=>el.select()});
 $('mOff').onchange=check;check();
 function commit(){const next=check();if(next&&apply(next)){closePanel();return true}}
 handles(commit);$('mBounds').onclick=()=>{if(commit())settings()};
}
function modes(){
 panel('时间模式',`<div class="mMenu"><button id="mf">自由调整 <span>${comp<0?'✓':''}</span></button><button id="ml">锁定总时长 · ${mmss(totalOf(state))} <span>${comp>=0?'✓':''}</span></button></div>
 <label class="full">自动补时区间<select id="mr">${activeIds(state).map((id,i)=>`<option value="${i}" ${i===receiver?'selected':''}>${id}　${band(state,i)}</option>`).join('')}</select></label><p class="mini">选择补时区间后，点「锁定总时长」生效。</p>`);
 $('mf').onclick=()=>{closePanel();$('free').click()};
 $('ml').onclick=()=>{receiver=+$('mr').value;closePanel();$('lock').click()}
}
function phoneMenu(){
 const options=[['区间设置',settings],['烘焙参数',phoneParams],['分段明细',()=>segments(group(selected))],['时间模式',modes],['重做',()=>travel(redoStack,undoStack)],['重置模拟',()=>$('reset').click()],['计算说明',help]];
 panel('设置',`<div class="mMenu">${options.map(([s],i)=>`<button id="mm${i}" ${i===4&&!redoStack.length?'disabled':''}>${s} @@ChevronRight@@</button>`).join('')}</div><p class="mini" id="offlineInfo"></p>`);
 options.forEach(([,fn],i)=>$('mm'+i).onclick=()=>{closePanel();fn()});
 showOffline();
}
function initPhone(){
 $('mCurve').onclick=shapePanel;
 $('mDismiss').onclick=hideTip;
 $('mTabs').innerHTML=ids.map(id=>'<button><b>'+id+'</b><span></span></button>').join('');
 [...$('mTabs').children].forEach((b,i)=>b.onclick=()=>choose(i));
 const r=$('mRange'),t=$('mTime');
 const act=(n,sliding=false)=>{
  const next=copy(state),err=durationChange(next,selected,n,comp);
  if(err){note(err);refresh(false);return}
  if(sliding&&drag){state=next;refresh(false)}else apply(next)
 };
 t.onfocus=()=>t.select();t.onclick=()=>t.select();
 t.onkeydown=e=>{if(e.key==='Escape')t.value=mmss(state.d[selected]);if(['Enter','Escape'].includes(e.key))t.blur()};
 t.onblur=()=>{act(seconds(t.value));t.value=mmss(state.d[selected])};
 r.onpointerdown=()=>{endDrag();drag={i:selected,old:copy(state)}};
 r.oninput=()=>act(+r.value,true);r.onchange=r.onblur=endDrag;
 $('mMinus').onclick=()=>act(state.d[selected]-1);$('mPlus').onclick=()=>act(state.d[selected]+1);
 $('mMode').onclick=$('mFixed').onclick=modes;
 $('mParams').onclick=$('mParamsWide').onclick=phoneParams;
 $('mTotal').onclick=totalPanel;$('mUndo').onclick=()=>travel(undoStack,redoStack);
 $('mSave').onclick=()=>namePanel();$('mDelta').onclick=details;
 $('mLib').onclick=$('mLibWide').onclick=()=>library();
 $('mCompare').onclick=$('mCompareWide').onclick=()=>library(true);
 $('mSettings').onclick=$('mSettingsWide').onclick=phoneMenu;
 $('mHome').onclick=$('mSegments').onclick=()=>segments(group(selected));
}

