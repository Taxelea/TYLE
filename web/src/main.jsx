import {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {LayoutDashboard,Folder,ListChecks,Library,BarChart3,ChevronRight,FileText,Plus,Search,Sun,Moon,PanelLeft,Upload,Play} from 'lucide-react';
import {SECTIONS,seed,makeTopic,makeItem,putFile,importZip} from './store';
import {Viewer,Quiz} from './panels';
import './index.css';
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const NAV=[['Dashboard',LayoutDashboard],['Topics',Folder],['All tests',ListChecks],['PDF library',Library],['Analytics',BarChart3]];
function App(){
 const [topics,setTopics]=useState(()=>read('topics',null)??seed()),[dark,setDark]=useState(()=>read('dark',false)),[view,setView]=useState('Topics'),[open,setOpen]=useState({}),[focus,setFocus]=useState(),[active,setActive]=useState(),[side,setSide]=useState(true),[query,setQuery]=useState(null),[status,setStatus]=useState('');
 useEffect(()=>{try{localStorage.setItem('topics',JSON.stringify(topics))}catch{setStatus('Browser storage is full. Recent changes are not saved.')}},[topics]);
 useEffect(()=>{localStorage.setItem('dark',dark);document.documentElement.classList.toggle('dark',dark)},[dark]);
 useEffect(()=>{const f=e=>{if((e.metaKey||e.ctrlKey)&&e.key==='k'){e.preventDefault();setQuery('')}if(e.key==='Escape'){setQuery(null)}};addEventListener('keydown',f);return()=>removeEventListener('keydown',f)},[]);
 const all=topics.flatMap(t=>SECTIONS.flatMap(([k,label])=>t.items[k].map(item=>({t,k,label,item}))));
 const edit=(tid,k,fn)=>setTopics(ts=>ts.map(t=>t.id===tid?{...t,items:{...t.items,[k]:fn(t.items[k])}}:t));
 const update=patch=>edit(active.tid,active.k,list=>list.map(i=>i.id===active.id?{...i,...patch}:i));
 const current=active&&all.find(a=>a.item.id===active.id)?.item;
 const show=r=>setActive({tid:r.t.id,k:r.k,id:r.item.id});
 const go=(tid,k)=>{setView('Topics');setFocus(k&&{tid,k});setOpen(o=>({...o,[tid]:true}));setQuery(null)};
 const add=async(tid,k,files)=>{for(const f of files){if(f.type!=='application/pdf'){setStatus(`${f.name} is not a PDF.`);continue}const item=makeItem(f.name.replace(/\.pdf$/i,''),{size:f.size});try{await putFile(item.id,f);edit(tid,k,l=>[...l,item])}catch{setStatus(`${f.name} could not be saved. Storage may be full.`)}}};
 const zips=async files=>{let list=topics,a=0,s=0;try{for(const f of files){const r=await importZip(f,list,n=>setStatus('Importing '+n));list=r.next;a+=r.added;s+=r.skipped;setTopics(list)}setStatus(`Imported ${a} items. ${s} locked or unreadable quizzes skipped.`)}catch(e){setStatus('Import stopped: '+e.message)}};
 const row=r=><button key={r.item.id} onClick={()=>show(r)} className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-slate-100 dark:hover:bg-gray-800">{r.k==='tests'?<Play size={16}/>:<FileText size={16}/>}<span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{r.item.name}</span><span className="muted tabular-nums">{r.k==='tests'?`${r.item.questions.length} questions`:`${r.item.pages?r.item.pages+' pages, ':''}${(r.item.size/1048576).toFixed(1)} MB`}, added {r.item.date}</span></span><span className="muted tabular-nums">{r.item.total?`${r.item.score}/${r.item.total}`:r.item.done?'Completed':''}</span></button>;
 const tests=all.filter(a=>a.k==='tests'),taken=tests.filter(a=>a.item.total),pdfs=all.filter(a=>a.k!=='tests');
 const stats=[['Topics',topics.length],['PDFs completed',`${pdfs.filter(a=>a.item.done).length}/${pdfs.length}`],['Average score',taken.length?Math.round(taken.reduce((s,a)=>s+a.item.score/a.item.total,0)/taken.length*100)+'%':'No tests yet']];
 return <div className="flex min-h-screen font-sans">
  <aside className={`card sticky top-0 h-screen shrink-0 space-y-1 !rounded-none p-2 transition-all ${side?'w-14 sm:w-52':'w-14'}`}>{NAV.map(([n,I])=><button key={n} title={n} onClick={()=>{setView(n);setFocus()}} className={`btn w-full !border-0 ${view===n?'primary':''}`}><I size={18}/>{side&&<span className="hidden sm:inline">{n}</span>}</button>)}</aside>
  <div className="min-w-0 flex-1">
   <header className="card sticky top-0 z-10 flex items-center gap-2 !rounded-none p-3"><button className="btn" aria-label="Toggle sidebar" onClick={()=>setSide(!side)}><PanelLeft size={16}/></button><span className="mr-auto truncate text-sm">{view}{focus&&` / ${topics.find(t=>t.id===focus.tid).name} / ${SECTIONS.find(s=>s[0]===focus.k)[1]}`}</span><button className="btn" onClick={()=>setQuery('')}><Search size={16}/><span className="hidden sm:inline">Search (⌘K)</span></button><button className="btn" aria-label="Toggle theme" onClick={()=>setDark(!dark)}>{dark?<Sun size={16}/>:<Moon size={16}/>}</button></header>
   <main className="mx-auto max-w-4xl space-y-4 p-4 sm:p-8">
    {status&&<p className="card p-3 text-sm" aria-live="polite">{status}</p>}
    {(view==='Dashboard'||view==='Analytics')&&<div className="grid gap-4 sm:grid-cols-3">{stats.map(([l,v])=><div key={l} className="card p-4"><p className="muted">{l}</p><p className="text-2xl font-bold tabular-nums">{v}</p></div>)}</div>}
    {view==='Analytics'&&<div className="card p-2">{taken.length?taken.map(row):<p className="muted p-4">Finish a lecture test to see your scores.</p>}</div>}
    {view==='Dashboard'&&<div className="card p-2"><p className="p-2 font-semibold">Bookmarked</p>{all.some(a=>a.item.saved)?all.filter(a=>a.item.saved).map(row):<p className="muted p-2">Bookmark a PDF to keep it here.</p>}</div>}
    {view==='All tests'&&<div className="card p-2">{tests.map(row)}</div>}
    {view==='PDF library'&&<div className="card p-2">{pdfs.map(row)}</div>}
    {view==='Topics'&&<><div className="flex flex-wrap gap-2"><h1 className="mr-auto text-2xl font-bold">Topics</h1><label className="btn cursor-pointer"><Upload size={16}/>Import ZIPs<input type="file" accept=".zip" multiple hidden onChange={e=>zips([...e.target.files])}/></label><button className="btn primary" onClick={()=>{const n=prompt('Topic name')?.trim();if(n)setTopics([...topics,makeTopic(n)])}}><Plus size={16}/>New topic</button></div>
     {topics.filter(t=>!focus||t.id===focus.tid).map(t=><section key={t.id} className="card p-3"><button className="flex w-full items-center gap-2 p-1 font-semibold" aria-expanded={!!open[t.id]} onClick={()=>setOpen({...open,[t.id]:!open[t.id]})}><ChevronRight size={18} className={`transition ${open[t.id]?'rotate-90':''}`}/><Folder size={18} className="text-indigo-500"/><span className="mr-auto">{t.name}</span><span className="muted tabular-nums">{Object.values(t.items).flat().length} items</span></button>
      <div className={`grid transition-all duration-300 ${open[t.id]?'grid-rows-[1fr]':'invisible grid-rows-[0fr]'}`}><div className="overflow-hidden"><div className="ml-3 mt-2 border-l border-slate-200 dark:border-gray-800">{SECTIONS.filter(([k])=>!focus||k===focus.k).map(([k,label])=><div key={k} className="relative pb-3 pl-5 before:absolute before:left-0 before:top-4 before:w-4 before:border-t before:border-slate-200 dark:before:border-gray-800">
        <div className="flex items-center gap-2"><button className="mr-auto text-sm font-semibold" onClick={()=>focus?setFocus():go(t.id,k)}>{label} <span className="muted tabular-nums">{t.items[k].length}</span></button>{k!=='tests'&&<><button className="btn !py-1" onClick={()=>{const n=prompt('Name of the sample entry')?.trim();if(n)edit(t.id,k,l=>[...l,makeItem(n,{sample:true,size:1024})])}}>Add sample</button><label className="btn cursor-pointer !py-1"><Plus size={14}/>Add resource<input type="file" accept="application/pdf" multiple hidden onChange={e=>{add(t.id,k,[...e.target.files]);e.target.value=''}}/></label></>}{k==='tests'&&<button className="btn !py-1" onClick={()=>{const text=prompt('Question')?.trim(),options=text&&prompt('Options separated by |, correct one first')?.split('|').map(s=>s.trim()).filter(Boolean);if(options?.length>1){const right=Math.floor(Math.random()*options.length),list=options.slice(1);list.splice(right,0,options[0]);edit(t.id,k,l=>[...l,makeItem(text.slice(0,60),{questions:[{text,options:list,right}]})])}}}><Plus size={14}/>Add resource</button>}</div>
        {t.items[k].length?t.items[k].map(item=>row({t,k,item})):<p className="muted py-1">Nothing here yet.</p>}</div>)}</div></div></div></section>)}</>}
   </main></div>
  {query!==null&&<div className="fixed inset-0 z-30 bg-black/50 p-4 pt-24" onClick={()=>setQuery(null)}><div className="card mx-auto max-h-[60vh] max-w-lg overflow-auto p-2" onClick={e=>e.stopPropagation()}><input autoFocus className="field" placeholder="Search topics, folders, PDFs and tests" value={query} onChange={e=>setQuery(e.target.value)}/>
   {topics.flatMap(t=>[[t.name,t.id],...SECTIONS.map(([k,l])=>[`${t.name} / ${l}`,t.id,k])]).filter(x=>x[0].toLowerCase().includes(query.toLowerCase())).slice(0,8).map(([l,tid,k])=><button key={l} className="btn w-full !border-0" onClick={()=>go(tid,k)}><Folder size={14}/>{l}</button>)}
   {all.filter(a=>a.item.name.toLowerCase().includes(query.toLowerCase())).slice(0,8).map(r=><div key={r.item.id} onClick={()=>setQuery(null)}>{row(r)}</div>)}</div></div>}
  {current&&(active.k==='tests'?<Quiz key={current.id} item={current} update={update} close={()=>setActive()}/>:<Viewer key={current.id} item={current} update={update} close={()=>setActive()}/>)}
 </div>
}
createRoot(document.getElementById('root')).render(<App/>);
