/* ===== REGEX MATCHER PRO — BUNDLED (no ES modules) ===== */

// ── Constants ──────────────────────────────────────────
const HISTORY_KEY = 'regexMatcherPro_history';
const THEME_KEY   = 'regexMatcherPro_theme';
const MAX_HISTORY = 10;
const RESULT = { TRUE: 'TRUE', FALSE: 'FALSE', INVALID: 'INVALID' };
const TIMING = { SLOW: 1200, NORMAL: 600, FAST: 200, TOAST: 3500 };
const EXAMPLES = [
  { p: 'AAAB', q: 'A+B',  label: 'A+ matches multiple As, then B' },
  { p: 'AABA', q: 'AA',   label: 'Exact two-char match — False' },
  { p: 'ABC',  q: '+AB',  label: '+ at start — Invalid Pattern' },
  { p: 'AAAA', q: 'A+',   label: 'A+ matches all four As' },
  { p: 'B',    q: 'A+B',  label: 'No A before B — False' },
  { p: 'AAAB', q: 'A++B', label: 'Double ++ — Invalid Pattern' },
];

// ── Helpers ────────────────────────────────────────────
function lsGet(k){try{return JSON.parse(localStorage.getItem(k));}catch{return null;}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch{}}
function debounce(fn,ms=300){let t;return(...a)=>{clearTimeout(t);t=setTimeout(()=>fn(...a),ms);};}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function uid(){return Math.random().toString(36).slice(2,9);}
function deepClone(o){return JSON.parse(JSON.stringify(o));}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function formatTS(d=new Date()){return d.toLocaleString('en-IN',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:true});}
function charSpans(str,cls){return[...str].map((c,i)=>`<span class="${cls}-char" data-index="${i}">${c}</span>`).join('');}

// ── Validator ──────────────────────────────────────────
function validatePattern(Q){
  if(!Q||!Q.trim()) return{valid:false,error:'Pattern cannot be empty.'};
  if(Q[0]==='+') return{valid:false,error:"'+' cannot be the first character — nothing to repeat."};
  for(let i=0;i<Q.length;i++){
    if(!/[A-Z+]/.test(Q[i])) return{valid:false,error:`Invalid character '${Q[i]}' at position ${i+1}. Only A-Z and '+' allowed.`};
    if(Q[i]==='+' && i>0 && Q[i-1]==='+') return{valid:false,error:`Consecutive '++' at position ${i+1} is not allowed.`};
  }
  return{valid:true,error:''};
}
function validateString(P){
  if(!P||!P.trim()) return{valid:false,error:'Input string cannot be empty.'};
  if(!/^[A-Z]+$/.test(P)) return{valid:false,error:'String must contain only uppercase letters A–Z.'};
  return{valid:true,error:''};
}

// ── Matcher ────────────────────────────────────────────
function match(P,Q){
  const m=P.length, n=Q.length;
  const dp=Array.from({length:m+1},()=>new Array(n+1).fill(false));
  dp[0][0]=true;
  for(let i=1;i<=m;i++){
    for(let j=1;j<=n;j++){
      const pc=P[i-1], qc=Q[j-1];
      if(qc==='+'){
        const prev=Q[j-2];
        if(pc===prev){
          const one=j>=2?dp[i-1][j-2]:false;
          const ext=dp[i-1][j];
          dp[i][j]=one||ext;
        }
      } else {
        if(pc===qc) dp[i][j]=dp[i-1][j-1];
      }
    }
  }
  return{result:dp[m][n]?RESULT.TRUE:RESULT.FALSE, dpTable:dp};
}

