'use strict';
/* A portable archive contains finished work and saved routines only.
   The vault's device key, room details, running session and preferences stay here.
   File layout: format identifier | salt (16) | nonce (12) | AES-GCM ciphertext and tag.
   Format 1 has fixed KDF parameters; untrusted files cannot set the work factor. */
const FocusBackup=(()=>{
  const codec=new TextEncoder();
  const format=codec.encode('FocusWeb1');
  const limit=32*1024*1024;
  const header=format.length+28;
  const invalid=()=>{throw new Error('Invalid Focus archive');};
  const check=test=>{if(!test)invalid();};
  const uuid=s=>typeof s==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(s);
  const text=s=>typeof s==='string';
  const stamp=x=>Number.isFinite(x)&&x>0&&x<8640000000000000;
  const opt=(x,fn)=>x==null||fn(x);
  const list=(arr,fn)=>Array.isArray(arr)&&arr.every(x=>x!=null&&fn(x));
  const time=(n,max)=>Number.isInteger(n)&&n>=1&&n<=max;
  const kind=k=>!k||['read','solve','write'].includes(k)||uuid(k);
  const step=s=>text(s.title)&&opt(s.note,text)&&opt(s.index,Number.isInteger)&&opt(s.done,stamp);
  function validWork(w) {
    return kind(w.kind)&&opt(w.result,text)&&list(w.steps,s=>uuid(s.id)&&step(s))&&
      opt(w.prior,a=>list(a,step))&&opt(w.removedNotes,a=>list(a,step))&&
      list(w.later,s=>uuid(s.id)&&text(s.title)&&stamp(s.at)&&opt(s.done,stamp));
  }
  function validRecord(e) {
    return uuid(e.id)&&text(e.name)&&stamp(e.start)&&stamp(e.end)&&e.end>=e.start&&
      time(e.focus,180)&&time(e.rest,60)&&typeof e.notify==='boolean'&&
      ['step','reflection','cue','opening'].every(k=>opt(e[k],text))&&opt(e.work,validWork)&&
      list(e.breaks,b=>stamp(b.start)&&opt(b.end,stamp)&&opt(b.cue,text)&&Number.isInteger(b.extensions)&&b.extensions>=0)&&
      opt(e.rates,r=>list(r,x=>stamp(x.at)&&Number.isFinite(x.rate)&&x.rate>0&&x.rate<=1000))&&
      opt(e.card,c=>text(c.q)&&text(c.a)&&stamp(c.due)&&Number.isInteger(c.level)&&c.level>=0&&c.level<=4)&&
      opt(e.before,b=>time(b.focus,180)&&time(b.rest,60));
  }
  function validate(a) {
    check(a&&list(a.entries,validRecord)&&list(a.routines,r=>uuid(r.id)&&kind(r.kind)&&
      text(r.name)&&r.name.trim()&&time(r.focus,180)&&time(r.rest,60)&&list(r.steps,text)));
    return a;
  }
  async function derive(secret,salt,operation) {
    const input=codec.encode(secret);
    try {
      const seed=await crypto.subtle.importKey('raw',input,'PBKDF2',false,['deriveKey']);
      return await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},seed,
        {name:'AES-GCM',length:256},false,[operation]);
    }finally{input.fill(0);}
  }
  async function seal(archive,secret) {
    check([...secret].length>=12);
    const bytes=codec.encode(JSON.stringify(validate(archive)));
    try {
      check(bytes.length+header+16<=limit);
      const salt=crypto.getRandomValues(new Uint8Array(16));
      const iv=crypto.getRandomValues(new Uint8Array(12));
      const key=await derive(secret,salt,'encrypt');
      const sealed=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:format},key,bytes);
      const out=new Uint8Array(header+sealed.byteLength);
      out.set(format);out.set(salt,format.length);out.set(iv,header-12);out.set(new Uint8Array(sealed),header);
      return out;
    }finally{bytes.fill(0);}
  }
  async function read(file,secret) {
    const data=new Uint8Array(file);
    check(data.length>=header+16&&data.length<=limit&&format.every((byte,i)=>data[i]===byte));
    const key=await derive(secret,data.slice(format.length,header-12),'decrypt');
    const bytes=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(header-12,header),additionalData:format},key,data.slice(header)));
    try{
      return validate(JSON.parse(new TextDecoder().decode(bytes),(k,v)=>{
        if(['__proto__','constructor','prototype'].includes(k))invalid();
        return v;
      }));
    }finally{bytes.fill(0);}
  }
  function additions(archive,history,library,activeID) {
    const seen=new Set(history.map(e=>e.id.toLowerCase())), names=new Set(library.map(r=>r.name.normalize('NFKC').trim().toLowerCase()));
    const ids=new Set(library.map(r=>r.id.toLowerCase()));
    if(activeID)seen.add(activeID.toLowerCase());
    const entries=archive.entries.filter(e=>{const id=e.id.toLowerCase();if(seen.has(id))return false;seen.add(id);return true;});
    const routines=archive.routines.filter(r=>{
      const name=r.name.normalize('NFKC').trim().toLowerCase();
      const id=r.id.toLowerCase();
      if(ids.has(id)||names.has(name))return false;
      names.add(name);ids.add(id);return true;
    });
    return {entries,routines};
  }
  return {read,seal,additions,limit};
})();
if(typeof module!=='undefined')module.exports=FocusBackup;

