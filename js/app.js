// ===== EYE ARENA - MAIN JS =====
'use strict';

// ---- STATE ----
const State = {
  currentModule: 'dashboard',
  chatLang: 'en',
  voiceLang: 'en',
  isListening: false,
  visionTest: { round:0, correct:0, wrong:0, active:false, timer:null, timeLeft:60 },
  fatigue: { blinkCount:0, lastBlink:Date.now(), earValues:[], interval:null },
  therapy: { active: null, timers:{}, frames:{} },
  scores: { vision:78, redness:12, dryEye:28, fatigue:32, overall:76 },
  fsExercise: null, fsTimer:null, fsFrame:null, fsRunning:false,
};

// ---- ROUTING ----
function showPage(page) {
  document.getElementById('landingPage').style.display = page==='landing' ? 'block' : 'none';
  document.getElementById('loginPage').style.display = page==='login' ? 'flex' : 'none';
  document.getElementById('dashboardApp').style.display = page==='dashboard' ? 'flex' : 'none';
  if(page==='dashboard') initDashboard();
}

function navigate(mod) {
  document.querySelectorAll('.module').forEach(m=>m.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  const el = document.getElementById('mod-'+mod);
  if(el) el.classList.add('active');
  const nav = document.querySelector(`[data-nav="${mod}"]`);
  if(nav) nav.classList.add('active');
  State.currentModule = mod;
  document.querySelector('.topbar-left').textContent = getModuleTitle(mod);
  if(mod==='livescan') initLiveScan();
  if(mod==='fatigue') initFatigue();
  if(mod==='analysis') initAnalysis();
  if(mod==='report') buildReport();
}

function getModuleTitle(mod) {
  const titles = {dashboard:'Dashboard',livescan:'Live Eye Scan',vision:'Vision Test',
    analysis:'Eye Analysis',fatigue:'Fatigue Monitor',therapy:'Eye Therapy',
    recommendations:'Recommendations',report:'Smart Report'};
  return titles[mod]||'Eye Arena';
}

// ---- DASHBOARD ----
function initDashboard() {
  animateScores();
  if(document.getElementById('dashCam')) startDashCam();
}

function animateScores() {
  animateValue('scoreVision', 0, State.scores.vision, 1200, v=>v+'%');
  animateValue('scoreRedness', 0, State.scores.redness, 1200, v=>v+'%');
  animateValue('scoreDryEye', 0, State.scores.dryEye, 1200, v=>v+'%');
  animateValue('scoreFatigue', 0, State.scores.fatigue, 1200, v=>v+'%');
  animateRing(State.scores.overall);
}

function animateValue(id, from, to, dur, fmt=(v=>v)) {
  const el = document.getElementById(id);
  if(!el) return;
  const start = performance.now();
  const step = ts => {
    const prog = Math.min((ts-start)/dur,1);
    el.textContent = fmt(Math.round(from + (to-from)*easeOut(prog)));
    if(prog<1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function easeOut(t) { return 1-Math.pow(1-t,3); }

function animateRing(score) {
  const circ = 2*Math.PI*68;
  const fill = document.getElementById('ringFill');
  if(!fill) return;
  fill.style.strokeDasharray = circ;
  fill.style.strokeDashoffset = circ;
  setTimeout(()=>{
    fill.style.strokeDashoffset = circ - (circ*score/100);
  }, 200);
  animateValue('ringScore', 0, score, 1500);
}

async function startDashCam() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'}});
    const v = document.getElementById('dashCam');
    if(v){v.srcObject=stream; v.play();}
  } catch(e) { console.log('Camera not available'); }
}

// ---- LIVE SCAN ----
let scanStream=null, scanAnim=null;

async function initLiveScan() {
  const video = document.getElementById('scanVideo');
  const canvas = document.getElementById('scanCanvas');
  if(!video||!canvas) return;
  try {
    scanStream = await navigator.mediaDevices.getUserMedia({video:{width:640,height:480}});
    video.srcObject = scanStream; await video.play();
    const ctx = canvas.getContext('2d');
    canvas.width=640; canvas.height=480;
    drawScanFX(ctx, video, canvas);
  } catch(e) {
    document.getElementById('scanStatus').textContent='Camera access denied. Please allow camera permission.';
  }
}

function drawScanFX(ctx, video, canvas) {
  let frame=0, blinkCount=0, lastBlink=Date.now();
  let earVal = 0.35;
  
  const loop = ()=>{
    ctx.drawImage(video, 0,0, canvas.width, canvas.height);
    frame++;
    // Diagnostic grid
    ctx.strokeStyle='rgba(0,229,255,0.15)'; ctx.lineWidth=1;
    for(let x=0;x<canvas.width;x+=40) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,canvas.height); ctx.stroke(); }
    for(let y=0;y<canvas.height;y+=40) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(canvas.width,y); ctx.stroke(); }
    // Face mesh simulation
    drawFaceMesh(ctx, canvas.width/2, canvas.height/2-20, frame);
    // Eye tracking dots
    const eyeL = {x:canvas.width/2-70, y:canvas.height/2-20};
    const eyeR = {x:canvas.width/2+70, y:canvas.height/2-20};
    drawEyeDot(ctx, eyeL.x+Math.sin(frame*0.05)*8, eyeL.y+Math.cos(frame*0.03)*4);
    drawEyeDot(ctx, eyeR.x+Math.sin(frame*0.05+1)*8, eyeR.y+Math.cos(frame*0.03+1)*4);
    // Simulate metrics
    earVal = 0.3 + 0.08*Math.sin(frame*0.04);
    if(frame%180===0){blinkCount++; document.getElementById('metricBlinks').textContent=blinkCount;}
    document.getElementById('metricEAR').textContent=earVal.toFixed(3);
    document.getElementById('metricFocus').textContent=(85+Math.sin(frame*0.02)*10).toFixed(0)+'%';
    scanAnim = requestAnimationFrame(loop);
  };
  scanAnim = requestAnimationFrame(loop);
}

