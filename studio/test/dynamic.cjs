const fs1=require('fs');
eval(fs1.readFileSync('test/dom.cjs','utf8').split('\nboot();')[0]+`
size=[366,161,108];boot();
const ev=s=>app.window.eval(s);
ev('apply({...initial,baseline:"classic",v:[173,112.8,142.3,170.3,186.1,204,204.1],d:[108,72,93,127,241,47]})');
ev('showTime(210)');const read=$('tooltip').textContent;
console.log(read);
for(const v of ['03:30','152.79','10.49','9.03','142.30'])assert(read.includes(v));
assert.equal(ev('geom.model.rolling(29)'),null);
assert.equal(ev('fmt(geom.model.rolling(30))'),'16.50');
assert.equal(ev('fmt(geom.model.rolling(108))'),'11.80');
assert.equal(ev('fmt(geom.model.temp(0))'),'64.40');
assert.equal(ev('fmt(geom.model.rolling(109))'),ev('fmt(geom.model.temp(109)-geom.model.temp(79))'));
assert.equal(ev('fmt(rate(state,0))'),'13.44');
assert(ev('geom.model.rolling(138)')>0);
$('rorChart').dispatchEvent(new app.window.KeyboardEvent('keydown',{key:'ArrowLeft'}));
assert.equal(ev('cursorTime'),209);
click('shape');click('smoothOld');click('ok');
assert.equal(ev('state.baseline'),'smooth');assert.equal(ev('fmt(geom.model.rolling(108))'),'13.17');
click('undo');assert.equal(ev('fmt(geom.model.rolling(108))'),'11.80');
click('shape');click('addPoint');click('ptUp');assert.equal(ev('state.points[2].length'),0);
click('ok');assert.equal(ev('state.points[2].length'),1);
assert.equal(ev('fmt(geom.model.rolling(226))'),$('bendLabel').querySelector('b').textContent);
assert.equal(ev('geom.model.temp(273)'),170.3);
assert.equal(ev('fmt(rate(state,2))'),'9.03');
click('undo');assert.equal(ev('state.points[2].length'),0);click('redo');assert.equal(ev('state.points[2].length'),1);
click('shape');click('flat');click('cancel');assert.equal(ev('state.points[2].length'),1);
click('showAverage');ev('showTime(210)');assert.equal(ev('dynamic'),false);
savedata();boot();assert.equal(ev('dynamic'),false);assert.equal(ev('state.points[2].length'),1);
click('showDynamic');click('noCrack');click('shape');assert.equal(doc.querySelectorAll('[data-part]').length,5);click('cancel');
assert.equal(ev('geom.model.temp(geom.model.last)'),204.1);
ev('apply({...initial,d:[1,2,2,2,2,2]})');assert.equal(ev('rollSeries(geom.model).length'),0);
let old=JSON.parse(ev('JSON.stringify(initial)'));delete old.baseline;delete old.curve;delete old.points;delete old.beanStart;old.d[1]=87;
savedata();storage={'s7x.studio.draft.1':JSON.stringify({s:old})};boot();
assert.equal(ev('state.d[1]'),87);assert.equal(ev('state.curve[1]'),0);
slider(2,130);assert.equal(JSON.parse(app.window.localStorage['s7x.studio.draft.1']).s.d[2],120);
let seed=10;const rand=n=>(seed=(48271*seed)%2147483647)%n;
const traj=ev('trajectory');
for(let k=0;k<600;k++){
 const s={...old,baseline:k%3?'smooth':'classic',noCrack:!!(k%2),curve:[0,...Array.from({length:5},()=>rand(201)-100)],d:Array.from({length:6},()=>rand(220)+1)};
 s.points=s.d.map(()=>Array.from({length:rand(6)},(_,j)=>({x:(j+1)/6,delta:(rand(1001)-500)/1000})));
 const m=traj(s);let prev=m.temp(0);
 for(let i=1;i<m.times.length;i++)assert.equal(m.temp(m.times[i]),m.s.v[i]);
 for(let t=0;t<=m.last;t++){
  const temp=m.temp(t);assert(temp>=prev);prev=temp;
  assert.equal(m.rolling(t),t<30?null:temp-m.temp(t-30))
 }
}
assert(!errors.length);app.window.close();console.log('PASS: 173 profile, cursor, curve edit and undo, legacy draft, No-Crack, 600 simulated profiles');
`)
