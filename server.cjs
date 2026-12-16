const {backup,migrate,media}=require('./media.cjs');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {promisify}=require('node:util');
const {DatabaseSync}=require('node:sqlite');
const {passwordStatus,nicknameStatus,emailError}=require('./assets/account-rules.js');
const {matchingSeeds}=require('./assets/en.js');
const scrypt=promisify(crypto.scrypt);
const CATEGORIES=['攻略','討論','玩家創作','活動','官方消息'];
const WORLDS=['sky','night','all'];
const IMAGES=['hero','city','character'];
function registrationMailer() {
 const endpoint=process.env.XINGXU_MAIL_WEBHOOK;
 const token=process.env.XINGXU_MAIL_TOKEN;
 if(!endpoint||!token)return null;
 const url=new URL(endpoint);
 if(url.protocol!=='https:')throw new Error('XINGXU_MAIL_WEBHOOK must use HTTPS.');
 return async ({email,code,purpose})=>{
  const response=await fetch(url,{
   method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
   body:JSON.stringify({to:email,subject:purpose==='reset'?'星序社群｜重設密碼':'星序社群｜信箱驗證碼',text:'你的星序驗證碼是 '+code+'，10 分鐘內有效。'}),
   redirect:'error',signal:AbortSignal.timeout(8000)
  });
  await response.body?.cancel();
  if(!response.ok)throw new Error('Mail delivery failed.');
 };
}
function createApp({dbFile=process.env.XINGXU_DB||path.join(__dirname,'data','xingxu.sqlite'),uploadDir=path.join(path.dirname(dbFile),'uploads'),publicOrigin=process.env.XINGXU_ORIGIN,sendRegistrationMail=registrationMailer()}={}){
 if(dbFile!==':memory:')fs.mkdirSync(path.dirname(dbFile),{recursive:true});
 const db=new DatabaseSync(dbFile);db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
 backup(db,dbFile);
 db.exec(`CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE NOT NULL,nickname TEXT NOT NULL,nickname_key TEXT,salt TEXT NOT NULL,password_hash TEXT NOT NULL,role TEXT NOT NULL DEFAULT 'member');
 CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id),title TEXT NOT NULL,body TEXT NOT NULL,category TEXT NOT NULL,world TEXT NOT NULL,image TEXT NOT NULL,created_at TEXT NOT NULL,hidden INTEGER NOT NULL DEFAULT 0,seed INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS comments(id INTEGER PRIMARY KEY,post_id INTEGER NOT NULL REFERENCES posts(id),user_id INTEGER NOT NULL REFERENCES users(id),body TEXT NOT NULL,created_at TEXT NOT NULL,hidden INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS reactions(user_id INTEGER NOT NULL REFERENCES users(id),post_id INTEGER NOT NULL REFERENCES posts(id),kind TEXT NOT NULL CHECK(kind IN ('like','bookmark')),PRIMARY KEY(user_id,post_id,kind));
 CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id),target_type TEXT NOT NULL CHECK(target_type IN ('post','comment')),target_id INTEGER NOT NULL,reason TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL,UNIQUE(user_id,target_type,target_id));
 CREATE TABLE IF NOT EXISTS moderation_log(id INTEGER PRIMARY KEY,admin_id INTEGER NOT NULL REFERENCES users(id),action TEXT NOT NULL,target_type TEXT NOT NULL,target_id INTEGER NOT NULL,created_at TEXT NOT NULL);`);
 migrate(db);
 // Preserve existing accounts and display names while reserving normalized names.
 // Legacy duplicate display names retain unique internal keys; new registrations cannot reuse them.
 db.exec('BEGIN IMMEDIATE');
 try {
  if(!db.prepare('PRAGMA table_info(users)').all().some(column=>column.name==='nickname_key'))db.exec('ALTER TABLE users ADD COLUMN nickname_key TEXT');
  if(!db.prepare('PRAGMA table_info(users)').all().some(column=>column.name==='terms_accepted_at'))db.exec('ALTER TABLE users ADD COLUMN terms_accepted_at TEXT');
  const rows=db.prepare('SELECT id,nickname,nickname_key FROM users ORDER BY id').all();
  const keys=new Set(rows.filter(row=>row.nickname_key).map(row=>row.nickname_key));
  const update=db.prepare('UPDATE users SET nickname_key=? WHERE id=?');
  for(const row of rows){if(row.nickname_key)continue;const base=nicknameStatus(row.nickname).key;const key=keys.has(base)?base+'\u0000legacy:'+row.id:base;update.run(key,row.id);keys.add(key)}
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS users_nickname_key_unique ON users(nickname_key)');
  db.exec('COMMIT');
 } catch(error) { db.exec('ROLLBACK'); db.close(); throw error; }
 if(!db.prepare('SELECT id FROM users WHERE email=?').get('concept@example.invalid')){
  const id=db.prepare('INSERT INTO users(email,nickname,nickname_key,salt,password_hash,role) VALUES(?,?,?,?,?,?)').run('concept@example.invalid','星序觀測站',nicknameStatus('星序觀測站').key,'',crypto.randomBytes(64).toString('hex'),'editor').lastInsertRowid;
  const items=require('./assets/seeds.js');const insert=db.prepare('INSERT INTO posts(user_id,title,body,category,world,image,created_at,seed) VALUES(?,?,?,?,?,?,?,1)');for(const item of items)insert.run(id,...item);
 }
 const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
 const tokenFrom=req=>{if(req.headers.authorization!==undefined)return /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization)?.[1]||"";const token=(req.headers.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith('xingxu_session='));return token?token.slice(15):''};
 const currentUser=req=>{const token=tokenFrom(req);if(!/^[a-f0-9]{64}$/.test(token))return null;return db.prepare(`SELECT u.id,u.nickname,CASE s.source WHEN 'mobile' THEN 'member' ELSE u.role END AS role FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token_hash=? AND s.expires>? AND s.source=?`).get(hash(token),Date.now(),req.headers.authorization?'mobile':'web')||null};
 const now=()=>new Date().toISOString();
 const fail=(status,message)=>{throw Object.assign(new Error(message),{status})};
 const images=media(db,uploadDir,fail);
 const cleanup=()=>{try{images.clean()}catch(error){console.error(error)}};
 cleanup();
 const timer=setInterval(cleanup,3600000).unref();
 const requireUser=req=>{const user=currentUser(req);if(!user)fail(401,'請先登入，再進行這個操作。');return user};
 const requireAdmin=req=>{const user=requireUser(req);if(user.role!=='admin')fail(403,'這個功能僅限管理員使用。');return user};
 function text(value,min,max,label){if(typeof value!=='string')fail(400,label+'格式不正確。');const v=value.trim();if(v.length<min||v.length>max)fail(400,label+'需要 '+min+'～'+max+' 個字元。');return v}
 function idOf(value){const id=Number(value);if(!Number.isSafeInteger(id)||id<1)fail(400,'項目編號不正確。');return id}
 function visiblePost(id){const post=db.prepare('SELECT * FROM posts WHERE id=? AND hidden=0').get(id);if(!post)fail(404,'這篇貼文不存在或已被隱藏。');return post}
 function publicPost(post,user){return {...post,imageUrl:post.image_id?'/api/images/'+post.image_id:null,liked:user?!!db.prepare("SELECT 1 FROM reactions WHERE user_id=? AND post_id=? AND kind='like'").get(user.id,post.id):false,bookmarked:user?!!db.prepare("SELECT 1 FROM reactions WHERE user_id=? AND post_id=? AND kind='bookmark'").get(user.id,post.id):false}}
 const postSelect=`SELECT p.*,u.nickname,u.role,(SELECT count(*) FROM reactions r WHERE r.post_id=p.id AND r.kind='like') AS likes,(SELECT count(*) FROM comments c WHERE c.post_id=p.id AND c.hidden=0) AS comments FROM posts p JOIN users u ON u.id=p.user_id`;
 function send(res,status,data,headers={}){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers});res.end(JSON.stringify(data))}
 function setSession(res,userId,mobile){
  const token=crypto.randomBytes(32).toString('hex'),expires=Date.now()+604800000;
  db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires,source) VALUES(?,?,?,?)').run(hash(token),userId,expires,mobile?'mobile':'web');
  if(mobile)return {token,expires};
  res.setHeader('Set-Cookie','xingxu_session='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800'+(publicOrigin?'; Secure':''));
  return {};
 }
 const rates=new Map();
 const registrationCodes=new Map(),resetCodes=new Map();
 function limit(req,key,max){const slot=Math.floor(Date.now()/60000),name=req.socket.remoteAddress+':'+key;const entry=rates.get(name);const next=entry&&entry.slot===slot?entry:{slot,count:0};next.count++;rates.set(name,next);if(next.count>max)fail(429,'操作太頻繁，請稍候一分鐘再試。')}
 async function body(req){if(!String(req.headers['content-type']||'').startsWith('application/json'))fail(415,'請使用 JSON 格式。');let bytes=0,chunks=[];for await(const chunk of req){bytes+=chunk.length;if(bytes>32768)fail(413,'內容太長，請縮短後重試。');chunks.push(chunk)}try{return JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}')}catch{fail(400,'資料格式不正確。')}}
 async function api(req,res,url){
  const mobile=['/api/mobile/login','/api/mobile/register'].includes(url.pathname);
  const route=url.pathname.slice(mobile?11:4),user=currentUser(req);
  if(req.method!=='GET'){
   const origin=req.headers.origin;const allowed=publicOrigin||'http://'+req.headers.host;
   if(origin&&origin!==allowed)fail(403,'不允許來自其他網站的操作。');
   if(req.headers['sec-fetch-site']==='cross-site')fail(403,'不允許跨站操作。');
   limit(req,'write',60);
  }
  const image=route.match(/^\/images\/([a-f0-9-]{36})$/);
  if(image&&req.method==='GET')return images.serve(image[1],res);
  if(route==='/uploads'&&req.method==='POST'){
   const account=requireUser(req);
   limit(req,'image',12);
   return send(res,201,await images.upload(req,account));
  }
  if(route==='/me'&&req.method==='GET')return send(res,200,{user});
  if(route==='/nickname-availability'&&req.method==='GET'){
   limit(req,'nickname-check',120);const nickname=nicknameStatus(url.searchParams.get('nickname'));
   if(!nickname.valid)fail(400,nickname.error);
   const available=!db.prepare('SELECT id FROM users WHERE nickname_key=?').get(nickname.key);
   return send(res,200,{available,message:available?'這個帳號名稱可以使用。':'此帳號名稱已被使用，請換一個。'});
  }
  if(route==='/password/forgot'&&req.method==='POST'){
   limit(req,'forgot',5);
   const {email:input}=await body(req);
   if(emailError(input))fail(400,emailError(input));
   if(!sendRegistrationMail)fail(503,'驗證郵件服務尚未啟用。');
   const email=input.trim().toLowerCase(),time=Date.now();
   for(const [key,value] of resetCodes)if(value.expires<=time)resetCodes.delete(key);
   const account=db.prepare('SELECT id FROM users WHERE email=?').get(email);
   if(account&&email!=='concept@example.invalid'&&resetCodes.size<5000&&!(resetCodes.get(email)?.retry>time)){
    const code=String(crypto.randomInt(100000,1000000));
    const entry={id:account.id,digest:hash(code),attempts:0,retry:time+60000,expires:time+600000,pending:true};
    resetCodes.set(email,entry);
    Promise.resolve().then(()=>sendRegistrationMail({email,code,purpose:'reset'})).then(()=>{
     entry.pending=false;
    }).catch(()=>{if(resetCodes.get(email)===entry)resetCodes.delete(email);console.warn('Reset mail delivery failed')});
   }
   return send(res,200,{ok:true});
  }
  if(route==='/password/reset'&&req.method==='POST'){
   limit(req,'reset',10);
   const {email:input,code,password}=await body(req);
   if(emailError(input))fail(400,emailError(input));
   if(!passwordStatus(password).valid)fail(400,'密碼不符合規則。');
   const email=input.trim().toLowerCase(),entry=resetCodes.get(email);
   const invalid=()=>fail(422,'驗證碼錯誤或已失效，請重新確認或寄送。');
   if(!entry||entry.pending||entry.expires<=Date.now()||entry.attempts>=5)invalid();
   entry.attempts++;
   if(typeof code!=='string'||entry.digest!==hash(code))invalid();
   const salt=crypto.randomBytes(16).toString('hex');
   const digest=(await scrypt(password,salt,64)).toString('hex');
   if(resetCodes.get(email)!==entry||entry.expires<=Date.now())invalid();
   db.exec('BEGIN IMMEDIATE');
   try{
    db.prepare('UPDATE users SET salt=?,password_hash=? WHERE id=?').run(salt,digest,entry.id);
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(entry.id);
    db.exec('COMMIT');
   }catch(error){db.exec('ROLLBACK');throw error}
   resetCodes.delete(email);
   return send(res,200,{ok:true});
  }
  if(route==='/registration-code'&&req.method==='POST'){
   limit(req,'registration-code',5);
   const data=await body(req),problem=emailError(data.email);
   if(problem)fail(400,problem);
   const email=data.email.trim().toLowerCase();
   if(db.prepare('SELECT id FROM users WHERE email=?').get(email))fail(409,'此信箱已註冊，請登入。');
   if(!sendRegistrationMail)fail(503,'驗證郵件服務尚未啟用。');
   const time=Date.now();
   for(const [address,entry] of registrationCodes)if(entry.expires<=time)registrationCodes.delete(address);
   const previous=registrationCodes.get(email);
   if(previous&&(previous.pending||time-previous.sentAt<60000))fail(429,'請等待一分鐘後再寄送驗證碼。');
   if(registrationCodes.size>=5000&&!previous)fail(503,'目前無法寄送驗證碼，請稍後再試。');
   const code=String(crypto.randomInt(100000,1000000));
   const entry={digest:hash(code),expires:time+600000,sentAt:time,attempts:0,pending:true};
   registrationCodes.set(email,entry);
   try{
    await sendRegistrationMail({email,code});
    entry.pending=false;
   }catch{
    if(previous)registrationCodes.set(email,previous);
    else registrationCodes.delete(email);
    fail(503,'目前無法寄送驗證碼，請稍後再試。');
   }
   return send(res,200,{ok:true});
  }
  if((route==='/register'||route==='/login')&&req.method==='POST'){
   limit(req,'auth',12);const data=await body(req),problem=emailError(data.email);
   if(problem)fail(400,problem);
   const email=data.email.trim().toLowerCase();
   const password=route==='/register'?data.password:text(data.password,10,128,'密碼');
   if(route==='/register'){
    const policy=passwordStatus(password);if(!policy.valid)fail(400,'密碼不符合規則：'+policy.checks.filter(check=>!check.passed).map(check=>check.label).join('、')+'。');
    const name=nicknameStatus(data.nickname??('旅人-'+crypto.randomBytes(6).toString('hex')));if(!name.valid)fail(400,name.error);const nickname=name.name;
    if(db.prepare('SELECT id FROM users WHERE email=?').get(email))fail(409,'此信箱已註冊，請登入。');
    if(db.prepare('SELECT id FROM users WHERE nickname_key=?').get(name.key))fail(409,'此帳號名稱已被使用，請換一個。');
    if(data.acceptedTerms!==true)fail(400,'請閱讀並同意使用條款與隱私說明。');
    const entry=registrationCodes.get(email);
    const invalidCode=()=>fail(422,'驗證碼錯誤或已失效，請重新確認或寄送。');
    if(!entry||entry.pending||entry.expires<=Date.now()||entry.attempts>=5)invalidCode();
    entry.attempts++;
    if(typeof data.code!=='string'||!/^\d{6}$/.test(data.code)||entry.digest!==hash(data.code))invalidCode();
    const salt=crypto.randomBytes(16).toString('hex'),passwordHash=(await scrypt(password,salt,64)).toString('hex');let result;
    if(registrationCodes.get(email)!==entry||entry.expires<=Date.now())invalidCode();
    try{result=db.prepare('INSERT INTO users(email,nickname,nickname_key,salt,password_hash,terms_accepted_at) VALUES(?,?,?,?,?,?)').run(email,nickname,name.key,salt,passwordHash,now())}catch(error){if(String(error.message).includes('users.nickname_key'))fail(409,'此帳號名稱已被使用，請換一個。');if(String(error.message).includes('UNIQUE'))fail(409,'此信箱已註冊，請登入。');throw error}
    registrationCodes.delete(email);
    return send(res,201,{...setSession(res,Number(result.lastInsertRowid),mobile),user:{id:Number(result.lastInsertRowid),nickname,role:'member'}});
   }
   const account=db.prepare('SELECT * FROM users WHERE email=?').get(email);const derived=await scrypt(password,account?.salt||'dummy-salt-for-unknown-account',64);const expected=Buffer.from(account?.password_hash||'00'.repeat(64),'hex');
   if(!account||!db.prepare('SELECT 1 FROM users WHERE id=? AND password_hash=?').get(account.id,account.password_hash)||expected.length!==derived.length||!crypto.timingSafeEqual(derived,expected)||account.email==='concept@example.invalid')fail(401,'信箱或密碼不正確。');
   const old=mobile?'':tokenFrom(req);if(old)db.prepare('DELETE FROM sessions WHERE token_hash=?').run(hash(old));return send(res,200,{...setSession(res,account.id,mobile),user:{id:account.id,nickname:account.nickname,role:mobile?'member':account.role}});
  }
  if(route==='/logout'&&req.method==='POST'){await body(req);db.prepare('DELETE FROM sessions WHERE token_hash=?').run(hash(tokenFrom(req)));return send(res,200,{ok:true},{'Set-Cookie':'xingxu_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'})}
  if(route==='/posts'&&req.method==='GET'){
   const clauses=['p.hidden=0'],params=[];const q=(url.searchParams.get('q')||'').slice(0,120),category=url.searchParams.get('category'),world=url.searchParams.get('world'),view=url.searchParams.get('view');
   if(category&&CATEGORIES.includes(category)){clauses.push('p.category=?');params.push(category)}
   if(world&&world!=='all'&&WORLDS.includes(world)){clauses.push('p.world=?');params.push(world)}
   if(q){
    const needle='%'+q.replace(/[\\%_]/g,'\\$&')+'%';
    const seedTitles=url.searchParams.get('lang')==='en'?matchingSeeds(q):[];
    const translated=seedTitles.length?' OR (p.seed=1 AND p.title IN ('+seedTitles.map(()=>'?').join(',')+'))':'';
    clauses.push("(p.title LIKE ? ESCAPE '\\' OR p.body LIKE ? ESCAPE '\\'"+translated+")");
    params.push(needle,needle,...seedTitles);
   }
   if(view==='bookmarks'||view==='mine'){const account=requireUser(req);clauses.push(view==='mine'?'p.user_id=?':"EXISTS(SELECT 1 FROM reactions r WHERE r.post_id=p.id AND r.user_id=? AND r.kind='bookmark')");params.push(account.id)}
   const page=Math.max(1,Math.min(100000,Math.floor(Number(url.searchParams.get('page'))||1))),offset=(page-1)*12;
   const where=' WHERE '+clauses.join(' AND '),total=db.prepare('SELECT count(*) AS count FROM posts p'+where).get(...params).count;
   const order=url.searchParams.get('sort')==='popular'?'likes DESC,p.created_at DESC,p.id DESC':'p.created_at DESC,p.id DESC';
   const posts=db.prepare(postSelect+where+' ORDER BY '+order+' LIMIT 12 OFFSET ?').all(...params,offset).map(p=>publicPost(p,user));
   return send(res,200,{posts,total,page,pages:Math.ceil(total/12)});
  }
  const edit=route.match(/^\/posts\/(\d+)$/);
  const remove=route.match(/^\/(posts|comments)\/(\d+)$/);
  if(remove&&req.method==='DELETE'){
   const account=requireUser(req),table=remove[1],id=idOf(remove[2]);
   if(table==='posts'&&account.role==='member'&&visiblePost(id).category==='官方消息')fail(403,'官方消息僅限網站編輯。');
   const clear=table==='posts'?"title='已刪除',body='',image_id=NULL":"body='已刪除'";
   // 2 denotes an author deletion. Moderation may only toggle 0 and 1.
   const changed=db.prepare('UPDATE '+table+' SET hidden=2,'+clear+' WHERE id=? AND user_id=? AND hidden=0').run(id,account.id);
   if(!changed.changes)fail(404,'找不到可刪除的內容。');
   return send(res,200,{ok:true});
  }
  if((route==='/posts'&&req.method==='POST')||(edit&&req.method==='PATCH')){
   const account=requireUser(req),data=await body(req);const title=text(data.title,3,100,'標題'),content=text(data.body,5,10000,'內容');
   if(!CATEGORIES.includes(data.category)||!WORLDS.includes(data.world)||!IMAGES.includes(data.image))fail(400,'請選擇有效的分類、世界與封面。');
   if(data.category==='官方消息'&&!['admin','editor'].includes(account.role))fail(403,'官方消息只能由編輯或管理員發布。');
   const imageId=images.bind(data,account,edit?Number(edit[1]):0);
   if(edit){
    if(account.role==='member'&&visiblePost(idOf(edit[1])).category==='官方消息')fail(403,'官方消息僅限網站編輯。');
    const id=idOf(edit[1]);
    const changed=db.prepare('UPDATE posts SET title=?,body=?,category=?,world=?,image=?,image_id=CASE WHEN ? THEN ? ELSE image_id END WHERE id=? AND user_id=? AND hidden=0 AND seed=0').run(title,content,data.category,data.world,data.image,Number(data.imageId!==undefined),imageId,id,account.id);
    if(!changed.changes)fail(404,'找不到可編輯的文章。');
    return send(res,200,{id});
   }
   const result=db.prepare('INSERT INTO posts(user_id,title,body,category,world,image,created_at,image_id) VALUES(?,?,?,?,?,?,?,?)').run(account.id,title,content,data.category,data.world,data.image,now(),imageId);return send(res,201,{id:Number(result.lastInsertRowid)});
  }
  let match=route.match(/^\/posts\/(\d+)$/);
  if(match&&req.method==='GET'){
   const id=idOf(match[1]);visiblePost(id);const post=publicPost(db.prepare(postSelect+' WHERE p.id=?').get(id),user);
   const comments=db.prepare('SELECT c.id,c.user_id,c.body,c.created_at,u.nickname,u.role FROM comments c JOIN users u ON u.id=c.user_id WHERE c.post_id=? AND c.hidden=0 ORDER BY c.id ASC').all(id);return send(res,200,{post,comments});
  }
  match=route.match(/^\/posts\/(\d+)\/(like|bookmark|comments)$/);
  if(match&&req.method==='POST'){
   const account=requireUser(req),id=idOf(match[1]),kind=match[2],data=await body(req);visiblePost(id);
   if(kind==='comments'){const content=text(data.body,1,2000,'留言');db.prepare('INSERT INTO comments(post_id,user_id,body,created_at) VALUES(?,?,?,?)').run(id,account.id,content,now());return send(res,201,{ok:true})}
   const existing=db.prepare('SELECT 1 FROM reactions WHERE user_id=? AND post_id=? AND kind=?').get(account.id,id,kind);
   if(existing)db.prepare('DELETE FROM reactions WHERE user_id=? AND post_id=? AND kind=?').run(account.id,id,kind);else db.prepare('INSERT INTO reactions VALUES(?,?,?)').run(account.id,id,kind);
   return send(res,200,{active:!existing});
  }
  if(route==='/reports'&&req.method==='POST'){
   const account=requireUser(req),data=await body(req),id=idOf(data.targetId),reason=text(data.reason,3,500,'檢舉原因');
   if(data.targetType==='post')visiblePost(id);else if(data.targetType==='comment'){if(!db.prepare('SELECT c.id FROM comments c JOIN posts p ON p.id=c.post_id WHERE c.id=? AND c.hidden=0 AND p.hidden=0').get(id))fail(404,'留言不存在或已隱藏。')}else fail(400,'檢舉對象不正確。');
   try{db.prepare('INSERT INTO reports(user_id,target_type,target_id,reason,created_at) VALUES(?,?,?,?,?)').run(account.id,data.targetType,id,reason,now())}catch(error){if(String(error.message).includes('UNIQUE'))fail(409,'你已檢舉過這則內容。');throw error}return send(res,201,{ok:true});
  }
  if(route==='/admin'&&req.method==='GET'){
   requireAdmin(req);const reports=db.prepare(`SELECT r.*,u.nickname,(SELECT image_id FROM posts WHERE r.target_type='post' AND id=r.target_id AND hidden=0) AS image_id,CASE r.target_type WHEN 'post' THEN (SELECT title FROM posts WHERE id=r.target_id) ELSE (SELECT body FROM comments WHERE id=r.target_id) END AS target FROM reports r JOIN users u ON u.id=r.user_id ORDER BY r.id DESC`).all();
   const hiddenPosts=db.prepare("SELECT id,title AS content,'post' AS type FROM posts WHERE hidden=1").all(),hiddenComments=db.prepare("SELECT id,body AS content,'comment' AS type FROM comments WHERE hidden=1").all();const stats=db.prepare('SELECT (SELECT COUNT(*) FROM users) AS users,(SELECT COUNT(*) FROM posts WHERE hidden=0) AS posts,(SELECT COUNT(*) FROM comments c JOIN posts p ON p.id=c.post_id WHERE c.hidden=0 AND p.hidden=0) AS comments').get();
   const logs=db.prepare('SELECT l.action,l.target_type,l.target_id,l.created_at,u.nickname FROM moderation_log l JOIN users u ON u.id=l.admin_id ORDER BY l.id DESC LIMIT 50').all();
   return send(res,200,{stats,logs,reports,hidden:[...hiddenPosts,...hiddenComments]});
  }
  match=route.match(/^\/admin\/reports\/(\d+)$/);
  if(match&&req.method==='POST'){
   const admin=requireAdmin(req),data=await body(req),report=db.prepare('SELECT * FROM reports WHERE id=?').get(idOf(match[1]));if(!report)fail(404,'找不到這筆檢舉。');if(!['hide','dismiss'].includes(data.action))fail(400,'操作不正確。');
   db.exec('BEGIN');try{if(data.action==='hide'){
    const table=report.target_type==='post'?'posts':'comments';db.prepare('UPDATE '+table+' SET hidden=1 WHERE id=? AND hidden=0').run(report.target_id);db.prepare("UPDATE reports SET status='resolved' WHERE target_type=? AND target_id=? AND status='pending'").run(report.target_type,report.target_id);
   }else db.prepare("UPDATE reports SET status='dismissed' WHERE id=?").run(report.id);
   db.prepare('INSERT INTO moderation_log(admin_id,action,target_type,target_id,created_at) VALUES(?,?,?,?,?)').run(admin.id,data.action,report.target_type,report.target_id,now());db.exec('COMMIT')}catch(error){db.exec('ROLLBACK');throw error}return send(res,200,{ok:true});
  }
  if(route==='/admin/restore'&&req.method==='POST'){
   const admin=requireAdmin(req),data=await body(req),id=idOf(data.id);if(!['post','comment'].includes(data.type))fail(400,'內容類型不正確。');const table=data.type==='post'?'posts':'comments';if(!db.prepare('UPDATE '+table+' SET hidden=0 WHERE id=? AND hidden=1').run(id).changes)fail(404,'找不到可恢復的內容。');db.prepare('INSERT INTO moderation_log(admin_id,action,target_type,target_id,created_at) VALUES(?,?,?,?,?)').run(admin.id,'restore',data.type,id,now());return send(res,200,{ok:true});
  }
  fail(404,'找不到這個功能。');
 }
 const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
 const server=http.createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');res.setHeader('X-Frame-Options','DENY');res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' blob:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  try{
   const host=req.headers.host||'';if((publicOrigin?'https://'+host!==publicOrigin:!/^(127\.0\.0\.1|10\.0\.2\.2|localhost)(:\d+)?$/.test(host)))fail(403,'本機測試站僅接受 localhost 連線。');
   const url=new URL(req.url,'http://'+host);
   if(url.pathname.startsWith('/api/'))return await api(req,res,url);
   if(!['GET','HEAD'].includes(req.method))fail(405,'不支援的請求方式。');
   const pathname=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
   if(pathname.endsWith('.html')&&!['/index.html','/atlas.html','/trial.html','/community.html','/admin.html'].includes(pathname)){
    res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'});
    return res.end(fs.readFileSync(path.join(__dirname,'404.html'),'utf8').replaceAll('/xingxu-world/','/'));
   }
   if(!/^\/(index\.html|trial\.html|atlas\.html|404\.html|community\.html|admin\.html|assets\/[a-zA-Z0-9_.-]+)$/.test(pathname))fail(404,'找不到這個檔案。');
   const file=path.join(__dirname,pathname);if(!fs.existsSync(file)||!fs.statSync(file).isFile())fail(404,'找不到這個檔案。');
   const type=mime[path.extname(file)];if(!type)fail(404,'找不到這個檔案。');res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'});if(req.method==='HEAD')return res.end();fs.createReadStream(file).pipe(res);
  }catch(error){if(!res.headersSent)send(res,error.status||500,{error:error.status?error.message:'伺服器暫時無法完成，請稍後再試。'});else res.end();if(!error.status)console.error(error)}
 });
 server.on('close',()=>{clearInterval(timer);db.close()});return {server,db};
}
if(require.main===module){
 const {server,db}=createApp();
 if(process.argv[2]==='--promote'){
  const email=(process.argv[3]||'').toLowerCase().trim();const result=db.prepare("UPDATE users SET role='admin' WHERE email=? AND role!='editor'").run(email);console.log(result.changes?'已將這個本機會員設為管理員。':'找不到會員。請先在社群註冊，再執行此指令。');db.close();
 }else{
  const port=Number(process.env.PORT)||4173;server.listen(port,'127.0.0.1',()=>console.log('星序品牌站：http://127.0.0.1:'+port+'\n星序社群：http://127.0.0.1:'+port+'/community.html\n僅綁定本機；請勿直接作為公開正式站。'));
  for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>process.exit(0)));
 }
}
module.exports={createApp};
