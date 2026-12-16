const { test } = require('node:test');
const assert = require('node:assert/strict');
const seeds = require('../assets/seeds.js');
const createTrial = require('../assets/trial-data.js');
const fs = require('node:fs'),
  path = require('node:path');
test('每個試用分頁都有獨立可還原的資料，圖片與關聯完整', () => {
  const store = createTrial(seeds);
  const { posts, users, comments, reports, logs } = store;
  assert.deepEqual(
    [posts.length, users.length, comments.length, reports.length, logs.length],
    [36, 12, 72, 5, 10],
  );
  assert.equal(posts.filter((p) => p.category === '官方消息').length, 6);
  assert.equal(posts.filter((p) => p.category === '活動').length, 3);
  assert.equal(new Set(posts.map((p) => p.title)).size, 36);
  assert.equal(users[1].notices.length, 8);
  for (const p of posts) {
    assert(users[p.author]);
    assert(fs.existsSync(path.join(__dirname, '../assets', p.image + '.webp')));
    assert.equal(store.commentsFor(p.id).length, 2);
  }
  for (const r of reports)
    assert((r.type === 'post' ? posts : comments).some((item) => item.id === r.target));
  posts[0].hidden = true;
  comments[0].hidden = true;
  users[1].saved.clear();
  users[1].drafts.push({ title: '私人草稿' });
  assert(!store.visible(posts[0]));
  assert.equal(store.commentsFor(1).length, 1);
  const clean = createTrial(seeds);
  assert(clean.visible(clean.posts[0]));
  assert.equal(clean.commentsFor(1).length, 2);
  assert.equal(clean.users[1].saved.size, 1);
  assert.equal(clean.users[1].drafts.length, 0);
});
