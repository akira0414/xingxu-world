// Local development server. No build step or third-party runtime dependencies.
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
 return async ({email,code})=>{
  const response=await fetch(url,{
   method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
   body:JSON.stringify({to:email,subject:'星序社群｜信箱驗證碼',text:'你的星序驗證碼是 '+code+'，10 分鐘內有效。'}),
   redirect:'error',signal:AbortSignal.timeout(8000)
  });
  await response.body?.cancel();
  if(!response.ok)throw new Error('Mail delivery failed.');
 };
}
function createApp({dbFile=path.join(__dirname,'data','xingxu.sqlite'),sendRegistrationMail=registrationMailer()}={}){
 if(dbFile!==':memory:')fs.mkdirSync(path.dirname(dbFile),{recursive:true});
 const db=new DatabaseSync(dbFile);db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
 db.exec(`CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE NOT NULL,nickname TEXT NOT NULL,nickname_key TEXT,salt TEXT NOT NULL,password_hash TEXT NOT NULL,role TEXT NOT NULL DEFAULT 'member');
 CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id),title TEXT NOT NULL,body TEXT NOT NULL,category TEXT NOT NULL,world TEXT NOT NULL,image TEXT NOT NULL,created_at TEXT NOT NULL,hidden INTEGER NOT NULL DEFAULT 0,seed INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS comments(id INTEGER PRIMARY KEY,post_id INTEGER NOT NULL REFERENCES posts(id),user_id INTEGER NOT NULL REFERENCES users(id),body TEXT NOT NULL,created_at TEXT NOT NULL,hidden INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS reactions(user_id INTEGER NOT NULL REFERENCES users(id),post_id INTEGER NOT NULL REFERENCES posts(id),kind TEXT NOT NULL CHECK(kind IN ('like','bookmark')),PRIMARY KEY(user_id,post_id,kind));
 CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id),target_type TEXT NOT NULL CHECK(target_type IN ('post','comment')),target_id INTEGER NOT NULL,reason TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL,UNIQUE(user_id,target_type,target_id));
 CREATE TABLE IF NOT EXISTS moderation_log(id INTEGER PRIMARY KEY,admin_id INTEGER NOT NULL REFERENCES users(id),action TEXT NOT NULL,target_type TEXT NOT NULL,target_id INTEGER NOT NULL,created_at TEXT NOT NULL);`);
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
  const items=[
   ['第一個世界，從一片雲海開始。','歡迎來到星序！這是雲境之間的第一張世界概念圖。漂浮的群島、古老的星環，以及尚未有人抵達的天空。\n\n目前尚未製作遊戲，這裡先記錄世界觀、角色與美術方向。你最想探索畫面中的哪一個角落？\n\n圖片為本次網站生成的 AI 原創概念美術，非遊戲實機。','官方消息','sky','hero','2026-12-14T04:00:00Z'],
   ['旅人檔案 001｜追尋星光的白璃','銀髮、星盤，還有一張永遠沒有畫完的地圖。白璃是雲境之間的概念角色，一位試圖記錄整片天空的星圖師。\n\n服裝以象牙白、青綠與金色星軌為主。這一版想呈現的是溫柔、好奇與探索感。\n\n你會為她設計什麼樣的故事？本圖為 AI 生成角色概念美術。','官方消息','sky','character','2026-12-12T04:00:00Z'],
   ['夜航紀事｜當城市與星空相遇','月亮升起後，天文塔的窗戶逐一亮起。這張場景圖探索一座由星盤與航線串連的城市。\n\n紫色河道、懸空橋梁與遠方的塔尖，會是墨舟旅程的起點。歡迎分享你對這個世界的想像。\n\n此為 AI 原創場景概念，非已開發遊戲。','官方消息','night','city','2026-12-10T04:00:00Z'],
   ['創作指南｜整理世界觀筆記的三個方法','開始創作遊戲之前，先替想法找到可以存放的地方。\n\n1. 用一句話寫下世界最獨特的規則。\n2. 為角色設定一個願望與一個阻礙。\n3. 每次只完成一個小場景，把新的想法留到下一輪。\n\n這裡的「攻略」是創作方法與資源整理，目前尚無遊戲實機攻略。','攻略','all','hero','2026-12-09T04:00:00Z'],
   ['如果可以選擇，你會住在雲海還是月下城市？','一邊是被陽光照亮的漂浮島嶼，一邊是整夜閃耀的觀星城市。\n\n如果可以成為這些世界的居民，你會怎麼選？也可以分享你理想中的遊戲世界。\n\n這是一則示範討論，登入後可以留下你的答案。','討論','all','city','2026-12-08T04:00:00Z'],
   ['活動提案｜把你想像中的天空，畫成一張明信片','我們正在構想一場以天空為題的創作活動。可以是草圖、一段文字，或一個小小的世界設定。\n\n這是活動區的版型示範，尚未正式舉辦，沒有獎品、報名或截止日期。想法歡迎先在留言區交流。','活動','sky','character','2026-12-07T04:00:00Z'],
   ['星空明信片｜月光下的第一次遠行','如果你也能帶著一枚星盤出發，第一站會是哪裡？\n\n這則原創概念創作把天空中的城市想像成可以寄出故事的明信片。畫面由 AI 生成，文字是本次網站的示範內容，歡迎在這裡分享自己的世界。','玩家創作','night','city','2026-12-06T04:00:00Z']
  ];const insert=db.prepare('INSERT INTO posts(user_id,title,body,category,world,image,created_at,seed) VALUES(?,?,?,?,?,?,?,1)');for(const item of items)insert.run(id,...item);
 }
 const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
 const tokenFrom=req=>{const token=(req.headers.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith('xingxu_session='));return token?token.slice(15):''};
 const currentUser=req=>{const token=tokenFrom(req);if(!/^[a-f0-9]{64}$/.test(token))return null;return db.prepare('SELECT u.id,u.nickname,u.role FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token_hash=? AND s.expires>?').get(hash(token),Date.now())||null};
 const now=()=>new Date().toISOString();
 const fail=(status,message)=>{throw Object.assign(new Error(message),{status})};
 const requireUser=req=>{const user=currentUser(req);if(!user)fail(401,'請先登入，再進行這個操作。');return user};
 const requireAdmin=req=>{const user=requireUser(req);if(user.role!=='admin')fail(403,'這個功能僅限管理員使用。');return user};
 function text(value,min,max,label){if(typeof value!=='string')fail(400,label+'格式不正確。');const v=value.trim();if(v.length<min||v.length>max)fail(400,label+'需要 '+min+'～'+max+' 個字元。');return v}
 function idOf(value){const id=Number(value);if(!Number.isSafeInteger(id)||id<1)fail(400,'項目編號不正確。');return id}
 function visiblePost(id){const post=db.prepare('SELECT * FROM posts WHERE id=? AND hidden=0').get(id);if(!post)fail(404,'這篇貼文不存在或已被隱藏。');return post}
 function publicPost(post,user){return {...post,liked:user?!!db.prepare("SELECT 1 FROM reactions WHERE user_id=? AND post_id=? AND kind='like'").get(user.id,post.id):false,bookmarked:user?!!db.prepare("SELECT 1 FROM reactions WHERE user_id=? AND post_id=? AND kind='bookmark'").get(user.id,post.id):false}}
 const postSelect=`SELECT p.*,u.nickname,u.role,(SELECT count(*) FROM reactions r WHERE r.post_id=p.id AND r.kind='like') AS likes,(SELECT count(*) FROM comments c WHERE c.post_id=p.id AND c.hidden=0) AS comments FROM posts p JOIN users u ON u.id=p.user_id`;
 function send(res,status,data,headers={}){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers});res.end(JSON.stringify(data))}
 function setSession(res,userId){const token=crypto.randomBytes(32).toString('hex');db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(token),userId,Date.now()+7*86400000);res.setHeader('Set-Cookie','xingxu_session='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800')}
 const rates=new Map();
 const registrationCodes=new Map();
 function limit(req,key,max){const slot=Math.floor(Date.now()/60000),name=req.socket.remoteAddress+':'+key;const entry=rates.get(name);const next=entry&&entry.slot===slot?entry:{slot,count:0};next.count++;rates.set(name,next);if(next.count>max)fail(429,'操作太頻繁，請稍候一分鐘再試。')}
 async function body(req){if(!String(req.headers['content-type']||'').startsWith('application/json'))fail(415,'請使用 JSON 格式。');let bytes=0,chunks=[];for await(const chunk of req){bytes+=chunk.length;if(bytes>32768)fail(413,'內容太長，請縮短後重試。');chunks.push(chunk)}try{return JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}')}catch{fail(400,'資料格式不正確。')}}
 async function api(req,res,url){
  const route=url.pathname.slice(4),user=currentUser(req);
  if(req.method!=='GET'){
   const origin=req.headers.origin;const allowed='http://'+req.headers.host;
   if(origin&&origin!==allowed)fail(403,'不允許來自其他網站的操作。');
   if(req.headers['sec-fetch-site']==='cross-site')fail(403,'不允許跨站操作。');
   limit(req,'write',60);
  }
  if(route==='/me'&&req.method==='GET')return send(res,200,{user});
  if(route==='/nickname-availability'&&req.method==='GET'){
   limit(req,'nickname-check',120);const nickname=nicknameStatus(url.searchParams.get('nickname'));
   if(!nickname.valid)fail(400,nickname.error);
   const available=!db.prepare('SELECT id FROM users WHERE nickname_key=?').get(nickname.key);
   return send(res,200,{available,message:available?'這個帳號名稱可以使用。':'此帳號名稱已被使用，請換一個。'});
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
    setSession(res,Number(result.lastInsertRowid));return send(res,201,{user:{id:Number(result.lastInsertRowid),nickname,role:'member'}});
   }
   const account=db.prepare('SELECT * FROM users WHERE email=?').get(email);const derived=await scrypt(password,account?.salt||'dummy-salt-for-unknown-account',64);const expected=Buffer.from(account?.password_hash||'00'.repeat(64),'hex');
   if(!account||expected.length!==derived.length||!crypto.timingSafeEqual(derived,expected)||account.email==='concept@example.invalid')fail(401,'信箱或密碼不正確。');
   const old=tokenFrom(req);if(old)db.prepare('DELETE FROM sessions WHERE token_hash=?').run(hash(old));setSession(res,account.id);return send(res,200,{user:{id:account.id,nickname:account.nickname,role:account.role}});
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
  if(route==='/posts'&&req.method==='POST'){
   const account=requireUser(req),data=await body(req);const title=text(data.title,3,100,'標題'),content=text(data.body,5,10000,'內容');
   if(!CATEGORIES.includes(data.category)||!WORLDS.includes(data.world)||!IMAGES.includes(data.image))fail(400,'請選擇有效的分類、世界與封面。');
   if(data.category==='官方消息'&&!['admin','editor'].includes(account.role))fail(403,'官方消息只能由編輯或管理員發布。');
   const result=db.prepare('INSERT INTO posts(user_id,title,body,category,world,image,created_at) VALUES(?,?,?,?,?,?,?)').run(account.id,title,content,data.category,data.world,data.image,now());return send(res,201,{id:Number(result.lastInsertRowid)});
  }
  let match=route.match(/^\/posts\/(\d+)$/);
  if(match&&req.method==='GET'){
   const id=idOf(match[1]);visiblePost(id);const post=publicPost(db.prepare(postSelect+' WHERE p.id=?').get(id),user);
   const comments=db.prepare('SELECT c.id,c.body,c.created_at,u.nickname,u.role FROM comments c JOIN users u ON u.id=c.user_id WHERE c.post_id=? AND c.hidden=0 ORDER BY c.id ASC').all(id);return send(res,200,{post,comments});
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
   requireAdmin(req);const reports=db.prepare(`SELECT r.*,u.nickname,CASE r.target_type WHEN 'post' THEN (SELECT title FROM posts WHERE id=r.target_id) ELSE (SELECT body FROM comments WHERE id=r.target_id) END AS target FROM reports r JOIN users u ON u.id=r.user_id ORDER BY r.id DESC`).all();
   const hiddenPosts=db.prepare("SELECT id,title AS content,'post' AS type FROM posts WHERE hidden=1").all(),hiddenComments=db.prepare("SELECT id,body AS content,'comment' AS type FROM comments WHERE hidden=1").all();return send(res,200,{reports,hidden:[...hiddenPosts,...hiddenComments]});
  }
  match=route.match(/^\/admin\/reports\/(\d+)$/);
  if(match&&req.method==='POST'){
   const admin=requireAdmin(req),data=await body(req),report=db.prepare('SELECT * FROM reports WHERE id=?').get(idOf(match[1]));if(!report)fail(404,'找不到這筆檢舉。');if(!['hide','dismiss'].includes(data.action))fail(400,'操作不正確。');
   db.exec('BEGIN');try{if(data.action==='hide'){
    const table=report.target_type==='post'?'posts':'comments';db.prepare('UPDATE '+table+' SET hidden=1 WHERE id=?').run(report.target_id);db.prepare("UPDATE reports SET status='resolved' WHERE target_type=? AND target_id=? AND status='pending'").run(report.target_type,report.target_id);
   }else db.prepare("UPDATE reports SET status='dismissed' WHERE id=?").run(report.id);
   db.prepare('INSERT INTO moderation_log(admin_id,action,target_type,target_id,created_at) VALUES(?,?,?,?,?)').run(admin.id,data.action,report.target_type,report.target_id,now());db.exec('COMMIT')}catch(error){db.exec('ROLLBACK');throw error}return send(res,200,{ok:true});
  }
  if(route==='/admin/restore'&&req.method==='POST'){
   const admin=requireAdmin(req),data=await body(req),id=idOf(data.id);if(!['post','comment'].includes(data.type))fail(400,'內容類型不正確。');const table=data.type==='post'?'posts':'comments';db.prepare('UPDATE '+table+' SET hidden=0 WHERE id=?').run(id);db.prepare('INSERT INTO moderation_log(admin_id,action,target_type,target_id,created_at) VALUES(?,?,?,?,?)').run(admin.id,'restore',data.type,id,now());return send(res,200,{ok:true});
  }
  fail(404,'找不到這個功能。');
 }
 const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.svg':'image/svg+xml'};
 const server=http.createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');res.setHeader('X-Frame-Options','DENY');res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  try{
   const host=req.headers.host||'';if(!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host))fail(403,'本機測試站僅接受 localhost 連線。');
   const url=new URL(req.url,'http://'+host);
   if(url.pathname.startsWith('/api/'))return await api(req,res,url);
   if(!['GET','HEAD'].includes(req.method))fail(405,'不支援的請求方式。');
   const pathname=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
   if(!/^\/(index\.html|community\.html|admin\.html|assets\/[a-zA-Z0-9_.-]+)$/.test(pathname))fail(404,'找不到這個檔案。');
   const file=path.join(__dirname,pathname);if(!fs.existsSync(file)||!fs.statSync(file).isFile())fail(404,'找不到這個檔案。');
   const type=mime[path.extname(file)];if(!type)fail(404,'找不到這個檔案。');res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'});if(req.method==='HEAD')return res.end();fs.createReadStream(file).pipe(res);
  }catch(error){if(!res.headersSent)send(res,error.status||500,{error:error.status?error.message:'伺服器暫時無法完成，請稍後再試。'});else res.end();if(!error.status)console.error(error)}
 });
 server.on('close',()=>db.close());return {server,db};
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
