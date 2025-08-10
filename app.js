// QuickLift Teal & Orange
const $ = (s,el=document)=> el.querySelector(s);
const $$ = (s,el=document)=> [...el.querySelectorAll(s)];
const store = {
  get(k, def){ try{ return JSON.parse(localStorage.getItem(k)) ?? def } catch{ return def } },
  set(k, v){ localStorage.setItem(k, JSON.stringify(v)) }
};

const DAYS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const defaultPlan = {
  Mon:{ AM:[
      {name:"Back Squat", target:"5x3 @7-8, rest 180", muscles:["Quads","Glutes"]},
      {name:"Bench Press", target:"4x5 @7, rest 150", muscles:["Chest","Triceps"]},
      {name:"Weighted Pull-Up", target:"4x6 @8, rest 150", muscles:["Back","Biceps"]},
      {name:"Ring Push-Up", target:"3x12 @7, rest 60", muscles:["Chest","Triceps"]}
    ],
    PM:[
      {name:"Broad Jump", target:"5x3, rest 90", muscles:["Power","Hips"]},
      {name:"Sled Push (20m)", target:"6x20m, rest 90", muscles:["Quads","Glutes"]},
      {name:"Sprint 5x30m", target:"RPE fast, rest 120", muscles:["Full"]},
      {name:"Hip/Ankle Mobility", target:"10 min", muscles:["Mobility"]}
    ] },
  Tue:{ AM:[
      {name:"Deadlift", target:"4x3 @7-8, rest 180", muscles:["Posterior Chain"]},
      {name:"Overhead Press", target:"4x5 @7, rest 150", muscles:["Shoulders","Triceps"]},
      {name:"Barbell Row", target:"3x8 @8, rest 120", muscles:["Back"]},
      {name:"Hanging Leg Raise", target:"3x10, rest 60", muscles:["Core"]}
    ],
    PM:[
      {name:"Hurdle Hops", target:"4x5, rest 90", muscles:["Power"]},
      {name:"Flying 20s", target:"6x20m, rest 180", muscles:["Speed"]},
      {name:"Tempo Runs", target:"6x200m, rest 120", muscles:["Endurance"]},
      {name:"Core Circuit", target:"10 min", muscles:["Core"]}
    ] },
  Wed:{ AM:[
      {name:"Front Squat", target:"4x4 @7, rest 150", muscles:["Quads","Core"]},
      {name:"Incline DB Press", target:"3x8 @8, rest 120", muscles:["Chest","Shoulders"]},
      {name:"Chin-Up (BW)", target:"3xAMRAP, rest 120", muscles:["Back","Biceps"]},
      {name:"Lateral Raise", target:"3x12, rest 60", muscles:["Shoulders"]}
    ],
    PM:[
      {name:"Bounding", target:"4x20m, rest 120", muscles:["Power"]},
      {name:"Acceleration Drill", target:"6x20m, rest 120", muscles:["Speed"]},
      {name:"Mobility Circuit", target:"15 min", muscles:["Mobility"]}
    ] },
  Thu:{ AM:[
      {name:"Paused Deadlift", target:"3x3 @7, rest 180", muscles:["Posterior Chain"]},
      {name:"Close-Grip Bench", target:"4x5 @7, rest 150", muscles:["Chest","Triceps"]},
      {name:"Single-Leg RDL", target:"3x8/side @7, rest 90", muscles:["Hamstrings","Glutes"]},
      {name:"Plank", target:"3x45s, rest 60", muscles:["Core"]}
    ],
    PM:[
      {name:"Sprint 6x60m", target:"rest 150", muscles:["Speed"]},
      {name:"Med Ball Slams", target:"4x6, rest 90", muscles:["Power","Core"]},
      {name:"Agility Ladder", target:"10 min", muscles:["Agility"]}
    ] },
  Fri:{ AM:[
      {name:"Back Squat (Light)", target:"3x5 @6, rest 120", muscles:["Quads","Glutes"]},
      {name:"Bench Press (Top Single)", target:"1x1 @8; backoffs 3x5 @7, rest 150", muscles:["Chest","Triceps"]},
      {name:"Pull-Up (BW)", target:"3xAMRAP, rest 120", muscles:["Back","Biceps"]},
      {name:"EZ-Bar Curl", target:"3x10, rest 60", muscles:["Biceps"]}
    ],
    PM:[
      {name:"Agility Ladder", target:"10 min", muscles:["Agility"]},
      {name:"Trap Bar Jumps", target:"3x5, rest 120", muscles:["Power"]},
      {name:"Box Jumps", target:"3x3, rest 120", muscles:["Power"]},
      {name:"Easy Run (Z2)", target:"15 min", muscles:["Endurance"]}
    ] },
  Sat:{ AM:[], PM:[]},
  Sun:{ AM:[], PM:[]}
};
const plan = store.get("plan", defaultPlan);
const logs = store.get("logs", []);

