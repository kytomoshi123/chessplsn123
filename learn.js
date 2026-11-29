// Вкладка «Обучение»: уроки, тренажёры дебютов, задачи, эндшпильные упражнения, видение доски.
// Работает поверх доски и движка основного приложения (app.js).
(function(){
'use strict';
// Профиль по почте: локальный, на этом устройстве. Прогресс хранится отдельно для каждого адреса.
const PROFILE=(()=>{try{return JSON.parse(localStorage.getItem('cp-profile'))}catch(e){return null}})();
const SUF=PROFILE&&PROFILE.id?'-'+PROFILE.id:'';
const LS='cp-learn'+SUF,LS2='cp-learn-stats'+SUF;let done={};try{done=JSON.parse(localStorage.getItem(LS))||{}}catch(e){}
let S={xp:0,streak:0,last:'',best:0,ok:0,tot:0,first:0,run:0,mistakes:[],ach:{},vis:0,lines:0,traps:0,own:[],plan:{day:'',ids:[]},planDone:''};
try{S=Object.assign(S,JSON.parse(localStorage.getItem(LS2))||{})}catch(e){}
cleanState();

// ---------- тест уровня: партия против бота, оценка уровня и рекомендации ----------
let T={on:false,cls:[],pl:[],plies:0,last:''};
const LEVEL_BANDS=[[85,'1900+'],[78,'1300–1500'],[70,'1000–1200'],[62,'700–900'],[0,'100–600']];
function startTest(){cur=null;st={};clearT();T={on:true,cls:[],pl:[],plies:0,last:''};setBoard(STD,'w');
 root().innerHTML=`<div class="lhd"><button data-act="back" class="backbtn">← К списку</button><span class="chip">Тест уровня</span></div><h3>Сыграй партию против бота</h3><p class="muted">Ты играешь белыми. По итогам партии сайт оценит твой уровень и подскажет уроки. Обычно это 20–40 ходов.</p><div id="lmsg" class="lmsg"></div><div class="lbtn" id="lbtn"></div>`;
 say('Твой ход.');btns([['testStop','Завершить тест','']])}
function botMove(){if(!T.on||pos.t===me||!leg.length)return;const r=E.analyze(pos,{d:3,ms:160,q:1,margin:0,k:0.004,tier:2,tol:0,pb:0,sms:160,mpv:1,cap:160,sd:3});
 const pk=E.pick(r,{tol:90,pb:0.25,noise:0},{});if(!pk||!pk.m)return;push(pk.m,true);go();if(!leg.length||T.plies>=40)return finishTest();}
function testMove(m){if(!T.on||pos.t!==me)return;const info=analyzeAtA(pos,hist),prev=T.last;
 const c=classify(pos,m,info,true,prev,hist);T.cls.push(c.k);T.pl.push(c.pl);T.last=c.k;push(m,true);T.plies++;go();
 if(!leg.length||T.plies>=40)return finishTest();later(botMove,300)}
function finishTest(){T.on=false;const n=T.cls.length||1,acc=T.pl.length?T.pl.reduce((s,pl)=>s+Math.max(0,Math.min(100,103.1668*Math.exp(-0.04354*pl)-3.1669)),0)/T.pl.length:0;
 const bl=T.cls.filter(k=>k==='blunder').length,mi=T.cls.filter(k=>k==='mistake').length,inacc=T.cls.filter(k=>k==='inaccuracy').length;
 const res=over()||'',win=/Победили белые/.test(res),lose=/Победили чёрные/.test(res);
 const band=(LEVEL_BANDS.find(([min])=>acc>=min)||LEVEL_BANDS[LEVEL_BANDS.length-1])[1];
 const rec=[];const pick=re=>{const i=LESSONS.findIndex(M=>re.test(M.title));if(i>=0&&!rec.includes(i))rec.push(i)};
 pick(/^Чек-лист/);if(bl+mi>=1)pick(/^Тактика/);if(bl+mi>=2)pick(/^Ловушки/);if(bl+mi>=2||T.plies<=12)pick(/^Дебюты/);if(T.plies>=30)pick(/^Эндшпиль/);pick(/^Видение/);
 S.level={date:dayStr(),band,acc:Math.round(acc),blunders:bl,mistakes:mi,result:win?'победа':lose?'поражение':'ничья'};persist();
 const names=rec.slice(0,4).map(i=>`<button data-act="gotoTopic" data-a="${i}" class="go">${LESSONS[i].title}</button>`).join('');
 root().innerHTML=`<div class="lhd"><button data-act="back" class="backbtn">← К списку</button><span class="chip">Результат теста</span></div><h3>Твой уровень: ${band}</h3><div class="stats"><div><b>${Math.round(acc)}%</b><span>точность</span></div><div><b>${bl}</b><span>зевков</span></div><div><b>${mi}</b><span>ошибок</span></div></div><p class="muted">Итог: ${S.level.result}, неточностей: ${inacc}, ходов: ${T.cls.length}.</p><div class="lhd"><b>Что изучить сначала</b></div><div class="lbtn">${names}</div><div class="lbtn"><button data-act="back">К списку обучения</button></div>`}


// ---------- игры: блиц на видение, тактический спринт, угадай ход партии ----------
let BZ={on:false,end:0,score:0,target:-1},SP={on:false,list:[],i:0,start:0,score:0,fails:0},GZ={on:false,it:null,moves:[],n:0,score:0,wrong:0};
const bestRec=(cur,val,better)=>(!cur||better(val,cur))?val:cur;
// Блиц: за 60 секунд найди как можно больше полей
function startBlitz(){cur=null;st={};clearT();BZ={on:true,end:Date.now()+60000,score:0,target:R(64)};setBoard(STD,'w');blank(false);
 root().innerHTML=`<div class="lhd"><button data-act="blitzStop" class="backbtn">← Выйти</button><span class="chip">Блиц на видение</span></div><h3>Найди поле за 60 секунд</h3><p class="muted">Нажимай на доску там, где названо поле. Верно — +1, мимо — −1.</p><div id="lmsg" class="lmsg"></div><div class="lbtn" id="lbtn"></div>`;
 blitzTick()}
function blitzTick(){if(!BZ.on)return;const left=BZ.end-Date.now();if(left<=0)return blitzEnd();
 say('⏱ <b>'+Math.ceil(left/1000)+' с</b> · очки <b>'+BZ.score+'</b> · найди поле <b>'+sqn(BZ.target)+'</b>');later(blitzTick,250)}
function blitzTap(i){if(!BZ.on)return;if(i===BZ.target){BZ.score++;LM.set(i,'ok')}else{BZ.score=Math.max(0,BZ.score-1);LM.set(i,'bad')}draw();
 later(()=>{LM.delete(i);draw()},260);BZ.target=R(64)}
function blitzEnd(){BZ.on=false;S.blitzBest=bestRec(S.blitzBest,BZ.score,(a,b)=>a>b);gain(Math.min(40,BZ.score*2));persist();
 root().innerHTML=`<div class="lhd"><button data-act="back" class="backbtn">← К списку</button><span class="chip">Блиц</span></div><h3>Время вышло!</h3><div class="stats"><div><b>${BZ.score}</b><span>очков</span></div><div><b>${S.blitzBest}</b><span>рекорд</span></div><div><b>${BZ.score*2}</b><span>XP</span></div></div><div class="lbtn"><button data-act="blitz" class="go big">Ещё раз</button></div>`}
// Тактический спринт: 5 задач подряд на время
function startSprint(){cur=null;st={};clearT();const pool=[];LESSONS.forEach(M=>M.items.forEach(x=>{if(x.type==='puzzle'&&x.accept&&x.fen)pool.push(x)}));
 if(pool.length<5){say('Недостаточно задач для спринта.');return}
 const pick=[];while(pick.length<5){const x=pool[R(pool.length)];if(!pick.includes(x))pick.push(x)}
 SP={on:true,list:pick,i:0,start:Date.now(),score:0,fails:0};sprintTask()}
function sprintTask(){const it=SP.list[SP.i];frame(it,`<p>Задача ${SP.i+1} из ${SP.list.length}. Найди лучший ход.</p>`);setBoard(it.fen);st={it,tries:0,over:false};say('Твой ход. Время идёт!');btns([])}
function sprintAfter(it){SP.score++;SP.i++;later(()=>{if(SP.i>=SP.list.length)return sprintEnd();sprintTask()},900)}
function sprintEnd(){SP.on=false;const sec=Math.round((Date.now()-SP.start)/1000);const rec={score:SP.score,sec};
 const better=(a,b)=>a.score>b.score||(a.score===b.score&&a.sec<b.sec);S.sprintBest=bestRec(S.sprintBest,rec,better);gain(SP.score*8);persist();
 root().innerHTML=`<div class="lhd"><button data-act="back" class="backbtn">← К списку</button><span class="chip">Спринт</span></div><h3>Спринт завершён</h3><div class="stats"><div><b>${SP.score}/5</b><span>решено</span></div><div><b>${sec} с</b><span>время</span></div><div><b>${S.sprintBest.score}/5</b><span>рекорд</span></div></div><div class="lbtn"><button data-act="sprint" class="go big">Ещё спринт</button></div>`}
// Угадай ход: ты играешь обе стороны, сравниваешь свой ход с ходом из партии
function startGuess(idx){const gi=LESSONS.findIndex(M=>/Знаменитые/.test(M.title));const G=LESSONS[gi];const it=G&&G.items[idx];if(!it||!it.moves){say('Партия не найдена');return}
 cur={m:gi,i:idx};st={};clearT();GZ={on:true,it,moves:it.moves.split(' '),n:0,score:0,wrong:0};frame(it,'<p>Угадай каждый ход партии: ходи за ту сторону, чей ход. Верный ход засчитывается, после двух ошибок ход показывается.</p>');guessShow();}
function guessShow(){if(!GZ.on)return;setBoard(STD,'w');for(let i=0;i<GZ.n;i++){const m=leg.find(x=>E.uci(x)===GZ.moves[i]);if(!m)break;push(m,true)}draw();
 if(GZ.n>=GZ.moves.length)return guessEnd();GZ.wrong=0;const side=pos.t==='w'?'белые':'чёрные';say('Ход '+(GZ.n+1)+': ходят '+side+'. Твой ход.');btns([['guessHint','Показать ход']])}
function guessMove(m){if(!GZ.on)return;const exp=GZ.moves[GZ.n];if(E.uci(m)===exp){GZ.score++;LM.set(m.t,'ok');draw();later(()=>{LM.delete(m.t);GZ.n++;guessShow()},500);say('✅ Верно: '+E.san(pos,m,leg));}
 else{GZ.wrong++;flash(m.t);if(GZ.wrong>=2)revealGuess();else say('❌ Не тот ход. Попробуй ещё раз.','bad')}}
function revealGuess(){const m=leg.find(x=>E.uci(x)===GZ.moves[GZ.n]);const san=m?E.san(pos,m,leg):GZ.moves[GZ.n];say('Ход партии: <b>'+san+'</b>. Идём дальше.');later(()=>{if(m)push(m,true);GZ.n++;guessShow()},1200)}
function guessEnd(){GZ.on=false;const it=GZ.it;const pct=Math.round(GZ.score/GZ.moves.length*100);if(!done[it.id]){done[it.id]=true;persist()}gain(Math.round(pct/5));
 root().innerHTML=`<div class="lhd"><button data-act="back" class="backbtn">← К списку</button><span class="chip">Угадай ход</span></div><h3>Партия угадана на ${pct}%</h3><div class="stats"><div><b>${GZ.score}</b><span>верных</span></div><div><b>${GZ.moves.length}</b><span>ходов</span></div><div><b>${pct}%</b><span>точность</span></div></div><div class="lbtn"><button data-act="back" class="go big">К списку</button></div>`}

// Тема «Мои ошибки»: позиции из разборов партий, где ты зевнул или ошибся
const OWN_IDX=(()=>{let i=LESSONS.findIndex(M=>M.title==='Мои ошибки');if(i<0){LESSONS.push({title:'Мои ошибки',sub:'Позиции из твоих разборов: найди лучший ход',items:[]});i=LESSONS.length-1}return i})();
const hash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;return h.toString(36)};
function refreshOwn(){LESSONS[OWN_IDX].items=S.own.map(o=>({id:'own'+o.id,type:'puzzle',title:o.label,text:'Здесь ты ошибся. Найди лучший ход.',fen:o.fen,accept:[o.best],explain:'Лучший ход: '+o.bestSan+'. Ты сыграл '+o.san+'.'}))}
function findItem(id){for(let m=0;m<LESSONS.length;m++){const i=LESSONS[m].items.findIndex(x=>x.id===id);if(i>=0)return[m,i]}return null}
function hashId(s){let h=5381;for(let i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;return h.toString(36)}
function saveProfile(email,name){const e=(email||'').trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))return'Введи корректную почту, например name@mail.ru';
 try{const id=hashId(e);
 // прогресс, набранный до регистрации (без профиля), переносится в новый профиль, если там ещё пусто
 if(!localStorage.getItem('cp-learn-stats-'+id)&&localStorage.getItem('cp-learn-stats')){localStorage.setItem('cp-learn-stats-'+id,localStorage.getItem('cp-learn-stats'));if(localStorage.getItem('cp-learn'))localStorage.setItem('cp-learn-'+id,localStorage.getItem('cp-learn'))}
 localStorage.setItem('cp-profile',JSON.stringify({email:e,name:(name||'').trim()||e.split('@')[0],id}));localStorage.setItem('cp-open-learn','1');location.reload()}catch(err){return'Не удалось сохранить: браузер запретил хранение данных'}return''}
