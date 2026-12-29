'use strict';
/* StudyOrbit — Smart Student Planner. 100% local: no account, no tracking, no network calls. */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const DAY=864e5;
const dkey=d=>{const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
const todayKey=()=>dkey(new Date());
const addDays=(key,n)=>{const d=new Date(key+'T12:00:00');d.setDate(d.getDate()+n);return dkey(d)};
const fmtDate=key=>new Date(key+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'});
const fmtMins=m=>m>=60?Math.floor(m/60)+'h '+(m%60?m%60+'m':''):Math.round(m)+'m';
const systemReducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
function motionOff(){try{return state&&state.profile&&state.profile.motion===false}catch(e){return systemReducedMotion}}
const KEY='studyorbit.v1';
const PALETTE=['#0e7c6b','#e4572e','#e9a13b','#3a6ea5','#8e5ea2','#c94f7c','#5b8c5a','#4361ee'];

function seedState(){
  const t=todayKey();
  const subjects=[['Mathematics','#0e7c6b'],['Physics','#3a6ea5'],['English','#e4572e'],['Biology','#5b8c5a'],['History','#e9a13b']]
    .map(([name,color])=>({id:uid()+name,name,color}));
  const S=n=>subjects.find(s=>s.name===n).id;
  const tasks=[
    {title:'Finish algebra problem set (chapter 6)',subjectId:S('Mathematics'),priority:'high',due:t,estimate:45,tags:['homework'],repeat:'none',subtasks:[{id:uid(),text:'Questions 1–10',done:true},{id:uid(),text:'Questions 11–20',done:false},{id:uid(),text:'Check answers',done:false}]},
    {title:'Revise Newton’s laws + 10 practice questions',subjectId:S('Physics'),priority:'high',due:t,estimate:40,tags:['revision'],repeat:'none',subtasks:[]},
    {title:'Read 15 pages and note new vocabulary',subjectId:S('English'),priority:'medium',due:addDays(t,1),estimate:25,tags:['reading'],repeat:'daily',subtasks:[]},
    {title:'Draw and label the cell diagram',subjectId:S('Biology'),priority:'medium',due:addDays(t,2),estimate:30,tags:['homework'],repeat:'none',subtasks:[]},
    {title:'Timeline flashcards: world war causes',subjectId:S('History'),priority:'low',due:addDays(t,3),estimate:20,tags:['exam-prep'],repeat:'weekly',subtasks:[]},
    {title:'Past paper: maths mock test',subjectId:S('Mathematics'),priority:'high',due:addDays(t,5),estimate:90,tags:['exam-prep','mock'],repeat:'none',subtasks:[]},
    {title:'Summarise yesterday’s biology lesson',subjectId:S('Biology'),priority:'low',due:addDays(t,-1),estimate:15,tags:[],repeat:'none',subtasks:[],done:true},
  ].map(x=>({id:uid(),done:false,createdAt:Date.now(),...x}));
  const notes=[
    {title:'Algebra shortcuts',subjectId:S('Mathematics'),pinned:true,body:'# Algebra shortcuts\n- **Difference of squares:** a² − b² = (a+b)(a−b)\n- **Quadratic formula:** x = (−b ± √(b²−4ac)) / 2a\n\nQ: What is the difference of squares identity?\nA: a² − b² = (a+b)(a−b)\nQ: When do you use the quadratic formula?\nA: When a quadratic does not factorise easily.'},
    {title:'Physics formulas',subjectId:S('Physics'),pinned:false,body:'# Physics formulas\n- **Force:** F = m × a\n- **Speed:** v = distance ÷ time\n\nQ: What is Newton’s second law?\nA: F = m × a\nQ: Unit of force?\nA: Newton (N)'},
    {title:'Essay structure',subjectId:S('English'),pinned:false,body:'# Essay structure\n- **Intro:** hook + thesis\n- **Body:** point, evidence, explain\n- **Conclusion:** restate + final thought'},
  ].map(x=>({id:uid(),updatedAt:Date.now(),...x}));
  const sessions=[];
  const plan=[[6,50],[5,35],[4,0],[3,65],[2,40],[1,55],[0,25]];
  for(const [ago,mins] of plan){ if(!mins)continue;
    sessions.push({id:uid(),date:addDays(t,-ago),minutes:mins,subjectId:subjects[ago%subjects.length].id,taskId:null,mode:'focus'});
    if(mins>45)sessions.push({id:uid(),date:addDays(t,-ago),minutes:25,subjectId:subjects[(ago+2)%subjects.length].id,taskId:null,mode:'focus'});
  }
  return {version:1,profile:{name:'',dailyGoal:120,weekStart:1,onboarded:false},
    subjects,tasks,notes,sessions,
    exams:[{id:uid(),title:'Mathematics final',date:addDays(t,18),subjectId:S('Mathematics')}]};
}
let state;
try{ state=JSON.parse(localStorage.getItem(KEY))||seedState(); }catch(e){ state=seedState(); }
if(!state.version) state=seedState();
function save(){ try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){} }
save();
const subject=id=>state.subjects.find(s=>s.id===id)||{name:'General',color:'#8a8a8a'};
const openTasks=()=>state.tasks.filter(t=>!t.done);
const focusOn=key=>state.sessions.filter(s=>s.date===key).reduce((a,s)=>a+s.minutes,0);
function streak(){ let n=0,k=todayKey(); if(!focusOn(k))k=addDays(k,-1);
  while(focusOn(k)>0){n++;k=addDays(k,-1)} return n; }
function toast(msg,actionLabel,actionFn){
  const el=document.createElement('div');el.className='toast';
  el.innerHTML='<span>'+esc(msg)+'</span>'+(actionLabel?'<button type="button">'+esc(actionLabel)+'</button>':'');
  if(actionLabel)el.querySelector('button').onclick=()=>{actionFn&&actionFn();el.remove()};
  $('#toastRoot').appendChild(el); setTimeout(()=>el.remove(),5200);
}
function animateCounters(){
  if(motionOff())return;
  $$('.stat-num').forEach(el=>{
    const m=el.textContent.trim().match(/^(\d+)(.*)$/); if(!m||m[2].startsWith('/'))return;
    const target=+m[1],suffix=m[2]; if(target===0)return;
    const t0=performance.now(),dur=1900;
    const step=now=>{const k=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-k,3);
      el.textContent=Math.round(target*e)+suffix;
      if(k<1&&document.body.contains(el))requestAnimationFrame(step)};
    requestAnimationFrame(step);
  });
}
function confettiFrom(el){
  if(motionOff()||!el)return;
  const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  const colors=['#0e7c6b','#e4572e','#e9a13b','#3a6ea5','#c94f7c'];
  for(let i=0;i<16;i++){
    const bit=document.createElement('span');bit.className='confetti-bit';
    const sz=5+Math.random()*6;
    bit.style.cssText='left:'+cx+'px;top:'+cy+'px;width:'+sz+'px;height:'+(sz*.55)+'px;background:'+colors[i%colors.length];
    document.body.appendChild(bit);
    const ang=Math.random()*Math.PI*2,dist=42+Math.random()*66;
    bit.animate([
      {transform:'translate(-50%,-50%) rotate(0deg)',opacity:1},
      {transform:'translate('+(Math.cos(ang)*dist-50)+'%,'+(Math.sin(ang)*dist+44)+'px) rotate('+(Math.random()*540-270)+'deg)',opacity:0}
    ],{duration:680+Math.random()*320,easing:'cubic-bezier(.17,.84,.44,1)'}).onfinish=()=>bit.remove();
  }
}
function openModal(html){
  const root=$('#modalRoot');
  root.innerHTML='<div class="overlay"><div class="modal" role="dialog" aria-modal="true">'+html+'</div></div>';
  const ov=root.firstElementChild;
  ov.addEventListener('mousedown',e=>{if(e.target===ov)closeModal()});
  const first=ov.querySelector('input,select,textarea,button'); if(first)first.focus();
  return ov;
}
function closeModal(){$('#modalRoot').innerHTML=''}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')closeModal();
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openPalette()}
  if(e.code==='Space'&&currentView==='focus'&&!/INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement.tagName)){
    e.preventDefault();timerToggle();}
});

/* ---------- navigation ---------- */
const VIEWS=[['dashboard','Dashboard','◎'],['tasks','Tasks','✓'],['planner','Planner','▦'],
  ['focus','Focus Timer','◔'],['progress','Progress','↗'],['notes','Notes','✎'],['settings','Preferences','⚙']];
let currentView='dashboard';
function renderNav(){
  const overdue=openTasks().filter(t=>t.due&&t.due<todayKey()).length;
  const item=([id,label,ic])=>'<button type="button" class="nav-item'+(currentView===id?' active':'')+'" data-nav="'+id+'"><span class="ic" aria-hidden="true">'+ic+'</span>'+label+(id==='tasks'&&overdue?'<span class="nav-badge">'+overdue+'</span>':'')+'</button>';
  $('#railNav').innerHTML=VIEWS.map(item).join('');
  $('#bottomNav').innerHTML=VIEWS.map(([id,label,ic])=>'<button type="button" class="'+(currentView===id?'active':'')+'" data-nav="'+id+'"><span class="ic" aria-hidden="true">'+ic+'</span>'+label.split(' ')[0]+(id==='tasks'&&overdue?'<span class="nav-badge">'+overdue+'</span>':'')+'</button>').join('');
  $$('[data-nav]').forEach(b=>b.onclick=e=>{e.preventDefault();go(b.dataset.nav)});
  $('#topTitle').textContent=(VIEWS.find(v=>v[0]===currentView)||[])[1]||'StudyOrbit';
}
function go(view){ currentView=view; stopOrbit(); renderNav(); RENDER[view](); animateCounters(); window.scrollTo(0,0); }
function themeLabel(){ const d=document.documentElement.dataset.theme==='dark';
  $('#themeBtn').textContent=d?'☀ Light mode':'☾ Dark mode'; $('#themeBtnM').textContent=d?'☀':'☾'; }
function toggleTheme(){ const next=document.documentElement.dataset.theme==='dark'?'light':'dark';
  document.documentElement.dataset.theme=next; try{localStorage.setItem('studyorbit.theme',next)}catch(e){}
  themeLabel(); if(currentView==='dashboard')drawOrbit(); }
