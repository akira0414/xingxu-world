const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createApp}=require('../server.cjs');
test('雙站網站與社群完整流程',async t=>{
 const codes=new Map();
 const {server,db}=createApp({dbFile:':memory:',sendRegistrationMail:async ({email,code})=>codes.set(email,code)});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>new Promise(resolve=>{
  server.close(resolve);
  server.closeAllConnections();
 }));
 const base='http://127.0.0.1:'+server.address().port;
 function client(){let cookie='';return async(route,{method='GET',body,origin}={})=>{const headers={};if(cookie)headers.Cookie=cookie;if(method!=='GET'){headers['Content-Type']='application/json';headers.Origin=origin||base}const response=await fetch(base+route,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});const setCookie=response.headers.get('set-cookie');if(setCookie)cookie=setCookie.split(';')[0];const type=response.headers.get('content-type')||'';const data=type.includes('application/json')?await response.json():await response.text();return{status:response.status,data,headers:response.headers}}}
 const guest=client(),member=client(),admin=client();let createdId,commentId,memberId;
 const post=(c,url,body={})=>c(url,{method:'POST',body});
 await t.test('品牌、社群、管理頁面與原創圖片可讀；資料庫及伺服器原始碼不可被當作公開檔案取得',async()=>{
  for(const file of ['/','/community.html','/admin.html','/assets/brand.css','/assets/community.js','/assets/hero.png','/assets/city.png','/assets/character.png']){
   const response=await fetch(base+file);
   assert.equal(response.status,200,file);
   await response.arrayBuffer();
  }
  assert.equal((await guest('/server.cjs')).status,404);assert.equal((await guest('/data/xingxu.sqlite')).status,404);
 });
 await t.test('貼文可依世界、分類與關鍵字搜尋，零結果與分頁資訊正確',async()=>{
  const all=await guest('/api/posts');assert.equal(all.data.total,7);assert.equal(all.data.pages,1);
  assert((await guest('/api/posts?world=night')).data.posts.every(p=>p.world==='night'));
  assert((await guest('/api/posts?category='+encodeURIComponent('官方消息'))).data.posts.every(p=>p.category==='官方消息'));
  assert.equal((await guest('/api/posts?q='+encodeURIComponent('不存在的搜尋詞'))).data.total,0);
  assert.equal((await guest('/api/posts?q=%25')).status,200);
  assert.equal((await guest('/api/posts?page=999')).data.posts.length,0);
 });
 await t.test('未登入者不能發文、留言、收藏或存取管理資料',async()=>{
  for(const route of ['/api/posts','/api/posts/1/comments','/api/posts/1/bookmark','/api/reports'])assert.equal((await post(guest,route,{})).status,401);
  assert.equal((await guest('/api/admin')).status,401);
 });
 await t.test('註冊、重複帳號驗證、密碼雜湊與 HttpOnly 工作階段',async()=>{
  assert.equal((await post(member,'/api/registration-code',{email:'traveler@example.test'})).status,200);
  const result=await post(member,'/api/register',{email:'traveler@example.test',code:codes.get('traveler@example.test'),acceptedTerms:true,password:'UniqueTestPassword123!',nickname:'測試旅人'});assert.equal(result.status,201);memberId=result.data.user.id;assert.match(result.headers.get('set-cookie'),/HttpOnly/);assert.match(result.headers.get('set-cookie'),/SameSite=Strict/);
  assert.equal((await member('/api/me')).data.user.nickname,'測試旅人');
  const saved=db.prepare('SELECT * FROM users WHERE id=?').get(memberId);assert.notEqual(saved.password_hash,'UniqueTestPassword123!');assert.equal(saved.password_hash.length,128);assert(saved.salt);
  assert.equal((await post(guest,'/api/register',{email:'TRAVELER@example.test',password:'UniqueTestPassword123!',nickname:'重複旅人'})).status,409);
  assert.equal((await post(guest,'/api/register',{email:'bad',password:'short',nickname:'A'})).status,400);
 });
 await t.test('會員可發布貼文，但不能冒充官方消息或管理員',async()=>{
  const payload={title:'測試：我的天空想像',body:'<script>這段文字必須以純文字呈現</script>\n第二段內容。',category:'玩家創作',world:'sky',image:'character'};
  const result=await post(member,'/api/posts',payload);assert.equal(result.status,201);createdId=result.data.id;
  assert.equal((await guest('/api/posts/'+createdId)).data.post.body,payload.body);
  assert.equal((await post(member,'/api/posts',{...payload,category:'官方消息'})).status,403);
  assert.equal((await post(member,'/api/posts',{...payload,image:'untrusted-url'})).status,400);
  assert.equal((await member('/api/admin')).status,403);
  const mine=await member('/api/posts?view=mine');assert.equal(mine.data.total,1);assert.equal(mine.data.posts[0].id,createdId);
 });
 await t.test('留言可保存；喜歡與收藏可切換；收藏列表依會員分開',async()=>{
  assert.equal((await post(member,'/api/posts/1/comments',{body:'很喜歡這個概念世界！'})).status,201);
  commentId=(await guest('/api/posts/1')).data.comments[0].id;
  assert.equal((await post(member,'/api/posts/'+createdId+'/like')).data.active,true);
  assert.equal((await member('/api/posts/'+createdId)).data.post.likes,1);
  assert.equal((await post(member,'/api/posts/'+createdId+'/like')).data.active,false);
  assert.equal((await member('/api/posts/'+createdId)).data.post.likes,0);
  await post(member,'/api/posts/'+createdId+'/bookmark');assert.equal((await member('/api/posts?view=bookmarks')).data.total,1);
  await post(member,'/api/posts/'+createdId+'/bookmark');assert.equal((await member('/api/posts?view=bookmarks')).data.total,0);
  assert.equal((await post(member,'/api/posts/999999/comments',{body:'找不到的文章'})).status,404);
 });
 await t.test('貼文及留言檢舉可送達管理端，重複檢舉有明確回應',async()=>{
  const payload={targetType:'post',targetId:createdId,reason:'測試管理流程'};
  assert.equal((await post(member,'/api/reports',payload)).status,201);assert.equal((await post(member,'/api/reports',payload)).status,409);
  assert.equal((await post(member,'/api/reports',{targetType:'comment',targetId:commentId,reason:'測試留言審查'})).status,201);
  assert.equal((await post(admin,'/api/registration-code',{email:'manager@example.test'})).status,200);
  assert.equal((await post(admin,'/api/register',{email:'manager@example.test',code:codes.get('manager@example.test'),acceptedTerms:true,password:'AdminTestPassword123!',nickname:'測試管理員'})).status,201);
  db.prepare("UPDATE users SET role='admin' WHERE email=?").run('manager@example.test');
  const reports=await admin('/api/admin');assert.equal(reports.status,200);assert.equal(reports.data.reports.length,2);
 });
 await t.test('管理員可隱藏貼文與留言，前台同步不可見，恢復操作留下紀錄',async()=>{
  let reports=(await admin('/api/admin')).data.reports;const postReport=reports.find(r=>r.target_type==='post'),commentReport=reports.find(r=>r.target_type==='comment');
  assert.equal((await post(admin,'/api/admin/reports/'+postReport.id,{action:'hide'})).status,200);
  assert.equal((await guest('/api/posts/'+createdId)).status,404);assert.equal((await member('/api/posts?view=mine')).data.total,0);
  assert.equal((await post(member,'/api/posts/'+createdId+'/comments',{body:'不可留言'})).status,404);
  await post(admin,'/api/admin/reports/'+commentReport.id,{action:'hide'});assert.equal((await guest('/api/posts/1')).data.comments.length,0);
  assert.equal((await admin('/api/admin')).data.hidden.length,2);
  await post(admin,'/api/admin/restore',{type:'post',id:createdId});await post(admin,'/api/admin/restore',{type:'comment',id:commentId});
  assert.equal((await guest('/api/posts/'+createdId)).status,200);assert.equal((await guest('/api/posts/1')).data.comments.length,1);assert.equal(db.prepare('SELECT count(*) AS n FROM moderation_log').get().n,4);
 });
 await t.test('登入失敗、登出與重新登入處理正確；跨來源寫入被拒絕',async()=>{
  assert.equal((await post(member,'/api/logout')).status,200);assert.equal((await member('/api/me')).data.user,null);
  assert.equal((await post(member,'/api/login',{email:'traveler@example.test',password:'NotTheCorrectPassword'})).status,401);
  assert.equal((await post(member,'/api/login',{email:'traveler@example.test',password:'UniqueTestPassword123!'})).status,200);
  assert.equal((await member('/api/posts/1/like',{method:'POST',body:{},origin:'https://unrelated.example'})).status,403);
 });
 await t.test('僅限作者編輯、刪除，刪除的文字無法由審核功能還原',async()=>{
  const route='/api/posts/'+createdId;
  const edit={method:'PATCH',body:{title:'新的標題',category:'討論',world:'sky',image:'hero',body:'修改過的文章內容'}};
  assert.equal((await admin(route,edit)).status,404);
  assert.equal((await member(route,edit)).status,200);
  assert.equal((await guest(route)).data.post.title,edit.body.title);
  for(const [kind,id] of [['comment',commentId],['post',createdId]]){
   const path='/api/'+kind+'s/'+id;
   assert.equal((await admin(path,{method:'DELETE'})).status,404);
   assert.equal((await member(path,{method:'DELETE'})).status,200);
   assert.equal((await post(admin,'/api/admin/restore',{type:kind,id})).status,404);
  }
  assert.equal((await guest(route)).status,404);
 });
 await t.test('密碼重設驗證碼單次有效，撤銷舊工作階段',async()=>{
  const email='traveler@example.test',password='UniqueNewTestPassword123!';
  assert.equal((await post(guest,'/api/password/forgot',{email})).status,200);
  const code=codes.get(email);
  assert.equal((await post(guest,'/api/password/reset',{email,code:'----',password})).status,422);
  assert.equal((await post(guest,'/api/password/reset',{email,code,password})).status,200);
  assert.equal((await post(guest,'/api/password/reset',{email,code,password})).status,422);
  assert.equal((await member('/api/me')).data.user,null);
  assert.equal((await post(member,'/api/login',{email,password})).status,200);
 });
});