// Routing
const pages = $$(".page");
const navBtns = $$(".bottom button");
navBtns.forEach(b=> b.addEventListener("click", ()=>{
  navBtns.forEach(x=>x.classList.remove("active"));
  b.classList.add("active");
  const id = b.dataset.page;
  pages.forEach(p=> p.classList.toggle("active", p.id===id));
  if(id==="page-history") renderHistory();
  if(id==="page-plan") renderPlan();
  if(id==="page-charts") renderCharts();
}));

// Workout screen
const wkDay = $("#wkDay"); wkDay.innerHTML = DAYS.map(d=>`<option>${d}</option>`).join("");
const wkSession = $("#wkSession");
const targetMuscles = $("#targetMuscles");
const exerciseList = $("#exerciseList");

function todayDefaults(){
  const d = new Date();
  wkSession.value = (d.getHours()>=14) ? "PM":"AM";
  const dow = d.getDay()===0?6:d.getDay()-1;
  wkDay.selectedIndex = dow;
}
todayDefaults();

function renderWorkout(){
  const D = wkDay.value, S = wkSession.value;
  const items = (plan?.[D]?.[S]) ?? [];
  const muscles = new Set(); items.forEach(x=> (x.muscles||[]).forEach(m=> muscles.add(m)));
  targetMuscles.innerHTML = [...muscles].map(m=> `<div class="chip">${m}</div>`).join("");
  exerciseList.innerHTML = items.map((x,i)=> exerciseCard(D,S,i,x)).join("");
  $$(".card", exerciseList).forEach(card=> wireCard(card));
}
function exerciseCard(day, sess, idx, data){
  const sets = parseSets(data.target)||3, reps = parseReps(data.target)||5, rest=parseRest(data.target)||90;
  const sugg = store.get("suggest:"+data.name, null);
  return `<div class="card" data-day="${day}" data-sess="${sess}" data-idx="${idx}" data-name="${data.name}">
    <div class="title">
      <div><h3>${data.name} <span class="badge">${day} ${sess}</span></h3><div class="target">${data.target||""}</div></div>
      <div><button class="ghost small historyBtn">History</button><button class="ghost small replaceBtn">Replace</button></div>
    </div>
    ${sugg? `<div class="muted">Suggested next: <span class="kbd">${sugg}</span></div>`:""}
    <div class="sets">${Array.from({length:sets}).map((_,s)=> setRowHTML(s+1,reps)).join("")}</div>
    <div class="row"><button class="ghost restBtn">⏱ Rest ${rest}s</button><div class="muted">Tip: quick type + Save</div></div>
  </div>`;
}
function setRowHTML(n,reps){ return `<div class="setRow"><div class="badge">${n}</div><input type="number" class="w" min="0" step="0.5" placeholder="Weight"><input type="number" class="r" min="1" placeholder="Reps" value="${reps}"><input type="number" class="e" min="1" max="10" step="0.5" placeholder="RPE"><button class="primary saveSet">Save</button></div>`; }

