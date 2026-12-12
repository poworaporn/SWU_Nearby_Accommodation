/* =====================================================================
   nong-presenter.js — "น้องหมุด" พรีเซนต์ผลวิจัยบนหน้าแผนที่ (ฉบับสมบูรณ์ทุกหน้าจอ)
   - ใช้ id: 'outro' (outro-0.wav ถึง outro-2.wav) สำหรับฉากสรุปปิดท้าย
   - Desktop: การ์ดมุมซ้ายบน (left: 24px; top: 68px;) ไม่โดนบัง + แอนิเมชันเด้งใหม่ทุกท่อน
   - iPad: กันกล่องซับไม่ให้ทะลุใต้การ์ดด้านขวา (.nm-dopen .nm-bar { right: 48vw; })
   - iPad/Desktop: ซ่อนน้องหมุดชั่วคราวตอนเปิดแถบ "รายการที่พัก" (.nm-sopen)
   - Mobile: ย่อการ์ดที่พักเหลือ 44vh + ซ่อนน้องหมุด/ป็อบอัพชั่วคราวตอนเปิดการ์ด
   - outer-4: สั่งซูมออกให้เห็นกลุ่มวงนอกทั้งหมด (32 ตัวอย่าง)
   - ป้องกันการเปิดที่พักตัวอย่างซ้ำกัน (usedSamples)
   - ปรับคำศัพท์เป็นมาตรฐาน (Wi-Fi ฟรี, ความใหม่ของอาคาร, แบบจำลองกลุ่ม S และ L)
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
  walk:     { url:'nong-mood-tour/sprites/mascot-walk.png',     sheet:true  },
  cycle:    { url:'nong-mood-tour/sprites/mascot-cycle.png',    sheet:false },
  gym:      { url:'nong-mood-tour/sprites/mascot-gym.png',      sheet:false },
  pool:     { url:'nong-mood-tour/sprites/mascot-pool.png',     sheet:false },
  thinking: { url:'nong-mood-tour/sprites/mascot-thinking.png', sheet:false }
};
Object.values(SPRITES).forEach(s => { const img = new Image(); img.src = s.url; });

/* ------------------------------------------------------------------- CSS */
const css = `
.nm{ position:absolute; inset:0; z-index:700; pointer-events:none; }
.nm > *{ pointer-events:auto; }
.nm-mascot{ position:absolute; left:362px; bottom:54px; width:108px; height:108px; padding:0; border:none; background:none; cursor:pointer; filter:drop-shadow(0 6px 8px rgba(0,0,0,.3)); transition:transform .2s; }
.nm-mascot-spr{ width:100%; height:100%; display:block; pointer-events:none; background-repeat:no-repeat; background-position:center; background-size:contain; }
.nm-mascot-spr.is-sheet{ background-position:0 0; background-size:200% 200%; }
.nm-mascot:hover{ transform:scale(1.08); }
.nm-idle .nm-mascot{ animation:nmBob 4s ease-in-out infinite; }
.nm-talk .nm-mascot{ animation:nmTalk 1.2s ease-in-out infinite alternate; }
@keyframes nmBob{ 0%,100%{ transform:translateY(0); } 50%{ transform:translateY(-4px); } }
@keyframes nmTalk{ from{ transform:translateY(0) rotate(-1.5deg); } to{ transform:translateY(-4px) rotate(1.5deg); } }

.nm-hint{ position:absolute; left:478px; bottom:112px; padding:8px 14px; border-radius:16px; background:#fff; color:var(--emerald-deep); border:2px solid var(--emerald); font-size:12.5px; font-weight:800; line-height:1.4; box-shadow:0 4px 14px rgba(0,0,0,.2); cursor:pointer; animation:nmPop .5s both; }
.nm-hint::before{ content:''; position:absolute; left:-9px; bottom:14px; border:7px solid transparent; border-right-color:var(--emerald); }
@keyframes nmPop{ from{ transform:scale(.6); opacity:0; } to{ transform:scale(1); opacity:1; } }

/* ตอนเปิดแถบ "รายการที่พัก" (และยังไม่ได้กดเล่นทัวร์) ให้ซ่อนน้องหมุดไม่ให้บังรายการ */
.nm-sopen.nm-idle .nm-mascot,
.nm-sopen.nm-idle .nm-hint {
  display: none !important;
}

/* --- แถบซับไตเติล + ปุ่มเลือกหัวข้อ + ปุ่มย้อน/ข้าม (Desktop) --- */
.nm-bar{ display:none; position:absolute; left:480px; right:24px; bottom:18px; max-width:660px; padding:11px 15px 12px; background:rgba(255,253,249,.98); border:2px solid var(--emerald); border-radius:18px; box-shadow:0 8px 26px rgba(0,0,0,.28); z-index:720; }
.nm-play .nm-bar, .nm-done .nm-bar{ display:block; animation:nmPop .35s both; }
.nm-play .nm-hint, .nm-done .nm-hint{ display:none; }
.nm-dopen .nm-bar{ right:504px; }

.nm-chapters{ display:flex; gap:5px; flex-wrap:wrap; margin-bottom:8px; padding-bottom:8px; border-bottom:1px solid #ede6d3; }
.nm-chap-btn{
  padding:4px 10px; border-radius:12px; border:1px solid #dfd6be; background:#f7f3e8;
  color:#5c5649; font-family:inherit; font-size:11.5px; font-weight:700; cursor:pointer;
  transition:all .2s ease; line-height:1.3;
}
.nm-chap-btn:hover{ border-color:var(--emerald); color:var(--emerald-deep); background:#eef5f2; }
.nm-chap-btn.done{ background:#e7f2ee; color:#0f4d3a; border-color:#b7d5ca; }
.nm-chap-btn.on{ background:var(--emerald-deep, #0a352a); color:#f5df9e; border-color:var(--emerald-deep, #0a352a); font-weight:800; box-shadow:0 2px 6px rgba(10,53,42,.22); }

.nm-head{ display:flex; align-items:center; justify-content:space-between; margin-bottom:3px; }
.nm-who{ font-size:11.5px; font-weight:800; color:var(--gold); letter-spacing:.03em; }
.nm-step-cnt{ font-size:11px; font-weight:700; color:#8b8371; }
.nm-sub{ font-size:14.5px; font-weight:700; line-height:1.55; color:var(--ink); min-height:45px; cursor:pointer; }

.nm-foot{ display:flex; align-items:center; justify-content:space-between; gap:10px; margin-top:9px; }
.nm-line-prog{ display:flex; gap:3px; flex:1; min-width:0; }
.nm-line-prog i{ flex:1; height:4px; border-radius:2px; background:#e4dcc5; transition:background .25s; }
.nm-line-prog i.on{ background:var(--gold); }
.nm-line-prog i.done{ background:var(--emerald); }

.nm-ctl{ display:flex; align-items:center; gap:5px; }
.nm-ctl button{
  height:30px; min-width:30px; padding:0 9px; border-radius:15px; border:1px solid #dfd6be;
  background:#fff; color:#1c1a15; font-family:inherit; font-size:12px; font-weight:700;
  cursor:pointer; line-height:1; display:inline-flex; align-items:center; justify-content:center; gap:3px;
  transition:all .15s;
}
.nm-ctl button:hover{ background:#f5f1e8; border-color:var(--emerald); }
.nm-ctl button.primary{ background:var(--emerald); color:#fff; border-color:var(--emerald); }
.nm-ctl button.primary:hover{ opacity:.9; }

.nm-end{ display:none; gap:8px; margin-top:10px; flex-wrap:wrap; }
.nm-done .nm-end{ display:flex; }
.nm-done .nm-ctl, .nm-done .nm-line-prog{ display:none; }
.nm-end button{ padding:9px 16px; border-radius:20px; border:none; background:var(--emerald); color:#fff; font-family:inherit; font-size:13px; font-weight:800; cursor:pointer; }
.nm-end button.alt{ background:#fff; color:var(--emerald-deep); border:1.5px solid var(--emerald); }

/* --- ป็อบอัพดีไซน์อัปเกรด (Desktop: ชิดซ้ายบน ไม่โดนบัง + เด้งใหม่ทุกท่อน) --- */
.nm-popup{
  position:absolute; left:24px; top:68px; width:340px; max-width:calc(100vw - 48px);
  background:rgba(10,53,42,.95); backdrop-filter:blur(10px);
  border:1.5px solid #d4af63; border-left:5px solid #d4af63; border-radius:16px;
  padding:14px 16px; box-shadow:0 12px 32px rgba(0,0,0,.32);
  color:#fffdf9; z-index:715; pointer-events:auto;
  display:none; opacity:0;
}
.nm-popup.show{
  display:block;
  animation:nmCardIn .42s cubic-bezier(.16,1,.3,1) forwards;
}
.nm-popup.hide{
  display:block;
  animation:nmCardOut .22s ease-in forwards;
}
@keyframes nmCardIn{
  from{ opacity:0; transform:translateY(14px) scale(.96); }
  to  { opacity:1; transform:translateY(0) scale(1); }
}
@keyframes nmCardOut{
  from{ opacity:1; transform:translateY(0) scale(1); }
  to  { opacity:0; transform:translateY(-8px) scale(.98); }
}

.nm-popup.theme-neg{ border-left-color:#ff7b6b; }
.nm-popup.theme-compare{ width:380px; border-left-color:#6ed4b0; }
.nm-pop-grid{ display:grid; gap:6px; margin-top:8px; }
.nm-pop-row{
  background:rgba(255,255,255,.08); border-radius:8px; padding:6px 10px;
  font-size:12px; display:flex; justify-content:space-between; gap:8px;
}
.nm-pop-row b{ color:#ffd66b; white-space:nowrap; }

.nm-pop-tag{
  display:inline-block; font-size:10.5px; font-weight:800; letter-spacing:.03em;
  background:rgba(212,175,99,.22); color:#f5df9e; border:1px solid rgba(212,175,99,.45);
  padding:2px 9px; border-radius:10px; margin-bottom:5px;
}
.nm-pop-title{ font-size:13.5px; font-weight:700; color:#e6ece9; line-height:1.35; }
.nm-pop-big{ font-size:23px; font-weight:800; color:#ffd66b; line-height:1.2; margin:3px 0; }
.nm-pop-big.neg{ color:#ff8a7a; }
.nm-pop-sub{ font-size:12px; color:#c8d6d0; line-height:1.45; margin-top:2px; }
.nm-pop-sample{
  margin-top:8px; padding-top:7px; border-top:1px solid rgba(255,255,255,.15);
  font-size:11.5px; color:#f5df9e; font-weight:700; display:flex; align-items:center; gap:5px;
}

/* --- เอฟเฟกต์หมุดบนแผนที่ --- */
body.nm-playing .map-summary{ display:none !important; }
body.nm-playing .sidebar{ opacity:.45; pointer-events:none; }
body.nm-playing .pp{ pointer-events:none; }
.nm-dim{ opacity:.16 !important; filter:grayscale(1); transition:opacity .45s; }
.nm-glow{ filter:none; }
.nm-glow .pp-body{ transform:scale(1.03); box-shadow:0 0 0 2px rgba(255,211,77,.95), 0 0 8px 1px rgba(255,211,77,.5); animation:nmGlow 1.6s ease-in-out infinite alternate; }
@keyframes nmGlow{ from{ box-shadow:0 0 0 1.5px rgba(255,211,77,.6), 0 0 4px 0px rgba(255,211,77,.25); } to{ box-shadow:0 0 0 2.5px rgba(255,211,77,1), 0 0 10px 2px rgba(255,211,77,.55); } }

/* --- ปรับการแสดงผลสำหรับ iPad (641px – 1180px) --- */
@media (max-width:1180px) and (min-width:641px){
  .nm-mascot{ left:14px; bottom:158px; width:86px; height:86px; }
  .nm-play .nm-mascot, .nm-done .nm-mascot{ bottom:14px; }
  .nm-hint{ left:106px; bottom:182px; max-width:165px; }

  .nm-bar{ left:108px; right:16px; bottom:14px; top:auto; max-width:none; padding:10px 13px; z-index:740; }
  .nm-dopen .nm-bar{ left:108px; right:48vw; bottom:14px; padding:9px 11px; }
  .nm-dopen .nm-chapters{ flex-wrap:nowrap; overflow-x:auto; scrollbar-width:none; }
  .nm-dopen .nm-chap-btn{ white-space:nowrap; font-size:10.5px; padding:3px 8px; }
  .nm-dopen .nm-sub{ font-size:13px; line-height:1.45; }

  .nm-popup, .nm-dopen .nm-popup{
    left:16px; right:auto; top:64px; bottom:auto; width:300px; max-width:44vw; padding:10px 13px;
  }
}

/* --- จอมือถือ (≤ 640px) --- */
@media (max-width:640px){
  .nm-mascot{ left:8px !important; bottom:164px !important; width:70px !important; height:70px !important; z-index:760; }
  .nm-play .nm-mascot, .nm-done .nm-mascot{ bottom:10px !important; }
  .nm-dopen .nm-mascot, .nm-dopen .nm-popup{ display:none !important; }

  .nm-hint{ left:90px !important; bottom:186px !important; max-width:155px; }

  .nm-bar, .nm-dopen .nm-bar{
    left:8px !important; right:8px !important; top:52px !important; bottom:auto !important;
    max-width:none !important; padding:7px 9px; z-index:750;
  }
  .nm-chapters{ flex-wrap:nowrap; overflow-x:auto; gap:4px; margin-bottom:4px; padding-bottom:4px; scrollbar-width:none; }
  .nm-chap-btn{ white-space:nowrap; font-size:10px; padding:2px 7px; }
  .nm-sub{ font-size:12px; line-height:1.4; min-height:32px; }
  .nm-foot{ margin-top:5px; }
  .nm-ctl button{ height:26px; min-width:26px; padding:0 7px; font-size:11px; }
  .nm-ctl button span.lbl{ display:none; }

  body.nm-playing .drawer.open{ max-height:44vh !important; overflow-y:auto !important; }

  .nm-popup{
    left:84px !important; right:8px !important; top:auto !important; bottom:10px !important;
    height:auto !important; width:auto !important; max-width:none !important;
    padding:8px 11px; z-index:745;
  }
  .nm-pop-tag{ font-size:9.5px; padding:1px 7px; margin-bottom:3px; }
  .nm-pop-title{ font-size:11.5px; }
  .nm-pop-big{ font-size:17px; margin:2px 0; }
  .nm-pop-sub{ font-size:10.5px; line-height:1.35; }
  .nm-pop-sample{ margin-top:4px; padding-top:4px; font-size:10px; }

  body.nm-playing .sidebar{ transform:translateY(105%) !important; opacity:1; }
  body.nm-playing .map-legend, body.nm-playing .clear-chip{ display:none !important; }
}

/* --- แก้ปัญหาบนคอมพิวเตอร์: ตอนเปิดการ์ดที่พักด้านขวา ไม่ให้กล่องซับตกขอบซ้าย --- */
@media (min-width:1181px){
  .nm-dopen .nm-mascot{
    left: 16px !important;
    bottom: 18px !important;
    width: 96px !important;
    height: 96px !important;
  }
  .nm-dopen .nm-bar{
    left: 122px !important;
    right: 500px !important;
    bottom: 18px !important;
    max-width: none !important;
    width: auto !important;
  }
  .nm-dopen .nm-popup{
    left: 20px !important;
    top: 68px !important;
    max-width: calc(100vw - 540px) !important;
  }
}
`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

