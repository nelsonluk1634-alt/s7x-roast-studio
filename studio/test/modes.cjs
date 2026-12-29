const fs1=require('fs');const code=fs1.readFileSync('test/dom.cjs','utf8').split('\nboot();')[0];
eval(code+`
const total=()=>Q('#total b').textContent;
function inspect(off){
 assert.equal($('noCrack').checked,off);
 assert.equal($('param5').disabled,off);assert.equal($('time5').disabled,off);assert.equal($('slider5').disabled,off);
 assert.equal($('seg5').classList.contains('inactive'),off);
 assert.equal($('phase').children[2].hidden,off);
 assert.equal($('comp').options[5].hidden,off);
 assert(!/NaN|undefined|Infinity/.test(Q('main').textContent));
 assert.equal(errors.length,0)
}
boot();
inspect(false);click('save');input('profileName','原 FC');click('ok');
click('seg5');click('noCrack');inspect(true);
assert($('seg4').classList.contains('active'));click('seg5');assert(!$('seg5').classList.contains('active'));
assert.equal(total(),'09:00');assert.equal(Q('#seg4 .interval').textContent,'186 → 207°C');assert.equal(Q('#seg4 .reading b').textContent,'3.94');
assert.equal(Q('#seg5 .reading b').textContent,'—');assert.equal($('time5').value,'—');
snapshot('off');click('undo');inspect(false);click('redo');inspect(true);
field('param6','202.2');assert.equal(Q('#seg4 .interval').textContent,'186 → 202.2°C');
assert.equal(Q('#seg4 .reading b').textContent,'3.04');
click('segments');assert.equal(doc.querySelectorAll('#content tbody tr').length,7);assert($('content').textContent.includes('51.9%'));assert($('content').textContent.includes('48.1%'));click('done');
click('settings');assert($('bound5').disabled);assert($('name2').disabled);input('bound6','185');assert($('ok').disabled);input('bound6','202.2');input('bound4','187');assert.equal(doc.querySelectorAll('#preview tbody tr').length,5);click('ok');
assert.equal(Q('#seg4 .interval').textContent,'187 → 202.2°C');assert.equal(Q('#seg4 .reading b').textContent,'2.85');
click('total');assert.equal($('assign').options.length,7);input('goal','09:50');click('ok');assert.equal(total(),'09:50');
click('save');input('profileName','无一爆');click('ok');click('compare');doc.querySelectorAll('.pick')[1].click();snapshot('offCompare');inspect(true);
click('difference');assert.equal(doc.querySelectorAll('#content tbody tr').length,6);assert.equal(doc.querySelectorAll('#content tbody tr')[5].cells[2].textContent,'—');assert(!/NaN|undefined|Infinity/.test($('content').textContent));click('done');
savedata();boot();inspect(true);assert.equal(total(),'09:50');
click('noCrack');assert($('panel').open);assert($('ok').disabled);input('restoreTemp','198');assert(!$('ok').disabled);click('ok');inspect(false);assert.equal(total(),'10:50');assert.equal($('param5').value,'198°C');
click('compare');Q('.pick').click();click('seg5');click('difference');assert.equal(doc.querySelectorAll('#content tbody tr')[5].cells[1].textContent,'—');assert(!/NaN|undefined|Infinity/.test($('content').textContent));click('done');
click('library');Q('.load').click();inspect(true);assert.equal(total(),'09:50');click('compare');Q('.pick').click();click('difference');assert.equal(doc.querySelectorAll('#content tbody tr').length,5);click('done');
click('reset');click('lock');$('comp').value='5';E($('comp'),'change');click('noCrack');inspect(true);assert.equal($('comp').value,'4');assert.equal(total(),'10:00');assert.equal($('time4').value,'03:40');
click('noCrack');inspect(false);assert.equal(total(),'10:00');assert.equal($('time4').value,'02:40');assert.equal($('time5').value,'01:00');
click('noCrack');slider(2,140);assert.equal(total(),'10:00');assert.equal($('time4').value,'03:20');click('noCrack');assert.equal(total(),'10:00');assert.equal($('time4').value,'02:20');
click('reset');click('noCrack');field('time4','00:30');click('lock');click('noCrack');assert($('ok').disabled);input('restoreTime','15');click('ok');inspect(false);assert.equal($('time4').value,'00:15');assert.equal($('time5').value,'00:15');
click('reset');click('noCrack');field('param6','202.2');size=[366,182,107];click('seg4');snapshot('offMobile');
assert.equal(errors.length,0);
app.window.close();
storage={'s7x.studio.library.1':JSON.stringify([{id:'old',at:1788888812345,name:'Old curve',s:{d:[100,60,120,100,160,60],v:[175,115,142,170,186,203,207],names:['脱水期','梅纳 / 焦糖化','发展期']}}])};
boot();click('library');Q('.load').click();inspect(false);assert.equal(total(),'10:00');app.window.close();
console.log('PASS: No-Crack on/off, chart/segment counts, custom bounds, sub-203 drop, split recovery, free & locked timing, C selection & compensation, saved records, compare both directions and older curves.');
`)
