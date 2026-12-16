const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const sharp=require('sharp');
const {createApp}=require('../server.cjs');

test('App 與網頁共用會員、作品與審核狀態',async t=>{
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'xingxu-media-'));
 let code;
 const {db,server}=createApp({dbFile:':memory:',uploadDir:dir,sendRegistrationMail:async data=>{code=data.code}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(async()=>{
  await new Promise(resolve=>server.close(resolve));
  fs.rmSync(dir,{recursive:true,force:true});
 });
 const url='http://127.0.0.1:'+server.address().port;
 async function call(route,auth={},body,status=200,method=body?'POST':'GET'){
  const form=body instanceof FormData;
  const response=await fetch(url+'/api'+route,{method,headers:{...auth,...(form?{}:{'Content-Type':'application/json'})},body:form?body:JSON.stringify(body)});
  const data=await response.json();
  assert.equal(response.status,status,route+JSON.stringify(data));
  return {...data,cookie:response.headers.get('set-cookie')?.split(';')[0]};
 }
 const password='Ocean5River!Blue';
 async function register(email){
  await call('/registration-code',{},{email});
  const session=await call('/mobile/register',{},{email,password,code,acceptedTerms:true},201);
  assert.equal(session.cookie,undefined);
  assert.ok(session.expires>Date.now());
  return {Authorization:'Bearer '+session.token};
 }
 const email='star@example.test';
 const app=await register(email),other=await register('other@example.test');
 db.prepare("UPDATE users SET role='admin' WHERE email=?").run(email);
 const {cookie}=await call('/login',{},{email,password});
 const web={Cookie:cookie};
 assert.equal((await call('/me',web)).user.role,'admin');
 assert.equal((await call('/me',app)).user.role,'member');
 const logged=await call('/mobile/login',{},{email,password});
 assert.equal(logged.user.role,'member');
 await call('/admin',{Authorization:'Bearer '+logged.token},undefined,403);
 assert.equal((await call('/me',{Cookie:'xingxu_session='+logged.token})).user,null);
 assert.equal((await call('/me',{Authorization:'Bearer '+cookie.split('=')[1]})).user,null);
 const form=new FormData();
 form.append('image',new Blob(['bad']),'image.jpg');
 await call('/uploads',{},form,401);
 await call('/uploads',app,form,422);
 form.set('image',new Blob([Buffer.alloc(5*1024*1024+1)]),'big.jpg');
 await call('/uploads',app,form,413);
 const bytes=await sharp({create:{width:2400,height:600,channels:3,background:'blue'}}).png().toBuffer();
 form.set('image',new Blob([bytes]),'image.png');
 const {imageId}=await call('/uploads',app,form,201);
 const post={imageId,image:'hero',title:'測試新文章',body:'一篇測試文章的內容',category:'玩家創作',world:'sky'};
 await call('/posts',other,post,400);
 await call('/posts',app,{...post,category:'官方消息'},403);
 const {id}=await call('/posts',app,post,201);
 await call('/posts',app,post,400);
 const route='/posts/'+id;
 const {imageUrl}= (await call(route,web)).post;
 const image=await fetch(url+imageUrl);
 assert.equal(image.headers.get('content-type'),'image/webp');
 assert.equal((await sharp(Buffer.from(await image.arrayBuffer())).metadata()).width,1920);
 await call(route,web,{...post,imageId:undefined},200,'PATCH');
 assert.equal((await call(route)).post.imageUrl,imageUrl);
 await call(route+'/bookmark',web,{});
 assert.equal((await call('/posts?view=bookmarks',app)).posts[0].id,id);
 assert.equal((await call('/posts?view=bookmarks',other)).posts.length,0);
 await call('/reports',other,{targetId:id,targetType:'post',reason:'測試檢舉'},201);
 const report=(await call('/admin',web)).reports[0];
 assert.equal(report.image_id,imageId);
 await call('/admin/reports/'+report.id,web,{action:'hide'});
 assert.equal((await fetch(url+imageUrl)).status,404);
 await call('/admin/restore',web,{type:'post',id});
 assert.equal((await fetch(url+imageUrl)).status,200);
 await call(route,app,undefined,200,'DELETE');
 assert.equal((await fetch(url+imageUrl)).status,404);
 await call('/logout',app,{});
 assert.equal((await call('/me',app)).user,null);
 assert.equal((await call('/me',web)).user.role,'admin');
})

test('備份可以獨立還原，未綁定圖片會到期',async t=>{
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'xingxu-snapshot-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const dbFile=path.join(dir,'test.sqlite');
 const uploadDir=path.join(dir,'uploads');
 fs.mkdirSync(uploadDir);
 const {db,server}=createApp({dbFile});
 const user=db.prepare('SELECT id FROM users LIMIT 1').get();
 for(const id of ['unused','attached']){
  db.prepare('INSERT INTO uploads VALUES(?,?,?)').run(id,user.id,1);
  fs.writeFileSync(path.join(uploadDir,id+'.webp'),'content');
 }
 db.exec("UPDATE posts SET image_id='attached' WHERE id=1");
 const root=path.join(dir,'copies');
 const output=require('node:child_process').execFileSync(process.execPath,[path.resolve(__dirname,'../scripts/snapshot.cjs')],{
  env:{...process.env,XINGXU_DB:dbFile,XINGXU_BACKUPS:root},encoding:'utf8'
 }).trim();
 server.emit('close');
 assert.ok(fs.existsSync(path.join(output,'COMPLETE')));
 const restored=createApp({dbFile:path.join(output,'community.sqlite')});
 assert.equal(restored.db.prepare('SELECT COUNT(*) AS n FROM uploads').get().n,1);
 assert.ok(fs.existsSync(path.join(output,'uploads','attached.webp')));
 assert.ok(!fs.existsSync(path.join(output,'uploads','unused.webp')));
 restored.server.emit('close');
});
