const fs1=require('fs');
eval(fs1.readFileSync('test/dom.cjs','utf8').split('\nboot();')[0]+`
size=[350,220,195];boot();
const model=()=>app.window.eval('geom.model');
const plot=()=>$('previewCurve');
const drag=(x,y,u,v)=>{
 plot().onpointerdown({clientX:x,clientY:y,pointerId:1});
 plot().onpointermove({clientX:u,clientY:v,pointerId:1});
 plot().onpointerup({pointerId:1})
};
const key=(key,shiftKey=false)=>plot().onkeydown({key,shiftKey,preventDefault(){}});
const val=()=>Number($('bend').value),when=()=>$('ptTime').textContent;
const compare=(a,b)=>{
 for(let t=0;t<=a.last;t+=.5)assert(Math.abs(a.temp(t)-b.temp(t))<1e-7,'mismatch at '+t)
};
click('shape');click('addPoint');
const original=val();
assert.equal(when(),'03:40');
drag(183,100,212,100);
assert.equal(when(),'03:52');assert.equal(val(),original);
click('ptEarlier');assert.equal(when(),'03:51');
click('ptLater');assert.equal(when(),'03:52');
key('ArrowLeft',true);key('ArrowRight');assert.equal(when(),'03:48');
drag(202,100,183,84);
assert.equal(when(),'03:40');assert(val()>original);
drag(183,100,183,116);assert(val()<=original+.01);
input('bend',original+1);click('ok');
const before=model();
click('shape');for(let j=1;j<5;j++)click('addPoint');click('ok');
compare(before,model());click('undo');compare(before,model());click('redo');
assert.equal(model().parts[2].points.length,5);
click('shape');Q('[data-index="3"]').click();
drag(183,90,219,90);click('ok');
const moved=model();assert.equal(moved.parts[2].points[3],75);
for(const t of before.parts[2].points)assert(Math.abs(before.rolling(160+t)-moved.rolling(235))<1e-6);
for(const t of moved.parts[2].points)if(t!==75)assert(Math.abs(before.rolling(160+t)-moved.rolling(160+t))<1e-6);
savedata();boot();compare(moved,model());
click('reset');click('seg5');click('shape');click('ptNegative');click('addPoint');
input('bend',-1.2);drag(183,100,207,100);assert.equal(when(),'09:35');assert.equal(val(),-1.2);
click('ok');const signed=model();assert.equal(signed.rolling(575).toFixed(2),'-1.20');
click('shape');for(let j=1;j<5;j++)click('addPoint');click('ok');compare(signed,model());
assert.equal(model().temp(600),207);assert(!errors.length);app.window.close();
console.log('PASS: two-axis drag, keyboard, precision steps, neutral insertion, neighboring points, storage, undo, signed C');
`)