/* ------------------------------------------------------------------- DOM */
const app = document.querySelector('.app');
const root = document.createElement('div');
root.id = 'nm'; root.className = 'nm nm-idle';
root.innerHTML =
  '<button class="nm-mascot" id="nmMascot" type="button" aria-label="กดฟังน้องหมุดสรุปผลวิจัย"><span class="nm-mascot-spr is-sheet" id="nmImg" style="background-image:url(\''+SPRITES.walk.url+'\')"></span></button>'
 +'<div class="nm-hint" id="nmHint">กดน้องหมุด<br>ฟังสรุปผลวิจัย 🎧</div>'
 +'<div class="nm-bar" id="nmBar" aria-live="polite">'
 +  '<div class="nm-chapters" id="nmChapters"></div>'
 +  '<div class="nm-head"><span class="nm-who">น้องหมุด</span><span class="nm-step-cnt" id="nmStepCnt"></span></div>'
 +  '<div class="nm-sub" id="nmSub" title="คลิกเพื่อหยุด/เล่นต่อ"></div>'
 +  '<div class="nm-foot"><div class="nm-line-prog" id="nmLineProg"></div>'
 +    '<div class="nm-ctl">'
 +      '<button type="button" id="nmPrev" aria-label="ย้อนกลับประโยคก่อนหน้า" title="ย้อนกลับ (ลูกศรซ้าย)">⏮ <span class="lbl">ย้อน</span></button>'
 +      '<button type="button" id="nmPause" class="primary" aria-label="หยุด/เล่นต่อ" title="หยุด/เล่นต่อ (Space)">⏸</button>'
 +      '<button type="button" id="nmNext" aria-label="ข้ามไปประโยคถัดไป" title="ถัดไป (ลูกศรขวา)"><span class="lbl">ถัดไป</span> ⏭</button>'
 +      '<button type="button" id="nmMute" aria-label="เปิด/ปิดเสียง" title="เปิด/ปิดเสียง">🔊</button>'
 +      '<button type="button" id="nmClose" aria-label="ปิด" title="ปิด (Esc)">✕</button>'
 +    '</div></div>'
 +  '<div class="nm-end" id="nmEnd"><button type="button" id="nmCta">📊 ดูตารางผลเต็ม</button><button type="button" class="alt" id="nmAgain">↻ ฟังอีกครั้ง</button><button type="button" class="alt" id="nmQuit">✕ ปิด</button></div>'
 +'</div>';
