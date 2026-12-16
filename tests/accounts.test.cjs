const {test}=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const {createApp}=require('../server.cjs');
const rules=require('../assets/account-rules.js');

async function start(dbFile=':memory:') {
  const codes=new Map();
  const app=createApp({dbFile,sendRegistrationMail:async ({email,code})=>codes.set(email,code)});
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+app.server.address().port;
  return {...app,codes,close:()=>new Promise(resolve=>{app.server.close(resolve);app.server.closeAllConnections()}),request:async(route,payload)=>{
    // These servers are short-lived fixtures. Do not retain pooled connections
    // between fixtures on Node.js 24, where idle clients can hold the test process open.
    const response=await fetch(base+'/api'+route,payload?{method:'POST',headers:{'Content-Type':'application/json',Origin:base,Connection:'close'},body:JSON.stringify(payload)}:{headers:{Connection:'close'}});
    return {status:response.status,data:await response.json()};
  }};
}

test('前後端共用密碼與帳號規則',()=>{
  assert.equal(rules.passwordStatus('').strength,0);
  const invalid=['short','abcdefghijk!1','ABCDEFGHIJK!1','Abcdefghijkl!','Abcdefghijkl1','Abcdefgh1! ',' Abcdefgh1!','Abcdefgh1!\n','Aa1!'+'.'.repeat(125)];
  for(const value of invalid)assert.equal(rules.passwordStatus(value).valid,false,JSON.stringify(value));
  assert.equal(rules.passwordStatus('Aa1!bcdefg').valid,true);
  assert.equal(rules.passwordStatus('Aa1!'+'.'.repeat(124)).valid,true);
  assert.equal(rules.passwordStatus('Aa1!bcdefg').label,'良好');
  assert.equal(rules.passwordStatus('Sky!River83@Cloud').label,'強');
  assert.equal(rules.passwordStatus('Password12345!').strength,2);
  assert.equal(rules.nicknameStatus(' Ａｕｒｏｒａ ').key,'aurora');
  assert.equal(rules.nicknameStatus(' Cloud   Walker ').key,'cloud walker');
  assert.equal(rules.nicknameStatus('A\u200bB').valid,false);
  assert.equal(rules.nicknameStatus('   ').valid,false);
  assert.equal(rules.nicknameStatus('雲海旅人').valid,true);
});

test('即時名稱可用性與註冊唯一性，包含大小寫、全形及並行註冊',async t=>{
  const app=await start();t.after(app.close);
  async function register(nickname,email,verify=false) {
    if(verify)assert.equal((await app.request('/registration-code',{email})).status,200);
    return app.request('/register',{nickname,email,password:'Sky!River83@Cloud',code:app.codes.get(email),acceptedTerms:true});
  }
  const check=name=>app.request('/nickname-availability?'+new URLSearchParams({nickname:name}));
  assert.equal((await check('Aurora')).data.available,true);
  assert.equal((await check('A')).status,400);
  assert.equal((await register('Aurora','first@example.test',true)).status,201);
  assert.equal((await check('ＡＵＲＯＲＡ')).data.available,false);
  assert.equal((await register('aUrOrA','second@example.test')).status,409);
  assert.equal((await register('Ａｕｒｏｒａ','third@example.test')).status,409);
  assert.equal((await register('星序觀測站','official-copy@example.test')).status,409);
  assert.equal((await register(' Cloud   Walker ','cloud@example.test',true)).status,201);
  assert.equal((await register('cloud walker','duplicate-cloud@example.test')).status,409);
  assert.equal((await register('AnotherName','FIRST@example.test')).status,409);
  assert.equal((await app.request('/register',{nickname:'WeakPassword',email:'weak@example.test',password:'lowercaseonly12'})).status,400);
  const race=await Promise.all([register('RaceVoyager','race-one@example.test',true),register('ＲＡＣＥＶＯＹＡＧＥＲ','race-two@example.test',true)]);
  assert.deepEqual(race.map(result=>result.status).sort(),[201,409]);
  assert.equal(app.db.prepare('SELECT count(*) AS total FROM users WHERE nickname_key=?').get('racevoyager').total,1);
  assert.equal((await check('RaceVoyager')).data.available,false);
});

