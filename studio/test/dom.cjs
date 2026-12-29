const {JSDOM,VirtualConsole}=require('jsdom'),fs=require('fs'),assert=require('node:assert').strict;
const base=process.env.HOME+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/';
const {createCanvas,GlobalFonts,loadImage}=require(fs.existsSync(base+'@napi-rs/canvas')?base+'@napi-rs/canvas':'@napi-rs/canvas');
const src=fs.readFileSync('dist/S7X-Roast-Studio.html','utf8');
let errors=[],storage={},url='https://unit.test/';
let size=[1129,291,175],views,app,doc,Q,$,E,click,input,field,slider,boot=()=>{
 views={};
 const vc=new VirtualConsole();vc.on('jsdomError',e=>{errors.push(e);console.error(e)});vc.on('error',console.error);
 app=new JSDOM(src,{url,runScripts:'dangerously',virtualConsole:vc,beforeParse(win){
  Object.assign(win.localStorage,storage)
  win.ResizeObserver=class{observe(){}disconnect(){}};
  win.HTMLDialogElement.prototype.showModal=function(){this.open=true};win.HTMLDialogElement.prototype.close=function(){this.open=false};
  win.HTMLInputElement.prototype.select=function(){};
  win.HTMLCanvasElement.prototype.getContext=function(){
   if(!views[this.id]||views[this.id].width!==this.clientWidth)views[this.id]=createCanvas(this.clientWidth,this.clientHeight);
   return views[this.id].getContext('2d')
  };
  Object.defineProperty(win.HTMLCanvasElement.prototype,'clientWidth',{get(){return size[0]}})
  Object.defineProperty(win.HTMLCanvasElement.prototype,'clientHeight',{get(){return size[this.id==='tempChart'?1:2]}})
 }});
 doc=app.window.document;
 $=id=>doc.getElementById(id);Q=a=>doc.querySelector(a);E=(e,t)=>e.dispatchEvent(new app.window.Event(t,{bubbles:true}));click=id=>$(id).click();
 input=(id,value)=>{const el=$(id);el.value=value;E(el,'input')};
 field=(id,value)=>{const el=$(id);el.focus();input(id,value);el.blur()};
 slider=(i,v)=>{const id='slider'+i;const el=$(id);E(el,'pointerdown');input(id,v);E(el,'pointerup')};
 assert.equal(errors.length,0);
}
function savedata(){storage=JSON.parse(JSON.stringify(app.window.localStorage));app.window.close()}
function snapshot(name){
 const table=createCanvas(size[0],size[1]+size[2]+60);
 const g=table.getContext('2d');g.fillStyle='white';g.fillRect(0,0,table.width,table.height);
 g.drawImage(views.tempChart,0,0);g.drawImage(views.rorChart,0,size[1]+60);
 fs.writeFileSync('test/'+name+'.png',table.toBuffer('image/png'))
}
boot();
console.log('initial',Q('#bank').textContent.replace(/\s+/g,' '));snapshot('original')
assert.equal(Q('#total b').textContent,'10:00');
assert.equal(Q('#seg2 .reading b').textContent,'7.00')
assert($('refName').hidden);
click('settings');input('bound2','175');assert($('ok').disabled);
input('bound2','140');input('bound3','175');assert(!$('ok').disabled);click('ok');
assert.equal(Q('#seg2 .reading b').textContent,'8.75');
assert.equal(Q('#seg1 .reading b').textContent,'12.50');
assert.equal(Q('#seg3 .reading b').textContent,'3.30');
slider(2,90);assert.equal(Q('#total b').textContent,'09:30');assert.equal(Q('#seg2 .reading b').textContent,'11.67')
click('save');input('profileName','01 快节奏');click('ok');
assert($('refName').hidden);slider(2,120);click('compare');Q('.pick').click();
assert(!$('refName').hidden);assert.equal(Q('#total b').textContent,'10:00');
snapshot('comparison');console.log($('difference').textContent);
click('lock');slider(2,150);assert.equal($('time4').value,'02:10');assert.equal(Q('#total b').textContent,'10:00');
click('undo');assert.equal($('time4').value,'02:40');click('redo');assert.equal($('time4').value,'02:10');
click('free');field('time2','2:00');field('time4','160');assert.equal(Q('#total b').textContent,'10:00');
field('param1','114.5');assert.equal($('param1').value,'114.5°C');
field('param1','200');assert.equal($('param1').value,'114.5°C');
field('paramtime','01:45');assert.equal($('time0').value,'01:45');
click('total');input('goal','12:01');click('ok');assert.equal(Q('#total b').textContent,'12:01');assert.equal($('time0').value,'01:45')
click('difference');assert(Q('.mismatch'));click('done');
click('settings');click('standard');click('ok');assert.equal(Q('#seg2 .interval').textContent,'142 → 170°C')
savedata();boot();
assert.equal(Q('#total b').textContent,'12:01');assert(!$('refName').hidden);
click('library');Q('.edit').click();input('profileName','<b>Title</b>');click('ok');assert(!Q('.entry strong b'));
Q('.load').click();assert($('refName').hidden);
assert.equal(Q('#seg2 .interval').textContent,'140 → 175°C');assert.equal(Q('#total b').textContent,'09:30')
click('compare');Q('.pick').click();slider(2,120);size=[366,182,107];E($('slider2'),'change');click('seg2');click('free');snapshot('narrow')
click('library');Q('.delete').click();click('ok');assert(Q('.empty'));click('close')
click('undo');click('reset');assert.equal(Q('#total b').textContent,'10:00');
assert.equal(errors.length,0);console.log('PASS: slider, locked compensation, temperature edits, comparison, save, persistence, undo, redo, deletion, restoration')
app.window.close()
