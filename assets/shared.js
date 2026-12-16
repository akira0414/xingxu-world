(()=>{
 const icons = {
  "external": "M13 5h6v6m0-6-9 9m7-1v6H5V7h6",
  "close": "m6 6 12 12M18 6 6 18",
  "menu": "M4 6h16M4 12h16M4 18h16",
  "info": "M12 11v6m0-10h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z",
  "chevrons-down": "m6 8 6 6 6-6m-12 6 6 6 6-6",
  "search": "M20 20l-4-4m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z",
  "home": "m3 10 9-7 9 7v10h-6v-6H9v6H3Z",
  "news": "M5 4h14v16H5zM8 8h8m-8 4h8m-8 4h5",
  "book": "M12 6c-3-2-5-2-9-2v14c4 0 6 0 9 2 3-2 5-2 9-2V4c-4 0-6 0-9 2Zm0 0v14",
  "comment": "M20 11a8 8 0 0 1-8 8H4l2-4a8 8 0 1 1 14-4Z",
  "edit": "m14 6 4 4M4 20l1-5L16 4a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L9 19Z",
  "spark": "m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8Z",
  "bookmark": "M6 4h12v16l-6-4-6 4Z",
  "person": "M15 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM5 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2",
  "logout": "M12 4H5v16h7m-1-8h10m-4-4 4 4-4 4",
  "bell": "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4",
  "flag": "M5 21V4m0 1c4-4 8 3 14 0v10c-6 3-10-4-14 0",
  "sun": "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19",
  "moon": "M20.9 13.3A9 9 0 0 1 10.7 3.1 9 9 0 1 0 20.9 13.3Z",
  "heart": "M12 20 4 12a5 5 0 0 1 8-6 5 5 0 0 1 8 6Z",
  "eye": "M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6Zm12 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
  "eyeOff": "M3 3l18 18M8 7a11 11 0 0 1 4-1c6 0 10 6 10 6a18 18 0 0 1-3 3M6 8a18 18 0 0 0-4 4s4 6 10 6a11 11 0 0 0 4-1",
  "settings": "M4 7h16M4 17h16M10 4v6m4 4v6"
};
 window.icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${icons[name]}"/></svg>`;
 document.querySelectorAll("[data-icon]").forEach(element => element.innerHTML = icon(element.dataset.icon));
 let timer;
 window.notify=(message)=>{const el=document.getElementById('toast');if(!el)return;el.textContent=t(message);el.classList.add('visible');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('visible'),3800)};
 window.escapeHTML=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 window.openDialog=id=>{const el=document.getElementById(id);if(el&&!el.open){el.showModal();document.body.classList.add('modal-open')}};
 document.addEventListener('click',event=>{const opener=event.target.closest('[data-open]');if(opener)openDialog(opener.dataset.open);if(event.target.closest('[data-close]'))event.target.closest('dialog')?.close()});
 document.querySelectorAll('dialog').forEach(dialog=>{dialog.addEventListener('click',event=>{if(event.target===dialog&&dialog.getAttribute('aria-busy')!=='true'){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close()}});dialog.addEventListener('close',()=>{if(!document.querySelector('dialog[open]'))document.body.classList.remove('modal-open')})});
 document.querySelectorAll('[data-menu]').forEach(button=>{const nav=document.getElementById(button.getAttribute('aria-controls'));const close=()=>{button.setAttribute('aria-expanded','false');nav.classList.remove('open')};button.addEventListener('click',()=>{const open=button.getAttribute('aria-expanded')!=='true';button.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open)});nav.addEventListener('click',event=>{if(event.target.closest('a'))close()});document.addEventListener('keydown',event=>{if(event.key==='Escape'&&button.getAttribute('aria-expanded')==='true'){close();button.focus()}})});
 window.api=async(path,options={})=>{if(window.XINGXU_DEMO?.readOnly)return window.demoAPI(path,options);let response;try{response=await fetch('/api'+path,{...options,headers:{'Content-Type':'application/json',...options.headers},credentials:'same-origin'})}catch{throw new Error('請先使用 npm start 啟動本機網站，再重新開啟社群。')}let data;try{data=await response.json()}catch{throw new Error('社群需要透過 Node.js 伺服器開啟，請參閱使用說明。')}if(!response.ok)throw Object.assign(new Error(data.error||'暫時無法完成，請稍後再試。'),{status:response.status});return data};
})();
