const fs1=require('fs'),{DatabaseSync}=require('node:sqlite'),eq=require('node:assert/strict');
async function main(){
 const db=new DatabaseSync(':memory:');db.exec(fs1.readFileSync('test/curves.sql','utf8'));
 const env={DB:{prepare(sql){return {stmt:db.prepare(sql),args:[],bind(...a){this.args=a;return this}}},async batch(q){return q.map(o=>({results:o.stmt.all(...o.args)}))}}};
 const worker=(await import('../artifacts/worker.mjs')).default;
 const get=(p,opts)=>worker.fetch(new Request('https://unit.test'+p,opts),env);
 const page=await (await get('/')).text();eq.equal(page.includes('s7x-hosted'),true);eq(!/crake/i.test(page));eq.equal(page.match(/No-Crack/g).length,5);
 const man=await(await get('/manifest.webmanifest')).json();for(const img of man.icons)eq.equal((await get(img.src)).status,200);
 const sw=await(await get('/sw.js')).text();new Function(sw);
 eq.equal((await get('/api/curves')).status,403);
 const shell=fs1.readFileSync('test/dom.cjs','utf8').split('\nboot();')[0].replace("fs.readFileSync('dist/S7X-Roast-Studio.html','utf8')","page").replace("Object.assign(win.localStorage,storage)","Object.assign(win.localStorage,storage);win.fetch=(url,opts)=>get(url,opts)");
 const run=new Function('page','get','require',shell+';boot();return {app,click,input,Q,$,E,errors,field}');
 const a=run(page,get,require),b=run(page,get,require);
 async function sync(dev){await dev.app.window.eval('syncNow()');eq.equal(dev.errors.length,0)}
 await sync(a);await sync(b);
 a.click('mParams');a.click('mOff');a.field('mp6','202.2');a.click('ok');
 a.click('shape');a.click('addPoint');a.click('ptUp');a.click('ok');
 a.click('mSave');a.input('profileName','测试同步');a.click('ok');await sync(a);await sync(b);
 b.click('mLib');eq.equal(b.Q('.meta strong').textContent.trim(),'测试同步');b.Q('.load').click();eq.equal(b.app.window.eval('state.points[2].length'),1);eq.equal(b.$('mTabs').children[5].disabled,true);
 b.click('mLib');b.Q('.edit').click();b.input('profileName','B 改名');b.click('ok');await sync(b);await sync(a);
 a.click('mCompare');eq.equal(a.Q('.meta strong').textContent.trim(),'B 改名');a.Q('.pick').click();
 b.Q('.delete').click();b.click('ok');await sync(b);await sync(a);eq.equal(a.$('mDelta').hidden,true);
 let working=a.app.window.fetch;a.app.window.fetch=()=>Promise.reject(Error());a.click('mSave');a.click('ok');await sync(a);a.click('mLib');eq.equal(a.$('syncStatus').textContent.includes('暂未同步'),true);
 a.app.window.fetch=working;await sync(a);await sync(b);eq.equal(b.Q('.meta')!=null,true);
 a.app.window.close();b.app.window.close();console.log('PASS: 2 simulated clients / SQLite, create, sync No-Crack, load, rename, delete, lost network and recovery, PWA assets, spellings')
}
main().catch(e=>{console.error(e.message,e.stack.slice(0,400));process.exit(1)})
