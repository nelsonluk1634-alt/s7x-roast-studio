const fs=require('fs'),assert=require('assert').strict
const src=['model','chart','smooth','trajectory'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n');
const {trajectory,initial,invalid}=new Function(src+';return {trajectory,initial,invalid}')();
let seed=1;const rand=n=>(seed=seed*48271%2147483647)%n;
for(let j=0;j<1200;j++){
 const s=JSON.parse(JSON.stringify(initial));s.negativeC=true;s.v[6]=[203,203.1,202.9,201,185,205,200][j%7];s.d=s.d.map(t=>1+rand(300));s.baseline=j%5?'smooth':'classic';
 s.points[5]=Array.from({length:5},(_,k)=>({x:(k+1)/6,delta:rand(120)*.01-.55,shift:rand(81)*.1-4}));assert(!invalid(s));
 const m=trajectory(s);
 for(let i=1;i<=m.last;i++){
  const y=m.temp(i);assert(Number.isFinite(y)&&y>=0&&y<=500);
  if(i<=m.times[5]&&y<m.temp(i-1))throw Error([j,s.baseline,s.d,s.v[6],i,m.times[5],y,m.temp(i-1)].join(' / '));
 }
 const u=trajectory({...s,points:s.points.map(a=>a.map(p=>({...p,shift:0})))});
 m.parts[5].points.forEach((k,i)=>{const t=k+m.times[5];assert(Math.abs(m.rolling(t)-u.rolling(t)-s.points[5][i].shift*m.parts[5].shiftScale)<1e-6)})
}
console.log('PASS: 1200 profiles, negative point changes, A/B stability, short intervals, equal FC.')
