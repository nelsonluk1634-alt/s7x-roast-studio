const fs1=require('fs');
eval(fs1.readFileSync('test/dom.cjs','utf8').split('\nboot();')[0]+`
boot();
const ev=s=>app.window.eval(s);
const model=()=>ev('geom.model');
assert(!$('negativeC').checked);
for(let i=0;i<6;i++){
 assert.equal(+$('slider'+i).max,300);
 slider(i,300);assert.equal($('time'+i).value,'05:00');
 $('mTabs').children[i].click();assert.equal(+$('mRange').max,300);
 E($('mRange'),'pointerdown');input('mRange',299);input('mRange',300);E($('mRange'),'pointerup');
 assert.equal($('mTime').value,'05:00')
}
assert.equal(Q('#total b').textContent,'30:00');
field('time4','05:20');assert.equal($('time4').value,'05:20');
click('reset');field('param6','201');assert.equal($('param6').value,'207°C');
const unmodified=model();click('negativeC');
for(let t=0;t<=600;t++)assert.equal(model().temp(t),unmodified.temp(t));
field('param6','201');click('seg5');
assert.equal($('param6').value,'201°C');assert.equal($('mRate').textContent,'−1.00');
assert.equal(model().temp(540),203);assert.equal(model().temp(600),201);
assert(model().rolling(600)<0);assert(model().rolling(540)>0);
assert(ev('geom.R(0)')<ev('geom.R(geom.model.rolling(600))'));
for(let t=1;t<=540;t++)assert(model().temp(t)>model().temp(t-1));
for(let t=541;t<=600;t++)assert(model().temp(t)<=model().temp(t-1));
snapshot('negative');
click('negativeC');assert($('negativeC').checked);assert.equal($('param6').value,'201°C');
click('showAverage');assert(ev('geom.R(-1)')>ev('geom.R(0)'));snapshot('averageNegative');
click('showDynamic');click('noCrack');assert($('negativeC').disabled);assert(!$('negativeC').checked);
assert.equal(model().parts.length,5);click('noCrack');assert($('negativeC').checked);
click('seg5');click('settings');assert($('boundNegative').checked);input('bound6','203');click('ok');
assert.equal(model().rolling(600),0);assert.equal($('mRate').textContent,'0.00');
click('shape');click('addPoint');input('bend',-1.2);
assert.equal(+$('bend').value,-1.2);click('ok');
assert.equal(ev('fmt(geom.model.rolling(570))'),'−1.20');assert.equal(model().temp(600),203);
click('reset');click('seg5');click('shape');click('ptNegative');click('addPoint');
input('bend',-1.5);assert.equal(+$('bend').value,-1.5);
assert.equal($('bendLabel').querySelector('b').textContent,'−1.50');
click('ptUp');assert.equal(+$('bend').value,-1.4);
click('ok');assert($('negativeC').checked);
assert.equal(ev('fmt(geom.model.rolling(570))'),'−1.40');
assert.equal(model().temp(600),207);assert.equal($('mRate').textContent,'2.00');
click('undo');assert(!$('negativeC').checked);click('redo');
click('negativeC');assert(model().rolling(570)>0);click('negativeC');assert(model().rolling(570)<0);
click('shape');for(let k=0;k<4;k++)click('addPoint');assert($('addPoint').disabled);
for(let j=0;j<5;j++){
 Q('[data-index="'+j+'"]').click();input('bend',-1-j*.1);
}
for(let j=0;j<5;j++){
 Q('[data-index="'+j+'"]').click();assert.equal(+$('bend').value,-1-j*.1)
}
click('ok');click('save');input('profileName','C 负值');click('ok');
savedata();size=[366,172,112];boot();
assert($('negativeC').checked);assert.equal(ev('state.points[5].length'),5);
click('reset');click('compare');Q('.pick').click();assert(ev('geom.R(-1)')>ev('geom.R(0)'));
click('library');Q('.load').click();click('seg5');assert($('negativeC').checked);
click('shape');click('flat');click('ok');click('mParams');assert($('mNegative').checked);
click('mOff');assert($('mNegative').disabled);click('mOff');
input('mp6','202.2');click('mNegative');assert($('ok').disabled);
click('mNegative');assert(!$('ok').disabled);click('ok');assert.equal($('mRate').textContent,'−0.40');
snapshot('phoneNegative');click('shape');click('addPoint');input('bend',-1.2);
fs.writeFileSync('test/signedPoints.png',views.previewCurve.toBuffer('image/png'));click('ok');
assert.equal(ev('fmt(geom.model.rolling(570))'),'−1.20');assert.equal(model().temp(600),202.2);
assert(!errors.length);app.window.close();
console.log('PASS: 5 min sliders, signed C above/equal/below FC, 5 points, toggles, No-Crack, save, restore, comparison, mobile')
`)
