const fs = require('node:fs');
const path = require('node:path');
const { createApp } = require('../server.cjs');
const root = path.resolve(__dirname, '..'),
  out = path.resolve(root, 'dist');
if (path.dirname(out) !== root || path.basename(out) !== 'dist')
  throw new Error('Unexpected build directory');
if (fs.existsSync(out)) fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.cpSync(path.join(root, 'assets'), path.join(out, 'assets'), { recursive: true });
const repository = process.env.GITHUB_REPOSITORY || 'akira0414/xingxu-world';
if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)) throw new Error('Invalid repository name');
for (const file of ['index.html', 'community.html', 'admin.html', 'trial.html', 'atlas.html', '404.html']) {
  const source = fs.readFileSync(
    path.join(root, ['admin.html', 'community.html'].includes(file) ? 'trial.html' : file),
    'utf8',
  );
  const html =
    file === 'index.html'
      ? source
        .replace('>星序社群<span', '>社群試玩<span')
        .replace('>加入星序社群<span', '>開始社群試玩<span')
        .replace('>玩家社群<span', '>社群試玩<span')
        .replace('分享靈感、交流創作，和同樣熱愛遊戲的人相遇。', '使用範例資料體驗社群功能，重新整理後會還原。')
        .replace(
          '<script defer src="assets/en.js"></script>',
          '<script src="assets/site-mode.js"></script><script defer src="assets/demo.js"></script><script defer src="assets/en.js"></script>',
        )
      : source;
  fs.writeFileSync(
    path.join(out, file),
    file === '404.html' ? html.replaceAll('/xingxu-world/', '/' + repository.split('/')[1] + '/') : html,
  );
}
fs.writeFileSync(
  path.join(out, 'assets', 'site-mode.js'),
  'window.XINGXU_DEMO = ' + JSON.stringify({ readOnly: true, repository }) + ';\n',
);
// Build original seed content from a fresh in-memory database, never local member data.
const { db } = createApp({ dbFile: ':memory:' });
const posts = db
  .prepare(
    'SELECT p.id,p.title,p.body,p.category,p.world,p.image,p.created_at,p.seed,u.nickname,u.role FROM posts p JOIN users u ON u.id=p.user_id WHERE p.seed=1 ORDER BY p.created_at DESC',
  )
  .all()
  .map((p) => ({ ...p, likes: 0, comments: 0, liked: false, bookmarked: false }));
db.close();
fs.writeFileSync(path.join(out, 'assets', 'demo-posts.json'), JSON.stringify({ posts }, null, 2));
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log(
  'GitHub Pages build: ' +
    posts.length +
    ' original seed posts + interactive sample data; no accounts, sessions or database files.',
);