function logout(){try{localStorage.removeItem('cp-profile')}catch(e){}location.reload()}
// Приводим сохранённые данные к ожидаемому виду: повреждённые или старые записи не должны ломать обучение
function cleanState(){const arr=x=>Array.isArray(x)?x:[],num=x=>Number.isFinite(+x)?+x:0,obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
 ['xp','streak','best','ok','tot','first','run','vis','lines','traps'].forEach(k=>{S[k]=num(S[k])});
 S.last=typeof S.last==='string'?S.last:'';S.planDone=typeof S.planDone==='string'?S.planDone:'';
 S.mistakes=arr(S.mistakes).filter(x=>typeof x==='string').slice(-40);
 S.own=arr(S.own).filter(o=>o&&typeof o.id==='string'&&typeof o.fen==='string'&&typeof o.best==='string').slice(0,60).map(o=>({...o,label:String(o.label||'Ошибка'),bestSan:String(o.bestSan||o.best),san:String(o.san||'')}));
 S.ach=obj(S.ach);S.blitzBest=num(S.blitzBest);S.sprintBest=(S.sprintBest&&typeof S.sprintBest==='object'&&Number.isFinite(+S.sprintBest.score))?S.sprintBest:null;S.plan=obj(S.plan);S.plan={day:typeof S.plan.day==='string'?S.plan.day:'',ids:arr(S.plan.ids).filter(x=>typeof x==='string')};
 if(S.level&&typeof S.level!=='object')S.level=null;
 if(!done||typeof done!=='object'||Array.isArray(done))done={}}