function wireCard(card){
  const name = card.dataset.name;
  $(".historyBtn", card).addEventListener("click", ()=> openHistoryModal(name));
  $(".replaceBtn", card).addEventListener("click", ()=> openReplaceModal(card));
  $(".restBtn", card).addEventListener("click", ()=> startRest(parseInt($(".restBtn", card).textContent.replace(/\\D+/g,''))));
  $$(".saveSet", card).forEach(btn=> btn.addEventListener("click", ()=>{
    const row = btn.closest(".setRow");
    const entry = {
      id: crypto.randomUUID(), date: todayISO(), day: $("#wkDay").value, session: $("#wkSession").value,
      exercise: name, set: Number($(".badge", row).textContent), weight: Number($(".w", row).value||0), reps: Number($(".r", row).value||0), rpe: Number($(".e", row).value||0), notes:""
    };
    logs.push(entry); store.set("logs", logs);
    if(entry.weight){ const next = Math.round((entry.weight*1.025)/0.5)*0.5; store.set("suggest:"+name, next); }
    flash(btn, "Saved");
  }));
}
function flash(btn, text){ const s=document.createElement("span"); s.textContent=text; s.style.marginLeft="8px"; s.style.color="var(--accent)"; btn.after(s); setTimeout(()=>s.remove(),1200); }

function parseSets(t){ const m=/(\d+)\s*x/i.exec(t||""); return m?Number(m[1]):null }
function parseReps(t){ const m=/\dx\s*(\d+)/i.exec(t||""); return m?Number(m[1]):null }
function parseRest(t){ const m=/rest\s*(\d+)/i.exec(t||""); return m?Number(m[1]):null }

function todayISO(){ const d=new Date(); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,10); }

$("#finishWorkout").addEventListener("click", ()=> alert("Workout saved. Check History/Charts."));
$("#startRestAll").addEventListener("click", ()=> startRest(90));

// Modal
const modal=$("#modal"), modalBody=$("#modalBody"), modalTitle=$("#modalTitle");
$("#modalClose").addEventListener("click", ()=>{ modal.classList.add("hidden"); modalBody.innerHTML=""; modal.setAttribute("aria-hidden","true"); });
function openModal(title, html){ modalTitle.textContent=title; modalBody.innerHTML=html; modal.classList.remove("hidden"); modal.setAttribute("aria-hidden","false"); }

function openHistoryModal(ex){ const data=logs.filter(x=>x.exercise===ex).sort((a,b)=>a.date<b.date?1:-1).slice(0,50);
  if(!data.length) return openModal(ex, `<p class="muted">No history yet.</p>`);
  openModal(ex+" — History", data.map(x=> `<div class="row" style="border-bottom:1px dashed rgba(255,255,255,.07); padding:.3rem 0"><span><strong>${x.date}</strong> • ${x.session}</span><span class="kbd">${x.weight} x ${x.reps} @ ${x.rpe||"-"}</span></div>`).join(""));
}
function openReplaceModal(card){
  const name=card.dataset.name, alts=exerciseAlternatives(name);
  openModal("Replace "+name, `<div class='chips'>${alts.map(a=> `<button class='ghost altSel'>${a}</button>`).join("")}</div>`);
  $$(".altSel",modalBody).forEach(b=> b.addEventListener("click", ()=>{ const nn=b.textContent; card.dataset.name=nn; $(".title h3",card).innerHTML=`${nn} <span class="badge">${card.dataset.day} ${card.dataset.sess}</span>`; modal.classList.add("hidden"); }));
}
function exerciseAlternatives(name){
  const map = {"Back Squat":["Front Squat","Leg Press","Goblet Squat"],"Bench Press":["Dumbbell Bench","Push-Up","Incline DB Press"],"Deadlift":["Trap Bar Deadlift","Romanian Deadlift","Good Morning"],"Overhead Press":["Dumbbell Shoulder Press","Push Press","Landmine Press"],"Barbell Row":["Chest-Supported Row","Seated Cable Row","Dumbbell Row"]};
  return map[name] || ["Alternative 1","Alternative 2","Alternative 3"];
}

// History
function renderHistory(){
  const f=$("#hFilter").value?.toLowerCase()||"";
  const list=$("#historyList");
  const items=logs.filter(x=> x.exercise.toLowerCase().includes(f)).sort((a,b)=> a.date<b.date?1:-1).slice(0,250);
  list.innerHTML = items.length? items.map(x=> `<div class="card"><div class="row"><strong>${x.exercise}</strong> <span class="badge">${x.date} • ${x.session}</span></div><div class="kbd">${x.weight} x ${x.reps} @ ${x.rpe||"-"}</div></div>`).join("") : `<p class="muted">No entries yet.</p>`;
}
$("#hFilter").addEventListener("input", renderHistory);