test('直接 API 註冊也須滿足密碼規則，無法靠移除前端驗證繞過',async t=>{
  const app=await start();t.after(app.close);
  const passwords=['abcdefghijk!1','ABCDEFGHIJK!1','Abcdefghijkl!','Abcdefghijkl1','Abcdefgh1! ','Aa1!'+'.'.repeat(125)];
  for(let i=0;i<passwords.length;i++){
    const response=await app.request('/register',{nickname:'Invalid'+i,email:'invalid'+i+'@example.test',password:passwords[i]});
    assert.equal(response.status,400);assert.match(response.data.error,/密碼不符合規則/);
  }
  assert.equal(app.db.prepare("SELECT count(*) AS n FROM users WHERE role='member'").get().n,0);
});

test('舊資料庫自動遷移並保留既有帳號、顯示名稱與舊密碼登入',async t=>{
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),'xingxu-accounts-'));
  const file=path.join(directory,'legacy.sqlite');
  t.after(()=>{
    const copies=fs.readdirSync(directory).filter(name=>name.startsWith('legacy.sqlite.before-mobile-'));
    assert.equal(copies.length,1);
    const original=path.join(directory,copies[0]);
    const snapshot=new DatabaseSync(original,{readOnly:true});
    assert.ok(snapshot.prepare('SELECT COUNT(*) AS n FROM users').get().n>0);
    snapshot.close();
    fs.rmSync(original);
    for(const suffix of ['','-wal','-shm'])fs.rmSync(file+suffix,{force:true});fs.rmdirSync(directory)});
  const legacy=new DatabaseSync(file);
  legacy.exec("CREATE TABLE users(id INTEGER PRIMARY KEY,email TEXT UNIQUE NOT NULL,nickname TEXT NOT NULL,salt TEXT NOT NULL,password_hash TEXT NOT NULL,role TEXT NOT NULL DEFAULT 'member')");
  const salt='legacy-test-salt',password='lowercaseonly12';
  const insert=legacy.prepare('INSERT INTO users(email,nickname,salt,password_hash) VALUES(?,?,?,?)');
  const hash=crypto.scryptSync(password,salt,64).toString('hex');
  insert.run('legacy-one@example.test','LegacyName',salt,hash);
  insert.run('legacy-two@example.test','ＬｅｇａｃｙＮａｍｅ',salt,hash);legacy.close();
  let app=await start(file);
  try{
    assert.equal((await app.request('/login',{email:'legacy-one@example.test',password})).status,200);
    assert.equal((await app.request('/login',{email:'legacy-two@example.test',password})).status,200);
    const accounts=app.db.prepare("SELECT nickname,nickname_key FROM users WHERE role='member' ORDER BY id").all();
    assert.equal(accounts[0].nickname,'LegacyName');assert.equal(accounts[1].nickname,'ＬｅｇａｃｙＮａｍｅ');assert.notEqual(accounts[0].nickname_key,accounts[1].nickname_key);
    assert.equal((await app.request('/register',{email:'new@example.test',nickname:'LEGACYNAME',password:'Sky!River83@Cloud'})).status,409);
  }finally{await app.close()}
  app=await start(file);
  try{assert.equal((await app.request('/nickname-availability?nickname=LegacyName')).data.available,false);assert.equal(app.db.prepare("SELECT count(*) AS n FROM users WHERE role='member'").get().n,2)}finally{await app.close()}
});

test('信箱驗證與條款同意均由後端檢查',async t=>{
  const app=await start();t.after(app.close);
  const email='verified@example.test', password='Sky!River83@Cloud';
  const register=data=>app.request('/register',{email,password,acceptedTerms:true,...data});
  assert.equal((await register({code:'000000'})).status,422);
  const sent=await app.request('/registration-code',{email});
  assert.deepEqual(sent,{status:200,data:{ok:true}});
  assert.equal((await app.request('/registration-code',{email})).status,429);
  const code=app.codes.get(email);
  assert.match(code,/^[0-9]{6}$/);
  assert.equal((await register({code,acceptedTerms:false})).status,400);
  assert.equal((await register({code:'000000'})).status,422);
  assert.equal((await app.request('/register',{email:'other@example.test',password,acceptedTerms:true,code})).status,422);
  const verified=await register({code});
  assert.equal(verified.status,201);
  assert.match(verified.data.user.nickname,/^旅人-/);
  assert.ok(app.db.prepare('SELECT terms_accepted_at FROM users WHERE email=?').get(email).terms_accepted_at);
  assert.equal((await register({code})).status,409);
});