$('#themeBtn').onclick=toggleTheme; $('#themeBtnM').onclick=toggleTheme;
$('#paletteBtn').onclick=()=>openPalette(); $('#paletteBtnM').onclick=()=>openPalette();

/* ---------- dashboard + orbit ---------- */
let orbitRAF=null,orbitPlanets=[];
function stopOrbit(){ if(orbitRAF)cancelAnimationFrame(orbitRAF); orbitRAF=null; }
function greeting(){ const h=new Date().getHours();
  return h<5?'Burning the midnight oil':h<12?'Good morning':h<17?'Good afternoon':'Good evening'; }
function weekBars(){
  const days=[...Array(7)].map((_,i)=>addDays(todayKey(),i-6));
  const max=Math.max(30,...days.map(focusOn));
  return '<div class="bars">'+days.map(k=>{const m=focusOn(k);
    return '<div class="bar'+(k===todayKey()?' today':'')+'"><b>'+(m?fmtMins(m):'')+'</b><i style="height:'+Math.max(3,m/max*82)+'%;animation-delay:'+(days.indexOf(k)*0.08)+'s"></i><span>'+new Date(k+'T12:00:00').toLocaleDateString(undefined,{weekday:'narrow'})+'</span></div>'}).join('')+'</div>';
}
function taskRow(t,compact){
  const s=subject(t.subjectId), overdue=!t.done&&t.due&&t.due<todayKey(), isToday=t.due===todayKey();
  const subDone=(t.subtasks||[]).filter(x=>x.done).length;
  return '<article class="task'+(t.done?' done':'')+(overdue?' overdue':'')+'" data-task="'+t.id+'">'
    +'<button type="button" class="check'+(t.done?' on':'')+'" data-act="toggle" aria-label="'+(t.done?'Mark not done':'Mark done')+': '+esc(t.title)+'">'+(t.done?'✓':'')+'</button>'
    +'<div style="flex:1;min-width:0"><div class="task-title">'+esc(t.title)+'</div>'
    +'<div class="task-meta"><span class="chip"><span class="dot" style="background:'+s.color+'"></span>'+esc(s.name)+'</span>'
    +'<span class="prio-'+t.priority+'">● '+t.priority+'</span>'
    +(t.due?'<span>'+(overdue?'⚠ Overdue · ':isToday?'Today · ':'')+fmtDate(t.due)+'</span>':'')
    +(t.estimate?'<span>~'+fmtMins(t.estimate)+'</span>':'')
    +(t.repeat&&t.repeat!=='none'?'<span>↻ '+t.repeat+'</span>':'')
    +((t.tags||[]).map(tag=>'<span class="tag">#'+esc(tag)+'</span>').join(''))
    +(t.subtasks&&t.subtasks.length?'<span>☑ '+subDone+'/'+t.subtasks.length+'</span>':'')
    +'</div>'
    +(!compact&&t.subtasks&&t.subtasks.length?'<ul class="subtasks">'+t.subtasks.map(st=>
      '<li><input type="checkbox" data-sub="'+st.id+'" '+(st.done?'checked':'')+' aria-label="'+esc(st.text)+'"><span class="'+(st.done?'done':'')+'">'+esc(st.text)+'</span></li>').join('')+'</ul>':'')
    +'</div>'
    +(!compact?'<div class="row" style="gap:6px"><button type="button" class="icon-btn" data-act="focus" title="Focus on this task" aria-label="Focus on this task">◔</button>'
      +'<button type="button" class="icon-btn" data-act="edit" aria-label="Edit task">✎</button>'
      +'<button type="button" class="icon-btn" data-act="del" aria-label="Delete task">🗑</button></div>':'')
    +'</article>';
}
function bindTaskRows(root,rerender){
  root.querySelectorAll('[data-task]').forEach(el=>{
    const t=state.tasks.find(x=>x.id===el.dataset.task); if(!t)return;
    el.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>{
      const act=b.dataset.act;
      if(act==='toggle'){ const wasDone=t.done; t.done=!t.done; if(t.done&&!wasDone)confettiFrom(b); t.completedAt=t.done?Date.now():null;
        if(t.done&&t.repeat&&t.repeat!=='none'&&t.due){ const next=addDays(t.due,t.repeat==='daily'?1:7);
          state.tasks.push({...JSON.parse(JSON.stringify(t)),id:uid(),done:false,due:next,completedAt:null,
            subtasks:(t.subtasks||[]).map(s=>({...s,id:uid(),done:false}))});
          toast('Done! Next repeat scheduled for '+fmtDate(next)+'.'); }
        else toast(t.done?'Task complete — nice work.':'Task reopened.');
        save(); rerender(); renderNav(); }
      if(act==='edit')taskModal(t,rerender);
      if(act==='focus'){ timer.taskId=t.id; timer.subjectId=t.subjectId; go('focus'); }
      if(act==='del'){ const idx=state.tasks.indexOf(t); state.tasks.splice(idx,1); save(); rerender(); renderNav();
        toast('Task deleted.','Undo',()=>{state.tasks.splice(idx,0,t);save();rerender();renderNav()}); }
    });
    el.querySelectorAll('[data-sub]').forEach(cb=>cb.onchange=()=>{
      const st=(t.subtasks||[]).find(x=>x.id===cb.dataset.sub); if(st){st.done=cb.checked;save();rerender();} });
  });
}
function examCard(){
  const upcoming=state.exams.filter(e=>e.date>=todayKey()).sort((a,b)=>a.date.localeCompare(b.date))[0];
  if(!upcoming)return '<div class="card"><h2>Exam countdown</h2><p class="lede">No exam added yet.</p><p><button class="btn small secondary" id="addExamBtn" type="button">+ Add an exam</button></p></div>';
  const days=Math.round((new Date(upcoming.date+'T12:00:00')-new Date(todayKey()+'T12:00:00'))/DAY);
  const s=subject(upcoming.subjectId);
  return '<div class="card"><h2>Exam countdown</h2><div class="countdown"><div class="days">'+days+'</div><div><b>'+esc(upcoming.title)+'</b><br><span class="lede">'+(days===0?'Today — good luck!':days===1?'Tomorrow':days+' days to go')+' · '+fmtDate(upcoming.date)+'</span><br><span class="chip"><span class="dot" style="background:'+s.color+'"></span>'+esc(s.name)+'</span></div></div>'
    +'<p class="row" style="margin-top:12px"><button class="btn small" id="planBtn" type="button">Build my study plan</button><button class="btn small secondary" id="addExamBtn" type="button">+ Exam</button></p></div>';
}
function renderDashboard(){
  const name=state.profile.name, goal=state.profile.dailyGoal||120, focused=focusOn(todayKey());
  const dueToday=openTasks().filter(t=>t.due&&t.due<=todayKey());
  const doneToday=state.tasks.filter(t=>t.done&&t.completedAt&&dkey(t.completedAt)===todayKey()).length;
  const totalToday=dueToday.length+doneToday;
  const upNext=openTasks().filter(t=>t.due).sort((a,b)=>a.due.localeCompare(b.due)||({high:0,medium:1,low:2}[a.priority]-{high:0,medium:1,low:2}[b.priority])).slice(0,4);
  const recentNotes=[...state.notes].sort((a,b)=>b.updatedAt-a.updatedAt).slice(0,3);
  const dateStr=new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  $('#view').innerHTML=
   '<div class="hero"><span class="eyebrow">◎ Study in orbit</span><h1 style="margin-top:14px">'+greeting()+(name?', <em>'+esc(name)+'</em>':'')+'.</h1><p class="lede">'+dateStr+' · Here is your orbit for today.</p></div>'
   +'<div class="marquee" aria-hidden="true"><div class="marquee-track">'+('<span>Plan <b>✦</b></span><span>Focus <b>✦</b></span><span>Revise <b>✦</b></span><span>Repeat <b>✦</b></span><span>Free · Private · Offline <b>✦</b></span>').repeat(4)+'</div></div>'
   +'<div class="grid stats" style="margin-top:18px">'
   +'<div class="card"><div class="stat-num">'+fmtMins(focused)+'</div><div class="stat-label">Focused today</div><div class="meter"><i style="width:'+Math.min(100,focused/goal*100)+'%"></i></div><div class="stat-hint">Goal '+fmtMins(goal)+(focused>=goal?' · reached 🎉':' · '+fmtMins(goal-focused)+' to go')+'</div></div>'
   +'<div class="card"><div class="stat-num">'+doneToday+'/'+totalToday+'</div><div class="stat-label">Tasks today</div><div class="meter"><i style="width:'+(totalToday?doneToday/totalToday*100:0)+'%"></i></div><div class="stat-hint">'+dueToday.length+' still open</div></div>'
   +'<div class="card"><div class="stat-num">'+streak()+' 🔥</div><div class="stat-label">Day streak</div><div class="stat-hint">Focus a little every day to keep it alive.</div></div>'
   +'<div class="card"><div class="stat-num">'+state.notes.length+'</div><div class="stat-label">Study notes</div><div class="stat-hint">'+state.notes.filter(n=>n.pinned).length+' pinned</div></div>'
   +'</div>'
   +'<div class="grid two" style="margin-top:16px">'
   +'<div class="card orbit-box"><h2>Your study orbit<span class="sub">Each planet is a subject — bigger means more focus time. Tap one to open tasks.</span></h2><canvas id="orbitCanvas" aria-label="Interactive orbit of your subjects"></canvas><div class="orbit-hint">Move your cursor — the orbit reacts. Click a planet to jump in.</div></div>'
   +'<div style="display:grid;gap:16px;align-content:start">'+examCard()
   +'<div class="card"><h2>Last 7 days of focus</h2>'+weekBars()+'</div></div>'
   +'</div>'
   +'<div class="grid two" style="margin-top:16px">'
   +'<div class="card"><div class="row between"><h2>Up next</h2><button class="btn small" id="quickAdd" type="button">+ Add task</button></div>'
   +(upNext.length?upNext.map(t=>taskRow(t,true)).join(''):'<div class="empty"><span class="big">🌱</span>Nothing scheduled. Add your first task.</div>')
   +'</div>'
   +'<div class="card"><div class="row between"><h2>Recent notes</h2><button class="btn small secondary" id="goNotes" type="button">All notes</button></div>'
   +(recentNotes.length?recentNotes.map(n=>'<article class="task" data-note="'+n.id+'" style="cursor:pointer"><div style="flex:1"><div class="task-title">'+(n.pinned?'📌 ':'')+esc(n.title)+'</div><div class="task-meta"><span class="chip"><span class="dot" style="background:'+subject(n.subjectId).color+'"></span>'+esc(subject(n.subjectId).name)+'</span><span>'+new Date(n.updatedAt).toLocaleDateString(undefined,{day:'numeric',month:'short'})+'</span></div></div></article>').join('')
     :'<div class="empty"><span class="big">✎</span>No notes yet.</div>')
   +'</div></div>';
  $('#quickAdd').onclick=()=>taskModal(null,renderDashboard);
  $('#goNotes').onclick=()=>go('notes');
  const ab=$('#addExamBtn'); if(ab)ab.onclick=()=>examModal(renderDashboard);
  const pb=$('#planBtn'); if(pb)pb.onclick=()=>planModal();
  $$('#view [data-note]').forEach(el=>el.onclick=()=>{noteOpenId=el.dataset.note;go('notes')});
  bindTaskRows($('#view'),renderDashboard);
  drawOrbit(); animateCounters();
}
function drawOrbit(){
  const cv=$('#orbitCanvas'); if(!cv)return;
  const ctx=cv.getContext('2d'); let mx=.5,my=.5,t0=performance.now(); const trails=state.subjects.map(()=>[]); const stars=[...Array(46)].map(()=>({x:Math.random(),y:Math.random(),r:.6+Math.random()*1.5,p:Math.random()*6.28}));
  const resize=()=>{const r=cv.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);
    cv.width=r.width*dpr;cv.height=r.height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);return r};
  let rect=resize();
  const totals=state.subjects.map(s=>({s,mins:state.sessions.filter(x=>x.subjectId===s.id).reduce((a,x)=>a+x.minutes,0)}));
  const max=Math.max(30,...totals.map(x=>x.mins));
  cv.onpointermove=e=>{const r=cv.getBoundingClientRect();mx=(e.clientX-r.left)/r.width;my=(e.clientY-r.top)/r.height};
  cv.onclick=e=>{const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    const hit=orbitPlanets.find(p=>Math.hypot(p.x-x,p.y-y)<p.r+8);
    if(hit){taskFilter.subject=hit.id;go('tasks')}};
  const frame=now=>{
    if(!document.body.contains(cv)){stopOrbit();return}
    const W=rect.width,H=rect.height,cx=W/2+(mx-.5)*14,cy=H/2+(my-.5)*10;
    const dark=document.documentElement.dataset.theme==='dark';
    ctx.clearRect(0,0,W,H);
    const t=motionOff()?0:(now-t0)/1000;
    stars.forEach(st=>{const a=.18+.5*Math.abs(Math.sin(t*1.4+st.p));
      ctx.beginPath();ctx.arc(st.x*W,st.y*H,st.r,0,Math.PI*2);
      ctx.fillStyle=dark?'rgba(238,243,234,'+a+')':'rgba(180,130,40,'+(a*.55)+')';ctx.fill()});
    orbitPlanets=[];
    totals.forEach((item,i)=>{
      const ringR=Math.min(W,H)*(.16+i*.075), squash=.62;
      ctx.beginPath();ctx.ellipse(cx,cy,ringR,ringR*squash,-.32,0,Math.PI*2);
      ctx.strokeStyle=dark?'rgba(238,243,234,.16)':'rgba(28,43,37,.16)';ctx.lineWidth=1.2;ctx.stroke();
      const ang=t*(.10-i*.011)+i*2.2;
      const px=cx+Math.cos(ang)*ringR*Math.cos(-.32)-Math.sin(ang)*ringR*squash*Math.sin(-.32);
      const py=cy+Math.cos(ang)*ringR*Math.sin(-.32)+Math.sin(ang)*ringR*squash*Math.cos(-.32);
      const baseR=7+13*(item.mins/max);
      const cursorD=Math.hypot(px-mx*W,py-my*H);
      const boost=Math.max(0,1-cursorD/130);
      const r=baseR*(1+boost*.45)+Math.sin(t*.9+i*1.7)*.7;
      const trail=trails[i]; trail.push({x:px,y:py}); if(trail.length>16)trail.shift();
      trail.forEach((pt,j)=>{ctx.beginPath();ctx.arc(pt.x,pt.y,Math.max(1,r*(j/trail.length)*.72),0,Math.PI*2);
        ctx.globalAlpha=(j/trail.length)*.20;ctx.fillStyle=item.s.color;ctx.fill();ctx.globalAlpha=1});
      ctx.save();ctx.shadowColor=item.s.color;ctx.shadowBlur=12+boost*22;
      ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.fillStyle=item.s.color;ctx.fill();ctx.restore();
      if(boost>.25){ctx.beginPath();ctx.arc(px,py,r+5+boost*4,0,Math.PI*2);
        ctx.strokeStyle=item.s.color;ctx.globalAlpha=boost*.8;ctx.lineWidth=2;ctx.stroke();ctx.globalAlpha=1}
      ctx.beginPath();ctx.arc(px-r*.32,py-r*.32,r*.34,0,Math.PI*2);ctx.fillStyle='rgba(255,255,255,.35)';ctx.fill();
      ctx.fillStyle=dark?'#eef3ea':'#1c2b25';ctx.font=(boost>.25?'800 12.5px':'700 11px')+' system-ui';ctx.textAlign='center';
      ctx.fillText(item.s.name,px,py+r+14);
      orbitPlanets.push({id:item.s.id,x:px,y:py,r});
    });
    ctx.save();ctx.translate(cx,cy);ctx.rotate(t*.12);
    for(let i=0;i<8;i++){ctx.rotate(Math.PI/4);ctx.beginPath();ctx.moveTo(21,0);ctx.lineTo(28,0);
      ctx.strokeStyle='rgba(233,161,59,.55)';ctx.lineWidth=2.4;ctx.lineCap='round';ctx.stroke()}
    ctx.restore();
    ctx.save();ctx.shadowColor='#e9a13b';ctx.shadowBlur=20;
    ctx.beginPath();ctx.arc(cx,cy,17,0,Math.PI*2);ctx.fillStyle='#e9a13b';ctx.fill();ctx.restore();
    ctx.beginPath();ctx.arc(cx,cy,24+Math.sin(t*.8)*2,0,Math.PI*2);
    ctx.strokeStyle='rgba(233,161,59,.4)';ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle=dark?'#0f1a16':'#fffdf6';ctx.font='800 10px system-ui';ctx.textAlign='center';
    ctx.fillText('YOU',cx,cy+3.5);
    if(!motionOff())orbitRAF=requestAnimationFrame(frame);
  };
  stopOrbit(); orbitRAF=requestAnimationFrame(frame);
}

