'use strict';
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const screenEl = $('.screen'), app = $('#app'), overlay = $('#overlay');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp = (v,max=180) => Math.min(max,Math.max(1,Math.round(Number(v)||1)));
const paths = {
  desktop:'M4 3h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V5q0-2 2-2ZM12 17v4m-5 0h10',
  phone:'M8 2h8q3 0 3 3v14q0 3-3 3H8q-3 0-3-3V5q0-3 3-3zM10 5h4M10 19h4',
  lock:'M6 10h12q2 0 2 2v8q0 2-2 2H6q-2 0-2-2v-8q0-2 2-2M7.5 10V7a4.5 4.5 0 0 1 9 0v3M12 15v2',
  unlocked:'M6 10h12q2 0 2 2v8q0 2-2 2H6q-2 0-2-2v-8q0-2 2-2M7.5 10V7a4.5 4.5 0 0 1 9 0M12 15v2',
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
  checked:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M7 12l3 3 7-7',
  circle:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
  inbox:'M3 13l3-9h12l3 9v7H3ZM3 13h5l2 3h4l2-3h5',
  layers:'M2 7l10-5 10 5-10 5-10-5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  sprout:'M12 21v-6C12 7 5 8 2 8q1 9 10 7m0-3q0-9 10-9-1 9-10 9',
  solve:'M3 7h7M6.5 3.5v7M15 7h6M4 15l5 5M9 15l-5 5M15 16h6M15 20h6',
  command:'M3 5h18v14H3ZM7 9h1m3 0h2m3 0h1M7 12h1m3 0h2m3 0h1M9 15h6',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2C6 7 6 17 12 22C18 17 18 7 12 2',
  expand:'M9 3H3v6M15 3h6v6M3 15v6h6M21 15v6h-6',
  shrink:'M3 9h6V3m6 0v6h6M9 21v-6H3m12 6v-6h6',
  search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
  fast:'M3 5l9 7-9 7zm10 0 9 7-9 7z'
};
const icon = (name, size=20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;

// A plain link always opens in Simplified Chinese, including on a shared demo computer.
const languageCodes=['zh','ko','en'];
function languageFromURL(){
  const code=(new URLSearchParams(location.search).get('lang')||'zh').toLowerCase().split(/[-_]/)[0];
  return Math.max(0,languageCodes.indexOf(code));
}
let languageIndex=languageFromURL();
let prefs={size:16,focusLock:false,preview:false,fast:1,defaults:{},routines:[],theme:'light',chime:false};
// Presentation links open on ivory even if the host follows a dark system theme.
// Changing the appearance here stays local to the presentation URL.
const presentation=location.pathname.endsWith('/demo.html')&&/^https?:$/.test(location.protocol);
const systemDark=matchMedia('(prefers-color-scheme: dark)');
function appearance(){
  const setting=presentation?new URLSearchParams(location.search).get('theme'):prefs.theme;
  return ['system','dark'].includes(setting)?setting:'light';
}
function applyAppearance(){
  const setting=appearance();
  const dark=setting==='dark'||(setting==='system'&&systemDark.matches);
  const root=document.documentElement;
  const next=dark?'dark':'light';
  if(root.dataset.theme===next)return;
  root.dataset.theme=next;
  $('meta[name="theme-color"]').content=getComputedStyle(root).getPropertyValue('--paper').trim();
}
systemDark.addEventListener('change',applyAppearance);
let entries=[], live=null, tab='study', locked=false, modal='', selected=null, ready=false, persistent=false;
let plan={name:'',focus:40,rest:5,notify:true}, feedback={score:0,text:''}, draft={}, toastId, recordFilter='', trial=null, guest=false;
const t=(zh,ko,en)=>[zh,ko,en][languageIndex];
const locale=()=>['zh-CN','ko-KR','en-US'][languageIndex];
const min=n=>n+t(' 分钟','분',' min');
const clock=stamp=>new Date(stamp).toLocaleTimeString(locale(),{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const date=stamp=>new Date(stamp).toLocaleDateString(locale(),{month:'short',day:'numeric',weekday:'short'});
const pad=n=>String(n).padStart(2,'0');
const fmt=sec=>`${pad(Math.floor(sec/60))}:${pad(sec%60)}`;
const btn=(a,label,c='',attrs='')=>`<button type="button" data-action="${a}" class="${c}" ${attrs}>${label}</button>`;
const primary=(a,title,sym='arrow',c='')=>btn(a,`<span>${title}</span>`+icon(sym,21),'action '+c);
const item=(a,title,sym)=>btn(a,icon(sym)+`<span class="grow">${title}</span>`+icon('next',16),'item');
const toggle=(a,title,value,sym)=>btn(a,`<span class="row">${sym?icon(sym,18):''}${title}</span><span class="switch"></span>`,'toggle',`role="switch" aria-checked="${value}"`);
const tag=(a,label,on=false)=>btn(a,label,'tag'+(on?' on':''),`aria-pressed="${on}"`);
const textArea=(id,placeholder,value='',rows=3)=>`<textarea id="${id}" rows="${rows}" maxlength="800" autocomplete="off" spellcheck="false" aria-label="${esc(placeholder)}" placeholder="${esc(placeholder)}">${esc(value)}</textarea>`;
const iconLabel=(name,label)=>`<span class="row">${icon(name,17)}${label}</span>`;
const symbolButton=(a,name,label,c='')=>btn(a,icon(name,20),'iconbtn '+c,`title="${label}" aria-label="${label}"`);
const closeTitle=()=>t('关闭','닫기','Close');
const done=()=>t('完成','완료','Done');
const lockTitle=()=>t('手动锁屏','수동 잠금','Lock manually');
const settingsTitle=()=>t('设置','설정','Settings');
const startLabel=()=>t('开始专注','집중 시작','Start focusing');
const restLabel=()=>t('开始休息','휴식 시작','Take a break');
const resumeLabel=()=>t('继续专注','집중 재개','Resume focus');
const extendLabel=()=>t('延长 2 分钟','2분 연장','Add 2 minutes');
const cueLabel=()=>t('回来后的第一步','돌아와서 할 일','Your first step back');
const entryName=e=>esc(e.name||t('自由专注','자유 집중','Open focus'));
const durationName=key=>key==='focus'?t('专注时长','집중 시간','Focus length'):t('休息时长','휴식 시간','Break length');
const tabName=a=>({study:t('专注','집중','Focus'),journal:t('手记','기록','Journal'),feedback:t('反馈','의견','Feedback')})[a];
const rhythmTitle=()=>t('我的节奏','내 리듬 찾기','My rhythm');
const cardsTitle=()=>t('复习卡','복습 카드','Recall');
const roomTitle=()=>t('自习室','스터디룸','Study room');
const voiceTitle=()=>Speech?t('语音设置','음성으로 설정','Set up by voice'):t('一句话设置','한 문장으로 설정','Quick setup');
const persist=(id,value)=>persistent?vault.save(id,value):null;
const persistLive=()=>persist('current',live);
const saveEntry=e=>persist('entry-'+e.id,e);
const savePrefs=()=>persist('prefs',prefs);
function toast(message,undo='') {
  const node=$('#toast');node.textContent=message;
  if(undo)node.insertAdjacentHTML('beforeend',btn(undo,undoLabel(),'toast-undo'));
  node.hidden=false;clearTimeout(toastId);toastId=setTimeout(()=>{node.hidden=true;node.replaceChildren();},undo?5500:2900);
}
const speed=()=>live?.speed||prefs.fast||1;
const secondsLeft=()=>live?Math.max(0,Math.ceil(Math.round((live.until-Date.now())*speed())/1000)):plan.focus*60;
const muted=()=>live&&!live.focusLock&&!live.resting&&(live.muted??!live.notify);
const expired=()=>live&&!muted()&&secondsLeft()===0;
const phase=()=>!live?t('专注时长','집중 시간','Focus time'):live.resting?
  (expired()?t('休息结束','휴식 끝','Break finished'):t('休息中','쉬는 중','On a break')):
  (expired()?t('要休息一下吗？','잠깐 쉴까요?','Time for a break?'):t('专注中','집중 중','Focusing'));
const restMs=W.restMs, focusTime=W.focusTime, activeMs=W.totalMs;
const lastBreak=e=>e.breaks.at(-1);
const summary=e=>{
  const b=e.breaks.length,r=e.breaks.filter(b=>b.end).length;
  return t(`休息 ${b} 次 · 返回 ${r} 次`,`휴식 ${b}회 · 복귀 ${r}회`,`${b} break${b===1?'':'s'} · ${r} return${r===1?'':'s'}`);
};
function header(){
  const label=t('语言','언어','Language');
  return `<header><span class="logo">Focus</span>
    <nav aria-label="${t('主导航','메뉴','Main')}">${['study','journal'].map(k=>btn('tab:'+k,icon(k==='study'?'focus':k,18)+tabName(k)+(k==='study'&&live&&tab!=='study'?'<i class="live-dot"></i>':''),'',k===tab?'aria-current="page"':'')).join('')}</nav>
    <div class="brandrow">
    ${live&&tab==='study'?symbolButton('quiet',quiet?'shrink':'expand',quiet?t('显示全部','모두 보기','Show controls'):t('极简模式','몰입 모드','Quiet view')):btn('languages',icon('globe',17)+['中','한','EN'][languageIndex],'lang',`aria-label="${label}" title="${label}"`)}
    ${symbolButton('settings','gear',settingsTitle())}
    ${displaySwitch()}</div></header>`;
}
function languages() {
  sheet('languages',t('语言','언어','Language'),['简体中文','한국어','English'].map((l,i)=>btn('lang:'+i,l+(i===languageIndex?icon('check',18):''),'item',`aria-pressed="${i===languageIndex}"`)).join(''));
}
function dial(){
  const r=live?.resting;
  // Sixty minute-scale notches. On setup the two arcs show the work/break
  // proportion. During a session the active arc shows the time remaining.
  const ticks=Array.from({length:60},(_,i)=>
    `<path transform="rotate(${i*6} 160 160)" d="M160 22v${i%5===0?11:5}" class="${i%5?'minor':'major'}"/>`).join('');
  const ratio=plan.focus/(plan.focus+plan.rest);
  const arc=(cls,len,offset)=>`<circle class="${cls}" cx="160" cy="160" r="150" pathLength="100" stroke-dasharray="${Math.max(.05,len)} 100" stroke-dashoffset="${-offset}" transform="rotate(-90 160 160)"/>`;
  return `<section class="dial ${r?'rest':''} ${live?'running':''}">
    <svg class="clock-face" viewBox="0 0 320 320" fill="none" aria-hidden="true">
      ${arc('rail',100,0)}${!live?arc('arc break-arc',(1-ratio)*100-.9,ratio*100+.45):''}
      ${arc('arc main-arc',live?100:ratio*100-.9,live?0:.45)}
      <g class="ticks">${ticks}</g>
      ${live?'<circle cx="160" cy="10" r="5" class="hand" />':''}
    </svg>
    <div class="face-text">
      <span data-phase></span>
      <div class="digits" role="timer" data-timer></div>
      ${!live?btn('duration:focus',icon('pen',14)+t('调整','바꾸기','Adjust'),'edit-time'):`<span data-until></span>`}
    </div>
  </section>`;
}
function timerPanel() {
  const r=live?.resting;
  const controls=['focus','rest'].map(k=>btn('duration:'+k,`<i></i>${k==='focus'?focusTitle():restTitle()} <b>${min(plan[k])}</b>${icon('down',14)}`,'duration-pick',`aria-label="${durationName(k)} ${min(plan[k])}"`)).join('');
  const alarm=plan.notify?t('关闭时间提醒','시간 알림 끄기','Mute reminders'):t('开启时间提醒','시간 알림 켜기','Enable reminders');
  const reminder=muted()?t('重新开始提醒','알림 다시 켜기','Restart reminders'):t('暂停本次提醒','이번 알림 끄기','Mute check-ins');
  return `<section class="timer-panel">
    ${dial()}
    ${!live?`<div class="picks">${controls}${symbolButton('notify',plan.notify?'bell':'mute',alarm)}</div>`:
      `<div class="meta">${r?btn('extend',icon('plus',17)+extendLabel(),'plain'):
        btn('mute',icon(live.muted?'mute':'bell',17)+reminder,'plain')}
        ${btn('end',t('结束专注','집중 종료','End session'),'plain danger')}</div>`}
    <div class="main-action">
      ${primary(!live?'start':r?'resume':'break',!live?startLabel():r?resumeLabel():restLabel(),!live?(prefs.focusLock?'lock':'arrow'):r?'back':'cup')}
    </div>
    ${live&&!r?`<div id="checkin" class="checkin" hidden>${btn('more',icon('plus',16)+t('再专注 10 分钟','10분 더 집중','Focus 10 more min'),'plain')}${btn('fatigue',t('记录疲劳','피로도 기록','Rate fatigue'),'plain')}</div>`:''}
  </section>`;
}
function study(){
  return `<main class="desk ${live?'active':'setup'} ${live?.resting?'on-break':''} ${quiet&&live?'quiet':''}">${live?workSession():setupPlan()}${timerPanel()}</main>`;
}
const focusLockLabel=()=>t('专注锁','집중 잠금','Focus lock');
const unlockLabel=()=>t('解锁','잠금 해제','Unlock');
const focusLockSwitch=()=>toggle('focusLock',focusLockLabel(),prefs.focusLock,'lock');
const focusLockPending=()=>!!live?.focusLock && !live.resting && live.until>Date.now();
function lockReleaseTime(){
  const at=new Date(live.until).toLocaleTimeString(locale(),{hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  return t(at+' 可解锁',at+'에 잠금 해제 가능','Unlock at '+at);
}
// During a protected interval, only the presentation controls are outside the lock.
function intervalLock(){
  const pending=focusLockPending(),mark=pending?'lock':'unlocked';
  return `<main class="interval-lock" data-pending="${pending}" aria-label="${focusLockLabel()}">
    <div class="lock-face">
      <div class="lock-emblem">${icon(mark,28)}</div>
      <div id="today"></div><div class="locktime"></div>
    </div>
    <section class="lock-activity">
      <div class="between"><strong class="row">${icon('focus',18)}${focusLockLabel()}</strong><span class="lock-brand">Focus</span></div>
      ${prefs.preview&&cueFor(live)?`<p class="lock-note">${esc(cueFor(live))}</p>`:''}
      <div class="digits" data-timer role="timer"></div>
      <div class="track"><i></i></div>
      <div id="releaseTime" data-until></div>
    </section>
    <div class="lock-actions">
      ${btn('lock',icon(mark,19)+unlockLabel(),'unlock-button','aria-describedby="releaseTime"')}
      ${pending?'':btn('lockBreak',icon('cup',18)+restLabel(),'lock-break')}
    </div>
  </main>`;
}
function lockFeedback(){
  const face=$('.interval-lock');
  if(!face)return;
  const text=t('专注结束后可解锁','집중 시간이 끝나면 해제할 수 있어요.','Unlock when this focus period ends.');
  const label=$('.unlock-button');
  if(!label)return;
  label.textContent=text;
  $('#status').textContent=text;
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    $('.lock-emblem')?.animate([{transform:'translateX(0)'},{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'translateX(0)'}],{duration:230});
  }
  clearTimeout(lockHintTimer);
  lockHintTimer=setTimeout(()=>{
    if(label.isConnected&&focusLockPending())label.innerHTML=icon('lock',19)+unlockLabel();
  },1900);
}
let lockHintTimer;
function toggleFocusLock(node){
  prefs.focusLock=!prefs.focusLock;
  savePrefs();
  if(prefs.focusLock&&live&&!live.resting&&live.until>Date.now()){
    live.focusLock=true;
    locked=true;tab='study';quiet=false;
    closeSheet();changed();
    return;
  }
  node.setAttribute('aria-checked',String(prefs.focusLock));
  render();
}
function lockScreen(){
  if(live?.focusLock)return intervalLock();
  const r=live?.resting;
  return `<main class="locktop"><div class="between"><span class="logo">Focus</span>${btn('lock',icon('unlocked',17)+unlockLabel(),'plain')}</div>
  <div class="center"><p id="today"></p><div class="locktime"></div></div>
  <section class="live stack">
    <div class="between"><strong class="row">${icon(r?'cup':'focus',18)}<span data-phase></span></strong>${icon('lock',18)}</div>
    ${live&&prefs.preview&&cueFor(live)?`<p>${esc(cueFor(live))}</p>`:''}
    <div class="between wrap"><span class="digits" data-timer></span>${btn(!live?'start':r?'resume':'break',!live?startLabel():r?resumeLabel():restLabel(),'tag on')}</div>
    <div class="track"><i></i></div>
    <div class="between wrap"><span class="sub" data-until></span>${r?btn('extend',icon('plus',16)+extendLabel(),'plain'):''}</div>
  </section></main>`;
}
let audioContext;
function audioReady(){
  if(!prefs.chime||!window.AudioContext)return;
  try{audioContext??=new AudioContext();if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});}catch{}
}
function sound(){
  if(!prefs.chime||audioContext?.state!=='running')return;
  const ctx=audioContext,at=ctx.currentTime;
  for(const [i,hz] of [523.25,659.25].entries()){
    const o=ctx.createOscillator(),gain=ctx.createGain(),start=at+i*.19;
    o.type='sine';o.frequency.value=hz;
    gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(.07,start+.03);
    gain.gain.exponentialRampToValueAtTime(.0001,start+1.1);
    o.connect(gain).connect(ctx.destination);o.start(start);o.stop(start+1.2);
    o.onended=()=>{o.disconnect();gain.disconnect();};
  }
}
const pageName=()=>t('专注与手记','집중과 기록','Focus & journal');
function tick() {
  if(!ready)return;
  const now=Date.now();
  if(locked){
    const surface=$('.interval-lock');
    if(surface&&surface.dataset.pending!==String(focusLockPending())){
      render();$('#status').textContent=t('可以解锁了','잠금을 해제할 수 있어요.','Ready to unlock');
      return;
    }
    $('#today').textContent=date(now);$('.locktime').textContent=clock(now);
  }
  const left=secondsLeft(),digits=fmt(muted()?focusTime(live):left);
  const fraction=!live?1:muted()?0:Math.min(1,left/live.length);
  const end=live?.until||(now+plan.focus*60000/speed());
  const until=live?.focusLock?(focusLockPending()?lockReleaseTime():t('可以解锁了','잠금을 해제할 수 있어요','Ready to unlock')):muted()?t('已专注','집중한 시간','Elapsed'):expired()?
    (live.resting?t('准备好再继续','준비되면 돌아오세요','Resume when ready'):t('按自己的节奏','내 속도대로','At your own pace')):
    live?.resting?t(clock(end)+' 结束',clock(end)+'에 종료','Ends at '+clock(end)):
    t(clock(end)+' 提醒',clock(end)+'에 알림','Check-in at '+clock(end));
  const setText=(sel,value)=>{const el=$(sel);if(el&&el.textContent!==value)el.textContent=value;};
  setText('[data-phase]',phase());setText('[data-timer]',digits);setText('[data-until]',until);
  const digitsEl=$('[data-timer]');
  if(digitsEl)digitsEl.classList.toggle('long',digits.length>5);
  const title=(live?(expired()||quiet?phase():digits)+' · ':'')+'Focus'+(live?'':' · '+pageName());
  if(document.title!==title)document.title=title;
  if(live&&$('.main-arc')){
    $('.main-arc').setAttribute('stroke-dasharray',fraction*100+' 100');
    $('.hand').setAttribute('transform','rotate('+(fraction*360)+' 160 160)');
    $('.dial').classList.toggle('due',!!expired());
  }
  if($('.track i'))$('.track i').style.width=fraction*100+'%';
  if($('#checkin'))$('#checkin').hidden=!expired();
  let smallText='';
  if(live?.work?.small){
    const sec=Math.max(0,Math.ceil(120-activeMs(live,live.work.small.start,now)/1000));
    smallText=sec?t('先试两分钟','딱 2분만','Small start')+' · '+fmt(sec):t('两分钟到了，按自己的节奏继续','2분이 지났어요. 내 속도로 이어가세요.','Two minutes in. Continue at your pace.');
    setText('[data-small]',smallText);
  }
  tickPreview({now,left,digits,until,fraction,phaseText:phase(),smallText});
  if(expired()&&live.alerted!==live.until){
    live.alerted=live.until;persistLive();
    if(live.notify&&!live.muted){if(!live.focusLock)toast(phase());sound();}
  }
}
let tickID;
function scheduleTick(){
  clearTimeout(tickID);
  if(!live&&!locked){
    if(phoneOpen&&!document.hidden)tickID=setTimeout(()=>{tick();scheduleTick();},60010-Date.now()%60000);
    return;
  }
  const ms=document.hidden&&live&&!expired()&&!muted()?Math.max(200,live.until-Date.now()):1000/speed();
  tickID=setTimeout(()=>{tick();scheduleTick();},Math.max(50,Math.min(ms,60000)));
}
function restoredAction(action){
  return $$('#app [data-action]').find(el=>el.dataset.action===action&&el.getClientRects().length);
}
function render(){
  const inPhone=!!document.activeElement?.closest('#phonePreview');
  const io=$('.ios-scroll'),oldView=io?.dataset.screen,oldOffset=io?.scrollTop;
  const focus=document.activeElement?.dataset?.action;
  const scrollPos=$('.journal-results')?.scrollTop;
  const root=document.documentElement;root.lang=['zh-Hans','ko','en'][languageIndex];
  applyAppearance();root.style.setProperty('--scale',prefs.size/16);
  root.classList.toggle('large',prefs.size>=20);
  if(live?.focusLock)locked=true;
  screenEl.classList.toggle('locked',locked);
  screenEl.classList.toggle('guarded',!!live?.focusLock);
  app.classList.toggle('phone-mode',phoneOpen);
  const content=phoneOpen?phoneView():locked?`<div class="lock-controls">${displaySwitch()}</div>`+lockScreen():header()+(tab==='study'?study():journal());
  app.innerHTML=content+demoBar();
  attachSheet();
  if(oldOffset&&$('.ios-scroll')?.dataset.screen===oldView)$('.ios-scroll').scrollTop=oldOffset;
  if(scrollPos&&$('.journal-results'))$('.journal-results').scrollTop=scrollPos;
  if(focus&&!modal){
    const current=restoredAction(focus);
    if(current)current.focus({preventScroll:true});
    else ((inPhone&&$('.ios-main'))||$('.main-action button')||$('.ios-tab'))?.focus({preventScroll:true});
  }
  tick();scheduleTick();refreshReviewCount();
}
function setDeadline(seconds,at=Date.now()){
  live.length=seconds;live.until=at+seconds*1000/speed();
  live.focusLock=!!prefs.focusLock&&!live.resting;
  if(live.focusLock){locked=true;quiet=false;tab='study';$('#toast').hidden=true;}
}
function start(){
  if(live)return;
  audioReady();
  const name=plan.name.trim(),previous=W.findTask(entries,name),at=Date.now();
  live={...plan,name,id:crypto.randomUUID(),start:at,speed:speed(),rates:[{at,rate:speed()}],breaks:[],resting:false,muted:!plan.notify,
    opening:previous?.step||'',cue:'',group:!!room,work:structuredClone(work),demo:speed()!==1};
  if(live.opening===W.next(live.work)?.title)live.opening='';
  if(trial&&W.key(trial.name)===W.key(name)&&trial.focus===plan.focus&&trial.rest===plan.rest){live.trial=true;live.before=trial.before;}
  trial=null;
  setDeadline(live.focus*60,at);tab='study';quiet=false;changed();
}
function changed(){persistLive();render();announce();$('#status').textContent=phase();}
function takeBreak(){
  if(!live||live.resting)return;
  live.resting=true;
  const at=Date.now();setDeadline(live.rest*60,at);
  live.breaks.push({start:at,originalStart:at,originalDue:live.until,cue:live.cue,step:W.next(live.work)?.title,extensions:0,revisions:[]});
  if(live.work.small)live.work.small.paused=at;
  quiet=false;changed();
}
function resume(){
  if(!live?.resting)return;
  const now=Date.now();
  lastBreak(live).end=now;live.resting=false;
  if(live.cue)live.opening=live.cue;
  live.cue='';
  const sm=live.work.small;
  if(sm?.paused){sm.start+=now-sm.paused;delete sm.paused;if(live.opening)delete live.work.small;}
  setDeadline(live.focus*60,now);changed();
}
function extend(){
  if(!live?.resting)return;
  const b=lastBreak(live),now=Date.now(),old=live.until;
  b.extensions++;live.length+=120;
  live.until=Math.max(now,live.until)+120000/speed();
  (b.revisions??=[]).push({at:now,before:old,after:live.until});
  changed();toast(extendLabel()+' · '+fmt(secondsLeft()));
}
function standardPlan(e) {
  const {name,focus,rest,notify}=e;
  const prior=e.trial&&e.before?e.before:{};
  return {name,focus,rest,notify,...prior,...prefs.defaults['task-'+name]};
}
function finish(){
  if(!live)return;
  selected={...live,end:Date.now(),step:live.cue||live.opening||''};
  const w=selected.work;
  if(!w.result&&w.kind&&W.response(w))w.result=W.response(w);
  if(live.work.draft?.trim()){W.park(selected.work,live.work.draft,Date.now());delete selected.work.draft;}
  entries.unshift(selected);
  plan=standardPlan(selected);work=W.carry(selected);activeFlow='';taskSource='history';trial=null;
  live=null;quiet=false;
  if(persistent)vault.saveMany([['entry-'+selected.id,selected],['current',null],['desk',deskState()]]);
  render();announce();editEntry(true);
}
function applyDefaults(name){
  const defaults=prefs.defaults['task-'+name];
  if(defaults)Object.assign(plan,defaults);
}
function loadTask(e){
  plan=standardPlan(e);work=W.carry(e);activeFlow='';taskSource='history';trial=null;
}
function reuse(e){
  if(live||!e)return;
  loadTask(W.findTask(entries,e.name)||e);
  tab='study';closeSheet();updateWork();
}

let priorFocus, recognizer;
function sheet(id,title,body,back='close') {
  $('#toast').hidden=true;
  if(!modal) priorFocus=document.activeElement;
  modal=id; updateSheetFocus();
  overlay.hidden=false;
  overlay.innerHTML=`<section class="sheet stack" role="dialog" aria-modal="true" aria-labelledby="sheetTitle">
  <div class="between heading"><h2 id="sheetTitle">${title}</h2>${btn(back,icon(back==='close'?'close':'back',19),'iconbtn',`aria-label="${back==='close'?closeTitle():t('返回','뒤로','Back')}"`)}</div>
  ${body}</section>`;
  $('.heading button').focus({preventScroll:true});
}
function closeSheet() {
  discardBackup();
  if(recognizer) {recognizer.abort();recognizer=null;}
  const previous=modal;
  modal='';overlay.hidden=true;overlay.replaceChildren();
  updateSheetFocus();
  if(['saved','cue','workNote'].includes(previous)&&ready)render();
  if(priorFocus?.isConnected)priorFocus.focus({preventScroll:true});
  else if(priorFocus?.dataset?.action)restoredAction(priorFocus.dataset.action)?.focus({preventScroll:true});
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
    if(names.has(W.key(e.name)))return '';
    names.add(W.key(e.name));
    return btn('reuse:'+i,`<strong class="cut grow">${entryName(e)}</strong><small>${min(standardPlan(e).focus)} / ${min(standardPlan(e).rest)}</small>${icon('next',16)}`,'item');
  }).join('');
  sheet('recent',t('最近任务','최근 과제','Recent tasks'),list||`<p class="sub">${t('完成一次学习后，就能在这里重新选择任务。','학습을 마치면 여기서 다시 선택할 수 있어요.','Your finished sessions will appear here.')}</p>`);
}
function activityChoices(activity) {
  return `<div class="row wrap">${[t('散步','산책','Walk'),t('喝水','물 마시기','Water'),t('拉伸','스트레칭','Stretch')].map((a,i)=>tag('activity:'+i,a,activity===i)).join('')}</div>`;
}
function cueSheet() {
  const b=live.resting?lastBreak(live):null;
  draft={activity:b?.activity};
  sheet('cue',cueLabel(),`${textArea('cue',t('例如，从第三题开始','예) 3번 문제부터 풀기','e.g. Start at problem 3'),live.cue||(live.resting?live.opening:'')||'')}
  ${persistent?'<small>'+t('输入时自动保存。','입력하면 자동 저장돼요.','Saves as you type.')+'</small>':''}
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
  b.originalStart??=b.start;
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
  sheet('end',t('结束本次专注？','집중을 마칠까요?','End this session?'),
    `<p class="sub">${[netSteps(live),summary(live)].filter(Boolean).join(' · ')}</p>`+primary('finish',t('结束并保存','종료하고 저장','End and save'),'check')+
    primary('close',live.resting?t('继续休息','계속 쉬기','Keep resting'):resumeLabel(),'back','secondary'));
}

function journal(phone=false){
  const later=entries.reduce((a,e)=>a+pendingLater(e).length,0);
  const week=new Date();week.setDate(week.getDate()-6);week.setHours(0,0,0,0);
  // Count explicit actions even in a demo. Time-based recommendations still omit accelerated sessions.
  const recent=entries.filter(e=>e.end>=week.getTime());
  const steps=recent.reduce((a,e)=>a+W.finished(e.work).length,0);
  const results=recent.filter(e=>e.work?.result?.trim()).length;
  const returns=recent.reduce((a,e)=>a+e.breaks.filter(b=>b.end).length,0);
  const open=W.openTasks(entries);
  const filters=[['all',t('全部','전체','All')],['open',t('待继续','이어서 할 일','To continue')],['results',t('收获','남긴 내용','Takeaways')]];
  const container=phone?'div':'main';
  return `<${container} class="${phone?'ios-journal':'journal'}">
    <aside class="journal-summary">
      <h1>${t('专注手记','집중 기록','Journal')}</h1>
      ${entries.length?`<div class="weekly">
        <p class="overline">${t('最近 7 天','최근 7일','Last 7 days')}</p>
        <p>${t(`完成 ${steps} 步，留下 ${results} 条收获。`,`${steps}단계를 마치고 \n${results}개의 생각을 남겼어요.`,`${steps} steps done, ${results} takeaway${results===1?'':'s'} saved.`)}</p>
        <small>${t(`休息后主动返回 ${returns} 次`,`휴식 후 ${returns}회 복귀`,`${returns} confirmed return${returns===1?'':'s'} from breaks`)}</small>
      </div>`:''}
      <div class="journal-tools">${btn('cards',icon('cards',18)+cardsTitle()+'<span data-review-count></span>','plain')}
      ${later?btn('allLater',icon('inbox',18)+laterTitle()+' ('+later+')','plain'):''}
      ${btn('rhythm',icon('rhythm',18)+rhythmTitle(),'plain')}</div>
    </aside>
    <section class="library">
      <label class="search-wrap">${icon('search',19)}<input type="search" id="search" autocomplete="off" aria-label="${t('搜索手记','기록 검색','Search journal')}" placeholder="${t('搜索任务、步骤或笔记','작업, 단계, 메모 검색','Search tasks, steps and notes')}" value="${esc(recordFilter)}"></label>
      <div class="filters">${filters.map(([key,label])=>tag('filter:'+key,label+(key==='open'?' '+open.length:''),recordMode===key)).join('')}</div>
      <div class="${phone?'ios-records':'journal-results'}" id="records">${recordList()}</div>
    </section>
  </${container}>`;
}
let recordMode='all',recordLimit=40;
function recordList(){
  const open=new Set(W.openTasks(entries));
  let count=0;
  const rows=entries.map((e,i)=>{
    if(recordMode==='open'&&!open.has(e)||recordMode==='results'&&!e.work?.result?.trim())return '';
    const content=[...(e.work?.removedNotes||[]).map(s=>s.note),...(e.work?.prior||[]).map(s=>s.note),e.name,e.step,e.reflection,e.opening,e.cue,e.work?.result,...(e.work?.steps||[]).flatMap(s=>[s.title,s.note]),...(e.work?.later||[]).map(s=>s.title),...e.breaks.map(b=>b.cue),e.card?.q,e.card?.a];
    if(!W.key(content.filter(Boolean).join(' ')).includes(W.key(recordFilter))||++count>recordLimit)return '';
    const next=e.step||W.next(e.work)?.title;
    const label=open.has(e)&&recordMode!=='results'?next:e.work?.result||e.reflection;
    return `<article class="entry">
      ${btn('record:'+i,`<span class="between"><small>${date(e.start)} · ${clock(e.start)}${e.demo?' · '+t('演示','데모','Demo'):''}</small>${icon('next',16)}</span><h3>${entryName(e)}</h3>
      ${label?`<span class="row snippet">${icon(open.has(e)&&recordMode!=='results'?'book':'pen',16)}${esc(label)}</span>`:''}
      <small>${[netSteps(e),fmt(focusTime(e)),summary(e)].filter(Boolean).join(' · ')}</small>`,'entry-open stack tight')}
      ${!live&&open.has(e)&&recordMode!=='results'?btn('continue:'+i,t('接着做','이어서 시작','Continue')+icon('arrow',16),'plain resume-entry'):''}
    </article>`;
  }).join('');
  return rows+(count>recordLimit?btn('moreRecords',t('更多记录','더 보기','More entries'),'plain center'):'')||
    `<div class="empty stack">${icon('journal',36)}<p>${!entries.length?t('结束专注后，完成的步骤和下一步会留在这里。','집중을 마치면 끝낸 일과 다음 단계가 여기에 남아요.','Finish a session to see what you did and where to pick up.'):recordFilter?t('没有匹配的记录','검색 결과가 없어요','No matches'):recordMode==='open'?t('暂时没有待继续的任务。','남은 작업이 없어요.','No unfinished tasks.'):t('结束时写下一句话，就能在这里回顾。','마칠 때 적은 한 줄을 여기에서 볼 수 있어요.','Write a takeaway at the end to see it here.')}</p>${btn('tab:study',tabName('study')+icon('arrow'),'plain')}</div>`;
}
function record(){
  const e=selected,w=e.work;
  const first=new Map(W.firstStepsBack(e).filter(Boolean).map(m=>[m.step.id,m.returned]));
  const rows=(w?.steps||[]).map(s=>{
    const at=first.get(s.id);
    const status=at?t(`${clock(at)} 返回后，${clock(s.done)} 首先完成这一步`,
      `${clock(at)} 복귀 후 ${clock(s.done)}에 처음 마친 단계`,
      `First step after returning at ${clock(at)} · Done at ${clock(s.done)}`):'';
    return `<div class="row task-row">${icon(s.done?'checked':'circle',18)}<span>${esc(s.title)}</span></div>
      ${status?`<small class="first-back">${status}</small>`:''}
      ${s.note&&s.note.trim()!==w?.result?`<p class="note step-note">${esc(s.note)}</p>`:''}`;
  }).join('');
  sheet('record',entryName(e),`<div class="stack tight">
    <p class="sub">${date(e.start)} · ${clock(e.start)} – ${clock(e.end)}</p>
    ${rows?`<strong>${netSteps(e)}</strong>${rows}`:''}
    ${w?.removedNotes?.length||w?.prior?.length?`<details><summary>${t('之前的笔记','이전 메모','Earlier notes')}</summary>${[...(w.prior||[]),...(w.removedNotes||[])].map(s=>`<div class="source-note"><small>${esc(s.title)}</small><p>${esc(s.note)}</p></div>`).join('')}</details>`:''}
    ${e.step?`<div class="bookmark"><span>${icon('book',16)}${cueLabel()}</span><p>${esc(e.step)}</p></div>`:''}
    ${w?.result?`<h3>${resultTitle()}</h3><p class="note">${esc(w.result)}</p>`:''}
    ${!live?primary('reuseSelected',t('用这项任务再开始','이 작업 다시 열기','Open this task')):''}
    ${item('edit',t('编辑手记','기록 편집','Edit journal'),'pen')}
    ${item('makeCard',e.card?t('编辑复习卡','복습 카드 편집','Edit recall card'):t('制作复习卡','복습 카드 만들기','Make a recall card'),'cards')}
    ${w?.later?.length?`<h3>${laterTitle()}</h3>${laterRows(e,'entry')}`:''}
    ${e.reflection?`<p class="note card">${esc(e.reflection)}</p>`:''}
    <details><summary>${summary(e)}</summary><div class="stack tight">
      <p>${focusTitle()} ${fmt(focusTime(e))} · ${restTitle()} ${fmt(Math.floor(restMs(e,e.end)/1000))}</p>
      <p class="sub">${durationName('focus')} ${min(e.focus)} · ${durationName('rest')} ${min(e.rest)}</p>
      ${e.breaks.map((b,i)=>btn('correct:'+i,`<span class="grow">${clock(b.start)} – ${b.end?clock(b.end):t('未确认返回','복귀 확인 안 됨','No confirmed return')} ${b.extensions?' · +'+min(b.extensions*2):''}<br><small>${esc(b.cue||b.step)}${b.originalStart&&b.originalStart!==b.start?' · '+t('原来','기존','Original')+' '+clock(b.originalStart):''}</small></span>`+icon('pen',17),'item')).join('')}
    </div></details>
    ${btn('delete',t('删除记录','기록 삭제','Delete entry'),'plain center danger')}
  </div>`);
}
function editEntry(fresh=false){
  const e=selected,w=e.work??=W.blank();
  draft={timing:e.timing,experience:e.experience,difficulty:e.difficulty};
  const pending=W.next(w);
  const title=fresh?(persistent?t('已保存本次专注','집중 기록을 저장했어요','Session saved'):t('本次专注结束','집중을 마쳤어요','Session finished')):t('编辑手记','기록 편집','Edit journal');
  const hasTiming=e.alerted||e.timing!=null||(!e.muted&&focusTime(e)>=e.focus*60);
  sheet(fresh?'saved':'edit',title,`
    <div class="sub">${[netSteps(e),fmt(focusTime(e)),summary(e)].filter(Boolean).join(' · ')}</div>
    ${fresh&&W.finished(w).length?`<p class="row outcome">${icon('checked',18)}${esc(W.finished(w).at(-1).title)}</p>`:''}
    <label class="stack tight"><strong>${resultTitle()}</strong>${textArea('takeaway',resultPrompt(e),w.result,2)}</label>
    ${!e.card?`<div id="makeFromResult" ${w.result?.trim()?'':'hidden'}>${toggle('useResult',t('把这句话做成复习卡','이 한 줄로 복습 카드 만들기','Make a recall card'),false,'cards')}<label id="cardPrompt" hidden>${t('问题','질문','Question')}${textArea('reviewQuestion',t('写下问题','질문 적기','Write a question'),questionFor(e),2)}</label></div>`:''}
    <label class="stack tight"><strong>${t('下次从这里继续','다음에 이어서 할 일','Next time')}</strong>
      ${textArea('nextStep',pending?.title||t('可选，例如对比两张图','선택 사항, 예) 그래프 두 개 비교하기','Optional, e.g. Compare both graphs'),e.step,2)}</label>
    ${pending?`<small>${t('未完成的步骤会自动保留。','남은 단계는 자동으로 이어져요.','Unfinished steps carry over automatically.')}</small>`:''}
    ${pendingLater(e).length?`<p class="sub">${laterTitle()} · ${pendingLater(e).length} ${t('条已存入手记','개를 기록에 보관했어요.','saved in Journal')}</p>`:''}
    <details class="reflection"><summary>${t('感受与时间（选填）','소감과 시간 조정 (선택)','Timing & reflection (optional)')}</summary>
    <div class="stack tight">
    ${hasTiming?`<h3>${t('提醒时间合适吗？','알림 시점이 어땠나요?','Check-in timing')}</h3>${choiceRow('timing',[t('太早','너무 이름','Too early'),t('正好','적당함','Just right'),t('太晚','너무 늦음','Too late')],draft.timing)}`:''}
    ${choiceRow('experience',[t('很累','피곤함','Tired'),t('很舒服','편안함','Comfortable'),t('已完成','작업 완료','Finished'),t('被打断','외부 방해','Interrupted'),t('休息不够','휴식 부족','Still tired')],draft.experience)}
    ${e.breaks.some(b=>b.end)?`<small>${t('回来有多难？0 容易 · 4 很难','복귀 난이도 0 쉬움 · 4 어려움','Return difficulty · 0 easy to 4 hard')}</small>${choiceRow('difficulty',[0,1,2,3,4],draft.difficulty)}`:''}
    ${textArea('reflection',t('还有什么想记下的？','더 기억할 내용이 있나요?','Anything else to remember?'),e.reflection)}
    ${micButton('reflection')}${btn('interpret',icon('rhythm')+t('根据文字选择感受','글로 소감 분류하기','Match words to feedback'),'plain')}
    </div></details>
    ${e.trial?toggle('keepTrial',t('设为这项任务的默认时长','기본 시간으로 저장','Use as task default'),false):''}
    ${primary('saveEdit',done(),'check')}`,fresh?'close':'record');
}
function makeCard(){
  const e=selected;
  sheet('makeCard',cardsTitle(),`<label class="stack tight">${t('问题','질문','Question')}${textArea('q',t('想复习什么？','무엇을 복습할까요?','What do you want to recall?'),e.card?.q||questionFor(e))}</label>
    <label class="stack tight">${t('答案','답','Answer')}${textArea('a',t('写下要点','핵심 내용','Key points'),e.card?.a||e.work?.result||e.reflection||e.step||lastBreak(e)?.cue)}</label>
    ${primary('saveCard',t('保存卡片','카드 저장','Save card'),'check')}
    ${e.card?btn('removeCard',t('删除卡片','카드 삭제','Delete card'),'plain center danger'):''}`,'record');
}
let cardFilter,reviewTimer;
// Update only the shortcut. Never rebuild a typing field, open a sheet over
// someone's work or sound an alert when a card becomes due.
function refreshReviewCount(){
  clearTimeout(reviewTimer);
  if(!ready)return;
  const target=$('#app [data-review-count]');
  if(!target)return;
  const task=tab==='study'?W.key(plan.name):'';
  const now=Date.now();
  let due=0,next=Infinity,waiting=false;
  for(const e of entries){
    if(!e.card)continue;
    if(e.card.due<=now){
      if(!task||W.key(e.name)===task)due++;
      if(modal==='cards'&&(!cardFilter||W.key(cardFilter)===W.key(e.name)))waiting=true;
    }else next=Math.min(next,e.card.due);
  }
  if(tab==='study'){
    target.textContent=t('复习 '+due+' 张卡片',due+'장 복습하기','Review '+due+(due===1?' card':' cards'));
    target.closest('button').hidden=!due;
  }else target.textContent=due?' ('+due+')':'';
  if(document.hidden)return;
  if(waiting&&$('#overlay [data-action="practice"]'))cards(false,cardFilter);
  if(Number.isFinite(next))reviewTimer=setTimeout(refreshReviewCount,Math.min(2147483647,Math.max(50,next-now)));
}
function cards(all=false,filter){
  cardFilter=filter;
  const list=entries.filter(e=>e.card&&(filter==null||W.key(e.name)===W.key(filter))).sort((a,b)=>a.card.due-b.card.due);
  selected=list.find(e=>e.card.due<=Date.now())||(all?list[0]:null);
  if(!selected){
    sheet('cards',cardsTitle(),list.length?`<p>${t('下次复习','다음 복습','Next review')} · ${date(list[0].card.due)} ${clock(list[0].card.due)}</p>${primary('practice',t('提前练习','미리 연습','Practice now'))}`:
      `<p>${t('结束专注时，写下一个收获并选择制作复习卡。','집중을 마칠 때 한 줄을 남기고 복습 카드로 만들어 보세요.','Write a takeaway at the end of a session to turn it into a recall card.')}</p>${entries.length?primary('newCard',t('用最新手记制卡','최근 기록으로 만들기','Use latest entry'),'cards'):''}`);
    return;
  }
  sheet('cards',cardsTitle(),`<div class="recall-question stack tight"><small>${entryName(selected)}</small><h3>${esc(selected.card.q)}</h3></div>
    <label class="stack tight" id="attemptLabel">${t('这次的回答','이번에 떠올린 답','Your answer')}
    ${textArea('attempt',t('先想一想，也可以写下来。','먼저 떠올려 보세요. 적어도 좋아요.','Think it through or jot it down.'),'',3)}
    <small id="attemptHint">${t('仅供自己对照，不会保存。','비교용으로만 쓰고 저장하지 않아요.','Only for comparison. This answer isn’t saved.')}</small></label>
    ${primary('reveal',t('查看答案','답 확인','Reveal answer'),'cards')}
    <div id="answer" hidden class="stack"><div class="stack tight"><strong>${t('上次的答案','지난번에 남긴 답','Saved answer')}</strong>
    <p class="card note" id="savedAnswer" tabindex="-1"></p></div>
    ${primary('remember',t('记住了','기억했어요','Remembered'),'check')}
    ${primary('again',t('10 分钟后再试','10분 후 다시','Again in 10 min'),'back','secondary')}</div>`);
}
function rhythm(index=0){
  if(!entries.length){
    sheet('rhythm',rhythmTitle(),`<p>${t('完成几次相同的任务后，在这里比较专注和休息时间。','같은 작업을 몇 번 마치면 여기서 집중과 휴식 시간을 비교할 수 있어요.','Complete a few sessions on one task to compare focus and break lengths.')}</p>`);return;
  }
  const e=entries[index],names=new Set(),base=standardPlan(e);
  const facts=W.rhythm(entries,{...e,...base});
  const {focus,rest,count,returned,mean,reason,votes}=facts;
  draft={name:e.name,focus,rest,notify:e.notify,before:{focus:base.focus,rest:base.rest}};
  const cause={rest:t('休息不够或延长休息','쉬는 시간이 짧거나 연장한 기록','breaks felt short or were extended'),
    early:t('提醒太早','알림이 너무 이름','early reminders'),late:t('提醒太晚','알림이 너무 늦음','late reminders')};
  sheet('rhythm',rhythmTitle(),`<select id="rhythmTask" aria-label="${rhythmTitle()}">${entries.map((x,i)=>{
    if(names.has(W.key(x.name)))return '';names.add(W.key(x.name));return `<option value="${i}" ${i===index?'selected':''}>${entryName(x)}</option>`;
  }).join('')}</select>
  <p class="sub">${t('比较同一任务、时段和设置的记录。排除演示、试用、已完成或被打断的任务。','같은 작업·시간대·설정만 비교해요. 데모, 체험, 완료나 외부 방해는 제외해요.','Matches task, time band and plan. Excludes trials, demos, completions and interruptions.')}</p>
  <div class="card stack tight"><p>${t('可比较记录','비교 가능한 기록','Comparable sessions')} · ${count}</p>
  <p>${t('已确认返回','확인한 복귀','Confirmed returns')} · ${returned}</p><p>${t('平均休息','평균 휴식','Mean break')} · ${mean==null?'—':min(mean.toFixed(1))}</p></div>
  <h3>${focusTitle()} ${min(focus)} / ${restTitle()} ${min(rest)}</h3>
  <p>${reason?votes+' / '+count+' · '+cause[reason]:t('暂时没有一致的信号，保持现在的设置。','아직 일관된 신호가 없어요. 현재 시간을 유지하세요.','Keep these times until there’s a consistent pattern.')}</p>
  ${reason&&!live?primary('trial',t('试一次','한 번 시도','Try once')):''}
  ${btn('close',reason?t('保留当前设置','지금 설정 유지','Keep current times'):done(),'plain center')}`);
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

const toolsTitle=()=>t('更多工具','추가 도구','More tools');
const dataTitle=()=>t('数据与备份','데이터 및 백업','Data & backup');
function settings(){
  const lang=t('语言','언어','Language');
  sheet('settings',settingsTitle(),`<div class="card group">
    ${focusLockSwitch()}
    <p class="sub form-note">${live&&!live.resting&&!expired()?t('开启后锁定至本段专注结束。','켜면 이번 집중이 끝날 때까지 잠겨요.','Lock now until the timer ends.'):t('计时结束后可解锁。','집중 시간이 끝나면 해제할 수 있어요.','Unlock when focus time ends.')}</p>
    ${toggle('preview',t('锁屏显示返回提示','잠금 화면에 메모 표시','Show note on lock screen'),prefs.preview,'book')}</div>
    <div class="card group">
    <label class="between item">${lang}<select id="language">${['简体中文','한국어','English'].map((l,i)=>`<option value="${i}" ${languageIndex===i?'selected':''}>${l}</option>`).join('')}</select></label>
    <label class="between item">${t('文字大小','글자 크기','Text size')}<select id="size">${[14,16,18,20,22].map(s=>`<option value="${s}" ${prefs.size===s?'selected':''}>${Math.round(s/16*100)}%</option>`).join('')}</select></label>
    <label class="between item">${t('外观','테마','Appearance')}<select id="theme">${['light','dark','system'].map((k,i)=>`<option value="${k}" ${appearance()===k?'selected':''}>${[t('象牙白','아이보리','Ivory'),t('深色','다크','Dark'),t('跟随系统','시스템 설정','System')][i]}</option>`).join('')}</select></label>
    ${toggle('chime',t('轻提示音','부드러운 알림음','Gentle chime'),prefs.chime,'bell')}</div>
    <div class="card group">
      ${item('demo',toolsTitle(),'layers')}
      ${item('data',dataTitle(),'history')}</div>`);
}
function dataSheet(){
  sheet('data',dataTitle(),`
    <div class="card group">${crypto.subtle&&(persistent||entries.length||prefs.routines.length)?item('backup',backupTitle(),'layers'):''}
    ${item('export',t('导出手记统计','기록 통계 내보내기','Export statistics'),'share')}
    ${btn('erase',icon('trash')+t('清除本机手记','이 기기의 기록 삭제','Erase local journal'),'plain danger')}</div>
    <p class="sub">${t('导出的统计只包含时长和数量。','내보낸 통계에는 시간과 횟수만 포함돼요.','Exported statistics contain durations and counts only.')}</p>`,'settings');
}
function exportStats() {
  const data=W.summaryStats(entries);

  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  link.download='Focus-stats.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
}
const Speech = window.SpeechRecognition||window.webkitSpeechRecognition;
const micButton = id => Speech?btn('listen:'+id,icon('mic')+t('开始听写','받아쓰기 시작','Dictate'),'plain'):'';
function voice() {
  sheet('voice',voiceTitle(),
    `<p class="sub">${Speech?t('点按听写后，浏览器可能会通过语音服务处理录音。也可以直接输入。','받아쓰기는 브라우저 음성 서비스를 사용할 수 있어요. 직접 입력도 가능합니다.','Dictation may use your browser’s speech service. You can also type.'):t('当前浏览器不支持听写，请输入一句话设置时间。','이 브라우저에서는 한 문장으로 직접 입력하세요.','Dictation is unavailable here. Type your plan below.')}</p>
    ${textArea('spoken',t('读书 30 分钟，休息 5 分钟','독서 30분, 휴식 5분','Read for 30 minutes, break for 5 minutes'))}
    ${micButton('spoken')}<div id="transcript"></div>${primary('parse',t('确认时间','시간 확인','Check times'),'check')}`);
}
function listen(id) {
  if(recognizer) {recognizer.abort();recognizer=null;return;}
  const r=recognizer=new Speech(),target=$('#'+id);
  r.lang=locale();
  r.onresult=e=>{if(recognizer!==r||!target.isConnected)return;target.value=e.results[0][0].transcript;target.dispatchEvent(new Event('input',{bubbles:true}));};
  r.onend=()=>{if(recognizer===r){recognizer=null;$('#toast').hidden=true;}};
  r.onerror=()=>{if(recognizer!==r)return;recognizer=null;toast(t('请检查麦克风权限，或直接输入。','마이크 권한을 확인하거나 직접 입력하세요.','Check microphone access or type instead.'));};
  try{ r.start(); toast(t('正在听… 再点一次停止','듣고 있어요. 다시 누르면 멈춰요.','Listening… Tap again to stop.')); }
  catch {recognizer=null;toast(t('请改用文字输入','직접 입력해 주세요.','Type instead.'));}
}

function parseVoice(clarify=''){
  const raw=$('#spoken').value.trim();
  if(!raw)return toast(t('请输入任务或时长','작업이나 시간을 입력하세요.','Enter a task or time.'));
  const parsed=FocusWork.interpretPlan(raw,plan,entries[0]?standardPlan(entries[0]):null,clarify);
  if(parsed.error){
    $('#transcript').innerHTML=parsed.error==='which'?
      `<p>${t('要改哪段时间？','어느 시간을 바꿀까요?','Which time should change?')}</p><div class="row wrap">${tag('clarify:focus',focusTitle())}${tag('clarify:rest',restTitle())}</div>`:
      `<p role="alert">${parsed.error==='last'?t('还没有上次记录。','이전 기록이 없어요.','No previous session.'):t('请检查时长，专注 1–180 分钟，休息 1–60 分钟。','집중 1~180분, 휴식 1~60분으로 입력하세요.','Use 1–180 minutes of focus and 1–60 minutes of rest.')}</p>`;
    return;
  }
  draft=parsed;
  $('#transcript').innerHTML=`<div class="card stack tight"><strong>${entryName(draft)}</strong><span>${focusTitle()} ${min(draft.focus)} · ${restTitle()} ${min(draft.rest)}</span></div>`;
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
  if(!room||!$('#peers'))return;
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
    primary('join',t('创建自习室','스터디룸 만들기','Create room'),'room')),'demo');
  updateRoom();
}
function joinRoom(id) {
  if(live&&!live.group){live.contextChanged=true;persistLive();}room=id;peers.clear();announce('hello');roomSheet();
}
setInterval(()=>{announce();updateRoom();},15000);
window.addEventListener('pagehide',()=>announce('leave'));



function mark(name,n){
  draft[name]=n;
  $$('[data-choice="'+name+'"] button').forEach((el,i)=>{
    el.classList.toggle('on',n===i);el.setAttribute('aria-pressed',n===i);
  });
  if(modal==='saved'){selected[name]=n;saveEntry(selected);}
}
function setRate(rate){
  if(!demoRates.includes(rate)||rate===speed())return;
  if(live){
    const now=Date.now(),previous=speed(),left=Math.max(0,live.until-now)*previous;
    live.rates??=[{at:live.start,rate:previous}];
    live.rates.push({at:now,rate});live.speed=rate;live.demo||=rate!==1;
    // An elapsed deadline stays elapsed. Do not fire a second alert on a rate change.
    if(left>0)live.until=now+left/rate;
    persistLive();
  }
  prefs.fast=rate;refreshDemoRate();tick();scheduleTick();
}
function toolsSheet(){
  sheet('demo',toolsTitle(),`<div class="card group">
    ${item('lock',lockTitle(),'lock')}
    ${item('room',roomTitle(),'room')}
    ${item('feedback',t('体验反馈','사용 의견','Feedback'),'feedback')}</div>`,'settings');
}
function switchLock(){
  if(focusLockPending()){lockFeedback();return;}
  if(live?.focusLock){live.focusLock=false;persistLive();}
  closeSheet();locked=!locked;tab='study';render();
}
function changeChoice(group,n){mark(group,draft[group]===n?null:n);}
function closeAndRender(){closeSheet();render();}
function setLanguage(index){
  if(!Number.isInteger(index)||!languageCodes[index])return;
  languageIndex=index;
  const url=new URL(location.href);
  url.searchParams.set('lang',languageCodes[index]);
  try {history.replaceState(history.state,'',url);} catch { /* File previews may disallow history. */ }
}
function changeLanguage(index){setLanguage(index);closeAndRender();}
function updatePlanName(name){
  const old=plan.name;plan.name=name;
  if(W.key(old)===W.key(name)){persistDesk();return;}
  if(trial){Object.assign(plan,trial.before);trial=null;}
  const match=W.findTask(entries,name);
  if(taskSource!=='edited'){
    if(match){
      plan={...standardPlan(match),name};work=W.carry(match);activeFlow='';taskSource='history';
    }else if(taskSource==='history'){
      work=W.blank();activeFlow='';taskSource='';
    }
  }
  if($('#phonePlan')){
    $('#phonePlan').innerHTML=phonePlan();
    refreshReviewCount();tick();
  }
  const oldContent=$('#planContent');
  if(oldContent) {
    const temp=document.createElement('template');
    temp.innerHTML=setupPlan();
    const choices=temp.content.querySelector('.templates');
    if(choices&&$('.templates'))$('.templates').replaceWith(choices);
    oldContent.replaceWith(temp.content.querySelector('#planContent'));
    refreshReviewCount();
    if($('.timer-panel')){$('.timer-panel').outerHTML=timerPanel();tick();}
  }
  persistDesk();
}
function actions(action,arg,v,node) {
  if(live?.focusLock&&!['display','speed','lock','lockBreak'].includes(action))return;
  const n=Number(arg);
  switch(action){
    case 'display':showDisplay(arg==='iphone');break;
    case 'speed':setRate(n);break;
    case 'demo':toolsSheet();break;
    case 'data':dataSheet();break;
    case 'focusLock':toggleFocusLock(node);break;
    case 'lock':switchLock();break;
    case 'lockBreak':
      if(live?.focusLock&&!focusLockPending()){locked=false;takeBreak();}
      break;
    case 'close':closeSheet();break;
    case 'tab':tab=arg;recordFilter='';recordMode='all';recordLimit=40;render();break;
    case 'settings':settings();break;
    case 'languages':languages();break;
    case 'lang':changeLanguage(n);break;
    case 'preview':case 'chime':prefs[action]=!prefs[action];savePrefs();if(action==='chime'&&prefs.chime){audioReady();sound();}node.setAttribute('aria-checked',prefs[action]);break;
    case 'feedback':sheet('feedback',t('体验反馈','사용 의견','Feedback'),feedbackPage(),'demo');break;
    case 'star': feedback.score=feedback.score===n?0:n;$$('.stars button').forEach((b,i)=>{b.classList.toggle('filled',i<feedback.score);b.setAttribute('aria-pressed',i+1===feedback.score);});break;
    case 'copyFeedback':case 'shareFeedback':shareFeedback(action==='copyFeedback');break;
    case 'export':exportStats();break;
    case 'backup':backupPage();break;
    case 'makeBackup':case 'restoreBackup':backupFields(action==='restoreBackup');break;
    case 'sealBackup':case 'readBackup':handleBackup(action==='readBackup',node);break;
    case 'importBackup':importBackup(node);break;
    case 'erase':sheet('erase',t('清除本机手记？','기록을 모두 지울까요?','Erase this journal?'),
      `<p>${t('所有已完成的记录、复习卡和常用流程将被删除。正在进行的专注会保留。','저장한 기록, 복습 카드, 작업 순서를 모두 지워요. 지금 하는 집중은 유지돼요.','Removes past sessions, recall cards and routines. Any live session continues.')}</p>`+primary('eraseYes',t('全部删除','모두 삭제','Delete all'),'trash','danger')+btn('data',t('取消','취소','Cancel'),'plain center'),'data');break;
    case 'eraseYes':{
      const removed=entries.map(e=>['entry-'+e.id,null]);
      entries=[];prefs.defaults={};prefs.routines=[];plan.name='';trial=null;selected=null;
      work=W.blank();activeFlow='';taskSource='';recordFilter='';recordMode='all';
      if(persistent)vault.saveMany([...removed,['prefs',prefs],['desk',null]]);
      closeAndRender();toast(done());break;
    }
    case 'duration':duration(arg);break;
    case 'increase':case 'decrease':case 'set':{
      const field=$('#minutes');
      field.value=clamp(action==='set'?n:Number(field.value)+(action==='increase'?1:-1),Number(field.max));
      field.dispatchEvent(new Event('input',{bubbles:true}));break;
    }
    case 'applyDuration':{
      const f=$('#minutes');
      if(!f.value||!f.checkValidity()){f.focus();toast(t('请输入范围内的整数','범위 안의 정수를 입력하세요.','Choose a whole number in range.'));break;}
      if(trial){Object.assign(plan,trial.before);trial=null;}
      plan[draft.key]=Number(f.value);persistDesk();closeAndRender();break;
    }
    case 'recent':recent();break;
    case 'notify':plan.notify=!plan.notify;persistDesk();render();toast(plan.notify?t('时间到时在页面内提醒','시간이 되면 화면에 알려 드려요.','Page reminders on'):t('已关闭页面提醒','화면 알림을 껐어요.','Page reminders off'));break;
    case 'voice':voice();break;
    case 'listen':listen(arg);break;
    case 'parse':parseVoice();break;
    case 'clarify':parseVoice(arg);break;
    case 'useVoice':{
      const next={...draft};if(W.key(next.name)!==W.key(plan.name)){const e=W.findTask(entries,next.name);
        work=W.carry(e);taskSource=e?'history':'';activeFlow='';trial=null;}
      plan=next;persistDesk();closeAndRender();break;
    }
    case 'start':start();break;
    case 'break':takeBreak();break;
    case 'resume':resume();break;
    case 'extend':extend();break;
    case 'more':if(live&&!live.resting){setDeadline(600);changed();}break;
    case 'mute':live.muted=!muted();if(!live.muted){live.notify=true;setDeadline(live.focus*60);}changed();break;
    case 'cue':cueSheet();break;
    case 'clearcue':{
      const next=W.next(live.work);
      live.finishedStep=live.opening===next?.title?next.id:null;
      if(live.finishedStep)W.toggle(live.work,live.finishedStep,Date.now());
      live.finishedCue=live.opening;live.opening='';changed();toast(done(),'undoCue');break;
    }
    case 'undoCue':if(live?.finishedCue&&!live.resting){
      if(live.finishedStep&&live.work.steps.some(s=>s.id===live.finishedStep&&s.done))W.toggle(live.work,live.finishedStep,Date.now());
      live.opening=live.finishedCue;live.finishedCue='';live.finishedStep=null;changed();
    }break;
    case 'activity':draft.activity=draft.activity===n?null:n;
      $$('[data-action^="activity:"]').forEach((b,i)=>{b.classList.toggle('on',draft.activity===i);b.setAttribute('aria-pressed',draft.activity===i);});break;
    case 'saveCue':{
      if(live.resting&&!adjustBreak(live,live.breaks.length-1,$('#breakStart')))break;
      live.cue=$('#cue').value.trim();if(live.resting){live.opening='';Object.assign(lastBreak(live),{cue:live.cue,activity:draft.activity});}
      closeSheet();changed();toast(done());break;
    }
    case 'fatigue':fatigue();break;
    case 'saveFatigue':Object.assign(live,draft);persistLive();closeSheet();toast(done());break;
    case 'end':endSheet();break;
    case 'finish':finish();break;
    case 'reuse':reuse(entries[n]);break;
    case 'continue':reuse(entries[n]);start();break;
    case 'reuseSelected':reuse(selected);break;
    case 'record':if(arg!==undefined)selected=entries[n];record();break;
    case 'filter':recordMode=arg;recordLimit=40;render();(phoneOpen?$('.ios-scroll'):$('.journal-results')).scrollTop=0;break;
    case 'moreRecords':recordLimit+=40;$('#records').innerHTML=recordList();break;
    case 'correct':draft={index:n};sheet('correct',t('实际离开时间','휴식 시작 조정','Actual break start'),`<input id="breakStart" aria-label="${restTitle()}" type="time" value="${timeInput(selected.breaks[n].start)}">${primary('saveCorrection',done(),'check')}`,'record');break;
    case 'saveCorrection':if(adjustBreak(selected,draft.index,$('#breakStart'))){saveEntry(selected);render();record();}break;
    case 'edit':editEntry();break;
    case 'choose':changeChoice(arg,Number(v));break;
    case 'keepTrial':case 'useResult':{
      const k=action==='keepTrial'?'keep':'make';
      draft[k]=!draft[k];node.setAttribute('aria-checked',!!draft[k]);
      if(k==='make')$('#cardPrompt').hidden=!draft[k];break;
    }
    case 'interpret':interpret();break;
    case 'saveEdit':{
      selected.step=$('#nextStep').value.trim();selected.reflection=$('#reflection').value.trim();selected.work.result=$('#takeaway').value.trim();
      if(draft.keep){
        prefs.defaults['task-'+selected.name]={focus:selected.focus,rest:selected.rest};savePrefs();
        if(plan.name===selected.name)applyDefaults(plan.name);
      }
      Object.assign(selected,{experience:draft.experience,timing:draft.timing,difficulty:draft.difficulty});
      const created=draft.make&&!!selected.work.result&&!selected.card;
      if(created)W.card(selected,$('#reviewQuestion').value.trim()||questionFor(selected),selected.work.result,Date.now());
      saveEntry(selected);persistDesk();closeAndRender();toast(created?t('复习卡已存入手记','복습 카드를 기록에 저장했어요.','Recall card saved to Journal.'):done());break;
    }
    case 'delete':sheet('delete',t('删除这条手记？','기록을 삭제할까요?','Delete this entry?'),primary('confirmDelete',t('删除','삭제','Delete'),'trash','danger')+btn('record',t('取消','취소','Cancel'),'plain center'),'record');break;
    case 'confirmDelete':{
      const latest=W.findTask(entries,selected.name)===selected;
      entries=entries.filter(e=>e!==selected);
      if(latest&&!live&&W.key(selected.name)===W.key(plan.name)&&taskSource!=='edited'){
        const replacement=W.findTask(entries,plan.name);
        if(replacement)loadTask(replacement);else{plan.name='';work=W.blank();trial=null;taskSource='';}
      }
      if(!W.findTask(entries,selected.name))delete prefs.defaults['task-'+selected.name];
      if(persistent)vault.saveMany([['entry-'+selected.id,null],['prefs',prefs],['desk',live?null:deskState()]]);
      selected=null;closeAndRender();break;
    }
    case 'rhythm':rhythm();break;
    case 'trial':{
      const d={...draft};loadTask(W.findTask(entries,d.name));trial=d;
      plan={name:d.name,focus:d.focus,rest:d.rest,notify:d.notify};tab='study';persistDesk();closeAndRender();break;
    }
    case 'cards':cards();break;
    case 'practice':cards(true,cardFilter);break;
    case 'newCard':selected=entries[0];makeCard();break;
    case 'makeCard':makeCard();break;
    case 'removeCard':sheet('deleteCard',t('删除复习卡？','복습 카드를 삭제할까요?','Delete this card?'),primary('confirmCard',t('删除','삭제','Delete'),'trash','danger'),'makeCard');break;
    case 'confirmCard':delete selected.card;saveEntry(selected);render();record();break;
    case 'saveCard':{
      const q=$('#q').value.trim(),a=$('#a').value.trim();
      if(!q||!a)return toast(t('请填写问题和答案','질문과 답을 입력하세요.','Add a question and answer.'));
      W.card(selected,q,a,Date.now());saveEntry(selected);render();cards();break;
    }
    case 'reveal':{
      const attempt=$('#attempt');attempt.readOnly=true;
      $('#attemptLabel').hidden=!attempt.value.trim();$('#attemptHint').hidden=true;
      $('#savedAnswer').textContent=selected.card.a;
      $('#answer').hidden=false;node.hidden=true;$('#savedAnswer').focus();break;
    }
    case 'again':case 'remember':W.rate(selected.card,action==='remember',Date.now());saveEntry(selected);render();cards(false,cardFilter);break;
    case 'room':roomSheet();break;
    case 'join':joinRoom(crypto.randomUUID());break;
    case 'leave':announce('leave');room=null;peers.clear();if(live){live.contextChanged=true;persistLive();}closeAndRender();break;
    default:workActions(action,arg,v);
  }
}
let lastTap={};
document.addEventListener('click',e=>{
  if(!ready)return;
  if(e.target===overlay)return closeSheet();
  const node=e.target.closest('[data-action]');
  if(!node||!node.isConnected||node.disabled)return;
  const [action,arg,v]=node.dataset.action.split(':');
  const now=performance.now();
  if(e.isTrusted&&['start','break','resume','finishStep','clearcue','finish','continue','end','lock','lockBreak'].includes(action)){
    if(now-lastTap.time<380&&Math.abs(e.clientX-lastTap.x)<18&&Math.abs(e.clientY-lastTap.y)<18&&e.detail!==0)return;
    lastTap={time:now,x:e.clientX,y:e.clientY};
  }
  if(node.closest('#toast')||action==='tab'||action==='break'||action==='resume')$('#toast').hidden=true;
  actions(action,arg,v,node);
});
document.addEventListener('input',e=>{
  const {id,value}=e.target;
  if(id==='task'&&!e.isComposing)updatePlanName(value);
  if(id==='feedback')feedback.text=value;
  if(id==='parkNote'&&live){live.work.draft=value;persistLive();}
  if((id==='outputNote'||id==='compose')&&live&&W.next(live.work)){
    const current=W.next(live.work);
    current.note=value;
    if($('#phoneNoteLabel'))$('#phoneNoteLabel').textContent=value?phoneStepEdit():stepPrompt(live.work,current);
    const pending=persistLive();
    if(pending&&id==='compose') {
      const indicator=$('#saveIndicator');
      pending.then(()=>{
        if(indicator?.isConnected&&persistent&&current.note===value)indicator.textContent=t('已保存','저장됨','Saved');
      });
    }
  }
  if(id==='cue'&&live){
    live.cue=value;
    if(live.resting){live.opening='';lastBreak(live).cue=value;}
    persistLive();
  }
  if(id==='takeaway')$('#makeFromResult')?.toggleAttribute('hidden',!value.trim());
  if(modal==='saved'&&['nextStep','takeaway','reflection'].includes(id)){
    if(id==='takeaway')selected.work.result=value;
    else selected[id==='nextStep'?'step':'reflection']=value;
    saveEntry(selected);
  }
  if(id==='search'){recordFilter=value;recordLimit=40;$('#records').innerHTML=recordList();$('#records').scrollTop=0;}
  if(id==='spoken'){
    $('#transcript').replaceChildren();
    if($('[data-action="useVoice"]'))$('[data-action="useVoice"]').outerHTML=primary('parse',t('确认时间','시간 확인','Check times'),'check');
  }
  if(id==='minutes')$$('[data-action^="set:"]').forEach(b=>{
    const on=Number(b.dataset.action.split(':')[1])===Number(value);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);
  });
});
document.addEventListener('compositionend',e=>{if(e.target.id==='task')updatePlanName(e.target.value);});
document.addEventListener('change',e=>{
  const {id,value}=e.target;
  if(['language','size','theme'].includes(id)){
    if(id==='language'){
      setLanguage(Number(value));
    }else if(id==='theme'&&presentation){
      const url=new URL(location.href);
      if(value==='light')url.searchParams.delete('theme');else url.searchParams.set('theme',value);
      history.replaceState(history.state,'',url);
    }else{
      prefs[id]=id==='theme'?value:Number(value);savePrefs();
    }
    render();settings();$('#'+id).focus();
  }
  if(id==='rhythmTask')rhythm(Number(value));
});
document.addEventListener('keydown',e=>{
  if(e.isComposing)return;
  if(e.key==='Tab'&&modal){
    const nodes=$$('#overlay button,#overlay a,#overlay input,#overlay textarea,#overlay select,#overlay summary').filter(x=>!x.disabled&&x.getClientRects().length);
    if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes.at(-1)?.focus();}
    else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0]?.focus();}
  }
  if(e.key==='Escape'){if(modal)closeSheet();else if(locked)switchLock();else if(quiet){quiet=false;render();}else e.target.blur();}
  if(e.key==='Enter'){
    if((e.ctrlKey||e.metaKey)&&(e.target.id==='compose'||e.target.id==='outputNote')){
      e.preventDefault();
      if(e.repeat)return;
      actions(e.target.id==='compose'?'finishStep':'writeDone');
      if($('#compose'))$('#compose').focus({preventScroll:true});
      else $('.current-work .complete')?.focus();
      return;
    }
    if(e.target.id==='task')e.target.blur();
    if(e.target.id==='minutes')actions('applyDuration');
    if(e.target.id==='parkNote')actions('savePark');
    if(e.target.id==='routineName')actions('storeRoutine');
  }
  if(!modal&&!locked&&tab==='study'&&live&&!live.resting&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&!e.repeat&&(e.target===document.body||e.target.matches('button'))){
    if(e.key.toLowerCase()==='p')parkSheet();
    if(e.key.toLowerCase()==='f'){quiet=!quiet;render();}
  }
});
document.addEventListener('visibilitychange',()=>{tick();scheduleTick();refreshReviewCount();});
window.addEventListener('pageshow',()=>{if(ready){tick();scheduleTick();refreshReviewCount();}});
window.addEventListener('storage-failed',()=>{persistent=false;render();});
window.addEventListener('storage-conflict',()=>{persistent=false;render();toast(t('另一标签页修改了手记。请先备份。','다른 탭에서 기록이 변경됐어요. 먼저 백업하세요.','Another tab changed the journal. Back up this copy first.'));});
async function boot(){
  guest=/^#room=[a-f0-9-]{36}$/.test(location.hash)&&!!channel;
  try{
    const stored=await vault.open(guest);
    Object.assign(prefs,stored.prefs||{});
    delete prefs.lang; // Older builds persisted the browser language with the study settings.
    entries=stored.entries.sort((a,b)=>b.end-a.end);
    if(stored.current&&!entries.some(e=>e.id===stored.current.id)){
      live=stored.current;live.work??=W.blank();live.muted??=!live.notify;plan=standardPlan(live);
    }else if(stored.desk?.plan){
      ({plan,work,trial,activeFlow,taskSource}=stored.desk);
    }else if(entries.length)loadTask(entries[0]);
    persistent=!guest;
  }catch{persistent=false;}
  prefs.fast=live?.speed||1;
  if(live?.focusLock&&!live.resting){locked=true;prefs.focusLock=true;}
  ready=true;render();
  if(guest)joinRoom(location.hash.slice(6));
  if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});
}
boot();
