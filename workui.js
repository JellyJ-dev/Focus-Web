'use strict';
// Guided plans use local, editable examples. A template never calls a service.
const W=FocusWork;
let work=W.blank(), activeFlow='', taskSource='', quiet=false;
const modes=()=>({
  read:{symbol:'study',label:t('阅读','읽기','Read'),name:t('读完一节','한 절 읽기','Read a section'),
    steps:[t('看标题，写下一个想弄懂的问题','제목을 보고 궁금한 점 하나 적기','Write one question the heading raises'),
      t('读完这节，标出能回答问题的句子','한 절을 읽고 답이 되는 문장 표시하기','Read the section and mark the answer'),
      t('合上书，用自己的话回答','책을 덮고 내 말로 답하기','Close the book and answer in your own words')],
    tiny:[t('只读第一个小标题','첫 소제목만 읽기','Read just the first heading'),t('圈出一个关键词','핵심 단어 하나 표시하기','Underline one key word'),t('先说出还记得的一个词','기억나는 단어 하나 말하기','Say one word you remember')],
    question:t('这节的核心观点是什么？','핵심 주장은 무엇이었나요?','What was the main idea?')},
  solve:{symbol:'solve',label:t('解题','문제 풀이','Solve'),name:t('解一道题','한 문제 풀기','Solve a problem'),
    steps:[t('圈出已知条件和要求的量','주어진 조건과 구할 값 표시하기','Identify the givens and the unknown'),
      t('不看答案，独立推导一遍','해설 없이 한 번 풀기','Work it out without looking at the solution'),
      t('验算，写下最容易出错的一步','검산하고 실수하기 쉬운 곳 적기','Check the result and note a potential mistake')],
    tiny:[t('只抄下题目最后一句','문제의 마지막 문장만 적기','Copy the last line of the problem'),t('写一个可能用到的公式','쓸 만한 공식 하나 적기','Write one formula you might need'),t('先检查答案的单位','답의 단위부터 확인하기','Check the units first')],
    question:t('这道题最容易在哪一步出错？','어느 단계에서 실수하기 쉬웠나요?','Which step is easiest to get wrong?')},
  write:{symbol:'pen',label:t('写作','글쓰기','Write'),name:t('写完一段','한 문단 쓰기','Write a paragraph'),
    steps:[t('用一句话写清要表达的观点','한 문장으로 주장 적기','State the point in one sentence'),
      t('举一个能说明观点的例子','주장을 뒷받침할 예시 하나 쓰기','Add one example that supports it'),
      t('读一遍，删去多余的词','소리 내어 읽고 군더더기 덜기','Read it aloud and cut unnecessary words')],
    tiny:[t('先写一个不完美的开头','다듬지 말고 첫 문장 쓰기','Write a rough opening'),t('列出一个具体的人或场景','구체적인 인물이나 장면 하나 적기','Name a person or a scene'),t('只读第一句','첫 문장만 읽기','Read just the first sentence')],
    question:t('这段话用什么例子说明了观点？','어떤 예시로 주장을 뒷받침했나요?','Which example supports the point?')}
});
const planTitle=()=>t('行动步骤','작업 순서','Steps');
const laterTitle=()=>t('稍后处理','나중에 할 일','For later');
const parkTitle=()=>t('暂存想法','생각 보관','Park a thought');
const stuckTitle=()=>t('卡住了？','막혔나요?','Stuck?');
const nowTitle=()=>t('现在只做这一步','지금 할 한 가지','Just this step');
const undoLabel=()=>t('撤销','되돌리기','Undo');
const editTitle=()=>t('编辑步骤','단계 편집','Edit steps');
const templateTitle=()=>t('我的流程','내 작업 순서','My routines');
const markLabel=()=>t('完成这一步','이 단계 완료','Finish step');
const focusTitle=()=>t('专注','집중','Focus');
const restTitle=()=>t('休息','휴식','Break');
const resultTitle=()=>t('留下一个收获','한 줄로 남기기','One takeaway');
const resultPrompt=e=>modes()[e.work?.kind]?.question||t('今天最想记住什么？','오늘 기억하고 싶은 한 가지는 무엇인가요?','What do you want to remember?');
const questionFor=e=>W.studyQuestion(e.work)||[e.name,resultPrompt(e)].filter(Boolean).join(' · ');
function stepPrompt(w,s) {
  return ({
    read:[t('写下问题','질문 적기','Write a question'),t('摘录一句话','문장 발췌','Save a quote'),t('试着回答','내 답 적기','Write my answer')],
    solve:[t('记下条件','조건 적기','Note the givens'),t('写下推导','풀이 적기','Show my work'),t('记下易错点','실수 적기','Note a pitfall')],
    write:[t('写下观点','주장 적기','Draft a point'),t('写下例子','예시 적기','Add an example'),t('留下定稿','완성본 적기','Write final text')]
  })[w.kind]?.[s?.index]||t('写笔记','메모 남기기','Add a note');
}
function stepNotes(w){
  return W.context(w).map(s=>`<div class="source-note"><small>${esc(s.title)}</small><p>${esc(s.note)}</p></div>`).join('');
}
function workNote(){
  const w=live.work,s=W.next(w);
  if(!s)return;
  const question=W.studyQuestion(w);
  const hide=w.kind==='read'&&s.index===2;
  const label=stepPrompt(w,s);
  sheet('workNote',label,`
    <p>${esc(hide&&question?question:s.title)}</p>
    ${!hide&&W.context(w).length?`<details ${w.kind==='write'?'open':''}><summary>${t('前面写的内容','앞 단계에서 쓴 내용','Previous notes')}</summary>${stepNotes(w)}</details>`:''}
    ${textArea('outputNote',label,s.note,5)}
    <small>${t('输入时自动保存，计时继续。','쓰는 동안 자동으로 저장돼요. 타이머는 계속돼요.','Autosaves as you type. The timer continues.')}</small>
    ${primary('writeDone',markLabel(),'check')}
    ${btn('close',t('留在这一步','이 단계 계속하기','Stay on this step'),'plain center')}`);
  $('#outputNote').focus();
}
const pendingLater=e=>e.work?.later.filter(x=>!x.done)||[];
const currentWork=()=>live?live.work:work;
const activeStep=()=>W.next(currentWork());
const cueFor=e=>e.cue||e.opening||e.work?.small?.title||W.next(e.work)?.title||'';
const netSteps=e=>e.work?.steps.length? t('完成 '+W.finished(e.work).length+' / '+e.work.steps.length+' 步',W.finished(e.work).length+' / '+e.work.steps.length+'단계 완료',W.finished(e.work).length+' / '+e.work.steps.length+' steps done'):'';
function deskState(){return {plan,work,activeFlow,taskSource,trial};}
const persistDesk=()=>{if(!live)persist('desk',deskState());};
const rememberWork=()=>live?persistLive():persistDesk();
const updateWork=()=>{rememberWork();render();};
function findTemplateLabel() {
  return modes()[work.kind]?.name || (prefs.routines||[]).find(x=>x.id===activeFlow)?.name;
}
function setupPlan() {
  const list=work.steps;
  const preset=modes();
  const last=W.findTask(entries,plan.name);
  const due=entries.filter(e=>W.key(e.name)===W.key(plan.name)&&e.card?.due<=Date.now()).length;
  const next=last?.step;
  return `<section class="brief">
    <div class="between overline"><label for="task">${t('本次目标','이번 목표','Your goal')}</label>
      ${entries.length?btn('recent',icon('history',16)+t('最近任务','최근 작업','Recent'),'plain small'):''}
    </div>
    <div class="goal-field"><input id="task" maxlength="90" type="text" autocomplete="off" spellcheck="false" value="${esc(plan.name)}" placeholder="${t('想完成什么？','무엇을 끝낼까요?','What will you finish?')}" enterkeyhint="done">
        ${btn('voice',icon(Speech?'mic':'command',20),'iconbtn',`title="${voiceTitle()}" aria-label="${voiceTitle()}"`)}
    </div>
    <div class="templates">${Object.entries(preset).map(([id,p])=>btn('mode:'+id,icon(p.symbol,17)+p.label,'choice'+(work.kind===id?' picked':''),`aria-pressed="${work.kind===id}"`)).join('')}
      ${btn('routines',icon('layers',18),'iconbtn routines',`title="${templateTitle()}" aria-label="${templateTitle()}"`)}
    </div>
    <div id="planContent">
    ${next&&next!==list[0]?.title?`<div class="bookmark"><span>${icon('book',16)}${t('上次停在这里','이어서 할 일','Where you left off')}</span><p>${esc(next)}</p></div>`:''}
    ${list.length?`<div class="between overline"><span>${planTitle()}</span>${btn('editSteps',icon('pen',15)+t('编辑','편집','Edit'),'plain small')}</div>
        <ol class="preview-steps">${list.slice(0,3).map((s,i)=>`<li><span>${i+1}</span><span>${esc(s.title)}</span></li>`).join('')}</ol>
        ${list.length>3?btn('editSteps',t('查看全部 '+list.length+' 步','전체 '+list.length+'단계 보기','See all '+list.length+' steps'),'plain small'):''}`:
      `<div class="plan-empty"><p>${t('选择上面的任务类型，自动列出三步计划。','위에서 유형을 고르면 세 단계를 제안해요.','Pick a routine above for three suggested steps.')}</p>
        ${btn('editSteps',icon('plus',18)+t('自己写步骤','직접 단계 적기','Add your own steps'),'plain')}</div>`}
    ${due?btn('taskCards',icon('cards',17)+t('复习 '+due+' 张卡片',due+'장 복습하기','Review '+due+' due'),'plain'):''}
    ${trial?`<div class="between trial"><span>${t('本次试用','이번에만 적용','Trying once')} · ${min(trial.focus)} / ${min(trial.rest)}</span>${btn('cancelTrial',undoLabel(),'plain')}</div>`:''}
    </div>
  </section>`;
}
function chooseMode(kind,force=false) {
  const template=modes()[kind]||prefs.routines.find(x=>x.id===kind);
  if(!template&&kind!=='none')return;
  const clear=kind==='none'||kind===activeFlow;
  const isDefault=activeFlow&&modes()[activeFlow]&&!work.steps.some(s=>s.note)&&!work.prior?.length&&JSON.stringify(work.steps.map(x=>x.title))===JSON.stringify(modes()[activeFlow].steps);
  if(work.steps.length&&!isDefault&&!force) {
    sheet('replace',t('替换当前步骤？','현재 단계를 바꿀까요?','Replace these steps?'),
      `<p>${t('已保存的手记和流程不会改变。','기록과 저장한 작업 순서는 유지돼요.','Saved routines and journal entries will stay intact.')}</p>`+
      primary('replace:'+kind,clear?t('清空步骤','단계 지우기','Clear steps'):t('替换步骤','단계 바꾸기','Replace steps'),'check')+
      btn('close',t('保留原步骤','그대로 두기','Keep my steps'),'plain center'));return;
  }
  const oldName=findTemplateLabel();
  if(!plan.name.trim()||plan.name===oldName)plan.name=clear?'':template.name;
  activeFlow=clear?'':kind;
  work=clear?W.blank():W.prepare(template.kind??kind,template.steps);
  if(!clear&&template.focus){plan.focus=template.focus;plan.rest=template.rest;trial=null;}
  taskSource='edited';closeSheet();updateWork();
}
function routines() {
  const items=prefs.routines.map((r,i)=>`<div class="routine-row">
    ${btn('loadRoutine:'+i,`<strong>${esc(r.name)}</strong><small>${min(r.focus)} / ${min(r.rest)} · ${r.steps.length} ${t('步','단계','steps')}</small>`,'item stack tight grow')}
    ${btn('removeRoutine:'+i,icon('trash',18),'iconbtn',`aria-label="${t('删除流程','작업 순서 삭제','Delete routine')} ${esc(r.name)}"`)}</div>`).join('');
  const title=t('保存当前流程','현재 순서 저장','Save this routine');
  sheet('routines',templateTitle(),`<p class="sub">${t('保存常用步骤和时间，下次可以直接套用。','자주 쓰는 단계와 시간을 저장해 다시 사용하세요.','Save your steps and times to reuse for a new goal.')}</p>
    ${items}
    ${work.steps.length?primary('saveRoutine',title,'plus'):primary('editSteps',t('新建步骤','단계 만들기','Create steps'),'plus')}`);
}
function saveRoutine() {
  sheet('routineName',t('给流程命名','작업 순서 이름','Name this routine'),
    `<input id="routineName" maxlength="64" value="${esc(plan.name.slice(0,64))}" aria-label="${templateTitle()}" placeholder="${t('例如，每周读论文','예) 주간 논문 읽기','e.g. Weekly paper review')}">`+
    primary('storeRoutine',t('保存流程','저장','Save routine'),'check'),'routines');
}
function storeRoutine() {
  const name=$('#routineName').value.trim();
  if(!name||!work.steps.length)return toast(t('请输入名称','이름을 입력하세요.','Enter a name.'));
  if(prefs.routines.some(x=>W.key(x.name)===W.key(name)))return toast(t('请换一个名称','다른 이름을 입력하세요.','Choose a different name.'));
  prefs.routines.unshift({id:crypto.randomUUID(),name,focus:plan.focus,rest:plan.rest,kind:work.kind,steps:work.steps.map(x=>x.title)});
  savePrefs();closeSheet();render();toast(t('已保存，可在「我的流程」中使用。','저장했어요. 내 작업 순서에서 불러올 수 있어요.','Saved to My routines.'));
}
function editSteps() {
  const w=currentWork();
  const titles=W.pending(w).map(s=>s.title);
  const placeholder=t('例如，标出第一段的论点','예) 첫 문단의 주장에 밑줄 긋기','e.g. Underline the main point');
  sheet('editSteps',editTitle(),`<p class="sub">${t('每行一步，也可以粘贴清单。已完成的步骤会保留。','한 줄에 한 단계씩 적거나 목록을 붙여 넣으세요. 끝낸 단계는 남아 있어요.','One action per line. Paste a checklist if you have one. Completed steps stay in your journal.')}</p>
     <textarea id="stepsText" rows="7" spellcheck="false" autocomplete="off" aria-label="${planTitle()}" placeholder="${placeholder}">${esc(titles.join('\n'))}</textarea>
     ${primary('applySteps',t('保存步骤','단계 저장','Save steps'),'check')}
     ${live?'':btn('applyAndSave',icon('layers')+t('另存为常用流程','자주 쓰는 순서로 저장','Save as a routine'),'plain center')}`);
}
function applySteps(save) {
  const w=currentWork();
  const titles=W.fromLines($('#stepsText').value);
  if(save&&!titles.length)return toast(t('先写下一个步骤','단계를 먼저 입력하세요.','Add a step first.'));
  W.replacePending(w,titles);
  if(!live)taskSource='edited';
  closeSheet();updateWork();if(save)saveRoutine();
}
function smallStep() {
  const w=live.work, first=W.next(w);
  const mode=modes()[w.kind];
  const i=first?.index;
  const hint=w.small?.title||mode?.tiny[i]||t('打开材料，先写一个关键词','자료를 열고 단어 하나 적기','Open the material and write one word');
  sheet('tiny',t('先试两分钟','딱 2분만 해보기','Try two minutes'),
    `<p class="sub">${t('把卡住的地方改成一个小动作。原计时继续，不会自动完成步骤。','당장 할 수 있는 작은 행동으로 줄여 보세요. 원래 타이머는 계속돼요.','Choose one small action. Your focus timer keeps running and you decide when you’re done.')}</p>
    ${first?`<p>${esc(first.title)}</p>`:''}
    <textarea id="tiny" rows="2" maxlength="240" aria-label="${nowTitle()}">${esc(hint)}</textarea>
    ${primary('beginTiny',t('试 2 分钟','2분 시작','Start 2 minutes'))}`);
}
function tinyContent() {
  const w=live.work;
  return `<section class="tiny-block"><div class="between overline"><span data-small></span>${btn('cancelTiny',icon('close',16),'iconbtn',`aria-label="${closeTitle()}"`)}</div>
    <h2>${esc(w.small.title)}</h2>${btn('tinyDone',icon('check')+t('回到原步骤','원래 단계로','Back to my step'),'plain')}</section>`;
}
function parkSheet() {
  sheet('park',parkTitle(),`<p class="sub">${t('先放在这里，结束后再处理。计时继续。','여기에 맡겨 두고 끝난 뒤 확인하세요. 시간은 계속 흘러요.','Set it aside until you finish. The timer keeps running.')}</p>
    <input type="text" maxlength="240" id="parkNote" enterkeyhint="done" autocomplete="off" value="${esc(live.work.draft||'')}" placeholder="${t('例如，查一下参考书','예) 참고 문헌 찾아보기','e.g. Look up a reference')}" aria-label="${parkTitle()}">
    ${primary('savePark',t('记下并返回','적고 돌아가기','Save and return'),'back')}
    ${live.work.later.length?btn('activeLater',laterTitle()+' ('+pendingLater(live).length+')','plain center'):''}`);
  $('#parkNote').focus();
}
function laterRows(e,context) {
  return e.work.later.map((item,i)=>`<div class="later-row">
    ${item.promoted?icon('check',18):btn('laterDone:'+context+':'+i,icon(item.done?'checked':'circle',21),'iconbtn',`aria-pressed="${!!item.done}" aria-label="${esc(item.title)}"`)}
    <span class="grow ${item.done?'strike':''}">${esc(item.title)}</span>
    ${!item.done?btn('promote:'+context+':'+i,icon('plus',16)+t('加到计划','단계로','Add step'),'plain small'):''}</div>`).join('');
}
function allLater() {
  const list=entries.map((e,i)=>pendingLater(e).length?`<div class="stack tight"><h3>${entryName(e)}</h3>${laterRows(e,i)}</div>`:'').join('');
  sheet('later',laterTitle(),list||`<p>${t('都处理好了。','모두 정리했어요.','All caught up.')}</p>`);
}
function laterAction(mode,context,n) {
  const e=context==='active'?live:context==='entry'?selected:entries[Number(context)];
  const thought=e?.work?.later[n]; if(!thought||thought.promoted||(mode==='promote'&&thought.done))return;
  if(mode==='promote'&&context!=='active'){
    const latest=W.findTask(entries,e.name);
    if(!latest||latest!==e) {
      // A thought from an old entry belongs to the latest plan for the same task.
      if(!latest)return;
      if(!latest.work)latest.work=W.blank();
      latest.work.steps.push(W.step(thought.title));
      thought.done=Date.now();thought.promoted=true;
      saveEntry(latest);
    } else W.later(e.work,thought.id,'step',Date.now());
    if(live&&W.key(live.name)===W.key(e.name)) {
      live.work.steps.push(W.step(thought.title));persistLive();
    } else if(W.key(plan.name)===W.key(e.name)) {
      work.steps.push(W.step(thought.title));if(!live)persistDesk();
    }
  } else W.later(e.work,thought.id,mode==='laterDone'?'toggle':'step',Date.now());
  if(context==='active'){persistLive();render();activeLater();}
  else {
    saveEntry(e);render();
    if(context==='entry')record();else allLater();
  }
  if(mode==='promote')toast(t('已加入这项任务的步骤','이 작업의 단계에 추가했어요.','Added to this task’s steps.'));
}
function activeLater(){sheet('activeLater',laterTitle(),laterRows(live,'active'),'park');}
function stepList() {
  const previous=[...(live.work.prior||[]),...(live.work.removedNotes||[]),...live.work.steps.filter(s=>s.note)];
  const notes=previous.length?`<details><summary>${t('查看笔记','메모 보기','View notes')}</summary>${previous.map(s=>`<div class="source-note"><small>${esc(s.title)}</small><p>${esc(s.note)}</p></div>`).join('')}</details>`:'';
  sheet('stepList',planTitle(),`<div class="stack tight">${live.work.steps.map((s,i)=>btn('toggleStep:'+i,icon(s.done?'checked':'circle',22)+`<span class="${s.done?'strike':''}">${esc(s.title)}</span>`,'item step-row',`aria-pressed="${!!s.done}"`)).join('')}</div>`+notes+primary('editSteps',editTitle(),'pen','secondary')+primary('close',done(),'check'));
}
function toggleStep(index,show=false) {
  if(live?.resting||!live?.work.steps[index])return;
  const s=live.work.steps[index];
  const was=!!s.done;
  W.toggle(live.work,s.id,Date.now());
  if(!was&&live.opening===s.title)live.opening='';
  updateWork();
  if(show)stepList();
  else toast((was?t('已恢复步骤','단계를 복원했어요.','Step restored'):netSteps(live)),was?'':'undoStep:'+index);
}
function workspace(w,s) {
  const label=stepPrompt(w,s);
  const hints={
    read:[t('我想弄懂……','궁금한 점을 적어 보세요.','I want to find out…'),t('哪句话最能回答这个问题？','어떤 문장이 답의 근거가 되나요?','Which sentence helps answer your question?'),t('不看原文，试着写下答案。','책을 보지 않고 떠오르는 대로 써 보세요.','Try answering from memory.')],
    write:[t('我想说的是……','하고 싶은 말 한 줄을 적어 보세요.','The point I want to make is…'),t('例如……','구체적인 예를 들어 보세요.','For example…'),t('把观点和例子连成一段。','주장과 예시를 한 문단으로 다듬어 보세요.','Bring your point and example together.')],
    solve:[t('已知什么？要求什么？','알고 있는 값과 구할 값을 적어 보세요.','What do you know and what do you need?'),t('写出第一步推导。','첫 식부터 적어 보세요.','Start with one equation.'),t('下次要留意什么？','다음에 꼭 확인할 부분은 무엇인가요?','What will you double-check next time?')]
  };
  const hint=hints[w.kind]?.[s.index]||t('写下进展或想法，可留空。','생각이나 진행 상황을 남겨도 좋아요.','Jot down an idea or record your progress.');
  const saved=persistent?t('自动保存','자동 저장','Autosave'):t('仅本次','임시 저장','Temporary');
  const expand=t('展开书写','넓게 쓰기','Expand editor');
  const useEarlier=(w.kind==='write'||w.kind==='solve')&&W.context(w).length;
  return `${useEarlier?`<details class="prior-notes"><summary>${t('查看前面的笔记','앞에서 쓴 내용 보기','View previous notes')}</summary>${stepNotes(w)}</details>`:''}
    <div class="workspace">
      <div class="between"><label for="compose">${icon('pen',16)}${label}</label>
        <span class="row"><small id="saveIndicator">${saved}</small>${symbolButton('workNote','expand',expand)}</span></div>
      <textarea id="compose" autocomplete="off" spellcheck="false" rows="3" maxlength="800" placeholder="${hint}">${esc(s.note||'')}</textarea>
    </div>
    <div class="step-actions">${btn('finishStep',icon('check',18)+markLabel(),'plain complete',`aria-keyshortcuts="Control+Enter Meta+Enter"`)}</div>`;
}
function workSession() {
  const e=live,w=e.work,r=e.resting,s=W.next(w),count=W.finished(w).length;
  const note=e.cue||e.opening;
  const title=r?t('休息后继续','쉬고 나서 할 일','When you get back'):nowTitle();
  const display=r?cueFor(e):e.opening||s?.title||'';
  const finished=!s&&w.steps.length;
  const doneText=t('计划已完成','계획을 마쳤어요','All steps finished');
  const first=e.name||t('自由专注','자유 집중','Open focus');
  return `<section class="brief current-work">
    <div class="overline between">${iconLabel(r?'cup':'focus',first===e.name?esc(first):first)}
      ${!r&&w.steps.length?btn('stepList',count+' / '+w.steps.length+' '+icon('down',14),'plain small steps-link',`aria-label="${planTitle()} ${count}/${w.steps.length}"`):''}
    </div>
    ${!r&&w.small?tinyContent():`<div class="now-block">
      ${(s||note||r)&&display?`<div class="next-label">${icon('book',16)}${title}</div>`:''}
      <h1>${esc(display||(finished?doneText:r?t('离开屏幕，休息一下','화면에서 잠시 눈을 떼세요','Take a moment away from the screen'):e.name||t('专心做一件事','한 가지에 집중하기','One thing at a time')))}</h1>
      ${!r&&!e.opening&&s&&w.kind==='read'&&[1,2].includes(s.index)&&W.studyQuestion(w)?`<p class="read-back">${esc(W.studyQuestion(w))}</p>`:''}
      ${!r&&finished&&!e.opening&&W.response(w)?`<p class="read-back">${esc(W.response(w))}</p>`:''}
      ${!r&&e.opening?btn('clearcue',icon('check',17)+t('已完成','했어요','Mark done'),'plain complete'):
        !r&&s?workspace(w,s):
        !r&&finished?btn('end',icon('check',18)+t('收尾并保存','마무리하고 저장','Finish and save'),'plain complete'):
        !r?btn('editSteps',icon('plus',18)+t('写下第一步','첫 단계 적기','Add a first step'),'plain complete'):''}
      ${!r&&e.cue&&e.cue!==display?`<p class="sub">${cueLabel()} · ${esc(e.cue)}</p>`:''}
      ${!r&&e.opening&&s&&s.title!==display?`<p class="sub">${t('接着做','그다음','Then')} · ${esc(s.title)}</p>`:''}
    </div>`}
    ${!quiet?`<div class="tools">
      ${r?btn('cue',icon('pen',17)+t('修改提示或休息详情','메모와 휴식 정보 편집','Edit note or break'),'plain'):
        btn('park',icon('inbox',18)+parkTitle()+(pendingLater(e).length?' ('+pendingLater(e).length+')':''),'plain')+
        (!w.small?btn('tiny',icon('sprout',18)+stuckTitle(),'plain'):'')+
        btn('cue',icon('book',17)+t('返回提示','복귀 메모','Return note'),'plain')}
    </div>`:''}
    ${room?btn('room',icon('room')+roomTitle(),'plain'):''}
  </section>`;
}
function workActions(action,arg,v) {
  const i=Number(arg);
  switch(action) {
    case 'mode':chooseMode(arg);break;
    case 'replace':chooseMode(arg,true);break;
    case 'routines':routines();break;
    case 'loadRoutine':chooseMode(prefs.routines[i].id);break;
    case 'saveRoutine':saveRoutine();break;
    case 'storeRoutine':storeRoutine();break;
    case 'removeRoutine':sheet('removeRoutine',t('删除这个流程？','저장한 순서를 지울까요?','Delete this routine?'),`<p>${esc(prefs.routines[i].name)}</p>`+primary('confirmRoutine:'+i,t('删除','삭제','Delete'),'trash','danger'),'routines');break;
    case 'confirmRoutine':prefs.routines.splice(i,1);savePrefs();routines();break;
    case 'editSteps':editSteps();break;
    case 'applySteps':case 'applyAndSave':applySteps(action==='applyAndSave');break;
    case 'stepList':stepList();break;
    case 'finishStep':toggleStep(live.work.steps.indexOf(W.next(live.work)));break;
    case 'toggleStep':toggleStep(i,true);break;
    case 'undoStep':if(live?.work.steps[i]?.done)toggleStep(i);break;
    case 'tiny':smallStep();break;
    case 'beginTiny':if(!$('#tiny').value.trim())return toast(t('先写一个小动作','할 일을 입력하세요.','Add one small action.'));
      W.beginSmall(live.work,$('#tiny').value,Date.now());closeSheet();updateWork();break;
    case 'tinyDone':case 'cancelTiny':delete live.work.small;updateWork();break;
    case 'park':parkSheet();break;
    case 'savePark':if(!$('#parkNote').value.trim())return toast(t('先写下一个想法','생각을 적어 주세요.','Write a thought first.'));
      W.park(live.work,$('#parkNote').value,Date.now());delete live.work.draft;closeSheet();updateWork();
      toast(t('已暂存，结束后再处理。','보관했어요. 끝난 뒤 확인하세요.','Saved for later.'));break;
    case 'activeLater':activeLater();break;
    case 'allLater':allLater();break;
    case 'laterDone':case 'promote':laterAction(action,arg,Number(v));break;
    case 'taskCards':cards(false,plan.name);break;
    case 'workNote':workNote();break;
    case 'writeDone':closeSheet();toggleStep(live.work.steps.indexOf(W.next(live.work)));break;
    case 'cancelTrial':Object.assign(plan,trial.before);trial=null;updateWork();break;
    case 'quiet':quiet=!quiet;render();break;
  }
}
