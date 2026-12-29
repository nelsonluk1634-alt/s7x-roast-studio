// Fit the rate globally, keeping the integral of each interval exactly equal to
// its bean-temperature rise. Time here is in 30-second units. The gradient of
// the rate is piecewise linear, so the rate is C1 and the temperature is C2.
// For a falling sequence of interval means, nonpositive gradients guarantee
// that neither the temperature derivative nor its trailing average rebounds.
function smoothBases(s,easeIntoFC=false){
 const target=rates(s),count=target.length;
 const lengths=s.d.map(h=>h/30);
 // For strictly descending means, reserve a gentle common decline so
 // fitting one steep transition cannot flatten a neighboring section.
 const fall=.35*Math.max(0,Math.min(2*target.at(-1)/lengths.at(-1),...target.slice(1).map((v,i)=>2*(target[i]-v)/(lengths[i]+lengths[i+1]))));
 const duration=sum(lengths);
 let offset=0;
 const mean=target.map((v,i)=>{
  const residual=v-fall*(duration-offset-lengths[i]/2);offset+=lengths[i];return residual
 });
 const diff=mean.slice(1).map((v,j)=>v-mean[j]);
 const rising=diff.map((v,i)=>Math.max(0,2*v/(lengths[i]+lengths[i+1])));
 const upLimit=Math.max(...rising.map((v,i)=>v*(1.6+3*Math.pow(Math.max(0,diff[i])/mean[i],2))));
 const upward=upLimit>1e-10;
 const ceiling=[];
 const widths=[],direction=[],border=[0],minima=[];
 for(let i=0;i<count;i++){
  const cells=[0,.04,.15,.31,.5,.69,.85,.96,1];
  for(let j=0;j<8;j++){
   // Let the upward allowance vanish continuously as two means coincide.
   // A sign switch on an entire half interval made 1 s edits discontinuous.
   direction.push(-1);
   ceiling.push(upLimit);
   widths.push((cells[j+1]-cells[j])*lengths[i])
  }
  border.push(widths.length)
 }
 direction.push(-1);ceiling.push(upLimit);
 if(!upward)for(let i=0;i<count-1;i++)if(Math.abs(diff[i])<1e-10){
  // Consecutive equal means in a falling sequence require a flat span.
  for(let k=border[i];k<=border[i+2];k++)direction[k]=0
 }
 const n=direction.length,zero=()=>new Float64Array(n);
 const diag=zero(),off=zero(),q=zero(),knots=[],avg=[];
 // Minimize the integral of gradient² + lengthScale² × gradient-change².
 // The mass and derivative matrices of linear hats are tridiagonal.
 const scale=.95;
 for(let i=0;i<count;i++){
  const row=zero();
  for(let k=border[i];k<border[i+1];k++){
   const h=widths[k],w=scale*scale/h;
   diag[k]+=h/3+w;diag[k+1]+=h/3+w;off[k]=h/6-w;
   knots.push(q.slice());
   for(let j=0;j<=k;j++)row[j]+=q[j]*h/lengths[i];
   row[k]+=h*h/(3*lengths[i]);row[k+1]+=h*h/(6*lengths[i]);
   q[k]+=h/2;q[k+1]+=h/2
  }
  avg.push(row)
 }
 knots.push(q);
 const constraints=[];
 for(let i=1;i<count;i++){
  if(!upward&&Math.abs(diff[i-1])<1e-10)continue;
  constraints.push({row:avg[i].map((v,k)=>v-avg[i-1][k]),goal:diff[i-1]})
 }
 const floor=Math.min(...mean)*.02;
 for(const k of [0,n-1]){
  // Keep a small positive B2 rate up to FC so its control windows remain independent.
  const stop=easeIntoFC&&k===n-1;
  const bound={row:knots[k].map((v,j)=>v-avg[0][j]),goal:floor-mean[0]};
  if(stop)constraints.push(bound);else minima.push(bound)
 }
 // With reversals, bound every quadratic Bezier control of the rate,
 // including interior minima between adjacent knots.
 if(upward)for(let i=0;i<widths.length;i++){
  const row=knots[i].map((v,j)=>v-avg[0][j]);
  row[i]+=widths[i]/2;
  minima.push({row,goal:floor-mean[0]})
 }
 let grad=fitGradient(diag,off,direction,constraints,minima,ceiling);
 // If an extreme reversal cannot satisfy the slope cap, relax only that
 // bound. The same energy, integrals and positive speed limits still apply.
 if(!grad&&upward)grad=fitGradient(diag,off,direction,constraints,minima,ceiling.map(()=>Infinity));
 if(!grad)return easeIntoFC?smoothBases(s):transitionBases(target);
 const velocity=mean[0]-dotProduct(avg[0],grad)+fall*duration;
 for(let i=0;i<n;i++)grad[i]-=fall;
 const result=[];
 for(let i=0;i<count;i++){
  let area=0,x=0;
  const pieces=[];
  for(let k=border[i];k<border[i+1];k++){
   const h=widths[k],v=velocity+dotProduct(knots[k],grad);
   const a=grad[k]/2,b=(grad[k+1]-grad[k])/(6*h);
   const offset=area,at=t=>offset+t*(v+t*(a+t*b));
   pieces.push({x,at});area=at(h);x+=h
  }
  if(!Number.isFinite(area)||Math.abs(area-target[i]*lengths[i])>1e-7||area<=0)return transitionBases(target);
  const length=lengths[i];
  result.push(f=>{
   if(f<=0)return 0;if(f>=1)return 1;
   const t=f*length;
   let k=pieces.length-1;while(k>0&&pieces[k].x>t)k--;
   return pieces[k].at(t-pieces[k].x)/area
  })
 }
 return result
}
function dotProduct(a,b){
 let r=0;for(let k=0;k<a.length;k++)r+=a[k]*b[k];return r
}
// Active-set solve. Eliminate free gradients with a tridiagonal factorization,
// leaving only the interval means and any active floors in the dense system.
function fitGradient(diag,off,direction,eq,limits,ceiling){
 const n=diag.length,blocked=direction.map(v=>!v),active=eq.slice();
 for(let iter=0;iter<4*n;iter++){
  const d=diag.slice(),l=new Float64Array(n);
  for(let i=1;i<n;i++)if(!blocked[i-1]&&!blocked[i]){
   l[i]=off[i-1]/d[i-1];d[i]-=l[i]*off[i-1]
  }
  function solve(row){
   const b=row.slice();
   for(let i=0;i<n;i++){
    if(blocked[i])b[i]=0;
    else if(i)b[i]-=l[i]*b[i-1]
   }
   for(let i=n-1;i>=0;i--)b[i]=b[i]/d[i]-(i+1<n?l[i+1]*b[i+1]:0);
   return b
  }
  const basis=active.map(({row})=>solve(row));
  const rhs=new Float64Array(n);
  for(let j=0;j<n;j++)if(blocked[j]&&ceiling[j]){
   if(j)rhs[j-1]-=off[j-1]*ceiling[j];
   if(j+1<n)rhs[j+1]-=off[j]*ceiling[j]
  }
  const fixed=solve(rhs);
  for(let j=0;j<n;j++)if(blocked[j])fixed[j]=ceiling[j];
  const mat=active.map(({row,goal})=>[...basis.map(b=>dotProduct(row,b)),goal-dotProduct(row,fixed)]);
  const m=mat.length;
  for(let i=0;i<m;i++){
   let best=i;
   for(let j=i+1;j<m;j++)if(Math.abs(mat[j][i])>Math.abs(mat[best][i]))best=j;
   [mat[i],mat[best]]=[mat[best],mat[i]];
   const pivot=mat[i][i];if(Math.abs(pivot)<1e-16)return null;
   for(let j=i;j<=m;j++)mat[i][j]/=pivot;
   for(let k=0;k<m;k++)if(k!==i){
    const a=mat[k][i];for(let j=i;j<=m;j++)mat[k][j]-=a*mat[i][j]
   }
  }
  const g=fixed;
  for(let i=0;i<m;i++)for(let j=0;j<n;j++)g[j]+=mat[i][m]*basis[i][j];
  let worst=-1e-10,pos=-1;
  for(let i=0;i<n;i++)if(!blocked[i]&&ceiling[i]-g[i]<worst){
   worst=ceiling[i]-g[i];pos=i
  }
  if(pos>=0){blocked[pos]=true;continue}
  let breach=null,gap=-1e-9;
  for(const c of limits)if(!active.includes(c)){
   const margin=dotProduct(c.row,g)-c.goal;
   if(margin<gap){gap=margin;breach=c}
  }
  if(breach){active.push(breach);continue}
  const remove=mat.findIndex((row,i)=>i>=eq.length&&row[m]<-1e-9);
  if(remove>=0){active.splice(remove,1);continue}
  for(let i=0;i<n;i++)if(direction[i]&&blocked[i]){
   let residual=diag[i]*g[i]+(i?off[i-1]*g[i-1]:0)+(i+1<n?off[i]*g[i+1]:0);
   for(let j=0;j<m;j++)residual-=mat[j][m]*active[j].row[i];
   if(residual*direction[i]<worst){worst=residual*direction[i];pos=i}
  }
  if(pos<0)return g;
  blocked[pos]=false
 }
 return null
}
// Exact monotone fallback for degenerate or extremely uneven timing. Connect
// interval levels with compact smooth transitions. The width on each side
// weights each level shift equally, keeping the original area.
function transitionBases(mean){
 return mean.map((v,i)=>{
  let a=i?(mean[i-1]-v)/2:0,b=i+1<mean.length?(mean[i+1]-v)/2:0;
  if(i===0)a=Math.max(-.95*v,-b);
  if(i===mean.length-1)b=Math.max(-.95*v,-a);
  if(a*b>=0)return f=>f;
  const width=.96/(Math.abs(a)+Math.abs(b)),l=width*Math.abs(b),r=width*Math.abs(a);
  const integral=z=>z-z*z*z*(1-z/2);
  return f=>f+(a*l*integral(Math.min(1,f/l))+b*r*(.5-integral(Math.min(1,(1-f)/r))))/v
 })
}
