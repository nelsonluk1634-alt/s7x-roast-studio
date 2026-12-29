const f=require('fs');eval(f.readFileSync('test/dom.cjs','utf8').split('\nboot();')[0]+`
size=[366,161,108];boot();
assert.equal($('mTime').value,'02:00');assert.equal($('mRate').textContent,'7.00');
click('mSave');input('profileName','原曲线');click('ok');click('mCompare');Q('.pick').click();
const dragTo=n=>{E($('mRange'),'pointerdown');input('mRange',n);E($('mRange'),'pointerup')};
dragTo(90);assert.equal($('mTime').value,'01:30');assert.equal($('mRate').textContent,'9.33');
assert.equal(Q('#mTotal b').textContent,'09:30');assert($('mDelta').textContent.includes('+2.33'));
size=[435,134,86];E(app.window,'resize');click('mMinus');click('mPlus');snapshot('newLandscape');
click('mMode');click('ml');dragTo(120);assert.equal($('time4').value,'02:10');assert.equal(Q('#mTotal b').textContent,'09:30');
click('mParams');click('mOff');assert($('mp5').disabled);field('mp6','202.2');click('ok');
assert($('mTabs').lastElementChild.disabled);assert.equal($('time4').value,'03:10');assert.equal(Q('#mTotal b').textContent,'09:30');
$('mTabs').children[4].click();assert(!$('mFixed').hidden);click('mFixed');click('mf');assert(!$('mSlide').hidden);
field('mTime','105');assert.equal($('time4').value,'01:45');assert.equal($('mRate').textContent,'4.63');
click('mUndo');assert.equal($('mTime').value,'03:10');click('mParamsWide');click('mOff');assert($('ok').disabled);input('mp5','198');click('ok');
assert(!$('mTabs').lastElementChild.disabled);click('mLibWide');Q('.load').click();size=[366,161,108];$('mTabs').children[2].click();snapshot('newPortrait');
click('mSettings');click('mm0');input('bound2','140');input('bound3','175');click('ok');
assert.equal($('mRate').textContent,'8.75');click('mTotal');input('goal','09:00');click('ok');assert.equal(Q('#mTotal b').textContent,'09:00');
click('mHome');click('done');assert.equal(errors.length,0);app.window.close();console.log('PASS: mobile controls, input, time lock, comparison, undo, No-Crack, load, settings, stage details')
`)
