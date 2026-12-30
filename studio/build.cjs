const fs=require('fs'),read=file=>fs.readFileSync(file,'utf8');
const icons=require('./icons.json');
function icon(name){if(!icons[name])throw new Error(name);
 const shapes=icons[name].map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+shapes+'</svg>'}
const logo=fs.readFileSync('../s7x.png').toString('base64');
const parts={
 TRAJECTORY:read('smooth.js')+'\n'+read('trajectory.js'),POINTS:read('points.js'),
 DYNAMIC:read('dynamic.js'),MOBILE:read('mobile.html'),TOUCH:read('mobile.js'),
 SYNC:read('sync.js'),CORE:read('model.js'),DRAW:read('chart.js'),
 APP:read('app.js'),PANELS:read('panels.js')
};
const mobileRule='@media(max-width:950px),(max-width:1366px) and (pointer:coarse)';
const phoneCss=read('mobile.css'),dynamicCss=read('dynamic.css');
function styles(target){
 // Shared controls and model, independent layouts. Keep only the common
 // visibility and form rules from mobile.css for the desktop build.
 const desktop=target==='desktop';
 const media=desktop?'@media not all':target==='mobile'?'@media all':mobileRule;
 return [read('style.css'),...(target==='mobile'?[]:[read('lock.css')]),desktop?phoneCss.split(mobileRule)[0]:phoneCss,
   dynamicCss,desktop?'':read('touch.css'),
   desktop?'body{min-width:960px}':target==='mobile'?'h2 small{display:none}':'',
   '#startup{position:fixed;inset:0;z-index:100;background:white;padding:12vh 7vw;line-height:1.65}',
   '#startup strong{display:block;color:var(--red);margin-bottom:14px;font-size:22px}']
   .join('\n').replaceAll(mobileRule,media)
}
function build(target,dest,name,help){
 const entries={...parts,CSS:styles(target)};
 const page=read('shell.html')
  .replace('<html lang="zh-CN">','<html lang="zh-CN" data-edition="'+target+'">')
  .replace('· 动态 RoR</title>','· '+name+'</title>')
  .replace('<body>','<body><div id="startup" role="status"><strong>S7X · '+name+'</strong>'+help+'</div>')
  .replace(/@@([A-Z]+)@@/g,(all,k)=>entries[k]??all)
  .replaceAll('@@LOGO@@',logo).replace(/@@(\w+)@@/g,(_,k)=>icon(k))
  .replace('</script>',"document.getElementById('startup').remove();\n</script>")
  .replace('</body>','<!--\n'+read('lucide-LICENSE').replaceAll('--','–')+'\n-->\n</body>');
 if(page.includes('@@'))throw Error('unresolved');
 new Function(page.split('<script>')[1].split('</script>')[0]);
 fs.mkdirSync(require('path').dirname(dest),{recursive:true});
 fs.writeFileSync(dest,page)
}
const desktopHelp='如果一直停在这里，请下载完整的 HTML 文件，用 Safari 或 Chrome 打开。GitHub 的源码页和聊天预览不能运行模拟器。';
build('desktop','../desktop/S7X-Desktop.html','电脑版',desktopHelp);
build('mobile','../mobile/S7X-Mobile.html','移动版','如果一直停在这里，请在 Mac 上解压移动版启动包，运行 mobile-launch.command，再用同一 Wi-Fi 下的手机扫码，在 Safari 或 Chrome 中打开。');
 // Internal responsive build used by the existing model tests and optional worker.
build('auto','dist/S7X-Roast-Studio.html','动态 RoR',desktopHelp);

// GitHub Pages publishes only these standalone pages.
for(const [source,dir] of [['dist/S7X-Roast-Studio.html',''],['../desktop/S7X-Desktop.html','desktop'],['../mobile/S7X-Mobile.html','mobile']]){
 const folder=require('path').join(__dirname,'../docs',dir);
 fs.mkdirSync(folder,{recursive:true});
 fs.copyFileSync(require('path').resolve(__dirname,source),require('path').join(folder,'index.html'));
}