// ── Step Engine ────────────────────────────────────────
function buildSteps(P,Q){
  const m=P.length, n=Q.length, steps=[];
  const dp=Array.from({length:m+1},()=>new Array(n+1).fill(false));
  dp[0][0]=true;
  steps.push({i:0,j:0,pIndex:-1,qIndex:-1,pChar:'',qChar:'',decision:'Base case: empty string matches empty pattern → TRUE',value:true,dpSnapshot:deepClone(dp)});
  for(let j=1;j<=n;j++){
    dp[0][j]=false;
    steps.push({i:0,j,pIndex:-1,qIndex:j-1,pChar:'',qChar:Q[j-1],decision:`Empty string cannot match '${Q.slice(0,j)}' → FALSE`,value:false,dpSnapshot:deepClone(dp)});
  }
  for(let i=1;i<=m;i++){
    for(let j=1;j<=n;j++){
      const pc=P[i-1],qc=Q[j-1];
      let value=false,decision='';
      if(qc==='+'){
        const prev=Q[j-2];
        if(pc===prev){
          const one=j>=2?dp[i-1][j-2]:false;
          const ext=dp[i-1][j];
          value=one||ext;
          decision=value
            ?`P[${i-1}]='${pc}' matches '${prev}+' (${one?'"exactly-one"':''}${one&&ext?' + ':''}${ext?'"extend"':''}) → TRUE`
            :`P[${i-1}]='${pc}' matches '${prev}' but no prior TRUE state → FALSE`;
        } else {
          decision=`P[${i-1}]='${pc}' ≠ '${Q[j-2]}' (before '+') → FALSE`;
        }
      } else {
        if(pc===qc){value=dp[i-1][j-1];decision=`P[${i-1}]='${pc}' = Q[${j-1}]='${qc}', carry dp[${i-1}][${j-1}]=${value} → ${value?'TRUE':'FALSE'}`;}
        else {decision=`P[${i-1}]='${pc}' ≠ Q[${j-1}]='${qc}' → FALSE`;}
      }
      dp[i][j]=value;
      steps.push({i,j,pIndex:i-1,qIndex:j-1,pChar:pc,qChar:qc,decision,value,dpSnapshot:deepClone(dp)});
    }
  }
  return steps;
}

// ── Toast ──────────────────────────────────────────────
(function initToasts(){
  const c=document.createElement('div');
  c.id='toast-container';
  c.setAttribute('aria-live','polite');
  document.body.appendChild(c);
})();

function showToast(msg,type='info'){
  const c=document.getElementById('toast-container');
  const icons={success:'✅',error:'❌',warning:'⚠️',info:'ℹ️'};
  const t=document.createElement('div');
  t.className=`toast toast--${type}`;
  t.innerHTML=`<span class="toast__icon">${icons[type]||'ℹ️'}</span><span class="toast__message">${esc(msg)}</span><button class="toast__close" onclick="this.parentElement.remove()">✕</button>`;
  c.appendChild(t);
  requestAnimationFrame(()=>requestAnimationFrame(()=>t.classList.add('toast--visible')));
  setTimeout(()=>{t.classList.remove('toast--visible');t.addEventListener('transitionend',()=>t.remove(),{once:true});},TIMING.TOAST);
}

// ── Renderer ───────────────────────────────────────────
function renderResult(result,P,Q,error=''){
  const card=document.getElementById('result-card');
  const badge=document.getElementById('result-badge');
  const expl=document.getElementById('result-explanation');
  const viz=document.getElementById('match-visualization');
  card.className='glass-card result-card';
  card.classList.add(`result-card--${result.toLowerCase()}`, 'result-card--visible');
  if(result===RESULT.TRUE){
    badge.textContent='✅ TRUE'; badge.className='result-badge result-badge--true';
    expl.textContent=`"${P}" matches "${Q}".`;
    viz.innerHTML=`<div class="match-viz-label">Matched String:</div><div class="match-viz-chars">${[...P].map((c,i)=>`<span class="match-char match-char--matched" style="animation-delay:${i*60}ms">${c}</span>`).join('')}</div>`;
  } else if(result===RESULT.FALSE){
    badge.textContent='❌ FALSE'; badge.className='result-badge result-badge--false';
    expl.textContent=`"${P}" does not match "${Q}".`; viz.innerHTML='';
  } else {
    badge.textContent='⚠️ INVALID PATTERN'; badge.className='result-badge result-badge--invalid';
    expl.textContent=error||`Pattern "${Q}" is syntactically invalid.`; viz.innerHTML='';
  }
}
function hideResult(){const c=document.getElementById('result-card');c.className='glass-card result-card';}

