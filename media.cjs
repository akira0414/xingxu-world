const fs = require('node:fs');
const path = require('node:path');
const {randomUUID} = require('node:crypto');
const sharp = require('sharp');

function backup(db, file) {
  if (db.prepare('PRAGMA user_version').get().user_version >= 1) return;
  if (file !== ':memory:' && db.prepare("SELECT 1 FROM sqlite_master WHERE name='users'").get()) {
    db.prepare('VACUUM INTO ?').run(file + '.before-mobile-' + Date.now() + '.sqlite');
  }
}
function migrate(db) {
  if (db.prepare("PRAGMA user_version").get().user_version >= 1) return;
  db.exec(`BEGIN IMMEDIATE;
    CREATE TABLE uploads(id TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), created INTEGER NOT NULL);
    ALTER TABLE sessions ADD COLUMN source TEXT NOT NULL DEFAULT 'web';
    ALTER TABLE posts ADD COLUMN image_id TEXT REFERENCES uploads(id);
    CREATE UNIQUE INDEX post_upload ON posts(image_id);
    PRAGMA user_version=1;
    COMMIT;`);
}

function media(db, dir, fail) {
  function clean() {
    const stale = db.prepare('SELECT id FROM uploads WHERE created<? AND NOT EXISTS (SELECT 1 FROM posts WHERE image_id=uploads.id)').all(Date.now()-86400000);
    for (const {id} of stale) {
      fs.rmSync(path.join(dir,id+'.webp'),{force:true});
      db.prepare('DELETE FROM uploads WHERE id=?').run(id);
    }
  }
  async function upload(req, user) {
    const type = req.headers['content-type'] || '';
    if (!/^multipart\/form-data;/i.test(type)) fail(415,'請使用 multipart 上傳圖片。');
    const limit = 5*1024*1024;
    const chunks = [];
    let bytes = 0;
    for await (const chunk of req) {
      bytes += chunk.length;
      if (bytes > limit+16384) fail(413,'圖片不可超過 5 MB。');
      chunks.push(chunk);
    }
    let form;
    try {
      form = await new Response(Buffer.concat(chunks),{headers:{'Content-Type':type}}).formData();
    } catch { fail(400,'圖片上傳格式錯誤。'); }
    const file = form.get('image');
    if (!file?.size || [...form].length !== 1) fail(400,'請選擇一張圖片。');
    if (file.size > limit) fail(413,'圖片不可超過 5 MB。');
    let output;
    try {
      const img = sharp(Buffer.from(await file.arrayBuffer()),{limitInputPixels:25000000,failOn:'warning'});
      const meta = await img.metadata();
      if (!['jpeg','png','webp'].includes(meta.format) || meta.pages>1) throw Error();
      output = await img.rotate().resize(1920,1920,{fit:'inside',withoutEnlargement:true}).webp({quality:84}).toBuffer();
    } catch { fail(422,'請使用 2500 萬像素以內的靜態 JPEG、PNG 或 WebP。'); }
    const id = randomUUID();
    fs.mkdirSync(dir,{recursive:true});
    const target = path.join(dir,id+'.webp');
    await fs.promises.writeFile(target,output,{flag:'wx'});
    try { db.prepare('INSERT INTO uploads VALUES(?,?,?)').run(id,user.id,Date.now()); }
    catch (err) { fs.rmSync(target,{force:true}); throw err; }
    return {imageId:id};
  }
  function serve(id,res) {
    const file = path.join(dir,id+'.webp');
    if (!db.prepare('SELECT 1 FROM posts WHERE image_id=? AND hidden=0').get(id) || !fs.existsSync(file)) fail(404,'圖片不存在。');
    res.writeHead(200,{'Content-Type':'image/webp','Cache-Control':'private, no-store'});
    fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  }
  function bind(data,user,postId) {
    const id = data.imageId;
    if (id===null || id===undefined) return null;
    if (typeof id!=='string' || !db.prepare('SELECT 1 FROM uploads WHERE id=? AND user_id=? AND NOT EXISTS(SELECT 1 FROM posts WHERE image_id=? AND id<>?)').get(id,user.id,id,postId)) fail(400,'圖片無法使用，請重新選取。');
    return id;
  }
  return {clean,upload,serve,bind};
}
module.exports={backup,migrate,media};