const persist=()=>{try{localStorage.setItem(LS,JSON.stringify(done));localStorage.setItem(LS2,JSON.stringify(S))}catch(e){}};
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dayStr=()=>ymd(new Date());
function touchDay(){const t=dayStr();if(S.last===t)return;const y=ymd(new Date(Date.now()-864e5));S.streak=S.last===y?S.streak+1:1;S.last=t;S.best=Math.max(S.best||0,S.streak)}
const LEVELS=[[0,'Новичок'],[120,'Ученик'],[300,'Любитель'],[600,'Знаток'],[1000,'Мастер'],[1600,'Гроссмейстер']];
const levelOf=x=>{let r=LEVELS[0];for(const L of LEVELS)if(x>=L[0])r=L;return r};
const nextLevel=x=>LEVELS.find(L=>L[0]>x)||null;
const ACH=[
 ['first','🌱 Первый шаг','Пройди первый урок',()=>doneCount()>=1],
 ['sharp','🎯 Острый глаз','5 задач подряд с первой попытки',()=>S.run>=5],
 ['vision','👁 Зоркий','10 из 10 в тренажёре видения',()=>S.vis>=10],
 ['trap','🪤 Не попадусь','Пройди 3 задания на ловушки и защиту',()=>S.traps>=3],
 ['lines','📚 Теоретик','Пройди 3 дебюта до конца',()=>S.lines>=3],
 ['streak3','🔥 Серия','Занимайся 3 дня подряд',()=>S.streak>=3],
 ['half','⭐ Половина пути','Пройди 25 заданий',()=>doneCount()>=25],
 ['all','🏆 Все темы','Пройди все 50 заданий',()=>doneCount()>=items().length]];
function toast(h){const t=document.createElement('div');t.className='toast';t.innerHTML=h;document.body.appendChild(t);setTimeout(()=>t.remove(),3200)}
function checkAch(){for(const[id,name,,ok]of ACH){if(!S.ach[id]&&ok()){S.ach[id]=dayStr();toast('<b>Достижение!</b> '+name);persist()}}}
function gain(n){const before=levelOf(S.xp)[1];S.xp+=n;const after=levelOf(S.xp)[1];persist();if(after!==before)toast('<b>Новый уровень:</b> '+after+'!');checkAch()}
function markRight(first,it){S.ok++;S.tot++;touchDay();if(first){S.first++;S.run++}else S.run=0;
 if(it.type==='puzzle'||it.type==='avoid'||it.type==='drill')gain(first?15:8);}
function markWrong(it){S.tot++;S.run=0;touchDay();if(it&&!S.mistakes.includes(it.id)){S.mistakes.push(it.id);if(S.mistakes.length>40)S.mistakes.shift()}persist()}
const acc=()=>S.tot?Math.round(S.ok/S.tot*100):0;
function addOwn(e){if(S.own.some(x=>x.fen===e.fen))return;const id=hash(e.fen+e.best);S.own.unshift({id,fen:e.fen,best:e.best,bestSan:e.bestSan,san:e.san,label:e.san+' — '+({blunder:'зевок',mistake:'ошибка',miss:'упущение'}[e.cls]||'ошибка')+' в твоей партии',cls:e.cls});if(S.own.length>60)S.own.length=60;persist();refreshOwn()}
function planItems(){const today=dayStr();if(S.plan.day===today&&S.plan.ids.length)return S.plan.ids;
 const pick=[];const add=id=>{if(id&&!pick.includes(id)&&!done[id]&&pick.length<4)pick.push(id)};
 refreshOwn();LESSONS[OWN_IDX].items.slice(0,2).forEach(x=>add(x.id));
 S.mistakes.slice(-2).forEach(add);
 const weak=LESSONS.map((M,mi)=>({M,mi,d:M.items.filter(x=>done[x.id]).length/Math.max(1,M.items.length)})).filter(x=>x.mi!==OWN_IDX&&x.M.items.length).sort((p,q)=>p.d-q.d);
 for(const {M} of weak){const t=M.items.find(x=>(x.type==='puzzle'||x.type==='avoid'||x.type==='drill')&&!done[x.id]&&!pick.includes(x.id));if(t)add(t.id);if(pick.length>=4)break}
 for(const M of LESSONS){for(const x of M.items){if(pick.length>=4)break;if(x.type==='puzzle')add(x.id)}}
 S.plan={day:today,ids:pick};persist();return pick}