function renderDPTable(dpTable,P,Q,ai=-1,aj=-1){
  const con=document.getElementById('dp-table-container');
  if(!con)return;
  const m=P.length,n=Q.length;
  let h='<table class="dp-table"><thead><tr><th class="dp-th dp-th--corner"></th><th class="dp-th dp-th--header">ε</th>';
  for(let j=0;j<n;j++) h+=`<th class="dp-th dp-th--header${aj===j+1?' dp-th--active-col':''}">${esc(Q[j])}</th>`;
  h+='</tr></thead><tbody>';
  for(let i=0;i<=m;i++){
    h+=`<tr><th class="dp-th dp-th--header${ai===i?' dp-th--active-row':''}">${i===0?'ε':esc(P[i-1])}</th>`;
    for(let j=0;j<=n;j++){
      const v=dpTable[i][j], ac=i===ai&&j===aj;
      h+=`<td class="dp-td ${v?'dp-td--true':'dp-td--false'}${ac?' dp-td--active':''}" data-i="${i}" data-j="${j}">${v?'T':'F'}</td>`;
    }
    h+='</tr>';
  }
  h+='</tbody></table>';
  con.innerHTML=h;
  if(ai>=0&&aj>=0){const ac=con.querySelector('.dp-td--active');if(ac)ac.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'});}
}

function renderStringSpans(P,Q){
  const pe=document.getElementById('viz-p-string');
  const qe=document.getElementById('viz-q-string');
  if(pe)pe.innerHTML=charSpans(P,'viz-p');
  if(qe)qe.innerHTML=charSpans(Q,'viz-q');
}

function highlightPointers(pi,qi){
  document.querySelectorAll('.viz-p-char,.viz-q-char').forEach(e=>e.classList.remove('char--active','char--plus'));
  if(pi>=0){const e=document.querySelector(`.viz-p-char[data-index="${pi}"]`);if(e)e.classList.add('char--active');}
  if(qi>=0){const e=document.querySelector(`.viz-q-char[data-index="${qi}"]`);if(e){e.classList.add('char--active');if(e.textContent==='+'&&qi>0){const p=document.querySelector(`.viz-q-char[data-index="${qi-1}"]`);if(p)p.classList.add('char--plus');}}}
}

function renderStepDesc(step,cur,tot){
  const d=document.getElementById('step-description');
  const c=document.getElementById('step-counter');
  if(d)d.textContent=step?step.decision:'Run a match first, then use the controls to step through the algorithm.';
  if(c)c.textContent=step?`Step ${cur} / ${tot}`:`0 / ${tot}`;
}

// ── Visualizer ─────────────────────────────────────────
const VIZ={steps:[],cur:-1,playing:false,timer:null,speed:TIMING.NORMAL,cb:null};
function vizLoad(s){VIZ.steps=s;VIZ.cur=-1;vizStop();}
function vizOnStep(fn){VIZ.cb=fn;}
function vizGoTo(i){if(!VIZ.steps.length)return;VIZ.cur=clamp(i,0,VIZ.steps.length-1);vizEmit();}
function vizNext(){if(VIZ.cur<VIZ.steps.length-1){VIZ.cur++;vizEmit();}}
function vizPrev(){if(VIZ.cur>0){VIZ.cur--;vizEmit();}}
function vizReset(){vizStop();VIZ.cur=-1;highlightPointers(-1,-1);if(VIZ.cb)VIZ.cb(null,0,VIZ.steps.length);}
function vizPlay(){
  if(VIZ.playing)return;
  if(VIZ.cur>=VIZ.steps.length-1)VIZ.cur=-1;
  VIZ.playing=true;vizSchedule();vizUpdateBtn();
}
function vizPause(){vizStop();}
function vizStop(){VIZ.playing=false;clearTimeout(VIZ.timer);VIZ.timer=null;vizUpdateBtn();}
function vizSchedule(){
  if(!VIZ.playing)return;
  VIZ.timer=setTimeout(()=>{
    if(VIZ.cur<VIZ.steps.length-1){VIZ.cur++;vizEmit();vizSchedule();}
    else{VIZ.playing=false;vizUpdateBtn();}
  },VIZ.speed);
}
function vizEmit(){
  const s=VIZ.steps[VIZ.cur];
  if(s)highlightPointers(s.pIndex,s.qIndex);
  if(VIZ.cb)VIZ.cb(s,VIZ.cur+1,VIZ.steps.length);
}
function vizUpdateBtn(){
  const b=document.getElementById('btn-play');
  if(!b)return;
  b.innerHTML=VIZ.playing
    ?'<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg> Pause'
    :'<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><polygon points="5 3 19 12 5 21 5 3"/></svg> Play';
  b.classList.toggle('btn--playing',VIZ.playing);
}

// ── History Panel ──────────────────────────────────────
let histEntries=lsGet(HISTORY_KEY)||[];
function histAdd(p,q,r){
  histEntries=histEntries.filter(e=>!(e.p===p&&e.q===q));
  histEntries.unshift({p,q,result:r,timestamp:new Date().toISOString()});
  if(histEntries.length>MAX_HISTORY)histEntries=histEntries.slice(0,MAX_HISTORY);
  lsSet(HISTORY_KEY,histEntries);
  renderHistory();
}
function histClear(){histEntries=[];lsSet(HISTORY_KEY,[]);renderHistory();}
function renderHistory(){
  const list=document.getElementById('history-list');
  const empty=document.getElementById('history-empty');
  const cnt=document.getElementById('history-count');
  if(!list)return;
  if(cnt)cnt.textContent=histEntries.length;
  if(!histEntries.length){list.innerHTML='';if(empty)empty.style.display='flex';return;}
  if(empty)empty.style.display='none';
  const meta={TRUE:{badge:'✅ TRUE',cls:'true'},FALSE:{badge:'❌ FALSE',cls:'false'},INVALID:{badge:'⚠️ INVALID',cls:'invalid'}};
  list.innerHTML=histEntries.map((e,i)=>{
    const m=meta[e.result]||{badge:e.result,cls:''};
    return`<div class="history-item history-item--${m.cls}" data-index="${i}" role="button" tabindex="0">
      <div class="history-item__main">
        <span class="history-badge history-badge--${m.cls}">${m.badge}</span>
        <div class="history-item__strings">
          <span class="history-label">P:</span><code class="history-code">${esc(e.p)}</code>
          <span class="history-sep">↔</span>
          <span class="history-label">Q:</span><code class="history-code">${esc(e.q)}</code>
        </div>
      </div>
      <span class="history-ts">${formatTS(new Date(e.timestamp))}</span>
    </div>`;
  }).join('');
  list.querySelectorAll('.history-item').forEach(el=>{
    const go=()=>{const e=histEntries[+el.dataset.index];if(e)rerun(e.p,e.q);};
    el.addEventListener('click',go);
    el.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' ')go();});
  });
}