// Plan
const plDay=$("#plDay"); plDay.innerHTML=DAYS.map(d=>`<option>${d}</option>`).join("");
const plSession=$("#plSession"); const plName=$("#plName"); const plTarget=$("#plTarget"); const planView=$("#planView");
function renderPlan(){
  let html=""; for(const d of DAYS){ const day=plan[d]||{AM:[],PM:[]};
    html += `<div class="card"><div class="row"><h3>${d}</h3><button class="ghost danger" data-clear="${d}">Clear</button></div><div><strong>AM</strong>${renderPlanList(day.AM,d,"AM")}</div><div style="margin-top:.5rem"><strong>PM</strong>${renderPlanList(day.PM,d,"PM")}</div></div>`;
  }
  planView.innerHTML=html;
  $$("button[data-clear]").forEach(b=> b.addEventListener("click", ()=>{ plan[b.dataset.clear]={AM:[],PM:[]}; store.set("plan",plan); renderPlan(); renderWorkout(); }));
}
function renderPlanList(list,day,session){
  if(!list?.length) return `<p class="muted">—</p>`;
  return `<ul style="list-style:none; padding-left:0">` + list.map((x,i)=> `<li class="row" style="border-bottom:1px dashed rgba(255,255,255,.07); padding:.3rem 0"><span>${x.name} <span class="muted">${x.target||""}</span></span><span><button class="ghost" data-up="${day}|${session}|${i}">↑</button><button class="ghost" data-down="${day}|${session}|${i}">↓</button><button class="ghost danger" data-del="${day}|${session}|${i}">Delete</button></span></li>`).join("") + `</ul>`;
}
$("#addToPlan").addEventListener("click", ()=>{
  const d=plDay.value, s=plSession.value, name=plName.value.trim(), target=plTarget.value.trim();
  if(!name) return alert("Exercise name required");
  plan[d]=plan[d]||{AM:[],PM:[]}; plan[d][s].push({name,target,muscles:[]}); store.set("plan",plan); plName.value=""; plTarget.value=""; renderPlan(); renderWorkout();
});
$("#clearPlan").addEventListener("click", ()=>{ if(confirm("Clear entire plan?")){ for(const d of DAYS) plan[d]={AM:[],PM:[]}; store.set("plan",plan); renderPlan(); renderWorkout(); } });
$("#seedPlan").addEventListener("click", ()=>{ for(const k of Object.keys(defaultPlan)) plan[k]=JSON.parse(JSON.stringify(defaultPlan[k])); store.set("plan",plan); renderPlan(); renderWorkout(); });
planView.addEventListener("click", (e)=>{
  const t=e.target; if(!t.matches("[data-up],[data-down],[data-del]")) return;
  const attr=t.hasAttribute("data-up")?"data-up":t.hasAttribute("data-down")?"data-down":"data-del";
  const [day,session,idxStr]=t.getAttribute(attr).split("|"); const idx=Number(idxStr); const arr=plan[day][session];
  if(attr==="data-del") arr.splice(idx,1);
  if(attr==="data-up" && idx>0) [arr[idx-1],arr[idx]]=[arr[idx],arr[idx-1]];
  if(attr==="data-down" && idx<arr.length-1) [arr[idx+1],arr[idx]]=[arr[idx],arr[idx+1]];
  store.set("plan",plan); renderPlan(); renderWorkout();
});