let backupURL, pendingRestore;
const backupTitle=()=>t('加密备份','암호화 백업','Encrypted backup');
const restoreTitle=()=>t('从文件恢复','파일에서 복원','Restore a file');
function discardBackup(){
  pendingRestore=null;
  if(backupURL){URL.revokeObjectURL(backupURL);backupURL=null;}
}
function backupPage() {
  discardBackup();
  sheet('backup',backupTitle(),`
    <p>${t('把已结束的手记、笔记、复习卡和常用流程保存为 .focus 文件。可在其他浏览器打开，也可在 Focus 的 iPhone 版中选择「设置」里的「加密转移」。','마친 학습 기록과 메모, 복습 카드, 작업 순서를 .focus 파일에 담아요. 다른 브라우저나 iPhone 앱 설정의 ‘암호화해서 옮기기’에서 열 수 있어요.','Save completed sessions, notes, cards and routines in a .focus file. Open it in another browser or choose Encrypted transfer in Focus settings on iPhone.')}</p>
    <p class="sub">${t('文件不含当前计时、未开始的计划和设置。需要手动复制，两端不会自动同步。','진행 중인 작업과 초안, 설정은 제외돼요. 기기 간에 자동으로 동기화되지는 않아요.','Live sessions, drafts and settings stay here. Changes do not sync automatically.')}</p>
    ${entries.length||prefs.routines.length?primary('makeBackup',t('创建备份','백업 만들기','Create backup'),'share'):''}
    ${persistent?primary('restoreBackup',restoreTitle(),'back','secondary'):''}`,'settings');
}
function backupFields(restore) {
  const label=t('备份密码','백업 암호','Backup password');
  const password=(id,name)=>`<label class="stack tight">${name}<input type="password" id="${id}" autocapitalize="off" spellcheck="false" autocomplete="new-password" maxlength="256" required></label>`;
  sheet('backupFields',restore?restoreTitle():backupTitle(),`
   ${restore?`<label class="stack tight">${t('选择 .focus 文件','.focus 파일 선택','Choose a .focus file')}<input type="file" id="backupFile" accept=".focus,application/octet-stream"></label>`:''}
   ${password('backupKey',label)}
   ${restore?'':password('backupConfirm',t('再次输入密码','암호 확인','Confirm password'))}
   <p class="sub">${restore?t('读取后先核对数量。相同记录和同名流程将跳过。','파일을 읽은 뒤 추가할 개수를 먼저 보여 줘요. 같은 기록과 같은 이름의 순서는 건너뛰어요.','Review the count before importing. Existing entries and routines with the same name are skipped.'):t('至少 12 个字符。密码不会保存，丢失后无法找回。','12자 이상으로 설정하세요. 암호를 잊으면 복구할 수 없어요.','Choose 12 or more characters. This password cannot be recovered.')}</p>
   <p hidden class="danger" role="alert" id="backupIssue"></p>
   ${primary(restore?'readBackup':'sealBackup',restore?t('检查文件','파일 확인','Check file'):t('加密文件','파일 암호화','Encrypt file'),'check')}`,'backup');
}
async function handleBackup(restore,node) {
  const issue=$('#backupIssue');
  const error=message=>{issue.textContent=message;issue.hidden=false;node.disabled=false;node.removeAttribute('aria-busy');};
  const field=$('#backupKey'),confirm=$('#backupConfirm'),file=$('#backupFile')?.files[0];
  if(restore&&(!file||file.size>FocusBackup.limit))return error(t('请选择小于 32 MB 的备份文件。','32MB 이하의 백업 파일을 선택하세요.','Choose a backup of up to 32 MB.'));
  if([...field.value].length<12)return error(t('请输入至少 12 个字符。','12자 이상 입력하세요.','Enter at least 12 characters.'));
  if(!restore&&field.value!==confirm.value)return error(t('两次输入的密码不一致。','암호가 일치하지 않아요.','The passwords do not match.'));
  node.disabled=true;node.setAttribute('aria-busy','true');issue.hidden=true;
  let pass=field.value;field.value='';if(confirm)confirm.value='';
  try{
    if(restore){
      const archive=await FocusBackup.read(await file.arrayBuffer(),pass);
      if(!node.isConnected||!persistent)return;
      const next=FocusBackup.additions(archive,entries,prefs.routines,live?.id);
      const a=next.entries.length,b=next.routines.length;
      pendingRestore=next;
      sheet('restorePreview',restoreTitle(),a||b?
        `<p>${t(`将新增 ${a} 条手记和 ${b} 个流程，现有内容不会被覆盖。`,`기록 ${a}개와 작업 순서 ${b}개를 추가해요. 기존 기록은 유지돼요.`,`Add ${a} journal entries and ${b} routines. Your current work will stay intact.`)}</p>${primary('importBackup',t('确认添加','추가하기','Add to journal'),'check')}`:
        `<p>${t('这些内容已在手记中。','이미 모두 저장되어 있어요.','Everything in this file is already here.')}</p>${primary('close',done(),'check')}`,'backup');
    }else{
      const bytes=await FocusBackup.seal({entries,routines:prefs.routines},pass);
      if(!node.isConnected)return;
      backupURL=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
      sheet('backupReady',backupTitle(),`<p>${t('加密完成。请保存文件。','암호화했어요. 파일을 저장하세요.','Your encrypted file is ready to save.')}</p>
        <a class="action" download="Focus-${new Date().toISOString().slice(0,10)}.focus" href="${backupURL}">${t('下载备份','백업 다운로드','Download backup')}${icon('share')}</a>
        ${btn('close',done(),'plain center')}`,'backup');
    }
  }catch{
    if(node.isConnected)error(restore?t('无法打开备份，请检查文件和密码。','파일과 암호를 확인하세요.','Could not open the backup. Check the file and password.'):t('无法导出文件，手记没有改变。','파일을 만들지 못했어요. 기존 기록은 그대로예요.','Could not create the file. Your journal is unchanged.'));
  }finally{pass='';}
}
async function importBackup(node) {
  if(!pendingRestore||!persistent||node.disabled)return;
  const {entries:extra,routines}=pendingRestore;
  node.disabled=true;
  const settings={...prefs,routines:[...prefs.routines,...routines]};
  const saved=await vault.saveMany([...extra.map(e=>['entry-'+e.id,e]),['prefs',settings]]);
  if(!saved){closeAndRender();return;}
  entries=[...entries,...extra].sort((a,b)=>b.end-a.end);
  prefs.routines=settings.routines;
  if(!live&&!plan.name&&!work.steps.length&&entries.length){loadTask(entries[0]);persistDesk();}
  if(node.isConnected){tab='journal';recordMode='all';recordFilter='';closeAndRender();}else render();
  toast(t('已添加到手记','기록에 추가했어요.','Added to Journal.'));
}
