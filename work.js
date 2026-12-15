'use strict';
// Only user actions complete steps. The clock never advances a plan.
const FocusWork = (() => {
  const text = s => (s ?? '').trim();
  const key = s => text(s).normalize('NFKC').toLowerCase();
  const id = () => crypto.randomUUID();
  const step = (title,index) => ({id:id(),title:text(title),done:null,index});
  const blank = () => ({kind:'',steps:[],later:[],result:''});
  const pending = work => work?.steps.filter(s=>!s.done) ?? [];
  const next = work => work?.steps.find(s=>!s.done);
  const finished = work => work?.steps.filter(s=>!!s.done) ?? [];
  const fromLines = value => value.split(/\r?\n/).map(s=>s.replace(/^\s*(?:[-*•]\s+|\d+[.)、]\s*|\[ \]\s*)/u,'').trim()).filter(Boolean);
  function prepare(kind, titles) {
    return {...blank(),kind,steps:titles.map((title,i)=>step(title,kind&&i<3?i:undefined)).filter(s=>s.title)};
  }
  function replacePending(work,titles) {
    const original=pending(work), unused=new Set(original);
    const matched=titles.map(title=>{
      const found=original.find(s=>unused.has(s)&&s.title===title);
      if(found)unused.delete(found);
      return found;
    });
    const steps=titles.map((title,i)=>{
      if(matched[i])return matched[i];
      if(titles.length===original.length&&unused.delete(original[i]))return {...original[i],title};
      return step(title);
    });
    const removed=[...unused].filter(s=>text(s.note));
    if(removed.length)(work.removedNotes??=[]).push(...removed);
    work.steps=finished(work).concat(steps);
    if(work.small&&next(work)?.id!==work.small.stepID)delete work.small;
  }
  function carry(entry) {
    const w=entry?.work;
    const remaining=pending(w);
    if(!remaining.length)return blank();
    // Carry actual material across days, but never count yesterday's actions twice.
    return {...blank(),kind:w.kind,steps:remaining.map(s=>({...s,id:id()})),
      prior:[...(w.prior||[]),...finished(w).filter(s=>text(s.note)).map(s=>({title:s.title,note:s.note,index:s.index}))]};
  }
  const context=work=>[...(work?.prior||[]),...finished(work)].filter(s=>text(s.note));
  const response=work=>text(context(work).find(s=>s.index===2)?.note);
  const studyQuestion=work=>work?.kind==='read'?text(context(work).find(s=>s.index===0)?.note):'';
  function toggle(work,stepID,now) {
    const found=work.steps.find(s=>s.id===stepID);
    if(!found) return;
    found.done=found.done?null:now;
    if(work.small&&next(work)?.id!==work.small.stepID) delete work.small;
  }
  function beginSmall(work,title,now) {
    if(!text(title)) return;
    work.small={title:text(title),start:now,stepID:next(work)?.id};
  }
  function park(work,title,now) {
    if(!text(title)) return;
    work.later.push({id:id(),title:text(title),at:now,done:null});
  }
  function later(work,noteID,mode,now) {
    const item = work.later.find(x=>x.id===noteID);
    if(!item) return;
    if(mode==='step' && !item.done) {
      work.steps.push(step(item.title)); item.done=now;item.promoted=true;
    } else if(mode==='toggle'&&!item.promoted) item.done=item.done?null:now;
  }
  function findTask(entries,title) {
    return entries.find(e=>key(e.name)===key(title));
  }
  function openTasks(entries) {
    const seen=new Set();
    return entries.filter(e=>{
      const name=key(e.name);
      if(seen.has(name))return false;
      seen.add(name);
      return !!(text(e.step)||next(e.work));
    });
  }
  function card(entry,question,answer,now) {
    const q=text(question),a=text(answer);
    if(!q||!a) return;
    if(entry.card?.q===q&&entry.card.a===a)return;
    entry.card={q,a,due:now,level:0};
  }
  function rate(card,remembered,now) {
    if(!card) return;
    card.due=now+(remembered?[1,3,7,14,30][card.level]*86400000:600000);
    card.level=remembered?Math.min(4,card.level+1):0;
  }
  function totalMs(e,from,to) {
    return (e.rates||[{at:e.start,rate:1}]).reduce((sum,{at,rate},i)=>
      sum+rate*Math.max(0,Math.min(to,e.rates?.[i+1]?.at??to)-Math.max(from,at)),0);
  }
  function restMs(e,now) {
    return e.breaks.reduce((sum,b)=>sum+totalMs(e,b.start,b.end||now),0);
  }
  function focusTime(e,now=Date.now()) {
    return Math.max(0,Math.floor((totalMs(e,e.start,e.end||now)-restMs(e,e.end||now))/1000));
  }
  // Match only explicit checks made between a return and the next break.
  // A null means no recorded step in that interval, including work on paper.
  function firstStepsBack(e) {
    const steps=finished(e.work).sort((a,b)=>a.done-b.done);
    let cursor=0;
    return e.breaks.map((pause,i)=>{
      if(!pause.end||pause.end<pause.start)return null;
      while(cursor<steps.length&&steps[cursor].done<=pause.end)cursor++;
      const s=steps[cursor],next=e.breaks[i+1];
      if(!s||s.done>e.end||(next&&s.done>=next.start))return null;
      cursor++;
      return {step:s,returned:pause.end,seconds:Math.floor(totalMs(e,pause.end,s.done)/1000)};
    });
  }
  function summaryStats(entries) {
    return entries.map(e=>({focusSeconds:focusTime(e),restSeconds:Math.floor(restMs(e,e.end)/1000),
      breaks:e.breaks.length,returns:e.breaks.filter(b=>b.end).length,extensions:e.breaks.reduce((n,b)=>n+b.extensions,0),
      firstStepAfterReturnSeconds:firstStepsBack(e).map(match=>match?.seconds??null),
      stepsDone:finished(e.work).length,stepsPlanned:e.work?.steps.length||0,later:e.work?.later.length||0}));
  }
  // One vote per session. A timer expiring, a partial break or an unrelated
  // interruption is not evidence that a different duration would be better.
  function rhythm(entries,base) {
    const band=x=>Math.floor(new Date(x.start).getHours()/6);
    const same=entries.filter(e=>key(e.name)===key(base.name)&&e.focus===base.focus&&e.rest===base.rest&&
      !!e.group===!!base.group&&!e.contextChanged&&!e.trial&&!e.demo&&
      !e.rates?.some(r=>r.rate!==1)&&![2,3].includes(e.experience)&&band(e)===band(base));
    const returned=same.flatMap(e=>e.breaks.filter(b=>b.end).map(b=>totalMs(e,b.start,b.end)));
    const mean=returned.length?returned.reduce((a,b)=>a+b,0)/returned.length/60000:null;
    let {focus,rest}=base,reason='',votes=0;
    const count=fn=>same.filter(fn).length;
    const early=count(e=>e.timing===0),late=count(e=>e.timing===2);
    const short=count(e=>e.breaks.some(b=>b.end) && (e.experience===4||e.breaks.some(b=>b.end&&b.extensions>0)));
    const enough=count(e=>e.experience===1);
    if(same.length>=3) {
      if(short>same.length/2&&!enough&&rest<60) {
        rest=Math.min(60,rest+2);reason='rest';votes=short;
      } else if(late>same.length/2&&!early&&focus>5) {
        focus=Math.max(5,focus-5);reason='late';votes=late;
      } else if(early>same.length/2&&!late&&focus<180) {
        focus=Math.min(180,focus+5);reason='early';votes=early;
      }
    }
    return {count:same.length,returned:returned.length,mean,focus,rest,reason,votes};
  }
  function interpretPlan(raw,plan,last,clarify='') {
    const draft={...plan};
    if(/和上次一样|上次|지난번|저번|same as last/i.test(raw))return last?{...last}:{error:'last'};
    const dict={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,
      fifteen:15,twenty:20,thirty:30,forty:40,fifty:50,sixty:60};
    let input=raw.normalize('NFKC').replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|forty|fifty|sixty)\b/gi,w=>dict[w.toLowerCase()])
      .replace(/\b([2-5]0)[ -]([1-9])\b/g,(_,dec,one)=>Number(dec)+Number(one))
      .replace(/[零一二两三四五六七八九十]+(?=\s*分钟?)|[일이삼사오육칠팔구십]+(?=\s*분)/g,s=>{
        const d=c=>'零一二三四五六七八九'.indexOf(c.replace('两','二'));
        const v=Array.from(s,c=>'일이삼사오육칠팔구십'.includes(c)?'一二三四五六七八九十'['일이삼사오육칠팔구십'.indexOf(c)]:c).join('');
        if(!v.includes('十'))return Array.from(v,d).join('');
        const [a,b]=v.split('十');return (a?d(a):1)*10+(b?d(b):0);
      });
    const isRest=s=>/休息|休憩|휴식|쉬|break|\brest\b/i.test(s);
    const isFocus=s=>/专注|学习|집중|공부|focus|study/i.test(s);
    const change=/longer|shorter|늘|줄여|더 길|더 짧|长一点|短一点|延长|缩短/i.test(input);
    let nums=[...input.matchAll(/\d+(?:\.\d+)?(?=\s*[- ]?(?:分|분|min))/gi)];
    if(!nums.length)nums=[...input.matchAll(/\d+(?:\.\d+)?/g)];
    if(nums.length>2||nums.some(s=>s[0].includes('.')))return {error:'range'};
    const before=input.slice(0,nums[0]?.index??input.length);
    if(change){
      const which=clarify||(isRest(input)?'rest':isFocus(input)?'focus':'');
      if(!which)return {error:'which'};
      draft[which]+=(/shorter|줄여|짧|短/i.test(input)?-1:1)*Number(nums[0]?.[0]||5);
    }else if(nums.length===2){
      const between=input.slice(nums[0].index+nums[0][0].length,nums[1].index);
      const after=input.slice(nums[1].index+nums[1][0].length);
      const restFirst=isRest(before)||(!isFocus(before)&&isRest(between)&&!isRest(after)&&
        (isFocus(after)||/^(?:\s*[- ]?(?:minutes?|분|分钟)?\s*)(?:break|rest|쉬|休息)/i.test(between)));
      draft.focus=Number(nums[restFirst?1:0][0]);
      draft.rest=Number(nums[restFirst?0:1][0]);
    }else if(nums.length===1)draft[isRest(input)?'rest':'focus']=Number(nums[0][0]);
    if(!change&&!isRest(before)&&!(nums.length===1&&isRest(input))){
      const name=before.replace(/(focus|专注|学习时长|집중|for|设置|改为|分钟|[,，。 ])+$/gi,'').trim();
      if(name&&!/^(change|set|only|make|시간|변경|조정|调整|修改)/i.test(name))draft.name=name.slice(0,90);
    }
    if(draft.focus<1||draft.focus>180||draft.rest<1||draft.rest>60)return {error:'range'};
    return draft;
  }
  return {interpretPlan,context,response,studyQuestion,key,step,blank,pending,next,finished,fromLines,prepare,replacePending,carry,toggle,beginSmall,park,later,findTask,openTasks,
    card,rate,totalMs,restMs,focusTime,firstStepsBack,summaryStats,rhythm};
})();
if(typeof module!=='undefined') module.exports=FocusWork;
