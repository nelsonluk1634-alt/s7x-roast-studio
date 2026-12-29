const fs=require('fs'),crypto=require('crypto');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const read=p=>fs.readFileSync(p,'utf8');
(async()=>{
 const img=await loadImage('../s7x.png'),icons={},manifest={name:'S7X 烘焙节奏模拟器',short_name:'S7X',display:'standalone',scope:'/',start_url:'/',background_color:'#ffffff',theme_color:'#ffffff',lang:'zh-CN',icons:[]};
 for(const n of [180,192,512]){
  const canvas=createCanvas(n,n),ctx=canvas.getContext('2d');
  ctx.fillStyle='#d71c3b';ctx.fillRect(0,0,n,n);ctx.drawImage(img,.105*n,.237*n,.79*n,.526*n);
  const src='/icon'+n+'.png';icons[src]=canvas.toBuffer('image/png').toString('base64');
  manifest.icons.push({src,type:'image/png',sizes:n+'x'+n})
 }
 const page=read('dist/S7X-Roast-Studio.html').replace('<title>',`<meta name="s7x-hosted" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="S7X"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icon180.png"><title>`).replace("img-src data: blob:;", "img-src 'self' data: blob:; connect-src 'self'; manifest-src 'self'; worker-src 'self';");
 const service=read('offline.js').replace('__VERSION__',crypto.createHash('sha256').update(page).digest('hex').slice(0,14));
 const replace={PAGE:page,MANIFEST:manifest,ICONS:icons,SERVICE:service};
 const server=read('worker.template').replace(/__(\w+)__/g,(_,n)=>n==='MODEL'?read('model.js').split('function durationChange')[0]+read('app.js').split('\n').slice(4,6).join('\n'):JSON.stringify(replace[n]));
 if(!server.includes('const recordValid=')||!server.includes('const cleanState='))throw Error();
 fs.mkdirSync('artifacts',{recursive:true});
 fs.writeFileSync('artifacts/worker.mjs',server);
})();
