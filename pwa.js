// Установка на телефон: регистрация офлайн-кэша и кнопка «Установить»
(function(){'use strict';
 if('serviceWorker' in navigator&&location.protocol!=='file:'){navigator.serviceWorker.register('sw.js').catch(()=>{})}
 const btn=document.getElementById('install'),msg=document.getElementById('installmsg');if(!btn)return;
 const standalone=(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
 let deferred=null;btn.hidden=standalone;
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;btn.hidden=false});
 window.addEventListener('appinstalled',()=>{deferred=null;btn.hidden=true;if(msg)msg.textContent='Готово! ChessPlan открывается с экрана телефона.'});
 btn.onclick=async()=>{
  if(standalone){msg.textContent='Сайт уже установлен на этом устройстве.';return}
  if(deferred){deferred.prompt();const r=await deferred.userChoice;deferred=null;msg.textContent=r.outcome==='accepted'?'Устанавливаю…':'Установка отменена.';return}
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
  msg.textContent=ios?'На iPhone: открой меню «Поделиться» внизу Safari и выбери «На экран «Домой»».':'Открой меню браузера (⋮) и выбери «Установить приложение» или «Добавить на главный экран».'};
})();
