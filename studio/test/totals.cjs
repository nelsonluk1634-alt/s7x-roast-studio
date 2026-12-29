const f=require('fs');
const setup=f.readFileSync('test/dom.cjs','utf8').split('\nboot();')[0].replace('Object.assign(win.localStorage,storage)',`
   Object.assign(win.localStorage,storage);
   const style=win.getComputedStyle.bind(win);
   win.getComputedStyle=el=>el.id==='mInfo'?{display:touch?'flex':'none'}:el.classList.contains('phaseBtn')?{fontSize:touch?'12px':'16px'}:style(el);
`);
let touch=true;
eval(setup+`
const labels=()=>Array.from($('phase').children).filter(b=>!b.hidden).map(b=>b.textContent);
size=[366,161,108];boot();
assert.deepEqual(labels().slice(0,2),['【A】04:40 · 46.7%','【B】04:20 · 43.3%']);
click('mHome');
assert.deepEqual([...doc.querySelectorAll('.phaseShort')].slice(0,2).map(x=>x.textContent),['【A】','【B】']);
click('done');click('mSave');click('ok');click('mCompare');Q('.pick').click();
size=[435,134,86];slider(2,90);
assert.deepEqual(labels().slice(0,2),['【A】04:10 · 43.9%','【B】04:20 · 45.6%']);
click('mMode');click('ml');slider(2,120);
assert.deepEqual(labels().slice(0,2),['【A】04:40 · 49.1%','【B】03:50 · 40.4%']);
click('mParams');click('mOff');click('ok');
assert.deepEqual(labels(),['【A】04:40 · 49.1%','【B】04:50 · 50.9%']);
size=[285,128,76];click('mMode');click('mf');
slider(3,1);slider(4,1);assert.equal(labels()[1],'【B】00:02 · 0.7%');
size=[720,235,135];click('reset');assert.equal(labels()[0],'【A】04:40 · 46.7%');
touch=false;size=[1129,291,175];click('reset');
console.log('Desktop',labels());
assert(labels()[0].includes('脱水期')&&labels()[0].includes('04:40')&&labels()[1].includes('梅纳')&&labels()[1].includes('04:20'));
assert(!errors.length);app.window.close();console.log('PASS stages');
`)