function planHtml(){const ids=planItems(),dn=ids.filter(id=>done[id]).length,today=dayStr();
 if(ids.length&&dn===ids.length&&S.planDone!==today){S.planDone=today;persist();gain(40)}
 const rows=ids.map(id=>{const f=findItem(id);if(!f)return'';const it=LESSONS[f[0]].items[f[1]];return`<button class="planitem ${done[id]?'dn':''}" data-act="openid" data-a="${id}">${tag(it.type)}<span class="lt">${it.title}</span>${done[id]?'<span class="ck">✓</span>':''}</button>`}).join('');
 return`<div class="plan"><div class="lhd"><b>📅 План на сегодня</b><span class="chip">${dn}/${ids.length}</span></div>${rows||'<div class="muted">Все задания на сегодня пройдены. Возвращайся завтра!</div>'}${ids.length&&dn===ids.length?'<div class="muted">🎉 План выполнен!</div>':''}</div>`}
const Lr=globalThis.Learn={active:false};
let cur=null,st={},TM=[];
const root=()=>$('#learn'),later=(f,ms)=>{TM.push(setTimeout(f,ms))},clearT=()=>{TM.forEach(clearTimeout);TM=[]};
const idx0=s=>'abcdefgh'.indexOf(s[0])+(8-s[1])*8;
const sqn=i=>'abcdefgh'[i&7]+(8-(i>>3)),R=n=>Math.floor(Math.random()*n);
// Что усвоено в уроке: явное поле learn, иначе — по типу задания
function learned(it){if(it.learn)return it.learn;
 if(it.type==='line')return 'Ход за ход дебют: '+it.title.replace(/\s*\(.*\)$/,'')+'. Главная мысль: '+it.plan;
 if(it.type==='puzzle'||it.type==='avoid'||it.type==='drill')return it.explain||it.text;
 if(it.type==='game')return 'Разобрали партию «'+it.title+'»: обрати внимание на ключевые жертвы и на то, как атака развивалась по ходам.';
 if(it.type==='vision')return 'Тренировка видения доски: «'+it.title+'». Чем чаще называешь поля и ходы без подсказок, тем быстрее их видишь.';
 if(it.type==='text')return it.title;return ''}
const items=()=>LESSONS.flatMap(M=>M.items),doneCount=()=>items().filter(x=>done[x.id]).length;
const rank=n=>n<5?'Новичок':n<15?'Ученик':n<30?'Любитель':'Сильный любитель';
const say=(h,k)=>{const e=$('#lmsg');if(e){e.innerHTML=h;e.className='lmsg '+(k||'')}};
const clearArrow=()=>{$('#arrow').innerHTML=''};
function flash(sq){LM.set(sq,'bad');draw();later(()=>{LM.delete(sq);draw()},700)}
function setBoard(fen,meSide){reset(fen);me=meSide||pos.t;flip=me==='b';sel=null;LM.clear();clearArrow();draw()}
function blank(fl){reset('4k3/8/8/8/8/8/8/4K3 w - - 0 1');pos.b=Array(64).fill('');leg=[];me='w';flip=!!fl;sel=null;LM.clear();clearArrow();draw()}
// ---------- вспомогательные расчёты ----------
const D8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]],N8=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
function attacks(b,i){const c=b[i],t=c.toLowerCase(),x=i&7,y=i>>3,out=[],add=(nx,ny)=>{if(nx>=0&&nx<8&&ny>=0&&ny<8)out.push(ny*8+nx)};
 if(t==='n')N8.forEach(([a,d])=>add(x+a,y+d));else if(t==='k')D8.forEach(([a,d])=>add(x+a,y+d));
 else if(t==='p'){const d=c===c.toUpperCase()?-1:1;add(x-1,y+d);add(x+1,y+d)}
 else{const d0=t==='b'?4:0,d1=t==='r'?4:8;for(let k=d0;k<d1;k++){let nx=x+D8[k][0],ny=y+D8[k][1];while(nx>=0&&nx<8&&ny>=0&&ny<8){out.push(ny*8+nx);if(b[ny*8+nx])break;nx+=D8[k][0];ny+=D8[k][1]}}}
 return out}
const mate1=s=>E.legal(s).some(m=>{const q=E.apply(s,m);return E.inCheck(q)&&!E.legal(q).length});
function dbPosition(minPly,maxPly){const L=(typeof OPDB!=='undefined'&&OPDB.length)?OPDB:null;for(let t=0;t<60;t++){let u;if(L){u=L[R(L.length)][2].split(' ')}else{u='e2e4 e7e5 g1f3 b8c6 f1c4 g8f6'.split(' ')}if(u.length<minPly)continue;
  let s=E.start();const k=Math.min(u.length,minPly+R(maxPly-minPly+1));let okk=true;for(let i=0;i<k;i++){const m=E.legal(s).find(x=>E.uci(x)===u[i]);if(!m){okk=false;break}s=E.apply(s,m)}if(okk&&E.legal(s).length)return s}
 return E.start()}
