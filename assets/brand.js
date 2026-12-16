(()=>{
 const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
 const reduced = motion.matches;
 const scene=document.querySelector('[data-scene]');let current=0,interval;
 const titles=['雲境之間','夜航紀事'],subtitles=['在天空的彼端，尋找世界的回聲。','當城市入眠，星辰才開始訴說故事。'];
 function selectScene(index){current=index;scene.dataset.scene=String(index);document.querySelector('[data-hero-title]').textContent=t(titles[index]);document.querySelector('[data-hero-subtitle]').textContent=t(subtitles[index]);document.querySelector('.hero-coordinate').lastChild.textContent=' 0'+(index+1)+' / 02';document.querySelectorAll('[data-scene-button]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.sceneButton)===index)))}
 function syncPlayback() {
  clearInterval(interval);
  if (!motion.matches && !document.hidden) {
   interval = setInterval(() => selectScene((current + 1) % titles.length), 10000);
  }
 }
 document.querySelectorAll('[data-scene-button]').forEach(button => button.addEventListener('click', () => {
  selectScene(Number(button.dataset.sceneButton));
  syncPlayback();
 }));
 document.addEventListener('visibilitychange', syncPlayback);
 motion.addEventListener('change', syncPlayback);
 syncPlayback();

 const chapterNav = document.querySelector('.section-rail');
 const chapters = Array.from(chapterNav.querySelectorAll('a'), link => ({
  link, section: document.getElementById(link.hash.slice(1))
 }));
 const wrapChapter = index => (index % chapters.length + chapters.length) % chapters.length;
 let currentChapter = -1;
 let atPageEnd = false;
 let drag;
 let suppressClick = false;

 function renderWheel(index, remainder = 0) {
  chapters.forEach(({ link }, chapterIndex) => {
   const offset = wrapChapter(chapterIndex - index + 1) - 1;
   const hidden = atPageEnd && !chapterNav.hasAttribute('data-dragging') && offset < 0;
   link.style.setProperty('--rail-offset', offset + remainder);
   link.dataset.position = hidden ? 'offscreen' : ['previous', 'current', 'next'][offset + 1];
   link.inert = hidden;
   if (offset === 0) link.setAttribute('aria-current', 'location');
   else link.removeAttribute('aria-current');
  });
 }

 function updateChapter() {
  const readingLine = window.innerHeight * .3;
  const reached = chapters.findLastIndex(({ section }) => section.getBoundingClientRect().top <= readingLine);
  const index = Math.max(0, reached);
  const pageEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  if (index === currentChapter && pageEnd === atPageEnd) return;
  currentChapter = index;
  atPageEnd = pageEnd;
  if (!drag) renderWheel(index);
 }
 window.addEventListener('scroll', updateChapter, { passive: true });
 window.addEventListener('resize', updateChapter);
 window.addEventListener('pageshow', updateChapter);
 updateChapter();

 chapterNav.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  suppressClick = false;
  drag = { pointerId: event.pointerId, startY: event.clientY, startChapter: currentChapter, distance: 0 };
 });
 chapterNav.addEventListener('dragstart', event => event.preventDefault());
 window.addEventListener('pointermove', event => {
  if (drag?.pointerId !== event.pointerId) return;
  const distance = event.clientY - drag.startY;
  if (!suppressClick && Math.abs(distance) < 6) return;
  if (!suppressClick) {
   suppressClick = true;
   chapterNav.setPointerCapture(event.pointerId);
   chapterNav.setAttribute('data-dragging', '');
  }
  drag.distance = distance / 52;
  const steps = Math.round(drag.distance);
  renderWheel(wrapChapter(drag.startChapter + steps), steps - drag.distance);
 });
 function finishDrag(event) {
  if (drag?.pointerId !== event.pointerId) return;
  const index = wrapChapter(drag.startChapter + Math.round(drag.distance));
  drag = undefined;
  chapterNav.removeAttribute('data-dragging');
  if (event.type === 'pointerup' && suppressClick && index !== currentChapter) {
   renderWheel(index);
   const destination = chapters[index];
   if (location.hash !== destination.link.hash) history.pushState(null, '', destination.link.hash);
   destination.section.scrollIntoView();
  } else {
   renderWheel(currentChapter);
   // A tap immediately after a touch drag may not produce a native click.
   if (event.type === 'pointerup' && event.pointerType === 'touch' && !suppressClick) {
    const link = event.target.closest('a');
    if (link && chapterNav.contains(link)) {
     suppressClick = true;
     link.click();
    }
   }
  }
 }
 window.addEventListener('pointerup', finishDrag);
 window.addEventListener('pointercancel', finishDrag);
 chapterNav.addEventListener('lostpointercapture', event => {
  if (event.target === chapterNav) finishDrag(event);
 });
 chapterNav.addEventListener('click', event => {
  if (!suppressClick || event.detail === 0) return;
  event.preventDefault();
  suppressClick = false;
 }, true);
 if(!reduced&&window.matchMedia('(pointer:fine)').matches){document.querySelector('.brand-hero').addEventListener('pointermove',event=>{scene.style.setProperty('--px',((event.clientX/window.innerWidth-.5)*-12)+'px');scene.style.setProperty('--py',((event.clientY/window.innerHeight-.5)*-8)+'px')})}
 const characters=[{name:'白璃',role:'星圖師 · 雲境之間',quote:'「每一顆星星，都記得回家的路。」',description:'她收集散落在雲海中的星光，將未曾有人抵達的遠方，一筆一筆畫進地圖。',image:'character.webp',alt:'銀髮星圖師，手持發光星盤與白綠色披風',world:'sky'},{name:'墨舟',role:'夜航者 · 夜航紀事',quote:'「天亮之前，讓我再帶你走一段。」',description:'他穿梭於沉睡的城市與星河之間，用一枚古老星盤，尋找失落在月光中的航線。',image:'mozhou.webp',alt:'月下天文城市中的深藍披風夜航者',world:'night'}];
 let characterIndex=0;
 function showCharacter(index){characterIndex=index;const c=characters[index];document.querySelector('[data-bio]').href='atlas.html?character='+c.world;document.querySelector('[data-character-index]').textContent=t('旅人檔案 / 00'+(index+1));for(const key of ['name','role','quote','description'])document.querySelector('[data-character-'+key+']').textContent=t(c[key]);const image=document.getElementById('character-image');image.src='assets/'+c.image;image.srcset='assets/'+c.image.replace('.webp','-sm.webp')+' 720w, assets/'+c.image+' 1536w';image.alt=t(c.alt);image.style.objectPosition=index===0?'62% center':'30% center';document.querySelector('[data-character-link]').href='community.html?world='+c.world;document.querySelectorAll('[data-character]').forEach(b=>{const active=Number(b.dataset.character)===index;b.setAttribute('aria-pressed',String(active));b.classList.toggle('active',active)})}
 document.querySelectorAll('[data-character]').forEach(button=>button.addEventListener('click',()=>showCharacter(Number(button.dataset.character))));
 const worlds={sky:{title:'雲境之間',image:'hero.webp',description:'一個建立在漂浮群島與星環上的奇幻世界。你將跟隨旅人的足跡，探索雲海中的古老文明。現階段聚焦世界觀、角色與視覺概念。'},night:{title:'夜航紀事',image:'city.webp',description:'一座與星辰共同運行的空中城市。當月光照亮天文塔，夜航者循著星盤，在沉睡的街道中尋找失落的記憶。現階段為場景與敘事概念。'}};
 let selectedWorld='sky';
 function showWorld(key){selectedWorld=key;document.querySelector('[data-atlas]').href='atlas.html?world='+key;const w=worlds[key];document.querySelector('[data-world-title]').textContent=t(w.title);document.querySelector('[data-world-description]').textContent=t(w.description);document.querySelector('[data-world-image]').src='assets/'+w.image;document.querySelector('[data-world-image]').alt=t('世界概念美術');document.querySelector('[data-world-link]').href='community.html?world='+key}
 document.querySelectorAll('[data-world]').forEach(button=>button.addEventListener('click',()=>{showWorld(button.dataset.world);openDialog('world-dialog')}));
 document.querySelector('[data-download]').addEventListener('click',()=>{document.getElementById('world-dialog').close();openDialog('download-dialog')});
 const film=document.querySelector('[data-film]'),pause=document.querySelector('[data-film-pause]');if(reduced){film.classList.add('paused');pause.setAttribute('aria-pressed','true');pause.textContent=t('播放動畫 ▶')}pause.addEventListener('click',()=>{const paused=film.classList.toggle('paused');pause.setAttribute('aria-pressed',String(paused));pause.textContent=t(paused?'播放動畫 ▶':'暫停動畫 Ⅱ')});
 if(location.hash==='#film')openDialog('film-dialog');
 let news=[];
 const works=document.querySelector('#works');
 function displayWorks(){
   const demo=window.XINGXU_DEMO;
   const store=createTrial(stories);
   const highlights=store.posts.filter(p=>p.featured).slice(0,3);
   works.innerHTML=highlights.map(p=>'<a href="'+(demo?'community':'trial')+'.html?post='+p.id+'"><img loading="lazy" src="assets/'+p.image+'.webp" alt="">'+escapeHTML(document.documentElement.lang==='en'?(p.en||t(p.title)):p.title)+' · '+escapeHTML(store.users[p.author].name)+'</a>').join('');
 }
 displayWorks();
 function renderNews(){if(!news.length)return;const esc=escapeHTML;document.querySelector('.news-grid').innerHTML=news.slice(0,3).map(post=>`<a class="news-card" href="community.html?post=${post.id}" target="_blank" rel="noopener" title="${t('在新分頁開啟')}"><div class="news-image"><img src="assets/${post.image}.webp" alt="${t('世界概念美術')}" loading="lazy"><span>${t('官方消息')}</span></div><p><time datetime="${esc(post.created_at)}">${new Date(post.created_at).toLocaleDateString(document.documentElement.lang,{timeZone:'Asia/Taipei'}).replaceAll('/','.')}</time><span>${t('概念展示')}</span></p><h3>${esc(post.seed?t(post.title):post.title)}</h3><span data-icon="external" aria-hidden="true">${icon('external')}</span></a>`).join('')}
 if(location.protocol!=='file:')api('/posts?category='+encodeURIComponent('官方消息')).then(({posts})=>{news=posts;renderNews()}).catch(()=>{});
 document.addEventListener('xingxu-preference',event=>{
  if(event.detail!=='language')return;
  displayWorks();selectScene(current);syncPlayback();showCharacter(characterIndex);showWorld(selectedWorld);renderNews();
  pause.textContent=t(film.classList.contains('paused')?'播放動畫 ▶':'暫停動畫 Ⅱ');
 });
 if(document.documentElement.lang==='en'){showCharacter(0);showWorld('sky')}
})();
