// Loopback-only test environment. Never accepts real addresses or uses the production DB.
const path=require('node:path');
const os=require('node:os');
const {createApp}=require('../server.cjs');
const dbFile=path.join(os.homedir(),'.xingxu-local','community.sqlite');
const {server}=createApp({
  dbFile,publicOrigin:null,
  async sendRegistrationMail({email,code}) {
    if(!email.endsWith('@example.test')) throw Error('Test addresses only');
    console.log(email,code);
  }
});
server.listen(4183,'127.0.0.1',()=>{
  console.log('http://127.0.0.1:4183/community.html');
  console.log('僅供本機測試。使用 player@example.test 等測試信箱，驗證碼會顯示在這個視窗。');
});