/* ---------- tasks ---------- */
const taskFilter={q:'',status:'open',subject:'all',priority:'all',sort:'due'};
function subjectOptions(sel){return state.subjects.map(s=>'<option value="'+s.id+'"'+(s.id===sel?' selected':'')+'>'+esc(s.name)+'</option>').join('')}
function taskModal(task,rerender,prefillDate){
  const t=task||{title:'',subjectId:state.subjects[0]&&state.subjects[0].id,priority:'medium',due:prefillDate||todayKey(),estimate:30,tags:[],repeat:'none',subtasks:[]};
  const ov=openModal('<h2>'+(task?'Edit task':'New task')+'</h2><form id="taskForm">'
   +'<div class="field"><label for="tfTitle">Title</label><input id="tfTitle" required maxlength="140" value="'+esc(t.title)+'" placeholder="e.g. Revise chapter 4"></div>'
   +'<div class="row"><div class="field" style="flex:1"><label for="tfSubject">Subject</label><select id="tfSubject">'+subjectOptions(t.subjectId)+'</select></div>'
   +'<div class="field" style="flex:1"><label for="tfPrio">Priority</label><select id="tfPrio">'+['low','medium','high'].map(p=>'<option'+(p===t.priority?' selected':'')+'>'+p+'</option>').join('')+'</select></div></div>'
   +'<div class="row"><div class="field" style="flex:1"><label for="tfDue">Due date</label><input id="tfDue" type="date" value="'+(t.due||'')+'"></div>'
   +'<div class="field" style="flex:1"><label for="tfEst">Estimate (minutes)</label><input id="tfEst" type="number" min="0" max="600" value="'+(t.estimate||0)+'"></div>'
   +'<div class="field" style="flex:1"><label for="tfRepeat">Repeat</label><select id="tfRepeat">'+['none','daily','weekly'].map(p=>'<option'+(p===t.repeat?' selected':'')+'>'+p+'</option>').join('')+'</select></div></div>'
   +'<div class="field"><label for="tfTags">Tags (comma separated)</label><input id="tfTags" value="'+esc((t.tags||[]).join(', '))+'" placeholder="homework, exam-prep"></div>'
   +'<div class="field"><label for="tfSubs">Checklist (one step per line)</label><textarea id="tfSubs" rows="3" placeholder="Read the chapter&#10;Do the exercises">'+esc((t.subtasks||[]).map(s=>s.text).join('\n'))+'</textarea></div>'
   +'<div class="row between"><button type="button" class="btn secondary" id="tfCancel">Cancel</button><button class="btn" type="submit">'+(task?'Save changes':'Add task')+'</button></div></form>');
  ov.querySelector('#tfCancel').onclick=closeModal;
  ov.querySelector('#taskForm').onsubmit=e=>{e.preventDefault();
    const oldSubs=t.subtasks||[];
    const subs=ov.querySelector('#tfSubs').value.split('\n').map(x=>x.trim()).filter(Boolean)
      .map(text=>{const old=oldSubs.find(s=>s.text===text);return old||{id:uid(),text,done:false}});
    const data={title:ov.querySelector('#tfTitle').value.trim(),subjectId:ov.querySelector('#tfSubject').value,
      priority:ov.querySelector('#tfPrio').value,due:ov.querySelector('#tfDue').value||null,
      estimate:+ov.querySelector('#tfEst').value||0,repeat:ov.querySelector('#tfRepeat').value,
      tags:ov.querySelector('#tfTags').value.split(',').map(x=>x.trim().replace(/^#/,'')).filter(Boolean).slice(0,6),subtasks:subs};
    if(task)Object.assign(task,data);
    else state.tasks.push({id:uid(),done:false,createdAt:Date.now(),...data});
    save();closeModal();toast(task?'Task saved.':'Task added.');rerender&&rerender();renderNav();};
}
function renderTasks(){
  const f=taskFilter;
  let list=state.tasks.filter(t=>{
    if(f.status==='open'&&t.done)return false;
    if(f.status==='done'&&!t.done)return false;
    if(f.status==='today'&&(t.done||!t.due||t.due>todayKey()))return false;
    if(f.subject!=='all'&&t.subjectId!==f.subject)return false;
    if(f.priority!=='all'&&t.priority!==f.priority)return false;
    if(f.q&&!(t.title+' '+(t.tags||[]).join(' ')+' '+subject(t.subjectId).name).toLowerCase().includes(f.q.toLowerCase()))return false;
    return true;});
  const pr={high:0,medium:1,low:2};
  list.sort((a,b)=>f.sort==='priority'?pr[a.priority]-pr[b.priority]||String(a.due||'9999').localeCompare(String(b.due||'9999'))
    :f.sort==='newest'?b.createdAt-a.createdAt
    :String(a.due||'9999').localeCompare(String(b.due||'9999'))||pr[a.priority]-pr[b.priority]);
  const doneCount=state.tasks.filter(t=>t.done).length;
  $('#view').innerHTML='<div class="row between"><div><h1>Task <em>manager</em></h1><p class="lede">'+openTasks().length+' open · '+doneCount+' completed</p></div>'
   +'<button class="btn" id="addTask" type="button">+ New task</button></div>'
   +'<div class="toolbar"><input type="search" id="tq" placeholder="Search tasks, tags, subjects…" value="'+esc(f.q)+'" aria-label="Search tasks">'
   +'<div class="seg" role="group" aria-label="Status filter">'+[['open','Open'],['today','Due now'],['done','Done'],['all','All']].map(([v,l])=>'<button type="button" data-status="'+v+'" class="'+(f.status===v?'active':'')+'">'+l+'</button>').join('')+'</div>'
   +'<select id="tSubject" aria-label="Subject filter"><option value="all">All subjects</option>'+state.subjects.map(s=>'<option value="'+s.id+'"'+(f.subject===s.id?' selected':'')+'>'+esc(s.name)+'</option>').join('')+'</select>'
   +'<select id="tPrio" aria-label="Priority filter"><option value="all">Any priority</option>'+['high','medium','low'].map(p=>'<option'+(f.priority===p?' selected':'')+'>'+p+'</option>').join('')+'</select>'
   +'<select id="tSort" aria-label="Sort">'+[['due','Sort: due date'],['priority','Sort: priority'],['newest','Sort: newest']].map(([v,l])=>'<option value="'+v+'"'+(f.sort===v?' selected':'')+'>'+l+'</option>').join('')+'</select>'
   +(doneCount?'<button class="btn small secondary" id="clearDone" type="button">Clear completed ('+doneCount+')</button>':'')
   +'</div>'
   +(list.length?list.map(t=>taskRow(t)).join(''):'<div class="empty"><span class="big">🌱</span>No tasks match. '+(f.q?'Try another search.':'Add one and start small.')+'</div>');
  $('#addTask').onclick=()=>taskModal(null,renderTasks);
  const q=$('#tq'); q.oninput=()=>{f.q=q.value;const pos=q.selectionStart;renderTasks();const nq=$('#tq');nq.focus();nq.setSelectionRange(pos,pos)};
  $$('#view [data-status]').forEach(b=>b.onclick=()=>{f.status=b.dataset.status;renderTasks()});
  $('#tSubject').onchange=e=>{f.subject=e.target.value;renderTasks()};
  $('#tPrio').onchange=e=>{f.priority=e.target.value;renderTasks()};
  $('#tSort').onchange=e=>{f.sort=e.target.value;renderTasks()};
  const cd=$('#clearDone'); if(cd)cd.onclick=()=>{const removed=state.tasks.filter(t=>t.done);
    state.tasks=state.tasks.filter(t=>!t.done);save();renderTasks();renderNav();
    toast('Cleared '+removed.length+' completed tasks.','Undo',()=>{state.tasks.push(...removed);save();renderTasks();renderNav()})};
  bindTaskRows($('#view'),renderTasks);
}

/* ---------- planner ---------- */
const planner={mode:'week',cursor:todayKey()};
function startOfWeek(key){const d=new Date(key+'T12:00:00');const diff=(d.getDay()-state.profile.weekStart+7)%7;d.setDate(d.getDate()-diff);return dkey(d)}
function examModal(rerender){
  const ov=openModal('<h2>Add exam / deadline</h2><form id="examForm">'
   +'<div class="field"><label for="exTitle">Title</label><input id="exTitle" required maxlength="100" placeholder="e.g. Biology final"></div>'
   +'<div class="row"><div class="field" style="flex:1"><label for="exDate">Date</label><input id="exDate" type="date" required value="'+addDays(todayKey(),14)+'"></div>'
   +'<div class="field" style="flex:1"><label for="exSubject">Subject</label><select id="exSubject">'+subjectOptions()+'</select></div></div>'
   +'<div class="row between"><button type="button" class="btn secondary" id="exCancel">Cancel</button><button class="btn" type="submit">Add exam</button></div></form>');
  ov.querySelector('#exCancel').onclick=closeModal;
  ov.querySelector('#examForm').onsubmit=e=>{e.preventDefault();
    state.exams.push({id:uid(),title:ov.querySelector('#exTitle').value.trim(),date:ov.querySelector('#exDate').value,subjectId:ov.querySelector('#exSubject').value});
    save();closeModal();toast('Exam added. You have got this.');rerender&&rerender();};
}
function planModal(){
  const ov=openModal('<h2>Smart study plan</h2><p class="lede" style="margin-bottom:14px">A simple rule-based planner (no fake AI): tell it your exam, subjects and daily minutes — it spreads revision across the days left, heavier near the exam, with a light day before.</p><form id="planForm">'
   +'<div class="field"><label for="plExam">Exam / goal</label><input id="plExam" required maxlength="100" placeholder="e.g. Mathematics final"></div>'
   +'<div class="row"><div class="field" style="flex:1"><label for="plDate">Exam date</label><input id="plDate" type="date" required value="'+addDays(todayKey(),14)+'"></div>'
   +'<div class="field" style="flex:1"><label for="plMins">Minutes per day</label><input id="plMins" type="number" min="15" max="600" step="5" value="90"></div></div>'
   +'<div class="field"><label>Subjects to cover</label><div class="row">'+state.subjects.map(s=>'<label style="display:inline-flex;gap:6px;align-items:center;font-size:.9rem;color:var(--ink)"><input type="checkbox" name="plSub" value="'+s.id+'" checked> <span class="dot" style="background:'+s.color+'"></span>'+esc(s.name)+'</label>').join('')+'</div></div>'
   +'<div id="planOut"></div>'
   +'<div class="row between" style="margin-top:14px"><button type="button" class="btn secondary" id="plCancel">Close</button><button class="btn" type="submit">Generate plan</button></div></form>');
  ov.querySelector('#plCancel').onclick=closeModal;
  let generated=[];
  ov.querySelector('#planForm').onsubmit=e=>{e.preventDefault();
    const examDate=ov.querySelector('#plDate').value, mins=+ov.querySelector('#plMins').value||60;
    const subs=[...ov.querySelectorAll('[name=plSub]:checked')].map(x=>x.value);
    if(!subs.length){toast('Pick at least one subject.');return}
    const days=Math.round((new Date(examDate+'T12:00:00')-new Date(todayKey()+'T12:00:00'))/DAY);
    if(days<1){toast('Exam date must be in the future.');return}
    generated=[]; let si=0;
    for(let d=0;d<days;d++){
      const date=addDays(todayKey(),d), left=days-d;
      const load=left===1?Math.round(mins*.4):left<=3?mins:Math.round(mins*.8);
      const perDay=load>=90?2:1;
      for(let k=0;k<perDay;k++){
        const sid=subs[si++%subs.length];
        const kind=left===1?'Light review':left<=3?'Past-paper practice':d<days/2?'Learn + notes':'Revision + questions';
        generated.push({title:kind+': '+subject(sid).name,subjectId:sid,due:date,estimate:Math.round(load/perDay),
          priority:left<=3?'high':'medium',tags:['study-plan'],repeat:'none',subtasks:[]});
      }
    }
    ov.querySelector('#planOut').innerHTML='<div class="card" style="margin-top:6px"><h2>Your '+days+'-day plan</h2>'
      +generated.slice(0,8).map(g=>'<div class="subject-row"><span class="dot" style="background:'+subject(g.subjectId).color+'"></span><span style="flex:1">'+esc(g.title)+'</span><small>'+fmtDate(g.due)+' · '+fmtMins(g.estimate)+'</small></div>').join('')
      +(generated.length>8?'<p class="lede">…and '+(generated.length-8)+' more sessions.</p>':'')
      +'<p style="margin-top:12px"><button class="btn coral" id="plAdd" type="button">Add '+generated.length+' sessions to my tasks</button></p></div>';
    ov.querySelector('#plAdd').onclick=()=>{
      generated.forEach(g=>state.tasks.push({id:uid(),done:false,createdAt:Date.now(),...g}));
      if(!state.exams.some(x=>x.date===examDate))state.exams.push({id:uid(),title:ov.querySelector('#plExam').value.trim(),date:examDate,subjectId:subs[0]});
      save();closeModal();toast('Study plan added to your tasks.');renderNav();
      if(currentView==='planner')renderPlanner(); else if(currentView==='dashboard')renderDashboard(); else go('tasks');};
  };
}
function renderPlanner(){
  const p=planner;
  let body='',title='';
  const tasksOn=key=>state.tasks.filter(t=>t.due===key);
  const examsOn=key=>state.exams.filter(e=>e.date===key);
  if(p.mode==='week'){
    const start=startOfWeek(p.cursor);
    title=fmtDate(start)+' – '+fmtDate(addDays(start,6));
    body='<div class="week">'+[...Array(7)].map((_,i)=>{const k=addDays(start,i),d=new Date(k+'T12:00:00');
      return '<div class="day'+(k===todayKey()?' today':'')+'" data-day="'+k+'" role="button" tabindex="0" aria-label="Add task on '+fmtDate(k)+'">'
      +'<div class="dow">'+d.toLocaleDateString(undefined,{weekday:'short'})+'</div><div class="dnum">'+d.getDate()+'</div>'
      +examsOn(k).map(e=>'<div class="mini" style="border-left-color:var(--coral);font-weight:800">★ '+esc(e.title)+'</div>').join('')
      +tasksOn(k).map(t=>'<div class="mini'+(t.done?' done':'')+'" style="border-left-color:'+subject(t.subjectId).color+'">'+esc(t.title)+'</div>').join('')
      +(focusOn(k)?'<div class="mini">◔ '+fmtMins(focusOn(k))+' focused</div>':'')
      +'</div>'}).join('')+'</div>';
  }else{
    const cur=new Date(p.cursor+'T12:00:00'); cur.setDate(1);
    title=cur.toLocaleDateString(undefined,{month:'long',year:'numeric'});
    const first=startOfWeek(dkey(cur));
    const dow=[...Array(7)].map((_,i)=>new Date(addDays(first,i)+'T12:00:00').toLocaleDateString(undefined,{weekday:'short'}));
    body='<div class="month" style="margin-bottom:6px">'+dow.map(d=>'<div style="text-align:center;font-size:.72rem;font-weight:800;color:var(--muted)">'+d+'</div>').join('')+'</div>'
     +'<div class="month">'+[...Array(42)].map((_,i)=>{const k=addDays(first,i),d=new Date(k+'T12:00:00');
      return '<div class="mday'+(d.getMonth()!==cur.getMonth()?' dim':'')+(k===todayKey()?' today':'')+'" data-day="'+k+'" role="button" tabindex="0" aria-label="Add task on '+fmtDate(k)+'"><b>'+d.getDate()+'</b>'
      +examsOn(k).map(e=>'<div style="font-size:.68rem;font-weight:800;color:var(--coral)">★ '+esc(e.title)+'</div>').join('')
      +'<div class="dots">'+tasksOn(k).slice(0,6).map(t=>'<i style="background:'+subject(t.subjectId).color+'" title="'+esc(t.title)+'"></i>').join('')+'</div></div>'}).join('')+'</div>';
  }
  $('#view').innerHTML='<div class="row between"><div><h1>Study <em>planner</em></h1><p class="lede">Tap any day to add a task on that date.</p></div>'
   +'<div class="row"><button class="btn secondary" id="planGen" type="button">✦ Smart study plan</button><button class="btn secondary" id="addExam" type="button">+ Exam</button></div></div>'
   +'<div class="toolbar"><div class="seg"><button type="button" data-mode="week" class="'+(p.mode==='week'?'active':'')+'">Week</button><button type="button" data-mode="month" class="'+(p.mode==='month'?'active':'')+'">Month</button></div>'
   +'<button class="icon-btn" id="prevP" aria-label="Previous">‹</button><button class="btn small secondary" id="todayP" type="button">Today</button><button class="icon-btn" id="nextP" aria-label="Next">›</button>'
   +'<b style="font-family:var(--serif)">'+title+'</b></div>'
   +body
   +'<div style="margin-top:16px">'+examCard()+'</div>'
   +(state.exams.length?'<div class="card" style="margin-top:16px"><h2>All exams & deadlines</h2>'
     +[...state.exams].sort((a,b)=>a.date.localeCompare(b.date)).map(e=>'<div class="subject-row"><span class="dot" style="background:'+subject(e.subjectId).color+'"></span><span style="flex:1"><b>'+esc(e.title)+'</b> <small class="lede">'+fmtDate(e.date)+'</small></span><button class="icon-btn" data-del-exam="'+e.id+'" aria-label="Delete exam">🗑</button></div>').join('')+'</div>':'');
  $$('#view [data-mode]').forEach(b=>b.onclick=()=>{p.mode=b.dataset.mode;renderPlanner()});
  const step=p.mode==='week'?7:30;
  $('#prevP').onclick=()=>{p.cursor=addDays(p.cursor,-step);renderPlanner()};
  $('#nextP').onclick=()=>{p.cursor=addDays(p.cursor,step);renderPlanner()};
  $('#todayP').onclick=()=>{p.cursor=todayKey();renderPlanner()};
  $('#addExam').onclick=()=>examModal(renderPlanner);
  $('#planGen').onclick=()=>planModal();
  const pb=$('#planBtn'); if(pb)pb.onclick=()=>planModal();
  const ab=$('#addExamBtn'); if(ab)ab.onclick=()=>examModal(renderPlanner);
  $$('#view [data-day]').forEach(el=>{const open=()=>taskModal(null,renderPlanner,el.dataset.day);
    el.onclick=open; el.onkeydown=e=>{if(e.key==='Enter')open()}});
  $$('#view [data-del-exam]').forEach(b=>b.onclick=()=>{state.exams=state.exams.filter(e=>e.id!==b.dataset.delExam);save();renderPlanner()});
}

/* ---------- focus timer + synthesized sound ---------- */
const timer={mode:'focus',total:25*60,left:25*60,running:false,endAt:0,subjectId:null,taskId:null,
  sound:true,ambient:'none',notify:false,custom:25};
let tickInt=null,audioCtx=null,ambientNodes=null;
function ac(){ if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();
  if(audioCtx.state==='suspended')audioCtx.resume(); return audioCtx; }
function chime(){ if(!timer.sound)return; try{const ctx=ac(),now=ctx.currentTime;
  [523.25,659.25,783.99].forEach((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();
    o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,now+i*.16);
    g.gain.linearRampToValueAtTime(.16,now+i*.16+.03);g.gain.exponentialRampToValueAtTime(.0001,now+i*.16+.9);
    o.connect(g).connect(ctx.destination);o.start(now+i*.16);o.stop(now+i*.16+1)});}catch(e){} }
function setAmbient(kind){
  timer.ambient=kind;
  if(ambientNodes){ambientNodes.forEach(n=>{try{n.stop()}catch(e){}});ambientNodes=null}
  if(kind==='none')return;
  try{const ctx=ac(),gain=ctx.createGain();gain.gain.value=kind==='tone'?.035:.05;gain.connect(ctx.destination);
    if(kind==='tone'){const o=ctx.createOscillator();o.type='sine';o.frequency.value=196;
      const o2=ctx.createOscillator();o2.type='sine';o2.frequency.value=294;
      o.connect(gain);o2.connect(gain);o.start();o2.start();ambientNodes=[o,o2];}
    else{const len=ctx.sampleRate*2,buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);
      let last=0; for(let i=0;i<len;i++){const w=Math.random()*2-1;
        if(kind==='rain'){last=(last+.02*w)/1.02;d[i]=last*3.2}else d[i]=w*.5;}
      const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;
      const filter=ctx.createBiquadFilter();filter.type=kind==='rain'?'lowpass':'bandpass';
      filter.frequency.value=kind==='rain'?900:500;
      src.connect(filter).connect(gain);src.start();ambientNodes=[src];}
  }catch(e){}
}
function timerSetMode(mode,mins){ timer.mode=mode;timer.total=mins*60;timer.left=timer.total;timer.running=false;
  clearInterval(tickInt); if(currentView==='focus')renderFocus(); }
function timerToggle(){ timer.running?timerPause():timerStart(); }
function timerStart(){
  if(timer.left<=0)timer.left=timer.total;
  timer.running=true; timer.endAt=Date.now()+timer.left*1000;
  clearInterval(tickInt);
  tickInt=setInterval(()=>{ timer.left=Math.max(0,Math.round((timer.endAt-Date.now())/1000));
    paintTimer(); if(timer.left<=0)timerComplete(); },250);
  if(currentView==='focus')renderFocus();
}
function timerPause(){ timer.running=false;clearInterval(tickInt);
  if(currentView==='focus')renderFocus(); }
function timerComplete(){
  timerPause(); chime();
  const mins=Math.round(timer.total/60);
  if(timer.mode==='focus'&&mins>0){
    state.sessions.push({id:uid(),date:todayKey(),minutes:mins,subjectId:timer.subjectId||(state.subjects[0]&&state.subjects[0].id),taskId:timer.taskId,mode:'focus'});
    save(); toast('Focus session logged: '+fmtMins(mins)+'. Take a break 🌿');
  }else toast('Break over — ready for the next round?');
  if(timer.notify&&'Notification'in window&&Notification.permission==='granted')
    new Notification('StudyOrbit',{body:timer.mode==='focus'?'Focus session complete. Time for a break.':'Break complete. Back to your orbit.'});
  timer.left=timer.total; if(currentView==='focus')renderFocus(); renderNav();
}
function paintTimer(){
  const el=$('#timerTime'); if(!el)return;
  const m=String(Math.floor(timer.left/60)).padStart(2,'0'),s=String(timer.left%60).padStart(2,'0');
  el.textContent=m+':'+s;
  const ring=$('#timerRing'); if(ring){const C=2*Math.PI*88;
    ring.style.strokeDasharray=C; ring.style.strokeDashoffset=C*(1-timer.left/timer.total);}
  document.title=timer.running?m+':'+s+' · StudyOrbit':'StudyOrbit — Smart Student Planner';
}
function renderFocus(){
  if(!timer.subjectId&&state.subjects[0])timer.subjectId=state.subjects[0].id;
  const goal=state.profile.dailyGoal||120,focused=focusOn(todayKey());
  const modes=[['focus',25,'Focus 25'],['short',5,'Short break 5'],['long',15,'Long break 15']];
  $('#view').innerHTML='<h1>Focus <em>timer</em></h1><p class="lede">One thing at a time. Press <b>Space</b> to start or pause.</p>'
   +'<div class="grid two" style="margin-top:16px"><div class="card focus-wrap">'
   +'<div class="seg" role="group" aria-label="Timer mode">'+modes.map(([m,mins,l])=>'<button type="button" data-mode="'+m+'" data-mins="'+mins+'" class="'+(timer.mode===m?'active':'')+'">'+l+'</button>').join('')+'</div>'
   +'<div class="ring'+(timer.running?' running':'')+'"><svg viewBox="0 0 200 200"><circle class="track" cx="100" cy="100" r="88"/><circle class="prog" id="timerRing" cx="100" cy="100" r="88"/></svg>'
   +'<div class="time"><b id="timerTime">25:00</b><span>'+(timer.mode==='focus'?'Focus':timer.mode==='short'?'Short break':'Long break')+'</span></div></div>'
   +'<div class="row" style="justify-content:center"><button class="btn coral" id="tToggle" type="button" style="min-width:140px">'+(timer.running?'⏸ Pause':'▶ Start focus')+'</button>'
   +'<button class="btn secondary" id="tReset" type="button">Reset</button><button class="btn secondary" id="tSkip" type="button">Skip ⏭</button></div>'
   +'<div class="meter" style="margin-top:18px"><i style="width:'+Math.min(100,focused/goal*100)+'%"></i></div>'
   +'<p class="stat-hint">Today: '+fmtMins(focused)+' of '+fmtMins(goal)+' goal'+(focused>=goal?' · reached 🎉':'')+'</p></div>'
   +'<div class="card"><h2>Session setup</h2>'
   +'<div class="field"><label for="tSubject">Subject</label><select id="tSubject">'+subjectOptions(timer.subjectId)+'</select></div>'
   +'<div class="field"><label for="tTask">Linked task (optional)</label><select id="tTask"><option value="">No linked task</option>'
   +openTasks().map(t=>'<option value="'+t.id+'"'+(timer.taskId===t.id?' selected':'')+'>'+esc(t.title)+'</option>').join('')+'</select></div>'
   +'<div class="field"><label for="tCustom">Custom minutes</label><div class="row"><input id="tCustom" type="number" min="1" max="240" value="'+timer.custom+'" style="flex:1"><button class="btn secondary" id="tCustomBtn" type="button">Set timer</button></div></div>'
   +'<div class="field"><label for="tAmbient">Ambient sound (synthesized, no downloads)</label><select id="tAmbient">'
   +[['none','Off'],['rain','Soft rain'],['noise','White noise'],['tone','Calm tone']].map(([v,l])=>'<option value="'+v+'"'+(timer.ambient===v?' selected':'')+'>'+l+'</option>').join('')+'</select></div>'
   +'<label style="display:flex;gap:9px;align-items:center;color:var(--ink);font-size:.95rem"><input type="checkbox" id="tSound" '+(timer.sound?'checked':'')+'> Completion chime</label>'
   +'<label style="display:flex;gap:9px;align-items:center;color:var(--ink);font-size:.95rem;margin-top:8px"><input type="checkbox" id="tNotify" '+(timer.notify?'checked':'')+'> Browser notification when done</label>'
   +'<p class="lede" style="margin-top:14px;font-size:.85rem">Finished focus sessions are logged automatically to your progress.</p>'
   +'</div></div>';
  $$('#view [data-mode]').forEach(b=>b.onclick=()=>timerSetMode(b.dataset.mode,+b.dataset.mins));
  $('#tToggle').onclick=timerToggle;
  $('#tReset').onclick=()=>timerSetMode(timer.mode,Math.round(timer.total/60));
  $('#tSkip').onclick=()=>{timer.left=0;timerComplete()};
  $('#tSubject').onchange=e=>timer.subjectId=e.target.value;
  $('#tTask').onchange=e=>{timer.taskId=e.target.value||null;
    const t=state.tasks.find(x=>x.id===timer.taskId); if(t){timer.subjectId=t.subjectId;renderFocus()}};
  $('#tCustomBtn').onclick=()=>{const v=Math.min(240,Math.max(1,+$('#tCustom').value||25));timer.custom=v;timerSetMode('focus',v)};
  $('#tAmbient').onchange=e=>setAmbient(e.target.value);
  $('#tSound').onchange=e=>timer.sound=e.target.checked;
  $('#tNotify').onchange=e=>{timer.notify=e.target.checked;
    if(timer.notify&&'Notification'in window&&Notification.permission==='default')Notification.requestPermission();};
  paintTimer();
}

/* ---------- progress ---------- */
function renderProgress(){
  const total=state.sessions.reduce((a,s)=>a+s.minutes,0);
  const last7=[...Array(7)].map((_,i)=>addDays(todayKey(),i-6));
  const weekTotal=last7.reduce((a,k)=>a+focusOn(k),0);
  const done=state.tasks.filter(t=>t.done).length, all=state.tasks.length;
  const bySubject=state.subjects.map(s=>({s,mins:state.sessions.filter(x=>x.subjectId===s.id).reduce((a,x)=>a+x.minutes,0)}))
    .sort((a,b)=>b.mins-a.mins);
  const maxSub=Math.max(1,...bySubject.map(x=>x.mins));
  /* donut */
  let acc=0; const R=70,C=2*Math.PI*R;
  const donut=total?bySubject.filter(x=>x.mins>0).map(x=>{const frac=x.mins/total;
    const seg='<circle cx="90" cy="90" r="'+R+'" fill="none" stroke="'+x.s.color+'" stroke-width="26" stroke-dasharray="'+(frac*C-2)+' '+C+'" stroke-dashoffset="'+(-acc*C)+'" transform="rotate(-90 90 90)"/>';
    acc+=frac;return seg}).join(''):'<circle cx="90" cy="90" r="'+R+'" fill="none" stroke="var(--surface2)" stroke-width="26"/>';
  /* heatmap 12 weeks */
  const heatStart=startOfWeek(addDays(todayKey(),-77));
  const heat=[...Array(84)].map((_,i)=>{const k=addDays(heatStart,i),m=focusOn(k);
    const lvl=m===0?0:m<25?1:m<50?2:m<90?3:4;
    return '<i class="l'+lvl+'" style="animation-delay:'+(i*0.012)+'s" title="'+fmtDate(k)+': '+fmtMins(m)+'"></i>'}).join('');
  const badges=[
    ['🌱','First steps','Log your first focus session',state.sessions.length>=1],
    ['🔥','On fire','3-day focus streak',streak()>=3],
    ['⭐','Week warrior','7-day focus streak',streak()>=7],
    ['⏱️','Deep worker','10 hours total focus',total>=600],
    ['🏆','Marathon mind','50 hours total focus',total>=3000],
    ['✓','Task finisher','Complete 10 tasks',done>=10],
    ['🎯','Goal getter','Hit today’s focus goal',focusOn(todayKey())>=(state.profile.dailyGoal||120)],
    ['✎','Note taker','Write 5 study notes',state.notes.length>=5],
  ];
  const recent=[...state.sessions].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,6);
  $('#view').innerHTML='<h1>Your <em>progress</em></h1><p class="lede">Small sessions, stacked daily, become big results.</p>'
   +'<div class="grid stats" style="margin-top:16px">'
   +'<div class="card"><div class="stat-num">'+fmtMins(total)+'</div><div class="stat-label">Total focus</div><div class="stat-hint">'+state.sessions.length+' sessions logged</div></div>'
   +'<div class="card"><div class="stat-num">'+fmtMins(Math.round(weekTotal/7))+'</div><div class="stat-label">Daily pace (7d)</div><div class="stat-hint">'+fmtMins(weekTotal)+' this week</div></div>'
   +'<div class="card"><div class="stat-num">'+(all?Math.round(done/all*100):0)+'%</div><div class="stat-label">Task completion</div><div class="stat-hint">'+done+' of '+all+' tasks done</div></div>'
   +'<div class="card"><div class="stat-num">'+streak()+' 🔥</div><div class="stat-label">Day streak</div><div class="stat-hint">Keep the chain unbroken</div></div></div>'
   +'<div class="grid two" style="margin-top:16px">'
   +'<div class="card"><h2>Focus heatmap<span class="sub">Last 12 weeks — darker means more focus</span></h2><div class="heat">'+heat+'</div></div>'
   +'<div class="card"><h2>Last 7 days</h2>'+weekBars()+'</div></div>'
   +'<div class="grid two" style="margin-top:16px">'
   +'<div class="card"><h2>Time by subject</h2><div class="row" style="align-items:center"><svg class="donut-svg" width="180" height="180" viewBox="0 0 180 180" role="img" aria-label="Donut chart of focus time by subject">'+donut+'<text x="90" y="86" text-anchor="middle" font-family="Georgia" font-size="22" font-weight="700" fill="currentColor">'+fmtMins(total)+'</text><text x="90" y="106" text-anchor="middle" font-size="11" fill="currentColor">total focus</text></svg>'
   +'<div class="legend" style="flex-direction:column">'+bySubject.map(x=>'<span><span class="dot" style="background:'+x.s.color+'"></span>'+esc(x.s.name)+' · '+fmtMins(x.mins)+'</span>').join('')+'</div></div></div>'
   +'<div class="card"><h2>Subject mastery<span class="sub">Based on focus time invested</span></h2>'
   +bySubject.map(x=>'<div style="margin-bottom:12px"><div class="row between"><span><span class="dot" style="display:inline-block;background:'+x.s.color+'"></span> <b>'+esc(x.s.name)+'</b></span><small>'+fmtMins(x.mins)+'</small></div><div class="meter"><i style="width:'+(x.mins/maxSub*100)+'%;background:'+x.s.color+'"></i></div></div>').join('')
   +'</div></div>'
   +'<div class="card" style="margin-top:16px"><h2>Achievements</h2><div class="badges">'
   +badges.map(([ic,name,desc,got])=>'<div class="badge'+(got?'':' locked')+'"><div class="medal">'+ic+'</div><b>'+name+'</b><small>'+desc+'</small></div>').join('')
   +'</div></div>'
   +'<div class="card" style="margin-top:16px"><h2>Recent sessions</h2>'
   +(recent.length?recent.map(s=>'<div class="subject-row"><span class="dot" style="background:'+subject(s.subjectId).color+'"></span><span style="flex:1"><b>'+esc(subject(s.subjectId).name)+'</b> focus</span><small>'+fmtDate(s.date)+' · '+fmtMins(s.minutes)+'</small></div>').join('')
     :'<div class="empty"><span class="big">◔</span>No sessions yet — start the focus timer.</div>')
   +'</div>';
}

