// Smooth monotone interpolation. With identical x and y this is exactly the identity.
function shapeMap(x,y,preserveSlope=false){
 const slopes=x.slice(1).map((v,i)=>(y[i+1]-y[i])/(v-x[i]));
 const tangents=x.map((v,i)=>{
  if(i===0)return preserveSlope?Math.min(1,2*slopes[0]):slopes[0];
  if(i===slopes.length)return preserveSlope?Math.min(1,2*slopes.at(-1)):slopes.at(-1);
  const a=slopes[i-1],b=slopes[i];return a*b<=0?0:2*a*b/(a+b)
 });
 return v=>{
  if(v<=x[0])return y[0];
  if(v>=x.at(-1))return y.at(-1);
  let i=0;while(v>x[i+1])i++;
  const d=x[i+1]-x[i],f=(v-x[i])/d,g=1-f;
  return y[i]+(y[i+1]-y[i])*f*f*(1+2*g)+d*f*g*(g*tangents[i]-f*tangents[i+1])
 }
}
// Relative A0 knots from the 173°C example, including TP minus 30 s.
const startProfile=shapeMap([0,10,30,50,70,78,90,108].map(t=>t/108),
 [64.4,70.7,80.9,90.3,98,101,105.4,112.8].map(v=>(v-64.4)/(112.8-64.4)));
const curvature=(s,i)=>s.curve?.[i]??0;

// Green's function of the minimum-jerk interpolant on a unit interval.
// The value and first two derivatives vanish at BOTH ends. Each observation
// is a difference of two temperatures, so we apply the same difference to
// each kernel argument. The span does not depend on any partition at t-30.
function bendKernel(x,y){
 const z=Math.min(x,y)*(1-Math.max(x,y)),gap=Math.abs(x-y);
 return z*z*z*(10*gap*gap+15*gap*z+6*z*z)
}
function windowBasis(points,d){
 const a=points.map(t=>t/d),b=points.map(t=>Math.max(0,t-30)/d),n=a.length;
 const entry=(t,j)=>bendKernel(t,a[j])-bendKernel(t,b[j]);
 const norm=a.map((t,j)=>Math.sqrt(entry(t,j)-entry(b[j],j)));
 const gram=a.map((t,i)=>a.map((_,j)=>(entry(t,j)-entry(b[i],j))/(norm[i]*norm[j]))
  .concat(a.map((_,j)=>Number(i===j)/norm[i])));
 for(let i=0;i<n;i++){
  const pivot=gram[i][i];
  if(!(pivot>1e-14))throw Error('控制点间距过小');
  for(let j=i;j<2*n;j++)gram[i][j]/=pivot;
  for(let k=0;k<n;k++)if(k!==i){
   const m=gram[k][i];
   for(let j=i;j<2*n;j++)gram[k][j]-=m*gram[i][j]
  }
 }
 const coefficients=gram.map((r,i)=>r.slice(n).map(x=>x/norm[i]));
 return (t,out)=>{
  out.fill(0);
  for(let i=0;i<n;i++){
   const k=entry(t,i);
   for(let j=0;j<n;j++)out[j]+=k*coefficients[i][j]
  }
  return out
 }
}
// Stable response and feasible ranges for both unsigned and signed edits.
// A neutral point on an existing curve adds a redundant observation, hence
// inserting it does not redistribute heat or create a new local extremum.
function adjustment(response,d,base,values,signed){
 const n=values.length,rows=[],stepCount=d*Math.max(1,Math.ceil(180/d));
 let prev=new Float64Array(n),prior=base(0),scale=1;
 for(let k=1;k<=stepCount;k++){
  const t=k/stepCount;
  const weights=response(t,new Float64Array(n)),temp=base(t);
  const row=signed?weights:weights.map((v,j)=>v-prev[j]);
  const v=dotProduct(row,values);
  const lo=signed?-temp:-.98*Math.max(0,temp-prior),hi=signed?500-temp:Infinity;
  if(v<0)scale=Math.min(scale,lo/v);
  if(v>0)scale=Math.min(scale,hi/v);
  rows.push({row,lo,hi,v});
  prev=weights;prior=temp
 }
 scale=clamp(scale,0,1);
 // During a horizontal drag, intersect the allowable ranges while
 // holding every other handle fixed, even if the trial position is infeasible.
 function feasible(j){
  let low=signed?-1000:-1,high=-low;
  for(const {row,lo,hi,v} of rows){
   const a=row[j],fixed=v-a*values[j];
   if(Math.abs(a)<1e-13){
    if(fixed<lo-1e-10||fixed>hi+1e-10)return null;
    continue
   }
   const l=(lo-fixed)/a,h=(hi-fixed)/a;
   low=Math.max(low,Math.min(l,h));high=Math.min(high,Math.max(l,h));
   if(low>high)return null
  }
  return [low,high]
 }
 const ranges=values.map((value,j)=>{
  const cap=signed?1000:1;
  let low=-cap-value*scale,high=cap-value*scale;
  for(const {row,lo,hi,v} of rows){
   const a=row[j];if(Math.abs(a)<1e-13)continue;
   const left=(lo-scale*v)/a,right=(hi-scale*v)/a;
   low=Math.max(low,Math.min(left,right));high=Math.min(high,Math.max(left,right))
  }
  return [Math.min(0,low),Math.max(0,high)]
 });
 const buf=new Float64Array(n);
 const at=values.every(v=>v===0)?base:t=>base(t)+scale*dotProduct(response(t,buf),values);
 return {scale,ranges,at,feasible}
}
function controls(list,start,d,base){
 const first=Math.max(1,30-start),capacity=Math.max(0,Math.min(5,d-first));
 const n=Math.min(list.length,capacity),points=[];
 let prev=first-1;
 for(let j=0;j<n;j++){
  prev=clamp(Math.round(list[j].x*d),prev+1,d-(n-j));
  points.push(prev)
 }
 const out={points,first,capacity,scale:1,base,at:base,ranges:[]};
 if(!n)return out;
 out.basis=windowBasis(points,d);
 return Object.assign(out,adjustment(out.basis,d,base,list.slice(0,n).map(p=>p.delta),false))
}
function signedDevelopment(p,list,d,start,rise){
 p.signed=true;
 if(!p.points.length)return;
 const curve=adjustment(p.basis,d,f=>start+rise*p.at(f),list.slice(0,p.points.length).map(q=>q.shift||0),true);
 p.shiftScale=curve.scale;p.ranges=curve.ranges;p.feasible=curve.feasible;p.temperature=curve.at;
 const samples=Array.from({length:d+1},(_,i)=>p.temperature(i/d));
 p.bounds=[Math.min(...samples),Math.max(...samples)]
}