function drawFaceMesh(ctx, cx, cy, frame) {
  ctx.strokeStyle='rgba(14,165,233,0.5)'; ctx.lineWidth=1.5;
  const pts = getFacePts(cx,cy);
  const connections = [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[0,6],[1,7],[2,8],[3,9],[10,11],[11,12],[12,13],[13,14],[14,15],[15,10]];
  connections.forEach(([a,b])=>{
    if(!pts[a]||!pts[b]) return;
    ctx.beginPath(); ctx.moveTo(pts[a].x,pts[a].y); ctx.lineTo(pts[b].x,pts[b].y); ctx.stroke();
  });
  // Gladiator style frame
  ctx.strokeStyle='rgba(0,229,255,0.4)'; ctx.lineWidth=2;
  ctx.strokeRect(cx-100,cy-130,200,220);
  ctx.strokeStyle='rgba(99,102,241,0.4)';
  ctx.beginPath(); ctx.arc(cx,cy-20,120,0,Math.PI*2); ctx.stroke();
}

function getFacePts(cx,cy) {
  return [
    {x:cx-80,y:cy-100},{x:cx,y:cy-120},{x:cx+80,y:cy-100},
    {x:cx+100,y:cy},{x:cx+80,y:cy+80},{x:cx-80,y:cy+80},
    {x:cx-100,y:cy},{x:cx-40,y:cy-40},{x:cx+40,y:cy-40},
    {x:cx,y:cy+20},{x:cx-50,y:cy-20},{x:cx-30,y:cy-25},
    {x:cx+30,y:cy-25},{x:cx+50,y:cy-20},{x:cx,y:cy-10},{x:cx,y:cy+10}
  ];
}

function drawEyeDot(ctx, x, y) {
  const grad = ctx.createRadialGradient(x,y,0,x,y,12);
  grad.addColorStop(0,'rgba(255,50,50,1)');
  grad.addColorStop(0.5,'rgba(255,50,50,0.4)');
  grad.addColorStop(1,'rgba(255,50,50,0)');
  ctx.fillStyle=grad;
  ctx.beginPath(); ctx.arc(x,y,12,0,Math.PI*2); ctx.fill();
  ctx.fillStyle='#ff3232';
  ctx.beginPath(); ctx.arc(x,y,4,0,Math.PI*2); ctx.fill();
}

function stopScan() {
  if(scanStream){scanStream.getTracks().forEach(t=>t.stop()); scanStream=null;}
  if(scanAnim){cancelAnimationFrame(scanAnim); scanAnim=null;}
}

// ---- VISION TEST ----
const LETTERS = 'EFPTOZL';
const SIZES = [80,64,48,36,28,22];
let vtRound=0, vtCorrect=0, vtWrong=0, vtTarget='', vtTimer=null, vtTimeLeft=60, vtActive=false;

function startVisionTest() {
  vtRound=0; vtCorrect=0; vtWrong=0; vtTimeLeft=60; vtActive=true;
  document.getElementById('vtResult').style.display='none';
  document.getElementById('vtStart').style.display='none';
  document.getElementById('vtStop').style.display='inline-flex';
  nextLetter();
  vtTimer = setInterval(()=>{
    vtTimeLeft--;
    document.getElementById('vtTime').textContent=vtTimeLeft+'s';
    if(vtTimeLeft<=0) endVisionTest();
  },1000);
}

function nextLetter() {
  if(!vtActive) return;
  const size = SIZES[Math.min(Math.floor(vtRound/3), SIZES.length-1)];
  vtTarget = LETTERS[Math.floor(Math.random()*LETTERS.length)];
  document.getElementById('vtLetter').textContent = vtTarget;
  document.getElementById('vtLetter').style.fontSize = size+'px';
  document.getElementById('vtRound').textContent = vtRound+1;
}

function answerLetter(letter, btn) {
  if(!vtActive) return;
  vtRound++;
  if(letter===vtTarget) {
    vtCorrect++; btn.classList.add('correct');
    setTimeout(()=>btn.classList.remove('correct'),500);
  } else {
    vtWrong++; btn.classList.add('wrong');
    setTimeout(()=>btn.classList.remove('wrong'),500);
  }
  document.getElementById('vtCorrect').textContent=vtCorrect;
  document.getElementById('vtWrong').textContent=vtWrong;
  if(vtRound<21) nextLetter(); else endVisionTest();
}

function endVisionTest() {
  vtActive=false;
  clearInterval(vtTimer);
  const acc = vtRound>0 ? Math.round(vtCorrect/vtRound*100) : 0;
  State.scores.vision = acc;
  const msg = acc>=80 ? '🎉 Excellent vision!' : acc>=60 ? '👍 Good vision, minor issues' : '⚠️ Consider an eye checkup';
  document.getElementById('vtAccuracy').textContent=acc+'%';
  document.getElementById('vtMessage').textContent=msg;
  document.getElementById('vtResult').style.display='block';
  document.getElementById('vtStart').style.display='inline-flex';
  document.getElementById('vtStop').style.display='none';
}

function stopVisionTest() { vtActive=false; clearInterval(vtTimer); endVisionTest(); }

// ---- EYE ANALYSIS ----
function initAnalysis() {
  const r = State.scores.redness, d = State.scores.dryEye;
  animateMeter('meterRedness', r, r<20?'#10b981':r<50?'#f59e0b':'#ef4444');
  animateMeter('meterDry', d, d<25?'#10b981':d<55?'#f59e0b':'#ef4444');
  animateMeter('meterStrain', 40, '#f59e0b');
  setStatus('statusRedness', r<20?'Healthy':r<50?'Moderate':'High Risk', r<20?'good':r<50?'moderate':'risk');
  setStatus('statusDry', d<25?'Healthy':d<55?'Moderate':'High Risk', d<25?'good':d<55?'moderate':'risk');
  setStatus('statusStrain', 'Moderate', 'moderate');
}

