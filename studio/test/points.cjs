const fs1=require('fs');
eval(fs1.readFileSync('test/dom.cjs','utf8').split('\nboot();')[0]+`
size=[350,220,195];boot();
const ev=s=>app.window.eval(s);
const baseModel=ev('geom.model');
const newValue=()=>Number($('bendLabel').querySelector('b').textContent);
const select=i=>Q('[data-index="'+i+'"]').click();
const count=()=>doc.querySelectorAll('#pointIds button').length;
field('param0','180');
assert.equal(ev('geom.model.temp(0)'),64.4);
assert.equal(ev('geom.model.rolling(80)'),baseModel.rolling(80));
click('mParams');input('mpBT','116');assert($('ok').disabled);input('mpBT','67.9');click('ok');
assert.equal(ev('geom.model.temp(0)'),67.9);
click('settings');input('startBT','64.4');click('ok');
assert.equal(ev('geom.model.temp(0)'),64.4);
click('shape');assert.equal(count(),0);
for(let i=0;i<6;i++){
 Q('[data-part="'+i+'"]').click();
 for(let j=0;j<5;j++){click('addPoint');assert.equal(count(),j+1)}
 assert($('addPoint').disabled);
 const original=[];
 for(let j=0;j<5;j++){select(j);original[j]=newValue()}
 select(2);
 const target=+(original[2]+.1).toFixed(2);
 click('ptUp');assert.equal(newValue(),target);
 for(let j=0;j<5;j++){select(j);assert.equal(newValue(),j===2?target:original[j])}
 select(2);click('ptDown');assert.equal(newValue(),original[2]);
 input('bend',target);assert.equal(newValue(),target);
 click('removePoint');assert.equal(count(),4);click('addPoint');
 assert.equal(count(),5);
 click('flat');assert.equal(count(),0)
}
Q('[data-part="2"]').click();
click('addPoint');const canvas=$('previewCurve');
const active=()=>[...doc.querySelectorAll('#pointIds button')].findIndex(x=>x.getAttribute('aria-pressed')==='true');
const tap=(x,y)=>{canvas.onpointerdown({clientX:x,clientY:y,pointerId:1});canvas.onpointerup({pointerId:1})};
tap(110,95);tap(252,95);assert.equal(count(),3);select(1);
const val=newValue();

canvas.onpointerdown({clientX:183,clientY:123,pointerId:1});
assert.equal(count(),3);
canvas.onpointermove({clientX:183,clientY:106,pointerId:1});canvas.onpointerup({pointerId:1});
assert.equal(active(),1);assert(newValue()>val);
fs.writeFileSync('test/points.png',views.previewCurve.toBuffer('image/png'));
click('ok');assert.equal(ev('state.points[2].length'),3);
const result=ev('geom.model');
assert.equal(result.temp(160),142);assert.equal(result.temp(280),170);
assert.equal(result.rolling(220).toFixed(2),newValue().toFixed(2));
slider(2,2);click('shape');assert.equal(count(),1);assert($('curveTip').textContent.includes('暂停'));click('cancel');
slider(2,120);click('shape');assert.equal(count(),3);click('cancel');
assert.equal(ev('geom.model.rolling(220)'),result.rolling(220));
click('save');click('ok');click('reset');click('library');Q('.load').click();
assert.equal(ev('geom.model.rolling(220)'),result.rolling(220));
assert(!errors.length);
app.window.close();console.log('PASS: bean/charge isolation, all 6 zones, five points, slider, drag, re-timing, save, load');
`)
