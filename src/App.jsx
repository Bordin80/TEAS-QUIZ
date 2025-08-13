import React, { useEffect, useMemo, useState } from 'react'

// Helpers
const LS_KEY = 'teas7_items_v1'
const ABCD = 'ABCD'.split('')

function useLocalStorage(key, init) {
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? JSON.parse(raw) : init
    } catch { return init }
  })
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(state)) } catch {} }, [key, state])
  return [state, setState]
}
function uid(prefix='ITEM'){ return `${prefix}-${Math.random().toString(36).slice(2,8).toUpperCase()}` }
function shuffle(arr){ const a=arr.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]} return a }
function csvEscape(s){ if(s==null) return ''; return /[,\"\n]/.test(s)? `"${String(s).replace(/\"/g,'\"\"')}"` : String(s) }
function toCSV(items){
  const header = ['id','section','subject','subtopic','difficulty','type','stem','optionA','optionB','optionC','optionD','correct','rationale','reference','imageUrl','tags'].join(',')
  const rows = items.map(it => {
    const cols = [
      it.id, it.section, it.subject||'', it.subtopic||'', it.difficulty ?? '', it.type, it.stem,
      it.options[0]||'', it.options[1]||'', it.options[2]||'', it.options[3]||'',
      (it.correct||[]).map(i=>ABCD[i]).join('|'),
      it.rationale||'', it.reference||'', it.imageUrl||'', (it.tags||[]).join(',')
    ]
    return cols.map(csvEscape).join(',')
  })
  return [header, ...rows].join('\n')
}
function fromCSV(text){
  const lines = text.replace(/\r/g,'').split('\n').filter(Boolean)
  if (!lines.length) return []
  const header = lines[0].split(',')
  const out = []
  for (let li=1; li<lines.length; li++){
    const line = lines[li]
    const row = []
    let i=0
    while(i<line.length){
      if (line[i]==='"'){
        let j=i+1, cell=''
        while(j<line.length){
          if (line[j]==='"' && line[j+1]==='"'){ cell+='"'; j+=2; continue }
          if (line[j]==='"' && (j+1===line.length || line[j+1]===',')){ j++; break }
          cell+=line[j++]
        }
        row.push(cell); i=j+1
      } else {
        let j=i; while(j<line.length && line[j]!==',') j++
        row.push(line.slice(i,j)); i=j+1
      }
    }
    const obj = {}; header.forEach((h,idx)=> obj[h.trim()] = (row[idx]||'').trim())
    const correct = (obj.correct||'').split('|').filter(Boolean).map(ch => ABCD.indexOf(ch))
    out.push({
      id: obj.id || uid('CSV'),
      section: obj.section || 'Science',
      subject: obj.subject || '',
      subtopic: obj.subtopic || '',
      difficulty: obj.difficulty? Number(obj.difficulty) : 2,
      type: obj.type || 'single',
      stem: obj.stem || '',
      options: [obj.optionA||'', obj.optionB||'', obj.optionC||'', obj.optionD||''],
      correct: correct.length? correct : [0],
      rationale: obj.rationale || '',
      reference: obj.reference || '',
      imageUrl: obj.imageUrl || '',
      tags: obj.tags? String(obj.tags).split(',').map(s=>s.trim()).filter(Boolean) : [],
    })
  }
  return out
}
function formatTime(s){ const m=Math.floor(s/60), r=s%60; return `${m}:${String(r).padStart(2,'0')}` }

const BLANK_ITEM = {
  id: '',
  section: 'Science',
  subject: 'Anatomy & Physiology',
  subtopic: '',
  difficulty: 2,
  type: 'single',
  stem: '',
  options: ['', '', '', ''],
  correct: [0],
  rationale: '',
  reference: '',
  imageUrl: '',
  tags: [],
}

function Header({tab,setTab}){
  return (
    <div className='sticky top-0 z-10 bg-white/80 backdrop-blur border-b'>
      <div className='max-w-6xl mx-auto px-4 py-3 flex items-center justify-between'>
        <div className='text-xl md:text-2xl font-bold'>TEAS 7 Quiz Generator</div>
        <div className='space-x-2'>
          {['Practice','Admin','About'].map(t=>(
            <button key={t} onClick={()=>setTab(t)} className={`px-3 py-1.5 rounded-xl text-sm font-medium border ${tab===t? 'bg-black text-white border-black':'hover:bg-gray-100'}`}>{t}</button>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function App(){
  const [tab, setTab] = useState('Practice')
  const [items, setItems] = useLocalStorage(LS_KEY, [])

  useEffect(()=>{
    if (items.length===0){
      const demo = [
        {
          id: uid('SCI'), section:'Science', subject:'Anatomy & Physiology', subtopic:'Cardiovascular system', difficulty:2,
          type:'single', stem:'Which structure prevents the backflow of blood into the left atrium during ventricular contraction?',
          options:['Mitral (bicuspid) valve','Aortic valve','Tricuspid valve','Pulmonary valve'], correct:[0],
          rationale:'During left ventricular systole, the mitral valve closes to prevent regurgitation into the left atrium.',
        },
        {
          id: uid('SCI'), section:'Science', subject:'Chemistry', subtopic:'Solutions & pH', difficulty:2,
          type:'single', stem:'A solution with [H+] = 1 × 10^-3 M has a pH of:',
          options:['1','2','3','11'], correct:[2], rationale:'pH = -log10[H+] = 3.',
        },
        {
          id: uid('SCI'), section:'Science', subject:'Scientific Reasoning', subtopic:'Experimental design', difficulty:2,
          type:'multi', stem:'Which of the following improve the reliability of an experiment? (Select all that apply)',
          options:['Larger sample size','Controlling confounding variables','Using different procedures for each group','Random assignment'],
          correct:[0,1,3], rationale:'Reliability increases with adequate sample size, control of confounders, and random assignment.',
        },
      ]
      setItems(demo)
    }
  },[])

  return (
    <div className='min-h-screen bg-gradient-to-b from-white to-gray-50'>
      <Header tab={tab} setTab={setTab} />
      <main className='max-w-6xl mx-auto px-4 py-6'>
        {tab==='Practice' && <Practice items={items} />}
        {tab==='Admin' && <Admin items={items} setItems={setItems} />}
        {tab==='About' && <About />}
      </main>
    </div>
  )
}

function Admin({items, setItems}){
  const [draft, setDraft] = useState({...BLANK_ITEM, id: uid('ITEM')})
  const [csvText, setCsvText] = useState('')

  function upsert(){
    if (!draft.stem.trim()) return alert('Please enter a question stem.')
    if (draft.options.some(o=>!o.trim())) return alert('Please fill all four answer options.')
    if (draft.type==='single' && draft.correct.length!==1) return alert('Single-answer questions must have exactly one correct option.')
    const idx = items.findIndex(it=>it.id===draft.id)
    const next = items.slice()
    if (idx>=0) next[idx] = draft; else next.unshift(draft)
    setItems(next)
    setDraft({...BLANK_ITEM, id: uid('ITEM')})
  }
  function remove(id){
    if (!confirm('Delete this item?')) return
    setItems(items.filter(it=>it.id!==id))
  }
  function exportCSV(){
    const blob = new Blob([toCSV(items)], {type:'text/csv;charset=utf-8;'})
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'teas7_items.csv'; a.click()
    URL.revokeObjectURL(url)
  }
  function importCSV(){
    try{
      const parsed = fromCSV(csvText)
      if (!parsed.length) return alert('No rows parsed. Check headers.')
      const map = new Map(items.map(it=>[it.id,it]))
      parsed.forEach(p=>map.set(p.id,p))
      setItems(Array.from(map.values()))
      alert(`Imported ${parsed.length} items.`)
      setCsvText('')
    }catch(e){ alert('Import failed: ' + (e?.message || e)) }
  }
  function updateCorrect(idx){
    if (draft.type==='single') setDraft({...draft, correct:[idx]})
    else {
      const set = new Set(draft.correct)
      set.has(idx)? set.delete(idx) : set.add(idx)
      setDraft({...draft, correct: Array.from(set).sort()})
    }
  }

  return (
    <div className='grid md:grid-cols-2 gap-6'>
      <section className='bg-white border rounded-2xl p-4 shadow-sm'>
        <h2 className='text-lg font-semibold mb-3'>Create / Edit Item</h2>
        <div className='grid grid-cols-2 gap-3'>
          <label className='col-span-1 text-sm'>ID
            <input className='mt-1 w-full border rounded-xl px-3 py-2' value={draft.id} onChange={e=>setDraft({...draft, id:e.target.value})}/>
          </label>
          <label className='col-span-1 text-sm'>Section
            <select className='mt-1 w-full border rounded-xl px-3 py-2' value={draft.section} onChange={e=>setDraft({...draft, section:e.target.value})}>
              {['Reading','Math','Science','English & Language Usage'].map(s=>(<option key={s} value={s}>{s}</option>))}
            </select>
          </label>
          <label className='col-span-1 text-sm'>Subject
            <input className='mt-1 w-full border rounded-xl px-3 py-2' placeholder='e.g., Anatomy & Physiology' value={draft.subject}
              onChange={e=>setDraft({...draft, subject:e.target.value})}/>
          </label>
          <label className='col-span-1 text-sm'>Subtopic
            <input className='mt-1 w-full border rounded-xl px-3 py-2' value={draft.subtopic}
              onChange={e=>setDraft({...draft, subtopic:e.target.value})}/>
          </label>
          <label className='col-span-1 text-sm'>Difficulty (1–5)
            <input type='number' min={1} max={5} className='mt-1 w-full border rounded-xl px-3 py-2' value={draft.difficulty}
              onChange={e=>setDraft({...draft, difficulty:Number(e.target.value)})}/>
          </label>
          <label className='col-span-1 text-sm'>Type
            <select className='mt-1 w-full border rounded-xl px-3 py-2' value={draft.type}
              onChange={e=>setDraft({...draft, type:e.target.value, correct: e.target.value==='single'? [draft.correct[0] ?? 0] : draft.correct})}>
              <option value='single'>single</option>
              <option value='multi'>multi</option>
            </select>
          </label>
          <label className='col-span-2 text-sm'>Question (stem)
            <textarea className='mt-1 w-full border rounded-xl px-3 py-2' rows={3} value={draft.stem} onChange={e=>setDraft({...draft, stem:e.target.value})}/>
          </label>
          {draft.options.map((opt,i)=>(
            <label key={i} className='col-span-1 text-sm'>Option {ABCD[i]}
              <input className='mt-1 w-full border rounded-xl px-3 py-2' value={opt}
                onChange={e=>{ const next=draft.options.slice(); next[i]=e.target.value; setDraft({...draft, options: next}) }}/>
            </label>
          ))}
          <div className='col-span-2'>
            <div className='text-sm mb-1'>Correct option(s)</div>
            <div className='flex gap-2'>
              {draft.options.map((_,i)=>(
                <button key={i} onClick={()=>updateCorrect(i)} className={`px-3 py-1.5 rounded-xl border ${draft.correct.includes(i)? 'bg-emerald-600 text-white border-emerald-700':'hover:bg-gray-100'}`}>{ABCD[i]}</button>
              ))}
            </div>
          </div>
          <label className='col-span-2 text-sm'>Rationale
            <textarea className='mt-1 w-full border rounded-xl px-3 py-2' rows={2} value={draft.rationale} onChange={e=>setDraft({...draft, rationale:e.target.value})}/>
          </label>
          <label className='col-span-1 text-sm'>Reference
            <input className='mt-1 w-full border rounded-xl px-3 py-2' value={draft.reference} onChange={e=>setDraft({...draft, reference:e.target.value})}/>
          </label>
          <label className='col-span-1 text-sm'>Image URL (optional)
            <input className='mt-1 w-full border rounded-xl px-3 py-2' value={draft.imageUrl} onChange={e=>setDraft({...draft, imageUrl:e.target.value})}/>
          </label>
          <label className='col-span-2 text-sm'>Tags (comma-separated)
            <input className='mt-1 w-full border rounded-xl px-3 py-2' value={(draft.tags||[]).join(',')}
              onChange={e=>setDraft({...draft, tags: e.target.value.split(',').map(s=>s.trim()).filter(Boolean)})}/>
          </label>
        </div>
        <div className='mt-3 flex gap-2'>
          <button onClick={upsert} className='px-4 py-2 rounded-xl bg-black text-white'>Save item</button>
          <button onClick={()=>setDraft({...BLANK_ITEM, id: uid('ITEM')})} className='px-4 py-2 rounded-xl border'>Reset</button>
        </div>
      </section>

      <section className='bg-white border rounded-2xl p-4 shadow-sm'>
        <h2 className='text-lg font-semibold mb-3'>Bulk Import / Export</h2>
        <div className='flex gap-2 mb-3'>
          <button onClick={exportCSV} className='px-4 py-2 rounded-xl border'>Export CSV</button>
          <a href='/teas_quiz_template.csv' className='px-4 py-2 rounded-xl border hover:bg-gray-50'>Download CSV Template</a>
        </div>
        <textarea className='w-full border rounded-xl px-3 py-2 h-48' placeholder='Paste CSV content here to import...' value={csvText} onChange={e=>setCsvText(e.target.value)} />
        <div className='mt-2 flex gap-2'>
          <button onClick={importCSV} className='px-4 py-2 rounded-xl bg-emerald-600 text-white'>Import CSV</button>
          <button onClick={()=>setItems([])} className='px-4 py-2 rounded-xl border'>Clear All Items</button>
        </div>

        <h3 className='text-base font-semibold mt-6 mb-2'>Item Bank ({items.length})</h3>
        <div className='max-h-64 overflow-auto divide-y'>
          {items.map(it => (
            <div key={it.id} className='py-2 flex items-start gap-3'>
              <div className='text-xs text-gray-500 w-28 shrink-0'>{it.id}</div>
              <div className='flex-1'>
                <div className='text-sm font-medium'>{it.stem}</div>
                <div className='text-xs text-gray-500'>{it.section} • {it.subject} • {it.type} • diff {it.difficulty ?? '-'}</div>
              </div>
              <button onClick={()=>setDraft(it)} className='px-2 py-1 rounded-lg border text-xs'>Edit</button>
              <button onClick={()=>remove(it.id)} className='px-2 py-1 rounded-lg border text-xs'>Delete</button>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

function Practice({items}){
  const [filters, setFilters] = useState({
    section: 'Science',
    subjects: [],
    difficultyMin: 1,
    difficultyMax: 5,
    count: 10,
    timed: true,
    secondsPerQ: 75,
  })
  const [session, setSession] = useState(null)
  const [elapsed, setElapsed] = useState(0)

  useEffect(()=>{
    if (!session) return
    const t = setInterval(()=> setElapsed(Math.floor((Date.now()-session.startedAt)/1000)), 250)
    return ()=> clearInterval(t)
  },[session])

  const subjects = useMemo(()=> Array.from(new Set(items.filter(i=>i.section===filters.section).map(i=>i.subject || 'Other'))), [items, filters.section])

  const pool = useMemo(()=> items.filter(i =>
    i.section===filters.section &&
    (filters.subjects.length===0 || filters.subjects.includes(i.subject || 'Other')) &&
    (i.difficulty ?? 3) >= filters.difficultyMin && (i.difficulty ?? 3) <= filters.difficultyMax
  ), [items, filters])

  function start(){
    if (pool.length===0) return alert('No items match your filters.')
    const chosen = shuffle(pool).slice(0, Math.min(filters.count, pool.length))
    const order = chosen.map((_,idx)=>idx)
    const shuffled = {}
    chosen.forEach((q,idx)=> { shuffled[idx] = shuffle([0,1,2,3]) })
    setSession({ startedAt: Date.now(), qIndex: 0, order, pool: chosen, answers: {}, shuffled })
    setElapsed(0)
  }
  function choose(optIdx){
    if (!session) return
    const q = session.qIndex
    const map = session.shuffled[q]
    const originalIdx = map[optIdx]
    const current = session.answers[q] || []
    const qtype = session.pool[q].type
    const next = (qtype==='single') ? [originalIdx] : (current.includes(originalIdx) ? current.filter(i=>i!==originalIdx) : [...current, originalIdx])
    setSession({...session, answers: {...session.answers, [q]: next}})
  }
  const nextQ = ()=> session && setSession({...session, qIndex: Math.min(session.qIndex+1, session.pool.length-1)})
  const prevQ = ()=> session && setSession({...session, qIndex: Math.max(session.qIndex-1, 0)})
  const quit = ()=> { if (!confirm('End this session?')) return; setSession(null) }
  function submit(){
    if (!session) return
    const total = session.pool.length
    let correct = 0
    session.pool.forEach((q, idx)=>{
      const a = (session.answers[idx]||[]).slice().sort().join(',')
      const c = q.correct.slice().sort().join(',')
      if (a===c) correct++
    })
    const score = Math.round(100*correct/total)
    alert(`Your score: ${score}% (\n${correct}/${total} correct)\nTime: ${formatTime(elapsed)}`)
  }

  const totalTime = filters.timed ? Math.round(filters.secondsPerQ * (session?.pool.length || filters.count)) : null
  const remaining = totalTime ? Math.max(0, totalTime - elapsed) : null
  const timeUp = remaining != null && remaining === 0
  useEffect(()=>{ if (timeUp && session) submit() }, [timeUp])

  return (
    <div className='grid md:grid-cols-3 gap-6'>
      <div className='md:col-span-1 bg-white border rounded-2xl p-4 shadow-sm'>
        <h2 className='text-lg font-semibold mb-3'>Filters</h2>
        <label className='block text-sm mb-2'>Section
          <select className='mt-1 w-full border rounded-xl px-3 py-2' value={filters.section}
            onChange={e=>setFilters({...filters, section:e.target.value, subjects: []})}>
            {['Reading','Math','Science','English & Language Usage'].map(s=> <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className='block text-sm mb-2'>Subjects
          <div className='mt-1 flex flex-wrap gap-2'>
            {subjects.map(s => (
              <button key={s} onClick={()=> setFilters(f=> ({...f, subjects: f.subjects.includes(s) ? f.subjects.filter(x=>x!==s) : [...f.subjects, s]}))}
                className={`px-3 py-1.5 rounded-xl border text-sm ${filters.subjects.includes(s)? 'bg-black text-white border-black':'hover:bg-gray-100'}`}>{s}</button>
            ))}
          </div>
        </label>
        <label className='block text-sm mb-2'>Difficulty range
          <div className='flex items-center gap-2 mt-1'>
            <input type='number' min={1} max={5} className='w-16 border rounded-xl px-2 py-1' value={filters.difficultyMin}
              onChange={e=>setFilters({...filters, difficultyMin: Number(e.target.value)})} />
            <span>to</span>
            <input type='number' min={1} max={5} className='w-16 border rounded-xl px-2 py-1' value={filters.difficultyMax}
              onChange={e=>setFilters({...filters, difficultyMax: Number(e.target.value)})} />
          </div>
        </label>
        <label className='block text-sm mb-2'>Number of questions
          <input type='number' min={1} max={100} className='mt-1 w-24 border rounded-xl px-3 py-2' value={filters.count}
            onChange={e=>setFilters({...filters, count: Number(e.target.value)})} />
        </label>
        <div className='flex items-center gap-2 mt-2'>
          <input id='timed' type='checkbox' checked={filters.timed} onChange={e=>setFilters({...filters, timed: e.target.checked})} />
          <label htmlFor='timed' className='text-sm'>Timed (seconds per question)</label>
        </div>
        {filters.timed && (
          <input type='number' min={15} max={180} className='mt-2 w-24 border rounded-xl px-3 py-2' value={filters.secondsPerQ}
            onChange={e=>setFilters({...filters, secondsPerQ: Number(e.target.value)})} />
        )}
        <div className='mt-4 flex gap-2'>
          {!session && <button onClick={start} className='px-4 py-2 rounded-xl bg-black text-white'>Start</button>}
          {session && <button onClick={quit} className='px-4 py-2 rounded-xl border'>End</button>}
        </div>
      </div>

      <div className='md:col-span-2 bg-white border rounded-2xl p-4 shadow-sm min-h-[400px]'>
        {!session ? (
          <EmptyState poolCount={pool.length} />
        ) : (
          <QuizPane session={session} choose={choose} nextQ={nextQ} prevQ={prevQ} submit={submit} remaining={remaining} />
        )}
      </div>
    </div>
  )
}

function EmptyState({poolCount}){
  return (
    <div className='h-full flex flex-col items-center justify-center text-center p-8'>
      <div className='text-3xl font-semibold mb-2'>Ready to practice?</div>
      <p className='text-gray-600 max-w-xl'>Use the filters to choose a section, subjects, difficulty, and the number of questions. Then click <span className='font-semibold'>Start</span>. Your item bank currently contains <span className='font-semibold'>{poolCount}</span> matching items.</p>
    </div>
  )
}

function QuizPane({session, choose, nextQ, prevQ, submit, remaining}){
  const q = session.pool[session.qIndex]
  const map = session.shuffled[session.qIndex]
  const displayOptions = map.map(m => q.options[m])
  const chosen = new Set(session.answers[session.qIndex] || [])
  const isMulti = q.type === 'multi'

  return (
    <div>
      <div className='flex items-center justify-between mb-4'>
        <div className='text-sm text-gray-600'>Question {session.qIndex+1} / {session.pool.length} • {q.section} • {q.subject}</div>
        <div className='text-sm'>
          {remaining != null && (<span className={`px-2 py-1 rounded-lg border ${remaining < 30 ? 'border-red-500 text-red-600' : ''}`}>Time left: {formatTime(remaining)}</span>)}
        </div>
      </div>

      <div className='text-lg font-medium mb-3'>{q.stem}</div>
      {q.imageUrl && (<div className='mb-3'><img src={q.imageUrl} alt='figure' className='max-h-64 rounded-xl border'/></div>)}

      <div className='space-y-2'>
        {displayOptions.map((opt, i)=>{
          const originalIdx = map[i]
          const active = chosen.has(originalIdx)
          return (
            <button key={i} onClick={()=>choose(i)} className={`w-full text-left px-4 py-3 rounded-xl border transition ${active? 'bg-emerald-50 border-emerald-400':'hover:bg-gray-50'}`}>
              <div className='flex items-start gap-3'>
                <span className={`mt-1 inline-flex items-center justify-center w-6 h-6 rounded-md border ${active?'bg-emerald-600 text-white border-emerald-600':''}`}>{ABCD[i]}</span>
                <span>{opt}</span>
              </div>
            </button>
          )
        })}
      </div>

      <div className='flex items-center justify-between mt-4'>
        <div className='text-xs text-gray-500'>{isMulti ? 'Select all that apply' : 'Select one'}</div>
        <div className='flex gap-2'>
          <button onClick={prevQ} className='px-4 py-2 rounded-xl border'>Prev</button>
          <button onClick={nextQ} className='px-4 py-2 rounded-xl border'>Next</button>
          <button onClick={submit} className='px-4 py-2 rounded-xl bg-black text-white'>Submit</button>
        </div>
      </div>

      {q.rationale && (
        <details className='mt-4'>
          <summary className='cursor-pointer text-sm text-gray-600 hover:text-gray-800'>Show rationale</summary>
          <div className='mt-2 text-sm bg-gray-50 rounded-xl p-3 border'>{q.rationale}</div>
        </details>
      )}
    </div>
  )
}

function About(){
  return (
    <div className='prose max-w-none'>
      <h2>About this app</h2>
      <p>This MVP helps you build a TEAS 7-aligned item bank and deliver timed practice. Import/export via CSV, filter by domain, and support both single-answer and multiple-select items. Add images and rationales to enrich learning.</p>
      <h3>Recommended next steps</h3>
      <ul>
        <li>Convert to a Progressive Web App (PWA) for offline use.</li>
        <li>Add user auth and cloud sync (e.g., Supabase/Firebase).</li>
        <li>Analytics dashboard (accuracy by objective, time-per-item, weak areas).</li>
        <li>Question templates and distractor helpers for rapid authoring.</li>
        <li>Access code gating for book buyers (redeemable codes).</li>
      </ul>
    </div>
  )
}