// ---------- меню ----------
function setStart(){reset(STD);me='w';flip=false;LM.clear();clearArrow();draw()}
// Категории в начале раздела: каждая ведёт к первой теме с подходящим названием
const CATS=[['📖 Дебюты',/^Дебюты/],['🪤 Ловушки',/^Ловушки/],['⚔️ Тактика',/^Тактика/],['♟ Эндшпиль',/^Эндшпиль/],['👁 Видение',/^Видение/],['📏 Правила',/^Правила/],['✅ Чек-лист',/^Чек-лист/],['🏛 Партии',/^Знаменитые/]];
function catNav(){return'<div class="catnav">'+CATS.map(([name,re])=>{const i=LESSONS.findIndex(M=>re.test(M.title));return i<0?'':`<button data-act="goto" data-a="${i}">${name}</button>`}).filter(Boolean).join('')+'</div>'}
function dailyItem(){const P=items().filter(x=>x.type==='puzzle'),n=P.length;if(!n)return null;const d=Math.floor(Date.now()/864e5);return P[d%n]}
const TL={text:'Урок',puzzle:'Задача',avoid:'Задача',drill:'Тренировка',line:'Дебют',game:'Партия',vision:'Тренажёр'};
const tag=t=>`<span class="tag t-${t}">${TL[t]||'Урок'}</span>`;
function menu(){cur=null;st={};clearT();const total=items().length,dn=doneCount(),lv=levelOf(S.xp),nx=nextLevel(S.xp),pct=nx?Math.round((S.xp-lv[0])/(nx[0]-lv[0])*100):100;
 const ach=ACH.map(([id,name,desc])=>`<span class="ach ${S.ach[id]?'got':''}" title="${desc}">${name}</span>`).join('');
 const dl=dailyItem();
 root().innerHTML=`<div class="profile">${PROFILE?`<div class="lhd"><span>👤 <b>${esc(PROFILE.name)}</b> <span class="muted">${esc(PROFILE.email)}</span></span><button data-act="logout">Выйти</button></div><div class="muted">Прогресс сохраняется для этой почты в этом браузере.</div>`:`<b>Регистрация по почте</b><div class="muted">Введи почту, чтобы прогресс сохранялся отдельно для тебя. Это локальный профиль: он работает на этом устройстве, без пароля. Вход с другого устройства потребует сервера.</div><input id="preg" type="email" placeholder="Почта" class="pin"><input id="pname" placeholder="Имя" class="pin"><div class="lbtn"><button data-act="register" class="go">Сохранить профиль</button></div><div id="perr" class="muted"></div>`}</div><div class="lhd"><b>Обучение</b><span class="chip">${lv[1]}</span></div><div class="lbtn"><button data-act="levelTest" class="go big">🎯 Тест уровня: сыграй с ботом</button></div><div class="games"><button data-act="blitz">⚡ Блиц видения 60 с${S.blitzBest?' · рекорд '+S.blitzBest:''}</button><button data-act="sprint">🏁 Спринт: 5 задач${S.sprintBest?' · рекорд '+S.sprintBest.score+'/5':''}</button><button data-act="guess" data-a="0">❓ Угадай ход: игра века</button></div>${S.level?`<div class="muted">Последний тест (${S.level.date}): уровень ${S.level.band}, точность ${S.level.acc}%</div>`:''}${catNav()}${planHtml()}${S.own.length?`<div class="lbtn"><button data-act="own">🔁 Тренировать мои ошибки (${S.own.length})</button></div>`:''}
 <div class="xpbar"><div style="width:${pct}%"></div></div><div class="muted">${S.xp} XP${nx?' · до «'+nx[1]+'» ещё '+(nx[0]-S.xp):' · максимальный уровень'}</div>
 <div class="stats"><div><b>${dn}/${total}</b><span>пройдено</span></div><div><b>${acc()}%</b><span>точность</span></div><div><b>🔥 ${S.streak}</b><span>дней подряд</span></div></div>
 <div class="lbtn"><button data-act="daily" class="go big">⚡ Задача дня</button>${S.mistakes.length?`<button data-act="mistakes">🔁 Повтори ошибки (${S.mistakes.length})</button>`:''}</div>
 <div class="lprog"><div style="width:${Math.round(dn/total*100)}%"></div></div>
 <div class="achs">${ach}</div>`+
 LESSONS.map((M,mi)=>{if(!M.items.length)return'';const d=M.items.filter(x=>done[x.id]).length,n=M.items.length,p=Math.round(d/n*100);return `<div class="lmod" id="lsec-${mi}"><div class="lmodhd"><div><b>${M.title}</b><div class="muted">${M.sub}</div></div><span class="mcount">${d}/${n}</span></div><div class="mbar"><div style="width:${p}%"></div></div><div class="lgrid">${M.items.map((it,ii)=>`<button class="litem ${done[it.id]?'dn':''}" data-m="${mi}" data-i="${ii}">${tag(it.type)}<span class="lt">${it.title}</span>${done[it.id]?'<span class="ck">✓</span>':''}</button>`).join('')}</div></div>`}).join('');
 setStart()}

function frame(it,extra){const mod=cur?LESSONS[cur.m]:{title:'Игры',items:[it]},n=mod.items.length,k=cur?cur.i+1:1;root().innerHTML=`<div class="lhd"><button data-act="back" class="backbtn">← К списку</button><span class="chip">${mod.title}</span></div><div class="lkind">${tag(it.type)}<span class="muted">${k} из ${n}</span></div><div class="lprog2"><div style="width:${Math.round(k/n*100)}%"></div></div><h3>${it.title}</h3><div class="ltext">${extra||''}</div><div id="lmsg" class="lmsg"></div><div class="lbtn" id="lbtn"></div>`}
function btns(list){$('#lbtn').innerHTML=list.map(([a,t,c])=>`<button data-act="${a}" class="${c||''}">${t}</button>`).join('')}
function open(mi,ii){clearT();cur={m:mi,i:ii};lineStage=nextStage2?2:1;nextStage2=false;const it=LESSONS[mi].items[ii];st={it,tries:0,over:false};LM.clear();clearArrow();
 const T={text:openText,puzzle:openPuzzle,avoid:openPuzzle,drill:openDrill,line:openLine,game:openGame,vision:openVision}[it.type];T(it)}
function summary(it){const prev=it.type==='line'||it.type==='vision'?(($('#lmsg')&&$('#lmsg').innerHTML)||''):it.type==='puzzle'?'✅ Верно!':it.type==='avoid'?'✅ Хороший ход!':'';const L=learned(it);return(prev?prev+'<br>':'')+'<div class="learned"><b>🎓 Чему ты научился:</b> '+L+'</div>'}
function finish(it){if(SP.on){done[it.id]=true;persist();sprintAfter(it);return}const was=!!done[it.id];done[it.id]=true;st.over=true;touchDay();
 if(!was){gain(it.type==='game'?30:it.type==='line'?40:30);}
 if(it.type==='line'&&!was)S.lines++;if(it.type==='avoid'||/^t\d|^r4|^o\d/.test(it.id)&&it.type==='avoid')S.traps++;if(it.type==='avoid')S.traps=S.traps;
 if(it.type==='vision')S.vis=Math.max(S.vis,st.score||0);
 persist();checkAch();const nx=LESSONS[cur.m].items[cur.i+1];say(summary(it),'ok');
 btns([['retry','Ещё раз'],nx?['next','Дальше →','go big']:['back','К списку','go big']])}
