/* =====================================================================
   nong-presenter.js — "น้องหมุด" พรีเซนต์ผลวิจัยบนหน้าแผนที่ (ฉบับอัปเกรด)
   - ใช้รูปมาสคอต 5 ท่าจาก nong-mood-tour/sprite/
   - เล่นไฟล์เสียง .mp3 จากโฟลเดอร์ audio/
   - แสดงป็อบอัพผลวิจัย (Research Popup) คู่กับการขยับแผนที่และไฮไลต์หมุด
   ===================================================================== */
(function(){
'use strict';
if (typeof housing==='undefined' || typeof map==='undefined' || typeof markers==='undefined' || typeof UNI_GATE==='undefined'){
  console.warn('[น้องหมุด] ไม่พบข้อมูลแผนที่หลัก จึงไม่เริ่มทำงาน'); return;
}

/* ------------------------------------------------------------ ข้อมูลผลวิเคราะห์ */
const RESULTS = {"S":{"all":[{"key":"type","beta":4906.3,"p":0.005},{"key":"roomSize","beta":154.476,"p":0.0379},{"key":"floor","beta":106.663,"p":0.0882},{"key":"aircon","beta":2025.96,"p":0.0295},{"key":"microwave","beta":-1434.84,"p":0.0655},{"key":"water_heater","beta":-1742.14,"p":0.0457},{"key":"stove","beta":1116.31,"p":0.0828},{"key":"Bldg_New","beta":1769.03,"p":0.0881}],"inner":[{"key":"type","beta":8625.15,"p":0.0047}],"outer":[]},"L":{"all":[{"key":"TimeAvg","beta":-171.328,"p":0.009},{"key":"CostAvg","beta":-105.879,"p":0.0006},{"key":"StepsAvg","beta":-1709.26,"p":0.008}],"inner":[{"key":"TimeAvg","beta":-242.888,"p":0.0048},{"key":"CostAvg","beta":-208.805,"p":4.62e-05},{"key":"StepsAvg","beta":-1256.07,"p":0.0444}],"outer":[]},"N":{"all":[{"key":"pool","beta":5118.12,"p":0.0652}],"inner":[],"outer":[{"key":"parking","beta":2087.49,"p":0.0709},{"key":"SecPoints","beta":1527.64,"p":0.0909}]},"SL":{"all":[{"key":"type","beta":3752.11,"p":0.0021},{"key":"roomSize","beta":180.459,"p":0.0055},{"key":"Bldg_New","beta":1380.57,"p":0.095},{"key":"TimeAvg","beta":-80.1128,"p":0.0913},{"key":"CostAvg","beta":-58.6392,"p":0.0464}],"inner":[{"key":"type","beta":4550.96,"p":0.0358},{"key":"roomSize","beta":130.784,"p":0.0324},{"key":"Bldg_New","beta":2242.44,"p":0.0871},{"key":"CostAvg","beta":-111.303,"p":0.025}],"outer":[{"key":"type","beta":3023.98,"p":0.0113}]},"LN":{"all":[{"key":"TimeAvg","beta":-142.614,"p":0.0863},{"key":"WiFi_Free","beta":1478.2,"p":0.0764},{"key":"pool","beta":3357.09,"p":0.0705}],"inner":[],"outer":[]},"SN":{"all":[{"key":"roomSize","beta":222.116,"p":0.002},{"key":"pool","beta":2811.15,"p":0.0456}],"inner":[{"key":"roomSize","beta":197.783,"p":0.0224}],"outer":[]},"SLN":{"all":[{"key":"roomSize","beta":177.156,"p":0.0065},{"key":"WiFi_Free","beta":1457.66,"p":0.0856}],"inner":[{"key":"roomSize","beta":132.567,"p":0.0103},{"key":"Bldg_New","beta":2258.26,"p":0.0238},{"key":"WiFi_Free","beta":3484.22,"p":0.0317}],"outer":[]}};
const AREA_N = { inner:46, outer:32, all:78 };
const CFG = Object.assign({ msPerChar:80, minMs:1800, gap:300, audioDir:'audio' }, window.NM_CONFIG || {});

/* ----------------------------------------------------- รูปมาสคอต 5 ท่าทาง */
const SPRITES = {
  walk:     'nong-mood-tour/sprites/mascot-walk.png',
  cycle:    'nong-mood-tour/sprites/mascot-cycle.png',
  gym:      'nong-mood-tour/sprites/mascot-gym.png',
  pool:     'nong-mood-tour/sprites/mascot-pool.png',
  thinking: 'nong-mood-tour/sprites/mascot-thinking.png'
};
// Preload รูปทั้งหมดล่วงหน้ากันกระพริบเวลาสลับท่า
Object.values(SPRITES).forEach(src => { const img = new Image(); img.src = src; });

/* ------------------------------------------------------------------- CSS */
const css = `
.nm{ position:absolute; inset:0; z-index:700; pointer-events:none; }
.nm > *{ pointer-events:auto; }
.nm-mascot{ position:absolute; left:362px; bottom:54px; width:108px; height:108px; padding:0; border:none; background:none; cursor:pointer; filter:drop-shadow(0 6px 8px rgba(0,0,0,.3)); transition:transform .2s; }
.nm-mascot img{ width:100%; height:100%; object-fit:contain; display:block; pointer-events:none; }
.nm-mascot:hover{ transform:scale(1.08); }
.nm-idle .nm-mascot{ animation:nmBob 4s ease-in-out infinite; }
.nm-talk .nm-mascot{ animation:nmTalk 1.2s ease-in-out infinite alternate; }
@keyframes nmBob{ 0%,100%{ transform:translateY(0); } 50%{ transform:translateY(-4px); } }
@keyframes nmTalk{ from{ transform:translateY(0) rotate(-1.5deg); } to{ transform:translateY(-4px) rotate(1.5deg); } }

.nm-hint{ position:absolute; left:478px; bottom:112px; padding:8px 14px; border-radius:16px; background:#fff; color:var(--emerald-deep); border:2px solid var(--emerald); font-size:12.5px; font-weight:800; line-height:1.4; box-shadow:0 4px 14px rgba(0,0,0,.2); cursor:pointer; animation:nmPop .5s both; }
.nm-hint::before{ content:''; position:absolute; left:-9px; bottom:14px; border:7px solid transparent; border-right-color:var(--emerald); }
@keyframes nmPop{ from{ transform:scale(.6); opacity:0; } to{ transform:scale(1); opacity:1; } }

.nm-bar{ display:none; position:absolute; left:480px; right:24px; bottom:18px; max-width:640px; padding:10px 14px 12px; background:rgba(255,253,249,.97); border:2px solid var(--emerald); border-radius:18px; box-shadow:0 8px 26px rgba(0,0,0,.28); }
.nm-play .nm-bar, .nm-done .nm-bar{ display:block; animation:nmPop .35s both; }
.nm-play .nm-hint, .nm-done .nm-hint{ display:none; }
.nm-dopen .nm-bar{ right:504px; }
.nm-who{ font-size:11px; font-weight:800; color:var(--gold); letter-spacing:.04em; margin-bottom:2px; }
.nm-sub{ font-size:15px; font-weight:700; line-height:1.55; color:var(--ink); min-height:46px; }
.nm-foot{ display:flex; align-items:center; justify-content:space-between; gap:10px; margin-top:8px; }
.nm-prog{ display:flex; gap:4px; flex:1; min-width:0; }
.nm-prog i{ flex:1; height:5px; border-radius:3px; background:#e4dcc5; transition:background .3s; }
.nm-prog i.on{ background:var(--gold); }
.nm-prog i.done{ background:var(--emerald); }
.nm-ctl{ display:flex; gap:4px; }
.nm-ctl button{ width:30px; height:30px; border-radius:50%; border:1px solid var(--line); background:#fff; font-size:13px; cursor:pointer; line-height:1; }
.nm-end{ display:none; gap:8px; margin-top:10px; flex-wrap:wrap; }
.nm-done .nm-end{ display:flex; }
.nm-done .nm-ctl, .nm-done .nm-prog{ display:none; }
.nm-end button{ padding:9px 16px; border-radius:20px; border:none; background:var(--emerald); color:#fff; font-family:inherit; font-size:13px; font-weight:800; cursor:pointer; }
.nm-end button.alt{ background:#fff; color:var(--emerald-deep); border:1.5px solid var(--emerald); }

/* --- ป็อบอัพแสดงผลวิจัยคู่กับแผนที่ --- */
.nm-popup{
  position:absolute; left:365px; top:16px; width:355px; max-width:calc(100vw - 385px);
  background:rgba(255,253,249,.98); border:2px solid #b98b3e; border-radius:16px;
  padding:14px 16px; box-shadow:0 10px 28px rgba(10,53,42,.22);
  color:#1c1a15; z-index:710; pointer-events:auto;
  opacity:0; transform:translateY(-10px) scale(.97);
  transition:opacity .3s ease, transform .3s ease; display:none;
}
.nm-popup.show{ display:block; opacity:1; transform:translateY(0) scale(1); }
.nm-pop-tag{
  display:inline-block; font-size:11px; font-weight:800; letter-spacing:.03em;
  background:#0a352a; color:#f0dfb0; padding:3px 10px; border-radius:12px; margin-bottom:6px;
}
.nm-pop-title{ font-size:15px; font-weight:800; color:#0a352a; line-height:1.4; margin-bottom:6px; }
.nm-pop-big{ font-size:25px; font-weight:800; color:#b98b3e; line-height:1.2; margin:4px 0; }
.nm-pop-big.neg{ color:#c93b2b; }
.nm-pop-sub{ font-size:12.5px; color:#5c5649; line-height:1.55; }
.nm-pop-list{ display:flex; flex-wrap:wrap; gap:6px; margin-top:8px; }
.nm-pop-chip{
  font-size:11.5px; font-weight:700; background:#f5f1e8; border:1px solid #e4dcc5;
  color:#0f4d3a; padding:4px 9px; border-radius:10px;
}
.nm-pop-cmp{ display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:8px; }
.nm-pop-box{ background:#f5f1e8; border:1px solid #e4dcc5; border-radius:10px; padding:8px 10px; }
.nm-pop-box b{ display:block; font-size:11px; color:#8b8371; margin-bottom:2px; }
.nm-pop-box span{ font-size:13px; font-weight:800; color:#0a352a; }

/* --- เอฟเฟกต์หมุดบนแผนที่ --- */
body.nm-playing .map-summary{ display:none !important; }
body.nm-playing .sidebar{ opacity:.45; pointer-events:none; }
body.nm-playing .pp{ pointer-events:none; }
.nm-dim{ opacity:.16 !important; filter:grayscale(1); transition:opacity .45s; }
.nm-glow{ filter:none; }
.nm-glow .pp-body{ transform:scale(1.03); box-shadow:0 0 0 2px rgba(255,211,77,.95), 0 0 8px 1px rgba(255,211,77,.5); animation:nmGlow 1.6s ease-in-out infinite alternate; }
@keyframes nmGlow{ from{ box-shadow:0 0 0 1.5px rgba(255,211,77,.6), 0 0 4px 0px rgba(255,211,77,.25); } to{ box-shadow:0 0 0 2.5px rgba(255,211,77,1), 0 0 10px 2px rgba(255,211,77,.55); } }

@media (max-width:820px){
  .nm-mascot{ left:8px; bottom:164px; width:82px; height:82px; }
  .nm-play .nm-mascot, .nm-done .nm-mascot{ bottom:14px; }
  .nm-hint{ left:96px; bottom:188px; max-width:155px; }
  .nm-bar{ left:10px; right:10px; top:10px; bottom:auto; max-width:none; }
  .nm-dopen .nm-bar{ right:10px; }
  .nm-sub{ font-size:14px; min-height:42px; }
  .nm-popup{ left:10px; right:10px; top:132px; width:auto; max-width:none; padding:11px 13px; }
  .nm-pop-big{ font-size:21px; }
  body.nm-playing .sidebar{ transform:translateY(105%) !important; opacity:1; }
  body.nm-playing .map-legend, body.nm-playing .clear-chip{ display:none !important; }
}
`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

/* ------------------------------------------------------------------- DOM */
const app = document.querySelector('.app');
const root = document.createElement('div');
root.id = 'nm'; root.className = 'nm nm-idle';
root.innerHTML =
  '<button class="nm-mascot" id="nmMascot" type="button" aria-label="กดฟังน้องหมุดสรุปผลวิจัย"><img id="nmImg" alt="น้องหมุด" src="'+SPRITES.walk+'"></button>'
 +'<div class="nm-hint" id="nmHint">กดน้องหมุด<br>ฟังสรุปผลวิจัย 🎧</div>'
 +'<div class="nm-bar" id="nmBar" aria-live="polite">'
 +  '<div class="nm-who">น้องหมุด</div><div class="nm-sub" id="nmSub"></div>'
 +  '<div class="nm-foot"><div class="nm-prog" id="nmProg"></div>'
 +    '<div class="nm-ctl"><button type="button" id="nmPause" aria-label="หยุด/เล่นต่อ">⏸</button><button type="button" id="nmNext" aria-label="ข้ามไปหัวข้อถัดไป">⏭</button><button type="button" id="nmMute" aria-label="เปิด/ปิดเสียง">🔊</button><button type="button" id="nmClose" aria-label="ปิด">✕</button></div></div>'
 +  '<div class="nm-end" id="nmEnd"><button type="button" id="nmCta">📊 ดูตารางผลเต็ม</button><button type="button" class="alt" id="nmAgain">↻ ฟังอีกครั้ง</button><button type="button" class="alt" id="nmQuit">✕ ปิด</button></div>'
 +'</div>';
app.appendChild(root);

const popEl = document.createElement('div');
popEl.id = 'nmPopup';
popEl.className = 'nm-popup';
app.appendChild(popEl);

const $ = id => document.getElementById(id);
const isMobile = () => window.innerWidth <= 820;

/* ----------------------------------------------------- ฟังก์ชันป็อบอัพผลวิจัย */
function showResearchPopup(cfg){
  if(!cfg){ hideResearchPopup(); return; }
  let html = '';
  if(cfg.tag)   html += `<div class="nm-pop-tag">${cfg.tag}</div>`;
  if(cfg.title) html += `<div class="nm-pop-title">${cfg.title}</div>`;
  if(cfg.big)   html += `<div class="nm-pop-big ${cfg.neg?'neg':''}">${cfg.big}</div>`;
  if(cfg.sub)   html += `<div class="nm-pop-sub">${cfg.sub}</div>`;
  if(cfg.chips && cfg.chips.length){
    html += `<div class="nm-pop-list">${cfg.chips.map(c => `<span class="nm-pop-chip">${c}</span>`).join('')}</div>`;
  }
  if(cfg.compare && cfg.compare.length){
    html += `<div class="nm-pop-cmp">${cfg.compare.map(b => `<div class="nm-pop-box"><b>${b.label}</b><span>${b.val}</span></div>`).join('')}</div>`;
  }
  popEl.innerHTML = html;
  popEl.style.display = 'block';
  requestAnimationFrame(() => popEl.classList.add('show'));
}

function hideResearchPopup(){
  popEl.classList.remove('show');
  setTimeout(() => { if(!popEl.classList.contains('show')) popEl.style.display = 'none'; }, 300);
}

/* --------------------------------------------------------- ตัวช่วยคำนวณ */
const num = v => { if(v===undefined||v===null||v==='') return null; const n=parseFloat(String(v).replace(/,/g,'')); return Number.isFinite(n)?n:null; };
const mean = a => a.length ? a.reduce((x,y)=>x+y,0)/a.length : null;
const median = a => { if(!a.length) return null; const s=[...a].sort((x,y)=>x-y), m=s.length>>1; return s.length%2 ? s[m] : (s[m-1]+s[m])/2; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const nameOf = h => h.nameTh || h.name;
const comma = n => Math.round(n).toLocaleString('en-US');

function secScore(str){
  if(!str) return 0;
  return String(str).split(/\s*,\s*/).map(x => x.trim()).filter(x => x && x !== '-' && !/^ไม่มี/.test(x)).length;
}
const M = {
  roomSize: h => num(h.roomSize),
  timeAvg:  h => { const a=[h.travelTimeGo,h.travelTimeBack].map(num).filter(v=>v!==null); return a.length?mean(a):null; },
  costAvg:  h => { const a=[h.travelCostGo,h.travelCostBack].map(num).filter(v=>v!==null); return a.length?mean(a):null; },
  secPoints:h => h.security ? secScore(h.security.building)+secScore(h.security.elevator)+secScore(h.security.room) : null,
  isCondo:  h => h.type === 'คอนโดมิเนียม',
  newBldg:  h => /^ใหม่/.test(h.buildingCondition || ''),
  wifiFree: h => /^ฟรี/.test(h.wifi || ''),
  pool:     h => h.pool === 'มี',
  parking:  h => h.parking === 'มี'
};
const inZone = (h, z) => z==='inner' ? h.distanceKm<=3 : z==='outer' ? (h.distanceKm>3 && h.distanceKm<=6) : h.distanceKm<=6;
const zoneIdx = z => housing.map((h,i)=>i).filter(i => inZone(housing[i], z));

/* ------------------------------------------------------------- กฎไฮไลต์หมุด */
const RULE = {
  room:        (h,c) => { const v=M.roomSize(h); return v!==null && v>=c.med('roomSize'); },
  cheapTravel: (h,c) => { const v=M.costAvg(h);  return v!==null && v<=c.med('costAvg'); },
  condo:       h => M.isCondo(h),
  newOrWifi:   h => M.newBldg(h) || M.wifiFree(h),
  parkSec:     (h,c) => M.parking(h) && (M.secPoints(h)||0) >= c.med('secPoints'),
  pool:        h => M.pool(h),
  wifi:        h => M.wifiFree(h)
};

/* ------------------------------------------------------------- สถานะการเล่น */
const run = { id:0, idx:0 };
let paused=false, speaking=false, interrupted=false, muted=false, curFin=null, resumeRes=null;
let pstate = 'idle', hlSet=null, zoneSet=null, sampleIdx=-1;

function setState(s){
  pstate = s;
  root.classList.remove('nm-idle','nm-play','nm-done');
  root.classList.add('nm-'+s);
  document.body.classList.toggle('nm-playing', s==='play');
}

/* ----------------------------------------------------- เสียงพูด (.mp3 จาก audio/) */
let currentAudio = null;

function cancelSpeech(){
  if(currentAudio){
    try{ currentAudio.pause(); currentAudio.currentTime = 0; }catch(e){}
    currentAudio = null;
  }
  if(curFin) curFin();
}

function speak(audioFile, text){
  cancelSpeech();
  return new Promise(resolve => {
    const est = Math.max(CFG.minMs, text.length * CFG.msPerChar);
    let done = false, tm = null;
    const fin = () => {
      if(done) return;
      done = true;
      speaking = false;
      clearTimeout(tm);
      if(curFin === fin) curFin = null;
      resolve();
    };
    curFin = fin;
    speaking = true;

    if(muted || !audioFile){
      tm = setTimeout(fin, est);
      return;
    }

    const src = `${CFG.audioDir}/${audioFile}`;
    const audio = new Audio(src);
    currentAudio = audio;

    audio.onended = () => {
      if(currentAudio === audio) currentAudio = null;
      fin();
    };
    audio.onerror = () => {
      console.warn('[น้องหมุด] ไม่พบไฟล์เสียง (ใช้เวลาอ่านซับแทน):', src);
      if(currentAudio === audio) currentAudio = null;
      tm = setTimeout(fin, est);
    };

    audio.play().catch(err => {
      console.warn('[น้องหมุด] เล่นเสียงไม่สำเร็จ:', src, err);
      if(currentAudio === audio) currentAudio = null;
      tm = setTimeout(fin, est);
    });
  });
}

/* ----------------------------------------------------------- อนิเมชันน้องหมุด */
function setMood(mood){
  $('nmImg').src = SPRITES[mood] || SPRITES.walk;
}
function startTalk(mood){
  setMood(mood);
  root.classList.add('nm-talk');
}
function stopTalk(){
  root.classList.remove('nm-talk');
}

/* --------------------------------------------------------- ควบคุมแผนที่/หมุด */
function applyHL(){
  housing.forEach((h,i) => {
    const m = markers[i]; if(!m || !m.getElement) return;
    const el = m.getElement(); if(!el) return;
    const glow = !!(hlSet && hlSet.has(i));
    const dim = hlSet ? !glow : (zoneSet ? !zoneSet.has(i) : false);
    el.classList.toggle('nm-glow', glow);
    el.classList.toggle('nm-dim', dim);
    if(m.setZIndexOffset && i!==sampleIdx) m.setZIndexOffset(glow ? 800 : 0);
  });
}
function clearHL(){ hlSet = null; zoneSet = null; applyHL(); }

function fitIdx(idxs){
  const pts = idxs.map(i => [housing[i].lat, housing[i].lng]);
  pts.push([UNI_GATE.lat, UNI_GATE.lng]);
  const size = map.getSize(), mob = isMobile();
  const tl = mob ? [20,180] : [40,40];
  const br = mob ? [20, Math.round(size.y*0.1)+20] : [30,190];
  map.flyToBounds(L.latLngBounds(pts), { paddingTopLeft:tl, paddingBottomRight:br, maxZoom:15, duration:1.2 });
}
function resetFilters(){
  try{
    state.dist = 'all'; state.type = 'all';
    searchInput.value = '';
    document.querySelectorAll('.amenityCheck').forEach(c => { c.checked = false; });
    const a = document.querySelector('input[name="dist"][value="all"]');  if(a) a.checked = true;
    const b = document.querySelector('input[name="type"][value="all"]');  if(b) b.checked = true;
    if(typeof render === 'function') render();
  }catch(e){ console.warn('[น้องหมุด] ล้างตัวกรองไม่สำเร็จ', e); }
}

function openSampleNow(i){
  sampleIdx = i;
  if(window.mapUpgrade && window.mapUpgrade.show) window.mapUpgrade.show(i);
  else if(typeof openDrawer === 'function') openDrawer(i);
  setTimeout(applyHL, 150); setTimeout(applyHL, 1400);
}
function closeSampleNow(){
  if(sampleIdx < 0) return;
  sampleIdx = -1;
  try{ if(typeof closeDrawer === 'function') closeDrawer(); }catch(e){}
  try{ if(window.mapUpgrade && window.mapUpgrade.clear) window.mapUpgrade.clear(); }catch(e){}
  setTimeout(applyHL, 150);
}

/* =====================================================================
   บทพูด ป็อบอัพ และการควบคุมแผนที่ (SCENES) — ใช้ไฟล์เสียง .wav
   ===================================================================== */
const SCENES = [
  // --- ฉากที่ 1: เปิดตัวและกรอบแนวคิด ---
  {
    id: 'intro', zone: 'all',
    lines: [
      {
        audio: 'intro-0.wav', mood: 'walk',
        text: 'สวัสดีค่ะ! น้องหมุดเองค่ะ วันนี้น้องหมุดจะพาทุกคนไปสำรวจที่พักรอบมหาวิทยาลัยศรีนครินทรวิโรฒ ประสานมิตร ผ่านมุมมองทางเศรษฐศาสตร์'
      },
      {
        audio: 'intro-1.wav', mood: 'thinking',
        text: 'เคยสงสัยไหมคะว่า ทำไมที่พักบางแห่งอยู่ใกล้กัน แต่กลับมีค่าเช่าแตกต่างกัน?'
      },
      {
        audio: 'intro-2.wav', mood: 'walk',
        text: 'จากข้อมูลสำรวจทั้งหมด 78 ตัวอย่าง เราแบ่งพื้นที่ศึกษาออกเป็นวงใน รัศมีไม่เกิน 3 กิโลเมตร และวงนอก รัศมีมากกว่า 3 ถึง 6 กิโลเมตร',
        popup: {
          tag: 'พื้นที่ศึกษา (N = 78 แห่ง)',
          title: 'แบ่งกลุ่มระยะทางจาก มศว ประสานมิตร',
          compare: [
            { label: 'วงใน (≤ 3 กม.)', val: '46 ตัวอย่าง' },
            { label: 'วงนอก (> 3 – 6 กม.)', val: '32 ตัวอย่าง' }
          ]
        }
      },
      {
        audio: 'intro-3.wav', mood: 'walk',
        text: 'การศึกษาครั้งนี้ใช้แบบจำลองเฮโดนิก ไพรซิง โดยแบ่งปัจจัยออกเป็น 3 กลุ่ม ได้แก่ กลุ่ม S ลักษณะห้องและอาคาร, กลุ่ม L การเดินทาง และกลุ่ม N สิ่งอำนวยความสะดวกและสภาพแวดล้อม',
        popup: {
          tag: 'Hedonic Pricing Model',
          title: 'ปัจจัยกำหนดค่าเช่า 3 กลุ่มหลัก',
          chips: ['🏢 S: ลักษณะห้องและอาคาร', '🚇 L: การเดินทาง', '🏊 N: สิ่งอำนวยความสะดวก']
        }
      },
      {
        audio: 'intro-4.wav', mood: 'thinking',
        text: 'จากนั้นใช้การถดถอยเชิงเส้นพหุคูณ ด้วยวิธี OLS วิเคราะห์ปัจจัยทั้งแบบแยกกลุ่มและแบบพิจารณาร่วมกัน จำนวน 7 รูปแบบ ใน 3 กลุ่มพื้นที่ รวมเป็น 21 แบบจำลอง',
        popup: {
          tag: 'วิธีวิเคราะห์ทางเศรษฐมิติ (OLS)',
          title: '7 รูปแบบสมการ × 3 กลุ่มพื้นที่',
          big: 'รวม 21 แบบจำลอง',
          sub: 'วิเคราะห์ทั้งแบบแยกกลุ่ม (S, L, N) และแบบพิจารณาร่วมกัน (S+L, S+N, L+N, S+L+N)'
        }
      },
      {
        audio: 'intro-5.wav', mood: 'walk',
        text: 'โดยพิจารณาระดับนัยสำคัญทางสถิติที่ 90, 95 และ 99 เปอร์เซ็นต์ ถ้าพร้อมแล้ว เรามาดูผลการศึกษาจากพื้นที่ทั้งหมดกันก่อนเลยค่ะ!',
        popup: false
      }
    ]
  },

  // --- ฉากที่ 2: พื้นที่ทั้งหมด / วงรวม (ทั้งหมดไม่เกิน 6 กม.) ---
  {
    id: 'all', zone: 'all',
    lines: [
      {
        audio: 'all-0.wav', mood: 'walk',
        text: 'จากข้อมูลทั้งหมด 78 ตัวอย่าง พบตัวแปรที่มีนัยสำคัญครอบคลุมทั้งสามกลุ่มปัจจัย',
        popup: {
          tag: 'พื้นที่ทั้งหมด (N = 78)',
          title: 'ภาพรวมผลการวิเคราะห์วงรวม (≤ 6 กม.)',
          sub: 'พบปัจจัยที่มีนัยสำคัญทางสถิติครบทั้งด้านลักษณะห้อง การเดินทาง และสิ่งอำนวยความสะดวก'
        }
      },
      {
        audio: 'all-1.wav', mood: 'gym',
        hl: RULE.condo,
        text: 'กลุ่ม S พบ 8 ตัวแปร ได้แก่ ประเภทที่พัก ขนาดห้อง ชั้นที่พัก เครื่องปรับอากาศ ไมโครเวฟ เครื่องทำน้ำอุ่น เตาไฟฟ้า และสภาพอาคาร',
        popup: {
          tag: 'พื้นที่ทั้งหมด (N = 78) · กลุ่ม S',
          title: '8 ปัจจัยลักษณะห้องและอาคารที่มีนัยสำคัญ',
          chips: ['🏢 ประเภทที่พัก (+4,906 บ.)', '📐 ขนาดห้อง (+154 บ./ตร.ม.)', '🛗 ชั้นที่พัก', '❄️ แอร์', '🍳 เตาไฟฟ้า', '🏗️ อาคารใหม่', '〰️ ไมโครเวฟ', '🚿 เครื่องทำน้ำอุ่น']
        }
      },
      {
        audio: 'all-2.wav', mood: 'cycle',
        hl: RULE.cheapTravel,
        text: 'กลุ่ม L พบทั้งเวลา ค่าใช้จ่าย และจำนวนขั้นตอนในการเดินทาง มีความสัมพันธ์เชิงลบกับค่าเช่า สะท้อนถึงการ trade off ทางเศรษฐศาสตร์ระหว่างค่าเช่ากับต้นทุนการเดินทาง',
        popup: {
          tag: 'พื้นที่ทั้งหมด (N = 78) · กลุ่ม L',
          title: 'Trade-off: ค่าเช่า vs ต้นทุนการเดินทาง',
          big: '-171 บาท / นาที',
          neg: true,
          sub: 'เดินทางนานขึ้น (-171 บ./นาที) · ค่าเดินทางแพงขึ้น (-106 บ./บาท) · ต่อรถเพิ่ม (-1,709 บ./ช่วง) ค่าเช่าจะต่ำลง'
        }
      },
      {
        audio: 'all-3.wav', mood: 'pool',
        hl: RULE.pool,
        text: 'ส่วนกลุ่ม N พบสระว่ายน้ำและไวไฟฟรีมีนัยสำคัญในบางแบบจำลอง โดยเมื่อวิเคราะห์เฉพาะกลุ่ม N ที่พักที่มีสระว่ายน้ำมีค่าเช่าสูงกว่าประมาณ 5,118 บาทต่อเดือน แต่เมื่อพิจารณาปัจจัยทั้งสามกลุ่มร่วมกัน พบตัวแปรที่มีนัยสำคัญเพียง 2 ตัว ได้แก่ ขนาดห้องและไวไฟฟรี',
        popup: {
          tag: 'พื้นที่ทั้งหมด (N = 78) · กลุ่ม N และสมการรวม',
          title: 'สระว่ายน้ำ (+5,118 บ.) vs สมการรวมทุกปัจจัย',
          big: '+5,118 บาท/เดือน',
          sub: 'เมื่อวิเคราะห์เฉพาะกลุ่ม N แต่เมื่อรวมครบทุกกลุ่ม (S+L+N) จะเหลือเพียง 2 ปัจจัยหลัก:',
          chips: ['📐 ขนาดห้อง (+177 บ./ตร.ม.)', '📶 Wi-Fi ฟรี (+1,458 บ.)']
        }
      }
    ]
  },

  // --- ฉากที่ 3: วงใน (รอเพิ่มคำพูดและไฟล์เสียงจากเพื่อน) ---
  {
    id: 'inner', zone: 'inner',
    lines: [
      {
        audio: 'inner-0.wav', mood: 'walk',
        popup: false,
        text: 'ต่อมาเรามาดูผลการศึกษาในพื้นที่วงใน รัศมีไม่เกิน 3 กิโลเมตร จำนวน 46 ตัวอย่างกันค่ะ (รอใส่สคริปต์และเสียงจากเพื่อน)'
      }
    ]
  },

  // --- ฉากที่ 4: วงนอก (รอเพิ่มคำพูดและไฟล์เสียงจากเพื่อน) ---
  {
    id: 'outer', zone: 'outer',
    lines: [
      {
        audio: 'outer-0.wav', mood: 'thinking',
        popup: false,
        text: 'สำหรับพื้นที่วงนอก รัศมีมากกว่า 3 ถึง 6 กิโลเมตร จำนวน 32 ตัวอย่าง (รอใส่สคริปต์และเสียงจากเพื่อน)'
      }
    ]
  },

  // --- ฉากที่ 5: สรุปปิดท้าย (รอเพิ่มคำพูดและไฟล์เสียงจากเพื่อน) ---
  {
    id: 'wrap', zone: 'all',
    lines: [
      {
        audio: 'wrap-0.wav', mood: 'walk',
        popup: false,
        text: 'สรุปผลภาพรวมทั้งหมด สามารถกดปุ่มด้านล่างเพื่อดูตารางผลวิจัย 21 แบบจำลองฉบับเต็มได้เลยค่ะ'
      }
    ]
  }
];

/* ------------------------------------------------------------ ตัวเล่นฉาก */
function makeCtx(sc){
  const idx = zoneIdx(sc.zone), set = new Set(idx);
  const medCache = {};
  const ctx = {
    zone:sc.zone, idx, sample:null,
    med(k){ if(!(k in medCache)) medCache[k] = median(idx.map(i => M[k](housing[i])).filter(v => v!==null)); return medCache[k]; },
    pickIdx(rule){
      const pool = idx.filter(i => rule(housing[i], ctx));
      return { pool, set:new Set(pool) };
    },
    highlight(rule){
      zoneSet = set;
      hlSet = rule ? ctx.pickIdx(rule).set : null;
      applyHL();
    },
    openSample(nameOrRule){
      let best = -1;
      if(typeof nameOrRule === 'string'){
        best = idx.find(i => nameOf(housing[i]).includes(nameOrRule));
      }
      if(best === undefined || best < 0){
        const pool = hlSet && hlSet.size ? [...hlSet] : idx;
        if(!pool.length) return;
        const med = median(pool.map(i => num(housing[i].rent)).filter(v => v!==null));
        best = pool.slice().sort((a,b) => Math.abs((num(housing[a].rent)||0)-med) - Math.abs((num(housing[b].rent)||0)-med))[0];
      }
      ctx.sample = housing[best];
      openSampleNow(best);
    }
  };
  return ctx;
}

const prog = $('nmProg');
SCENES.forEach(() => prog.appendChild(document.createElement('i')));
function markProgress(i){ [...prog.children].forEach((d,k) => { d.className = k<i ? 'done' : k===i ? 'on' : ''; }); }

async function runScene(sc, id){
  closeSampleNow();
  hideResearchPopup();
  const ctx = makeCtx(sc);
  zoneSet = new Set(ctx.idx);
  hlSet = sc.hl ? ctx.pickIdx(sc.hl).set : null;
  applyHL();
  if(ctx.idx.length) fitIdx(ctx.idx);

  for(let li=0; li<sc.lines.length; li++){
    if(id !== run.id) return;
    const ln = sc.lines[li];
    const spec = (typeof ln === 'object') ? ln : { text:ln };

    // อัปเดตไฮไลต์หมุดเฉพาะบรรทัด (ถ้ามีกำหนด)
    if('hl' in spec) ctx.highlight(spec.hl);
    // อัปเดตป็อบอัพผลวิจัย (ถ้ากำหนด popup: false จะซ่อนป็อบอัพ)
    if('popup' in spec){
      if(spec.popup) showResearchPopup(spec.popup);
      else hideResearchPopup();
    }
    // เปิดการ์ดตัวอย่างที่พัก (ถ้ากำหนด sample: 'ชื่อที่พัก' หรือ true)
    if('sample' in spec){
      if(spec.sample) ctx.openSample(spec.sample);
      else closeSampleNow();
    }
    if(spec.act) await spec.act(ctx);
    if(id !== run.id) return;

    const rawText = spec.text || spec.t || '';
    const text = typeof rawText === 'function' ? rawText(ctx) : rawText;
    const audioFile = spec.audio || `${sc.id}-${li}.mp3`;

    $('nmSub').textContent = text;
    startTalk(spec.mood || 'walk');
    interrupted = false;
    await speak(audioFile, text);
    stopTalk();

    if(id !== run.id) return;
    if(paused){
      await new Promise(r => { resumeRes = r; });
      resumeRes = null;
      if(id !== run.id) return;
      if(interrupted){ li--; continue; }
    }
    await sleep(CFG.gap);
  }
  if(id === run.id) closeSampleNow();
}

async function play(id, from){
  for(let i=from; i<SCENES.length; i++){
    if(id !== run.id) return;
    run.idx = i; markProgress(i);
    await runScene(SCENES[i], id);
  }
  if(id === run.id) finish();
}

function finish(){
  [...prog.children].forEach(d => { d.className = 'done'; });
  stopTalk(); setMood('walk'); closeSampleNow(); hideResearchPopup(); clearHL();
  setState('done');
}

function start(){
  try{ closeSampleNow(); hideResearchPopup(); if(typeof closeDrawer === 'function') closeDrawer(); }catch(e){}
  resetFilters();
  paused = false; $('nmPause').textContent = '⏸';
  setState('play');
  const id = ++run.id;
  play(id, 0);
}
function stop(){
  run.id++; cancelSpeech(); stopTalk(); setMood('walk'); paused = false;
  if(resumeRes) resumeRes();
  closeSampleNow(); hideResearchPopup(); clearHL();
  setState('idle');
}
function next(){
  if(pstate !== 'play') return;
  cancelSpeech(); const id = ++run.id; paused = false; $('nmPause').textContent = '⏸';
  if(resumeRes) resumeRes();
  closeSampleNow(); hideResearchPopup();
  play(id, run.idx+1);
}
function togglePause(){
  if(pstate !== 'play') return;
  if(!paused){ paused = true; interrupted = speaking; cancelSpeech(); stopTalk(); $('nmPause').textContent = '▶'; }
  else { paused = false; $('nmPause').textContent = '⏸'; if(resumeRes) resumeRes(); }
}
function goResults(){
  try{ if(window.parent && window.parent !== window){ window.parent.location.hash = '#results'; return; } }catch(e){}
  location.href = './nong-mood-tour/#results';
}

/* ------------------------------------------------------------------ ปุ่ม */
$('nmMascot').addEventListener('click', () => { if(pstate==='idle') start(); else if(pstate==='play') togglePause(); });
$('nmHint').addEventListener('click', () => { if(pstate==='idle') start(); });
$('nmPause').addEventListener('click', togglePause);
$('nmNext').addEventListener('click', next);
$('nmClose').addEventListener('click', stop);
$('nmQuit').addEventListener('click', stop);
$('nmAgain').addEventListener('click', () => { stop(); start(); });
$('nmCta').addEventListener('click', goResults);
$('nmMute').addEventListener('click', () => { muted = !muted; $('nmMute').textContent = muted ? '🔇' : '🔊'; if(muted) cancelSpeech(); });
$('nmSub').addEventListener('click', togglePause);
window.addEventListener('keydown', e => {
  if(pstate !== 'play') return;
  if(e.key === 'ArrowRight'){ e.stopImmediatePropagation(); next(); }
  else if(e.key === 'ArrowLeft'){ e.stopImmediatePropagation(); }
  else if(e.key === ' '){ e.preventDefault(); togglePause(); }
  else if(e.key === 'Escape'){ stop(); }
}, true);

const drawerEl = $('drawer');
if(drawerEl) new MutationObserver(() => root.classList.toggle('nm-dopen', drawerEl.classList.contains('open'))).observe(drawerEl, { attributes:true, attributeFilter:['class'] });

window.nongPresenter = {
  start, stop, next, togglePause, showResearchPopup, hideResearchPopup, config:CFG, scenes:SCENES, metrics:M, secScore
};
})();
