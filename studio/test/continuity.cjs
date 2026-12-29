const fs=require('fs'),assert=require('node:assert/strict');
const src=['model','chart','smooth','trajectory'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n');
const {trajectory,initial,rollSeries}=new Function(src+';return {trajectory,initial,rollSeries}')();
function roughness(m){
 const series=rollSeries(m);
 let peak=0;
 for(let j=1;j<series.length-1;j++){
  peak=Math.max(peak,Math.abs(2*series[j][1]-series[j-1][1]-series[j+1][1]))
 }
 return peak
}
for(let i=0;i<6;i++){
 let prev;
 for(let d=30;d<=300;d++){
  const s=structuredClone(initial);s.d[i]=d;
  const m=trajectory(s);
  assert(roughness(m)<.035,'abrupt turn at '+i+' / '+d);
  if((i===2&&[175,176].includes(d))||(i===4&&[255,256].includes(d))){
   for(let t=30;t<=prev.last;t++)assert(Math.abs(m.rolling(t)-prev.rolling(t))<.5,'retiming jump at '+t)
  }
  prev=m
 }
}
const original=trajectory(initial);
for(const offsets of [[29,60,91],[30,60,90],[30,45,60],[15,30,60,75,105]]){
 const s=structuredClone(initial);
 s.points[2]=offsets.map(t=>({x:t/120,delta:t===60?1/28:0}));
 const m=trajectory(s);
 assert(roughness(m)<.011);
 for(const t of offsets)assert(Math.abs(m.rolling(160+t)-original.rolling(160+t)-Number(t===60))<1e-8);
 for(const [t,r] of rollSeries(m,160,310,1080))assert.equal(r,m.temp(t)-m.temp(t-30))
}
// Consecutive controls at the maximum slider duration must remain solvable.
for(const d of [30,60,175,300]){
 const s=structuredClone(initial);s.d[2]=d;
 s.points[2]=[-2,-1,0,1,2].map((t,j)=>({x:(Math.round(d/2)+t)/d,delta:j===2?.01:0}));
 const m=trajectory(s);
 for(let t=160;t<160+d;t++)assert(m.temp(t+1)>m.temp(t))
}
console.log('PASS: 1626 slider positions, near-equal rates, control spacing around 30 s, subsecond samples and clustered controls');