function animateMeter(id, val, color) {
  const el = document.getElementById(id);
  if(!el) return;
  el.style.background=color; el.style.width='0%';
  setTimeout(()=>el.style.width=val+'%',100);
}

function setStatus(id, text, type) {
  const el = document.getElementById(id);
  if(!el) return;
  el.textContent=text; el.className='health-card-status status-'+type;
}

// ---- FATIGUE MONITOR ----
let fatigueVideo=null, fatigueAnim=null, fatigueScore=32, fatigueFrame=0;

async function initFatigue() {
  const v = document.getElementById('fatigueVideo');
  if(!v) return;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({video:true});
    v.srcObject=stream; await v.play();
    runFatigueMonitor(v);
  } catch(e){}
}

function runFatigueMonitor(v) {
  const updateFatigue = ()=>{
    fatigueFrame++;
    // Simulate EAR and fatigue
    const ear = 0.25+0.12*Math.abs(Math.sin(fatigueFrame*0.03));
    const blinks = Math.floor(fatigueFrame/60);
    fatigueScore = Math.min(100, 20+blinks*3+Math.random()*5);
    document.getElementById('fatigueEAR').textContent = ear.toFixed(3);
    document.getElementById('fatigueBlinks').textContent = blinks;
    document.getElementById('fatigueScore').textContent = fatigueScore.toFixed(0)+'%';
    document.getElementById('fatigueLevel').textContent = fatigueScore<30?'Low':fatigueScore<60?'Moderate':'High';
    const bar = document.getElementById('fatigueBar');
    if(bar){bar.style.width=fatigueScore+'%'; bar.style.background=fatigueScore<30?'#10b981':fatigueScore<60?'#f59e0b':'#ef4444';}
    if(fatigueScore>70) showAlert('⚠️ High fatigue detected! Take a break and blink slowly.');
    fatigueAnim = requestAnimationFrame(updateFatigue);
  };
  fatigueAnim = requestAnimationFrame(updateFatigue);
}

// ---- THERAPY EXERCISES ----
function openFullScreen(exerciseId) {
  State.fsExercise = exerciseId;
  State.fsRunning = false;
  clearFsTimers();
  const ol = document.getElementById('fsOverlay');
  const configs = getExerciseConfig(exerciseId);
  document.getElementById('fsTitle').textContent = configs.title;
  document.getElementById('fsInstruction').textContent = configs.instruction;
  document.getElementById('fsTimerDisplay').textContent = configs.duration+'s';
  ol.className = 'fs-overlay open';
  configs.initFn && configs.initFn();
}

function getExerciseConfig(id) {
  const configs = {
    movingDot:{ title:'Moving Dot Tracking', instruction:'Follow the moving dot with your eyes without moving your head.', duration:30, initFn:initMovingDot },
    focusShift:{ title:'Focus Shift', instruction:'Focus on the highlighted dot each time it lights up. Switch every 2 seconds.', duration:30, initFn:initFocusShift },
    circular:{ title:'Circular Eye Movement', instruction:'Follow the dot in a full circle with your eyes.', duration:30, initFn:initCircular },
    blink:{ title:'Blink Training', instruction:'Blink slowly when the eye icon appears. Good for dry eyes!', duration:60, initFn:initBlinkTraining },
    infinity:{ title:'Infinity Tracking', instruction:'Follow the infinity path smoothly with your eyes. Keep your head still.', duration:40, initFn:initInfinity },
    targetPop:{ title:'Target Pop Game', instruction:'Click the dots as fast as you can! Improves focus and reaction.', duration:60, initFn:initTargetPop },
  };
  return configs[id] || configs.movingDot;
}

function startFsExercise() {
  if(State.fsRunning) return;
  State.fsRunning = true;
  const config = getExerciseConfig(State.fsExercise);
  let timeLeft = config.duration;
  document.getElementById('fsCompletion').style.display='none';
  const timerEl = document.getElementById('fsTimerDisplay');
  State.fsTimer = setInterval(()=>{
    timeLeft--;
    timerEl.textContent = timeLeft+'s';
    if(timeLeft<=0){
      stopFsExercise(true);
    }
  },1000);
  config.initFn && config.initFn(true); // true = running
}

function stopFsExercise(completed=false) {
  State.fsRunning = false;
  clearFsTimers();
  if(State.fsFrame){cancelAnimationFrame(State.fsFrame); State.fsFrame=null;}
  if(completed){
    document.getElementById('fsCompletion').style.display='block';
  }
}

function clearFsTimers() {
  if(State.fsTimer){clearInterval(State.fsTimer); State.fsTimer=null;}
  if(State.fsFrame){cancelAnimationFrame(State.fsFrame); State.fsFrame=null;}
}

function closeFsOverlay() {
  stopFsExercise();
  document.getElementById('fsOverlay').className='fs-overlay';
}

