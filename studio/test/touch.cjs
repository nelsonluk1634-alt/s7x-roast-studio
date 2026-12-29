const f=require('fs');
let phone=true,watchers=[];
const setup=f.readFileSync('test/dom.cjs','utf8').split('\nboot();')[0].replace('Object.assign(win.localStorage,storage)',`
   Object.assign(win.localStorage,storage);
   const style=win.getComputedStyle.bind(win);
   win.getComputedStyle=el=>el.id==='mInfo'?{display:phone?'flex':'none'}:style(el)
`).replace('class{observe(){}disconnect(){}}','class{constructor(cb){watchers.push(cb)} observe(){}disconnect(){}}');
eval(setup+`
size=[354,155,130];boot();
const ev=s=>app.window.eval(s);
const read=t=>ev('showTime('+t+')');
read(15);assert.equal($('mClock').textContent,'00:15');assert.equal($('mSpeed').textContent,'—');
read(220);assert.equal($('mClock').textContent,'03:40');assert($('mAt').textContent.includes('A2'));
assert.equal($('mSpeed').textContent,ev('fmt(geom.model.rolling(220))'));
assert.equal($('mBean').textContent,ev('fmt(geom.model.temp(220))'));
assert($('tooltip').hidden&&!$('mProbe').hidden);
click('mDismiss');assert($('mProbe').hidden&&!$('mInfo').classList.contains('readingNow'));
click('mSave');click('ok');click('mCompare');Q('.pick').click();read(220);
assert($('mRefBean').textContent.includes($('mBean').textContent));assert.equal($('mRefSpeed').textContent,$('mSpeed').textContent);
click('mCurve');assert($('mProbe').hidden);click('addPoint');
const chart=$('previewCurve'),touch=(x,y)=>({clientX:x,clientY:y,pointerId:3,pointerType:'touch',isPrimary:true});
const when=()=>$('ptTime').textContent;
chart.onpointerdown(touch(185,70));chart.onpointermove(touch(188,68));assert.equal(when(),'03:40');
chart.onpointermove(touch(209.5,70));assert.equal(when(),'03:50');
chart.onpointerup(touch(209.5,70));click('ptUp');
const v=$('bend').value;
size=[426,125,151];watchers.forEach(cb=>cb());
assert($('panel').open);assert.equal(when(),'03:50');assert.equal($('bend').value,v);
click('ptEarlier');click('ok');assert.equal(ev('geom.model.parts[2].points[0]'),69);
click('mUndo');assert.equal(ev('geom.model.parts[2].points.length'),0);
phone=false;size=[1100,350,265];watchers[0]();read(220);
assert(!$('tooltip').hidden&&$('mProbe').hidden);assert($('tooltip').textContent.includes('03:40'));
assert(!errors.length);app.window.close();
console.log('PASS: phone readout, comparison, touch slop, rotation during editing, apply/undo, desktop tooltip');
`)
