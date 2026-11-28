// Лёгкие анимации: при изменении текста подсказок, разбора, списка ходов и обучения элемент «подпрыгивает».
(function(){
'use strict';
const WATCH=['#hint','#mini','#goal','#gr','#alt','#op','#tr','#lmsg','#recap','#sum','#st','#depth','#evt','#eng','#skinfo','#lvinfo','#lines'];
const last=new WeakMap();
function pulse(el){if(!el||!el.isConnected)return;const now=Date.now();if(last.get(el)&&now-last.get(el)<120)return;last.set(el,now);
 el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');
 clearTimeout(el._pt);el._pt=setTimeout(()=>el.classList.remove('pop'),400)}
function watch(){const mo=new MutationObserver(list=>{for(const m of list){let t=m.target;if(t.nodeType!==1)t=t.parentElement;if(!t)continue;
 for(const s of WATCH){const el=t.closest(s);if(el&&!(s==='#lines'&&t!==el&&false)){pulse(el);break}}}});
 mo.observe(document.body,{subtree:true,childList:true,characterData:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch);else watch();
})();