// ---------- текст ----------
function openText(it){frame(it,it.body);setStart();done[it.id]=true;persist();const nx=LESSONS[cur.m].items[cur.i+1];say(summary(it),'ok');btns([nx?['next','Дальше →','go big']:['back','К списку','go big']])}
// ---------- задачи на один ход ----------
function openPuzzle(it){frame(it,it.text);setBoard(it.fen);st.tries=0;st.over=false;say('Твой ход ('+(me==='w'?'белые':'чёрные')+').');btns([['hint','Подсказка'],['retry','Заново']])}
function onPuzzle(m){if(st.over)return;const it=st.it,u=E.uci(m),q=E.apply(pos,m);
 if(it.type==='puzzle'){
  if(it.accept.includes(u)){const first=st.tries===0;markRight(first,it);if(it.type==='puzzle'&&S.mistakes.includes(it.id)){S.mistakes=S.mistakes.filter(x=>x!==it.id);persist()}push(m,true);go();clearArrow();say('✅ Верно! '+it.explain+(first?' <b>Без ошибок!</b>':''),'ok');finish(it)}
  else{st.tries++;markWrong(it);flash(m.t);say('❌ Не то. '+(st.tries>=2?'Нажми «Подсказка».':'Подумай: что можно взять, чем сделать шах или создать угрозу?'),'bad')}return}
 // avoid
 let bad='';if(it.kind==='nomate1'&&mate1(q))bad='после этого хода у соперника есть мат в один ход.';
 if(it.kind==='nostalemate'){if(!E.legal(q).length&&!E.inCheck(q))bad='это пат: ничья!';else if(E.legal(q).some(x=>q.b[x.t]))bad='соперник может взять твою фигуру.'}
 if(bad){st.tries++;markWrong(it);flash(m.t);say('❌ Не годится: '+bad,'bad')}
 else{const first=st.tries===0;markRight(first,it);push(m,true);go();say('✅ Хороший ход! '+it.explain,'ok');finish(it)}}
// ---------- упражнения против движка ----------
function openDrill(it){frame(it,it.text);setBoard(it.fen,'w');st.moves=0;st.q0=pos.b.filter(c=>c==='Q').length;st.over=false;say('Играй за белых. Осталось ходов: '+it.maxMoves+'.');btns([['hint','Подсказка'],['retry','Заново']]);if(pos.t!==me)later(oppDrill,500)}
function checkEnd(){const it=st.it;
 if(!leg.length){if(E.inCheck(pos)){if(pos.t!==me){say('✅ Мат! '+it.explain,'ok');finish(it)}else{say('❌ Тебе поставили мат. Попробуй ещё раз.','bad');st.over=true;btns([['retry','Заново']])}}
  else{say('❌ Пат: ничья! Так нельзя: перед ходом проверь, что у короля соперника останется ход.','bad');st.over=true;btns([['retry','Заново']])}return true}
 if(E.insuff(pos)){say('❌ Недостаточно материала для победы.','bad');st.over=true;btns([['retry','Заново']]);return true}
 if(it.goal==='promote'&&pos.b.filter(c=>c==='Q').length>st.q0){say('✅ Пешка превратилась в ферзя! '+it.explain,'ok');finish(it);return true}
 if(st.moves>=it.maxMoves){say('❌ Слишком много ходов. Попробуй найти более прямой путь.','bad');st.over=true;btns([['retry','Заново'],['hint','Подсказка']]);return true}
 say('Играй за белых. Осталось ходов: '+(it.maxMoves-st.moves)+'.');return false}
// Лучший ход для упражнений: Stockfish, если он загрузился, иначе встроенное ядро
async function best(p,ms){if(typeof SF!=='undefined'&&SF.on){try{const L=await SF.analyze(E.toFen(p,0,1),{ms,mpv:1});if(L&&L.length)return L[0].u}catch(e){}}
 const r=E.analyze(p,{d:10,ms,q:1,margin:0,k:0.004,tier:3,tol:0,pb:0,sms:ms,mpv:1,cap:ms,sd:10});return E.uci(r[0].m)}
async function oppDrill(){if(!Lr.active||st.over||pos.t===me||!leg.length)return;const key=st;const u=await best(pos,250);if(!Lr.active||st!==key||st.over||pos.t===me)return;const m=leg.find(x=>E.uci(x)===u)||leg[0];push(m,true);go();checkEnd()}
function onDrill(m){if(st.over||pos.t!==me)return;push(m,true);go();clearArrow();st.moves++;if(checkEnd())return;later(oppDrill,450)}
// ---------- тренажёр дебюта ----------
let lineStage=1,nextStage2=false;
// Ходы линии по порядку, как в учебнике: «1. e4 e5 2. Nf3 …»
function lineSteps(it){let s=E.start(),out=[],n=0;for(const u of it.moves.split(' ')){const L=E.legal(s),m=L.find(x=>E.uci(x)===u);if(!m)break;const san=E.san(s,m,L);out.push((n%2===0?((n>>1)+1)+'. ':'')+san);s=E.apply(s,m);n++}return out}
function openLine(it){const side=it.side==='w'?'белых':'чёрных',steps=lineSteps(it);
 const ordered=steps.map((t,i)=>`<li>${t}</li>`).join('');
 if(lineStage===1)frame(it,`<p>Играй за ${side}. <b>Шаг 1 из 2: с подсказками.</b></p><p><b>Порядок ходов по очереди:</b></p><ol class="lsteps">${ordered}</ol><p><b>План:</b> ${it.plan}</p>`);
 else frame(it,`<p>Играй за ${side}. <b>Шаг 2 из 2: без подсказок и плана.</b> Сыграй линию по памяти. Если не получается, нажми «Заново» и попробуй ещё раз.</p>`);
 setBoard(STD,it.side);st.moves=it.moves.split(' ');st.i=0;st.over=false;st.tries=0;say(lineStage===1?'Твой ход.':'Твой ход. Подсказок нет.');btns(lineStage===1?[['hint','Показать ход'],['retry','Заново']]:[['retry','Заново']]);if(pos.t!==me)later(autoOpp,500)}
function autoOpp(){if(!Lr.active||st.over)return;if(st.i>=st.moves.length)return lineDone();if(pos.t===me)return;const m=leg.find(x=>E.uci(x)===st.moves[st.i]);if(!m)return;push(m,true);st.i++;go();if(st.i>=st.moves.length)return lineDone();if(pos.t!==me)later(autoOpp,350)}
function lineDone(){const it=st.it;clearArrow();
 if(lineStage===1){st.over=true;say('✅ Шаг 1 пройден: ты прошёл линию с подсказками.<br>Теперь повтори её сам, без подсказок и плана.','ok');btns([['stage2','Повтори без подсказок →','go big']]);return}
 lineStage=1;say('✅ Линия пройдена без подсказок! <br><b>Советы:</b> '+it.tips,'ok');finish(it)}
function onLine(m){if(st.over||pos.t!==me)return;const exp=st.moves[st.i],u=E.uci(m);
 if(u===exp){push(m,true);st.i++;st.tries=0;clearArrow();go();if(st.i>=st.moves.length)return lineDone();say('✅ Верно.','ok');later(autoOpp,400)}
 else{st.tries++;flash(m.t);say('❌ Это не ход из теории.'+(st.tries>=2?' Нажми «Показать ход».':''),'bad')}}
