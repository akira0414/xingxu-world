(()=>{
 const $=selector=>document.querySelector(selector),esc=window.escapeHTML;
 const params=new URLSearchParams(location.search),categories=['攻略','討論','玩家創作','活動','官方消息'];
 const categoryLayouts={官方消息:'news',攻略:'guides',討論:'discussions',玩家創作:'gallery',活動:'events'};
 const state={user:null,category:categories.includes(params.get('category'))?params.get('category'):'all',world:['sky','night'].includes(params.get('world'))?params.get('world'):'all',view:'all',q:params.get('q')||'',sort:'latest',page:1,pages:1,detail:null,pending:null,report:null,request:0};
 const drafts=new Map();let detailRequest=0;
 const worlds={sky:'雲境之間',night:'夜航紀事',all:'不限世界'};
 const date=value=>new Date(value).toLocaleDateString(document.documentElement.lang,{timeZone:'Asia/Taipei',month:'2-digit',day:'2-digit'});
 const postTitle=post=>post.seed?t(post.title):post.title;
 const postBody=post=>post.seed&&document.documentElement.lang==='en'?(window.xingxuEnglishSeed[post.title]||post.body):post.body;
 const postJSON=(path,data={})=>api(path,{method:'POST',body:JSON.stringify(data)});
 async function busy(button,action){if(button?.disabled)return;if(button)button.disabled=true;try{await action()}finally{if(button)button.disabled=false}}
 function needUser(action){if(window.XINGXU_DEMO?.readOnly){notify(window.demoMessage);return false}if(state.user)return true;state.pending=action||null;openDialog('auth-dialog');return false}
 function updateUser(){
  $('[data-auth-trigger]').hidden=!!state.user;$('[data-user-area]').hidden=!state.user;
  document.querySelectorAll('[data-user-name]').forEach(el=>el.textContent=state.user?.nickname||'');
  $('[data-profile]').textContent=state.user?.nickname.slice(0,1)||'';
  $('#mobile-admin').hidden=$('#admin-link').hidden=state.user?.role!=='admin';
  $('[data-welcome-title]').textContent=state.user?t('嗨，{name}。').replace('{name}',()=>state.user.nickname):t('嗨，未來的旅人。');
  const welcome=$('.welcome-card [data-auth-trigger]');welcome.textContent=t(state.user?'分享今天的新靈感':'登入，開啟你的旅程');
  const official=$('#compose-form select[name=category] option[value="官方消息"]');
  if(['admin','editor'].includes(state.user?.role)&&!official){const option=document.createElement('option');option.value='官方消息';option.textContent=t('官方消息');$('#compose-form select[name=category]').append(option)}else if(!['admin','editor'].includes(state.user?.role))official?.remove();else if(official)official.textContent=t('官方消息');
 }
 function author(nickname,role,seed=false){return `<span class="avatar ${role==='member'?'member':''}" aria-hidden="true">${esc(nickname.slice(0,1))}</span><span>${esc(seed?t(nickname):nickname)}</span>${role==='editor'?'<span class="official-badge">'+t('官方')+'</span>':role==='admin'?'<span class="official-badge">'+t('管理員')+'</span>':''}`}
 function card(post){return `<article class="post-card"><button class="post-cover" data-post="${post.id}" aria-label="${esc(t('閱讀：{title}').replace('{title}',()=>postTitle(post)))}"><img src="${esc(post.imageUrl || ('assets/'+post.image+'.png'))}" alt="${esc(t(worlds[post.world]))} · ${t('世界概念美術')}" loading="lazy"><span class="cover-category">${esc(t(post.category))}</span><span class="cover-ai">AI CONCEPT ART</span></button><div class="post-card-body"><div class="post-author">${author(post.nickname,post.role,post.seed)}</div><h2><button class="post-title-button" data-post="${post.id}">${esc(postTitle(post))}</button></h2><p class="post-excerpt">${esc(postBody(post).slice(0,150))}</p><span class="post-world"># ${esc(t(worlds[post.world]))}</span><div class="post-footer"><button class="${post.liked?'active':''}" data-react="like" data-id="${post.id}" aria-label="${t(post.liked?'取消喜歡':'喜歡')}" aria-pressed="${post.liked}"><span aria-hidden="true">${window.icon('heart')}</span>${post.likes}</button><button data-post="${post.id}" aria-label="${t('閱讀留言')}"><span aria-hidden="true">${window.icon('comment')}</span>${post.comments}</button><time datetime="${esc(post.created_at)}">${date(post.created_at)}</time><button class="bookmark-button ${post.bookmarked?'active':''}" data-react="bookmark" data-id="${post.id}" aria-label="${t(post.bookmarked?'取消收藏':'收藏')}" aria-pressed="${post.bookmarked}"><span aria-hidden="true">${window.icon('bookmark')}</span></button></div></div></article>`}
 function syncFilters(){
  document.querySelectorAll('[data-category]').forEach(b=>b.classList.toggle('active',b.dataset.category===state.category&&state.view==='all'));
  document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===state.view));
  document.querySelectorAll('[data-world-filter]').forEach(b=>{const active=b.dataset.worldFilter===state.world;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});
  document.querySelectorAll('[data-sort]').forEach(b=>{const active=b.dataset.sort===state.sort;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});
  const labels=[];if(state.category!=='all')labels.push(t(state.category));if(state.view!=='all')labels.push(t(state.view==='mine'?'我的貼文':'我的收藏'));if(state.q)labels.push(t('搜尋「{query}」').replace('{query}',()=>state.q));
  $('#active-filter').hidden=!labels.length;$('#active-filter>span').textContent=labels.join(' · ');
  const url=new URL(location.href);for(const key of ['category','world','q']){const value=state[key];if(value&&value!=='all')url.searchParams.set(key,value);else url.searchParams.delete(key)}history.replaceState({},'',url);
 }
 async function loadFeed(){
  const request=++state.request;syncFilters();
  const grid=$('#post-grid');
  grid.dataset.layout=state.view==='all'&&Object.hasOwn(categoryLayouts,state.category)?categoryLayouts[state.category]:'';
  grid.setAttribute('aria-busy','true');
  try{
   const query=new URLSearchParams({category:state.category,world:state.world,view:state.view,q:state.q,sort:state.sort,page:state.page,lang:document.documentElement.lang});const result=await api('/posts?'+query);if(request!==state.request)return;
   state.pages=result.pages;$('#post-grid').innerHTML=result.posts.length?result.posts.map(card).join(''):'<div class="empty-state"><span>✧</span>'+t('這裡還沒有故事。換個條件，或分享你的第一個想法。')+'</div>';
   $('#result-label').textContent=t('共 {count} 篇故事').replace('{count}',result.total);$('#pagination').innerHTML=result.pages>1?`${state.page>1?'<button data-page="'+(state.page-1)+'">'+t('← 上一頁')+'</button>':''}<span>${state.page} / ${result.pages}</span>${state.page<result.pages?'<button data-page="'+(state.page+1)+'">'+t('下一頁 →')+'</button>':''}`:'';
  }catch(error){if(request!==state.request)return;$('#post-grid').innerHTML='<div class="empty-state"><span>✧</span>'+esc(t(error.message))+'<br><button class="btn-secondary" data-retry>'+t('重新載入')+'</button></div>';$('#result-label').textContent=t('暫時無法取得貼文');$('#pagination').innerHTML=''}finally{if(request===state.request)$('#post-grid').setAttribute('aria-busy','false')}
 }
 async function detail(id){
  const request=++detailRequest;const dialog=$('#post-dialog');
  if(state.detail!==id){$('#post-detail').innerHTML='<div class="empty-state"><span>✧</span>'+t('正在讀取故事…')+'</div>';state.detail=id}
  openDialog('post-dialog');const url=new URL(location.href);url.searchParams.set('post',id);history.replaceState({},'',url);
  try{const {post,comments}=await api('/posts/'+id);if(request!==detailRequest||!dialog.open)return;
   state.openPost=post;
   $('#post-detail').innerHTML=`<img class="post-detail-cover" src="${esc(post.imageUrl || ('assets/'+post.image+'.png'))}" alt="${esc(t(worlds[post.world]))} · ${t('世界概念美術')}"><div class="dialog-content"><p class="overline">${esc(t(post.category))} / ${esc(t(worlds[post.world]))}</p><h2>${esc(postTitle(post))}</h2><div class="detail-meta">${author(post.nickname,post.role,post.seed)}<time datetime="${esc(post.created_at)}">${date(post.created_at)}</time></div><div class="detail-body">${esc(postBody(post))}</div><p class="label-small">${t('封面為原創 AI 概念美術，非遊戲實機畫面。')}</p><div class="detail-actions">${state.user?.id===post.user_id?`<button data-edit>${t("編輯")}</button><button data-remove="posts/${id}">${t("刪除")}</button>`:""}<button class="btn-secondary ${post.liked?'active':''}" data-react="like" data-id="${id}" aria-pressed="${post.liked}">${icon('heart')}<span>${post.likes} ${t('喜歡')}</span></button><button class="btn-secondary ${post.bookmarked?'active':''}" data-react="bookmark" data-id="${id}" aria-pressed="${post.bookmarked}">${icon('bookmark')}<span>${t(post.bookmarked?'已收藏':'收藏')}</span></button><button class="report-button" data-report="post" data-id="${id}">${icon('flag')}<span>${t('檢舉')}</span></button></div><section class="comment-section"><h3>${t('留言與交流')} <span class="label-small">${comments.length}</span></h3><form id="comment-form" class="comment-form"><textarea name="body" aria-label="${t('留言內容')}" required maxlength="2000" placeholder="${t(state.user?'分享你的想法…':'登入後，分享你的想法…')}">${esc(drafts.get(id)||'')}</textarea><button class="btn-primary" type="submit">${t('送出留言')}</button></form><p class="form-error" id="comment-error" role="alert"></p><div>${comments.length?comments.map(c=>`<article class="comment"><div class="comment-top">${author(c.nickname,c.role)}<time datetime="${esc(c.created_at)}">${date(c.created_at)}</time></div><p class="comment-body">${esc(c.body)}</p>${state.user?.id===c.user_id?`<button data-remove="comments/${c.id}">${t("刪除")}</button>`:""}<button class="comment-report" data-report="comment" data-id="${c.id}">${t('檢舉')}</button></article>`).join(''):'<p class="label-small">'+t('還沒有留言，成為第一個分享想法的人。')+'</p>'}</div></section></div>`;
  }catch(error){if(request===detailRequest)$('#post-detail').innerHTML='<div class="empty-state"><span>✧</span>'+esc(t(error.message))+'</div>'}
 }
 $('#post-dialog').addEventListener('close',()=>{detailRequest++;const url=new URL(location.href);url.searchParams.delete('post');history.replaceState({},'',url)});
 async function react(button){const id=Number(button.dataset.id),kind=button.dataset.react;if(!needUser(()=>react(button)))return;await busy(button,async()=>{try{await postJSON('/posts/'+id+'/'+kind);notify(kind==='bookmark'?'收藏狀態已更新':'喜歡狀態已更新');await loadFeed();if($('#post-dialog').open&&state.detail===id)await detail(id)}catch(error){notify(error.message)}})}
 function compose(post){
   if(!needUser(()=>compose()))return;
   const form=$('#compose-form');
   if(post){
    form.dataset.edit=post.id;
    for(const key of ['title','body','world','category','image'])form.elements[key].value=post[key];
   }else if(form.dataset.edit){form.reset();delete form.dataset.edit}
   $('#compose-dialog h2').textContent=t(post?'編輯':'分享一個新想法');
   openDialog('compose-dialog');
 }
 function report(button){if(!needUser(()=>report(button)))return;state.report={targetType:button.dataset.report,targetId:Number(button.dataset.id)};$('#report-form').reset();$('#report-error').textContent='';openDialog('report-dialog')}
 document.addEventListener('click',event=>{
  const target=event.target.closest('button');if(!target)return;
  if(target.matches('[data-edit]'))compose(state.openPost);
  if(target.dataset.remove&&confirm(t('確定刪除？')))busy(target,async()=>{
   try{
    await api('/'+target.dataset.remove,{method:'DELETE'});
    if(target.dataset.remove.startsWith('posts/'))$('#post-dialog').close();
    else await detail(state.detail);
    await loadFeed();
   }catch(e){notify(e.message)}
  });
  if(target.matches('[data-post]'))detail(Number(target.dataset.post));
  if(target.matches('[data-react]'))react(target);
  if(target.matches('[data-compose]'))compose();
  if(target.matches('[data-auth-trigger]')){if(window.XINGXU_DEMO?.readOnly)notify(window.demoMessage);else if(state.user)compose();else{state.pending=null;openDialog('auth-dialog')}}
  if(target.matches('[data-report]'))report(target);
  if(target.matches('[data-category]')){state.category=target.dataset.category;state.view='all';state.page=1;loadFeed()}
  if(target.matches('[data-view]')){const apply=()=>{state.view=target.dataset.view;state.category='all';state.page=1;loadFeed()};if(needUser(apply))apply()}
  if(target.matches('[data-world-filter]')){state.world=target.dataset.worldFilter;state.page=1;loadFeed()}
  if(target.matches('[data-sort]')){state.sort=target.dataset.sort;state.page=1;loadFeed()}
  if(target.matches('[data-keyword]')){state.q=target.dataset.keyword;$('#feed-search').value=state.q;state.page=1;loadFeed()}
  if(target.matches('[data-page]')){state.page=Number(target.dataset.page);loadFeed();$('#feed').scrollIntoView({behavior:'smooth',block:'start'})}
  if(target.matches('[data-retry]'))loadFeed();
  if(target.matches('[data-profile]')){state.view='mine';state.category='all';state.page=1;loadFeed()}
 });
 $('#clear-filters').addEventListener('click',()=>{state.category='all';state.view='all';state.q='';state.world='all';state.page=1;$('#feed-search').value='';loadFeed()});
 $('#feed-search').value=state.q;$('#search-form').addEventListener('submit',event=>{event.preventDefault();state.q=$('#feed-search').value.trim();state.page=1;loadFeed()});$('#feed-search').addEventListener('search',()=>{if(!$('#feed-search').value){state.q='';state.page=1;loadFeed()}});
 createAuthController(async user=>{state.user=user;updateUser();notify(t('歡迎，{name}！').replace('{name}',()=>user.nickname));await loadFeed();if($('#post-dialog').open&&state.detail)await detail(state.detail);const next=state.pending;state.pending=null;if(next)next()});
 $('[data-logout]').addEventListener('click',event=>busy(event.currentTarget,async()=>{try{await postJSON('/logout');state.user=null;state.view='all';updateUser();await loadFeed();if($('#post-dialog').open&&state.detail)await detail(state.detail);notify('已登出星序')}catch(error){notify(error.message)}}));
 $('#compose-form').addEventListener('submit',event=>{event.preventDefault();const form=event.target;busy(form.querySelector('[type=submit]'),async()=>{try{const result=await api(form.dataset.edit?'/posts/'+form.dataset.edit:'/posts',{method:form.dataset.edit?'PATCH':'POST',body:JSON.stringify(Object.fromEntries(new FormData(form)))});delete form.dataset.edit;$('#compose-dialog').close();form.reset();$('#compose-error').textContent='';state.view='all';state.category='all';state.q='';state.world='all';state.sort='latest';state.page=1;$('#feed-search').value='';await loadFeed();detail(result.id);notify('你的新故事已發布！')}catch(error){$('#compose-error').textContent=t(error.message)}})});
 $('#post-detail').addEventListener('input',event=>{if(event.target.matches('#comment-form textarea'))drafts.set(state.detail,event.target.value)});
 $('#post-detail').addEventListener('submit',event=>{if(event.target.id!=='comment-form')return;event.preventDefault();const form=event.target,id=state.detail;const action=()=>busy(form.querySelector('button'),async()=>{try{await postJSON('/posts/'+id+'/comments',{body:form.elements.body.value});drafts.delete(id);await detail(id);await loadFeed();notify('留言已送出')}catch(error){const errorEl=$('#comment-error');if(errorEl)errorEl.textContent=t(error.message)}});if(needUser(action))action()});
 $('#report-form').addEventListener('submit',event=>{event.preventDefault();const form=event.target;busy(form.querySelector('[type=submit]'),async()=>{try{const values=Object.fromEntries(new FormData(form));await postJSON('/reports',{...state.report,reason:values.reason+(values.details?'：'+values.details:'')});$('#report-dialog').close();notify('檢舉已送交管理員，謝謝你的協助。')}catch(error){$('#report-error').textContent=t(error.message)}})});
 document.addEventListener('xingxu-preference',event=>{if(event.detail!=='language')return;updateUser();loadFeed();if($('#post-dialog').open&&state.detail)detail(state.detail)});
 (async()=>{try{const result=await api('/me');state.user=result.user}catch(error){notify(error.message)}updateUser();await loadFeed();const post=Number(params.get('post'));if(Number.isSafeInteger(post)&&post>0)detail(post)})();
})();
