import {useEffect,useRef,useState} from 'react';
import * as pdf from 'pdfjs-dist';
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import DOMPurify from 'dompurify';
import {X,ZoomIn,ZoomOut,ChevronLeft,ChevronRight,Download,Bookmark,CheckCircle2,Flag} from 'lucide-react';
import {getFile,samplePdf} from './store';
pdf.GlobalWorkerOptions.workerSrc=worker;
const html=s=>({__html:DOMPurify.sanitize(s,{FORBID_TAGS:['style','form','input','button']})});
export function Viewer({item,update,close}){
 const canvas=useRef(),[doc,setDoc]=useState(),[page,setPage]=useState(1),[zoom,setZoom]=useState(1),[url,setUrl]=useState(),[error,setError]=useState('');
 useEffect(()=>{let u,task,live=true;(async()=>{try{const blob=item.sample?samplePdf(item.name):await getFile(item.id);if(!live)return;u=URL.createObjectURL(blob);setUrl(u);task=pdf.getDocument(u);const d=await task.promise;if(live){setDoc(d);update({pages:d.numPages})}}catch{if(live)setError('This PDF could not be opened. Add it again.')}})();return()=>{live=false;task?.destroy();u&&URL.revokeObjectURL(u)}},[item.id]);
 useEffect(()=>{let r,live=true;doc?.getPage(page).then(p=>{if(!live)return;const viewport=p.getViewport({scale:zoom*1.3}),c=canvas.current;c.width=viewport.width;c.height=viewport.height;r=p.render({canvasContext:c.getContext('2d'),viewport});r.promise.catch(()=>{})});return()=>{live=false;r?.cancel()}},[doc,page,zoom]);
 return <div className="fixed inset-0 z-40 flex bg-black/60 p-2 sm:p-8" role="dialog" aria-modal="true"><div className="card m-auto flex h-full w-full max-w-4xl flex-col">
  <div className="flex flex-wrap items-center gap-2 border-b border-inherit p-3">
   <b className="mr-auto truncate">{item.name}</b>
   <button className="btn" aria-label="Zoom out" onClick={()=>setZoom(z=>Math.max(.5,z-.25))}><ZoomOut size={16}/></button><span className="muted tabular-nums">{Math.round(zoom*100)}%</span><button className="btn" aria-label="Zoom in" onClick={()=>setZoom(z=>Math.min(3,z+.25))}><ZoomIn size={16}/></button>
   <button className={`btn ${item.saved?'primary':''}`} aria-label="Bookmark" onClick={()=>update({saved:!item.saved})}><Bookmark size={16}/></button>
   <button className={`btn ${item.done?'primary':''}`} onClick={()=>update({done:!item.done})}><CheckCircle2 size={16}/>{item.done?'Completed':'Mark completed'}</button>
   {url&&<a className="btn" href={url} download={item.name+'.pdf'} aria-label="Download"><Download size={16}/></a>}
   <button className="btn" aria-label="Close" onClick={close}><X size={16}/></button>
  </div>
  <div className="flex-1 overflow-auto p-4">{error?<p>{error}</p>:<canvas ref={canvas} className="mx-auto bg-white shadow"/>}</div>
  <div className="flex items-center justify-center gap-3 border-t border-inherit p-2 tabular-nums"><button className="btn" aria-label="Previous page" disabled={page<2} onClick={()=>setPage(page-1)}><ChevronLeft size={16}/></button>Page {page} of {doc?.numPages??'…'}<button className="btn" aria-label="Next page" disabled={!doc||page>=doc.numPages} onClick={()=>setPage(page+1)}><ChevronRight size={16}/></button></div>
 </div></div>
}
export function Quiz({item,update,close}){
 const qs=item.questions,[n,setN]=useState(0),[answers,setAnswers]=useState({}),[flags,setFlags]=useState({}),[left,setLeft]=useState(qs.length*60),[done,setDone]=useState(false),end=useRef(Date.now()+qs.length*60000);
 useEffect(()=>{if(done)return;const t=setInterval(()=>setLeft(Math.max(0,Math.round((end.current-Date.now())/1000))),500);return()=>clearInterval(t)},[done]);
 const score=qs.filter((x,i)=>answers[i]===x.right).length;
 const finish=()=>{setDone(true);update({done:true,score,total:qs.length})};
 useEffect(()=>{if(!left&&!done)finish()},[left]);
 const answered=Object.keys(answers).length,x=qs[n];
 return <div className="fixed inset-0 z-50 overflow-auto bg-slate-50 dark:bg-[#0B0F19]"><div className="mx-auto max-w-2xl space-y-4 p-4">
  <div className="flex items-center gap-3"><b className="mr-auto">{item.name}</b><span className="tabular-nums" role="timer">{Math.floor(left/60)}:{String(left%60).padStart(2,'0')}</span><button className="btn" onClick={close}>{done?'Close':'Leave test'}</button></div>
  {done?<><div className="card p-6"><p className="text-3xl font-bold tabular-nums">{score} / {qs.length}</p><p className="muted">{answered-score} wrong, {qs.length-answered} skipped</p></div>
   {qs.map((y,i)=><div key={i} className="card space-y-2 p-4"><div dangerouslySetInnerHTML={html(y.text)}/><div className={answers[i]===y.right?'text-emerald-600':'text-rose-600'}>Your answer: {answers[i]==null?'Skipped':<span dangerouslySetInnerHTML={html(y.options[answers[i]])}/>}</div><div>Correct: <span dangerouslySetInnerHTML={html(y.options[y.right])}/></div></div>)}</>
  :<><div className="flex flex-wrap gap-2">{qs.map((_,i)=><button key={i} onClick={()=>setN(i)} className={`btn w-10 justify-center ${answers[i]!=null?'primary':''} ${flags[i]?'!border-amber-500 ring-2 ring-amber-500':''} ${i===n?'underline':''}`}>{i+1}</button>)}</div>
   <div className="card space-y-3 p-6"><div dangerouslySetInnerHTML={html(x.text)}/>{x.options.map((o,i)=><button key={i} onClick={()=>setAnswers({...answers,[n]:i})} className={`btn w-full ${answers[n]===i?'primary':''}`}><span dangerouslySetInnerHTML={html(o)}/></button>)}</div>
   <div className="flex gap-2"><button className="btn" onClick={()=>setFlags({...flags,[n]:!flags[n]})}><Flag size={16}/>{flags[n]?'Unflag':'Flag for review'}</button><button className="btn ml-auto" disabled={!n} onClick={()=>setN(n-1)}>Previous</button><button className="btn" disabled={n===qs.length-1} onClick={()=>setN(n+1)}>Next</button><button className="btn primary" onClick={finish}>Submit test</button></div></>}
 </div></div>
}
