// Офлайн-кэш ChessPlan. При каждом обновлении сайта меняй VERSION (иначе телефон будет брать старые файлы).
const VERSION='chessplan-2026-11-28-r14';
const FILES=['./','index.html','style.css','core.js','engine.js','book-db.js','openings.js','sf-adapter.js','icons.js','app.js','lessons.js','learn.js','anim.js','pwa.js','manifest.json','icon-192.png','icon-512.png','icons/brilliant.png','icons/great.png','icons/best.png','icons/excellent.png','icons/good.png','icons/book.png','icons/inaccuracy.png','icons/mistake.png','icons/miss.png','icons/blunder.png','stockfish-19-lite-single.js','stockfish-19-lite-single.wasm'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return;
 e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{if(res.ok){const copy=res.clone();caches.open(VERSION).then(c=>c.put(r,copy))}return res}).catch(()=>caches.match('index.html'))))});