// Exercise: Moving Dot
function initMovingDot(running) {
  const canvas = document.getElementById('fsCanvas');
  const ctx = canvas.getContext('2d');
  canvas.width = canvas.offsetWidth || 900;
  canvas.height = canvas.offsetHeight || 500;
  let t=0;
  const draw = ()=>{
    if(!State.fsRunning && running) return;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#0f172a'; ctx.fillRect(0,0,canvas.width,canvas.height);
    // Grid
    ctx.strokeStyle='rgba(0,229,255,0.05)'; ctx.lineWidth=1;
    for(let x=0;x<canvas.width;x+=60){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,canvas.height);ctx.stroke();}
    for(let y=0;y<canvas.height;y+=60){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(canvas.width,y);ctx.stroke();}
    // Patterns
    const patterns=[
      ()=>({x:(Math.sin(t*0.04)+1)/2*(canvas.width-80)+40, y:canvas.height/2}),
      ()=>({x:(Math.sin(t*0.03)+1)/2*(canvas.width-80)+40, y:(Math.sin(t*0.04+1)+1)/2*(canvas.height-80)+40}),
      ()=>{const a=t*0.04; return {x:canvas.width/2+Math.cos(a)*200, y:canvas.height/2+Math.sin(a)*150};},
    ];
    const pat = patterns[Math.floor(t/200)%3]();
    // Glow
    const grd=ctx.createRadialGradient(pat.x,pat.y,0,pat.x,pat.y,30);
    grd.addColorStop(0,'rgba(0,229,255,0.9)');
    grd.addColorStop(0.4,'rgba(0,229,255,0.3)');
    grd.addColorStop(1,'transparent');
    ctx.fillStyle=grd;
    ctx.beginPath();ctx.arc(pat.x,pat.y,30,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#00e5ff';
    ctx.beginPath();ctx.arc(pat.x,pat.y,8,0,Math.PI*2);ctx.fill();
    t++;
    State.fsFrame = requestAnimationFrame(draw);
  };
  draw();
}

