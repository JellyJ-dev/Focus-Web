'use strict';
// The URL selects one layout. Both layouts use the same session and the same clock.
const demoRates=[1,10,60,180,300];
const phoneRoute=()=>new URLSearchParams(location.search).get('mode')==='iphone';
let phoneOpen=phoneRoute();
const phoneTitle=()=>t('iPhone 模式','iPhone 모드','iPhone mode');
const rateLabel=()=>t('时间倍速','시간 배속','Timer speed');
const phoneStepEdit=()=>t('编辑笔记','메모 편집','Edit note');
function displaySwitch(){
  const label=t('显示模式','화면 모드','Display mode');
  return `<div class="display-switch" role="group" aria-label="${label}">
    ${btn('display:desktop',icon('desktop',17)+t('桌面','데스크톱','Desktop'),'display-option',`aria-pressed="${!phoneOpen}"`)}
    ${btn('display:iphone',icon('phone',17)+'iPhone','display-option',`aria-pressed="${phoneOpen}"`)}
  </div>`;
}
function showDisplay(iphone,fromHistory=false){
  if(iphone===phoneOpen)return;
  if(modal)closeSheet();
  phoneOpen=iphone;
  if(!fromHistory){
    const url=new URL(location.href);
    url.searchParams.set('mode',iphone?'iphone':'desktop');
    try {history.pushState(null,'',url);} catch { /* File previews may disallow history. */ }
  }
  render();
  window.scrollTo(0,0);
  $('[data-action="display:'+(iphone?'iphone':'desktop')+'"]')?.focus({preventScroll:true});
}
window.addEventListener('popstate',()=>{
  if(!ready)return;
  const lang=languageFromURL(), changed=lang!==languageIndex;
  languageIndex=lang;
  applyAppearance();
  if(phoneRoute()!==phoneOpen)showDisplay(phoneRoute(),true);
  else if(changed)render();
});
// Phone sheets stay within the device. Preserve the same dialog and input elements on a redraw.
function attachSheet(){
  const host=$('#phonePreview .ios-display')||screenEl;
  if(overlay.parentElement!==host)host.append(overlay);
  updateSheetFocus();
}
function updateSheetFocus(){
  const inside=app.contains(overlay);
  app.inert=!!modal&&!inside;
  if(inside)for(const region of $$('.ios-surface,.outside-mode,.demo-bar'))region.inert=!!modal;
}
function demoBar(){
  const title=rateLabel();
  return `<footer class="demo-bar" aria-label="${t('演示控制','시연 도구','Demo controls')}">
    <div class="pace-controls">
      <span class="pace-label">${icon('fast',16)}${title}</span>
      <div class="pace-buttons" role="group" aria-label="${title}">${demoRates.map(n=>
        btn('speed:'+n,n+'×','pace-option',`aria-pressed="${speed()===n}" aria-label="${t(n+' 倍速',n+'배속',n+' times speed')}"`)).join('')}</div>
    </div>
    <span class="pace-estimate" data-estimate></span>
  </footer>`;
}
function refreshDemoRate(){
  for(const el of $$('[data-action^="speed:"]')){
    const on=Number(el.dataset.action.split(':')[1])===speed();
    el.setAttribute('aria-pressed',on);
    if(el.classList.contains('tag'))el.classList.toggle('on',on);
  }
}
function tickPreview({now,left,digits,until,fraction,phaseText,smallText}){
  const set=(query,value)=>{const field=$(query);if(field&&field.textContent!==value)field.textContent=value;};
  const pace=speed();
  const real=fmt(Math.ceil(left/pace));
  const estimate=pace===1?t('实时','실시간','Real time'):muted()?t('计时演示','시연 중','Demo mode'):
    !left?t('等待操作','선택 대기 중','Waiting'):
    live?t('实际剩余 '+real,'실제 남은 시간 '+real,real+' in real time'):
      t(min(plan.focus)+' → '+real,min(plan.focus)+' → '+real,min(plan.focus)+' → '+real);
  set('[data-estimate]',estimate);
  if(!phoneOpen)return;
  set('[data-phone-clock]',clock(now));
  if(locked)return;
  if(tab!=='study'||!live)return;
  set('[data-phone-phase]',phaseText);
  set('[data-phone-timer]',digits);
  set('[data-phone-until]',until);
  if(smallText)set('[data-phone-small]',smallText);
  const bar=$('[data-phone-progress]');
  if(bar)bar.style.width=100*fraction+'%';
  const ask=$('[data-phone-checkin]');
  if(ask)ask.hidden=!expired();
}
function phoneStatus(){
  return `<div class="ios-status" aria-hidden="true"><span data-phone-clock>${clock(Date.now())}</span>
    <i></i><svg width="55" height="14" viewBox="0 0 60 14" fill="currentColor">
      <rect x="0" y="8" width="3" height="5" rx="1"/><rect x="4" y="6" width="3" height="7" rx="1"/><rect x="8" y="3.5" width="3" height="9.5" rx="1"/><rect x="12" y="1" width="3" height="12" rx="1"/>
      <path d="M18 4Q26-3 34 4L32.2 6Q26 1 19.8 6ZM21.1 7.4Q26 3.2 31 7.4L29.2 9.5Q26 6.9 22.9 9.5ZM24 10.8Q26 9.2 28.2 10.8L26 13Z"/>
      <rect fill="none" x="37" y="2" width="20" height="10" rx="3" stroke="currentColor" opacity=".6"/><rect x="38.5" y="3.5" width="17" height="7" rx="2"/><path d="M58 5Q61 7 58 9Z"/></svg></div>`;
}
function phonePlan(){
  const previous=W.findTask(entries,plan.name)?.step;
  const edit=work.steps.length?t('编辑步骤','단계 편집','Edit steps'):t('自己写步骤','직접 단계 적기','Add your own steps');
  return `<div class="ios-modes">${Object.entries(modes()).map(([id,p])=>btn('mode:'+id,
    icon(p.symbol,14)+p.label,'ios-mode',`aria-pressed="${work.kind===id}"`)).join('')}
    ${symbolButton('routines','layers',templateTitle())}</div>
    ${work.steps.length?`<ol class="ios-steps">${work.steps.slice(0,3).map(s=>`<li>${esc(s.title)}</li>`).join('')}</ol>`:''}
    ${btn('editSteps',icon(work.steps.length?'pen':'plus',16)+edit,'ios-link')}
    ${btn('taskCards',icon('cards',16)+'<span data-review-count></span>','ios-link','hidden')}
    ${previous&&previous!==work.steps[0]?.title?phoneCue(previous):''}
    ${trial?btn('cancelTrial',icon('back',15)+undoLabel()+' · '+min(plan.focus)+' / '+min(plan.rest),'ios-link'):''}
    <div class="ios-times"><div>${['focus','rest'].map(k=>btn('duration:'+k,
      `<span>${durationName(k)}</span>${icon('both',14)}<b>${min(plan[k])}</b>`,'ios-time')).join('')}</div>
      <div class="ios-ratio"><i style="width:${100*plan.focus/(plan.focus+plan.rest)}%"></i></div></div>
    ${toggle('notify',t('轻声提醒','조용한 알림','Gentle reminders'),plan.notify,'bell')}
    ${focusLockSwitch()}`;
}
function phoneSetup(){
  const label=t('本次目标','이번 목표','Your goal');
  return `<div class="ios-setup"><div class="ios-line"><label for="task">${icon('pen',15)}${label}</label>
    ${entries.length?btn('recent',t('最近任务','최근 작업','Recent'),'ios-link'):''}</div>
    <div class="ios-task-field"><input id="task" placeholder="${t('想完成什么？','무엇을 끝낼까요?','What will you finish?')}" autocomplete="off" enterkeyhint="done" spellcheck="false" maxlength="90" value="${esc(plan.name)}">
    ${symbolButton('voice',Speech?'mic':'command',voiceTitle())}</div>
    <div id="phonePlan">${phonePlan()}</div></div>`;
}
function phoneCue(text){
  return `<div class="ios-cue"><strong>${icon('book',15)}${cueLabel()}</strong><p>${esc(text)}</p></div>`;
}
function phoneClock(resting){
  const top=resting?t('剩余休息时间','남은 휴식 시간','Break remaining'):
    muted()?t('已专注','집중한 시간','Study time'):t('距离下次提醒','다음 점검까지','Until your check-in');
  const bell=muted()?t('重新开始提醒','알림 다시 켜기','Restart reminders'):t('暂停本次提醒','이번 알림 끄기','Mute check-ins');
  return `<div class="ios-clock${resting?' resting':''}">
    <div class="ios-line"><strong>${top}</strong>${resting?icon('cup',19):symbolButton('mute',muted()?'mute':'bell',bell)}</div>
    <div class="ios-time-left" data-phone-timer></div>
    ${!muted()?'<div class="ios-ratio"><i data-phone-progress></i></div>':''}
    <small>${icon(muted()?'mute':'clock',14)}<span data-phone-until></span></small>
  </div>`;
}
function phoneStep(){
  const w=live.work,s=W.next(w),question=W.studyQuestion(w);
  const goal=live.name||t('自由专注','자유 집중','Open focus');
  let next='';
  if(w.small){
    next=`<div class="ios-step"><strong data-phone-small></strong><h3>${esc(w.small.title)}</h3>
      ${btn('tinyDone',icon('back',16)+t('回到原步骤','원래 단계로','Back to my step'),'ios-link')}</div>`;
  }else if(live.opening){
    next=phoneCue(live.opening)+btn('clearcue',icon('circle',16)+t('已完成','했어요','Mark done'),'ios-link');
  }else if(s){
    next=`<div class="ios-step"><strong>${icon('book',14)}${nowTitle()}</strong><h3>${esc(s.title)}</h3>
      ${question&&[1,2].includes(s.index)?`<p>${esc(question)}</p>`:''}
      <div class="ios-links">
        ${btn('workNote',icon('pen',16)+`<span id="phoneNoteLabel">${s.note?phoneStepEdit():stepPrompt(w,s)}</span>`,'ios-link')}
        ${btn('finishStep',icon('circle',16)+markLabel(),'ios-link')}</div></div>`;
  }else if(w.steps.length){
    next=`<div class="ios-step"><strong>${icon('checked',15)}${t('计划已完成','계획을 마쳤어요','All steps finished')}</strong>
      ${btn('end',icon('check',16)+t('收尾并保存','마무리하고 저장','Finish and save'),'ios-link')}</div>`;
  }
  return `<div class="ios-line ios-goal"><span>${esc(goal)}</span>
    ${w.steps.length?btn('stepList',W.finished(w).length+' / '+w.steps.length+icon('down',14),'ios-link',`aria-label="${planTitle()} ${W.finished(w).length}/${w.steps.length}"`):''}
    ${symbolButton('quiet',quiet?'shrink':'expand',quiet?t('显示全部','모두 보기','Show controls'):t('极简模式','몰입 모드','Quiet view'))}</div>
    ${next}
    ${!s&&!w.small&&!live.opening?btn('editSteps',icon('plus',16)+t('添加步骤','단계 추가','Add a step'),'ios-link'):''}
    ${!quiet?`<div class="ios-links ios-tools">${btn('park',icon('inbox',16)+parkTitle()+(pendingLater(live).length?' ('+pendingLater(live).length+')':''),'ios-link')}
      ${!w.small?btn('tiny',icon('sprout',16)+stuckTitle(),'ios-link'):''}</div>`:''}`;
}
function phoneSession(){
  const r=live.resting;
  const end=btn('end',t('结束专注','집중 종료','End session'),'ios-link ios-end');
  return `<div class="ios-session">
    <div class="ios-line"><h2 data-phone-phase>${phase()}</h2>${end}</div>
    ${r?`${live.name?`<p class="ios-subtitle">${esc(live.name)}</p>`:''}${cueFor(live)?phoneCue(cueFor(live)):''}`:phoneStep()}
    ${r||!quiet?phoneClock(r):''}
    ${r?btn('extend',`<span>${extendLabel()}</span>`+icon('plus',17),'ios-primary ios-extend'):
      `<div class="ios-links" data-phone-checkin hidden>${btn('more',icon('plus',16)+t('再专注 10 分钟','10분 더 집중','Focus 10 more min'),'ios-link')}
        ${btn('fatigue',t('记录疲劳','피로도 기록','Rate fatigue'),'ios-link')}</div>`}
    ${btn('cue',icon('book',16)+`<span>${r?t('休息详情','휴식 정보','Break details'):live.cue?esc(live.cue):t('留下返回提示','다시 시작할 메모','Leave a return note')}</span>`+icon(r?'next':'pen',15),'ios-link ios-details')}
  </div>`;
}
function phoneView(){
  const study=tab==='study',r=live?.resting;
  const action=!live?'start':r?'resume':'break';
  const label=!live?startLabel():r?resumeLabel():restLabel();
  const body=locked?lockScreen():`
    <div class="ios-brand"><span>Focus</span>${symbolButton('settings','gear',settingsTitle())}</div>
    <main class="ios-scroll" data-screen="${study?action+(live?.work?.small?'small':W.next(live?.work)?.id||''):'journal'}">
      ${!study?journal(true):live?phoneSession():phoneSetup()}
    </main>
    ${study?btn(action,`<span>${label}</span>`+icon(!live?(prefs.focusLock?'lock':'arrow'):r?'back':'cup',18),live&&!r&&W.next(live.work)?'ios-primary ios-main ios-pause':'ios-primary ios-main'):''}
    <nav class="ios-tabs" aria-label="${phoneTitle()}">
      ${['study','journal'].map(k=>btn('tab:'+k,icon(k,18)+(tabName(k)),'ios-tab',k===tab?'aria-current="page"':'')).join('')}
    </nav>`;
  return `<div class="outside-mode">${displaySwitch()}</div>
    <div class="phone-stage">
    <section class="phone-preview" id="phonePreview" aria-label="${phoneTitle()}">
      <div class="phone-case"><div class="ios-display">
        <div class="ios-surface">${phoneStatus()}${body}</div>
      </div></div>
    </section>
  </div>`;
}
