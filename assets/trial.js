(() => {
  'use strict';
  const db = createTrial(stories),
    { users, posts, comments, logs, reports, visible, commentsFor } = db;
  const app = document.querySelector('#app'),
    popup = document.querySelector('#popup'),
    esc = escapeHTML,
    prefs = xingxuPreferences;
  const categories = ['官方消息', '攻略', '討論', '玩家創作', '活動'];
  const categoryLayouts = {
    官方消息: 'news',
    攻略: 'guides',
    討論: 'discussions',
    玩家創作: 'gallery',
    活動: 'events',
  };
  const covers = ['hero', 'city', 'character', 'mozhou', ...db.places.map((_, i) => 'art' + i)];
  const worlds = { all: '全部世界', sky: '雲境之間', night: '夜航紀事' };
  const tabs = {
    overview: '數據總覽',
    reports: '檢舉審核',
    posts: '貼文管理',
    comments: '留言管理',
    people: '會員管理',
    official: '官方消息',
    events: '活動管理',
    catalog: '世界與角色',
    log: '操作紀錄',
  };
  const personal = {
    mine: '我的貼文',
    saved: '我的收藏',
    drafts: '我的草稿',
    following: '我的追蹤',
    notices: '通知中心',
    settings: '個人設定',
  };
  const en = () => prefs.language === 'en',
    L = (a, b) => (en() ? b : a);
  const words = {
    互動展示: 'Interactive demo',
    全部: 'All',
    '請先儲存草稿，或放棄變更。': 'Leave without saving a draft?',
    世界與角色: 'Worlds & characters',
    排序: 'Order',
    名稱: 'Name',
    描述: 'Description',
    已隱藏: 'Hidden',
    pending: 'Pending',
    resolved: 'Resolved',
    dismissed: 'Dismissed',
    重複內容: 'Duplicate content',
    疑似廣告: 'Suspected spam',
    素材來源不明: 'Uncredited artwork',
    不友善留言: 'Harassment',
    分類不符: 'Wrong category',
    重新整理即還原: 'Reload to reset',
    體驗會員: 'Try member',
    體驗管理員: 'Try admin',
    訪客: 'Guest',
    切換身分: 'Switch role',
    重設: 'Reset',
    搜尋作品與作者: 'Find stories and authors',
    搜尋: 'Search',
    數據總覽: 'Overview',
    檢舉審核: 'Reports',
    貼文管理: 'Posts',
    留言管理: 'Comments',
    會員管理: 'Members',
    活動管理: 'Events',
    操作紀錄: 'Audit log',
    我的草稿: 'Drafts',
    我的追蹤: 'Following',
    通知中心: 'Notifications',
    個人設定: 'Settings',
    還沒有內容: 'Nothing here yet',
    帳號已停權: 'Account suspended',
    世界探索: 'Worlds',
    首頁: 'Home',
    發文: 'Write',
    通知: 'Inbox',
    我的: 'Me',
    社群約定: 'Community rules',
    熱門話題: 'Topics',
    推薦創作者: 'Creators',
    沒有符合的結果: 'No matches',
    精選: 'Featured',
    追蹤: 'Follow',
    篇貼文: 'posts',
    文章不存在或已隱藏: 'This story is unavailable',
    分享: 'Share',
    編輯: 'Edit',
    刪除: 'Delete',
    回覆: 'Reply',
    延伸閱讀: 'More stories',
    取消追蹤: 'Unfollow',
    粉絲: 'followers',
    圖片: 'Image',
    未命名: 'Untitled',
    全部已讀: 'Mark all read',
    暱稱: 'Display name',
    個人簡介: 'Bio',
    頭像: 'Avatar',
    封面: 'Cover',
    減少動畫: 'Reduce motion',
    '試用身分沒有信箱或密碼。': 'Trial accounts have no email or password.',
    儲存: 'Save',
    標籤: 'Tags',
    本機預覽: 'Local preview',
    儲存草稿: 'Save draft',
    預覽: 'Preview',
    發布: 'Publish',
    貼文: 'Post',
    會員: 'Members',
    近七日貼文: 'Last week',
    分類比例: 'Categories',
    解除停權: 'Reinstate',
    停權: 'Suspend',
    公開: 'Public',
    恢復: 'Restore',
    取消精選: 'Unfeature',
    取消置頂: 'Unpin',
    置頂: 'Pin',
    審閱: 'Reviewed',
    喜歡你的作品: 'Liked your work',
    追蹤了你: 'Followed you',
    試用貼文僅限本頁瀏覽: 'Trial posts only exist in this tab',
    已複製連結: 'Link copied',
    取消收藏: 'Removed bookmark',
    '確定刪除？': 'Confirm deletion?',
    '請選擇 5 MB 內的圖片': 'Choose an image under 5 MB',
    請更換暱稱: 'Choose another name',
    '標題至少三字，內容至少五字': 'Enter at least 3 title and 5 body characters',
    檢舉已送出: 'Report submitted',
    星序社群: 'XINGXU Community',
    留言: 'Comment',
    內容: 'Body',
    標題: 'Title',
    返回社群: 'Back to community',
    收藏: 'Save',
    創作: 'Art',
    世界觀: 'Lore',
    夜航: 'Night',
    '收集風景與路上的故事。': 'Collecting landscapes and stories.',
    '用畫筆記錄天空的顏色。': 'Painting the changing sky.',
    '尋找月光下的航線。': 'Following moonlit routes.',
    '最喜歡遠方的那一道光。': 'I love the distant light.',
    '這個場景讓我想到第一次旅行。': 'This reminds me of my first trip.',
    '想知道故事的下一段！': 'What happens next?',
    '我也想畫一張夜晚的版本。': 'I want to paint a night version.',
    '謝謝分享，已經收藏了。': 'Thanks for sharing. Saved!',
    '如果做成明信片一定很美。': 'This would make a beautiful postcard.',
    '可以再分享配色的過程嗎？': 'How did you pick the colors?',
  };
  function tr(s) {
    return en() ? (Object.hasOwn(words, s) ? words[s] : t(s)) : s;
  }
  const url = (opts) => '?' + new URLSearchParams(opts);
  const link = (name, opts, cls = '') => {
    const current = cls.split(' ').includes('active') ? ' aria-current="page"' : '';
    return `<a class="${cls}" href="${esc(url(opts))}"${current}>${name}</a>`;
  };
  const btn = (label, action, id = '', cls = '') =>
    `<button type="button" data-act="${action}" data-id="${id}" class="${cls}">${label}</button>`;
  const img = (key, cls = '', alt = '') =>
    `<img loading="lazy" class="${cls}" src="${esc(key?.startsWith('blob:') ? key : 'assets/' + key + '.webp')}" alt="${esc(alt)}">`;
  const date = (d) =>
    new Date(d).toLocaleDateString(prefs.language, {
      month: 'short',
      day: 'numeric',
      timeZone: 'Asia/Taipei',
    });
  const find = (a, id) => a.find((x) => x.id === Number(id));
  const title = (p) => esc(en() ? p.en || (p.seed ? t(p.title) : p.title) : p.title);
  const body = (p) =>
    esc(en() ? p.description || (p.seed ? xingxuEnglishSeed[p.title] : null) || p.body : p.body);
  const author = (id) =>
    link(
      img(users[id].avatar, 'face') + esc(users[id].name) + (id === 0 ? ' ✧' : ''),
      { user: id },
      'author',
    );
  const toggle = (set, id) => (set.has(id) ? set.delete(id) : set.add(id));
  const field = (name, value = '', attrs = '') => `<input name="${name}" value="${esc(value)}" ${attrs}>`;
  const options = (choices, value) =>
    Object.entries(choices)
      .map(
        ([key, label]) =>
          `<option value="${esc(key)}" ${key === String(value) ? 'selected' : ''}>${esc(tr(label))}</option>`,
      )
      .join('');
  const select = (name, choices, value, label) =>
    `<select aria-label="${tr(label)}" name="${name}">${options(choices, value)}</select>`;
  const empty = (text = tr('還沒有內容')) =>
    `<div class="panel empty">✧<h3>${text}</h3>${link(tr('返回社群'), {}, 'pill')}</div>`;
  let q,
    me,
    admin,
    previewImage = '',
    reply = null;
  const unsent = new Map();
  function confirmLeave() {
    return (
      !document.querySelector('#editor[data-dirty]') ||
      confirm(L('尚未儲存草稿，確定離開？', 'Leave without saving a draft?'))
    );
  }
  function go(opts, replace = false) {
    if (!confirmLeave()) return;
    const href = typeof opts === 'string' ? opts : url(opts);
    reply = null;
    previewImage = '';
    popup.close();
    history[replace ? 'replaceState' : 'pushState']({ feed: true }, '', href);
    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.getElementById('content').focus({ preventScroll: true });
  }
  function modal(name, html) {
    popup.innerHTML = `<div class="row"><h2 id="prompt">${name}</h2><button data-close aria-label="${tr('關閉')}">${icon('close')}</button></div>${html}`;
    openDialog('popup');
  }
  function choose() {
    modal(
      tr('切換身分'),
      `<p>${L('使用虛構資料，重新整理即還原。請勿輸入個人資料。', 'Fictional data resets on reload. Please omit personal information.')}</p><div class="actions">${btn(tr('訪客'), 'role', 'guest')}${btn(tr('體驗會員'), 'role', 1, 'primary')}${btn(tr('體驗管理員'), 'role', 2)}</div>`,
    );
  }
  let pending = null;
  function requireMember() {
    if (!me) {
      choose();
      return false;
    }
    if (me.suspended) {
      notify(tr('帳號已停權'));
      return false;
    }
    return true;
  }
  function navigation() {
    const categoriesNav = [
      ['home', '社群首頁'],
      ...categories.map((c, i) => [['news', 'book', 'comment', 'edit', 'spark'][i], c]),
    ]
      .map(([ic, c], i) =>
        link(
          icon(ic) + tr(c),
          i ? { category: c } : {},
          !q.view && !q.user && !q.post && ((i && q.category === c) || (!i && !q.category)) ? 'active' : '',
        ),
      )
      .join('');
    return `<button type="button" class="rail-toggle" aria-controls="community-rail" aria-expanded="false">
      ${icon('menu')}${q.admin && admin ? L('管理導覽', 'Management menu') : L('社群導覽', 'Community menu')}${icon('chevrons-down')}
    </button><nav id="community-rail" class="rail" aria-label="${q.admin && admin ? L('管理導覽', 'Management menu') : L('社群導覽', 'Community menu')}">${
      q.admin && admin
        ? link('← ' + tr('返回社群'), {}) +
          Object.entries(tabs)
            .map(([admin, label]) => link(tr(label), { admin }, admin === q.admin ? 'active' : ''))
            .join('')
        : categoriesNav + (admin ? link(tr('社群管理'), { admin: 'overview' }) : '')
    }${link(icon('spark') + tr('世界與角色'), { view: 'catalog' })}</nav>`;
  }
  function dockNavigation(count) {
    const items = [
      ['home', 'home', '首頁', {}],
      ['explore', 'search', '探索', { view: 'explore' }],
      ['write', 'edit', '發文', { view: 'write' }],
      ['notices', 'bell', '通知', { view: 'notices' }],
      ['mine', 'person', '我的', { view: 'mine' }],
    ];
    const current = q.admin ? ''
      : ['write', 'notices'].includes(q.view) ? q.view
      : Object.hasOwn(personal, q.view) || q.user ? 'mine'
      : q.view === 'explore' || q.view === 'catalog' || q.category || q.q || (q.world && q.world !== 'all') ? 'explore'
      : 'home';
    return `<nav class="dock" aria-label="${L('快捷導覽', 'Quick navigation')}">${items.map(([id, glyph, name, route]) =>
      link(icon(glyph) + tr(name) + (id === 'notices' ? count || '' : ''), route, id === current ? 'active' : ''),
    ).join('')}</nav>`;
  }
  function updateThemeButton() {
    const button = app.querySelector('header [data-act=theme]');
    const dark = document.documentElement.dataset.theme === 'dark';
    button.innerHTML = icon(dark ? 'sun' : 'moon');
    button.setAttribute(
      'aria-label', dark ? L('切換至淺色模式', 'Switch to light mode') : L('切換至深色模式', 'Switch to dark mode'),
    );
  }
  function render() {
    const writing = document.getElementById('editor'),
      old = writing ? new FormData(writing) : null;
    const last = JSON.stringify(q);
    q = Object.fromEntries(new URLSearchParams(location.search));
    me = users[db.role];
    admin = me?.role === 'admin';
    if (location.pathname.endsWith('admin.html') && !location.search && !history.state?.feed)
      q.admin = 'overview';

    const count = me?.notices.filter((n) => !n.read).length || 0;
    const home = !q.view && !q.post && !q.admin && !q.user;
    const main = q.admin
      ? manage()
      : q.post
        ? detail()
        : q.user
          ? profile(find(users, q.user))
          : q.view
            ? space()
            : feed();
    app.innerHTML = `<div class="bar"><strong>✧ ${tr('互動展示')}</strong><span>${tr('重新整理即還原')}</span>${select('role', { guest: '訪客', 1: '體驗會員', 2: '體驗管理員' }, db.role ?? 'guest', '切換身分')}${btn('↻ ' + tr('重設'), 'reset')}</div>
 <header>${link('<b>✧ 星序</b> <small>XINGXU</small>', {}, 'wordmark')}
 <form id="search">${field('q', q.q, 'type="search" maxlength="120" aria-label="' + tr('搜尋') + '" placeholder="' + tr('搜尋作品與作者') + '"')}<button aria-label="${tr('搜尋')}">${icon('search')}</button></form>
 ${btn(L('EN', '繁中'), 'language')}${btn('', 'theme')}
 ${me ? notificationMenu(count) + accountMenu() : btn(tr('體驗會員'), 'role', 1, 'primary')}
 ${admin ? link(tr('社群管理'), { admin: 'overview' }, 'pill') : ''}</header>
 <div class="layout ${home ? '' : 'wide'}">${navigation()}<main id="content" tabindex="-1">${main}</main>${home ? aside() : ''}</div>
 <footer>© 2026 XINGXU · ${tr('互動展示')} · AI concept art　<a href="atlas.html?info=rules" target="_blank">${tr('社群約定')}</a></footer>
 ${dockNavigation(count)}`;
    if (old && last === JSON.stringify(q) && document.getElementById('editor')) {
      const form = document.getElementById('editor');
      if (writing.dataset.dirty) form.dataset.dirty = 'yes';
      for (const [key, value] of old) if (key !== 'file' && key !== 'ai') form.elements[key].value = value;
      form.elements.ai.checked = old.has('ai');
      if (previewImage) document.querySelector('#upload').innerHTML = img(previewImage);
    }
    updateThemeButton();
    document.title = (app.querySelector('main h1')?.textContent || tr('星序社群')) + ' · XINGXU';
  }
  function aside() {
    return `<aside>${me ? '' : `<section class="panel"><small>WELCOME</small><h3>${tr('嗨，未來的旅人。')}</h3>${btn(tr('切換身分'), 'choose', '', 'primary')}</section>`}
 <section class="panel topic-panel"><h3>${tr('熱門話題')}</h3>${['白璃', '夜航', '世界觀', '創作'].map((k) => link('# ' + tr(k) + '　' + posts.filter((p) => visible(p) && matches(p, k)).length, { q: k })).join('')}</section>
 <section class="panel creator-panel"><h3>${tr('推薦創作者')}</h3>${users
   .slice(3, 6)
   .map((u) => author(u.id))
   .join('')}</section>
 ${posts
   .filter((p) => visible(p) && p.category === '活動')
   .slice(0, 1)
   .map((p) => link(img(p.image) + title(p), { post: p.id }, 'panel'))
   .join('')}</aside>`;
  }
  function matches(p, k) {
    return [p.title, p.body, ...p.tags, users[p.author].name, title(p), body(p), ...p.tags.map(tr)]
      .join(' ')
      .toLowerCase()
      .includes(k.toLowerCase());
  }
  function actions(p) {
    const liked = p.likes.has(me?.id);
    return `<div class="actions"><button type="button" data-act="like" data-id="${p.id}" class="${liked ? 'on' : ''}" aria-label="${tr('喜歡')} (${p.likes.size})" aria-pressed="${liked}">${icon('heart')} ${p.likes.size}</button>${link(icon('comment') + ' ' + commentsFor(p.id).length, { post: p.id })}${btn(icon('bookmark') + ' ' + tr(me?.saved.has(p.id) ? '已收藏' : '收藏'), 'save', p.id, me?.saved.has(p.id) ? 'on' : '')}</div>`;
  }
  function cards(list, limit = 12, paged = true, layout = '') {
    if (!list.length) return empty(q.q ? tr('沒有符合的結果') : undefined);
    const pages = Math.ceil(list.length / limit),
      page = paged ? Math.min(pages, Math.max(1, parseInt(q.page) || 1)) : 1;
    return `<div class="grid${layout ? ' feed-' + layout : ''}">${list
      .slice((page - 1) * limit, page * limit)
      .map(
        (p) =>
          `<article>${link((layout === 'discussions' ? '' : img(p.image, 'cover')) + `<div class="copy"><small>${p.pin ? '↑ ' : ''}${p.featured ? '✧ ' : ''}${tr(p.category)}　·　${date(p.created_at)}</small><h3>${title(p)}</h3><p>${body(p)}</p><small>${p.tags.map((k) => '#' + esc(tr(k))).join('　')}</small></div>`, { post: p.id })}<div class="row">${author(p.author)}${actions(p)}</div></article>`,
      )
      .join(
        '',
      )}</div>${paged && pages > 1 ? '<div class="actions pages">' + Array.from({ length: pages }, (_, i) => link(i + 1, { ...q, page: i + 1 }, i + 1 === page ? 'primary' : '')).join('') + '</div>' : ''}`;
  }
  function feed() {
    let list = posts.filter(
      (p) =>
        visible(p) &&
        (!q.category || p.category === q.category) &&
        (!q.world || q.world === 'all' || p.world === q.world) &&
        (!q.q || matches(p, q.q)),
    );
    if (q.sort === 'featured') list = list.filter((p) => p.featured);
    if (q.sort === 'following') list = list.filter((p) => me?.following.has(p.author));
    list.sort(
      (a, b) =>
        Number(!!b.pin) - Number(!!a.pin) ||
        (q.sort === 'popular' ? b.likes.size - a.likes.size : 0) ||
        b.created_at.localeCompare(a.created_at),
    );
    const layout = Object.hasOwn(categoryLayouts, q.category) ? categoryLayouts[q.category] : '';
    const compact = ['discussions', 'gallery', 'events'].includes(layout);
    const filtered = q.category || q.q || (q.world && q.world !== 'all');
    const heading = layout
      ? ''
      : filtered
        ? `<section class="feed-heading"><h1>${q.q ? L('搜尋結果', 'Search results') : esc(tr(worlds[q.world] || ''))}</h1>
            ${q.q ? `<p>「${esc(q.q)}」</p>` : ''}</section>`
        : `<section class="banner">${img('hero-sm')}<div><small>XINGXU COMMUNITY</small><h1>${L('每一份想像，<br>都能在這裡遇見同伴。', 'Find a home<br>for your imagination.')}</h1>${link(tr('玩家創作') + ' →', { category: '玩家創作' })}</div></section>`;
    return `${heading}
 <div class="row tabs${compact ? ' compact-toolbar' : ''}">${compact ? '' : `<div class="actions">${Object.entries({
   latest: '最新發現',
   popular: '熱門靈感',
   featured: '精選',
   following: '追蹤',
 })
   .map(([sort, name]) =>
     link(tr(name), { ...q, sort, page: 1 }, sort === (q.sort || 'latest') ? 'active' : ''),
   )
   .join('')}</div>`}${link('＋ ' + tr('發布創作'), { view: 'write' }, 'primary')}</div>
 <div class="row filters${compact ? ' compact-toolbar' : ''}">${compact ? '' : `<div class="actions">${Object.entries(worlds)
   .map(([world, name]) =>
     link(tr(name), { ...q, world, page: 1 }, world === (q.world || 'all') ? 'active' : ''),
   )
   .join('')}</div>`}<small>${list.length} ${tr('篇貼文')}</small></div>
 ${q.sort === 'following' && !me ? gate() : cards(list, 12, true, layout)}`;
  }
  function detail() {
    const p = find(posts, q.post);
    if (!visible(p)) return empty(tr('文章不存在或已隱藏'));
    const own = p.author === me?.id;
    const related = posts.filter((x) => visible(x) && x !== p && x.world === p.world);
    const news = posts
        .filter((x) => visible(x) && x.category === '官方消息')
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
      i = news.indexOf(p);
    return `<div class="row">${link('← ' + tr('返回社群'), {})}${link(tr(p.category), { category: p.category }, 'pill')}</div>
 <section class="panel story">${img(p.image, 'hero')}<small>${date(p.created_at)}　·　${tr(worlds[p.world])}　${p.ai ? 'AI' : ''}</small>
 <h1>${title(p)}</h1>${author(p.author)}<p class="prose">${body(p)}</p>
 <div class="actions">${p.tags.map((k) => link('# ' + esc(tr(k)), { q: k }, 'pill')).join('')}</div>
 <div class="row">${actions(p)}<div class="actions">${btn(tr('分享'), 'share')}${own || (admin && ['官方消息', '活動'].includes(p.category)) ? link(tr('編輯'), { view: 'write', edit: p.id }) : ''}${own ? btn(tr('刪除'), 'delete', p.id) : btn(tr('檢舉'), 'report', p.id)}</div></div>
 ${i >= 0 ? '<div class="row">' + [news[i - 1], news[i + 1]].map((n, j) => (n ? link((j ? '→ ' : '← ') + title(n), { post: n.id }) : '')).join('') + '</div>' : ''}</section>
 <section class="panel"><h2>${tr('留言')} · ${commentsFor(p.id).length}</h2>
 ${me ? `<form id="comment">${reply ? btn('↳ ' + esc(users[reply.author].name) + ' ×', 'cancelReply') : ''}<textarea name="body" maxlength="2000" required placeholder="${tr('留言')}">${esc(unsent.get(me.id + ':' + p.id))}</textarea><button class="primary">${tr('送出留言')}</button></form>` : btn(tr('體驗會員') + ' · ' + tr('留言'), 'role', 1, 'primary')}
 ${commentsFor(p.id)
   .map(
     (c) =>
       `<div class="entry"><div class="row">${author(c.author)}<small>${date(c.created_at)}</small></div><p>${c.reply != null ? '↳ ' + esc(users[c.reply].name) + ' ' : ''}${esc(tr(c.body))}</p><div class="actions">${btn(tr('回覆'), 'reply', c.id)}${c.author === me?.id ? btn(tr('刪除'), 'deleteComment', c.id) : btn(tr('檢舉'), 'flag', c.id)}</div></div>`,
   )
   .join('')}</section>
 <h2>${tr('延伸閱讀')}</h2>${cards(related, 2, false)}`;
  }
  function profile(u) {
    if (!u) return empty();
    const own = u === me,
      list = posts.filter((p) => visible(p) && p.author === u.id);
    return `<section class="panel profile">${img(u.cover, 'hero')}${img(u.avatar, 'portrait')}<div class="row"><h1>${esc(u.name)}</h1>${own ? link(tr('個人設定'), { view: 'settings' }, 'pill') : btn(tr(me?.following.has(u.id) ? '取消追蹤' : '追蹤'), 'follow', u.id, 'primary')}</div>
 ${esc(tr(u.bio))}<p>${list.length} ${tr('篇貼文')}　·　${u.following.size} ${tr('追蹤')}　·　${users.filter((x) => x.following.has(u.id)).length} ${tr('粉絲')}</p></section>${cards(list)}`;
  }
  function gate() {
    return `<section class="panel empty"><h2>${tr('互動展示')}</h2>${btn(tr('體驗會員'), 'role', 1, 'primary')} ${btn(tr('體驗管理員'), 'role', 2)}</section>`;
  }
  function coverSelect(name, value) {
    return `<div class="covers">${[...new Set([value, ...covers])].map((key, i) => `<label><input type="radio" name="${name}" value="${esc(key)}" ${i ? '' : 'checked'} aria-label="${tr('圖片')} ${i + 1}">${img(key)}</label>`).join('')}</div>`;
  }
  function catalog(editing = false) {
    const items = [...db.catalog].sort((a, b) => a.order - b.order).filter((x) => editing || !x.hidden);
    if (!items.length) return empty();
    return `<div class="grid">${items
      .map(
        (
          x,
        ) => `<section class="panel">${img(x.image, 'cover')}<small>${tr(x.id < 2 ? '世界探索' : '角色圖鑑')}　/　0${x.order} ${x.hidden ? tr('已隱藏') : ''}</small>
 <h2>${esc(x.edited ? x.name : tr(x.name))}</h2><p>${esc(en() && x.english ? x.english : x.description)}</p>
 <div class="catalog-actions">${editing
   ? btn(tr('編輯'), 'catalog', x.id, 'pill') + btn(tr(x.hidden ? '恢復' : '隱藏內容'), 'catalogToggle', x.id)
   : link(icon('comment') + tr('星序社群'), { world: x.world }, 'pill') +
     `<a href="atlas.html?${x.id < 2 ? 'world' : 'character'}=${x.world}" target="_blank" rel="noopener">${x.id < 2 ? tr('世界檔案') : L('角色檔案', 'Character profile')}${icon('external')}</a>`}</div></section>`,
      )
      .join('')}</div>`;
  }
  function space() {
    if (q.view === 'catalog') return '<h1>' + tr('世界與角色') + '</h1>' + catalog();
    if (q.view === 'explore')
      return `<h1>${tr('探索')}</h1><div class="grid explore-grid">${categories.map((c, i) => link(img('art' + i, 'cover') + '<h3>' + tr(c) + '</h3>', { category: c }, 'panel')).join('')}</div>${aside()}`;
    if (!me) return gate();
    if (me.suspended) return empty(tr('帳號已停權'));
    if (q.view === 'write') return editor();
    if (q.view === 'notices') return notifications();
    const panel = (content) => `<section class="panel">${content || empty()}</section>`;
    const views = {
      mine: () => profile(me),
      saved: () =>
        '<div class="actions filters">' +
        ['', ...categories]
          .map((category) =>
            link(
              tr(category || '全部'),
              { view: 'saved', category },
              category === (q.category || '') ? 'pill' : '',
            ),
          )
          .join('') +
        '</div>' +
        cards(
          posts.filter(
            (p) => visible(p) && me.saved.has(p.id) && (!q.category || q.category === p.category),
          ),
        ),
      following: () =>
        panel(
          [...me.following]
            .map((id) => `<div class="row">${author(id)}${btn(tr('取消追蹤'), 'follow', id)}</div>`)
            .join(''),
        ),
      drafts: () =>
        panel(
          me.drafts
            .map(
              (d) =>
                `<div class="row">${link(esc(d.title || tr('未命名')), { view: 'write', draft: d.id })}${btn(tr('刪除'), 'drop', d.id)}</div>`,
            )
            .join(''),
        ),
      settings: () =>
        panel(`<form id="settings"><label>${tr('暱稱')}${field('name', me.name, 'required minlength="2" maxlength="24"')}</label><label>${tr('個人簡介')}<textarea name="bio" maxlength="180">${esc(me.bio)}</textarea></label>${tr('頭像')}${coverSelect('avatar', me.avatar)}${tr('封面')}${coverSelect('cover', me.cover)}
 <label>${tr('外觀')}${select('theme', { system: '跟隨系統', light: '淺色', dark: '深色' }, prefs.theme, '外觀')}</label>
 <label>${tr('語言')}${select('language', { 'zh-Hant-TW': '繁體中文', en: 'English' }, prefs.language, '語言')}</label>
 <label><input type="checkbox" name="motion" ${document.body.classList.contains('no-motion') ? 'checked' : ''}> ${tr('減少動畫')}</label><p>${tr('試用身分沒有信箱或密碼。')}</p><button class="primary">${tr('儲存')}</button></form>`),
    };
    return `<h1>${esc(tr(personal[q.view] || ''))}</h1>${Object.hasOwn(views, q.view) ? views[q.view]() : empty()}`;
  }
  function notificationList(items) {
    const icons = { 喜歡你的作品: 'heart', 追蹤了你: 'person', 留言: 'comment', 回覆: 'comment' };
    return items.length ? `<ul class="notice-list">${items.map(n => {
        const actor = users[n.actor];
        const post = find(posts, n.post);
        const comment = find(comments, n.comment);
        const hasComment = n.action === '留言' || n.action === '回覆';
        const preview = visible(post)
          ? (hasComment ? (visible(comment) ? esc(tr(comment.body)) : L('留言已無法顯示', 'Comment unavailable')) : title(post))
          : '';

        const summary = `<span class="notice-avatar">${img(actor.avatar, 'face')}<span class="notice-badge" data-kind="${icons[n.action] || 'comment'}">${icon(icons[n.action] || 'comment')}</span></span>
          <span class="notice-copy">
          <span><strong>${esc(actor.name)}</strong> <span class="notice-action">${tr(n.action)}</span></span>
          ${preview ? `<span class="notice-preview">${preview}</span>` : ''}</span>
          <span class="notice-status">${n.read ? L('已讀', 'Read') : L('未讀', 'Unread')}</span>`;
        return `<li class="notice-row${n.read ? '' : ' notice-unread'}">${link(summary, visible(post) ? { post: post.id } : { user: n.actor })}</li>`;
      }).join('')}</ul>` : empty(L('目前沒有通知', 'No notifications yet'));
  }
  function notificationMenu(count) {
    return `<div class="header-menu notification-menu">
      <button type="button" class="alerts" data-header-toggle aria-expanded="false" aria-controls="notification-panel" aria-label="${tr('通知中心')}${count ? ` (${count} ${L('則未讀', 'unread')})` : ''}">${icon('bell')}${count || ''}</button>
      <section id="notification-panel" class="notification-panel" aria-labelledby="notification-panel-title" hidden>
        <h2 id="notification-panel-title">${tr('通知中心')}</h2>
        <div class="notification-scroll">${notificationList(me.notices.slice(0, 8))}</div>
        ${link(L('查看全部', 'View all'), { view: 'notices' }, 'notification-all')}
      </section>
    </div>`;
  }
  function accountMenu() {
    const icons = { mine: 'news', saved: 'bookmark', drafts: 'edit', following: 'heart', notices: 'bell', settings: 'settings' };
    const links = Object.entries(personal).map(([view, label]) =>
      link(icon(icons[view]) + tr(label), { view }, q.view === view ? 'active' : ''),
    ).join('');
    return `<div class="header-menu account-menu">
      <button type="button" class="author" data-header-toggle aria-controls="account-panel" aria-expanded="false" aria-label="${L('帳號選單', 'Account menu')}">${img(me.avatar, 'face')}${esc(me.name)}</button>
      <div id="account-panel" class="notification-panel account-panel" hidden>
        ${links}
        ${btn(icon('logout') + tr('登出'), 'role', 'guest')}
      </div>
    </div>`;
  }
  function notifications() {
    return `<section class="notification-center">
      <div class="notification-heading"><h1>${tr('通知中心')}</h1>${me.notices.some(n => !n.read) ? btn(tr('全部已讀'), 'read') : ''}</div>
      ${notificationList(me.notices)}
    </section>`;
  }
  function editable(p) {
    return visible(p) && (p.author === me.id || (admin && ['官方消息', '活動'].includes(p.category)));
  }
  function editor() {
    const p = q.edit ? find(posts, q.edit) : q.draft ? find(me.drafts, q.draft) : {};
    if (!p || (q.edit && !editable(p))) return empty();
    const cats = categories.filter((c) => admin || c !== '官方消息');
    return `<div class="row"><h1>${tr(q.edit ? '編輯' : '發布創作')}</h1>${link('← ' + tr('我的草稿'), { view: 'drafts' })}</div>
 <form class="panel editor" id="editor"><div><label>${tr('標題')}${field('title', p.title, 'minlength="3" maxlength="100" required')}</label><label>${tr('內容')}<textarea required minlength="5" maxlength="10000" name="body">${esc(p.body)}</textarea></label><output>${p.body?.length || 0} / 10000</output></div><div>
 <label>${tr('內容分類')}${select('category', Object.fromEntries(cats.map((c) => [c, c])), p.category || (admin ? q.category : null) || '玩家創作', '內容分類')}</label>
 <label>${tr('所屬世界')}${select('world', worlds, p.world || 'all', '所屬世界')}</label>
 <label>${tr('標籤')}${field('tags', p.tags?.join(', '), 'maxlength="90" placeholder="星空, night"')}</label>
 ${tr('封面')}${coverSelect('image', p.image || 'hero')}
 <label>${tr('本機預覽')} · PNG / JPEG / WebP ≤ 5 MB<input type="file" accept="image/png,image/jpeg,image/webp" name="file"></label><div id="upload"></div>
 <label><input type="checkbox" name="ai" ${p.ai !== false ? 'checked' : ''}> AI ${tr('創作')}</label><a href="atlas.html?info=rules" target="_blank">${tr('社群約定')} ↗</a></div>
 <div class="actions">${btn(tr('儲存草稿'), 'draft')}${btn(tr('預覽'), 'preview')}<button class="primary">${tr('發布')}</button></div></form>`;
  }
  function article() {
    const data = Object.fromEntries(new FormData(document.getElementById('editor')));
    return {
      title: data.title.trim(),
      body: data.body.trim(),
      image: previewImage || data.image,
      category: data.category,
      world: data.world,
      ai: !!data.ai || !(previewImage || data.image).startsWith('blob:'),
      tags: data.tags
        .split(/[,，#]/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 6),
    };
  }
  function manage() {
    if (!admin) return gate();
    const search = q.q?.toLowerCase() || '',
      match = (s) => s.toLowerCase().includes(search);
    const pending = reports.filter((r) => r.status === 'pending');
    const live = posts.filter(visible);
    function previewLink(summary, destination) {
      return destination
        ? `<a class="report-preview" href="${esc(url({ post: destination }))}" target="_blank" rel="noopener">${summary}${icon('external')}</a>`
        : summary;
    }
    function paginate(rows, renderRows) {
      if (!rows.length) return empty();
      const limit = 10;
      const total = Math.ceil(rows.length / limit);
      const page = Math.min(total, Math.max(1, Number.parseInt(q.page, 10) || 1));
      const start = (page - 1) * limit;
      const controls = total > 1 ? `<nav class="admin-pagination" aria-label="${L('清單分頁', 'List pagination')}">
        ${page > 1 ? link(L('上一頁', 'Previous'), { ...q, page: page - 1 }) : ''}
        <span>${start + 1}–${Math.min(start + limit, rows.length)} / ${rows.length}</span>
        ${page < total ? link(L('下一頁', 'Next'), { ...q, page: page + 1 }) : ''}
      </nav>` : '';
      return renderRows(rows.slice(start, start + limit)) + controls;
    }
    const reportRows = (rows) =>
      rows
        .map((r) => {
          const item = find(r.type === 'post' ? posts : comments, r.target);
          const destination = item && (r.type === 'comment' ? item.post : item.id);
          const summary = esc(item?.title || item?.body || tr('內容已不存在'));
          const preview = previewLink(summary, destination);
          return `<div class="entry report-entry"><small>${tr(r.type === 'post' ? '貼文' : '留言')} #${r.target} · ${esc(users[r.author].name)} · ${tr(r.status)}</small><h3>${preview}</h3><p>${esc(tr(r.reason))}</p>${r.status === 'pending' ? `<div class="actions report-actions">${btn(tr('隱藏內容'), 'hide', r.id, 'pill')}${btn(tr('不予處置'), 'dismiss', r.id)}</div>` : ''}</div>`;
        })
        .join('') || empty();
    const metrics = [
      [users.length, '會員'],
      [live.length, '貼文'],
      [comments.filter((c) => visible(c) && visible(find(posts, c.post))).length, '留言'],
      [pending.length, '待審查檢舉'],
    ];
    const bar = (label, n, max) =>
      `<div class="meter"><span>${label}</span><progress value="${n}" max="${max || 1}"></progress>${n}</div>`;
    const overview =
      () => `<div class="stats">${metrics.map(([n, label]) => `<div class="panel"><small>${tr(label)}</small><h1>${n}</h1></div>`).join('')}</div>
 <div class="grid"><div class="panel"><h3>${tr('近七日貼文')}</h3>${Array.from({ length: 7 }, (_, i) => {
   const day = date(Date.now() - (6 - i) * 86400000);
   return bar(day, live.filter((p) => date(p.created_at) === day).length, live.length);
 }).join('')}</div>
 <div class="panel"><h3>${tr('分類比例')}</h3>${categories.map((c) => bar(tr(c), live.filter((p) => p.category === c).length, live.length)).join('')}</div></div>
 <h2>${link(tr('檢舉審核') + ' →', { admin: 'reports' })}</h2>${reportRows(pending.slice(0, 3))}<h2>${tr('操作紀錄')}</h2>${historyRows(logs.slice(0, 3))}`;
    const historyRows = (rows) =>
      rows
        .map(
          (r) =>
            `<div class="entry">${esc(users[r.actor].name)} · ${esc(tr(r.action))} · ${esc(r.target)} <small>${new Date(r.date).toLocaleString(prefs.language)}</small></div>`,
        )
        .join('');
    const people = () => paginate(users.filter(u => match(u.name)), rows =>
      `<div class="member-table-scroll" tabindex="0" role="region" aria-label="${tr('會員管理')}">
        <table class="member-table">
          <thead><tr><th scope="col">${tr('會員')}</th><th scope="col">${L('身分', 'Role')}</th><th scope="col">${L('狀態', 'Status')}</th><th scope="col">${L('操作', 'Actions')}</th></tr></thead>
          <tbody>${rows.map(u => {
            const roles = { member: L('會員', 'Member'), admin: L('管理員', 'Administrator'), editor: L('官方', 'Official') };
            return `<tr><th scope="row">${author(u.id)}</th><td>${roles[u.role]}</td>
              <td>${u.suspended ? tr('帳號已停權') : L('正常', 'Active')}</td>
              <td>${u.role === 'member' ? btn(tr(u.suspended ? '解除停權' : '停權'), 'suspend', u.id, 'pill') : ''}</td></tr>`;
          }).join('')}</tbody>
        </table>
      </div>`
    );
    const content = (list, category) => {
      const rows = list.filter(x =>
        !x.deleted && (!category || x.category === category) && match([x.title, x.body, users[x.author].name].join(' ')),
      );
      return (category ? link('＋ ' + tr('發布創作'), { view: 'write', category }, 'primary') : '') +
        paginate(rows, items => items.map(x =>
          `<div class="entry report-entry"><small>#${x.id} · ${esc(users[x.author].name)} · ${tr(x.hidden ? '已隱藏' : '公開')}</small>
          <h3>${previewLink(x.title ? title(x) : esc(tr(x.body)), x.post || x.id)}</h3>
          <div class="actions">${btn(tr(x.hidden ? '恢復' : '隱藏內容'), x.post ? 'commentVisibility' : 'visibility', x.id, 'pill')}${x.post ? '' : btn(tr(x.featured ? '取消精選' : '精選'), 'feature', x.id) + btn(tr(x.pin ? '取消置頂' : '置頂'), 'pin', x.id) + (editable(x) ? link(tr('編輯'), { view: 'write', edit: x.id }) : '')}</div></div>`,
        ).join(''));
    };
    const pages = {
      catalog: () => catalog(true),
      overview,
      people,
      log: () => paginate(logs, historyRows),
      reports: () => paginate(reports, reportRows),
      posts: () => content(posts),
      comments: () => content(comments),
      events: () => content(posts, '活動'),
      official: () => content(posts, '官方消息'),
    };
    return `<small>COMMUNITY MANAGEMENT</small><h1>${tr(tabs[q.admin] || '社群管理')}</h1>
 ${['people', 'posts', 'comments', 'official', 'events'].includes(q.admin) ? `<form id="filter" class="row">${field('q', q.q, 'type="search" aria-label="' + tr('搜尋') + '"')}<button class="pill">${tr('搜尋')}</button></form>` : ''}
 <section class="panel">${Object.hasOwn(pages, q.admin) ? pages[q.admin]() : empty()}</section>`;
  }
  function switchRole(role) {
    if (!confirmLeave()) {
      app.querySelector('[name=role]').value = db.role ?? 'guest';
      return;
    }
    app.querySelector('#editor')?.remove();
    const previous = me;
    db.role = role === 'guest' ? null : Number(role);
    popup.close();
    reply = null;
    previewImage = '';
    if (db.role === 2) go({ admin: q.admin || 'overview' });
    else if (q.admin || !db.role || q.edit || q.draft) go({});
    else render();
    if (!previous && db.role === 1 && pending) {
      const [action, id] = pending;
      pending = null;
      act(action, id);
    }
    pending = null;
  }
  function record(action, target) {
    logs.unshift({ date: new Date(), actor: me.id, action, target });
  }
  function moderate(action, id) {
    if (!admin) return;
    const p = find(posts, id),
      r = find(reports, id),
      c = find(comments, id),
      u = find(users, id);
    let target = 'post #' + id,
      label;
    switch (action) {
      case 'catalog': {
        const x = db.catalog[id];
        return modal(
          tr('世界與角色'),
          `<form id="catalog" data-id="${id}"><label>${tr('名稱')}${field('name', x.name, 'required maxlength="32"')}</label>
  <label>${tr('排序')}${field('order', x.order, 'type="number" min="1" max="4" required')}</label>
  <label>${tr('描述')}<textarea required name="description" maxlength="500">${esc(x.description)}</textarea></label>
  ${coverSelect('image', x.image)}<button class="primary">${tr('儲存')}</button></form>`,
        );
      }
      case 'catalogToggle': {
        const x = db.catalog[id];
        x.hidden = !x.hidden;
        target = x.name;
        label = x.hidden ? '隱藏內容' : '恢復';
        break;
      }
      case 'hide':
      case 'dismiss':
        if (r.status !== 'pending') return;
        r.status = action === 'hide' ? 'resolved' : 'dismissed';
        if (action === 'hide') find(r.type === 'post' ? posts : comments, r.target).hidden = true;
        target = r.type + ' #' + r.target + ' · ' + r.reason;
        label = action === 'hide' ? '隱藏內容' : '不予處置';
        break;
      case 'visibility':
        p.hidden = !p.hidden;
        label = p.hidden ? '隱藏內容' : '恢復';
        break;
      case 'commentVisibility':
        c.hidden = !c.hidden;
        target = 'comment #' + id;
        label = c.hidden ? '隱藏內容' : '恢復';
        break;
      case 'feature':
        p.featured = !p.featured;
        label = p.featured ? '精選' : '取消精選';
        break;
      case 'pin':
        p.pin = !p.pin;
        label = p.pin ? '置頂' : '取消置頂';
        break;
      case 'suspend':
        if (u.role !== 'member') return;
        u.suspended = !u.suspended;
        target = u.name;
        label = u.suspended ? '停權' : '解除停權';
        break;
      default:
        return;
    }
    record(label, target);
    render();
    notify(tr(label));
  }
  function inform(id, action, post, comment) {
    if (id !== me.id) users[id].notices.unshift({ actor: me.id, action, post, comment });
  }
  function act(action, id) {
    const p = find(posts, id),
      c = find(comments, id);
    switch (action) {
      case 'reset':
        history.replaceState({}, '', location.pathname + '?reset=1');
        location.reload();
        return;
      case 'choose':
        return choose();
      case 'role':
        return switchRole(id);
      case 'theme':
        prefs.set('theme', document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
        return;
      case 'language':
        prefs.set('language', en() ? 'zh-Hant-TW' : 'en');
        return render();
      case 'share': {
        const href = location.href;
        if (Number(q.post) >= 100) return notify(tr('試用貼文僅限本頁瀏覽'));
        const fallback = () => modal(tr('分享'), field('link', href, 'readonly'));
        if (!navigator.clipboard) return fallback();
        return navigator.clipboard.writeText(href).then(() => notify(tr('已複製連結')), fallback);
      }
    }
    if (!me) pending = [action, id];
    if (!requireMember()) return;
    switch (action) {
      case 'like':
        toggle(p.likes, me.id);
        if (p.likes.has(me.id)) inform(p.author, '喜歡你的作品', p.id);
        break;
      case 'save':
        toggle(me.saved, p.id);
        notify(tr(me.saved.has(p.id) ? '已收藏' : '取消收藏'));
        break;
      case 'follow':
        toggle(me.following, +id);
        if (me.following.has(+id)) inform(+id, '追蹤了你');
        break;
      case 'read':
        me.notices.forEach((n) => (n.read = true));
        break;
      case 'reply':
      case 'cancelReply':
        reply = action === 'reply' ? c : null;
        render();
        document.querySelector('#comment textarea').focus();
        return;
      case 'delete':
      case 'deleteComment':
      case 'drop':
        if (!confirm(tr('確定刪除？'))) return;
        if (action === 'delete' && p.author === me.id) {
          p.deleted = true;
          return go({ view: 'mine' });
        }
        if (action === 'deleteComment' && c.author === me.id) c.deleted = true;
        if (action === 'drop') me.drafts = me.drafts.filter((d) => d.id !== +id);
        break;
      case 'report':
      case 'flag':
        return modal(
          tr('檢舉'),
          `<form id="report" data-type="${action === 'flag' ? 'comment' : 'post'}" data-id="${id}"><label>${tr('檢舉原因')}<textarea name="reason" required maxlength="500"></textarea></label><button class="primary">${tr('送出檢舉')}</button></form>`,
        );
      case 'preview': {
        const a = article();
        return modal(tr('預覽'), img(a.image) + `<h2>${title(a)}</h2><p class="prose">${body(a)}</p>`);
      }
      case 'draft': {
        delete document.getElementById('editor').dataset.dirty;
        const existing = find(me.drafts, q.draft);
        if (existing) Object.assign(existing, article());
        else me.drafts.unshift({ ...article(), id: db.next++, original: q.edit });
        return go({ view: 'drafts' });
      }
      default:
        return moderate(action, +id);
    }
    render();
  }
  popup.addEventListener('close', () => {
    pending = null;
  });
  function setHeaderMenu(button, open) {
    button.setAttribute('aria-expanded', String(open));
    document.getElementById(button.getAttribute('aria-controls')).hidden = !open;
  }
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const railToggle = app.querySelector('.rail-toggle[aria-expanded="true"]');
    if (railToggle && railToggle.getClientRects().length &&
        event.target.closest('.rail, .rail-toggle')) {
      railToggle.setAttribute('aria-expanded', 'false');
      railToggle.focus();
      return;
    }
    const button = app.querySelector('[data-header-toggle][aria-expanded="true"]');
    if (!button) return;
    setHeaderMenu(button, false);
    button.focus();
  });
  document.addEventListener('click', (event) => {
    const railToggle = event.target.closest('.rail-toggle');
    if (railToggle) {
      railToggle.setAttribute('aria-expanded', String(railToggle.getAttribute('aria-expanded') !== 'true'));
      return;
    }
    const toggle = event.target.closest('[data-header-toggle]');
    const openToggle = app.querySelector('[data-header-toggle][aria-expanded="true"]');
    if (openToggle && !openToggle.closest('.header-menu').contains(event.target)) {
      setHeaderMenu(openToggle, false);
    }
    if (toggle) {
      setHeaderMenu(toggle, toggle.getAttribute('aria-expanded') !== 'true');
      return;
    }
    const a = event.target.closest('a[href^="?"]'),
      b = event.target.closest('button[data-act]');
    if (a && !a.target && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      event.preventDefault();
      go(a.getAttribute('href'));
      return;
    }
    if (b) act(b.dataset.act, b.dataset.id);
  });
  document.addEventListener('change', (e) => {
    const input = e.target;
    if (input.name === 'role') switchRole(input.value);
    if (input.name === 'image' || input.name === 'file') {
      const f = input.name === 'file' ? input.files[0] : null;
      previewImage = '';
      document.querySelector('#upload').replaceChildren();
      if (!f) return;
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(f.type) || f.size > 5 * 1024 * 1024) {
        input.value = '';
        return notify(tr('請選擇 5 MB 內的圖片'));
      }
      previewImage = URL.createObjectURL(f);
      document.querySelector('#upload').innerHTML = img(previewImage);
    }
  });
  document.addEventListener('input', (e) => {
    if (e.target.closest('#editor')) e.target.form.dataset.dirty = 'yes';
    if (e.target.matches('#comment textarea')) unsent.set(me.id + ':' + q.post, e.target.value);
    if (e.target.matches('#editor textarea'))
      document.querySelector('output').textContent = e.target.value.length + ' / 10000';
  });
  document.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target,
      d = Object.fromEntries(new FormData(f));
    if (f.id === 'search') return go(d.q.trim() ? { q: d.q.trim() } : {});
    if (f.id === 'filter') return go({ admin: q.admin, q: d.q.trim() });
    if (!requireMember()) return;
    if (f.id === 'catalog' && admin) {
      const x = db.catalog[f.dataset.id],
        swap = db.catalog.find((item) => item.order === Number(d.order));
      if (!d.name.trim() || !d.description.trim() || !swap) return;
      swap.order = x.order;
      Object.assign(x, {
        order: Number(d.order),
        description: d.description.trim(),
        name: d.name.trim(),
        edited: true,
        image: d.image,
        english: null,
      });
      record('編輯', x.name);
      popup.close();
      return render();
    }
    if (f.id === 'settings') {
      if (d.name.trim().length < 2 || users.some((u) => u !== me && u.name === d.name.trim()))
        return notify(tr('請更換暱稱'));
      Object.assign(me, { name: d.name.trim(), bio: d.bio, avatar: d.avatar, cover: d.cover });
      prefs.set('language', d.language);
      prefs.set('theme', d.theme);
      document.body.classList.toggle('no-motion', !!d.motion);
      return go({ view: 'mine' });
    }
    if (f.id === 'editor') {
      const a = article(),
        draft = find(me.drafts, q.draft),
        original = q.edit || draft?.original;
      if (a.title.length < 3 || a.body.length < 5) return notify(tr('標題至少三字，內容至少五字'));
      if (!admin && a.category === '官方消息') return;
      const p = original
        ? find(posts, original)
        : { id: db.next++, author: me.id, likes: new Set(), created_at: new Date().toISOString() };
      if (original && !editable(p)) return notify(tr('文章不存在或已隱藏'));
      if (!original) posts.unshift(p);
      Object.assign(p, a, { seed: false, en: null, description: null });
      if (draft) me.drafts = me.drafts.filter((v) => v !== draft);
      delete f.dataset.dirty;
      if (admin) record('發布', 'post #' + p.id);
      return go({ post: p.id });
    }
    if (f.id === 'comment') {
      const p = find(posts, q.post);
      if (!visible(p) || !d.body.trim()) return;
      const commentId = db.next++;
      comments.push({
        id: commentId,
        post: p.id,
        body: d.body.trim(),
        author: me.id,
        created_at: new Date().toISOString(),
        reply: reply?.author,
      });
      unsent.delete(me.id + ':' + p.id);
      inform(reply?.author ?? p.author, reply ? '回覆' : '留言', p.id, commentId);
      reply = null;
    }
    if (f.id === 'report') {
      if (!d.reason.trim()) return;
      reports.unshift({
        id: db.next++,
        type: f.dataset.type,
        target: +f.dataset.id,
        author: me.id,
        status: 'pending',
        reason: d.reason.trim(),
      });
      popup.close();
      notify(tr('檢舉已送出'));
    }
    render();
  });
  document.addEventListener('xingxu-preference', event => {
    if (event.detail === 'theme') updateThemeButton();
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', updateThemeButton);
  window.addEventListener('popstate', () => {
    previewImage = '';
    reply = null;
    render();
  });
  render();
})();
