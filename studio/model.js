const ids=['A0','A1','A2','B1','B2','C'], boundaries=['投豆设定','回温点','A1 / A2','A2 / B1','B1 / B2','一爆(FC)事件温度','下豆'];
const emptyPoints=()=>Array.from({length:6},()=>[]);
const initial={baseline:'smooth',beanStart:64.4,points:emptyPoints(),curve:[0,0,0,0,0,0],noCrack:false,negativeC:false,v:[175,115,142,170,186,203,207],d:[100,60,120,100,160,60],names:['脱水期','梅纳 / 焦糖化','发展期']};
// Retain dormant FC / C values for switching back. Only active nodes take part in the model.
const signedC=s=>!!s.negativeC&&!s.noCrack;
const sliderSeconds=300;
const activeIds=s=>s.noCrack?ids.slice(0,5):ids;
const present=(s,i)=>i>=0&&i<(s.noCrack?5:6);
const activeD=s=>s.noCrack?s.d.slice(0,5):s.d;
const activeV=s=>s.noCrack?[...s.v.slice(0,5),s.v.at(-1)]:s.v;
const endValue=(s,i)=>s.noCrack&&i===4?s.v.at(-1):s.v[i+1];
const projected=s=>({...s,v:activeV(s),d:activeD(s)});
const sum=a=>a.reduce((x,y)=>x+y,0), totalOf=s=>sum(activeD(s)),copy=s=>JSON.parse(JSON.stringify(s)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),group=i=>i<3?0:i<5?1:2;
const mmss=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
const signedTime=n=>(n<0?'−':n>0?'+':'')+mmss(Math.abs(n)),fmt=n=>(Math.round((Math.abs(n)+1e-9)*100)/100).toFixed(2).replace(/^/,n<0?'−':''),delta=n=>(n>0.00001?'+':'')+fmt(n);
// Charge is an independent machine setting. Use the first bean-surface sample for A0.
const beanStart=s=>s.beanStart??(s.v[1]>64.4?64.4:Math.floor(s.v[1]*5)/10);
const startValue=(s,i)=>i?s.v[i]:beanStart(s);
const pointCount=(s,i)=>s.points?.[i]?.length??0;
const band=(s,i)=>present(s,i)?startValue(s,i)+' → '+endValue(s,i)+'°C':'—';
const rate=(s,i)=>present(s,i)?30*(endValue(s,i)-startValue(s,i))/s.d[i]:null;
const rates=s=>activeIds(s).map((_,i)=>rate(s,i));
const cumulative=s=>activeD(s).reduce((a,x)=>[...a,a[a.length-1]+x],[0]);
const wholePhase=s=>[sum(s.d.slice(0,3)),s.d[3]+s.d[4],...(s.noCrack?[]:[s.d[5]])];
const sameBounds=(a,b,i)=>present(a,i)&&present(b,i)&&startValue(a,i)===startValue(b,i)&&endValue(a,i)===endValue(b,i);
const sameSizes=(a,b)=>!!a.noCrack===!!b.noCrack&&activeIds(a).every((_,i)=>sameBounds(a,b,i));
function seconds(value){
 const v=String(value).trim().normalize('NFKC').replace(/\s+/g,'').replace('：',':').replace('分',':').replace('秒','');
 if(/^\d{1,6}$/.test(v))return Number(v);
 const m=/^(\d{1,4}):([0-5]?\d)$/.exec(v);
 return m?Number(m[1])*60+Number(m[2]):NaN;
}
function celsius(value){
 const v=String(value).trim().normalize('NFKC').replace(/°C?$/i,'').replace(',','.');
 return /^\d{1,3}(\.\d)?$/.test(v)?Number(v):NaN;
}
function invalid(s){
 if(s&&s.negativeC!==undefined&&typeof s.negativeC!=='boolean')return 'C 段负 RoR 设置无效';
 if(s&&s.noCrack!==undefined&&typeof s.noCrack!=='boolean')return '无一爆模式设置无效';
 if(!s||!Array.isArray(s.v)||s.v.length!==7||s.v.some(n=>!Number.isFinite(n)||n<0||n>500||Math.abs(n*10-Math.round(n*10))>1e-7))return '温度请输入 0 至 500°C 的数字，最多一位小数';
 if(s.baseline!==undefined&&!['smooth','classic'].includes(s.baseline))return '曲线模式无效';
 if(s.beanStart!==undefined&&(!Number.isFinite(s.beanStart)||s.beanStart<0||s.beanStart>=s.v[1]||Math.abs(10*s.beanStart-Math.round(10*s.beanStart))>1e-7))return '起始豆表温度须低于回温点，最多一位小数';
 if(s.points!==undefined&&(!Array.isArray(s.points)||s.points.length!==6||s.points.some((list,i)=>
  !Array.isArray(list)||list.length>5||list.some((p,k)=>!p||!Number.isFinite(p.x)||p.x<=0||p.x>=1||
   (k&&p.x<=list[k-1].x)||!Number.isFinite(p.delta)||Math.abs(p.delta)>1||
   (p.shift!==undefined&&(i!==5||!Number.isFinite(p.shift)||Math.abs(p.shift)>1000))))))return '控制点数据无效';
 if(s.curve!==undefined&&(!Array.isArray(s.curve)||s.curve.length!==6||s.curve[0]!==0||s.curve.some(x=>!Number.isInteger(x)||Math.abs(x)>100)))return '区间曲率无效';
 if(s.v[0]<=s.v[1])return '投豆温度须高于回温点温度';
 for(let i=1;i<activeIds(s).length;i++){
  if(i===5&&signedC(s))continue;
  if(s.v[i]>=endValue(s,i))return i===5?'请将下豆温度设为高于 FC，或勾选「允许 C 段负 RoR」。':ids[i]+' 的终点温度必须高于起点温度'
 }
 if(!Array.isArray(s.d)||s.d.length!==6||s.d.some(n=>!Number.isInteger(n)||n<1||n>3599))return '每段时长须在 00:01 至 59:59 之间';
 if(!Array.isArray(s.names)||s.names.length!==3||s.names.some(n=>typeof n!=='string'||!n.trim()||n.length>18))return '阶段名称需填写 1 至 18 个字符';
 return '';
}
function durationChange(s,i,sec,comp){
 if(!present(s,i)||(comp>=0&&!present(s,comp)))return '无一爆模式下 C 段已停用';
 if(!Number.isInteger(sec)||sec<1||sec>3599)return '请输入分:秒或总秒数，每段范围为 00:01 至 59:59';
 if(comp===i)return '此区间正用于自动补时，可先更换补时区间';
 if(comp>=0){
  const newSec=s.d[comp]+s.d[i]-sec;
  if(newSec<1||newSec>3599)return ids[comp]+' 补时后超出 00:01 至 59:59 的范围';
  s.d[comp]=newSec;
 }
 s.d[i]=sec;
 return '';
}
// Integer allocation preserves the target exactly, including rounding and bounds.
function distribute(s,goal,style){
 const used=activeIds(s).map((id,i)=>i);
 if(!Number.isInteger(goal)||goal<used.length||goal>3599*used.length)return null;
 const set=style==='all'?used:style==='after'?used.slice(1):[Number(style)];
 if(!set.every(i=>used.includes(i)))return null;
 const out=copy(s);
 let remaining=goal-totalOf(s)+sum(set.map(i=>s.d[i])),todo=[...set];
 if(remaining<todo.length||remaining>3599*todo.length)return null;
 while(todo.length){
  const weight=sum(todo.map(i=>s.d[i]));
  const parts=todo.map(i=>({i,val:s.d[i]*remaining/weight}));
  const extreme=parts.find(p=>p.val<1||p.val>3599);
  if(extreme){
   const v=extreme.val<1?1:3599;
   out.d[extreme.i]=v;remaining-=v;todo=todo.filter(i=>i!==extreme.i);continue;
  }
  for(const p of parts){out.d[p.i]=Math.floor(p.val);remaining-=out.d[p.i]}
  parts.sort((a,b)=>(b.val%1)-(a.val%1));
  for(let k=0;k<remaining;k++)out.d[parts[k].i]++;
  break;
 }
 return !invalid(out)&&totalOf(out)===goal?out:null;
}
