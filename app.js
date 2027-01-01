const $=s=>document.querySelector(s), m=$('#m');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const clean=h=>DOMPurify.sanitize(h,{FORBID_TAGS:['style','form','input','button']});
pdfjsLib.GlobalWorkerOptions.workerSrc='lib/pdf.worker.min.js';
const db=new Promise((ok,no)=>{const r=indexedDB.open('taxelea',1);r.onupgradeneeded=()=>{r.result.createObjectStore('files',{keyPath:'path'});r.result.createObjectStore('bank',{keyPath:'id'})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function idb(store,op,arg){const d=await db;return new Promise((ok,no)=>{const t=d.transaction(store,op.startsWith('get')?'readonly':'readwrite');const r=t.objectStore(store)[op](arg);t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)})}
const load=(k,d)=>JSON.parse(localStorage.getItem(k))||d;
let S=load('state',{results:{},qs:{},read:{}}), files=[], timer;
const save=()=>{localStorage.setItem('state',JSON.stringify(S));sync()};
// course schedule, in teaching order
const PLAN={Percentage:'Sep 2026',Ratio_and_Proportion:'Oct 2026',Simple_Interest:'Oct 2026',Compound_Interest:'Oct 2026',Installment:'Nov 2026',Profit_and_Loss:'Nov 2026',Discount:'Nov 2026',Number_System:'Nov 2026',LCM_and_HCF:'Dec 2026',Average:'Dec 2026',Weighted_Average_and_Alligation:'Jan 2027',Time_and_Work:'Jan 2027',Time_and_Distance:'Jan 2027',Data_Interpretation:'Feb 2027',Algebra:'Feb 2027',Equations:'Mar 2027',Surds_and_Indices:'Mar 2027',Simplification:'Mar 2027',Plane_Geometry:'Mar 2027',Mensuration_2D:'Apr 2027',Mensuration_3D:'Apr 2027',Trigonometry:'May 2027',Height_and_Distance:'May 2027',Coordinate_Geometry:'Jun 2027',Statistics:'Jun 2027',AP_GP_HP:'Jun 2027',Permutation_and_Combination:'Jun 2027',Probability:'Jun 2027'};
const chapters=()=>[...new Set([...Object.keys(PLAN),...files.map(f=>f.chapter).sort()])];
const nice=s=>s.replace(/_/g,' ');
async function refresh(){files=[...new Set([...await idb('files','getAllKeys'),...Object.keys(load('tree',{}))])].map(p=>{const a=p.split('/');return{path:p,chapter:a[0],section:a.length>2?a[1]:'Files',name:a.at(-1)}})}

/* import */
function readable(html){
  const s=html.search(/\[\s*\{\s*"q_no"/); if(s<0)return [];
  let depth=0,str=false;
  for(let i=s;i<html.length;i++){const c=html[i];
    if(str){if(c=='\\')i++;else if(c=='"')str=false}
    else if(c=='"')str=true;else if(c=='['||c=='{')depth++;
    else if((c==']'||c=='}')&&!--depth){try{return JSON.parse(html.slice(s,i+1))}catch{return []}}}
  return [];
}
async function addFile(path,data,sha){
  const ext=path.split('.').pop().toLowerCase(), type=ext=='pdf'?'application/pdf':ext=='html'?'text/html':'';
  const blob=new Blob([data],{type});
  await idb('files','put',{path,blob,sha});
  if(ext!='html')return;
  const chapter=path.split('/')[0];
  for(const [i,q] of readable(await blob.text()).entries()){
    const opts=(q.options||[]).map(o=>o.text_html), right=(q.options||[]).findIndex(o=>o.index==q.correct_indexes?.[0]);
    if(q.question_text_html&&right>=0)await idb('bank','put',{id:path+'#'+i,chapter,q:q.question_text_html,opts,right});
  }
}
async function importZips(list,status){
  let n=0;
  for(const z of list){
    const zip=await JSZip.loadAsync(z);
    for(const e of Object.values(zip.files)){
      if(e.dir||!e.name.includes('/'))continue;
      status.textContent=`Importing ${e.name}`;
      await addFile(e.name,await e.async('arraybuffer'));n++;
    }
  }
  navigator.storage?.persist?.(); await refresh(); status.textContent=`Imported ${n} files.`;
}

/* files stored in the private repository */
const api=()=>{const g=load('gh');return g?.token&&{url:`https://api.github.com/repos/${encodeURIComponent(g.owner)}/${encodeURIComponent(g.repo)}`,H:{Authorization:'Bearer '+g.token,Accept:'application/vnd.github+json'}}};
async function getFile(path){
  const have=await idb('files','get',path), want=load('tree',{})[path], a=api();
  if(have&&(!want||!have.sha||have.sha==want))return have.blob;
  if(!a||!want){if(have)return have.blob;throw Error('Connect your repository in Settings.')}
  try{const r=await fetch(a.url+'/git/blobs/'+want,{headers:{...a.H,Accept:'application/vnd.github.raw+json'}});
    if(!r.ok)throw Error('GitHub refused ('+r.status+').');
    await addFile(path,await r.arrayBuffer(),want);
  }catch(e){if(have)return have.blob;throw e}
  return (await idb('files','get',path)).blob;
}
async function pull(){
  const a=api();if(!a)return 'Repository is not connected.';
  try{
    const i=await fetch(a.url,{headers:a.H});if(!i.ok)return `GitHub refused (${i.status}). Check the name and token.`;
    const info=await i.json();if(!info.private)return 'Stopped: that repository is public. Use a private one.';
    const r=await fetch(a.url+'/git/trees/'+encodeURIComponent(info.default_branch)+'?recursive=1',{headers:a.H,cache:'no-store'});
    if(!r.ok)return `Could not list files (${r.status}).`;
    const tree=Object.fromEntries((await r.json()).tree.filter(x=>x.type=='blob'&&x.path.startsWith('files/')&&/\.(pdf|html)$/i.test(x.path)).map(x=>[x.path.slice(6),x.sha]));
    localStorage.setItem('tree',JSON.stringify(tree));await refresh();
    for(const p of Object.keys(tree))if(/ - Quiz\.html$/i.test(p))await getFile(p);
    return `${Object.keys(tree).length} files found in your repository.`;
  }catch{return 'Offline. Showing what is saved on this device.'}
}

/* screens */
const enc=encodeURIComponent, SEC=['Class_Notes','Concept_PDF','Century_PDF','Practice_Sheets','Test','Files'];
const hue=c=>[...c].reduce((a,x)=>(a*31+x.charCodeAt(0))%360,7);
const badge=c=>`<span class="badge" style="--h:${hue(c)}" aria-hidden="true">${esc(c.split('_').filter(w=>w!='and').map(w=>w[0]).join('').slice(0,2))}</span>`;
const bar=p=>`<span class="bar"><i style="width:${p}%"></i></span>`;
const card=(href,c,sub,p)=>`<a class="card tile" href="${href}">${badge(c)}<span><b>${esc(nice(c))}</b><small>${sub}</small>${p==null?'':bar(p)}</span></a>`;
const views={
  home(){
    const last=files.map(f=>f.path).filter(p=>S.read[p]).sort((a,b)=>S.read[b]-S.read[a])[0], done=files.filter(f=>S.read[f.path]).length, res=Object.values(S.results);
    const avg=res.length?Math.round(res.reduce((a,r)=>a+r.score/r.total,0)/res.length*100)+'%':'–';
    m.innerHTML=(api()?'':'<div class="card"><b>Connect your files</b><p>Link your private repository once to see all notes and quizzes.</p><a class="btn primary" href="#settings">Connect repository</a></div>')+`<section class="hero">${ring(files.length?done/files.length:0)}<div><h1>${files.length?'Keep your practice going':'Connect your files to begin'}</h1>${last?`<a class="btn sun" href="#file/${enc(last)}">Resume last file</a>`:''}</div></section><div class="stats"><span><b>${chapters().length}</b>Chapters</span><span><b>${done}/${files.length}</b>Opened</span><span><b>${avg}</b>Avg. score</span></div>
${files.length?'<input type="search" id="q" placeholder="Search chapters…" aria-label="Search chapters">':''}
<div class="grid">${chapters().map(c=>{const f=files.filter(x=>x.chapter==c),d=f.filter(x=>S.read[x.path]).length;return card('#ch/'+enc(c),c,f.length?`${d} of ${f.length} opened`:PLAN[c]?`No files yet, planned ${PLAN[c]}`:'No files yet',f.length?d/f.length*100:null)}).join('')}</div>
<details class="card"><summary>Import chapter zips</summary><label class="drop">Choose your zip files <input type="file" id="z" accept=".zip" multiple></label></details><div id="st" aria-live="polite"></div><details class="card"><summary>Add a Chapter or Files</summary><label>Chapter Name <input id="nc" list="cl" autocomplete="off"></label><datalist id="cl">${chapters().map(c=>`<option value="${esc(nice(c))}">`).join('')}</datalist><label>Type <select id="ns">${SEC.slice(0,5).map(x=>`<option value="${x}">${nice(x)}</option>`).join('')}</select></label><label>Files (PDF or HTML) <input type="file" id="nf" accept=".pdf,.html" multiple></label><button class="primary" id="na">Add Files</button> <span id="nm" aria-live="polite"></span></details>`;
    const q=$('#q');if(q)q.oninput=()=>m.querySelectorAll('.tile').forEach(t=>t.hidden=!t.textContent.toLowerCase().includes(q.value.toLowerCase()));
    $('#na').onclick=async()=>{const c=$('#nc').value.trim().replace(/[\/\s]+/g,'_'),list=$('#nf').files;
      if(!c||!list.length)return $('#nm').textContent='Enter a chapter name and choose files.';
      try{for(const f of list)await addFile(`${c}/${$('#ns').value}/${f.name}`,await f.arrayBuffer());await refresh();views.home();$('#st').textContent=`Added ${list.length} file(s).`}catch(x){$('#nm').textContent='Could not add: '+(x?.message||x)}};

    $('#z').onchange=async e=>{const st=$('#st');try{await importZips(e.target.files,st);const t=st.textContent;views.home();$('#st').textContent=t}catch(x){st.textContent='Import failed: '+(x?.message||x)}};
  },
  ch(c){
    const f=files.filter(x=>x.chapter==c);
    m.innerHTML=`<a class="back" href="#home">← Chapters</a><div class="title">${badge(c)}<h1>${esc(nice(c))}</h1></div><a class="btn primary" href="#setup/${enc(c)}">Start Chapter Test</a>`+SEC.map(s=>{const g=f.filter(x=>x.section==s).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
      return g.length?`<h2>${nice(s)} <small>${g.length}</small></h2><div class="list">${g.map(x=>`<a href="#file/${enc(x.path)}"><span>${esc(x.name.replace(/\.(pdf|html)$/i,''))}</span><em>${S.read[x.path]?'✓':'›'}</em></a>`).join('')}</div>`:''}).join('')+(f.length?'':'<div class="card">No files yet. Add them from <a href="#home">Chapters</a> using “Add a Chapter or Files”.</div>');
  },
  async file(path){
    const back=path.split('/')[0], here=location.hash;
    m.innerHTML='<p role="status">Loading file… large notes take longer the first time.</p>';
    let blob;try{blob=await getFile(path)}catch(e){if(location.hash==here)m.innerHTML=`<a class="back" href="#ch/${enc(back)}">← Back</a><div class="card">Could not load this file. ${esc(e.message)} Check your internet and try again.</div>`;return}
    if(location.hash!=here)return;
    S.read[path]=Date.now();save();
    m.innerHTML=`<a class="back" href="#ch/${enc(back)}">← ${esc(nice(back))}</a><p class="fn">${esc(path.split('/').pop())}</p><div id="v">Opening…</div>`;
    const v=$('#v');
    if(blob.type=='text/html'){
      // no allow-same-origin: a quiz can never read the sync token or your data
      const html=await blob.text(), locked=html.includes('File Tampered'), trust=localStorage.getItem('trust')=='1';
      if(locked&&!trust){const l=document.createElement('a');l.href=URL.createObjectURL(blob);l.download=path.split('/').pop();l.textContent='Save this quiz, then open it from your downloads';
        v.innerHTML='<p>This quiz is locked and cannot run in the protected viewer. Save it, or allow locked quizzes in Settings.</p>';v.append(l);return}
      const f=document.createElement('iframe');f.sandbox='allow-scripts allow-modals allow-popups'+(locked?' allow-same-origin':'');f.srcdoc=html;v.replaceChildren(f);
    }else if(blob.type=='application/pdf'){
      const dl=document.createElement('a');dl.href=URL.createObjectURL(blob);dl.download=path.split('/').pop();dl.textContent='Download PDF';v.before(dl);
      const pdf=await pdfjsLib.getDocument({data:await blob.arrayBuffer(),isEvalSupported:false}).promise;
      v.innerHTML=`<div><button id="p">Previous</button> <input id="n" type="number" min="1" max="${pdf.numPages}" value="1" style="width:5em"> / ${pdf.numPages} <button id="x">Next</button></div><canvas></canvas>`;
      const cv=v.querySelector('canvas');let n=1,task;
      const show=async k=>{n=Math.min(pdf.numPages,Math.max(1,k||1));$('#n').value=n;const page=await pdf.getPage(n);task?.cancel();
        const vp=page.getViewport({scale:2});cv.width=vp.width;cv.height=vp.height;task=page.render({canvasContext:cv.getContext('2d'),viewport:vp});task.promise.catch(()=>{})};
      $('#p').onclick=()=>show(n-1);$('#x').onclick=()=>show(n+1);$('#n').onchange=e=>show(+e.target.value);show(1);
    }else v.textContent='This file type cannot be shown.';
  },
  async tests(){
    const bank=await allQs(), chs=[...new Set([...chapters(),...bank.map(q=>q.chapter)])].filter(c=>c!='Course_Info');
    const mine=Object.values(S.qs).filter(q=>!q.del), past=Object.values(S.results).sort((a,b)=>b.t-a.t).slice(0,10);
    m.innerHTML=`<h1>Chapter Tests</h1><div class="grid">${chs.map(c=>{const n=bank.filter(q=>q.chapter==c).length;return card('#setup/'+enc(c),c,n?`${n} questions`:'Add questions to start')}).join('')}</div>
<details class="card"><summary>Add Your Own Question</summary><label>Chapter <select id="ac">${chs.map(c=>`<option value="${esc(c)}">${esc(nice(c))}</option>`).join('')}<option>General</option></select></label><label>Question <textarea id="aq" rows="3"></textarea></label>${[0,1,2,3].map(i=>`<div class="opt"><input type="radio" name="r" value="${i}" aria-label="Option ${i+1} is correct"${i?'':' checked'}><input class="a" aria-label="Option ${i+1}" placeholder="Option ${i+1}…"></div>`).join('')}<button class="primary" id="add">Save Question</button> <span id="am" aria-live="polite"></span></details>
<h2>Your Questions <small>${mine.length}</small></h2><div class="list">${mine.map(q=>`<div><span>${clean(q.q)}</span><button data-del="${q.id}">Delete</button></div>`).join('')}</div>
<h2>Recent Scores</h2><div class="list">${past.map(r=>`<div><span>${esc(nice(r.chapter||'All'))}<small> · ${new Date(r.t).toLocaleDateString()}</small></span><b>${r.score}/${r.total}</b></div>`).join('')||'<div>Finish a test to see your score here.</div>'}</div>`;
    $('#add').onclick=()=>{const raw=[...m.querySelectorAll('.a')].map(e=>e.value.trim()),r=+m.querySelector('[name=r]:checked').value,q=$('#aq').value.trim();
      if(!q||!raw[r]||raw.filter(Boolean).length<2)return $('#am').textContent='Enter a question and two options, then mark the correct one.';
      const id=crypto.randomUUID(),keep=raw.map((t,i)=>[t,i]).filter(x=>x[0]);
      S.qs[id]={id,chapter:$('#ac').value,q:esc(q),opts:keep.map(x=>esc(x[0])),right:keep.findIndex(x=>x[1]==r),u:Date.now()};save();views.tests()};
  },
  async setup(c){
    const pool=(await allQs()).filter(q=>q.chapter==c), g=S.cfg?.[c]||{k:10,mode:'total',val:10};
    m.innerHTML=`<a class="back" href="#tests">← Tests</a><div class="title">${badge(c)}<h1>${esc(nice(c))}</h1></div>`+(!pool.length?'<div class="card">This chapter has no questions yet. Add your own under <a href="#tests">Tests</a>.</div>':
`<div class="card"><label>Questions (max ${pool.length}) <input id="k" type="number" inputmode="numeric" min="1" max="${pool.length}" value="${Math.min(g.k,pool.length)}"></label>
<label>Timer <select id="md"><option value="total">Whole Test (minutes)</option><option value="each">Per Question (seconds)</option><option value="off">No Timer</option></select></label>
<label id="vl">Time <input id="val" type="number" inputmode="numeric" min="1" value="${g.val}"></label><button class="primary" id="go">Start Test</button></div>`);
    if(!pool.length)return;
    const md=$('#md');md.value=g.mode;const vis=()=>$('#vl').hidden=md.value=='off';vis();
    md.onchange=()=>{$('#val').value=md.value=='each'?60:10;vis()};
    $('#go').onclick=()=>{const k=Math.min(pool.length,Math.max(1,+$('#k').value||10)),val=Math.max(1,+$('#val').value||10);
      (S.cfg??={})[c]={k,mode:md.value,val,u:Date.now()};save();
      for(let i=pool.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[pool[i],pool[j]]=[pool[j],pool[i]]}
      run(c,pool.slice(0,k),md.value=='off'?0:md.value=='each'?val*k:val*60)};
  },
  settings(){
    const g=load('gh',{});
    m.innerHTML=`<div class="card"><h3>Your private repository</h3><label>Username <input class="wide" id="o" value="${esc(g.owner||'')}"></label><label>Private repository <input class="wide" id="r" value="${esc(g.repo||'study-data')}"></label><label>Access token <input class="wide" id="k" type="password" value="${esc(g.token||'')}"></label><button class="primary" id="s">Save and load files</button> <button id="f">Forget token</button><p id="msg"></p></div><div class="card"><label><input type="checkbox" id="tr"${localStorage.getItem('trust')=='1'?' checked':''}> Run locked quizzes inside the app</label><small>A locked quiz run this way can read this app's data, including your token. Keep the token limited to your data repository.</small></div>`;
    $('#tr').onchange=e=>localStorage.setItem('trust',e.target.checked?'1':'0');
    $('#s').onclick=async()=>{localStorage.setItem('gh',JSON.stringify({owner:$('#o').value.trim(),repo:$('#r').value.trim(),token:$('#k').value.trim()}));$('#msg').textContent='Syncing…';const msg=await pull();await sync();if($('#msg'))$('#msg').textContent=msg};
    $('#f').onclick=()=>{localStorage.removeItem('gh');localStorage.removeItem('tree');views.settings()};
  }
};
const allQs=async()=>[...await idb('bank','getAll'),...Object.values(S.qs).filter(q=>!q.del)];
let testing=false;
const ring=(p,label)=>`<div class="ring" style="--p:${Math.round(p*100)}" role="img" aria-label="${Math.round(p*100)} percent"><b>${label??Math.round(p*100)+'%'}</b></div>`;
function run(chapter,qs,secs){
  testing=true;const start=Date.now(),ans=[],mark=new Set();let cur=0;
  m.innerHTML=`<div class="timer"><b id="clock" role="timer"></b><button id="sub">Submit test</button>${bar(0)}</div><div id="qa"></div><div class="pal" id="pal" aria-label="Questions"></div><div class="dock"><button id="pv">Previous</button><button id="mk">Mark for review</button><button class="primary" id="nx">Save and next</button></div>`;
  const show=(i,dir=1)=>{cur=Math.min(qs.length-1,Math.max(0,i));const q=qs[cur];
    $('#qa').innerHTML=`<fieldset class="card q" style="--d:${dir*24}px"><legend>Question ${cur+1} of ${qs.length}</legend><div>${clean(q.q)}</div>${q.opts.map((o,j)=>`<label class="o"><input type="radio" name="o" value="${j}"${ans[cur]===j?' checked':''}><i>${'ABCDEF'[j]}</i><span>${clean(o)}</span></label>`).join('')}</fieldset>`;
    $('#qa').onchange=e=>{ans[cur]=+e.target.value;navigator.vibrate?.(10);pal()};
    $('#pv').disabled=!cur;$('#nx').disabled=cur==qs.length-1;$('#mk').textContent=mark.has(cur)?'Unmark':'Mark for review';pal()};
  const pal=()=>{$('#pal').innerHTML=qs.map((_,i)=>`<button data-q="${i}" class="${[ans[i]!=null&&'done',mark.has(i)&&'flag',i==cur&&'cur'].filter(Boolean).join(' ')}" aria-label="Question ${i+1}">${i+1}</button>`).join('');
    $('.timer .bar i').style.width=ans.filter(a=>a!=null).length/qs.length*100+'%'};
  $('#pal').onclick=e=>{const i=e.target.dataset.q;if(i!=null)show(+i,+i>cur?1:-1)};
  $('#pv').onclick=()=>show(cur-1,-1);$('#nx').onclick=()=>show(cur+1);
  $('#mk').onclick=()=>{mark.delete(cur)||mark.add(cur);show(cur,0)};
  let x,y;$('#qa').ontouchstart=e=>{x=e.touches[0].clientX;y=e.touches[0].clientY};
  $('#qa').ontouchend=e=>{const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;if(Math.abs(dx)>70&&Math.abs(dx)>2*Math.abs(dy))show(cur+(dx<0?1:-1),dx<0?1:-1)};
  const finish=()=>{clearInterval(timer);testing=false;let score=0,wrong=0;
    qs.forEach((q,i)=>{if(ans[i]===q.right)score++;else if(ans[i]!=null)wrong++});
    const id=crypto.randomUUID();S.results[id]={id,chapter,score,total:qs.length,t:Date.now()};save();
    m.innerHTML=`<section class="hero">${ring(score/qs.length,score+'/'+qs.length)}<div><h1>${score==qs.length?'All correct':'Test complete'}</h1><p>${wrong} wrong, ${qs.length-score-wrong} skipped</p><a class="btn sun" href="#setup/${enc(chapter)}" id="again">Practise again</a></div></section><h2>Review answers</h2>`+qs.map((q,i)=>`<div class="card"><b>Question ${i+1}</b><div>${clean(q.q)}</div>${q.opts.map((o,j)=>`<div class="o ${j==q.right?'ok':j===ans[i]?'bad':''}"><i>${'ABCDEF'[j]}</i><span>${clean(o)}</span>${j===ans[i]?'<small>Your answer</small>':''}</div>`).join('')}</div>`).join('');
    $('#again').onclick=e=>{if(location.hash==e.target.hash){e.preventDefault();route()}};scrollTo(0,0)};
  $('#sub').onclick=()=>{const left=qs.length-ans.filter(a=>a!=null).length;if(!left||confirm(`${left} unanswered. Submit anyway?`))finish()};
  const tick=()=>{const used=(Date.now()-start)/1000|0,t=secs?Math.max(0,secs-used):used;$('#clock').textContent=`${t/60|0}:${String(t%60).padStart(2,'0')}`;$('#clock').classList.toggle('low',secs>0&&t<=30);if(secs&&!t)finish()};
  clearInterval(timer);timer=setInterval(tick,500);tick();show(0,0);scrollTo(0,0);
}

/* GitHub sync: one data.json in a private repository */
let chain=Promise.resolve();
const sync=()=>chain=chain.then(doSync,doSync);
async function doSync(){
  const g=load('gh');if(!g?.token)return 'Sync is not set up.';
  const repo=`https://api.github.com/repos/${encodeURIComponent(g.owner)}/${encodeURIComponent(g.repo)}`,url=repo+'/contents/data.json';
  const H={Authorization:'Bearer '+g.token,Accept:'application/vnd.github+json'};
  try{
    const info=await fetch(repo,{headers:H});if(!info.ok)return `GitHub refused (${info.status}). Check the name and token.`;
    if(!(await info.json()).private)return 'Stopped: that repository is public. Use a private one.';
    const r=await fetch(url,{headers:H,cache:'no-store'});let sha;
    if(r.ok){const j=await r.json();sha=j.sha;
      const R=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(j.content.replace(/\s/g,'')),c=>c.charCodeAt(0))));
      Object.assign(S.results,R.results);
      for(const [k,q] of Object.entries(R.qs||{}))if(!S.qs[k]||q.u>S.qs[k].u)S.qs[k]=q;
      for(const [k,t] of Object.entries(R.read||{}))S.read[k]=Math.max(t,S.read[k]||0);
      for(const [k,v] of Object.entries(R.cfg||{}))if(!S.cfg?.[k]||v.u>S.cfg[k].u)(S.cfg??={})[k]=v;
      localStorage.setItem('state',JSON.stringify(S));
    }else if(r.status!=404)return `Sync failed (${r.status}).`;
    let bin='';for(const b of new TextEncoder().encode(JSON.stringify(S)))bin+=String.fromCharCode(b);
    const w=await fetch(url,{method:'PUT',headers:H,body:JSON.stringify({message:'TAXELEA sync',content:btoa(bin),sha})});
    return w.ok?'Synced.':`Upload failed (${w.status}). Try again.`;
  }catch{return 'Offline. It will sync next time.'}
}

let current=location.hash;
function route(){
  if(testing){if(location.hash==current)return;if(!confirm('Leave this test? Your answers will be lost.')){history.pushState(null,'',current||'#home');return}testing=false}
  clearInterval(timer);current=location.hash;
  const [v,...a]=location.hash.slice(1).split('/'), name=Object.hasOwn(views,v)?v:'home';
  const draw=()=>{views[name](decodeURIComponent(a.join('/')));scrollTo(0,0)};
  document.startViewTransition&&!matchMedia('(prefers-reduced-motion:reduce)').matches?document.startViewTransition(draw):draw();
  const tab={tests:'tests',setup:'tests',settings:'settings'}[name]||'home';
  document.querySelectorAll('nav a').forEach(l=>l.toggleAttribute('aria-current',l.hash=='#'+tab));
}
addEventListener('hashchange',route);
document.addEventListener('click',e=>{const b=e.target.closest('[data-del]');if(!b)return;
  if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap Again to Delete';return}
  S.qs[b.dataset.del]={id:b.dataset.del,del:true,u:Date.now()};save();views.tests()});
addEventListener('online',sync);
refresh().then(async()=>{route();await sync();await pull();if(!testing&&/^(#home|#ch\/.*|#tests)?$/.test(location.hash))route()});
navigator.serviceWorker?.register('sw.js');

const paint=t=>{if(t)document.documentElement.style.colorScheme=t;const d=t?t=='dark':matchMedia('(prefers-color-scheme:dark)').matches;$('meta[name=theme-color]').content=d?'#090812':'#f5f4f8';return d};
paint(localStorage.getItem('theme'));
$('#theme').onclick=()=>{const t=paint(localStorage.getItem('theme'))?'light':'dark';localStorage.setItem('theme',t);paint(t)};
