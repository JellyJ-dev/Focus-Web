'use strict';
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const phone = $('#phone'), screenEl = $('.screen'), app = $('#app'), overlay = $('#overlay');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp = (v,max=180) => Math.min(max,Math.max(1,Math.round(Number(v)||1)));
const paths = {
  lock:'M6 10h12q2 0 2 2v8q0 2-2 2H6q-2 0-2-2v-8q0-2 2-2M7.5 10V7a4.5 4.5 0 0 1 9 0v3M12 15v2',
  gear:'M10 2h4l.6 2.5 2 .9 2.3-1.3 2.5 3-1.6 2 .5 2.1L23 12l-.7 3.8-2.7.1-1.2 1.8.5 2.6-3.6 1.7-1.6-2.1h-3.4L8.7 22l-3.6-1.7.5-2.6-1.2-1.8-2.7-.1L1 12l2.7-.8.5-2.1-1.6-2 2.5-3 2.3 1.3 2-.9ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  study:'M12 6Q8 3 2 4.5v15Q7 18 12 21q5-3 10-1.5v-15Q16 3 12 6v15M5 9l4 .7M5 13l4 .7',
  journal:'M5 3h13a2 2 0 0 1 2 2v16H6a3 3 0 0 1-3-3V6q0-3 2-3M3 18q0-3 3-3h14M8 7h7M8 10h5',
  feedback:'M5 4h14q3 0 3 3v9q0 3-3 3h-8l-5 3v-3H5q-3 0-3-3V7q0-3 3-3M7 10h10M7 14h6',
  pen:'M4 16 17 3q1-1 2 0l2 2q1 1 0 2L8 20l-5 1ZM15 5l4 4M12 21h9',
  bell:'M18.5 10c0-8.8-13-8.8-13 0C5.5 16 3 15 3 17q0 1 1 1h16q1 0 1-1c0-2-2.5-1-2.5-7M10 21q2 2 4 0M12 3V2',
  mute:'M3 3l18 18M6 7q-1 2-1 5l-2 5q0 1 2 1h12M10 21q2 2 4 0M10 4q8-2 8 7l1 3',
  mic:'M8 6a4 4 0 0 1 8 0v5a4 4 0 0 1-8 0zM5 10v1a7 7 0 0 0 14 0v-1M12 18v4m-4 0h8',
  arrow:'M3 12h18m-7-7 7 7-7 7', next:'M9 5l7 7-7 7', down:'M6 9l6 6 6-6', up:'M6 15l6-6 6 6',
  both:'M8 9l4-4 4 4m-8 6 4 4 4-4', close:'M6 6l12 12M6 18 18 6', check:'M4 12l5 5L20 6',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  cup:'M3 8h14v5a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6ZM17 9h2a3 3 0 1 1 0 6h-2M6 2v2m4-2v2m4-2v2M2 22h17',
  plus:'M4 12h16M12 4v16', minus:'M4 12h16', back:'M10 5l-7 7 7 7M3 12h12q6 0 6 7',
  book:'M6 3q6-1 12 0v18l-6-4-6 4Z', rhythm:'M2 12h4l3-8 5 16 3-11 2 3h3',
  cards:'M3 6v14h15M7 3h15v13H7Z', share:'M12 14V2m-5 5 5-5 5 5M6 10H3v11h18V10h-3',
  copy:'M7 8h14v14H7zM3 17V3h13', star:'M12 2l3 6.5 7 1-5 5 1.2 7L12 18l-6.2 3.5 1.2-7-5-5 7-1Z',
  room:'M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-2q0-5 7-5t7 5v2M17 3q6 4 0 8m1 4q4 1 4 6',
  external:'M14 3h7v7m0-7L10 14m0-10H4v16h16v-6', trash:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7m4-7v7',
  history:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l4 2', focus:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 12h.01',
  fast:'M3 5l9 7-9 7zm10 0 9 7-9 7z'
};
const icon = (name, size=20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
let prefs = {lang:0,size:16,preview:false,fast:false,defaults:{}};
let entries = [], live = null, tab = 'study', locked = false, modal = '', selected = null, ready = false, persistent = false;
let plan = {name:'',focus:40,rest:5,notify:true}, feedback = {score:0,text:''}, draft = {}, toastId, recordFilter = '', trial;
const t = (zh, ko, en) => [zh,ko,en][prefs.lang];
const locale = () => ['zh-CN','ko-KR','en-US'][prefs.lang];
const min = n => n+t(' 分钟','분',' min');
const clock = stamp => new Date(stamp).toLocaleTimeString(locale(),{hour:'numeric',minute:'2-digit',hour12:false,hourCycle:'h23'});
const date = stamp => new Date(stamp).toLocaleDateString(locale(),{month:'short',day:'numeric',weekday:'short'});
const pad = n => String(n).padStart(2,'0');
const fmt = sec => `${pad(Math.floor(sec/60))}:${pad(sec%60)}`;
const btn = (a,label,c='',attrs='') => `<button type="button" data-action="${a}" class="${c}" ${attrs}>${label}</button>`;
const primary = (a,title,sym='arrow',c='') => btn(a,title+icon(sym,22),'action '+c);
const item = (a,title,sym) => btn(a,icon(sym)+`<span class="grow cut">${title}</span>`+icon('next',16),'item');
const toggle = (a,title,value,sym) => btn(a,`<span class="row">${sym?icon(sym):''}${title}</span><span class="switch"></span>`,'toggle',`role="switch" aria-checked="${value}"`);
const tag = (a,label,on=false) => btn(a,label,'tag'+(on?' on':''),`aria-pressed="${on}"`);
const textArea = (id,placeholder,value='',rows=3) => `<textarea id="${id}" rows="${rows}" maxlength="800" autocomplete="off" spellcheck="false" aria-label="${placeholder}" placeholder="${placeholder}">${esc(value)}</textarea>`;
const closeTitle = () => t('关闭','닫기','Close');
const done = () => t('完成','완료','Done');
const lockTitle = () => t('锁屏','잠금화면','Lock screen');
const settingsTitle = () => t('设置','설정','Settings');
const startLabel = () => t('开始专注','집중 시작','Start focusing');
const restLabel = () => t('开始休息','휴식 시작','Take a break');
const resumeLabel = () => t('继续专注','집중 재개','Resume focus');
const extendLabel = () => t('延长 2 分钟','2분 연장','Add 2 minutes');
const cueLabel = () => t('回来后的第一步','돌아와서 할 일','Your first step back');
const entryName = e => esc(e.name || t('未命名学习','제목 없는 학습','Untitled study'));
const durationName = key => key==='focus'?t('检查间隔','점검 간격','Check-in interval'):t('休息时长','휴식 시간','Break length');
const tabName = a => ({study:t('学习','학습','Study'),journal:t('手记','기록','Journal'),feedback:t('反馈','의견','Feedback')})[a];
const rhythmTitle = () => t('寻找我的节奏','내 리듬 찾기','Find my rhythm');
const cardsTitle = () => t('回忆练习','복습 카드','Recall');
const roomTitle = () => t('自习室','스터디룸','Study room');
const persist = (id,value) => { if(persistent) vault.save(id,value); };
const persistLive = () => persist('current',live);
const saveEntry = e => persist('entry-'+e.id,e);
const savePrefs = () => persist('prefs',prefs);
function toast(message) {
  const node = $('#toast'); node.textContent = message; node.hidden = false;
  clearTimeout(toastId); toastId = setTimeout(()=>node.hidden=true,2500);
}
function layout() {
  const mobile=innerWidth<580, gutter=mobile?12:Math.min(54,innerHeight*.055);
  const height=Math.max(290,innerHeight-gutter-54);
  const scale=Math.min((innerWidth-(mobile?18:58))/430,height/(mobile?774:867),1.06);
  const h=Math.min(900,Math.round(height/scale));
  phone.style.setProperty('--scale',scale);
  phone.style.height=h+'px';
  phone.style.top=((innerHeight-54)/2)+'px';
  $('#controls').style.top=((innerHeight-54+h*scale)/2+10)+'px';
  phone.classList.toggle('compact',h<835);
  phone.style.setProperty('--base',prefs.size+'px');
}
window.addEventListener('resize',layout);
layout();

function header() {
  return `<header><span class="logo">Focus</span><div class="brandrow">${btn('settings',icon('gear',23),'iconbtn',`aria-label="${settingsTitle()}"`)}</div></header>`;
}
function nav() {
  return `<nav><div class="nav">${['study','journal'].map(k=>btn('tab:'+k,icon(k,23)+tabName(k),'',k===tab?'aria-current="page"':'')).join('')}</div></nav>`;
}
function setup() {
  const durations = ['focus','rest'].map(k=>btn('duration:'+k,`<span class="between">${durationName(k)}${icon('both',16)}</span><b>${plan[k]}<span>${t('分钟','분','min')}</span></b>`)).join('');
  return `<main class="setup">
    <div><div class="between"><label class="row tasklabel" for="task">${icon('pen',17)}${t('本次任务','이번에 할 일','Your task')}</label>
    ${btn('recent',t('最近任务','최근 과제','Recent tasks'),'recent plain')}</div>
    <input id="task" type="text" value="${esc(plan.name)}" maxlength="90" autocomplete="off" placeholder="${t('这次想学什么？','어떤 공부를 할까요?','What will you work on?')}" enterkeyhint="done"></div>
    <div class="card duration">${durations}<div class="ratio"><i style="flex:${plan.focus}"></i><i style="flex:${plan.rest}"></i></div></div>
    <div class="options">${toggle('notify',t('轻提醒','조용한 알림','Gentle reminders'),plan.notify,'bell')}
    ${btn('voice',icon('mic')+t('语音设置','음성으로 설정','Set up by voice') ,'plain')}</div>
    ${primary('start',startLabel())}
  </main>`;
}

const speed = () => live?.speed || prefs.fast || 1;
const secondsLeft = () => live?Math.max(0,Math.ceil((live.until-Date.now())*speed()/1000)):plan.focus*60;
const muted = () => live && !live.resting && !live.notify;
const expired = () => live && !muted() && secondsLeft()===0;
const phase = () => !live?t('准备专注','집중 준비','Ready to focus'):live.resting?
  (expired()?t('休息结束','휴식 끝','Break finished'):t('休息中','쉬는 중','On a break')):
  (expired()?t('要休息一下吗？','잠깐 쉴까요?','Time for a break?'):t('专注中','집중 중','Focusing'));
const restMs = (e,now) => e.breaks.reduce((sum,b)=>sum+activeMs(e,b.start,b.end||now),0);
const focusTime = (e,now=Date.now()) => Math.max(0,Math.floor((activeMs(e,e.start,e.end||now)-restMs(e,e.end||now))/1000));
const lastBreak = e => e.breaks.at(-1);
const summary = e => {
  const b=e.breaks.length,r=e.breaks.filter(b=>b.end).length;
  return t(`休息 ${b} 次 · 返回 ${r} 次`,`휴식 ${b}회 · 복귀 ${r}회`,`${b} breaks · ${r} returns`);
};
function activeScreen() {
  const r=live.resting, note=live.cue||live.opening;
  return `<main class="stack active">
    <div><h2 data-phase></h2>${live.name?`<p class="cut sub">${esc(live.name)}</p>`:''}</div>
    <section id="timerCard">
      <div class="between"><strong>${r?t('剩余休息时间','남은 휴식 시간','Break remaining'):muted()?t('学习时长','학습 시간','Study time'):t('距离下次检查','다음 점검까지','Until your check-in')}</strong>
      ${r?`<span class="iconbtn">${icon('cup',20)}</span>`:btn('mute',icon(live.notify?'bell':'mute',19),'iconbtn',`aria-label="${t('切换提醒','알림 전환','Toggle reminders')}"`)}</div>
      <div class="digits" data-timer></div><hr>
      <div class="row sub">${icon(muted()?'mute':'clock',14)}<span data-until></span></div>
    </section>
    ${primary(r?'resume':'break',r?resumeLabel():restLabel(),r?'back':'arrow')}
    ${r?primary('extend',extendLabel(),'plus','secondary'):''}
    <div id="checkin" class="stack tight" hidden>${primary('more',t('继续专注','계속 집중하기','Keep focusing'),'plus','secondary')}
    ${btn('mute',t('关闭检查提醒','점검 알림 끄기','Mute check-ins'),'plain center')}
    ${item('fatigue',t('记录疲劳程度','피로도 기록','Rate fatigue'),'rhythm')}</div>
    ${note?`<div class="card cue"><strong>${iconLabel('book',cueLabel())}</strong><p>${esc(note)}</p>${r?'':btn('clearcue',icon('check',16)+done(),'plain')}</div>`:''}
    ${r?btn('cue',t('休息详情','휴식 상세','Break details')+icon('next',17),'item'):btn('cue',icon('book',17)+`<span class="grow cut">${t('记下回来后的第一步','다시 시작할 메모','Leave a return note')}</span>`+icon('pen',15),'plain')}
    ${room?item('room',roomTitle(),'room'):''}<hr>
    ${btn('end',t('结束本次学习','학습 마치기','End session'),'plain center danger')}
  </main>`;
}
const iconLabel = (name,label) => `<span class="row">${icon(name,17)}${label}</span>`;
function lockScreen() {
  const r = live?.resting;
  return `<div class="locktop">${btn('lock',icon('lock',24),'iconbtn',`aria-label="${t('解锁','잠금 해제','Unlock')}"`)}<div class="date" id="today"></div><div class="locktime"></div></div>
  <div class="stack"><section class="live stack">
    <div class="between"><span class="logo">Focus</span><strong class="row">${icon(r?'cup':'focus',18)}<span data-phase></span></strong></div>
    ${live && prefs.preview && (live.cue||live.opening)?`<p class="cut">${esc(live.cue||live.opening)}</p>`:''}
    <div class="between"><span class="digits" data-timer></span>${btn(!live?'start':r?'resume':'break',!live?startLabel():r?resumeLabel():restLabel(),'tag on')}</div>
    <div class="track"><i></i></div>
    <div class="between"><span class="sub" data-until></span>${r?btn('extend',icon('plus',16)+extendLabel(),'plain'):''}</div>
  </section>
  ${btn('lock',icon('up',18)+t('打开 Focus','Focus 열기','Open Focus'),'unlock')}</div>`;
}
function tick() {
  const now = new Date(), wall = now.getHours()+':'+pad(now.getMinutes());
  $('#now').textContent = wall;
  if(!ready) return;
  if(locked) { $('#today').textContent = date(now); $('.locktime').textContent=wall; }
  const left = secondsLeft(), digits = fmt(muted()?focusTime(live):left);
  const fraction = !live?plan.focus/(plan.focus+plan.rest):muted()?1:Math.min(1,left/live.length);
  const end = live?.until || (Date.now()+plan.focus*60000/speed());
  const until = muted()?t('已暂停检查 · 已用时间','알림 꺼짐','Check-ins muted'):
    live?.resting?t(clock(end)+' 结束',clock(end)+'에 종료','Ends at '+clock(end)):
    t(clock(end)+' 提醒检查',clock(end)+'에 점검','Check-in at '+clock(end));
  $$('[data-phase]').forEach(n=>n.textContent=phase());
  $$('[data-timer]').forEach(n=>{ n.textContent=digits;n.classList.toggle('long',digits.length>5); });
  $$('[data-until]').forEach(n=>n.textContent=until);
  if($('#island span')) $('#island span').textContent=digits;
  if($('#timerCard'))$('#timerCard').hidden=!live.resting && !!expired();
  if($('.track i')) $('.track i').style.width=(live?fraction*100:100)+'%';
  if($('#checkin')) $('#checkin').hidden=live.resting||!expired();
  if(expired() && live.alerted!==live.until) {
    live.alerted=live.until; persistLive();
    if(live.notify) {
      toast(phase());
      if(!document.hidden && !locked && tab!=='study' && !modal) {tab='study'; render();}
    }
  }
}
function render() {
  layout();renderControls();
  document.documentElement.lang=['zh-Hans','ko','en'][prefs.lang];
  document.title='Focus · '+t('专注与休息','집중과 휴식','Study & rest');
  screenEl.classList.toggle('locked',locked);
  $('#power').ariaLabel=$('#island').ariaLabel=locked?t('解锁','잠금 해제','Unlock'):lockTitle();
  $('#island').innerHTML=live?icon(live.resting?'cup':'focus',15)+'<span></span>':'';
  app.innerHTML = locked?lockScreen():header()+(tab==='study'?(live?activeScreen():setup()):journal())+nav();
  tick();
}
function setDeadline(seconds) {
  live.length=seconds;
  live.until=Date.now()+seconds*1000/speed();
}
function start() {
  if(live) return;
  const name = plan.name.trim();
  const previous = entries.find(e=>e.name===name);
  live = {...plan, name, id:crypto.randomUUID(), start:Date.now(),speed:speed(),rates:[{at:Date.now(),rate:speed()}],breaks:[],resting:false,opening:previous?.step||'',cue:'',group:!!room};
  if(trial?.name===name) { live.trial=true; live.before=trial.before; trial=null; }
  setDeadline(live.focus*60);
  tab='study'; changed();
}
function changed() {persistLive(); render(); announce();}
function takeBreak() {
  if(!live||live.resting) return;
  live.resting=true;
  live.breaks.push({start:Date.now(),cue:live.cue,extensions:0});
  setDeadline(live.rest*60);
  changed();
}
function resume() {
  if(!live?.resting) return;
  lastBreak(live).end=Date.now(); live.resting=false;
  live.opening=live.cue; live.cue='';
  setDeadline(live.focus*60); changed();
}
function extend() {
  if(!live?.resting) return;
  lastBreak(live).extensions++;
  live.length+=120;
  live.until=Math.max(Date.now(),live.until)+120000/speed();
  changed();toast(extendLabel()+' · '+fmt(secondsLeft()));
}
function finish() {
  if(!live) return;
  selected = {...live,end:Date.now(),step:live.cue||live.opening||''};
  entries.unshift(selected); saveEntry(selected);
  if(live.trial) Object.assign(plan,live.before);
  live=null;changed();editEntry(true);
}
function applyDefaults(name) {
  const defaults = prefs.defaults['task-'+name];
  if(defaults) Object.assign(plan,defaults);
  else if(trial?.before) Object.assign(plan,trial.before);
}
function reuse(e) {
  plan={name:e.name,focus:e.focus,rest:e.rest,notify:e.notify};
  applyDefaults(e.name); tab='study'; closeSheet();render();
}


// Sheets stay inside the phone. Only the visible sheet handles keyboard focus.
let priorFocus, recognizer;
function sheet(id,title,body,back='close') {
  if(!modal) priorFocus=document.activeElement;
  modal=id; app.inert=true; $('#status').inert=true;
  overlay.hidden=false;
  overlay.innerHTML=`<section class="sheet stack" role="dialog" aria-modal="true" aria-labelledby="sheetTitle">
  <div class="between heading"><h2 id="sheetTitle">${title}</h2>${btn(back,icon(back==='close'?'close':'back',19),'iconbtn',`aria-label="${closeTitle()}"`)}</div>
  ${body}</section>`;
  $('.heading button').focus({preventScroll:true});
}
function closeSheet() {
  if(recognizer) {recognizer.abort();recognizer=null;}
  modal='';overlay.hidden=true;overlay.replaceChildren();
  app.inert=false;$('#status').inert=false;
  priorFocus?.focus({preventScroll:true});
}
function duration(key) {
  draft={key}; const f=key==='focus',v=plan[key];
  sheet('duration',durationName(key),`<div class="row stepper">
  ${btn('decrease',icon('minus',25),'iconbtn','aria-label="−1"')}
  <input id="minutes" class="time-input" type="number" inputmode="numeric" min="1" max="${f?180:60}" aria-label="${durationName(key)}" value="${v}">
  ${btn('increase',icon('plus',25),'iconbtn','aria-label="+1"')}</div>
  <p class="center sub">1 – ${min(f?180:60)}</p>
  <div class="row wrap center">${(f?[1,15,25,40,60]:[1,3,5,10,15]).map(m=>tag('set:'+m,m,v===m)).join('')}</div>
  ${primary('applyDuration',done(),'check')}`);
}
function recent() {
  const names=new Set();
  const list=entries.map((e,i)=>{
    if(names.has(e.name))return '';
    names.add(e.name);
    return btn('reuse:'+i,`<strong class="cut grow">${entryName(e)}</strong><small>${min(e.focus)} / ${min(e.rest)}</small>${icon('next',16)}`,'item');
  }).join('');
  sheet('recent',t('最近任务','최근 과제','Recent tasks'),list||`<p class="sub">${t('完成一次学习后，就能在这里重新选择任务。','학습을 마치면 여기서 다시 선택할 수 있어요.','Your finished sessions will appear here.')}</p>`);
}
function activityChoices(activity) {
  return `<div class="row wrap">${[t('散步','산책','Walk'),t('喝水','물 마시기','Water'),t('拉伸','스트레칭','Stretch')].map((a,i)=>tag('activity:'+i,a,activity===i)).join('')}</div>`;
}
function cueSheet() {
  const b=live.resting?lastBreak(live):null;
  draft={activity:b?.activity};
  sheet('cue',cueLabel(),`${textArea('cue',t('例如，从第三题开始','예) 3번 문제부터 풀기','e.g. Start at problem 3'),live.cue||live.opening)}
  ${micButton('cue')}
  ${b?`<h3>${t('休息时做什么？','휴식 중 할 일','Break activity')}</h3>${activityChoices(b.activity)}
  <label class="between">${t('实际离开时间','실제 휴식 시작','Actual break start')}<input type="time" id="breakStart" style="width:130px" value="${timeInput(b.start)}"></label>`:''}
  ${primary('saveCue',done(),'check')}`);
}
const timeInput = stamp => pad(new Date(stamp).getHours())+':'+pad(new Date(stamp).getMinutes());
function adjustBreak(e,index,field) {
  const b=e.breaks[index];
  if(!field?.value || field.value===timeInput(b.start)) return true;
  const [h,m]=field.value.split(':').map(Number), d=new Date(b.start);
  d.setHours(h,m,0,0);
  if(d.getTime()-b.start>43200000)d.setDate(d.getDate()-1);
  if(b.start-d.getTime()>43200000)d.setDate(d.getDate()+1);
  if(+d<(e.breaks[index-1]?.end||e.start)||+d>(b.end||e.end||Date.now())) {
    toast(t('请选择本次学习内的时间。','학습 중의 시간을 선택하세요.','Choose a time within the session.'));return false;
  }
  if(!e.end) e.until+=Math.sign(+d-b.start)*activeMs(e,Math.min(+d,b.start),Math.max(+d,b.start))/e.speed;
  b.start=+d;return true;
}
function choiceRow(name,labels,value) {
  return `<div class="row wrap" data-choice="${name}">${labels.map((l,i)=>tag('choose:'+name+':'+i,l,value===i)).join('')}</div>`;
}
function fatigue() {
  draft={fatigue:live.fatigue,cause:live.cause};
  sheet('fatigue',t('现在有多累？','얼마나 피곤한가요?','How tired are you?'),
    choiceRow('fatigue',[0,1,2,3,4],draft.fatigue)+`<p class="sub">${t('0 精力充沛 · 4 很累','0 상쾌함 · 4 매우 피곤함','0 Rested · 4 Very tired')}</p>`+
    choiceRow('cause',[t('困倦','졸림','Sleepy'),t('内容难','어려움','Difficult'),t('无聊','지루함','Bored'),t('分心','산만함','Distracted')],draft.cause)+primary('saveFatigue',done(),'check'));
}
function endSheet() {
  sheet('end',t('结束本次学习？','이번 학습을 마칠까요?','End this session?'),
    `<p class="sub">${summary(live)}</p>`+primary('finish',t('结束并保存','종료하고 저장','End and save'),'check')+
    primary('close',live.resting?t('继续休息','계속 쉬기','Keep resting'):resumeLabel(),'back','secondary'));
}
function journal() {
  return `<main class="stack"><h1>${t('学习手记','학습 기록','Study journal')}</h1>
  <input type="search" id="search" autocomplete="off" placeholder="${t('搜索任务、书签或回顾','과제, 메모, 소감 검색','Search tasks and notes')}" value="${esc(recordFilter)}">
  <div class="row wrap">${btn('rhythm',icon('rhythm')+rhythmTitle(),'plain')}${btn('cards',icon('cards')+cardsTitle(),'plain')}</div>
  <div class="stack tight" id="records">${recordList()}</div></main>`;
}
function recordList() {
  const byFilter = e=>[e.name,e.step,e.reflection,e.opening,e.cue,...e.breaks.map(b=>b.cue),e.card?.q,e.card?.a].join(' ').toLowerCase().includes(recordFilter.toLowerCase());
  return entries.map((e,i)=>byFilter(e)?btn('record:'+i,`<span class="between"><small>${date(e.start)} · ${clock(e.start)}</small>${icon('next',16)}</span><h3 class="cut">${entryName(e)}</h3><small>${summary(e)}</small>`,'card stack tight'):'').join('') ||
    `<div class="empty stack">${icon('journal',36)}<p>${entries.length?t('没有匹配的记录','검색 결과가 없어요','No matches'):t('完成学习后，记录会出现在这里。','학습을 마치면 여기에 기록돼요.','Finish a session to see it here.')}</p>${btn('tab:study',tabName('study')+icon('arrow'),'plain')}</div>`;
}
function record() {
  const e=selected;
  sheet('record',entryName(e),`<div class="stack tight">
  <p class="sub">${date(e.start)} · ${clock(e.start)} – ${clock(e.end)}</p><strong>${summary(e)}</strong>
  <p>${t('专注','집중','Focus')} ${fmt(focusTime(e))} · ${t('休息','휴식','Rest')} ${fmt(Math.floor(restMs(e,e.end)/1000))}</p>
  <p>${durationName('focus')} ${min(e.focus)} · ${durationName('rest')} ${min(e.rest)}</p>
  ${e.breaks.map((b,i)=>btn('correct:'+i,`<span class="grow">${clock(b.start)} – ${b.end?clock(b.end):t('未返回','미복귀','No return')} · +${b.extensions*2} min<br><small>${esc(b.cue)}</small></span>${icon('pen',17)}`,'item')).join('')}
  ${[e.step,e.reflection].filter(Boolean).map(txt=>`<p class="note card">${esc(txt)}</p>`).join('')}
  ${item('edit',t('编辑手记','기록 편집','Edit journal'),'pen')}
  ${item('makeCard',t('编辑回忆卡','복습 카드 편집','Edit recall card'),'cards')}
  ${!live?primary('reuseSelected',t('再次学习','다시 학습하기','Study again')):''}
  ${btn('delete',t('删除记录','기록 삭제','Delete entry'),'plain center danger')}</div>`);
}
function editEntry(fresh=false) {
  const e=selected;
  draft={timing:e.timing,experience:e.experience,difficulty:e.difficulty};
  sheet(fresh?'saved':'edit',fresh?t('已保存本次记录','학습을 저장했어요','Session saved'):t('编辑手记','기록 편집','Edit journal'),
    `<div class="sub">${summary(e)}</div>
    <label class="stack tight"><strong>${t('下次的第一步','다음에 할 첫 단계','Next session’s first step')}</strong>${textArea('nextStep',t('例如，对比两张图','예) 두 그래프 비교하기','e.g. Compare the graphs'),e.step,2)}</label>
    <h3>${t('提醒时间合适吗？','알림 시점이 어땠나요?','Check-in timing')}</h3>
    ${choiceRow('timing',[t('太早','너무 이름','Too early'),t('正好','적당함','Just right'),t('太晚','너무 늦음','Too late')],draft.timing)}
    <details class="reflection"><summary>${t('学习感想（选填）','소감 (선택)','Reflection (optional)')}</summary>
    <div class="stack tight" style="margin-top:12px">
    ${choiceRow('experience',[t('很累','피곤함','Tired'),t('很舒服','편안함','Comfortable'),t('已完成','과제 완료','Finished'),t('被打断','외부 방해','Interrupted'),t('休息不够','휴식 부족','Still tired')],draft.experience)}
    ${e.breaks.some(b=>b.end)?`<small>${t('回来有多难？0 容易 · 4 很难','복귀 난이도 0 쉬움 · 4 어려움','Return difficulty · 0 easy to 4 hard')}</small>${choiceRow('difficulty',[0,1,2,3,4],draft.difficulty)}`:''}
    ${textArea('reflection',t('还想记住什么？','더 기억할 내용이 있나요?','Anything to remember?'),e.reflection)}
    ${micButton('reflection')}${btn('interpret',icon('rhythm')+t('根据文字选择感受','글로 소감 분류하기','Match words to feedback'),'plain')}
    </div></details>
    ${e.trial?toggle('keepTrial',t('设为这项任务的默认时长','기본 시간으로 저장','Save as task default'),false):''}
    ${primary('saveEdit',done(),'check')}`,fresh?'close':'record');
}
function makeCard() {
  const e=selected;
  sheet('makeCard',cardsTitle(),`<label class="stack tight">${t('问题','질문','Question')}${textArea('q',t('想复习什么？','무엇을 복습할까요?','What do you want to recall?'),e.card?.q||e.name)}</label>
  <label class="stack tight">${t('答案','답','Answer')}${textArea('a',t('写下要点','핵심 내용','Key points'),e.card?.a||e.reflection||e.step||lastBreak(e)?.cue)}</label>
  ${primary('saveCard',done(),'check')}`,'record');
}
function cards(all=false) {
  const list=entries.filter(e=>e.card).sort((a,b)=>a.card.due-b.card.due);
  selected=list.find(e=>e.card.due<=Date.now())||(all?list[0]:null);
  if(!selected) {
    sheet('cards',cardsTitle(),list.length?`<p>${t('下次复习','다음 복습','Next review')} · ${date(list[0].card.due)} ${clock(list[0].card.due)}</p>${primary('practice',t('提前练习','미리 연습','Practice now'))}`:
      `<p>${t('点开一条学习手记，就能把笔记做成问答卡。','학습 기록에서 메모를 질문과 답으로 만들어 보세요.','Open a journal entry to turn a note into a question and answer.')}</p>${entries.length?primary('newCard',t('用最新手记制卡','최근 기록으로 만들기','Use latest entry'),'cards'):''}`);
    return;
  }
  sheet('cards',cardsTitle(),`<h3>${esc(selected.card.q)}</h3>
    ${btn('reveal',t('查看答案','정답 확인','Reveal answer'),'tag')}
    <div id="answer" hidden class="stack"><p class="card note">${esc(selected.card.a)}</p>
    ${primary('remember',t('记住了','기억했어요','Remembered'),'check')}
    ${primary('again',t('10 分钟后再试','10분 후 다시','Again in 10 min'),'back','secondary')}</div>`);
}
function rhythm(index=0) {
  if(!entries.length) {
    sheet('rhythm',rhythmTitle(),`<p>${t('完成几次相同的任务后，在这里比较专注和休息时间。','같은 과제를 몇 번 마치면 여기에서 집중과 휴식 시간을 비교할 수 있어요.','Complete a few sessions on one task to compare focus and rest times.')}</p>`);return;
  }
  const e=entries[index], names=new Set();
  const same=entries.filter(x=>x.name===e.name && x.focus===e.focus && x.rest===e.rest && x.group===e.group && x.speed===e.speed && ![2,3].includes(x.experience) && Math.floor(new Date(x.start).getHours()/6)===Math.floor(new Date(e.start).getHours()/6));
  const returned=same.flatMap(x=>x.breaks.filter(b=>b.end));
  const avg=same.reduce((sum,x)=>sum+x.breaks.filter(b=>b.end).reduce((s,b)=>s+activeMs(x,b.start,b.end)/60000,0),0)/Math.max(1,returned.length);
  const count=fn=>same.filter(fn).length;
  const late=count(x=>x.timing===2),early=count(x=>x.timing===0);
  const short=count(x=>x.experience===4||x.breaks.some(b=>b.extensions>0));
  let focus=e.focus,rest=e.rest;
  if(same.length>=3) {
    if(short>same.length/2) rest=clamp(rest+2,60);
    else if(late>same.length/2 && !early) focus=clamp(focus-5);
    else if(early>same.length/2 && !late) focus=clamp(focus+5);
  }
  draft={name:e.name,focus,rest,notify:e.notify,before:{focus:e.focus,rest:e.rest}};
  const change=focus!==e.focus||rest!==e.rest;
  sheet('rhythm',rhythmTitle(),`<select id="rhythmTask" aria-label="${rhythmTitle()}">${entries.map((x,i)=>{
    if(names.has(x.name)) return '';names.add(x.name);return `<option value="${i}" ${i===index?'selected':''}>${entryName(x)}</option>`;
  }).join('')}</select>
  <p class="sub">${t('本地分析同一任务、时段和设置的记录，排除已完成或被打断的任务。','같은 과제·시간대·설정의 기록에서 완료나 외부 방해를 제외해 비교해요.','Local comparison of matching tasks, time bands and settings, excluding interruptions and completions.')}</p>
  <div class="card stack tight"><p>${t('可比较记录','비교 가능한 기록','Comparable sessions')} · ${same.length}</p>
  <p>${t('已返回','복귀 횟수','Returns')} · ${returned.length}</p><p>${t('平均休息','평균 휴식','Average break')} · ${returned.length?min(avg.toFixed(1)):'—'}</p></div>
  <h3>${min(focus)} / ${min(rest)}</h3>
  <p>${change?t('根据之前的反馈，试试这个节奏。','이전 소감을 반영한 시간으로 한 번 시도해 보세요.','Try this adjustment based on your feedback.'):t('没有一致的调整信号，建议保持当前设置。','지금은 시간을 그대로 유지해 보세요.','Keep the current times until there’s a consistent pattern.')}</p>
  ${!live?primary('trial',t('试一次','한 번 시도','Try once')):''}`);
}


function feedbackPage() {
  return `<div class="stack">
    <h3>${t('使用 Focus 的体验如何？','Focus 사용 경험은 어땠나요?','How was Focus?')}</h3>
    <div class="row stars center">${[1,2,3,4,5].map(n=>btn('star:'+n,icon('star',32),n<=feedback.score?'filled':'',`aria-label="${n} / 5" aria-pressed="${n===feedback.score}"`)).join('')}</div>
    ${textArea('feedback',t('哪里好用？哪里让你困惑？','좋았던 점이나 불편했던 점을 들려주세요.','What worked well? What was confusing?'),feedback.text,5)}
    <p class="sub">${t('不会自动发送。复制后发给分享者，或粘贴到 GitHub 公开提交。请勿填写个人信息。','자동 전송되지 않아요. 복사해서 공유한 사람에게 보내거나 GitHub에 공개로 남겨주세요. 개인정보는 적지 마세요.','Copy your feedback for the sender or paste it into a public GitHub issue. Nothing is sent automatically. Leave out personal information.')}</p>
    ${primary('copyFeedback',t('复制反馈','의견 복사','Copy feedback'),'copy')}
    ${navigator.share?primary('shareFeedback',t('分享反馈','의견 공유','Share feedback'),'share','secondary'):''}
    <a class="plain center" href="https://github.com/JellyJ-dev/Focus-Web/issues/new" target="_blank" rel="noopener noreferrer">${t('前往 GitHub 公开反馈','GitHub 공개 의견 쓰기','Open a public GitHub issue')}${icon('external',17)}</a>
  </div>`;
}
async function shareFeedback(copy) {
  const text=[feedback.score?'Focus · '+feedback.score+'/5':'',feedback.text.trim()].filter(Boolean).join('\n');
  if(!text) return toast(t('请先评分或填写反馈','별점이나 의견을 남겨 주세요.','Add a rating or comment.'));
  try {
    if(!copy) return await navigator.share({text});
    await navigator.clipboard.writeText(text);toast(t('已复制','복사했어요','Copied'));
  } catch(error) {
    if(error.name!=='AbortError') {
      $('#feedback').focus();$('#feedback').select();toast(t('请手动复制','직접 복사해 주세요.','Select and copy the text.'));
    }
  }
}
function settings() {
  sheet('settings',settingsTitle(),`<div class="card group">
    <label class="between item">语言 · Language<select id="language">${['简体中文','한국어','English'].map((l,i)=>`<option value="${i}" ${prefs.lang===i?'selected':''}>${l}</option>`).join('')}</select></label>
    <label class="between item">${t('文字大小','글자 크기','Text size')}<select id="size">${[14,16,18,20,22].map(s=>`<option value="${s}" ${prefs.size===s?'selected':''}>${s} pt</option>`).join('')}</select></label></div>
    <div class="card group">${toggle('preview',t('在锁定屏幕显示返回提示','잠금화면에 메모 표시','Show note on lock screen'),prefs.preview)}
    ${item('room',roomTitle(),'room')}
    ${item('guidance',t('引导式访问','사용법 유도','Guided Access'),'lock')}</div>
    <div class="card group">${item('feedback',t('体验反馈','사용 의견','Give feedback'),'feedback')}
    ${item('export',t('导出手记统计','기록 통계 내보내기','Export statistics'),'share')}
    ${btn('erase',icon('trash')+t('清除本机手记','이 기기의 기록 삭제','Erase local journal'),'plain danger')}</div>
    <p class="sub">${persistent?t('手记保存在当前浏览器。导出仅包含时长和次数，不含任务名称或笔记。','기록은 이 브라우저에 저장돼요. 시간과 횟수만 내보냅니다.','Records stay in this browser. Exports include durations and counts only.'):t('本次仅在内存中保存，刷新后将丢失。','메모리에서만 작동해 새로고침 시 초기화돼요.','Memory only. Reloading will clear this session.')}</p>
    ${primary('close',done(),'check')}`);
}
function exportStats() {
  const data=entries.map(e=>({focusSeconds:focusTime(e),restSeconds:Math.floor(restMs(e,e.end)/1000),breaks:e.breaks.length,returns:e.breaks.filter(b=>b.end).length,extensions:e.breaks.reduce((n,b)=>n+b.extensions,0)}));
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  link.download='Focus-stats.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
}
const Speech = window.SpeechRecognition||window.webkitSpeechRecognition;
const micButton = id => Speech?btn('listen:'+id,icon('mic')+t('开始听写','받아쓰기 시작','Dictate'),'plain'):'';
function voice() {
  sheet('voice',t('语音设置','음성으로 설정','Set up by voice'),
    `<p class="sub">${Speech?t('点按听写后，浏览器可能会通过语音服务处理录音。也可以直接输入。','받아쓰기는 브라우저 음성 서비스를 사용할 수 있어요. 직접 입력도 가능합니다.','Dictation may use your browser’s speech service. You can also type.'):t('当前浏览器不支持听写，请输入一句话设置时间。','이 브라우저에서는 한 문장으로 직접 입력하세요.','Dictation is unavailable here. Type your plan below.')}</p>
    ${textArea('spoken',t('读书 30 分钟，休息 5 分钟','독서 30분, 휴식 5분','Read for 30 minutes, break for 5 minutes'))}
    ${micButton('spoken')}<div id="transcript"></div>${primary('parse',t('确认时间','시간 확인','Check times'),'check')}`);
}
function listen(id) {
  if(recognizer) {recognizer.stop();return;}
  const r=recognizer=new Speech(),target=$('#'+id);
  r.lang=locale();
  r.onresult=e=>{target.value=e.results[0][0].transcript;target.dispatchEvent(new Event('input',{bubbles:true}));};
  r.onend=()=>{if(recognizer===r){recognizer=null;$('#toast').hidden=true;}};
  r.onerror=()=>{recognizer=null;toast(t('请检查麦克风权限，或直接输入。','마이크 권한을 확인하거나 직접 입력하세요.','Check microphone access or type instead.'));};
  try{ r.start(); toast(t('正在听… 再点一次停止','듣고 있어요. 다시 누르면 멈춰요.','Listening… Tap again to stop.')); }
  catch {recognizer=null;toast(t('请改用文字输入','직접 입력해 주세요.','Type instead.'));}
}
function parseVoice() {
  let text=$('#spoken').value.trim().toLowerCase();
  if(!text) return toast(t('请输入任务或时长','과제나 시간을 입력하세요.','Enter a task or time.'));
  const dict={'one':1,'two':2,'three':3,'five':5,'ten':10,'fifteen':15,'twenty':20,'thirty':30,'forty':40,'fifty':50,'sixty':60};
  text=text.replace(/\b(one|two|three|five|ten|fifteen|twenty|thirty|forty|fifty|sixty)\b/g,w=>dict[w]).replace(/[零一二两三四五六七八九十]+(?=\s*分钟?)/g,s=>{
    const d=c=>'零一二三四五六七八九'.indexOf(c.replace('两','二'));
    if(!s.includes('十'))return d(s);
    const [a,b]=s.split('十');return (a?d(a):1)*10+(b?d(b):0);
  });
  const nums=text.match(/\d+/g)||[],isRest=/休息|休憩|휴식|쉬|break|rest/.test(text);
  draft={...plan};
  if(/和上次一样|上次|지난번|same as last/.test(text)&&entries.length) {
    const {name,focus,rest,notify}=entries[0];draft={name,focus,rest,notify};
  } else {
    if(nums.length>1||!isRest&&nums.length)draft.focus=clamp(nums[0]);
    if(nums.length>1||isRest&&nums.length)draft.rest=clamp(nums.at(-1),60);
    const name=text.split(/\d/)[0].replace(/(focus|专注|学习时长|休息|집중|휴식|break|rest|for|设置|改为|分钟|[,，。 ])+$/gi,'').trim();
    if(name)draft.name=name.slice(0,90);
  }
  $('#transcript').innerHTML=`<div class="card stack tight"><strong>${entryName(draft)}</strong><span>${min(draft.focus)} · ${min(draft.rest)}</span></div>`;
  $('[data-action="parse"]').outerHTML=primary('useVoice',t('应用设置','설정 적용','Apply'),'check');
}
function interpret() {
  const text=$('#reflection').value.toLowerCase();
  const idx=[/疲|累|困|피곤|졸|tired|sleepy/,/舒服|舒适|편안|comfortable/,/完成|结束|완료|끝|finish/,/打断|电话|전화|방해|call|interrupt/,/还累|休息不够|不足|부족|still tired|short break/].findLastIndex(re=>re.test(text));
  if(idx<0) return toast(t('未匹配到关键词，请手动选择。','일치하는 표현이 없어요. 직접 골라 주세요.','No keyword match. Pick an option.'));
  mark('experience',idx);
}
// Same-browser room. Only presence is broadcast, never a task or a note.
let room=null;
const peers=new Map();
const channel='BroadcastChannel' in window?new BroadcastChannel('focus-web-presence'):null;
const peer=crypto.randomUUID();
function announce(kind='state') {
  if(room) channel?.postMessage({room,peer,kind,state:live?(live.resting?1:0):2});
}
if(channel) channel.onmessage=({data})=>{
  if(!room||data?.room!==room||data.peer===peer) return;
  if(data.kind==='leave') peers.delete(data.peer);
  else if([0,1,2].includes(data.state))peers.set(data.peer,{state:data.state,seen:Date.now()});
  if(data.kind==='hello')announce();
  updateRoom();
};
function updateRoom() {
  const counts=[0,0,0,0];
  peers.forEach(({state,seen})=>counts[Date.now()-seen>75000?3:state]++);
  const labels=[t('专注中','집중 중','Focusing'),t('休息中','쉬는 중','Resting'),t('未学习','대기 중','Idle'),t('未连接','연결 끊김','Offline')];
  if($('#peers'))$('#peers').innerHTML=labels.map((l,i)=>`<div class="between">${l}<b>${counts[i]}</b></div>`).join('');
}
function roomSheet() {
  const message=t('体验版仅在同一浏览器的标签页之间同步状态。其他标签页不显示任务或笔记。','체험용 방은 같은 브라우저의 탭끼리만 상태를 공유해요. 과제나 메모는 전송하지 않아요.','This demo syncs status across tabs of this browser only. It never broadcasts tasks or notes.');
  sheet('room',roomTitle(),`<p>${message}</p>`+
    (!channel?`<p>${t('浏览器不支持','지원하지 않는 브라우저','Not supported in this browser')}</p>`:room?
    `<div class="card stack tight" id="peers"></div><a class="action" href="./#room=${room}" target="_blank" rel="noopener noreferrer">${t('打开另一个标签页','다른 탭에서 열기','Open another tab')}${icon('external')}</a>
    ${btn('leave',t('退出自习室','나가기','Leave room'),'plain center danger')}`:
    primary('join',t('创建自习室','스터디룸 만들기','Create room'),'room')),'settings');
  updateRoom();
}
function joinRoom(id) {
  room=id;peers.clear();announce('hello');roomSheet();
}
setInterval(()=>{announce();updateRoom();},15000);
window.addEventListener('pagehide',()=>announce('leave'));


function mark(name,n) {
  draft[name]=n;
  $$('[data-choice="'+name+'"] button').forEach((el,i)=>{
    el.classList.toggle('on',n===i); el.setAttribute('aria-pressed',n===i);
  });
}
function setRate(rate) {
  if(live) {
    const now=Date.now(), left=Math.max(0,live.until-now)*live.speed;
    live.rates.push({at:now,rate});live.speed=rate;
    live.until=now+left/rate;persistLive();
  }
  prefs.fast=rate;renderControls();tick();
}
function activeMs(e,from,to) {
  return e.rates.reduce((sum,{at,rate},i)=>sum+rate*Math.max(0,Math.min(to,e.rates[i+1]?.at??to)-Math.max(from,at)),0);
}
function renderControls() {
  $('#controls').innerHTML=`<div class="rates">${[1,60,180,300].map(rate=>tag('speed:'+rate,rate+'×',speed()===rate)).join('')}</div>
  ${btn('lock',icon('lock',15)+(locked?t('解锁','잠금 해제','Unlock'):lockTitle()),'lockbtn')}`;
}
function switchLock() {
  closeSheet();locked=!locked;
  if(!locked)tab='study';
  render();
}
function changeChoice(group,n) {mark(group,draft[group]===n?null:n);}
function actions(action,arg,v,node) {
  const n=Number(arg);
  switch(action){
    case 'speed': setRate(n);break;
    case 'lock':case 'island':switchLock();break;
    case 'close':closeSheet();break;
    case 'tab':tab=arg;recordFilter='';render();break;
    case 'settings':settings();break;
    case 'preview':prefs.preview=!prefs.preview;savePrefs();settings();break;
    case 'guidance':sheet('guidance',t('引导式访问','사용법 유도','Guided Access'),`<p>${t('网页只能模拟锁屏，无法锁定设备。点击模拟手机的侧边按钮或下方的锁屏按钮即可体验。','웹에서는 잠금화면을 시뮬레이션합니다. 오른쪽 측면이나 아래 잠금화면 버튼으로 체험해 보세요.','The web version simulates the lock screen. Use the side button or the lock screen control below the phone.')}</p>${primary('lock',lockTitle(),'lock')}`,'settings');break;
    case 'feedback':sheet('feedback',t('体验反馈','사용 의견','Feedback'),feedbackPage(),'settings');break;
    case 'star': feedback.score=feedback.score===n?0:n;$$('.stars button').forEach((b,i)=>{b.classList.toggle('filled',i<feedback.score);b.setAttribute('aria-pressed',i+1===feedback.score);});break;
    case 'copyFeedback':case 'shareFeedback':shareFeedback(action==='copyFeedback');break;
    case 'export':exportStats();break;
    case 'erase':sheet('erase',t('清除本机手记？','기록을 모두 지울까요?','Erase this journal?'),primary('eraseYes',t('全部删除','모두 삭제','Delete all'),'trash','danger')+btn('settings',t('取消','취소','Cancel'),'plain center'));break;
    case 'eraseYes':entries.forEach(e=>persist('entry-'+e.id,null));entries=[];prefs.defaults={};savePrefs();plan.name='';trial=null;closeSheet();render();toast(done());break;
    case 'duration':duration(arg);break;
    case 'increase':case 'decrease':case 'set':{
      const field=$('#minutes');
      field.value=clamp(action==='set'?n:Number(field.value)+(action==='increase'?1:-1),Number(field.max));
      field.dispatchEvent(new Event('input',{bubbles:true}));break;
    }
    case 'applyDuration':plan[draft.key]=clamp($('#minutes').value,Number($('#minutes').max));closeSheet();render();break;
    case 'recent':recent();break;
    case 'notify':plan.notify=!plan.notify;render();break;
    case 'voice':voice();break;
    case 'listen':listen(arg);break;
    case 'parse':parseVoice();break;
    case 'useVoice':plan={...draft};closeSheet();render();break;
    case 'start':start();break;
    case 'break':takeBreak();break;
    case 'resume':resume();break;
    case 'extend':extend();break;
    case 'more':setDeadline(600);changed();break;
    case 'mute':live.notify=!live.notify;if(live.notify)setDeadline(live.focus*60);changed();break;
    case 'cue':cueSheet();break;
    case 'clearcue':live.opening='';live.cue='';if(live.resting)lastBreak(live).cue='';changed();break;
    case 'activity':draft.activity=draft.activity===n?null:n;
      $$('[data-action^="activity:"]').forEach((b,i)=>{b.classList.toggle('on',draft.activity===i);b.setAttribute('aria-pressed',draft.activity===i);});break;
    case 'saveCue':{
      if(live.resting&&!adjustBreak(live,live.breaks.length-1,$('#breakStart')))break;
      live.cue=$('#cue').value.trim();live.opening='';
      if(live.resting) Object.assign(lastBreak(live),{cue:live.cue,activity:draft.activity});
      closeSheet();changed();break;
    }
    case 'fatigue':fatigue();break;
    case 'saveFatigue':Object.assign(live,draft);persistLive();closeSheet();toast(done());break;
    case 'end':endSheet();break;
    case 'finish':finish();break;
    case 'reuse':reuse(entries[n]);break;
    case 'reuseSelected':reuse(selected);break;
    case 'record':if(arg!==undefined)selected=entries[n];record();break;
    case 'correct':draft={index:n};sheet('correct',t('实际离开时间','휴식 시작 조정','Actual break start'),`<input id="breakStart" type="time" value="${timeInput(selected.breaks[n].start)}">${primary('saveCorrection',done(),'check')}`,'record');break;
    case 'saveCorrection':if(adjustBreak(selected,draft.index,$('#breakStart'))){saveEntry(selected);render();record();}break;
    case 'edit':editEntry();break;
    case 'choose':changeChoice(arg,Number(v));break;
    case 'keepTrial':draft.keep=!draft.keep;node.setAttribute('aria-checked',!!draft.keep);break;
    case 'interpret':interpret();break;
    case 'saveEdit':{
      selected.step=$('#nextStep').value.trim();selected.reflection=$('#reflection').value.trim();
      if(draft.keep) {
        prefs.defaults['task-'+selected.name]={focus:selected.focus,rest:selected.rest};savePrefs();
        if(plan.name===selected.name)applyDefaults(plan.name);
      }
      Object.assign(selected,{experience:draft.experience,timing:draft.timing,difficulty:draft.difficulty});
      saveEntry(selected);closeSheet();render();toast(done());break;
    }
    case 'delete':sheet('delete',t('删除这条手记？','기록을 삭제할까요?','Delete this entry?'),primary('confirmDelete',t('删除','삭제','Delete'),'trash','danger'),'record');break;
    case 'confirmDelete':persist('entry-'+selected.id,null);entries=entries.filter(e=>e!==selected);closeSheet();render();break;
    case 'rhythm':rhythm();break;
    case 'trial':trial={...draft};plan={name:draft.name,focus:draft.focus,rest:draft.rest,notify:draft.notify};tab='study';closeSheet();render();break;
    case 'cards':cards();break;
    case 'practice':cards(true);break;
    case 'newCard':selected=entries[0];makeCard();break;
    case 'makeCard':makeCard();break;
    case 'saveCard': {
      const q=$('#q').value.trim(),a=$('#a').value.trim();
      if(!q||!a)return toast(t('请填写问题和答案','질문과 답을 입력하세요.','Add a question and answer.'));
      selected.card={q,a,due:Date.now(),level:0};saveEntry(selected);render();cards();break;
    }
    case 'reveal':$('#answer').hidden=false;node.hidden=true;break;
    case 'again':case 'remember':{
      const c=selected.card,yes=action==='remember';
      c.due=Date.now()+(yes?[1,3,7,14,30][c.level]*86400000:600000);
      c.level=yes?Math.min(4,c.level+1):0;
      saveEntry(selected);cards();break;
    }
    case 'room':roomSheet();break;
    case 'join':joinRoom(crypto.randomUUID());break;
    case 'leave':announce('leave');room=null;peers.clear();closeSheet();render();break;
  }
}
document.addEventListener('click',e=>{
  if(!ready)return;
  if(e.target===overlay)return closeSheet();
  const node=e.target.closest('[data-action]');
  if(!node)return;
  const [action,arg,v]=node.dataset.action.split(':');
  actions(action,arg,v,node);
});
document.addEventListener('input',e=>{
  const {id,value}=e.target;
  if(id==='task')plan.name=value;
  if(id==='feedback')feedback.text=value;
  if(id==='search'){recordFilter=value;$('#records').innerHTML=recordList();}
  if(id==='spoken'&&$('[data-action="useVoice"]')) {
    $('#transcript').replaceChildren();
    $('[data-action="useVoice"]').outerHTML=primary('parse',t('确认时间','시간 확인','Check times'),'check');
  }
  if(id==='minutes')$$('[data-action^="set:"]').forEach(b=>{
    const on=Number(b.dataset.action.split(':')[1])===Number(value);
    b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);
  });
});
document.addEventListener('change',e=>{
  const {id,value}=e.target;
  if(id==='language'||id==='size'){prefs[id==='size'?'size':'lang']=Number(value);savePrefs();render();settings();}
  if(id==='rhythmTask')rhythm(Number(value));
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(modal)closeSheet();else if(locked)switchLock();else e.target.blur();}
  if(e.key==='Enter'&&e.target.id==='task')e.target.blur();
  if(e.key==='Enter'&&e.target.id==='minutes')actions('applyDuration');
});
let y0=0;
app.addEventListener('touchstart',e=>{y0=e.touches[0].clientY;},{passive:true});
app.addEventListener('touchend',e=>{if(locked&&y0-e.changedTouches[0].clientY>52)switchLock();},{passive:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();});
window.addEventListener('storage-failed',()=>{persistent=false;toast(t('当前仅在内存中保存','이 탭에서만 임시 저장됩니다.','Saving in memory only.'));});
async function boot() {
  try {
    const stored=await vault.open();
    Object.assign(prefs,stored.prefs||{});
    entries=stored.entries.sort((a,b)=>b.end-a.end);
    if(stored.current&&!entries.some(e=>e.id===stored.current.id))live=stored.current;
    const last=live||entries[0];
    if(last){const {name,focus,rest,notify}=last;plan={name,focus,rest,notify};applyDefaults(name);}
    persistent=true;
  } catch {persistent=false;}
  prefs.fast=live?.speed||1;
  ready=true;render();
  if(/^#room=[a-f0-9-]{36}$/.test(location.hash)&&channel)joinRoom(location.hash.slice(6));
  setInterval(tick,200);
}
boot();