// Charts
const chartExercise=$("#chartExercise"); const chartCanvas=$("#chartCanvas"); const ctx=chartCanvas.getContext("2d");
function uniqueExercises(){ const names=new Set(); for(const d of DAYS){ for(const s of ["AM","PM"]){ (plan?.[d]?.[s]||[]).forEach(x=> names.add(x.name)); } } logs.forEach(x=> names.add(x.exercise)); return [...names].sort(); }
function refreshChartExerciseOptions(){ chartExercise.innerHTML=uniqueExercises().map(n=>`<option>${n}</option>`).join("") }
function e1rm(w,r){ return (Number(w)||0)*(1+(Number(r)||0)/30); }
function seriesFor(name){ const byDate={}; logs.filter(x=>x.exercise===name).forEach(x=>{ const v=e1rm(x.weight,x.reps); if(!byDate[x.date]||v>byDate[x.date]) byDate[x.date]=v; }); return Object.entries(byDate).sort((a,b)=>a[0]<b[0]?-1:1).map(([date,val])=>({date,val})); }
function drawChart(){
  ctx.clearRect(0,0,chartCanvas.width, chartCanvas.height);
  const pad=40,W=chartCanvas.width,H=chartCanvas.height;
  ctx.strokeStyle="rgba(255,255,255,.2)"; ctx.beginPath(); ctx.moveTo(pad,pad); ctx.lineTo(pad,H-pad); ctx.lineTo(W-pad,H-pad); ctx.stroke();
  const name=chartExercise.value; if(!name) return; const data=seriesFor(name); if(data.length===0){ ctx.fillStyle="#fff"; ctx.fillText("No data yet.", pad+10,H/2); return; }
  const xs=data.map(d=> new Date(d.date).getTime()), ys=data.map(d=> d.val);
  const xMin=Math.min(...xs), xMax=Math.max(...xs), yMin=Math.floor(Math.min(...ys)*0.95), yMax=Math.ceil(Math.max(...ys)*1.05);
  const xS=t=> xMax===xMin? pad+(W-2*pad)/2 : pad+(t-xMin)*(W-2*pad)/(xMax-xMin);
  const yS=v=> yMax===yMin? H/2 : H-pad-(v-yMin)*(H-2*pad)/(yMax-yMin);
  ctx.strokeStyle="#ffffff"; ctx.beginPath(); data.forEach((d,i)=>{ const X=xS(new Date(d.date).getTime()), Y=yS(d.val); if(i===0) ctx.moveTo(X,Y); else ctx.lineTo(X,Y); }); ctx.stroke();
  data.forEach(d=>{ const X=xS(new Date(d.date).getTime()), Y=yS(d.val); ctx.beginPath(); ctx.arc(X,Y,3,0,Math.PI*2); ctx.fillStyle="#ffffff"; ctx.fill(); });
  ctx.fillStyle="rgba(255,255,255,.85)"; ctx.fillText(name+" — est. 1RM", pad, pad-12);
}
chartExercise.addEventListener("change", drawChart);

// Export/Import
$("#exportJSON").addEventListener("click", ()=>{ const data={plan,logs}; const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="quicklift-backup.json"; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),1000); });
$("#importJSON").addEventListener("click", ()=>{ const f=$("#importFile").files?.[0]; if(!f) return alert("Pick a JSON file first"); const r=new FileReader(); r.onload=()=>{ try{ const d=JSON.parse(r.result); if(d.plan) Object.assign(plan,d.plan); if(d.logs){ logs.length=0; logs.push(...d.logs); } store.set("plan",plan); store.set("logs",logs); renderPlan(); renderWorkout(); drawChart(); alert("Import complete ✔"); }catch{ alert("Invalid file"); } }; r.readAsText(f); });

// Rest timer
let restInterval=null, restRemaining=0;
function startRest(sec){ restRemaining=sec||90; if(restInterval) clearInterval(restInterval); const btn=$("#startRestAll"); btn.textContent=`⏱ ${formatTime(restRemaining)}`; restInterval=setInterval(()=>{ restRemaining--; btn.textContent=`⏱ ${formatTime(Math.max(0,restRemaining))}`; if(restRemaining<=0){ clearInterval(restInterval); restInterval=null; navigator.vibrate?.(200); btn.textContent="⏱ Rest 90"; }},1000); }
function formatTime(s){ const m=Math.floor(s/60), r=s%60; return `${String(m).padStart(2,"0")}:${String(r).padStart(2,"0")}`; }

// Install (PWA)
let deferredPrompt=null; window.addEventListener("beforeinstallprompt",(e)=>{ e.preventDefault(); deferredPrompt=e; $("#installBtn").style.display="inline-block"; });
$("#installBtn").addEventListener("click", async ()=>{ if(!deferredPrompt) return; deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt=null; $("#installBtn").style.display="none"; });

// Init
function init(){ renderWorkout(); renderPlan(); refreshChartExerciseOptions(); drawChart(); }
window.addEventListener("load", init);
if("serviceWorker" in navigator){ window.addEventListener("load", ()=> navigator.serviceWorker.register("./service-worker.js")); }