app.appendChild(root);

const popEl = document.createElement('div');
popEl.id = 'nmPopup';
popEl.className = 'nm-popup';
app.appendChild(popEl);

const $ = id => document.getElementById(id);
const isMobile = () => window.innerWidth <= 1180;

/* ----------------------------------------------------- ฟังก์ชันป็อบอัพผลวิจัย (แอนิเมชันเด้งใหม่ทุกท่อน) */
function showResearchPopup(cfg){
  if(!cfg){ hideResearchPopup(); return; }
  popEl.classList.remove('show', 'hide', 'theme-neg', 'theme-compare');
  if(cfg.neg || cfg.theme === 'neg') popEl.classList.add('theme-neg');
  if(cfg.theme === 'compare') popEl.classList.add('theme-compare');

  let html = '';
  if(cfg.tag)   html += `<div class="nm-pop-tag">${cfg.tag}</div>`;
  if(cfg.title) html += `<div class="nm-pop-title">${cfg.title}</div>`;
  if(cfg.big)   html += `<div class="nm-pop-big ${cfg.neg?'neg':''}">${cfg.big}</div>`;
  if(cfg.sub)   html += `<div class="nm-pop-sub">${cfg.sub}</div>`;
  if(cfg.rows && cfg.rows.length){
    html += '<div class="nm-pop-grid">' + cfg.rows.map(r =>
      `<div class="nm-pop-row"><b>${r[0]}</b><span>${r[1]}</span></div>`
    ).join('') + '</div>';
  }
  if(cfg.sample) html += `<div class="nm-pop-sample">📍 ตัวอย่างบนแผนที่: ${cfg.sample}</div>`;

  popEl.innerHTML = html;
  popEl.style.display = 'block';
  void popEl.offsetWidth;
  popEl.classList.add('show');
}