// Exercise: Focus Shift
function initFocusShift(running) {
  const canvas=document.getElementById('fsCanvas');
  const ctx=canvas.getContext('2d');
  canvas.width=canvas.offsetWidth||900; canvas.height=canvas.offsetHeight||500;
  let t=0, active=0;
  const nearDot={x:canvas.width*0.3,y:canvas.height/2,r:20};
  const farDot={x:canvas.width*0.7,y:canvas.height/2,r:10};
  const draw=()=>{
    if(!State.fsRunning&&running)return;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#0f172a';ctx.fillRect(0,0,canvas.width,canvas.height);
    active=Math.floor(t/120)%2;
    [nearDot,farDot].forEach((dot,i)=>{
      const glow=active===i;
      const grd=ctx.createRadialGradient(dot.x,dot.y,0,dot.x,dot.y,dot.r*(glow?3:1.5));
      grd.addColorStop(0,glow?'rgba(0,229,255,1)':'rgba(99,102,241,0.4)');
      grd.addColorStop(1,'transparent');
      ctx.fillStyle=grd;
      ctx.beginPath();ctx.arc(dot.x,dot.y,dot.r*(glow?3:1.5),0,Math.PI*2);ctx.fill();
      ctx.fillStyle=glow?'#00e5ff':'#6366f1';
      ctx.beginPath();ctx.arc(dot.x,dot.y,dot.r,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='rgba(255,255,255,0.9)';
      ctx.font=`${12}px Outfit`;ctx.textAlign='center';
      ctx.fillText(i===0?'NEAR':'FAR',dot.x,dot.y+dot.r*(glow?3:1.5)+20);
    });
    // Line between
    ctx.strokeStyle='rgba(255,255,255,0.1)';ctx.lineWidth=1;ctx.setLineDash([8,8]);
    ctx.beginPath();ctx.moveTo(nearDot.x,nearDot.y);ctx.lineTo(farDot.x,farDot.y);ctx.stroke();
    ctx.setLineDash([]);
    t++;
    State.fsFrame=requestAnimationFrame(draw);
  };
  draw();
}

// Exercise: Circular
function initCircular(running) {
  const canvas=document.getElementById('fsCanvas');
  const ctx=canvas.getContext('2d');
  canvas.width=canvas.offsetWidth||900;canvas.height=canvas.offsetHeight||500;
  let t=0;
  const cx=canvas.width/2,cy=canvas.height/2,r=180;
  const draw=()=>{
    if(!State.fsRunning&&running)return;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#0f172a';ctx.fillRect(0,0,canvas.width,canvas.height);
    // Circle path
    ctx.strokeStyle='rgba(99,102,241,0.2)';ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();
    const angle=t*0.04;
    const dx=cx+Math.cos(angle)*r,dy=cy+Math.sin(angle)*r;
    // Trail
    for(let i=1;i<=8;i++){
      const ta=angle-(i*0.08);
      const tx=cx+Math.cos(ta)*r,ty=cy+Math.sin(ta)*r;
      const alpha=(1-i/8)*0.4;
      ctx.fillStyle=`rgba(0,229,255,${alpha})`;
      ctx.beginPath();ctx.arc(tx,ty,8-i*0.5,0,Math.PI*2);ctx.fill();
    }
    const grd=ctx.createRadialGradient(dx,dy,0,dx,dy,24);
    grd.addColorStop(0,'rgba(0,229,255,1)');grd.addColorStop(1,'transparent');
    ctx.fillStyle=grd;ctx.beginPath();ctx.arc(dx,dy,24,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#00e5ff';ctx.beginPath();ctx.arc(dx,dy,9,0,Math.PI*2);ctx.fill();
    // Center
    ctx.strokeStyle='rgba(99,102,241,0.3)';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(dx,dy);ctx.stroke();
    t++;
    State.fsFrame=requestAnimationFrame(draw);
  };
  draw();
}

// Exercise: Blink Training
function initBlinkTraining(running) {
  const canvas=document.getElementById('fsCanvas');
  const ctx=canvas.getContext('2d');
  canvas.width=canvas.offsetWidth||900;canvas.height=canvas.offsetHeight||500;
  let t=0,blinkCount=0;
  const draw=()=>{
    if(!State.fsRunning&&running)return;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#0f172a';ctx.fillRect(0,0,canvas.width,canvas.height);
    const cx=canvas.width/2,cy=canvas.height/2;
    // Blink animation every 4 seconds (240 frames at 60fps)
    const phase=(t%240)/240;
    const isOpen=phase<0.85;
    if(!isOpen&&phase<0.87&&t>10) { if(t%240===0) blinkCount++; }
    // Eye
    ctx.strokeStyle='#00e5ff';ctx.lineWidth=4;
    const ew=100,eh=isOpen?60:5;
    ctx.beginPath();
    if(isOpen){
      ctx.ellipse(cx,cy,ew,eh,0,0,Math.PI*2);
    } else {
      ctx.moveTo(cx-ew,cy);ctx.lineTo(cx+ew,cy);
    }
    ctx.stroke();
    // Pupil
    if(isOpen){
      const grd=ctx.createRadialGradient(cx,cy,0,cx,cy,30);
      grd.addColorStop(0,'rgba(0,229,255,0.8)');grd.addColorStop(1,'transparent');
      ctx.fillStyle=grd;ctx.beginPath();ctx.arc(cx,cy,30,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#111';ctx.beginPath();ctx.arc(cx,cy,20,0,Math.PI*2);ctx.fill();
    }
    // Instruction
    ctx.fillStyle='rgba(255,255,255,0.7)';ctx.font='20px Outfit';ctx.textAlign='center';
    ctx.fillText(isOpen?'Keep eyes open...':'BLINK NOW!',cx,cy+120);
    ctx.fillStyle='#00e5ff';ctx.font='bold 28px Outfit';
    ctx.fillText('Blinks: '+blinkCount,cx,cy+160);
    t++;
    State.fsFrame=requestAnimationFrame(draw);
  };
  draw();
}

// Exercise: Infinity Tracking
function initInfinity(running) {
  const canvas=document.getElementById('fsCanvas');
  const ctx=canvas.getContext('2d');
  canvas.width=canvas.offsetWidth||900;canvas.height=canvas.offsetHeight||500;
  let t=0;
  const cx=canvas.width/2,cy=canvas.height/2,a=220,b=110;
  const draw=()=>{
    if(!State.fsRunning&&running)return;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#0f172a';ctx.fillRect(0,0,canvas.width,canvas.height);
    // Draw infinity path
    ctx.strokeStyle='rgba(99,102,241,0.2)';ctx.lineWidth=2;
    ctx.beginPath();
    for(let i=0;i<=360;i++){
      const rad=i*Math.PI/180;
      const x=cx+a*Math.sin(rad)/(1+Math.cos(rad)**2);
      const y=cy+b*Math.sin(rad)*Math.cos(rad)/(1+Math.cos(rad)**2);
      i===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
    }
    ctx.stroke();
    // Dot on path
    const angle=t*0.025;
    const dx=cx+a*Math.sin(angle)/(1+Math.cos(angle)**2);
    const dy=cy+b*Math.sin(angle)*Math.cos(angle)/(1+Math.cos(angle)**2);
    // Trail
    for(let i=1;i<=10;i++){
      const ta=angle-(i*0.025);
      const tx=cx+a*Math.sin(ta)/(1+Math.cos(ta)**2);
      const ty=cy+b*Math.sin(ta)*Math.cos(ta)/(1+Math.cos(ta)**2);
      ctx.fillStyle=`rgba(0,229,255,${(1-i/10)*0.5})`;
      ctx.beginPath();ctx.arc(tx,ty,6,0,Math.PI*2);ctx.fill();
    }
    const grd=ctx.createRadialGradient(dx,dy,0,dx,dy,20);
    grd.addColorStop(0,'rgba(0,229,255,1)');grd.addColorStop(1,'transparent');
    ctx.fillStyle=grd;ctx.beginPath();ctx.arc(dx,dy,20,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#00e5ff';ctx.beginPath();ctx.arc(dx,dy,8,0,Math.PI*2);ctx.fill();
    t++;
    State.fsFrame=requestAnimationFrame(draw);
  };
  draw();
}

// Exercise: Target Pop
function initTargetPop(running) {
  const canvas=document.getElementById('fsCanvas');
  const ctx=canvas.getContext('2d');
  canvas.width=canvas.offsetWidth||900;canvas.height=canvas.offsetHeight||500;
  let score=0,dots=[],lastSpawn=0;
  const colors=['#00e5ff','#6366f1','#10b981','#f59e0b','#ef4444'];
  
  const spawnDot=()=>{
    dots.push({
      x:80+Math.random()*(canvas.width-160),
      y:80+Math.random()*(canvas.height-160),
      r:20+Math.random()*15,
      color:colors[Math.floor(Math.random()*colors.length)],
      born:Date.now(),life:1000
    });
  };
  
  const onClick=(e)=>{
    if(!State.fsRunning||!running)return;
    const rect=canvas.getBoundingClientRect();
    const mx=(e.clientX-rect.left)*(canvas.width/rect.width);
    const my=(e.clientY-rect.top)*(canvas.height/rect.height);
    dots=dots.filter(d=>{
      const dist=Math.hypot(mx-d.x,my-d.y);
      if(dist<d.r+10){score++;document.getElementById('fsScore').textContent='Score: '+score;
        // Pop effect
        spawnPop(ctx,d.x,d.y,d.color);
        return false;
      }
      return true;
    });
  };
  canvas.addEventListener('click',onClick);
  canvas.style.cursor='crosshair';
  
  const popEffects=[];
  const spawnPop=(ctx,x,y,color)=>{ popEffects.push({x,y,color,r:0,alpha:1}); };
  
  const draw=()=>{
    if(!State.fsRunning&&running){canvas.removeEventListener('click',onClick);return;}
    const now=Date.now();
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#0f172a';ctx.fillRect(0,0,canvas.width,canvas.height);
    // Spawn
    if(now-lastSpawn>800&&dots.length<5){spawnDot();lastSpawn=now;}
    // Remove expired
    dots=dots.filter(d=>now-d.born<d.life);
    // Draw dots
    dots.forEach(d=>{
      const age=(now-d.born)/d.life;
      const alpha=1-age*0.3;
      const grd=ctx.createRadialGradient(d.x,d.y,0,d.x,d.y,d.r*2);
      grd.addColorStop(0,d.color+'cc');grd.addColorStop(1,'transparent');
      ctx.fillStyle=grd;ctx.beginPath();ctx.arc(d.x,d.y,d.r*2,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=alpha;
      ctx.fillStyle=d.color;ctx.beginPath();ctx.arc(d.x,d.y,d.r,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=1;
      // Timer ring
      ctx.strokeStyle='rgba(255,255,255,0.3)';ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(d.x,d.y,d.r+5,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-age));ctx.stroke();
    });
    // Pop effects
    for(let i=popEffects.length-1;i>=0;i--){
      const p=popEffects[i];
      p.r+=4;p.alpha-=0.08;
      ctx.globalAlpha=p.alpha;
      ctx.strokeStyle=p.color;ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.stroke();
      ctx.globalAlpha=1;
      if(p.alpha<=0)popEffects.splice(i,1);
    }
    // Score
    ctx.fillStyle='rgba(255,255,255,0.9)';ctx.font='bold 24px Outfit';ctx.textAlign='left';
    ctx.fillText('Score: '+score,24,44);
    State.fsFrame=requestAnimationFrame(draw);
  };
  if(running) draw();
  else draw(); // draw static frame
}

// Mini therapy canvas previews
function initTherapyPreviews() {
  ['movingDot','focusShift','circular','blink','infinity','targetPop'].forEach(id=>{
    const canvas = document.getElementById('preview-'+id);
    if(!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width=canvas.offsetWidth||400;
    canvas.height=180;
    drawPreview(ctx, id, canvas.width, canvas.height);
  });
}

function drawPreview(ctx, id, w, h) {
  let t=0;
  const loop=()=>{
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle='#f8faff';ctx.fillRect(0,0,w,h);
    switch(id) {
      case 'movingDot': {
        const x=(Math.sin(t*0.04)+1)/2*(w-40)+20;
        const y=h/2+Math.sin(t*0.06)*30;
        drawGlowDot(ctx,x,y,'#0ea5e9',10); break; }
      case 'focusShift': {
        const a=Math.floor(t/80)%2;
        drawGlowDot(ctx,w*0.3,h/2,a===0?'#00e5ff':'#6366f1',a===0?14:8);
        drawGlowDot(ctx,w*0.7,h/2,a===1?'#00e5ff':'#6366f1',a===1?14:8); break; }
      case 'circular': {
        const cx=w/2,cy=h/2,r=Math.min(w,h)*0.38;
        ctx.strokeStyle='rgba(99,102,241,0.2)';ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();
        const a=t*0.05;
        drawGlowDot(ctx,cx+Math.cos(a)*r,cy+Math.sin(a)*r,'#00e5ff',10); break; }
      case 'blink': {
        const phase=(t%120)/120;
        const open=phase<0.85;
        ctx.strokeStyle='#0ea5e9';ctx.lineWidth=3;
        ctx.beginPath();
        if(open) ctx.ellipse(w/2,h/2,50,open?30:3,0,0,Math.PI*2);
        else {ctx.moveTo(w/2-50,h/2);ctx.lineTo(w/2+50,h/2);}
        ctx.stroke();
        if(open){ctx.fillStyle='#0ea5e9';ctx.beginPath();ctx.arc(w/2,h/2,12,0,Math.PI*2);ctx.fill();}
        break; }
      case 'infinity': {
        const a2=t*0.04,ia=120,ib=50;
        ctx.strokeStyle='rgba(99,102,241,0.2)';ctx.lineWidth=2;
        ctx.beginPath();
        for(let i=0;i<=360;i++){const r2=i*Math.PI/180;const xx=w/2+ia*Math.sin(r2)/(1+Math.cos(r2)**2);const yy=h/2+ib*Math.sin(r2)*Math.cos(r2)/(1+Math.cos(r2)**2);i===0?ctx.moveTo(xx,yy):ctx.lineTo(xx,yy);}
        ctx.stroke();
        drawGlowDot(ctx,w/2+ia*Math.sin(a2)/(1+Math.cos(a2)**2),h/2+ib*Math.sin(a2)*Math.cos(a2)/(1+Math.cos(a2)**2),'#00e5ff',10); break; }
      case 'targetPop': {
        if(t%60===0||t===1){
          if(!ctx._dots)ctx._dots=[];
          ctx._dots.push({x:30+Math.random()*(w-60),y:20+Math.random()*(h-40),r:14,born:t});
        }
        if(ctx._dots) ctx._dots=ctx._dots.filter(d=>t-d.born<90);
        (ctx._dots||[]).forEach(d=>drawGlowDot(ctx,d.x,d.y,'#6366f1',d.r)); break; }
    }
    t++;
    requestAnimationFrame(loop);
  };
  loop();
}

function drawGlowDot(ctx, x, y, color, r) {
  const grd=ctx.createRadialGradient(x,y,0,x,y,r*2.5);
  grd.addColorStop(0,color+'99');grd.addColorStop(1,'transparent');
  ctx.fillStyle=grd;ctx.beginPath();ctx.arc(x,y,r*2.5,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
}

// ---- FATIGUE ALERT ----
function showAlert(msg) {
  const a=document.getElementById('alertBanner');
  if(!a||a.classList.contains('show'))return;
  document.getElementById('alertMsg').textContent=msg;
  a.classList.add('show');
  setTimeout(()=>a.classList.remove('show'),5000);
}

// ---- AI VOICE ASSISTANT ----
let recognition=null;
function toggleVoice() {
  const btn=document.getElementById('micBtn');
  if(State.isListening){
    recognition&&recognition.stop();
    State.isListening=false;
    btn.classList.remove('active');
    btn.textContent='🎤 Voice';
    return;
  }
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){ speak('Sorry, speech recognition is not supported in this browser.'); return; }
  recognition=new SR();
  recognition.lang=State.voiceLang==='te'?'te-IN':'en-US';
  recognition.continuous=true;
  recognition.interimResults=false;
  recognition.onresult=e=>{
    const transcript=e.results[e.results.length-1][0].transcript.toLowerCase();
    handleVoiceCommand(transcript);
  };
  recognition.onerror=()=>{State.isListening=false;btn.classList.remove('active');btn.textContent='🎤 Voice';};
  recognition.start();
  State.isListening=true;
  btn.classList.add('active');
  btn.textContent='🔴 Listening';
  speak('Voice assistant activated. Say start scan, open vision test, or start exercise.');
}

function handleVoiceCommand(cmd) {
  const responses={
    'start scan':()=>{navigate('livescan');speak('Opening live eye scan.');},
    'live scan':()=>{navigate('livescan');speak('Opening live eye scan.');},
    'vision test':()=>{navigate('vision');speak('Opening vision test.');},
    'open vision':()=>{navigate('vision');speak('Opening vision test.');},
    'eye therapy':()=>{navigate('therapy');speak('Opening eye therapy exercises.');},
    'start exercise':()=>{navigate('therapy');speak('Opening therapy. Choose an exercise to begin.');},
    'dashboard':()=>{navigate('dashboard');speak('Going to dashboard.');},
    'fatigue':()=>{navigate('fatigue');speak('Opening fatigue monitor.');},
    'report':()=>{navigate('report');speak('Opening your health report.');},
    'analysis':()=>{navigate('analysis');speak('Opening eye analysis.');},
    'hello':()=>{speak('Hello! I am your eye health assistant. How can I help you?');},
    'help':()=>{speak('You can say: start scan, vision test, eye therapy, fatigue monitor, or report.'); },
  };
  let handled=false;
  Object.entries(responses).forEach(([key,fn])=>{ if(cmd.includes(key)){fn();handled=true;} });
  if(!handled) speak('Command not recognized. Try: start scan, vision test, or eye therapy.');
  addChatMsg(cmd,'user');
}

function speak(text) {
  window.speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(text);
  u.lang=State.voiceLang==='te'?'te-IN':'en-US';
  u.rate=0.95; u.pitch=1;
  window.speechSynthesis.speak(u);
  addChatMsg('🤖 '+text,'bot');
}

// ---- CHATBOT ----
const BOT_RESPONSES={
  'eye strain':['Eye strain occurs from prolonged screen use. Follow the 20-20-20 rule: every 20 mins, look 20 feet away for 20 seconds.','Reduce screen brightness, increase font size, and use night mode to reduce eye strain.'],
  'dry eyes':['Dry eyes can be relieved by blinking frequently, using artificial tears, and staying hydrated.','Use a humidifier and take breaks from screens every 30 minutes to prevent dry eyes.'],
  'redness':['Eye redness can be caused by allergies, dryness, or fatigue. Avoid rubbing your eyes and use cold compresses.','Persistent redness may indicate irritation or infection. Consult an eye specialist if it persists.'],
  'exercise':['Regular eye exercises improve muscle strength and focus. Try the 20-20-20 rule and circular eye movements.','Eye therapy exercises like infinity tracking and blink training can reduce fatigue and improve coordination.'],
  'vision':['Clear vision depends on regular checkups. Screen glare and poor lighting can affect clarity temporarily.','Maintain a proper distance from screens (50-70cm) and ensure good lighting to preserve vision health.'],
  'headache':['Frequent headaches may be related to eye strain. Adjust your screen, reduce glare, and take regular breaks.'],
  'default':['I can help with questions about eye strain, dry eyes, redness, and exercises. What would you like to know?','Please ask me about eye health topics like vision care, exercises, or symptoms.'],
};

function toggleChatbot() {
  const panel=document.getElementById('chatPanel');
  panel.classList.toggle('open');
}

function sendChatMessage() {
  const input=document.getElementById('chatInput');
  const msg=input.value.trim();
  if(!msg)return;
  addChatMsg(msg,'user');
  input.value='';
  setTimeout(()=>{
    const reply=getBotReply(msg.toLowerCase());
    addChatMsg(reply,'bot');
  },600);
}

function getBotReply(msg) {
  for(const [key,replies] of Object.entries(BOT_RESPONSES)){
    if(key!=='default'&&msg.includes(key)){
      return replies[Math.floor(Math.random()*replies.length)];
    }
  }
  return BOT_RESPONSES.default[Math.floor(Math.random()*BOT_RESPONSES.default.length)];
}

function addChatMsg(text, type) {
  const msgs=document.getElementById('chatMessages');
  if(!msgs)return;
  const div=document.createElement('div');
  div.className='chat-msg '+type;
  div.textContent=text;
  msgs.appendChild(div);
  msgs.scrollTop=msgs.scrollHeight;
}

// ---- SMART REPORT ----
function buildReport() {
  document.getElementById('rVision').textContent=State.scores.vision+'%';
  document.getElementById('rRedness').textContent=State.scores.redness+'%';
  document.getElementById('rDryEye').textContent=State.scores.dryEye+'%';
  document.getElementById('rFatigue').textContent=State.scores.fatigue+'%';
  document.getElementById('rOverall').textContent=State.scores.overall+'/100';
  const d=new Date();
  document.getElementById('rDate').textContent=d.toLocaleDateString('en-IN',{year:'numeric',month:'long',day:'numeric'});
}

function downloadReport() {
  // Simple HTML-based print report
  const content=`
    <html><head><title>Eye Arena Health Report</title>
    <style>body{font-family:Arial;padding:40px;color:#0f172a}h1{color:#0ea5e9}table{width:100%;border-collapse:collapse}td,th{padding:12px;border:1px solid #e2e8f0}th{background:#f0f7ff}.footer{margin-top:30px;font-size:12px;color:#64748b}</style>
    </head><body>
    <h1>👁 Eye Arena – Health Report</h1>
    <p>Generated: ${new Date().toLocaleString()}</p>
    <table>
      <tr><th>Metric</th><th>Value</th><th>Status</th></tr>
      <tr><td>Vision Score</td><td>${State.scores.vision}%</td><td>${State.scores.vision>=70?'Good':'Needs Attention'}</td></tr>
      <tr><td>Eye Redness</td><td>${State.scores.redness}%</td><td>${State.scores.redness<20?'Healthy':'Moderate'}</td></tr>
      <tr><td>Dry Eye Risk</td><td>${State.scores.dryEye}%</td><td>${State.scores.dryEye<30?'Low Risk':'Moderate Risk'}</td></tr>
      <tr><td>Fatigue Level</td><td>${State.scores.fatigue}%</td><td>${State.scores.fatigue<40?'Low':'Moderate'}</td></tr>
      <tr><td>Overall Health Score</td><td>${State.scores.overall}/100</td><td>${State.scores.overall>=70?'Good':'Needs Attention'}</td></tr>
    </table>
    <p class="footer">⚠️ This is a preliminary screening tool, not a medical diagnosis. Consult an eye care professional for accurate diagnosis.</p>
    </body></html>`;
  const blob=new Blob([content],{type:'text/html'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download='eye-arena-report.html';a.click();
  URL.revokeObjectURL(url);
}

// ---- RECOMMENDATIONS ----
function buildRecommendations() {
  const recs=[
    {icon:'⏱️',title:'20-20-20 Rule',desc:'Every 20 minutes, look at something 20 feet away for 20 seconds. Reduces eye strain significantly.',priority:'High Priority',color:'#ef4444'},
    {icon:'💧',title:'Stay Hydrated',desc:'Drink at least 8 glasses of water daily. Dehydration contributes to dry eyes and blurred vision.',priority:'Daily Habit',color:'#0ea5e9'},
    {icon:'😊',title:'Blink Frequently',desc:'Blink 15-20 times per minute. When using screens, we blink less which causes dry eyes.',priority:'Important',color:'#f59e0b'},
    {icon:'🌙',title:'Reduce Blue Light',desc:'Enable night mode after sunset. Blue light disrupts sleep patterns and strains eyes.',priority:'Recommended',color:'#6366f1'},
    {icon:'🌿',title:'Take Breaks',desc:'Follow the 20-20-20 rule and step away from screens for 5 minutes every hour.',priority:'Regular',color:'#10b981'},
    {icon:'🥗',title:'Eye-Healthy Diet',desc:'Include leafy greens, carrots, and fish rich in Omega-3. Nutrients support long-term eye health.',priority:'Lifestyle',color:'#0ea5e9'},
    {icon:'😴',title:'Quality Sleep',desc:'Get 7-9 hours of sleep. Your eyes recover and regenerate during deep sleep cycles.',priority:'Essential',color:'#6366f1'},
    {icon:'👁️',title:'Regular Eye Exams',desc:'Get a comprehensive eye exam every 1-2 years, even without symptoms.',priority:'Annual',color:'#10b981'},
  ];
  const container=document.getElementById('recsContainer');
  if(!container)return;
  container.innerHTML=recs.map(r=>`
    <div class="rec-card" style="border-left-color:${r.color}">
      <div class="rec-icon">${r.icon}</div>
      <div>
        <div class="rec-title">${r.title}</div>
        <div class="rec-desc">${r.desc}</div>
        <div class="rec-priority" style="background:${r.color}22;color:${r.color}">${r.priority}</div>
      </div>
    </div>`).join('');
}

// ---- AUTH ----
function doLogin() {
  const user=document.getElementById('loginUser').value;
  const pass=document.getElementById('loginPass').value;
  if(!user||!pass){alert('Please enter credentials.');return;}
  showPage('dashboard');
}

function doSignup() {
  const user=document.getElementById('signupUser').value;
  const pass=document.getElementById('signupPass').value;
  if(!user||!pass){alert('Please fill all fields.');return;}
  alert('Account created! Please sign in.');
  switchTab('signin');
}

function switchTab(tab) {
  document.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));
  document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
  document.getElementById('formSignin').style.display=tab==='signin'?'block':'none';
  document.getElementById('formSignup').style.display=tab==='signup'?'block':'none';
}

// ---- INIT ----
document.addEventListener('DOMContentLoaded',()=>{
  showPage('landing');
  
  // Nav items
  document.querySelectorAll('.nav-item').forEach(item=>{
    item.addEventListener('click',()=>{
      const mod=item.dataset.nav;
      if(mod) navigate(mod);
    });
  });

  // Chat input enter
  const chatInput=document.getElementById('chatInput');
  if(chatInput) chatInput.addEventListener('keydown',e=>{ if(e.key==='Enter') sendChatMessage(); });

  // Init therapy previews after DOM ready
  setTimeout(initTherapyPreviews, 300);

  // Initial chat message
  setTimeout(()=>{
    addChatMsg('👋 Hi! I\'m your Eye Health Assistant. Ask me anything about eye care, strain, or exercises!','bot');
  }, 1000);

  // Build recommendations
  buildRecommendations();
  
  // Tab switching
  document.querySelectorAll('.tab-btn').forEach(btn=>{
    btn.addEventListener('click',()=>switchTab(btn.dataset.tab));
  });

  // Lang change for voice
  const langSel=document.getElementById('langSelect');
  if(langSel) langSel.addEventListener('change',e=>{ State.voiceLang=e.target.value; });
  
  // Chatbot lang toggle
  window.toggleChatLang=()=>{
    State.chatLang=State.chatLang==='en'?'te':'en';
    document.getElementById('chatLangBtn').textContent=State.chatLang==='en'?'తెలుగు':'English';
    addChatMsg(State.chatLang==='en'?'Switched to English':'తెలుగుకు మారారు','bot');
  };
});
