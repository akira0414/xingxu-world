const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
test('GitHub Pages：獨立靜態產物、子路徑與互動試用',async t=>{
 execFileSync(process.execPath,[path.join(root,'scripts/build-pages.cjs')],{cwd:root,env:{...process.env,GITHUB_REPOSITORY:'akira0414/xingxu-world'},stdio:'pipe'});
 const output=path.join(root,'dist'),read=file=>fs.readFileSync(path.join(output,file),'utf8');
 await t.test('只包含頁面、原創素材與重新產生的範例，不包含後端或會員資料',()=>{
  const names=fs.readdirSync(output);assert(names.includes('.nojekyll'));assert(!names.includes('server.cjs'));assert(!names.includes('data'));assert(!names.includes('.git'));
  const data=JSON.parse(read('assets/demo-posts.json'));assert.equal(data.posts.length,7);
  for(const post of data.posts){assert.equal(post.seed,1);for(const field of ['email','salt','password_hash','token_hash','user_id'])assert(!Object.hasOwn(post,field),field+' should not be exported')}
 });
 await t.test('三個頁面在 Pages 專案子路徑下仍可載入相對素材，展示轉接層先於應用程式執行',()=>{
  for(const file of ['index.html','community.html','admin.html']){
   const html=read(file);if(file==='index.html'){assert(html.indexOf('src="assets/site-mode.js"')<html.indexOf('src="assets/demo.js"'));assert(html.indexOf('src="assets/demo.js"')<html.indexOf('src="assets/shared.js"'));}else{assert(html.includes('assets/trial.js'));assert(!html.includes('auth-form'));}
   for(const [,link] of html.matchAll(/(?:href|src)="([^"]+)"/g)){if(/^(https?:|#)/.test(link))continue;assert(!link.startsWith('/'),file+': absolute asset '+link);assert(fs.existsSync(path.join(output,link.split(/[?#]/)[0])),file+': missing '+link)}
  }
 });
 const element=()=>({className:'',setAttribute(){},append(){},classList:{add(){}}});
 const window={XINGXU_DEMO:{readOnly:true,repository:'akira0414/xingxu-world'}};
 const document={createElement:element,body:element()};let requests=0;
 const context={window,document,URL,location:{href:'https://akira0414.github.io/xingxu-world/community.html'},fetch:async url=>{requests++;assert.equal(url,'assets/demo-posts.json');return{ok:true,json:async()=>JSON.parse(read('assets/demo-posts.json'))}}};
 vm.runInNewContext(read('assets/demo.js'),context);
 await t.test('唯讀模式支援內容、世界、分類、關鍵字、單篇與零結果，資料只讀一次',async()=>{
  assert.equal((await window.demoAPI('/me')).user,null);
  assert.equal((await window.demoAPI('/posts')).total,7);
  assert((await window.demoAPI('/posts?world=sky')).posts.every(p=>p.world==='sky'));
  assert((await window.demoAPI('/posts?category='+encodeURIComponent('玩家創作'))).posts.every(p=>p.category==='玩家創作'));
  assert.equal((await window.demoAPI('/posts?q='+encodeURIComponent('不存在的字串'))).total,0);
  assert.equal((await window.demoAPI('/posts/1')).post.id,1);
  assert.equal((await window.demoAPI('/posts?page=999')).posts.length,0);assert.equal(requests,1);
 });
 await t.test('官網唯讀資料轉接層拒絕寫入，且不會傳送帳號密碼',async()=>{
  for(const route of ['/login','/register','/registration-code','/posts','/posts/1/comments','/posts/1/like','/reports'])await assert.rejects(()=>window.demoAPI(route,{method:'POST',body:'sensitive-test-input'}),error=>error.status===405);
  await assert.rejects(()=>window.demoAPI('/admin'),error=>error.status===403);assert.equal(requests,1);
 });
});
