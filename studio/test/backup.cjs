const fs1=require('fs');const code=fs1.readFileSync('test/dom.cjs','utf8').split('\nboot();')[0];
eval(code+`
async function testFiles(){
 boot();
 click('shape');click('addPoint');input('bend','7.50');click('ok');
 click('negativeC');click('seg5');click('shape');click('addPoint');input('bend',-1.2);click('ok');
 click('save');input('profileName','分段实验测试');click('ok');
 click('library');let payload=null;
 app.window.URL.createObjectURL=blob=>{payload=blob;return 'blob:demo'};
 app.window.URL.revokeObjectURL=()=>{};
 app.window.HTMLAnchorElement.prototype.click=function(){assert(this.download.endsWith('.json'))};
 click('export');
 const fileText=await new Promise((r,j)=>{const fp=new app.window.FileReader();fp.onload=()=>r(fp.result);fp.onerror=j;fp.readAsText(payload)});
 assert.equal(JSON.parse(fileText).records[0].name,'分段实验测试');
 assert.equal(JSON.parse(fileText).records[0].s.points[2].length,1);
 const c=JSON.parse(fileText).records[0].s;
 assert(c.negativeC&&c.points[5][0].shift<0);
 Q('.delete').click();click('ok');assert(Q('.empty'));
 const put=async text=>{Object.defineProperty($('importer'),'files',{configurable:true,value:[{size:text.length,text:async()=>text}]});await $('importer').onchange()};
 await put(fileText);assert(Q('.entry'));assert(Q('.meta').textContent.includes('分段实验测试'));
 await put(fileText);assert.equal(doc.querySelectorAll('.entry').length,1);
 await put('{"format":"fake","records":[]}');assert(Q('.mismatch'));assert.equal(doc.querySelectorAll('.entry').length,1);
 assert(app.window.eval('records[0].s.negativeC'));
 assert.equal(app.window.eval('fmt(trajectory(records[0].s).rolling(570))'),'−1.20');
 click('close');click('segments');assert.equal(doc.querySelectorAll('#content tbody tr').length,9);click('done');
 click('settings');input('name1','<test>');click('ok');click('segments');assert(!Q('test'));assert($('content').textContent.includes('<test>'));click('done');
 click('total');input('goal','09:75');assert($('ok').disabled);click('cancel');
 click('lock');$('comp').value='3';E($('comp'),'change');assert($('slider3').disabled);
 slider(2,140);assert.equal($('time3').value,'01:20');assert.equal(Q('#total b').textContent,'10:00');
 assert(!errors.length);app.window.close();console.log('PASS: backup export/restore, deduplication, rejection, segment details, custom names, invalid time, custom compensation.');
}
testFiles().catch(e=>{console.error(e);process.exitCode=1});
`)
