const fs=require('fs'),assert=require('node:assert/strict');
const src=['model','chart','smooth','trajectory'].map(name=>fs.readFileSync(name+'.js','utf8')).join('\n');
const api=new Function(src+';return {trajectory,initial,rates,rollSeries,smoothBases,fmt,invalid}')();
const {trajectory,initial,rollSeries,rates,fmt,invalid}=api;
const old=trajectory({...initial,baseline:'classic'}),now=trajectory(initial);
const demo={...initial,v:[173,112.8,142.3,170.3,186.1,204,204.1],d:[108,72,93,127,241,47]};
assert.equal(fmt(old.rolling(83)),'12.60');assert.equal(fmt(old.rolling(135)),'14.57');
assert.equal(fmt(now.rolling(100)),'15.02');assert.equal(fmt(now.rolling(160)),'12.60');
assert.equal(now.rolling(29),null);
const inspect=s=>{
 const m=trajectory(s),r=rates(s),falling=r.every((a,i)=>i===0||r[i-1]>=a-1e-10);
 assert.equal(invalid(s),'');
 for(const [i,t] of m.times.entries())assert.equal(m.temp(t),i?m.s.v[i]:s.beanStart);
 for(let i=0;i<r.length;i++){
  assert(Math.abs(30*(m.temp(m.times[i+1])-m.temp(m.times[i]))/m.s.d[i]-r[i])<1e-8);
 }
 let prev=Infinity,pt=m.temp(0);
 for(let t=1;t<=m.last;t++){
  const v=m.temp(t);
  assert(Number.isFinite(v)&&v>pt,'temperature at '+t+' '+JSON.stringify(s));pt=v;
  if(t<30)continue;
  const z=m.rolling(t);
  assert.equal(z,v-m.temp(t-30));
  if(falling)assert(z<=prev+1e-8,'rebound at '+t+' '+JSON.stringify(s));
  prev=z
 }
 return falling
};
assert(inspect(initial));assert(inspect(demo));assert(inspect({...initial,noCrack:true}));
assert(inspect({...initial,d:[1,2,4,9,40,600]}));
const ramp={...initial,d:[140,35,130,80,160,60]};
assert(!inspect(ramp));
assert(rollSeries(trajectory(ramp),140,175).some(([t,r])=>r>trajectory(ramp).rolling(140)+1));
const flat={...initial,beanStart:65,v:[175,115,142,170,186,203,207],d:[100,54,56,32,34,8]};
assert(inspect(flat));assert(rollSeries(trajectory(flat)).every(([t,r])=>Math.abs(r-15)<1e-8));
let seed=1;const rand=n=>(seed=seed*48271%2147483647)%n;
let descending=0;
for(let j=0;j<1000;j++){
 const d=j%2?[75+rand(46),60+rand(24),110+rand(35),96+rand(30),160+rand(45),60+rand(36)]:Array.from({length:6},()=>1+rand(290));
 if(inspect({...initial,d,noCrack:j%3===1}))descending++;
}
console.log('PASS: 1000 duration profiles, '+descending+' descending. Equal means, required reversal, 173°C, No-Crack, endpoints, 30 s differences.');
if(process.argv.includes('--compare'))fs.writeFileSync('artifacts/traces.json',JSON.stringify(rollSeries(now).map(([t,r])=>[t,old.rolling(t),r])));
