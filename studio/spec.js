const work=copy(initial);
assert.equal(invalid(initial),'');assert.equal(totalOf(initial),600);
assert.deepEqual(rates(initial).map(fmt),['15.18','13.50','7.00','4.80','3.19','2.00']);
work.v[2]=140;work.v[3]=175;
assert.deepEqual(rates(work).map(fmt),['15.18','12.50','8.75','3.30','3.19','2.00']);
assert.deepEqual(wholePhase(work),[280,260,60]);
assert.equal(durationChange(work,2,90,4),'');
assert.equal(totalOf(work),600);
assert.equal(work.d[4],190);
assert.equal(fmt(rate(work,2)),'11.67');
assert(durationChange(work,2,280,4));
assert.equal(durationChange(work,2,120,4),'');
assert.equal(seconds('01:40'),100);assert.equal(seconds('１：４０'),100);
assert(isNaN(seconds('1:60')));assert(isNaN(seconds('0a:05')));
assert.equal(celsius('176.3'),176.3);
assert.equal(distribute(initial,570,'2').d[2],90)
assert.equal(distribute(initial,610,'after').d[0],100);
for(let t=0;t<3000;t++){
 const obj=copy(initial);obj.d=obj.d.map(()=>Math.floor(Math.random()*3599)+1)
 let goal=Math.floor(6+Math.random()*21589);
 let nw=distribute(obj,goal,'all');assert(nw);assert.equal(totalOf(nw),goal);
 let m=slopes(nw);
 for(let i=1;i<6;i++){
 let pre=nw.v[i];for(let j=1;j<=50;j++){
 const a=j/50,b=1-a;
 const v=pre*0+b**3*nw.v[i]+3*a*b*b*(nw.v[i]+m[i]*nw.d[i]/3)+3*a*a*b*(nw.v[i+1]-m[i+1]*nw.d[i]/3)+a**3*nw.v[i+1];
 assert(v>=pre-1e-9&&v<=nw.v[i+1]+1e-9);pre=v
 }
 }
}
console.log('PASS: default and custom segments, parsing, compensation, 3000 randomized duration allocations & monotone curves')