/* ---------- notes + flashcards ---------- */
let noteOpenId=null; const noteFilter={q:'',subject:'all'};
function mdLite(src){
  const lines=esc(src).split('\n'); let html='',inList=false;
  const inline=s=>s.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>');
  for(const line of lines){
    if(/^\s*[-•]\s+/.test(line)){ if(!inList){html+='<ul>';inList=true}
      html+='<li>'+inline(line.replace(/^\s*[-•]\s+/,''))+'</li>'; continue; }
    if(inList){html+='</ul>';inList=false}
    if(/^###\s/.test(line))html+='<h3>'+inline(line.slice(4))+'</h3>';
    else if(/^##\s/.test(line))html+='<h2>'+inline(line.slice(3))+'</h2>';
    else if(/^#\s/.test(line))html+='<h2>'+inline(line.slice(2))+'</h2>';
    else if(line.trim())html+='<p>'+inline(line)+'</p>';
  }
  if(inList)html+='</ul>';
  return html||'<p class="lede">Nothing to preview yet.</p>';
}
function parseFlashcards(body){
  const cards=[]; let q=null;
  for(const line of body.split('\n')){
    const qm=line.match(/^\s*Q[:.)]\s*(.+)/i), am=line.match(/^\s*A[:.)]\s*(.+)/i);
    if(qm)q=qm[1].trim();
    else if(am&&q){cards.push({q,a:am[1].trim()});q=null}
  }
  return cards;
}
function renderNotes(){
  if(noteOpenId){const n=state.notes.find(x=>x.id===noteOpenId); if(n)return renderNoteEditor(n); noteOpenId=null;}
  const f=noteFilter;
  const list=state.notes.filter(n=>(f.subject==='all'||n.subjectId===f.subject)
    &&(!f.q||(n.title+' '+n.body).toLowerCase().includes(f.q.toLowerCase())))
    .sort((a,b)=>(b.pinned-a.pinned)||b.updatedAt-a.updatedAt);
  $('#view').innerHTML='<div class="row between"><div><h1>Study <em>notes</em></h1><p class="lede">Write it once, revise it as flashcards. Tip: add lines like <b>Q: …</b> and <b>A: …</b> to auto-make flip cards.</p></div>'
   +'<button class="btn" id="newNote" type="button">+ New note</button></div>'
   +'<div class="toolbar"><input type="search" id="nq" placeholder="Search notes…" value="'+esc(f.q)+'" aria-label="Search notes">'
   +'<select id="nSubject" aria-label="Subject filter"><option value="all">All subjects</option>'+state.subjects.map(s=>'<option value="'+s.id+'"'+(f.subject===s.id?' selected':'')+'>'+esc(s.name)+'</option>').join('')+'</select></div>'
   +(list.length?'<div class="notes-grid">'+list.map(n=>{const cards=parseFlashcards(n.body).length;
      return '<article class="card note-card" data-note="'+n.id+'" tabindex="0" role="button" aria-label="Open note '+esc(n.title)+'">'
      +'<div class="row between"><h3>'+(n.pinned?'📌 ':'')+esc(n.title)+'</h3><span class="chip"><span class="dot" style="background:'+subject(n.subjectId).color+'"></span>'+esc(subject(n.subjectId).name)+'</span></div>'
      +'<p>'+esc(n.body.replace(/[#*]/g,''))+'</p>'
      +'<div class="task-meta"><span>'+new Date(n.updatedAt).toLocaleDateString(undefined,{day:'numeric',month:'short'})+'</span>'
      +(cards?'<span>🃏 '+cards+' flashcards</span>':'')+'<span>'+n.body.trim().split(/\s+/).filter(Boolean).length+' words</span></div></article>'}).join('')+'</div>'
     :'<div class="empty"><span class="big">✎</span>No notes match. Write your first one.</div>');
  $('#newNote').onclick=()=>{const n={id:uid(),title:'Untitled note',body:'',subjectId:state.subjects[0]&&state.subjects[0].id,pinned:false,updatedAt:Date.now()};
    state.notes.unshift(n);save();noteOpenId=n.id;renderNotes()};
  const q=$('#nq'); q.oninput=()=>{f.q=q.value;const pos=q.selectionStart;renderNotes();const nq=$('#nq');nq.focus();nq.setSelectionRange(pos,pos)};
  $('#nSubject').onchange=e=>{f.subject=e.target.value;renderNotes()};
  $$('#view [data-note]').forEach(el=>{const open=()=>{noteOpenId=el.dataset.note;renderNotes()};
    el.onclick=open;el.onkeydown=e=>{if(e.key==='Enter')open()}});
}
function renderNoteEditor(n){
  const cards=parseFlashcards(n.body);
  $('#view').innerHTML='<button class="btn small secondary" id="backNotes" type="button">‹ All notes</button>'
   +'<div class="card" style="margin-top:14px"><div class="row"><input id="noteTitle" value="'+esc(n.title)+'" aria-label="Note title" style="flex:1;font-family:var(--serif);font-size:1.3rem;font-weight:700">'
   +'<select id="noteSubject" aria-label="Subject">'+subjectOptions(n.subjectId)+'</select></div>'
   +'<div class="toolbar" style="margin:12px 0"><button class="btn small secondary" id="pinNote" type="button">'+(n.pinned?'📌 Pinned':'Pin note')+'</button>'
   +(cards.length?'<button class="btn small coral" id="flashBtn" type="button">🃏 Flashcards ('+cards.length+')</button>':'')
   +'<button class="btn small secondary" id="exportNote" type="button">Export .md</button>'
   +'<button class="btn small danger" id="delNote" type="button">Delete</button>'
   +'<span class="lede" id="saveState" style="font-size:.82rem">Saved ✓ · <span id="wordCount"></span></span></div>'
   +'<div class="grid two"><div><label for="noteBody">Write (markdown-lite: # heading, **bold**, - list, Q:/A: flashcards)</label>'
   +'<textarea id="noteBody" rows="16" style="width:100%" placeholder="# Topic&#10;- Key point&#10;&#10;Q: Question?&#10;A: Answer">'+esc(n.body)+'</textarea></div>'
   +'<div><label>Preview</label><div class="md card" id="notePreview" style="box-shadow:none;min-height:200px"></div></div></div></div>';
  const body=$('#noteBody'),title=$('#noteTitle');
  const paint=()=>{$('#notePreview').innerHTML=mdLite(body.value);
    $('#wordCount').textContent=body.value.trim().split(/\s+/).filter(Boolean).length+' words';};
  let deb=null;
  const autosave=()=>{$('#saveState').firstChild.textContent='Saving… ';
    clearTimeout(deb);deb=setTimeout(()=>{n.title=title.value.trim()||'Untitled note';n.body=body.value;
      n.updatedAt=Date.now();save();$('#saveState').firstChild.textContent='Saved ✓ · ';paint();},450);paint();};
  body.oninput=autosave; title.oninput=autosave; paint();
  $('#noteSubject').onchange=e=>{n.subjectId=e.target.value;n.updatedAt=Date.now();save()};
  $('#backNotes').onclick=()=>{noteOpenId=null;renderNotes()};
  $('#pinNote').onclick=()=>{n.pinned=!n.pinned;save();renderNoteEditor(n)};
  $('#exportNote').onclick=()=>download((n.title||'note').replace(/[^\w-]+/g,'-').toLowerCase()+'.md','# '+n.title+'\n\n'+n.body,'text/markdown');
  $('#delNote').onclick=()=>{const idx=state.notes.indexOf(n);state.notes.splice(idx,1);save();noteOpenId=null;renderNotes();
    toast('Note deleted.','Undo',()=>{state.notes.splice(idx,0,n);save();renderNotes()})};
  const fb=$('#flashBtn'); if(fb)fb.onclick=()=>flashModal(cards,n.title);
}
function flashModal(cards,title){
  let i=0,flipped=false;
  const ov=openModal('<h2>🃏 '+esc(title)+'</h2><div class="flash" id="flashBox"><div class="flash-inner">'
   +'<div class="flash-face"><div><small class="lede">QUESTION · tap to flip</small><div id="flashQ" style="margin-top:8px;font-weight:700"></div></div></div>'
   +'<div class="flash-face back"><div><small class="lede">ANSWER</small><div id="flashA" style="margin-top:8px;font-weight:700"></div></div></div>'
   +'</div></div><div class="row between" style="margin-top:16px"><button class="btn secondary" id="flashPrev" type="button">‹ Prev</button>'
   +'<span id="flashCount" class="lede"></span><button class="btn" id="flashNext" type="button">Next ›</button></div>');
  const paint=()=>{ov.querySelector('#flashQ').textContent=cards[i].q;
    ov.querySelector('#flashA').textContent=cards[i].a;
    ov.querySelector('#flashCount').textContent=(i+1)+' / '+cards.length;
    ov.querySelector('#flashBox').classList.toggle('flipped',flipped);};
  ov.querySelector('#flashBox').onclick=()=>{flipped=!flipped;paint()};
  ov.querySelector('#flashNext').onclick=()=>{i=(i+1)%cards.length;flipped=false;paint()};
  ov.querySelector('#flashPrev').onclick=()=>{i=(i-1+cards.length)%cards.length;flipped=false;paint()};
  paint();
}
function download(name,content,type){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}

/* ---------- preferences ---------- */
function renderSettings(){
  const p=state.profile;
  $('#view').innerHTML='<h1>Your <em>preferences</em></h1><p class="lede">Everything here is stored only in this browser.</p>'
   +'<div class="grid two" style="margin-top:16px"><div class="card"><h2>Profile</h2>'
   +'<div class="field"><label for="pfName">Your name</label><input id="pfName" value="'+esc(p.name)+'" placeholder="e.g. Alex"></div>'
   +'<div class="field"><label for="pfGoal">Daily focus goal (minutes)</label><input id="pfGoal" type="number" min="15" max="720" step="5" value="'+p.dailyGoal+'"></div>'
   +'<div class="field"><label for="pfWeek">Week starts on</label><select id="pfWeek">'+[[1,'Monday'],[0,'Sunday'],[6,'Saturday']].map(([v,l])=>'<option value="'+v+'"'+(p.weekStart===v?' selected':'')+'>'+l+'</option>').join('')+'</select></div>'
   +'<div class="field"><label for="pfMotion">Animations (orbit, counters)</label><select id="pfMotion">'+[['on','On — calm motion'],['off','Off — still']].map(([v,l])=>'<option value="'+v+'"'+(((p.motion===false)?'off':'on')===v?' selected':'')+'>'+l+'</option>').join('')+'</select></div>'
   +'<button class="btn" id="pfSave" type="button">Save profile</button></div>'
   +'<div class="card"><h2>Subjects</h2><div id="subjectList">'
   +state.subjects.map(s=>'<div class="subject-row"><input type="color" value="'+s.color+'" data-color="'+s.id+'" aria-label="Colour for '+esc(s.name)+'">'
     +'<input value="'+esc(s.name)+'" data-name="'+s.id+'" style="flex:1" aria-label="Subject name">'
     +'<button class="icon-btn" data-del-subject="'+s.id+'" aria-label="Delete '+esc(s.name)+'">🗑</button></div>').join('')
   +'</div><div class="row" style="margin-top:12px"><input id="newSubject" placeholder="New subject name" style="flex:1"><button class="btn secondary" id="addSubject" type="button">+ Add</button></div></div></div>'
   +'<div class="grid two" style="margin-top:16px"><div class="card"><h2>Backup & restore</h2>'
   +'<p class="lede">Export a JSON backup to move your data to another device, or import one back.</p>'
   +'<div class="row" style="margin-top:12px"><button class="btn secondary" id="exportBtn" type="button">⬇ Export JSON</button>'
   +'<label class="btn secondary" style="display:inline-block;margin:0">⬆ Import JSON<input type="file" id="importFile" accept="application/json" hidden></label></div></div>'
   +'<div class="card"><h2>Danger zone</h2><p class="lede">Restore the demo data, or erase everything on this device.</p>'
   +'<div class="row" style="margin-top:12px"><button class="btn secondary" id="demoBtn" type="button">Restore demo data</button>'
   +'<button class="btn danger" id="wipeBtn" type="button">Clear all data</button></div></div></div>'
   +'<div class="card" style="margin-top:16px"><h2>Privacy, honestly</h2><p class="lede">StudyOrbit has no account, no server database and no tracking. Your tasks, notes and sessions live in this browser’s local storage. Clearing browser data erases them — export a backup now and then. Sounds are synthesized on your device; nothing is downloaded.</p></div>';
  $('#pfSave').onclick=()=>{p.name=$('#pfName').value.trim();
    p.dailyGoal=Math.min(720,Math.max(15,+$('#pfGoal').value||120));p.weekStart=+$('#pfWeek').value;p.motion=$('#pfMotion').value!=='off';
    save();toast('Profile saved.');};
  $$('#view [data-color]').forEach(el=>el.onchange=()=>{subject(el.dataset.color).color=el.value;save()});
  $$('#view [data-name]').forEach(el=>el.onchange=()=>{const s=subject(el.dataset.name);
    if(el.value.trim()){s.name=el.value.trim();save();toast('Subject renamed.')}});
  $$('#view [data-del-subject]').forEach(b=>b.onclick=()=>{
    if(state.subjects.length<=1){toast('Keep at least one subject.');return}
    state.subjects=state.subjects.filter(s=>s.id!==b.dataset.delSubject);save();renderSettings();});
  $('#addSubject').onclick=()=>{const name=$('#newSubject').value.trim();if(!name)return;
    state.subjects.push({id:uid(),name,color:PALETTE[state.subjects.length%PALETTE.length]});
    save();renderSettings();toast('Subject added.');};
  $('#exportBtn').onclick=()=>download('studyorbit-backup.json',JSON.stringify(state,null,2),'application/json');
  $('#importFile').onchange=e=>{const file=e.target.files[0];if(!file)return;
    file.text().then(txt=>{try{const data=JSON.parse(txt);
      if(!data||!data.profile||!Array.isArray(data.tasks))throw new Error('bad file');
      state=data;save();toast('Backup imported.');go('dashboard');}
      catch(err){toast('That file is not a StudyOrbit backup.')}});};
  $('#demoBtn').onclick=()=>{if(confirm('Replace your current data with the demo data?')){
    const name=p.name;state=seedState();state.profile.name=name;state.profile.onboarded=true;save();go('dashboard');toast('Demo data restored.');}};
  $('#wipeBtn').onclick=()=>{if(confirm('Erase ALL StudyOrbit data on this device? This cannot be undone.')){
    state=seedState();state.tasks=[];state.notes=[];state.sessions=[];state.exams=[];
    state.profile.onboarded=true;save();go('dashboard');toast('All data cleared. Fresh orbit, fresh start.');}};
}

/* ---------- command palette ---------- */
function openPalette(){
  const actions=[
    ...VIEWS.map(([id,label,ic])=>({label:'Go to '+label,hint:ic,run:()=>go(id)})),
    {label:'Add a task',hint:'+',run:()=>taskModal(null,()=>go(currentView))},
    {label:'Write a note',hint:'✎',run:()=>{go('notes');$('#newNote').click()}},
    {label:'Start 25-min focus',hint:'◔',run:()=>{timerSetMode('focus',25);go('focus');timerStart()}},
    {label:'Build a smart study plan',hint:'✦',run:()=>planModal()},
    {label:'Add an exam',hint:'★',run:()=>examModal(()=>go(currentView))},
    {label:'Toggle light / dark',hint:'☾',run:toggleTheme},
  ];
  const ov=openModal('<input id="palQ" placeholder="Type a command… (tasks, focus, plan)" aria-label="Command search" style="width:100%">'
    +'<div class="palette-list" id="palList"></div>');
  const list=ov.querySelector('#palList'),q=ov.querySelector('#palQ');
  const paint=()=>{const term=q.value.toLowerCase();
    const hits=actions.filter(a=>a.label.toLowerCase().includes(term));
    list.innerHTML=hits.map((a,i)=>'<button type="button" class="palette-item'+(i===0?' sel':'')+'" data-i="'+actions.indexOf(a)+'">'+esc(a.label)+'<small>'+a.hint+'</small></button>').join('')
      ||'<p class="lede" style="padding:10px">No matching command.</p>';
    list.querySelectorAll('.palette-item').forEach(b=>b.onclick=()=>{closeModal();actions[+b.dataset.i].run()});};
  q.oninput=paint; paint();
  q.onkeydown=e=>{if(e.key==='Enter'){const first=list.querySelector('.palette-item');if(first)first.click()}};
}

/* ---------- onboarding ---------- */
function onboarding(){
  const ov=openModal('<h2>Welcome to Study<em style="color:var(--coral)">Orbit</em> ◎</h2>'
   +'<p class="lede" style="margin-bottom:14px">Your tasks, focus timer, notes and progress — in one private place. No account. Works offline.</p>'
   +'<div class="field"><label for="obName">What should we call you?</label><input id="obName" placeholder="Your name (optional)"></div>'
   +'<div class="field"><label for="obGoal">Daily focus goal</label><select id="obGoal"><option value="60">1 hour — gentle start</option><option value="120" selected>2 hours — steady</option><option value="240">4 hours — exam mode</option></select></div>'
   +'<div class="field"><label>Your subjects (tap to remove, add your own later in Preferences)</label><div class="row" id="obSubjects">'
   +state.subjects.map(s=>'<button type="button" class="chip" data-ob-subject="'+s.id+'" style="cursor:pointer"><span class="dot" style="background:'+s.color+'"></span>'+esc(s.name)+' ✕</button>').join('')
   +'</div></div>'
   +'<div class="row between" style="margin-top:16px"><button class="btn secondary" id="obSkip" type="button">Skip — explore demo</button><button class="btn coral" id="obStart" type="button">Start my orbit →</button></div>');
  ov.querySelectorAll('[data-ob-subject]').forEach(b=>b.onclick=()=>{
    if(state.subjects.length<=1){toast('Keep at least one subject.');return}
    state.subjects=state.subjects.filter(s=>s.id!==b.dataset.obSubject);b.remove();});
  const finish=()=>{state.profile.onboarded=true;save();closeModal();go('dashboard')};
  ov.querySelector('#obSkip').onclick=finish;
  ov.querySelector('#obStart').onclick=()=>{state.profile.name=ov.querySelector('#obName').value.trim();
    state.profile.dailyGoal=+ov.querySelector('#obGoal').value;finish();
    toast('Welcome aboard'+(state.profile.name?', '+state.profile.name:'')+'!');};
}

/* ---------- init + selftest ---------- */
const RENDER={dashboard:renderDashboard,tasks:renderTasks,planner:renderPlanner,focus:renderFocus,
  progress:renderProgress,notes:renderNotes,settings:renderSettings};
const params=new URLSearchParams(location.search);
if(params.get('theme')==='dark'||params.get('theme')==='light')
  document.documentElement.dataset.theme=params.get('theme');
themeLabel(); renderNav();
go(RENDER[params.get('view')]&&!params.has('selftest')?params.get('view'):'dashboard');
if(!state.profile.onboarded&&!params.has('selftest')&&!params.has('view')&&!params.has('theme'))onboarding();
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))
  navigator.serviceWorker.register('sw.js').catch(()=>{});
if(location.search.includes('selftest')){
  const results=[];const check=(name,ok)=>results.push((ok?'PASS':'FAIL')+' '+name);
  try{
    check('dashboard renders greeting',/Good|Burning/.test($('#view').textContent));
    check('orbit canvas exists',!!$('#orbitCanvas'));
    const before=state.tasks.length;
    state.tasks.push({id:uid(),title:'Selftest task',subjectId:state.subjects[0].id,priority:'high',due:todayKey(),estimate:10,tags:[],repeat:'none',subtasks:[],done:false,createdAt:Date.now()});
    save(); go('tasks');
    check('add task shows in list',state.tasks.length===before+1&&$('#view').textContent.includes('Selftest task'));
    go('focus'); timerSetMode('focus',1); timerStart();
    check('timer starts',timer.running===true); timerPause();
    check('timer pauses',timer.running===false);
    go('notes'); check('notes render',/Study notes/.test($('#view').textContent));
    check('flashcard parse',parseFlashcards('Q: a?\nA: b').length===1);
    go('planner'); check('planner renders week',!!$('.week'));
    planner.mode='month'; renderPlanner(); check('planner renders month',!!$('.month')); planner.mode='week';
    go('progress'); check('progress heatmap',$$('.heat i').length===84);
    const wasDark=document.documentElement.dataset.theme; toggleTheme();
    check('theme toggles',document.documentElement.dataset.theme!==wasDark); toggleTheme();
    state.tasks=state.tasks.filter(t=>t.title!=='Selftest task'); save();
    go('dashboard');
  }catch(err){results.push('FAIL exception: '+err.message)}
  $('#selftestRoot').innerHTML='<pre id="selftestResults">'+esc(results.join('\n'))+'</pre>';
  document.title='SELFTEST '+(results.every(r=>r.startsWith('PASS'))?'ALL PASS':'HAS FAIL');
}