function hideResearchPopup(){
  if(!popEl.classList.contains('show')) return;
  popEl.classList.remove('show');
  popEl.classList.add('hide');
  setTimeout(() => {
    if(popEl.classList.contains('hide')){
      popEl.classList.remove('hide');
      popEl.style.display = 'none';
    }
  }, 240);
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

/* =====================================================================
   บทพูด การเปิดที่พักตัวอย่าง และป็อบอัพดีไซน์หลากหลาย (SCENES — ครบ 5 ฉาก)
   ===================================================================== */
const SCENES = [
  {
    id: 'intro', label: '1. เกริ่นนำ', zone: 'all',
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
          theme: 'compare',
          tag: 'พื้นที่ศึกษา N = 78 แห่ง',
          title: 'การแบ่งขอบเขตพื้นที่รอบ มศว ประสานมิตร',
          rows: [
            ['วงใน (≤ 3 กม.)', '46 ตัวอย่าง'],
            ['วงนอก (> 3 – 6 กม.)', '32 ตัวอย่าง']
          ]
        }
      },
      {
        audio: 'intro-3.wav', mood: 'walk',
        text: 'การศึกษาครั้งนี้ใช้แบบจำลองเฮโดนิก ไพรซิง โดยแบ่งปัจจัยออกเป็น 3 กลุ่ม ได้แก่ กลุ่ม S ลักษณะห้องและอาคาร, กลุ่ม L การเดินทาง และกลุ่ม N สิ่งอำนวยความสะดวกและสภาพแวดล้อม',
        popup: {
          theme: 'compare',
          tag: 'Hedonic Pricing Model',
          title: 'ปัจจัย 3 กลุ่มหลักที่ใช้ในการวิเคราะห์',
          rows: [
            ['กลุ่ม S', 'ลักษณะห้องและอาคาร'],
            ['กลุ่ม L', 'ระยะเวลาและค่าเดินทาง'],
            ['กลุ่ม N', 'สิ่งอำนวยความสะดวกและความปลอดภัย']
          ]
        }
      },
      {
        audio: 'intro-4.wav', mood: 'thinking',
        text: 'จากนั้นใช้การถดถอยเชิงเส้นพหุคูณ ด้วยวิธี OLS วิเคราะห์ปัจจัยทั้งแบบแยกกลุ่มและแบบพิจารณาร่วมกัน จำนวน 7 รูปแบบ ใน 3 กลุ่มพื้นที่ รวมเป็น 21 แบบจำลอง',
        popup: {
          tag: 'วิธีวิเคราะห์ทางเศรษฐมิติ',
          big: 'OLS 21 แบบจำลอง',
          sub: '7 รูปแบบสมการ × 3 กลุ่มพื้นที่ (วงใน, วงนอก และภาพรวม)'
        }
      },
      {
        audio: 'intro-5.wav', mood: 'walk',
        text: 'โดยพิจารณาระดับนัยสำคัญทางสถิติที่ 90, 95 และ 99 เปอร์เซ็นต์ ถ้าพร้อมแล้ว เรามาดูผลการศึกษาจากพื้นที่ทั้งหมดกันก่อนเลยค่ะ!',
        popup: false
      }
    ]
  },

  {
    id: 'all', label: '2. ภาพรวม (≤6 กม.)', zone: 'all',
    lines: [
      {
        audio: 'all-0.wav', mood: 'walk',
        text: 'จากข้อมูลทั้งหมด 78 ตัวอย่าง พบตัวแปรที่มีนัยสำคัญครอบคลุมทั้งสามกลุ่มปัจจัย',
        popup: {
          tag: 'ภาพรวมทั้งหมด (N = 78)',
          big: 'พบปัจจัยครบ S, L, N',
          sub: 'กำลังไฮไลต์กลุ่มที่พักตัวอย่างในแต่ละปัจจัยบนแผนที่'
        }
      },
      {
        audio: 'all-1.wav', mood: 'gym',
        hl: RULE.condo,
        sample: true,
        text: 'กลุ่ม S พบ 8 ตัวแปร ได้แก่ ประเภทที่พัก ขนาดห้อง ชั้นที่พัก เครื่องปรับอากาศ ไมโครเวฟ เครื่องทำน้ำอุ่น เตาไฟฟ้า และความใหม่ของอาคาร',
        popup: {
          tag: 'ภาพรวม (N = 78) · กลุ่ม S',
          title: 'ประเภทที่พักและขนาดห้องส่งผลชัดเจน',
          big: '+4,906 บ./เดือน',
          sub: 'คอนโดมิเนียมสูงกว่าอพาร์ตเมนต์ · ขนาดห้อง +154 บ./ตร.ม.',
          sample: true
        }
      },
      {
        audio: 'all-2.wav', mood: 'cycle',
        hl: RULE.cheapTravel,
        sample: true,
        text: 'กลุ่ม L พบทั้งเวลา ค่าใช้จ่าย และจำนวนขั้นตอนในการเดินทาง มีความสัมพันธ์เชิงลบกับค่าเช่า สะท้อนถึงการ trade off ทางเศรษฐศาสตร์ระหว่างค่าเช่ากับต้นทุนการเดินทาง',
        popup: {
          theme: 'neg',
          tag: 'ภาพรวม (N = 78) · กลุ่ม L',
          title: 'Trade-off: ค่าเช่า vs ต้นทุนการเดินทาง',
          big: '-171 บ./นาที',
          neg: true,
          sub: 'เดินทางนาน/แพงขึ้น หรือต่อรถเพิ่ม ค่าเช่าจะต่ำลง',
          sample: true
        }
      },
      {
        audio: 'all-3.wav', mood: 'pool',
        hl: RULE.pool,
        sample: true,
        text: 'ส่วนกลุ่ม N พบสระว่ายน้ำและ Wi-Fi ฟรีมีนัยสำคัญในบางแบบจำลอง โดยเมื่อวิเคราะห์เฉพาะกลุ่ม N ที่พักที่มีสระว่ายน้ำมีค่าเช่าสูงกว่าประมาณ 5,118 บาทต่อเดือน แต่เมื่อพิจารณาปัจจัยทั้งสามกลุ่มร่วมกัน พบตัวแปรที่มีนัยสำคัญเพียง 2 ตัว ได้แก่ ขนาดห้องและ Wi-Fi ฟรี',
        popup: {
          tag: 'ภาพรวม (N = 78) · กลุ่ม N และสมการรวม',
          title: 'มีสระว่ายน้ำ (เฉพาะกลุ่ม N)',
          big: '+5,118 บ./เดือน',
          sub: 'เมื่อรวมทุกกลุ่ม (S, L, N) เหลือเพียง ขนาดห้อง และ Wi-Fi ฟรี',
          sample: true
        }
      }
    ]
  },

  {
    id: 'inner', label: '3. วงใน (≤3 กม.)', zone: 'inner',
    lines: [
      {
        audio: 'inner-0.wav', mood: 'walk',
        text: 'แล้วถ้าเราแยกพิจารณาตามพื้นที่ ผลการศึกษาจะยังเหมือนเดิมหรือไม่? น้องหมุดจะพาทุกคนซูมเข้าไปดูพื้นที่วงในกันค่ะ!',
        popup: {
          tag: 'พื้นที่วงใน (≤ 3 กม.)',
          big: 'N = 46 ตัวอย่าง',
          sub: 'กำลังซูมเข้าสู่พื้นที่รัศมีไม่เกิน 3 กม. รอบ มศว ประสานมิตร'
        }
      },
      {
        audio: 'inner-1.wav', mood: 'gym',
        hl: RULE.room,
        text: 'ตอนนี้เราอยู่ในพื้นที่วงใน รัศมีไม่เกิน 3 กิโลเมตร ซึ่งมีข้อมูลทั้งหมด 46 ตัวอย่าง กลุ่ม S พบตัวแปรที่มีนัยสำคัญ ได้แก่ ประเภทที่พัก ขนาดห้อง และความใหม่ของอาคาร',
        popup: {
          tag: 'วงใน (N = 46) · กลุ่ม S',
          title: '3 ปัจจัยหลักด้านห้องและอาคาร',
          big: 'ประเภท · ขนาด · ความใหม่',
          sub: 'ไฮไลต์ที่พักวงในที่มีขนาดห้องใหญ่กว่าค่ากลาง'
        }
      },
      {
        audio: 'inner-2.wav', mood: 'gym',
        hl: RULE.condo,
        sample: true,
        text: 'โดยเมื่อวิเคราะห์เฉพาะกลุ่ม S คอนโดมิเนียมมีค่าเช่าสูงกว่าอพาร์ตเมนต์ประมาณ 8,625 บาทต่อเดือน',
        popup: {
          tag: 'วงใน (N = 46) · กลุ่ม S',
          title: 'คอนโดมิเนียม vs อพาร์ตเมนต์',
          big: '+8,625 บ./เดือน',
          sub: 'ส่วนต่างค่าเช่าคอนโดสูงกว่าอพาร์ตเมนต์อย่างชัดเจนในโซนใกล้ มศว',
          sample: true
        }
      },
      {
        audio: 'inner-3.wav', mood: 'cycle',
        hl: RULE.cheapTravel,
        sample: true,
        text: 'กลุ่ม L พบทั้งเวลา ค่าใช้จ่าย และจำนวนขั้นตอนในการเดินทาง มีความสัมพันธ์เชิงลบกับค่าเช่า โดยเวลาและค่าใช้จ่ายมีนัยสำคัญที่ระดับ 99 เปอร์เซ็นต์ ส่วนจำนวนขั้นตอนมีนัยสำคัญที่ระดับ 95 เปอร์เซ็นต์',
        popup: {
          theme: 'neg',
          tag: 'วงใน (N = 46) · กลุ่ม L',
          title: 'ต้นทุนการเดินทาง (นัยสำคัญ 99%)',
          big: '-243 บ./นาที',
          neg: true,
          sub: 'เวลา (-243 บ./นาที) และค่าเดินทาง (-209 บ./บาท) มีนัยสำคัญ 99%',
          sample: true
        }
      },
      {
        audio: 'inner-4.wav', mood: 'thinking',
        hl: RULE.wifi,
        text: 'สำหรับกลุ่ม N ไม่พบตัวแปรที่มีนัยสำคัญเมื่อวิเคราะห์แยกกลุ่ม แต่พบ Wi-Fi ฟรีเมื่อพิจารณาปัจจัยทั้งสามกลุ่มร่วมกัน',
        popup: {
          tag: 'วงใน (N = 46) · กลุ่ม N และสมการรวม',
          title: 'Wi-Fi ฟรีส่งผลในสมการรวม (S, L, N)',
          big: '+3,484 บ./เดือน',
          sub: 'เมื่อวิเคราะห์เฉพาะกลุ่ม N ไม่พบตัวแปร แต่เด่นชัดเมื่อรวมทุกปัจจัย'
        }
      },
      {
        audio: 'inner-5.wav', mood: 'walk',
        hl: RULE.newOrWifi,
        sample: true,
        text: 'โดยสรุป แบบจำลองที่พิจารณาทั้งสามกลุ่มร่วมกันในพื้นที่วงใน พบตัวแปรที่มีนัยสำคัญ 3 ตัว ได้แก่ ขนาดห้อง ความใหม่ของอาคาร และ Wi-Fi ฟรี จะเห็นว่า ค่าเช่าที่พักใกล้มหาวิทยาลัยไม่ได้สัมพันธ์กับความสะดวกในการเดินทางเพียงอย่างเดียว',
        popup: {
          theme: 'compare',
          tag: 'สรุปวงใน (N = 46) · สมการรวมทุกกลุ่ม',
          title: '3 ปัจจัยสำคัญในพื้นที่ใกล้มหาวิทยาลัย',
          rows: [
            ['ขนาดห้อง', '+133 บ./ตร.ม.'],
            ['ความใหม่ของอาคาร', '+2,258 บ./เดือน'],
            ['Wi-Fi ฟรี', '+3,484 บ./เดือน']
          ],
          sample: true
        }
      }
    ]
  },

  {
    id: 'outer', label: '4. วงนอก (3-6 กม.)', zone: 'outer',
    lines: [
      {
        audio: 'outer-0.wav', mood: 'walk',
        text: 'แล้วพื้นที่วงนอกล่ะ จะเป็นอย่างไร? ตามน้องหมุดมากันเลยค่ะ!',
        popup: {
          tag: 'พื้นที่วงนอก (> 3 – 6 กม.)',
          big: 'N = 32 ตัวอย่าง',
          sub: 'กำลังขยับมุมมองแผนที่ออกไปสำรวจพื้นที่รอบนอก'
        }
      },
      {
        audio: 'outer-1.wav', mood: 'thinking',
        text: 'ขยับออกมาที่พื้นที่วงนอก รัศมีมากกว่า 3 ถึง 6 กิโลเมตร ซึ่งมีข้อมูลทั้งหมด 32 ตัวอย่าง',
        popup: {
          tag: 'พื้นที่วงนอก (> 3 – 6 กม.)',
          big: 'N = 32 ตัวอย่าง',
          sub: 'กลุ่มที่พักในระยะเดินทาง 3 ถึง 6 กิโลเมตรจาก มศว ประสานมิตร'
        }
      },
      {
        audio: 'outer-2.wav', mood: 'gym',
        hl: RULE.condo,
        sample: true,
        text: 'กลุ่ม S พบว่าประเภทที่พักมีนัยสำคัญเมื่อวิเคราะห์ร่วมกับการเดินทาง โดยคอนโดมิเนียมมีค่าเช่าสูงกว่าอพาร์ตเมนต์ประมาณ 3,024 บาทต่อเดือน',
        popup: {
          tag: 'วงนอก (N = 32) · แบบจำลองกลุ่ม S และ L',
          title: 'คอนโดมิเนียม vs อพาร์ตเมนต์ (วงนอก)',
          big: '+3,024 บ./เดือน',
          sub: 'คอนโดสูงกว่าอพาร์ตเมนต์ เมื่อวิเคราะห์ร่วมกับปัจจัยการเดินทาง',
          sample: true
        }
      },
      {
        audio: 'outer-3.wav', mood: 'thinking',
        hl: RULE.parkSec,
        sample: true,
        text: 'ส่วนกลุ่ม L ไม่พบตัวแปรที่มีนัยสำคัญทางสถิติ แต่สำหรับกลุ่ม N พบตัวแปรที่มีนัยสำคัญที่ระดับ 90 เปอร์เซ็นต์ จำนวน 2 ตัว ได้แก่ ที่จอดรถและคะแนนความปลอดภัย โดยที่พักที่มีที่จอดรถ มีค่าเช่าสูงกว่าประมาณ 2,087 บาทต่อเดือน ส่วนคะแนนความปลอดภัยก็มีความสัมพันธ์เชิงบวกกับค่าเช่าเช่นกัน',
        popup: {
          theme: 'compare',
          tag: 'วงนอก (N = 32) · กลุ่ม N (นัยสำคัญ 90%)',
          title: 'ปัจจัยที่มีผลในพื้นที่รอบนอก',
          rows: [
            ['ที่จอดรถ', '+2,087 บ./เดือน'],
            ['คะแนนความปลอดภัย', '+1,528 บ./จุด']
          ],
          sample: true
        }
      },
      {
        audio: 'outer-4.wav', mood: 'thinking',
        hl: null,
        sample: false,
        act: ctx => fitIdx(ctx.idx),
        text: 'อย่างไรก็ตาม เมื่อพิจารณาปัจจัยทั้งสามกลุ่มร่วมกัน ไม่พบตัวแปรที่มีนัยสำคัญทางสถิติ ซึ่งไม่ได้หมายความว่าปัจจัยเหล่านี้ไม่มีความสัมพันธ์กับค่าเช่า แต่ข้อมูลที่มีอยู่ยังไม่สามารถยืนยันความสัมพันธ์ได้อย่างชัดเจนค่ะ',
        popup: {
          tag: 'สรุปวงนอก (N = 32) · สมการรวมทุกกลุ่ม',
          title: 'สมการรวมทุกปัจจัย (S, L, N)',
          big: 'ไม่พบตัวแปรที่มีนัยสำคัญ',
          sub: 'อาจเกิดจากจำนวนตัวอย่างที่จำกัด (32 แห่ง) และความหลากหลายของพื้นที่'
        }
      }
    ]
  },

  {
    id: 'outro', label: '5. สรุป', zone: 'all',
    lines: [
      {
        audio: 'outro-0.wav', mood: 'thinking',
        sample: false,
        text: 'จากผลการศึกษาทั้งหมด 21 แบบจำลอง เราจะเห็นว่าตัวแปรที่มีนัยสำคัญมีรูปแบบแตกต่างกันในแต่ละพื้นที่ เมื่อพิจารณาปัจจัยทั้งสามกลุ่มร่วมกัน พื้นที่วงในพบขนาดห้อง ความใหม่ของอาคาร และ Wi-Fi ฟรี พื้นที่วงนอกไม่พบตัวแปรที่มีนัยสำคัญ ส่วนภาพรวมพบขนาดห้องและ Wi-Fi ฟรี',
        popup: {
          theme: 'compare',
          tag: 'เปรียบเทียบสมการรวมทุกกลุ่ม (S, L, N)',
          title: 'ปัจจัยกำหนดค่าเช่าแตกต่างกันตามพื้นที่',
          rows: [
            ['วงใน (≤ 3 กม.)', 'ขนาดห้อง · ความใหม่ของอาคาร · Wi-Fi ฟรี'],
            ['วงนอก (3–6 กม.)', 'ไม่พบตัวแปรที่มีนัยสำคัญทางสถิติ'],
            ['ภาพรวม (≤ 6 กม.)', 'ขนาดห้อง · Wi-Fi ฟรี']
          ]
        }
      },
      {
        audio: 'outro-1.wav', mood: 'walk',
        hl: RULE.newOrWifi,
        text: 'ข้อค้นพบสำคัญคือ ขนาดห้องและ Wi-Fi ฟรี เป็นตัวแปรที่พบความสัมพันธ์กับค่าเช่าทั้งในภาพรวมและพื้นที่วงใน ผลการศึกษาจึงสะท้อนว่า ค่าเช่าที่พักไม่ได้สัมพันธ์กับทำเลเพียงอย่างเดียว แต่ยังเกี่ยวข้องกับคุณลักษณะและบริการของที่พักด้วย',
        popup: {
          tag: 'ข้อค้นพบหลัก (Key Takeaways)',
          title: 'ปัจจัยร่วมที่ส่งผลทั้งภาพรวมและวงใน',
          big: 'ขนาดห้อง & Wi-Fi ฟรี',
          sub: 'ค่าเช่าสะท้อนทั้งทำเล คุณลักษณะห้อง และบริการเสริมของที่พัก'
        }
      },
      {
        audio: 'outro-2.wav', mood: 'walk',
        hl: null,
        text: 'พวกเราจึงนำผลการวิเคราะห์ทางเศรษฐศาสตร์มาเชื่อมโยงกับแผนที่จริง เพื่อให้ผู้ใช้งานสามารถเปรียบเทียบทางเลือกได้อย่างเป็นรูปธรรม เพราะการเลือกที่พัก ไม่ใช่แค่การเลือกค่าเช่าที่ถูกที่สุด แต่คือการเลือกความคุ้มค่าที่เหมาะสมกับตัวเรา ขอบคุณที่มาสำรวจไปกับน้องหมุดนะคะ!',
        popup: false
      }
    ]
  }
];

