(() => {
  const db = createTrial(stories),
    q = new URLSearchParams(location.search);
  const main = document.querySelector('main'),
    viewer = document.querySelector('#viewer');
  const night = (q.get('character') || q.get('world')) === 'night',
    character = q.has('character');
  const key = night ? 'night' : 'sky',
    other = night ? 'sky' : 'night',
    route = character ? 'character' : 'world';
  const art = ['hero', 'city', 'character', 'mozhou', ...db.places.map((_, i) => 'art' + i)];
  const nightIds = [1, 3, 5, 9, 11, 13, 14],
    people = [2, 3, 10, 11];
  const en = () => xingxuPreferences.language === 'en',
    l = (zh, english) => (en() ? english : zh);
  const name = (i) =>
    i < 4 ? t(['雲境之間', '夜航紀事', '白璃', '墨舟'][i]) : db.places[i - 4][en() ? 2 : 0];
  const about = {
    faq: [
      '常見問題',
      'FAQ',
      '可以下載遊戲嗎？星序是概念作品集，尚無遊戲或安裝檔。互動試用免註冊，重新整理會還原範例資料。',
      'Can I download a game? This is a concept portfolio. There is no game download. Try the community without an account. Reload to reset.',
    ],
    rules: [
      '社群約定',
      'Community guidelines',
      '尊重他人，不發布騷擾、廣告或私人資訊。引用素材請附來源，AI 創作請標示。可從文章與留言送出檢舉。',
      'Respect others. No harassment, spam or personal information. Credit sources, label AI work, and report issues on posts or comments.',
    ],
    terms: [
      '使用條款',
      'Terms',
      '作品集展示說明｜請僅使用有權分享的素材。試用內容只存在目前分頁，不會公開發表。正式服務條款尚待確認。',
      'Portfolio preview. Share only authorized work. Trial content stays in this document. Production terms are pending.',
    ],
    privacy: [
      '隱私說明',
      'Privacy',
      '試用版僅在本頁記憶體處理輸入與選取的圖片。語言和外觀偏好會保留在瀏覽器。本機會員版另以 SQLite 儲存帳號及貼文，驗證信件會交由設定的寄信服務處理。',
      'Trial content stays in page memory. Your browser remembers display preferences. Local accounts and posts use SQLite. Verification emails use the configured mail service.',
    ],
    contact: [
      '聯絡我們',
      'Contact',
      '網站問題與功能建議可至專案的 GitHub Issues 提出。請勿公開帳號資料。',
      'Use the project issue tracker for feedback. Never post account information.',
    ],
  };
  let ids = [],
    current = 0;
  function gallery() {
    return (
      '<div class="triptych">' +
      ids
        .map(
          (i) =>
            `<button data-art="${i}"><img loading="lazy" src="assets/${art[i]}.webp" alt="${name(i)}">${name(i)}　＋</button>`,
        )
        .join('') +
      '</div>'
    );
  }
  function show(i) {
    current = i;
    viewer.querySelector('img').src = 'assets/' + art[i] + '.webp';
    viewer.querySelector('img').alt = name(i);
    viewer.querySelector('strong').textContent = name(i) + '　' + (ids.indexOf(i) + 1) + ' / ' + ids.length;
    openDialog('viewer');
  }
  function draw() {
    document.querySelector('#lang').textContent = l('EN', '繁中');
    const info = q.get('info'),
      tab = q.get('tab');
    document.querySelector('footer').innerHTML = Object.entries(about)
      .map(([id, row]) => `<a href="?info=${id}">${row[en() ? 1 : 0]}</a>`)
      .join('');
    if (Object.hasOwn(about, info)) {
      const row = about[info];
      main.innerHTML = `<small>XINGXU / INFORMATION</small><h1>${row[en() ? 1 : 0]}</h1><p>${row[en() ? 3 : 2]}</p>${info === 'contact' ? '<a href="https://github.com/akira0414/xingxu-world/issues">GitHub Issues ↗</a>' : ''}<a href="trial.html">${t('互動試用')} →</a>`;
    } else if (character || q.has('world')) {
      const id = Number(night) + (character ? 2 : 0);
      ids = art.map((_, i) => i).filter((i) => nightIds.includes(i) === night && i !== id);
      const story = [
        l(
          '星環每移動一格，就有一座島離開原來的位置。白璃從星環花園出發，乘上飛艇，在浮島花市收集一張張沒有人署名的地圖。',
          'With each turn of the ring, an island moves. Baili sets sail from the Ring Garden to collect unsigned maps at the Sky Market.',
        ),
        l(
          '星河穿過城心，連接天文塔和藏書室。每到午夜，墨舟就會沿著倒影航行，把散落水底的記憶送回城裡。',
          'A river of stars joins the observatory to the library. At midnight Mozhou sails through reflections to bring lost memories home.',
        ),
        l(
          '星圖師 ·「每一顆星星，都記得回家的路。」她收藏的第一張地圖來自母親，邊角藏著墨舟留下的一組座標。她想知道，雲海之外是否也有一座相同的花園。',
          'Cartographer · “Every star remembers the way home.” A coordinate from Mozhou hides in a corner of her mother’s map. Could there be another garden beyond the clouds?',
        ),
        l(
          '夜航者 ·「天亮之前，讓我再帶你走一段。」墨舟沿著白璃的航圖穿行群星。那張圖沒有標出終點，只有一條反覆出現的銀線，通往一座在水下亮燈的塔。',
          'Night navigator · “Before dawn, let me guide you a little farther.” Baili’s chart shows no destination, just a recurring silver line to a tower lit beneath the water.',
        ),
      ][id];
      main.innerHTML = `<section class="folio"><img src="assets/${art[id]}.webp" alt="${name(id)}"><div><small>${character ? 'VOYAGER' : 'WORLD'} / 0${1 + Number(night)}</small><h1>${name(id)}</h1><p>${story}</p><a href="?${character ? 'world' : 'character'}=${key}">${name(character ? id - 2 : id + 2)} ↗</a>　<a href="?${route}=${other}">${name(id + (night ? -1 : 1))} →</a></div></section>
   <div class="links"><a href="community.html?world=${key}">${t('星序社群')} →</a><a href="community.html?world=${key}&category=官方消息">${t('官方消息')}</a><a href="community.html?world=${key}&category=玩家創作">${t('玩家創作')}</a></div>${gallery()}`;
    } else {
      ids = art
        .map((_, i) => i)
        .filter((i) =>
          tab === 'characters' ? people.includes(i) : tab === 'scenes' ? !people.includes(i) : true,
        );
      main.innerHTML = `<small>ORIGINAL CONCEPT ART　 /　 XINGXU</small><h1>${t('影音與美術')}</h1><div class="links"><a href="atlas.html"${tab !== 'scenes' && tab !== 'characters' ? ' aria-current="page"' : ''}>${l('全部', 'All')}</a><a href="?tab=scenes"${tab === 'scenes' ? ' aria-current="page"' : ''}>${l('場景', 'Scenes')}</a><a href="?tab=characters"${tab === 'characters' ? ' aria-current="page"' : ''}>${t('角色圖鑑')}</a><a href="index.html#film">▶ ${l('概念影像', 'Concept film')}</a></div>${gallery()}`;
    }
    document.title = main.querySelector('h1').textContent + ' · XINGXU';
    main.insertAdjacentHTML(
      'beforeend',
      '<small>AI CONCEPT ART · ' + l('概念展示，非遊戲實機', 'Concept only, not gameplay') + '</small>',
    );
  }
  main.addEventListener('click', (e) => {
    const b = e.target.closest('[data-art]');
    if (b) show(+b.dataset.art);
  });
  const move = (n) => show(ids[(ids.indexOf(current) + n + ids.length) % ids.length]);
  document.querySelector('#prev').onclick = () => move(-1);
  document.querySelector('#next').onclick = () => move(1);
  viewer.onkeydown = (e) => {
    if (e.key === 'ArrowLeft') move(-1);
    if (e.key === 'ArrowRight') move(1);
  };
  document.querySelector('#lang').onclick = () => {
    xingxuPreferences.set('language', l('en', 'zh-Hant-TW'));
    draw();
  };
  draw();
})();
