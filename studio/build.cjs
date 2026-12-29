const fs=require('fs'),read=file=>fs.readFileSync(file,'utf8');
const icons=require('./icons.json');
function icon(name){if(!icons[name])throw new Error(name);
 const shapes=icons[name].map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+shapes+'</svg>'}
const logo=fs.readFileSync('../s7x.png').toString('base64');
const parts={CSS:read('style.css')+'\n'+read('mobile.css')+'\n'+read('dynamic.css')+'\n'+read('touch.css'),TRAJECTORY:read('smooth.js')+'\n'+read('trajectory.js'),POINTS:read('points.js'),DYNAMIC:read('dynamic.js'),MOBILE:read('mobile.html'),TOUCH:read('mobile.js'),SYNC:read('sync.js'),CORE:read('model.js'),DRAW:read('chart.js'),APP:read('app.js'),PANELS:read('panels.js')};
const html=read('shell.html').replace(/@@([A-Z]+)@@/g,(all,k)=>parts[k]||all).replaceAll('@@LOGO@@',logo).replace(/@@(\w+)@@/g,(_,k)=>icon(k)).replace('</body>','<!--\n'+read('lucide-LICENSE').replaceAll('--','–')+'\n-->\n</body>');
if(html.includes('@@'))throw Error('unresolved');
new Function(html.split('<script>')[1].split('</script>')[0]);
fs.writeFileSync('dist/S7X-Roast-Studio.html',html);