/* ------------------------------------------------------------- สถานะการเล่น */
const run = { id:0, sceneIdx:0, lineIdx:0 };
let paused=false, speaking=false, interrupted=false, muted=false, curFin=null, resumeRes=null;
let pstate = 'idle', hlSet=null, zoneSet=null, sampleIdx=-1;
const usedSamples = new Set();

function setState(s){
  pstate = s;
  root.classList.remove('nm-idle','nm-play','nm-done');
  root.classList.add('nm-'+s);
  document.body.classList.toggle('nm-playing', s==='play');
}

/* ----------------------------------------------------- เสียงพูด (.wav จาก audio/) */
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
  const sp = SPRITES[mood] || SPRITES.walk;
  const el = $('nmImg');
  el.style.backgroundImage = "url('" + sp.url + "')";
  el.classList.toggle('is-sheet', !!sp.sheet);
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
  const w = window.innerWidth;
  let tl, br;
  if (w <= 640) {
    tl = [20, 210];
    br = [20, 40];
  } else if (w <= 1180) {
    tl = [40, 120];
    br = [40, 230];
  } else {
    tl = [400, 50];
    br = [40, 210];
  }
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

/* ------------------------------------------------------------ สร้างปุ่มเลือกหัวข้อ */
const chapWrap = $('nmChapters');
SCENES.forEach((sc, idx) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'nm-chap-btn';
  btn.textContent = sc.label || sc.id;
  btn.addEventListener('click', () => jumpTo(idx, 0));
  chapWrap.appendChild(btn);
});