function trajectory(source){
 const s=projected(source),times=cumulative(s),last=times.at(-1),tp=times[1];
 // Never fit a zero/negative rise with the positive-rate interpolator.
 const descending=signedC(s)&&s.v[6]<=s.v[5];
 const core=descending?{...s,noCrack:true,v:s.v.slice(0,6),d:s.d.slice(0,5)}:s;
 const smooth=s.baseline==='smooth',bases=smooth?smoothBases(core,descending):null,m=smooth?null:slopes(core);
 if(descending&&m)m[5]=0;
 const parts=s.d.map((h,i)=>{
  const start=startValue(s,i),rise=s.v[i+1]-start;
  const base=descending&&i===5?f=>f*f*(1.5-.5*f):smooth?bases[i]:i===0?startProfile:f=>{
   const g=1-f,y=clamp(f*f*(1+2*g)+h*f*g*(g*m[i]-f*m[i+1])/rise,0,1);
   return y-0.024*curvature(s,i)*y*y*(1-y)*(1-y)
  };
  const list=s.points?.[i]??[],p={...controls(list,times[i],h,base),start,rise};
  if(i===5&&signedC(s))signedDevelopment(p,list,h,start,rise);
  return p
 });
 function index(t){
  if(t<0||t>last)return -1;
  for(let i=1;i<times.length;i++)if(t<times[i])return i-1;
  return times.length-2
 }
 function point(i,f){
  if(f<=0)return parts[i].start;
  if(f>=1)return s.v[i+1];
  return parts[i].temperature?parts[i].temperature(f):parts[i].start+parts[i].rise*parts[i].at(f)
 }
 function temp(t){
  const i=index(t);
  return i<0?null:point(i,(t-times[i])/s.d[i])
 }
 const rolling=t=>t<30||t>last?null:temp(t)-temp(t-30);
 return {s,times,tp,last,point,temp,index,rolling,parts}
}
// Refine only the drawing grid. Integer-second readings stay in the series.
function rollSeries(model,from=30,to=model.last,pixels=0){
 const values=[],start=Math.max(from,30),end=Math.min(to,model.last);
 const sub=clamp(Math.ceil(pixels/Math.max(1,(to-from)*2)),1,12);
 for(let k=0;k<=(end-start)*sub;k++){
  const t=start+k/sub;
  values.push([t,model.rolling(t)])
 }
 return values
}
