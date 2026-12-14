(()=>{
 if(!window.XINGXU_DEMO?.readOnly)return;
 let cache;
 const message='GitHub Pages 提供唯讀展示；登入、發文與管理功能請下載專案後以 npm start 啟動。';
 window.demoMessage=message;
 window.demoAPI=async(route,options={})=>{
  if((options.method||'GET').toUpperCase()!=='GET')throw Object.assign(new Error(message),{status:405});
  const url=new URL(route,location.href);
  if(url.pathname==='/me')return {user:null};
  if(url.pathname==='/admin')throw Object.assign(new Error(message),{status:403});
  if(!cache)cache=fetch('assets/demo-posts.json').then(response=>{if(!response.ok)throw new Error('展示內容暫時無法載入，請重新整理。');return response.json()});
  const {posts}=await cache;
  if(url.pathname==='/posts'){
   let matches=[...posts];const p=url.searchParams,category=p.get('category'),world=p.get('world'),q=(p.get('q')||'').trim().toLowerCase();
   if(category&&category!=='all')matches=matches.filter(post=>post.category===category);
   if(world&&world!=='all')matches=matches.filter(post=>post.world===world);
   if(q){
    const translated=p.get('lang')==='en'?window.xingxuMatchingEnglishSeeds?.(q)||[]:[];
    matches=matches.filter(post=>(post.title+' '+post.body).toLowerCase().includes(q)||(post.seed&&translated.includes(post.title)));
   }
   if(p.get('sort')==='popular')matches.sort((a,b)=>b.likes-a.likes||b.created_at.localeCompare(a.created_at));
   if(['bookmarks','mine'].includes(p.get('view')))throw new Error(message);
   const page=Math.max(1,Math.floor(Number(p.get('page'))||1));
   return {posts:matches.slice((page-1)*12,page*12),total:matches.length,page,pages:Math.ceil(matches.length/12)};
  }
  const match=url.pathname.match(/^\/posts\/(\d+)$/);
  if(match){const post=posts.find(post=>post.id===Number(match[1]));if(!post)throw Object.assign(new Error('找不到這篇概念貼文。'),{status:404});return {post,comments:[]}}
  throw new Error(message);
 };
 const notice=document.createElement('aside');notice.className='demo-notice';notice.setAttribute('aria-label','展示模式說明');
 const text=document.createElement('span');text.textContent='GitHub Pages 展示版 · 可瀏覽、搜尋與切換世界；會員與發文需在本機執行。';
 const link=document.createElement('a');link.textContent='原始碼與啟動說明';link.target='_blank';link.rel='noopener';link.href='https://github.com/'+window.XINGXU_DEMO.repository+'#快速開始';
 notice.append(text,link);document.body.append(notice);document.body.classList.add('pages-demo');
})();
