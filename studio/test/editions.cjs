const fs0=require('fs');
const harness=fs0.readFileSync('test/dom.cjs','utf8').split('\nboot();')[0];
for(const edition of ['Desktop','Mobile']){
 const mobile=edition==='Mobile';
 const path='../'+edition.toLowerCase()+'/S7X-'+edition+'.html';
 const page=fs0.readFileSync(path,'utf8');
 const run=new Function('require','mobile','page',harness.replace("fs.readFileSync('dist/S7X-Roast-Studio.html','utf8')",'page').replace('Object.assign(win.localStorage,storage)',`
   Object.assign(win.localStorage,storage);
   const original=win.getComputedStyle.bind(win);
   win.getComputedStyle=el=>el.id==='mInfo'?{display:mobile?'flex':'none'}:original(el)
 `)+`
 size=mobile?[345,186,123]:[1150,315,177];boot();
 assert.equal(doc.documentElement.dataset.edition,mobile?'mobile':'desktop');
 assert.equal($('startup'),null);
 assert.equal(src.includes('id="mCurve"'),true);
 assert.equal(src.includes('#mNav{grid-area:nav'),mobile);
 const check=()=>app.window.eval('geom.model.rolling(220)');
 const initialRate=check();
 if(mobile){click('mMinus');click('mPlus');click('mCurve')}
 else{slider(2,119);slider(2,120);click('shape')}
 assert.equal(initialRate,check());
 click('addPoint');click('ptLater');click('ptUp');click('ok');
 assert.equal(app.window.eval('geom.model.parts[2].points[0]'),61);
 click(mobile?'mSave':'save');click('ok');savedata();boot();
 assert.equal(app.window.eval('records.length'),1);
 assert.equal(app.window.eval('geom.model.parts[2].points[0]'),61);
 assert(!errors.length);app.window.close();
 console.log('PASS '+doc.title+' · boot, timing, editor, persistence')
 `);
 run(require,mobile,page)
}