function updateNavUI(sceneIdx, lineIdx){
  [...chapWrap.children].forEach((btn, k) => {
    btn.classList.toggle('done', k < sceneIdx);
    btn.classList.toggle('on', k === sceneIdx);
  });
  const sc = SCENES[sceneIdx];
  const lineProg = $('nmLineProg');
  if(sc){
    $('nmStepCnt').textContent = `${sc.label || ''} · ประโยคที่ ${lineIdx + 1}/${sc.lines.length}`;
    lineProg.innerHTML = sc.lines.map((_, k) =>
      `<i class="${k < lineIdx ? 'done' : k === lineIdx ? 'on' : ''}"></i>`
    ).join('');
  }
}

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
        const basePool = hlSet && hlSet.size ? [...hlSet] : idx;
        const freshPool = basePool.filter(i => !usedSamples.has(i));
        const pool = freshPool.length ? freshPool : basePool;
        if(!pool.length) return null;
        const med = median(pool.map(i => num(housing[i].rent)).filter(v => v!==null));
        best = pool.slice().sort((a,b) => Math.abs((num(housing[a].rent)||0)-med) - Math.abs((num(housing[b].rent)||0)-med))[0];
      }
      usedSamples.add(best);
      ctx.sample = housing[best];
      openSampleNow(best);
      return ctx.sample;
    }
  };
  return ctx;
}