// ---------- разбор знаменитых партий ----------
function openGame(it){frame(it,'<p>Листай ходы кнопками и читай комментарии. Это настоящая партия.</p>');st.moves=it.moves.split(' ');st.n=0;showGame(0)}
function showGame(n){st.n=Math.max(0,Math.min(st.moves.length,n));reset(STD);me='w';flip=false;LM.clear();for(let i=0;i<st.n;i++){const m=leg.find(x=>E.uci(x)===st.moves[i]);push(m,true)}draw();
 const c=st.n>0&&st.it.comments[st.n-1];say(st.n===0?'Начальная позиция.':'<b>Ход '+st.n+' из '+st.moves.length+'.</b> '+(c||''),c?'ok':'');
 btns([['gprev','← Назад'],['gnext','Вперёд →','go'],['gauto','▶ Авто']]);if(st.n>=st.moves.length){done[st.it.id]=true;persist()}}
// ---------- видение доски ----------
function openVision(it){frame(it,`<p>${it.text}</p>`);st={it,round:0,score:0,total:it.total,kind:it.kind,over:false,sel:new Set()};nextRound()}
function nextRound(){if(!Lr.active)return;LM.clear();clearArrow();st.sel=new Set();st.answered=false;if(st.round>=st.total)return endVision();st.round++;const k=st.kind,pre=`<b>Раунд ${st.round}/${st.total}</b> · счёт ${st.score}. `;
 if(k==='find'){blank(Math.random()<.5);st.target=R(64);say(pre+'Нажми на поле <b>'+sqn(st.target)+'</b>.');btns([['back','Выйти']])}
 else if(k==='name'){blank(Math.random()<.5);st.target=R(64);LM.set(st.target,'hl');draw();const o=new Set([sqn(st.target)]);while(o.size<4)o.add(sqn(R(64)));const opts=[...o].sort(()=>Math.random()-.5);say(pre+'Как называется подсвеченное поле?');$('#lbtn').innerHTML=opts.map(x=>`<button data-act="ans" data-a="${x}">${x}</button>`).join('')}
 else if(k==='knight'){blank(Math.random()<.5);st.target=R(64);pos.b[st.target]='N';draw();st.goal=new Set(attacks(pos.b,st.target));say(pre+'Отметь все поля, куда прыгнет конь, и нажми «Проверить».');btns([['check','Проверить','go']])}
 else if(k==='attacks'){let s,cands=[];for(let t=0;t<40&&!cands.length;t++){s=dbPosition(8,16);cands=[];for(let i=0;i<64;i++){const c=s.b[i];if(c&&c.toLowerCase()!=='k'&&attacks(s.b,i).length>=2)cands.push(i)}}
  setBoard(E.toFen(s,0,1),'w');st.target=cands[R(cands.length)];LM.set(st.target,'hl2');draw();st.goal=new Set(attacks(pos.b,st.target));say(pre+'Отметь все поля, которые атакует подсвеченная фигура, и нажми «Проверить».');btns([['check','Проверить','go']])}
 else if(k==='check'){let s,chk=[];for(let t=0;t<60&&!chk.length;t++){s=dbPosition(6,14);chk=E.legal(s).filter(m=>E.inCheck(E.apply(s,m)))}
  setBoard(E.toFen(s,0,1));st.done=false;say(pre+'Ходят '+(me==='w'?'белые':'чёрные')+'. Найди любой ход, который ставит шах.');btns([['skip','Пропустить']])}}
function endVision(){S.vis=Math.max(S.vis,st.score||0);const need=Math.ceil(st.total*.8),okk=st.score>=need;blank(false);say((okk?'✅ ':'')+'Результат: <b>'+st.score+' из '+st.total+'</b>. '+(okk?'Тема пройдена!':'Нужно минимум '+need+'. Попробуй ещё раз.'),okk?'ok':'bad');
 if(okk){done[st.it.id]=true;persist();say(summary(st.it),'ok')}const nx=LESSONS[cur.m].items[cur.i+1];btns([['retry','Ещё раз'],nx?['next','Дальше →','go big']:['back','К списку','go big']])}
function answer(good){if(st.answered)return;st.answered=true;if(good)st.score++;later(nextRound,good?600:1100)}
function onSquareV(i){const k=st.kind;if(st.answered)return true;
 if(k==='find'){if(i===st.target){LM.set(i,'ok');say('✅ Верно!','ok');answer(true)}else{LM.set(i,'bad');LM.set(st.target,'ok');say('❌ Это '+sqn(i)+'. Нужное поле показано зелёным.','bad');answer(false)}draw();return true}
 if(k==='knight'||k==='attacks'){if(i===st.target)return true;if(st.sel.has(i)){st.sel.delete(i);LM.delete(i)}else{st.sel.add(i);LM.set(i,'hl')}draw();return true}
 return k==='name'}
function checkSet(){if(st.answered)return;const good=st.goal.size===st.sel.size&&[...st.goal].every(x=>st.sel.has(x));LM.clear();if(st.kind==='attacks')LM.set(st.target,'hl2');
 for(const g of st.goal)LM.set(g,st.sel.has(g)?'ok':'miss');for(const s of st.sel)if(!st.goal.has(s))LM.set(s,'bad');draw();
 say(good?'✅ Всё верно!':'❌ Зелёные поля выбраны верно, красные лишние, синие пропущены.',good?'ok':'bad');answer(good)}
