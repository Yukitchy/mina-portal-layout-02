// 5案をPC/スマホで開いて撮り、はみ出し・JSエラー・件数・GO無効を確かめる。node tools/check.js（:8871 配信中に）
const {chromium}=require(process.env.HOME+'/.dev-browser/node_modules/playwright-core');
const U=process.env.U||'http://localhost:8871/';
(async()=>{const b=await chromium.launch({channel:'chrome'});let bad=0;
const ok=(c,m)=>{console.log((c?'✅':'❌')+' '+m);if(!c)bad++};
for(const n of [1,2,3,4,5])for(const [w,h,tag] of [[1440,900,'pc'],[390,844,'sp']]){
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 p.on('dialog',d=>{p._dlg=d.message();d.dismiss()});
 await p.goto(U+n+'/');await p.waitForLoadState('networkidle');await p.waitForTimeout(400);
 const g=await p.evaluate(()=>({ov:document.documentElement.scrollWidth-innerWidth,
   small:[...document.querySelectorAll('body *')].filter(e=>e.offsetParent!==null&&[...e.childNodes].some(c=>c.nodeType===3&&c.textContent.trim())&&parseFloat(getComputedStyle(e).fontSize)<11).length}));
 ok(g.ov<=0,`案${n}${tag} 横はみ出しなし(${g.ov})`);ok(!g.small,`案${n}${tag} 11px未満なし`);
 await p.screenshot({path:`shots/${n}-${tag}.png`,fullPage:tag=='pc'});
 if(tag=='sp')await p.screenshot({path:`shots/${n}-sp-full.png`,fullPage:true});
 const t=p.locator('[data-tab=rank]:visible').first();
 if(await t.count()){await t.click();await p.waitForTimeout(250);
  ok(await p.locator('[data-go=rank]:visible').first().isDisabled(),`案${n}${tag} 順位表0件でGO無効`);
  await p.screenshot({path:`shots/${n}-${tag}-rank.png`,fullPage:tag=='pc'});
  await p.locator('[data-tab=articles]:visible').first().click();await p.waitForTimeout(600);
  await p.screenshot({path:`shots/${n}-${tag}-articles.png`,fullPage:tag=='pc'})}
 const go=p.locator('[data-go]:not([disabled]):visible').first();
 if(await go.count()){await go.click();await p.waitForTimeout(150);ok(/Schedule確定/.test(p._dlg||''),`案${n}${tag} GO確認に線引き`)}
 ok(!errs.length,`案${n}${tag} JSエラーなし ${errs}`);await p.close()}
await b.close();console.log(bad?`❌ ${bad}件`:'✅ 全項目OK');process.exit(bad?1:0)})();