// ── Examples ──────────────────────────────────────────
function renderExamples(){
  const g=document.getElementById('examples-grid');
  if(!g)return;
  g.innerHTML=EXAMPLES.map((ex,i)=>`
    <button class="example-card" data-index="${i}" id="example-card-${i}">
      <div class="example-card__top">
        <span class="example-label">P</span><code class="example-code">${esc(ex.p)}</code>
        <span class="example-sep">↔</span>
        <span class="example-label">Q</span><code class="example-code">${esc(ex.q)}</code>
      </div>
      <div class="example-card__desc">${esc(ex.label)}</div>
    </button>`).join('');
  g.querySelectorAll('.example-card').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const ex=EXAMPLES[+btn.dataset.index];
      document.getElementById('input-p').value=ex.p;
      document.getElementById('input-q').value=ex.q;
      updatePFeedback();updateQFeedback();runMatch();
      document.getElementById('input-section')?.scrollIntoView({behavior:'smooth'});
    });
  });
}

// ── Theme ──────────────────────────────────────────────
function initTheme(){
  const s=lsGet(THEME_KEY);
  if(s==='light'){document.documentElement.setAttribute('data-theme','light');}
}
function toggleTheme(){
  const isLight=document.documentElement.getAttribute('data-theme')==='light';
  if(isLight){document.documentElement.removeAttribute('data-theme');lsSet(THEME_KEY,'dark');}
  else{document.documentElement.setAttribute('data-theme','light');lsSet(THEME_KEY,'light');}
}