function onCheck(m){if(st.answered)return;const q=E.apply(pos,m);if(E.inCheck(q)){push(m,true);go();say('✅ Шах!','ok');answer(true)}else{flash(m.t);st.tries=(st.tries||0)+1;say('❌ Это не шах. Попробуй ещё или нажми «Пропустить».','bad')}}
// ---------- события ----------
Lr.onUser=m=>{if(GZ.on){guessMove(m);return}if(T.on){testMove(m);return}const it=st.it;if(!it)return;if(it.type==='text'){push(m,true);go();say('🧪 Песочница: можешь поиграть фигурами на доске. Чтобы вернуться к исходной позиции, нажми «Сбросить» или выбери урок заново.');return}if(it.type==='puzzle'||it.type==='avoid')onPuzzle(m);else if(it.type==='drill')onDrill(m);else if(it.type==='line')onLine(m);else if(it.type==='vision'&&st.kind==='check')onCheck(m)};
Lr.onSquare=i=>{if(BZ.on){blitzTap(i);return true}if(GZ.on)return false;const it=st.it;if(!it)return false;if(it.type==='vision')return onSquareV(i);if(it.type==='game'){say('📜 В разборе партии листай ходы кнопками «← Назад» и «Вперёд →».');return true}return false};
function hint(){const it=st.it;if(!it)return;
 if(it.type==='puzzle'){const u=it.accept[0];st.hl=(st.hl||0)+1;
  if(st.hl===1){LM.set(idx0(u.slice(0,2)),'hl');draw();say('💡 Подсказка 1: обрати внимание на подсвеченную фигуру.')}
  else{$('#arrow').innerHTML=arrow(u,'#22c55e',3.2,.9);say('💡 Подсказка 2: лучший ход показан стрелкой.')}}
 else if(it.type==='line'){if(lineStage===2){say('Без подсказок: вспомни план линии.');return}const u=st.moves[st.i];if(u&&pos.t===me){$('#arrow').innerHTML=arrow(u,'#22c55e',3.2,.9);say('Ход из теории показан стрелкой.')}}
 else if(it.type==='drill'&&pos.t===me&&!st.over){const key=st;say('Считаю подсказку…');best(pos,400).then(u=>{if(!Lr.active||st!==key||st.over||pos.t!==me)return;$('#arrow').innerHTML=arrow(u,'#22c55e',3.2,.9);say('Подсказка: лучший ход показан стрелкой.')})}
 else if(it.type==='avoid'){say('Подсказка: '+(it.kind==='nomate1'?'найди ход, который закрывает f7 или отгоняет ферзя.':'проверь, что у чёрного короля остаётся поле для хода.'))}}
function act(a,d){
 if(a==='back')return menu();
 if(a==='blitz')return startBlitz();
 if(a==='blitzStop'){BZ.on=false;return menu()}
 if(a==='sprint')return startSprint();
 if(a==='guess')return startGuess(+d);
 if(a==='guessHint'){const m=leg.find(x=>E.uci(x)===GZ.moves[GZ.n]);if(m){$('#arrow').innerHTML=arrow(GZ.moves[GZ.n],'#22c55e',3.2,.9);say('Подсказка: ход показан стрелкой.')}return}
 if(a==='logout')return logout();
 if(a==='register'){const e=$('#preg')?$('#preg').value:'',n=$('#pname')?$('#pname').value:'';const err=saveProfile(e,n);if(err&&$('#perr'))$('#perr').textContent=err;return}
 if(a==='levelTest')return startTest();
 if(a==='testStop'){T.on=false;return finishTest()}
 if(a==='gotoTopic'){menu();const id=+d;later(()=>{const el=document.getElementById('lsec-'+id);if(el&&el.scrollIntoView)el.scrollIntoView({behavior:'smooth',block:'start'})},60);return}
 if(a==='openid'){const f=findItem(d);if(f)return open(f[0],f[1])}
 if(a==='own'){const n=LESSONS[OWN_IDX].items.length;if(n)return open(OWN_IDX,R(n))}
 if(a==='goto'){const el=document.getElementById('lsec-'+d);if(el&&el.scrollIntoView)el.scrollIntoView({behavior:'smooth',block:'start'});return}
 if(a==='daily'){const it=dailyItem();if(it){const mi=LESSONS.findIndex(M=>M.items.includes(it));open(mi,LESSONS[mi].items.indexOf(it))}return}
 if(a==='mistakes'){const id=S.mistakes[R(S.mistakes.length)];for(let m=0;m<LESSONS.length;m++){const i=LESSONS[m].items.findIndex(x=>x.id===id);if(i>=0)return open(m,i)}return}
 if(a==='next'){const M=LESSONS[cur.m];return cur.i+1<M.items.length?open(cur.m,cur.i+1):menu()}
 if(a==='retry'){nextStage2=lineStage===2;return open(cur.m,cur.i)}
 if(a==='stage2'){nextStage2=true;return open(cur.m,cur.i)}
 if(a==='hint')return hint();
 if(a==='check')return checkSet();
 if(a==='skip'){st.answered=true;later(nextRound,100);return}
 if(a==='ans'){if(st.answered)return;const good=d===sqn(st.target);say(good?'✅ Верно!':'❌ Это поле называется '+sqn(st.target)+'.',good?'ok':'bad');answer(good);return}
 if(a==='gprev')return showGame(st.n-1);if(a==='gnext')return showGame(st.n+1);
 if(a==='gauto'){const step=()=>{if(!Lr.active||st.n>=st.moves.length)return;showGame(st.n+1);later(step,1300)};step()}}
function bind(){const r=root();if(!r||r._b)return;r._b=1;r.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.act)return act(b.dataset.act,b.dataset.a);if(b.dataset.m!==undefined)open(+b.dataset.m,+b.dataset.i)}}
function tabs(){$('#tabPlay').className=Lr.active?'':'on';$('#tabLearn').className=Lr.active?'on':''}
function enter(){if(Lr.active)return;Lr.active=true;document.body.classList.add('learn');['#palT','#palB'].forEach(s=>{const e=document.querySelector(s);if(e)e.style.display='none'});edit=false;bind();tabs();menu()}
function leave(){if(!Lr.active)return;clearT();Lr.active=false;document.body.classList.remove('learn');['#palT','#palB'].forEach(s=>{const e=document.querySelector(s);if(e)e.style.display=''});LM.clear();clearArrow();tabs();if(!restore())reset()}
Lr.act=act;Lr.BZ=()=>BZ;Lr.SP=()=>SP;Lr.GZ=()=>GZ;Lr.startBlitz=startBlitz;Lr.startSprint=startSprint;Lr.startGuess=startGuess;Lr.saveProfile=saveProfile;Lr.ymd=ymd;Lr.doneCount=doneCount;Lr.hashId=hashId;Lr.logout=logout;Lr.startTest=startTest;Lr.finishTest=finishTest;Lr.testOn=()=>T.on;Lr.addOwn=addOwn;Lr.planItems=planItems;Lr.stats=()=>S;Lr.acc=acc;Lr.ach=()=>S.ach;Lr.mark=(ok,it)=>ok?markRight(true,it):markWrong(it);Lr.showGame=showGame;Lr.enter=enter;Lr.leave=leave;Lr.open=open;Lr.menu=menu;Lr.state=()=>st;Lr.attacks=attacks;
const tp=$('#tabPlay'),tl=$('#tabLearn');if(tp)tp.onclick=leave;if(tl)tl.onclick=enter;
try{if(localStorage.getItem('cp-open-learn')){localStorage.removeItem('cp-open-learn');setTimeout(enter,300)}}catch(e){}
})();
