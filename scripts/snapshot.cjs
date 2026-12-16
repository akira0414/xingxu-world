const fs=require('node:fs');
const path=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const source=process.env.XINGXU_DB;
const root=process.env.XINGXU_BACKUPS;
if(!source||!root||!path.isAbsolute(source)||!path.isAbsolute(root))
  throw Error('Set absolute XINGXU_DB and XINGXU_BACKUPS paths');
const target=path.join(root,new Date().toISOString().replace(/:/g,'-'));
fs.mkdirSync(target,{recursive:true});
const db=new DatabaseSync(source,{readOnly:true});
const file=path.join(target,'community.sqlite');
try {db.prepare('VACUUM INTO ?').run(file)} finally {db.close()}
const snapshot=new DatabaseSync(file,{readOnly:true});
try {
  if(snapshot.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Invalid snapshot');
  fs.mkdirSync(path.join(target,'uploads'));
  for(const {id} of snapshot.prepare('SELECT id FROM uploads').all()){
    fs.copyFileSync(path.join(path.dirname(source),'uploads',id+'.webp'),path.join(target,'uploads',id+'.webp'));
  }
} finally {snapshot.close()}
fs.writeFileSync(path.join(target,'COMPLETE'),'ok');
console.log(target);