// ── Input Feedback ─────────────────────────────────────
function updatePFeedback(){
  const v=document.getElementById('input-p').value.toUpperCase();
  document.getElementById('input-p').value=v;
  const cnt=document.getElementById('counter-p');if(cnt)cnt.textContent=v.length;
  const ind=document.getElementById('indicator-p');if(!ind)return;
  if(!v){ind.className='input-indicator';ind.textContent='';return;}
  const{valid,error}=validateString(v);
  ind.className=`input-indicator ${valid?'input-indicator--valid':'input-indicator--invalid'}`;
  ind.textContent=valid?'✅':'❌'; ind.title=error;
}
function updateQFeedback(){
  const v=document.getElementById('input-q').value.toUpperCase();
  document.getElementById('input-q').value=v;
  const cnt=document.getElementById('counter-q');if(cnt)cnt.textContent=v.length;
  const ind=document.getElementById('indicator-q');if(!ind)return;
  if(!v){ind.className='input-indicator';ind.textContent='';return;}
  const{valid,error}=validatePattern(v);
  ind.className=`input-indicator ${valid?'input-indicator--valid':'input-indicator--warning'}`;
  ind.textContent=valid?'✅':'⚠️'; ind.title=error;
}

// ── Core Match Runner ──────────────────────────────────
let curP='',curQ='',curSteps=[];
function runMatch(){
  const P=document.getElementById('input-p').value.trim().toUpperCase();
  const Q=document.getElementById('input-q').value.trim().toUpperCase();
  if(!P||!Q){showToast('Please fill in both fields.','warning');return;}
  const pv=validateString(P);if(!pv.valid){showToast(pv.error,'error');return;}
  const qv=validatePattern(Q);
  if(!qv.valid){
    renderResult(RESULT.INVALID,P,Q,qv.error);
    histAdd(P,Q,RESULT.INVALID);
    showToast('Invalid pattern: '+qv.error,'warning');
    resetViz(); return;
  }
  const{result,dpTable}=match(P,Q);
  curP=P; curQ=Q;
  renderResult(result,P,Q);
  histAdd(P,Q,result);
  showToast(result===RESULT.TRUE?`✅ "${P}" matches "${Q}"`:`❌ "${P}" does not match "${Q}"`,result===RESULT.TRUE?'success':'error');
  curSteps=buildSteps(P,Q);
  vizLoad(curSteps);
  renderStringSpans(P,Q);
  renderDPTable(dpTable,P,Q);
  renderStepDesc(null,0,curSteps.length);
  updateCtrlState();
  document.getElementById('result-section')?.scrollIntoView({behavior:'smooth',block:'start'});
}
function rerun(p,q){
  document.getElementById('input-p').value=p;
  document.getElementById('input-q').value=q;
  updatePFeedback();updateQFeedback();runMatch();
}
function resetViz(){
  vizReset();
  const c=document.getElementById('dp-table-container');
  if(c)c.innerHTML='<div class="dp-empty">Run a match to see the DP table.</div>';
  const pe=document.getElementById('viz-p-string');if(pe)pe.innerHTML='';
  const qe=document.getElementById('viz-q-string');if(qe)qe.innerHTML='';
  renderStepDesc(null,0,0);
}
function updateCtrlState(){
  const btnNext=document.getElementById('btn-next');
  const btnPrev=document.getElementById('btn-prev');
  const btnReset=document.getElementById('btn-reset');
  if(btnNext)btnNext.disabled=VIZ.cur>=VIZ.steps.length-1;
  if(btnPrev)btnPrev.disabled=VIZ.cur<=0;
  if(btnReset)btnReset.disabled=VIZ.cur<0;
}
function getSpeedMs(){
  const v=parseInt(document.getElementById('speed-slider')?.value||'2',10);
  return v===1?TIMING.SLOW:v===3?TIMING.FAST:TIMING.NORMAL;
}

