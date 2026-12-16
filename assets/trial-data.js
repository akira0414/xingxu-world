// A new store is created per document. No storage, network or account credentials.
function createTrial(seeds, now = Date.now()) {
  const names = [
    '星序觀測站',
    '拾光旅人',
    '星序管理員',
    '月白',
    '風的筆記',
    'Luna',
    '小島繪師',
    '星塵',
    '遠帆',
    'Mori',
    '曉燈',
    '弦月',
  ];
  const users = names.map((name, id) => ({
    id,
    name,
    role: id === 0 ? 'editor' : id === 2 ? 'admin' : 'member',
    avatar: 'art' + id,
    cover: id % 2 ? 'hero' : 'city',
    bio: ['收集風景與路上的故事。', '用畫筆記錄天空的顏色。', '尋找月光下的航線。'][id % 3],
    following: new Set(id === 1 ? [3, 5] : [id === 3 ? 1 : 3]),
    saved: new Set(),
    drafts: [],
    notices: [],
  }));
  const places = [
    [
      '星環花園',
      '穿過拱門時，腳下的雲像浪一樣散開。抬起頭才發現，花園的另一半長在天空裡。',
      'Ring Garden',
      'Through the arch, clouds part like waves. Half the garden grows overhead.',
    ],
    [
      '星河天文塔',
      '水面倒映著兩座塔。只有當午夜的鐘聲響起，倒影中的門才會打開。',
      'River Observatory',
      'At midnight a door opens in the reflection of the tower.',
    ],
    [
      '風車露台',
      '夕陽落在玫瑰上，風車轉過一輪，桌上的信便向東移動一格。',
      'Windmill Terrace',
      'Each turn of the windmill moves a letter one space east.',
    ],
    [
      '蝴蝶與羅盤',
      '藍蝶停在指針上，舊地圖浮出一行小字。原來迷路也能找到新的港口。',
      'Butterfly Compass',
      'A blue butterfly reveals a new port on an old map.',
    ],
    [
      '雲海飛艇',
      '飛艇從雲層底下升起，一整排帆幾乎透明。我把天空的青色留給了帆的暗面。',
      'Cloudship',
      'The sails turn translucent as the airship breaks through the clouds.',
    ],
    [
      '星圖藏書室',
      '書頁上的星座每晚都在移動，管理員只好用一整座天球儀來替書籍編號。',
      'Celestial Library',
      'The librarian needs a whole orrery to index the wandering constellations.',
    ],
    [
      '白璃的遠行',
      '白璃把空白的部分留在地圖中央。她說，下一次回來時，這裡就會有名字了。',
      'Baili’s Journey',
      'Baili leaves the middle of her map blank until she returns.',
    ],
    [
      '墨舟的月光航線',
      '橋上沒有路標。墨舟順著水中的月亮前行，直到星盤的刻線與河道重疊。',
      'Moonlit Passage',
      'Mozhou follows the moon until the dial aligns with the river.',
    ],
    [
      '飛鳥與暮色',
      '鳥群在落日裡一分為二。南邊通往花市，北邊則是只在黃昏出現的島嶼。',
      'Birds at Dusk',
      'The flock splits between the flower market and an island visible only at dusk.',
    ],
    [
      '雪峰星旋',
      '雪線以上聽不見風聲。每隔七分鐘，山頂的星河便向左轉過一小格。',
      'Spiral Summit',
      'Above the snow line the galaxy turns a notch every seven minutes.',
    ],
    [
      '屋頂守夜者',
      '那隻貓每晚坐在煙囪旁。牠第一聲叫喚，就是最後一班船離港的訊號。',
      'Rooftop Watch',
      'The cat’s first call signals the departure of the final boat.',
    ],
    [
      '浮島花市',
      '市場的攤位跟著風向排列。走到底能買到一朵記得昨日天氣的花。',
      'Sky Market',
      'At the far stall you can buy a flower that remembers yesterday’s weather.',
    ],
  ];
  const time = (i) => new Date(now - i * 3600000).toISOString();
  const posts = seeds.map(([title, body, category, world, image], i) => ({
    id: i + 1,
    title,
    body,
    category,
    world,
    image,
    seed: true,
  }));
  for (let i = 0; i < 29; i++) {
    const a = (i * 5 + 1) % 12,
      [name, story, en, desc] = places[a];
    const type = i < 3 ? 0 : i < 5 ? 1 : i < 12 ? 2 : i < 20 ? 3 : 4;
    const category = ['官方消息', '活動', '玩家創作', '討論', '攻略'][type];
    const intro = ['場景手記', '共創提案', '旅途速寫', '故事接龍', '構圖筆記'][type];
    const extra = [
      '這份場景手記記錄了光線如何引導視線，也為旅人下一站的故事留下線索。',
      '示範活動（12/16–12/31）。挑選場景裡的一個細節，畫出旅人眼中的風景。分享作品時請註明素材來源。',
      '我用三種顏色留住這一刻，看看哪些細節只靠明暗也能說清楚。',
      '一位旅人停下腳步，問你是否也看見了同樣的景象。接下來，你會怎麼回答？',
      '先決定畫面的主體，再安排近景、中景與遠景。最後把最亮的色彩留給你希望讀者第一眼看見的地方。',
    ][type];
    posts.push({
      id: i + 8,
      title: intro + '｜' + name,
      body: story + '\n\n' + extra,
      category,
      world: [1, 5, 7, 9, 10].includes(a) ? 'night' : 'sky',
      image: 'art' + a,
      en: ['Field notes', 'Open studio', 'Travel sketch', 'Story prompt', 'Composition'][type] + ' · ' + en,
      description:
        desc +
        '\n\n' +
        [
          'These scene notes show how light guides the eye and hints at the traveler’s next stop.',
          'Demo event (Dec 16–31). Pick a detail from the scene, draw it through a traveler’s eyes, and credit your sources when sharing.',
          'I used three colors to see which details could come through in light and shadow alone.',
          'A traveler stops and asks whether you saw the same thing. What do you say next?',
          'Block out the subject and three planes of depth. Place the brightest color at your focal point.',
        ][type],
    });
  }
  const comments = [],
    reports = [],
    logs = [];
  const replies = [
    '最喜歡遠方的那一道光。',
    '這個場景讓我想到第一次旅行。',
    '想知道故事的下一段！',
    '我也想畫一張夜晚的版本。',
    '謝謝分享，已經收藏了。',
    '如果做成明信片一定很美。',
    '可以再分享配色的過程嗎？',
  ];
  posts.forEach((p, i) => {
    const author = ['官方消息', '活動'].includes(p.category) ? 0 : i === 6 ? 1 : 3 + (i % 9);
    if (i === 0) p.image = 'art0';
    Object.assign(p, {
      author,
      created_at: time(((i * 13) % 36) * 4 + 1),
      likes: new Set(Array.from({ length: ((i * 7) % 10) + 1 }, (_, k) => k + 2)),
      tags: [p.category, p.world === 'night' ? '夜航' : '世界觀'],
      featured: [7, 13, 14, 15, 16, 17].includes(p.id),
      ai: true,
    });
    for (let k = 0; k < 2; k++)
      comments.push({
        id: comments.length + 1,
        post: p.id,
        author: 3 + ((i + k + 2) % 9),
        body: replies[(i * 2 + k) % 7],
        created_at: new Date(Date.parse(p.created_at) + (k + 1) * 60000).toISOString(),
      });
  });
  for (let i = 0; i < 5; i++)
    reports.push({
      id: i + 1,
      author: i + 3,
      type: i % 2 ? 'comment' : 'post',
      target: 14 + i,
      reason: ['重複內容', '疑似廣告', '素材來源不明', '不友善留言', '分類不符'][i],
      status: 'pending',
    });
  for (let i = 0; i < 10; i++)
    logs.push({ date: time(i + 1), action: '審閱', target: 'post #' + (i + 1), actor: 2 });
  users[1].saved.add(3);
  users[1].notices = Array.from({ length: 8 }, (_, i) => {
    const actor = i + 3;
    const action = ['喜歡你的作品', '留言', '追蹤了你', '回覆'][i % 4];
    const comment = action === '留言' || action === '回覆'
      ? comments.find(item => item.author === actor)
      : undefined;
    return { actor, action, post: action === '追蹤了你' ? undefined : comment?.post ?? 7, comment: comment?.id };
  });
  const catalog = ['雲境之間', '夜航紀事', '白璃', '墨舟'].map((name, id) => ({
    id,
    name,
    order: id + 1,
    image: ['hero', 'city', 'character', 'mozhou'][id],
    world: id % 2 ? 'night' : 'sky',
    description: places[[0, 1, 6, 7][id]][1],
    english: places[[0, 1, 6, 7][id]][3],
  }));
  return {
    catalog,
    users,
    posts,
    comments,
    reports,
    logs,
    places,
    role: null,
    next: 100,
    visible: (p) => p && !p.hidden && !p.deleted,
    commentsFor: (id) => comments.filter((c) => c.post === id && !c.hidden && !c.deleted),
  };
}
if (typeof module !== 'undefined') module.exports = createTrial;