async function runScene(sc, scIdx, id, startLine){
  closeSampleNow();
  hideResearchPopup();
  const ctx = makeCtx(sc);
  zoneSet = new Set(ctx.idx);
  hlSet = sc.hl ? ctx.pickIdx(sc.hl).set : null;
  applyHL();
  if(ctx.idx.length) fitIdx(ctx.idx);

  for(let li = startLine; li < sc.lines.length; li++){
    if(id !== run.id) return;
    run.sceneIdx = scIdx;
    run.lineIdx = li;
    updateNavUI(scIdx, li);

    const ln = sc.lines[li];
    const spec = (typeof ln === 'object') ? ln : { text:ln };

    if('hl' in spec) ctx.highlight(spec.hl);
    let openedSample = null;
    if('sample' in spec){
      if(spec.sample) openedSample = ctx.openSample(spec.sample);
      else closeSampleNow();
    }
    if('popup' in spec){
      if(spec.popup){
        const popCfg = Object.assign({}, spec.popup);
        if(popCfg.sample === true && openedSample){
          popCfg.sample = `${nameOf(openedSample)} (${comma(num(openedSample.rent))} บ./ด.)`;
        }else if(popCfg.sample === true){
          delete popCfg.sample;
        }
        showResearchPopup(popCfg);
      } else {
        hideResearchPopup();
      }
    }
    if(spec.act) await spec.act(ctx);
    if(id !== run.id) return;

    const rawText = spec.text || spec.t || '';
    const text = typeof rawText === 'function' ? rawText(ctx) : rawText;
    const audioFile = spec.audio || `${sc.id}-${li}.wav`;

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

async function play(id, fromScene, fromLine = 0){
  for(let i = fromScene; i < SCENES.length; i++){
    if(id !== run.id) return;
    await runScene(SCENES[i], i, id, i === fromScene ? fromLine : 0);
  }
  if(id === run.id) finish();
}

/* ------------------------------------------------------------ ฟังก์ชันนำทาง (เลือกหัวข้อ / ย้อน / ข้าม) */
function jumpTo(sceneIdx, lineIdx = 0){
  if(sceneIdx < 0) sceneIdx = 0;
  if(sceneIdx >= SCENES.length){ finish(); return; }
  cancelSpeech();
  paused = false;
  $('nmPause').textContent = '⏸';
  if(resumeRes){ const r = resumeRes; resumeRes = null; r(); }
  setState('play');
  const id = ++run.id;
  play(id, sceneIdx, lineIdx);
}

function prevLine(){
  if(pstate === 'idle') return;
  if(currentAudio && currentAudio.currentTime > 2.5){
    jumpTo(run.sceneIdx, run.lineIdx);
    return;
  }
  if(run.lineIdx > 0){
    jumpTo(run.sceneIdx, run.lineIdx - 1);
  } else if(run.sceneIdx > 0){
    const prevSc = SCENES[run.sceneIdx - 1];
    jumpTo(run.sceneIdx - 1, Math.max(0, prevSc.lines.length - 1));
  } else {
    jumpTo(0, 0);
  }
}

function nextLine(){
  if(pstate !== 'play') return;
  const curSc = SCENES[run.sceneIdx];
  if(curSc && run.lineIdx + 1 < curSc.lines.length){
    jumpTo(run.sceneIdx, run.lineIdx + 1);
  } else if(run.sceneIdx + 1 < SCENES.length){
    jumpTo(run.sceneIdx + 1, 0);
  } else {
    finish();
  }
}

function finish(){
  [...chapWrap.children].forEach(b => { b.classList.remove('on'); b.classList.add('done'); });
  $('nmStepCnt').textContent = 'สรุปผลวิจัยครบทุกหัวข้อแล้ว';
  stopTalk(); setMood('walk'); closeSampleNow(); hideResearchPopup(); clearHL();
  setState('done');
}

function start(){
  usedSamples.clear();
  try{ closeSampleNow(); hideResearchPopup(); if(typeof closeDrawer === 'function') closeDrawer(); }catch(e){}
  resetFilters();
  paused = false; $('nmPause').textContent = '⏸';
  setState('play');
  const id = ++run.id;
  play(id, 0, 0);
}
function stop(){
  run.id++; cancelSpeech(); stopTalk(); setMood('walk'); paused = false;
  if(resumeRes) resumeRes();
  closeSampleNow(); hideResearchPopup(); clearHL();
  setState('idle');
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
$('nmPrev').addEventListener('click', prevLine);
$('nmNext').addEventListener('click', nextLine);
$('nmClose').addEventListener('click', stop);
$('nmQuit').addEventListener('click', stop);
$('nmAgain').addEventListener('click', () => { stop(); start(); });
$('nmCta').addEventListener('click', goResults);
$('nmMute').addEventListener('click', () => { muted = !muted; $('nmMute').textContent = muted ? '🔇' : '🔊'; if(muted) cancelSpeech(); });
$('nmSub').addEventListener('click', togglePause);
window.addEventListener('keydown', e => {
  if(pstate !== 'play' && pstate !== 'done') return;
  if(e.key === 'ArrowRight'){ e.stopImmediatePropagation(); nextLine(); }
  else if(e.key === 'ArrowLeft'){ e.stopImmediatePropagation(); prevLine(); }
  else if(e.key === ' '){ e.preventDefault(); togglePause(); }
  else if(e.key === 'Escape'){ stop(); }
}, true);

const drawerEl = $('drawer');
if(drawerEl) new MutationObserver(() => root.classList.toggle('nm-dopen', drawerEl.classList.contains('open'))).observe(drawerEl, { attributes:true, attributeFilter:['class'] });

/* ซ่อนน้องหมุดชั่วคราวตอนเปิดแถบ "รายการที่พัก" จะได้ไม่บังชื่อที่พัก */
const sideEl = document.querySelector('.sidebar');
if (sideEl) {
  const syncSide = () => {
    const rect = sideEl.getBoundingClientRect();
    const isOpen = sideEl.classList.contains('open') || (rect.width > 50 && getComputedStyle(sideEl).transform === 'none');
    root.classList.toggle('nm-sopen', isOpen && pstate === 'idle');
  };
  new MutationObserver(syncSide).observe(sideEl, { attributes: true, attributeFilter: ['class', 'style'] });
  syncSide();
}

window.nongPresenter = {
  start, stop, jumpTo, prevLine, nextLine, togglePause, showResearchPopup, hideResearchPopup, config:CFG, scenes:SCENES, metrics:M, secScore
};
})();
