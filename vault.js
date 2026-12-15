'use strict';
// The key is non-exportable. Only ciphertext and non-personal version counters
// are stored. A revision check prevents a stale tab overwriting a newer session.
const vault = (() => {
  let db, key, revision=0, queue=Promise.resolve(), isolated=false;
  const legacy='focus-web-current';
  const req = r=>new Promise((resolve,reject)=>{
    r.onsuccess=()=>resolve(r.result);
    r.onerror=()=>reject(r.error);
  });
  const complete = tx=>new Promise((resolve,reject)=>{
    tx.oncomplete=()=>resolve();
    tx.onabort=()=>reject(tx.error || new Error('Storage transaction aborted'));
  });
  const records = (mode='readonly')=>db.transaction('records',mode).objectStore('records');
  async function encode(json) {
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(json));
    const out=new Uint8Array(12+cipher.byteLength);
    out.set(iv);out.set(new Uint8Array(cipher),12);
    return out;
  }
  async function decode(bytes) {
    if(!bytes) return null;
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12));
    return JSON.parse(new TextDecoder().decode(plain));
  }
  async function read() {
    const store=records();
    const [journal,settings,current,rev,desk]=await Promise.all([
      req(store.getAll(IDBKeyRange.bound('entry-','entry-~'))), req(store.get('prefs')),
      req(store.get('current')),req(store.get('revision')),req(store.get('desk'))
    ]);
    revision=rev||0;
    const [entries,prefs,active,setup]=await Promise.all([
      Promise.all(journal.map(decode)),decode(settings),decode(current),decode(desk)
    ]);
    return {entries,prefs,current:active,desk:setup};
  }
  async function open(roomGuest=false) {
    if(roomGuest) {
      // Guests on the same origin should not inherit another tab's live session.
      isolated=true;
      return {entries:[],prefs:null,current:null,desk:null};
    }
    const dbReq=indexedDB.open('focus-web-v1',1);
    dbReq.onupgradeneeded=()=>dbReq.result.createObjectStore('records');
    db=await req(dbReq);
    db.onversionchange=()=>db.close();
    const candidate=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    const store=records('readwrite'),done=complete(store.transaction);
    key=await req(store.get('key'));
    if(!key){key=candidate;store.add(key,'key');}
    await done;
    const state=await read();
    // Previous releases encrypted the running timer in sessionStorage.
    let prior;
    try { prior=sessionStorage.getItem(legacy); } catch { /* optional legacy storage */ }
    if(prior) {
      const old=await decode(new Uint8Array(JSON.parse(prior)));
      if(!state.current&&!state.entries.some(e=>e.id===old.id)) {
        state.current=old;
        await commit([['current',JSON.stringify(old)]]);
      }
      if(state.current?.id===old.id||state.entries.some(e=>e.id===old.id))sessionStorage.removeItem(legacy);
    }
    return state;
  }
  let stale=false;
  async function commit(batch) {
    if(stale||isolated)return false;
    const sealed=await Promise.all(batch.map(async ([id,json])=>[id,json==null?null:await encode(json)]));
    const s=records('readwrite'),done=complete(s.transaction);
    const actual=await req(s.get('revision'))||0;
    if(revision!==actual) {
      stale=true;
      await done;
      window.dispatchEvent(new Event('storage-conflict'));
      return false;
    }
    for(const [id,bytes] of sealed) {
      if(bytes) s.put(bytes,id);
      else s.delete(id);
    }
    s.put(actual+1,'revision');
    await done;
    revision=actual+1;
    return true;
  }
  function saveMany(pairs) {
    // Snapshot before queuing, including text changes while an earlier write runs.
    const batch=pairs.map(([id,value])=>[id,value==null?null:JSON.stringify(value)]);
    queue=queue.then(()=>commit(batch)).catch(()=>{
      stale=true;
      window.dispatchEvent(new Event('storage-failed'));
      return false;
    });
    return queue;
  }
  const save=(id,value)=>saveMany([[id,value]]);
  return {open,save,saveMany,flush:()=>queue};
})();