// ── Init ───────────────────────────────────────────────
document.addEventListener('DOMContentLoaded',()=>{
  initTheme();
  renderExamples();
  renderHistory();
  updateCtrlState();

  vizOnStep((step,cur,tot)=>{
    if(step) renderDPTable(step.dpSnapshot,curP,curQ,step.i,step.j);
    renderStepDesc(step,cur,tot);
    updateCtrlState();
  });

  document.getElementById('input-p')?.addEventListener('input',debounce(updatePFeedback,200));
  document.getElementById('input-q')?.addEventListener('input',debounce(updateQFeedback,200));
  [document.getElementById('input-p'),document.getElementById('input-q')].forEach(el=>{
    el?.addEventListener('keydown',e=>{if(e.key==='Enter')runMatch();});
  });

  document.getElementById('btn-match')?.addEventListener('click',()=>{
    const b=document.getElementById('btn-match');
    b.classList.add('btn--loading');
    setTimeout(()=>{runMatch();b.classList.remove('btn--loading');},120);
  });
  document.getElementById('btn-clear')?.addEventListener('click',()=>{
    document.getElementById('input-p').value='';
    document.getElementById('input-q').value='';
    updatePFeedback();updateQFeedback();hideResult();resetViz();
  });
  document.getElementById('theme-toggle')?.addEventListener('click',toggleTheme);

  document.getElementById('speed-slider')?.addEventListener('input',()=>{
    VIZ.speed=getSpeedMs();
    const labels={1:'Slow',2:'Normal',3:'Fast'};
    const sl=document.getElementById('speed-slider');
    const lbl=document.getElementById('speed-label');
    if(lbl)lbl.textContent=labels[sl.value]||'Normal';
  });

  document.getElementById('btn-play')?.addEventListener('click',()=>{
    if(VIZ.playing){vizPause();}else{VIZ.speed=getSpeedMs();vizPlay();}
    updateCtrlState();
  });
  document.getElementById('btn-next')?.addEventListener('click',()=>{vizNext();updateCtrlState();});
  document.getElementById('btn-prev')?.addEventListener('click',()=>{vizPrev();updateCtrlState();});
  document.getElementById('btn-reset')?.addEventListener('click',()=>{
    vizReset();
    if(curP&&curQ){const{dpTable}=match(curP,curQ);renderDPTable(dpTable,curP,curQ);}
    renderStepDesc(null,0,curSteps.length);
    updateCtrlState();
  });
  document.getElementById('btn-clear-history')?.addEventListener('click',()=>{histClear();showToast('History cleared.','info');});
  document.getElementById('hero-cta')?.addEventListener('click',()=>{document.getElementById('input-section')?.scrollIntoView({behavior:'smooth'});});
});
