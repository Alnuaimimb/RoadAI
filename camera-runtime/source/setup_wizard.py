#!/usr/bin/env python3
"""
RoadWatch Camera Wizard v2
"""

import sys
import os
import json
import time
import threading
import subprocess
import base64
import re
from pathlib import Path
from datetime import datetime, timezone
from queue import Queue, Empty

try:
    from flask import Flask, Response, request, jsonify
except ImportError:
    print("One-time setup: installing Flask...")
    subprocess.check_call([sys.executable, "-m", "pip", "install", "flask", "-q"])
    from flask import Flask, Response, request, jsonify

import webbrowser

app = Flask(__name__)

SCRIPT_DIR        = Path(__file__).parent
# Look for camera.config or just "camera" (Windows sometimes hides the extension)
CONFIG_FILE = SCRIPT_DIR / "camera.config"
if not CONFIG_FILE.exists() and (SCRIPT_DIR / "camera").exists():
    CONFIG_FILE = SCRIPT_DIR / "camera"
DEFAULT_MODEL_DIR = "./models"

VIOLATION_MAP = {
    # tint model
    "Tint-Glass":    "illegal_tint",
    # glass model
    "broken_glass":  "broken_window",
    # damage model
    "crack":         "damaged_body",
    "dent":          "damaged_body",
    # lamp model
    "lamp broken":   "damaged_body",
}
MODEL_CANDIDATES = {
    "vehicle": ["best_vehicle_yolo.pt", "vehicle_yolo.pt", "vehicle.pt", "best_vehicle.pt"],
    "plate":   ["best_plate.pt", "plate.pt"],
    "damage":  ["best_damage.pt", "damage.pt"],
    "lamp":    ["best_lamp.pt", "lamp.pt"],
    "tint":    ["best_tinting.pt", "best_tint.pt", "tint.pt"],
    "glass":   ["best_window.pt", "best_glass.pt", "glass.pt", "window.pt"],
}

CONF_VEHICLE = 0.35
CONF_TINT    = 0.20
CONF_GLASS   = 0.35
CONF_CRACK   = 0.15
CONF_DENT    = 0.15
CONF_LAMP    = 0.30
CONF_PLATE   = 0.35
DETECT_EVERY   = 15   # detect more frequently
COOLDOWN       = 30
PLATE_COOLDOWN = 60

state = {
    "config":            {},
    "models":            None,
    "models_loaded":     False,
    "camera_cap":        None,
    "camera_index":      0,
    "current_frame":     None,
    "frame_lock":        threading.Lock(),
    "cam_thread":        None,
    "cam_running":       False,
    "detection_mode":    False,
    "violations_sent":   0,
    "cars_detected":     0,
    "recent_detections": [],
    "cooldown_cache":    {},
    "plate_cooldown":    {},
    "plate_ocr_buf":     {},
    "detect_busy":       False,
    "banner_lines":      [],
    "banner_color":      (30, 30, 30),
    "banner_exp":        0.0,
    "install_done":      False,
}
install_q = Queue()
load_q    = Queue()


# ── HTML (the full wizard UI) ─────────────────────────────────────────────────
HTML = r"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>RoadWatch — Camera Setup</title>
<style>
:root{--bg:#080c14;--card:#111827;--border:#1f2937;--in:#0d1117;
--pri:#6366f1;--prih:#4f46e5;--ok:#10b981;--err:#ef4444;--warn:#f59e0b;
--tx:#f9fafb;--mu:#9ca3af;--mubg:#1f2937;}
*{box-sizing:border-box;margin:0;padding:0;}
body{min-height:100vh;background:var(--bg);display:flex;align-items:center;
justify-content:center;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;
color:var(--tx);padding:20px;}
.wrap{width:100%;max-width:560px;}
/* logo */
.logo{text-align:center;margin-bottom:28px;}
.logo h1{font-size:26px;font-weight:800;letter-spacing:-.5px;}
.logo h1 span{color:var(--pri);}
.logo p{color:var(--mu);font-size:13px;margin-top:4px;}
/* steps */
.steps{display:flex;align-items:center;justify-content:center;margin-bottom:28px;}
.sd{width:34px;height:34px;border-radius:50%;display:flex;align-items:center;
justify-content:center;font-size:13px;font-weight:700;background:var(--card);
border:2px solid var(--border);color:var(--mu);transition:all .3s;flex-shrink:0;}
.sd.on{background:var(--pri);border-color:var(--pri);color:#fff;box-shadow:0 0 18px rgba(99,102,241,.4);}
.sd.done{background:var(--ok);border-color:var(--ok);color:#fff;}
.sl{height:2px;width:42px;background:var(--border);transition:background .3s;flex-shrink:0;}
.sl.done{background:var(--ok);}
/* card */
.card{background:var(--card);border:1px solid var(--border);border-radius:20px;
padding:36px 32px;box-shadow:0 25px 50px -12px rgba(0,0,0,.5);}
/* step panels */
.step{display:none;animation:fi .25s ease;}
.step.on{display:block;}
@keyframes fi{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
.si{font-size:36px;display:block;margin-bottom:12px;}
h2{font-size:22px;font-weight:700;margin-bottom:6px;letter-spacing:-.3px;}
.sub{color:var(--mu);font-size:14px;margin-bottom:24px;line-height:1.6;}
/* feature list */
.feat{list-style:none;margin-bottom:28px;}
.feat li{display:flex;align-items:center;gap:12px;padding:9px 0;
font-size:14px;color:var(--mu);border-bottom:1px solid var(--border);}
.feat li:last-child{border:none;}
/* form */
.field{margin-bottom:14px;}
.field label{display:block;font-size:11px;font-weight:700;text-transform:uppercase;
letter-spacing:.6px;color:var(--mu);margin-bottom:6px;}
.field input{width:100%;padding:11px 14px;background:var(--in);
border:1px solid var(--border);border-radius:10px;color:var(--tx);
font-size:14px;font-family:inherit;outline:none;transition:border-color .2s;}
.field input:focus{border-color:var(--pri);box-shadow:0 0 0 3px rgba(99,102,241,.15);}
.hint{font-size:12px;color:var(--mu);margin-top:5px;}
/* buttons */
.btn{width:100%;padding:13px 20px;border:none;border-radius:12px;font-size:15px;
font-weight:600;font-family:inherit;cursor:pointer;transition:all .2s;
display:flex;align-items:center;justify-content:center;gap:8px;}
.bp{background:var(--pri);color:#fff;}
.bp:hover:not(:disabled){background:var(--prih);transform:translateY(-1px);
box-shadow:0 8px 20px -4px rgba(99,102,241,.4);}
.bp:disabled{opacity:.5;cursor:not-allowed;transform:none;}
.bg{background:transparent;border:1px solid var(--border);color:var(--mu);margin-top:10px;}
.bg:hover{background:var(--mubg);color:var(--tx);}
/* messages */
.msg{padding:12px 14px;border-radius:10px;font-size:13px;margin-bottom:16px;
display:none;line-height:1.5;}
.msg.on{display:block;}
.mok{background:rgba(16,185,129,.1);color:#6ee7b7;border:1px solid rgba(16,185,129,.25);}
.merr{background:rgba(239,68,68,.1);color:#fca5a5;border:1px solid rgba(239,68,68,.25);}
.minf{background:rgba(99,102,241,.1);color:#a5b4fc;border:1px solid rgba(99,102,241,.25);}
/* progress rows */
.pr{display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:12px;
background:var(--in);border:1px solid var(--border);margin-bottom:10px;
font-size:14px;transition:border-color .3s;}
.pr.ok{border-color:rgba(16,185,129,.3);}
.pr.err{border-color:rgba(239,68,68,.3);}
.pi{font-size:20px;width:26px;text-align:center;flex-shrink:0;}
.pl{flex:1;font-weight:500;}
.ps{font-size:12px;color:var(--mu);}
@keyframes spin{to{transform:rotate(360deg)}}
.sp{display:inline-block;width:18px;height:18px;border:2px solid var(--border);
border-top-color:var(--pri);border-radius:50%;animation:spin .7s linear infinite;}
/* camera */
.camwrap{position:relative;border-radius:14px;overflow:hidden;background:var(--in);
border:1px solid var(--border);margin-bottom:16px;}
.camwrap img{width:100%;display:block;min-height:240px;object-fit:cover;}
.camlbl{position:absolute;top:10px;left:10px;background:rgba(0,0,0,.65);
backdrop-filter:blur(4px);padding:4px 10px;border-radius:20px;font-size:11px;
color:#fff;display:flex;align-items:center;gap:6px;}
.dot{width:7px;height:7px;border-radius:50%;background:var(--ok);}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}
.dot{animation:pulse 1.5s ease-in-out infinite;}
/* model rows */
.mr{display:flex;align-items:center;gap:10px;padding:9px 12px;
border-radius:8px;margin-bottom:6px;background:var(--in);font-size:13px;}
/* stat */
.stat{text-align:center;padding:20px;background:var(--in);border-radius:14px;
border:1px solid var(--border);margin-bottom:16px;}
.stat .num{font-size:44px;font-weight:800;color:var(--ok);line-height:1;}
.stat .lbl{font-size:13px;color:var(--mu);margin-top:6px;}
.stats-row{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px;}
.stats-row .stat{padding:16px;margin-bottom:0;}
.stats-row .stat .num{font-size:36px;}
.stats-row .stat .lbl{font-size:12px;margin-top:4px;}
.badge{display:inline-flex;align-items:center;gap:6px;padding:4px 12px;
border-radius:20px;font-size:12px;font-weight:600;background:rgba(16,185,129,.15);
color:var(--ok);border:1px solid rgba(16,185,129,.3);margin-bottom:16px;}
.detlog-wrap{background:var(--in);border:1px solid var(--border);border-radius:12px;margin-bottom:16px;overflow:hidden;}
.detlog-hdr{padding:10px 14px;font-size:11px;font-weight:700;text-transform:uppercase;
letter-spacing:.6px;color:var(--mu);border-bottom:1px solid var(--border);
display:flex;justify-content:space-between;align-items:center;}
.detlog{max-height:200px;overflow-y:auto;padding:8px 0;}
.det-item{display:flex;align-items:flex-start;gap:10px;padding:8px 14px;
border-bottom:1px solid rgba(255,255,255,.04);font-size:13px;}
.det-item:last-child{border:none;}
.det-plate{font-weight:700;color:var(--tx);min-width:90px;font-family:monospace;font-size:12px;}
.det-tags{display:flex;flex-wrap:wrap;gap:5px;flex:1;}
.det-tag{padding:2px 8px;border-radius:20px;font-size:11px;font-weight:600;}
.tag-tint{background:rgba(99,102,241,.2);color:#a5b4fc;border:1px solid rgba(99,102,241,.3);}
.tag-window{background:rgba(239,68,68,.15);color:#fca5a5;border:1px solid rgba(239,68,68,.25);}
.tag-body{background:rgba(245,158,11,.15);color:#fcd34d;border:1px solid rgba(245,158,11,.25);}
.tag-unknown{background:rgba(156,163,175,.15);color:#d1d5db;border:1px solid rgba(156,163,175,.25);}
.det-time{font-size:11px;color:var(--mu);white-space:nowrap;padding-top:2px;}
.empty-log{text-align:center;padding:24px;color:var(--mu);font-size:13px;}
</style>
</head>
<body>
<div class="wrap">

  <div class="logo">
    <h1>Road<span>Watch</span></h1>
    <p>Camera Setup Wizard</p>
  </div>

  <div class="steps" id="dots">
    <div class="sd on" id="d1">1</div><div class="sl" id="l1"></div>
    <div class="sd" id="d2">2</div><div class="sl" id="l2"></div>
    <div class="sd" id="d3">3</div><div class="sl" id="l3"></div>
    <div class="sd" id="d4">4</div><div class="sl" id="l4"></div>
    <div class="sd" id="d5">5</div>
  </div>

  <div class="card">

    <!-- Step 1: Welcome -->
    <div class="step on" id="s1">
      <span class="si">👋</span>
      <h2>Welcome to RoadWatch</h2>
      <p class="sub">This camera kit already includes your website connection details and the full AI bundle. In the normal path the wizard detects them automatically and starts setup on its own.</p>
      <ul class="feat">
        <li><span>🔌</span> Connect to your RoadWatch website</li>
        <li><span>🤖</span> Load your trained AI models</li>
        <li><span>📷</span> Activate your webcam</li>
        <li><span>✅</span> Detect all violations per vehicle automatically</li>
      </ul>
      <button class="btn bp" onclick="goTo(2)">Get Started →</button>
    </div>

    <!-- Step 2: Connection -->
    <div class="step" id="s2">
      <span class="si">🔌</span>
      <h2>Connect to Website</h2>
      <p class="sub">Fallback connection details. These are already filled when the camera kit was downloaded from the website.</p>
      <div class="msg" id="cm"></div>
      <div class="field">
        <label>Website URL</label>
        <input type="url" id="iurl" placeholder="https://your-app.vercel.app">
      </div>
      <div class="field">
        <label>Secret Key</label>
        <input type="password" id="isec" placeholder="Your INGEST_API_SECRET">
        <div class="hint">Ask your admin for this key</div>
      </div>
      <div class="field">
        <label>Camera ID</label>
        <input type="text" id="icam" placeholder="cam_abc123">
        <div class="hint">From Admin → Cameras → Connect Camera on the website</div>
      </div>
      <button class="btn bp" id="btntest" onclick="testConn()">Test Connection</button>
    </div>

    <!-- Step 3: Model Files -->
    <div class="step" id="s3">
      <span class="si">🤖</span>
      <h2>AI Model Files</h2>
      <p class="sub">Fallback model check. The generated camera kit already includes the trained .pt files. Plate text is read through Plate Recognizer API.</p>
      <div class="msg" id="mm"></div>
      <div id="mlist"></div>
      <button class="btn bp" id="btnfind" onclick="findModels()">🔍 Auto-Find My Models</button>
      <div id="manpath" style="display:none;margin-top:16px;">
        <div class="field">
          <label>Model Folder Path</label>
          <input type="text" id="idir" placeholder="Paste the full path to your .pt files folder">
          <div class="hint">Example: C:\Users\Ahmed\Models &nbsp;or&nbsp; /home/ahmed/models</div>
        </div>
        <button class="btn bg" onclick="checkPath()">Check This Folder</button>
      </div>
    </div>

    <!-- Step 4: Auto Setup -->
    <div class="step" id="s4">
      <span class="si">⚙️</span>
      <h2>Setting Up Automatically</h2>
      <p class="sub">Sit back — we're installing packages and loading your AI models. This takes 1–3 minutes the first time.</p>
      <div class="pr" id="pr-inst">
        <div class="pi"><div class="sp"></div></div>
        <div class="pl">Installing AI packages</div>
        <div class="ps" id="ps-inst">Starting…</div>
      </div>
      <div class="pr" id="pr-load">
        <div class="pi">⏳</div>
        <div class="pl">Loading AI models</div>
        <div class="ps" id="ps-load">Waiting…</div>
      </div>
      <div class="pr" id="pr-cam">
        <div class="pi">⏳</div>
        <div class="pl">Initializing camera</div>
        <div class="ps" id="ps-cam">Waiting…</div>
      </div>
    </div>

    <!-- Step 5: Camera Preview -->
    <div class="step" id="s5">
      <span class="si">📷</span>
      <h2>Is This Your Camera?</h2>
      <p class="sub">Check the live preview. If it looks correct, click the button below.</p>
      <div class="camwrap">
        <img id="prev" src="/video_feed" alt="Camera preview">
        <div class="camlbl"><div class="dot"></div> LIVE</div>
      </div>
      <button class="btn bp" onclick="startDetection()">✅ &nbsp;Use This Camera — Start Detecting</button>
      <button class="btn bg" onclick="nextCam()">🔄 &nbsp;Try Next Camera</button>
    </div>

    <!-- Step 6: Running -->
    <div class="step" id="s6">
      <div class="badge">🟢 &nbsp;Camera Running</div>
      <h2>All Connected!</h2>
      <p class="sub">Your camera is now detecting all violations per vehicle in real time.</p>
      <div class="stats-row">
        <div class="stat">
          <div class="num" id="vcnt">0</div>
          <div class="lbl">Violations Sent</div>
        </div>
        <div class="stat">
          <div class="num" id="carcnt">0</div>
          <div class="lbl">Vehicles Detected</div>
        </div>
      </div>
      <div class="detlog-wrap">
        <div class="detlog-hdr">
          <span>Live Detection Log</span>
          <span id="logcount" style="font-weight:400;text-transform:none;letter-spacing:0">—</span>
        </div>
        <div class="detlog" id="detlog">
          <div class="empty-log">No violations detected yet…</div>
        </div>
      </div>
      <div class="camwrap">
        <img id="livefeed" src="" alt="Live feed">
        <div class="camlbl"><div class="dot"></div> LIVE</div>
      </div>
      <button class="btn bp" id="btnweb" onclick="openWeb()">Open Website →</button>
      <button class="btn bg" style="margin-top:10px" onclick="stopAll()">Stop Camera</button>
    </div>

  </div><!-- card -->
</div><!-- wrap -->

<script>
let cur = 1, siteUrl = '', pollT = null;
const TOTAL = 5;
const TAG_CLASS = {
  illegal_tint: 'tag-tint',
  broken_window: 'tag-window',
  damaged_body: 'tag-body'
};
function vlabel(v){
  return {
    illegal_tint: 'Illegal Tint',
    broken_window: 'Broken Window',
    damaged_body: 'Damaged Body'
  }[v] || v;
}

// ── Step navigation ──────────────────────────────────────────────────────────
function goTo(n){
  document.getElementById('s'+cur).classList.remove('on');
  document.getElementById('s'+n).classList.add('on');
  for(let i=1;i<=TOTAL;i++){
    const d=document.getElementById('d'+i);
    d.className='sd'+(i<n?' done':i===n?' on':'');
    d.textContent=i<n?'✓':i;
  }
  for(let i=1;i<TOTAL;i++){
    document.getElementById('l'+i).className='sl'+(i<n?' done':'');
  }
  cur=n;
  if(n===4) runSetup();
  if(n===6){ document.getElementById('livefeed').src='/video_feed?'+Date.now(); startPoll(); }
}

// ── On load: read config ─────────────────────────────────────────────────────
window.addEventListener('load', async()=>{
  const r=await fetch('/api/config');
  if(!r.ok) return;
  const d=await r.json();
  if(d.url) document.getElementById('iurl').value=d.url;
  if(d.secret) document.getElementById('isec').value=d.secret;
  if(d.camera_id) document.getElementById('icam').value=d.camera_id;
  if(d.model_dir) document.getElementById('idir').value=d.model_dir;
  siteUrl=d.url||'';

  if(d.url && d.secret && d.camera_id){
    const modelDir = d.model_dir || './models';
    const modelsResp = await fetch('/api/find-models?path=' + encodeURIComponent(modelDir));
    if(modelsResp.ok){
      const modelsData = await modelsResp.json();
      if(modelsData.all_found){
        await setModelDir(modelDir);
        goTo(4);
      }
    }
  }
});

// ── Step 2: test connection ───────────────────────────────────────────────────
async function testConn(){
  const url=document.getElementById('iurl').value.trim();
  const sec=document.getElementById('isec').value.trim();
  const cid=document.getElementById('icam').value.trim();
  const btn=document.getElementById('btntest');
  const msg=document.getElementById('cm');
  if(!url||!sec||!cid){showMsg(msg,'err','Please fill in all three fields.');return;}
  btn.disabled=true; btn.textContent='Testing…';
  showMsg(msg,'inf','Connecting…');
  const r=await fetch('/api/test-connection',{method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({url,secret:sec,camera_id:cid})});
  const d=await r.json();
  btn.disabled=false;
  if(d.success){
    siteUrl=url;
    showMsg(msg,'ok','✅  Connected successfully!');
    btn.textContent='Continue →';
    btn.onclick=()=>{ saveConn({url,secret:sec,camera_id:cid}); goTo(3); };
  } else {
    showMsg(msg,'err','❌  '+(d.error||'Connection failed'));
    btn.textContent='Test Connection';
    btn.onclick=testConn;
  }
}
async function saveConn(cfg){
  await fetch('/api/config',{method:'POST',
    headers:{'Content-Type':'application/json'},body:JSON.stringify(cfg)});
}

// ── Step 3: find models ───────────────────────────────────────────────────────
async function findModels(){
  const btn=document.getElementById('btnfind');
  const msg=document.getElementById('mm');
  const list=document.getElementById('mlist');
  btn.disabled=true; btn.textContent='🔍  Searching…';
  showMsg(msg,'inf','Searching your computer for model files…');
  const r=await fetch('/api/find-models');
  const d=await r.json();
  btn.disabled=false; btn.textContent='🔍  Auto-Find My Models';
  if(d.all_found){
    showMsg(msg,'ok','✅  All models found!');
    renderModels(list,d.models);
    btn.textContent='Continue →';
    btn.onclick=()=>{ setModelDir(d.model_dir); goTo(4); };
  } else if(d.models){
    showMsg(msg,'err','Some models are missing — please provide the folder path below.');
    renderModels(list,d.models);
    document.getElementById('manpath').style.display='block';
    if(d.model_dir) document.getElementById('idir').value=d.model_dir;
  } else {
    showMsg(msg,'err','Could not find models automatically. Please paste the folder path below.');
    document.getElementById('manpath').style.display='block';
  }
}
async function checkPath(){
  const path=document.getElementById('idir').value.trim();
  const msg=document.getElementById('mm');
  const list=document.getElementById('mlist');
  const btn=document.getElementById('btnfind');
  if(!path) return;
  showMsg(msg,'inf','Checking…');
  const r=await fetch('/api/find-models?path='+encodeURIComponent(path));
  const d=await r.json();
  if(d.models) renderModels(list,d.models);
  if(d.all_found){
    showMsg(msg,'ok','✅  All models found!');
    btn.textContent='Continue →';
    btn.onclick=()=>{ setModelDir(path); goTo(4); };
  } else {
    showMsg(msg,'err','Some models are still missing — check the filenames above.');
  }
}
function renderModels(el,models){
  el.innerHTML='';
  for(const[k,v] of Object.entries(models)){
    const ok=v.found;
    el.innerHTML+=`<div class="mr">
      <span>${ok?'✅':'❌'}</span>
      <span style="flex:1;color:${ok?'#6ee7b7':'#fca5a5'}">${k}</span>
      <span style="font-size:12px;color:#9ca3af">${ok?v.filename:'not found'}</span>
    </div>`;
  }
}
async function setModelDir(dir){
  await fetch('/api/set-model-dir',{method:'POST',
    headers:{'Content-Type':'application/json'},body:JSON.stringify({model_dir:dir})});
}

// ── Step 4: auto setup ────────────────────────────────────────────────────────
function runSetup(){ installPkgs(); }

function setProg(id,icon,status,cls=''){
  const row=document.getElementById('pr-'+id);
  row.querySelector('.pi').innerHTML=icon;
  document.getElementById('ps-'+id).textContent=status;
  if(cls) row.classList.add(cls);
}

function installPkgs(){
  const es=new EventSource('/stream/install');
  es.onmessage=e=>{
    const d=JSON.parse(e.data);
    if(d.type==='installing') setProg('inst','<div class="sp"></div>','Installing '+d.package+'…');
    else if(d.type==='installed') setProg('inst','<div class="sp"></div>',d.package+' ✓');
    else if(d.type==='done'){ setProg('inst','✅','Done','ok'); es.close(); loadModels(); }
    else if(d.type==='error') setProg('inst','⚠️',d.error||'Warning');
  };
  es.onerror=()=>{ es.close(); loadModels(); }; // still try loading even on error
}

function loadModels(){
  setProg('load','<div class="sp"></div>','Starting…');
  const es=new EventSource('/stream/load-models');
  es.onmessage=e=>{
    const d=JSON.parse(e.data);
    if(d.type==='loading') setProg('load','<div class="sp"></div>','Loading '+d.model+'…');
    else if(d.type==='loaded') setProg('load','<div class="sp"></div>',d.model+' ✓');
    else if(d.type==='done'){ setProg('load','✅','All models ready','ok'); es.close(); openCam(); }
    else if(d.type==='error'){ setProg('load','❌',d.error,'err'); es.close(); }
  };
}

async function openCam(){
  setProg('cam','<div class="sp"></div>','Opening camera…');
  const r=await fetch('/api/start-preview',{method:'POST'});
  const d=await r.json();
  if(d.success){
    setProg('cam','✅','Camera ready','ok');
    setTimeout(()=>goTo(5),800);
  } else {
    setProg('cam','❌',d.error||'Camera not found','err');
  }
}

// ── Step 5: camera select ─────────────────────────────────────────────────────
async function nextCam(){
  const r=await fetch('/api/next-camera',{method:'POST'});
  const d=await r.json();
  const img=document.getElementById('prev');
  img.src='/video_feed?t='+Date.now();
  if(!d.success) alert('No more cameras found. Try camera 0 — it may still work.');
}

async function startDetection(){
  const r=await fetch('/api/start-detection',{method:'POST'});
  const d=await r.json();
  if(d.success) goTo(6);
  else alert('Error: '+d.error);
}

// ── Step 6: running ───────────────────────────────────────────────────────────
function renderLog(detections){
  const el=document.getElementById('detlog');
  const count=document.getElementById('logcount');
  if(!detections||detections.length===0){
    el.innerHTML='<div class="empty-log">No violations detected yet…</div>';
    count.textContent='—';
    return;
  }
  count.textContent=detections.length+' record'+(detections.length!==1?'s':'');
  el.innerHTML=detections.map(det=>{
    const ph=det.plate
      ? `<div class="det-plate">${det.plate}</div>`
      : `<div class="det-plate" style="color:var(--mu);font-style:italic">No plate</div>`;
    const th=(det.violations||[]).map(v=>
      `<span class="det-tag ${TAG_CLASS[v.vtype]||'tag-unknown'}">${vlabel(v.vtype)} ${Math.round((v.conf||0)*100)}%</span>`
    ).join('');
    const t=det.time?new Date(det.time).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'}):'';
    const sb=det.sent_count>0
      ? `<span style="font-size:11px;color:#6ee7b7">✓ ${det.sent_count} sent</span>`
      : `<span style="font-size:11px;color:#9ca3af">cooldown</span>`;
    return `<div class="det-item">${ph}<div class="det-tags">${th}</div><div style="display:flex;flex-direction:column;align-items:flex-end;gap:3px">${sb}<span class="det-time">${t}</span></div></div>`;
  }).join('');
}

function startPoll(){
  pollT=setInterval(async()=>{
    const r=await fetch('/api/status');
    const d=await r.json();
    document.getElementById('vcnt').textContent=d.violations_sent||0;
    document.getElementById('carcnt').textContent=d.cars_detected||0;
    renderLog(d.recent_detections||[]);
  },2000);
}

function openWeb(){
  fetch('/api/open-website');
}

async function stopAll(){
  if(pollT) clearInterval(pollT);
  await fetch('/api/stop',{method:'POST'});
  document.getElementById('livefeed').src='';
  goTo(1);
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function showMsg(el,t,txt){
  el.className='msg on m'+t; el.textContent=txt;
}
</script>
</body>
</html>"""


# ── Detection helpers ─────────────────────────────────────────────────────────

def encode_b64(img):
    import cv2
    _, buf = cv2.imencode(".jpg", img, [cv2.IMWRITE_JPEG_QUALITY, 80])
    return base64.b64encode(buf.tobytes()).decode("ascii")


def _clean_plate(raw):
    text = re.sub(r"[^A-Z0-9]", "", raw.upper())
    return text if len(text) >= 2 else None


# ── Plate Recognizer API ─────────────────────────────────────────────────────
PLATE_RECOGNIZER_URL   = "https://app.platerecognizer.com/service/snapshot-cloud/"
PLATE_RECOGNIZER_TOKEN = "916febb2036f30354e3ea09a227bb2e5a76df96b"


def _sharpness(img):
    """Laplacian variance — higher = sharper. Blurry plates score very low."""
    import cv2
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY) if len(img.shape) == 3 else img
    return cv2.Laplacian(gray, cv2.CV_64F).var()


def read_plate_ocr(plate_img, reader):
    """
    Uses Plate Recognizer Snapshot Cloud API instead of a local OCR model.
    reader parameter kept for compatibility but not used.
    """
    import cv2
    import requests as req

    # Skip very blurry plates (lowered threshold to accept more plates)
    if _sharpness(plate_img) < 40:
        return None

    try:
        _, buf = cv2.imencode(".jpg", plate_img, [cv2.IMWRITE_JPEG_QUALITY, 90])
        token = state["config"].get("plate_recognizer_token", "").strip() or PLATE_RECOGNIZER_TOKEN
        response = req.post(
            PLATE_RECOGNIZER_URL,
            headers={"Authorization": f"Token {token}"},
            files={"upload": ("plate.jpg", buf.tobytes(), "image/jpeg")},
            timeout=8,
        )
        # Snapshot Cloud returns 200; ALPR API returns 201 — accept both
        if response.status_code not in (200, 201):
            return None
        results = response.json().get("results", [])
        if not results:
            return None
        plate = results[0]["plate"].upper()
        return _clean_plate(plate)
    except Exception:
        return None


def _pick_best(results, allowed, conf_map):
    best, best_c = None, 0.0
    for r in results:
        for box in r.boxes:
            cls = r.names[int(box.cls[0])]
            if cls not in allowed:
                continue
            c = float(box.conf[0])
            if c >= conf_map.get(cls, 0.3) and c > best_c:
                best_c = c
                best = (cls, c, box.xyxy[0].tolist())
    return best


def run_detection_on_frame(frame, models):
    import cv2

    vehicle_crop = frame
    if "vehicle" in models:
        res = models["vehicle"].predict(frame, conf=CONF_VEHICLE, verbose=False, imgsz=320)
        best_vbox, best_vc = None, 0.0
        for r in res:
            for box in r.boxes:
                c = float(box.conf[0])
                if c > best_vc:
                    best_vc, best_vbox = c, box.xyxy[0].tolist()
        if best_vbox is not None:
            x1, y1, x2, y2 = [max(0, int(v)) for v in best_vbox]
            x2 = min(frame.shape[1], x2)
            y2 = min(frame.shape[0], y2)
            crop = frame[y1:y2, x1:x2]
            if crop.size > 0:
                vehicle_crop = crop

    res = models["plate"].predict(vehicle_crop, conf=CONF_PLATE, verbose=False, imgsz=320)
    best_plate_box, plate_b64, plate_text = None, None, None
    best_pc = 0.0
    for r in res:
        for box in r.boxes:
            c = float(box.conf[0])
            if c > best_pc:
                best_pc, best_plate_box = c, box.xyxy[0].tolist()
    if best_plate_box:
        x1, y1, x2, y2 = [max(0, int(v)) for v in best_plate_box]
        x2 = min(vehicle_crop.shape[1], x2)
        y2 = min(vehicle_crop.shape[0], y2)
        plate_crop = vehicle_crop[y1:y2, x1:x2]
        if plate_crop.size > 0:
            plate_b64 = encode_b64(plate_crop)
            plate_text = read_plate_ocr(plate_crop, models["ocr"])

    conf_map = {
        "Tint-Glass": CONF_TINT,
        "broken_glass": CONF_GLASS,
        "crack": CONF_CRACK,
        "dent": CONF_DENT,
        "lamp broken": CONF_LAMP,
    }
    checks = [
        (models["tint"], {"Tint-Glass"}, 320),
        (models["glass"], {"broken_glass"}, 640),
        (models["damage"], {"crack", "dent"}, 640),
        (models["lamp"], {"lamp broken"}, 320),
    ]
    violations, seen_vtypes = [], set()
    for model, allowed, imgsz in checks:
        min_conf = min(conf_map.get(c, 0.25) for c in allowed)
        res = model.predict(vehicle_crop, conf=min_conf, verbose=False, imgsz=imgsz)
        det = _pick_best(res, allowed, conf_map)
        if not det:
            continue
        cls, conf, box = det
        vtype = VIOLATION_MAP.get(cls)
        if not vtype or vtype in seen_vtypes:
            continue
        seen_vtypes.add(vtype)
        x1, y1, x2, y2 = [max(0, int(v)) for v in box]
        x2 = min(vehicle_crop.shape[1], x2)
        y2 = min(vehicle_crop.shape[0], y2)
        vcrop = vehicle_crop[y1:y2, x1:x2]
        vcrop_b64 = encode_b64(vcrop) if vcrop.size > 0 else None
        violations.append((vtype, conf, vcrop_b64, cls))

    return plate_text, plate_b64, violations


def submit_violation(plate, vtype, conf, frame_b64, plate_b64, vcrop_b64, cfg):
    import requests as req
    url = cfg["website_url"].rstrip("/") + "/api/ingest"
    payload = {
        "cameraId": cfg["camera_id"],
        "plateNumber": plate,
        "violationType": vtype,
        "confidence": round(conf, 4),
        "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "frameBase64": frame_b64,
    }
    if plate_b64:  payload["plateCropBase64"]     = plate_b64
    if vcrop_b64:  payload["violationCropBase64"] = vcrop_b64
    headers = {"Authorization": f"Bearer {cfg['secret_key']}"}
    r = req.post(url, json=payload, headers=headers, timeout=15)
    r.raise_for_status()
    return r.json()


def _detection_worker(frame, frame_b64):
    try:
        now = time.time()
        plate_raw, plate_b64, violations = run_detection_on_frame(frame, state["models"])

        # OCR stabilization: require 3 consistent reads of same string.
        plate = None
        if plate_raw and len(plate_raw) >= 4:
            buf = state["plate_ocr_buf"]
            buf[plate_raw] = buf.get(plate_raw, 0) + 1
            for k in list(buf.keys()):
                if k != plate_raw:
                    buf[k] -= 1
                    if buf[k] <= 0:
                        del buf[k]
            confirmed = [(k, v) for k, v in buf.items() if v >= 2]
            if confirmed:
                plate = max(confirmed, key=lambda x: len(x[0]))[0]
        else:
            # No plate visible — clear buffer so next car starts fresh.
            state["plate_ocr_buf"].clear()

        # Per-plate cooldown — use last 4 chars as fuzzy key so partial reads
        # of the same plate don't bypass the cooldown.
        plate_key = plate[-4:] if plate and len(plate) >= 4 else plate
        if plate_key and now - state["plate_cooldown"].get(plate_key, 0) < PLATE_COOLDOWN:
            return
        if plate_key:
            state["plate_cooldown"][plate_key] = now

        # Do not submit anything without a confirmed plate
        if not violations or not plate:
            return

        sent, skipped = [], []
        sent_count = 0
        for vtype, conf, vcrop_b64, cls_name in violations:
            key = (plate, vtype)
            if now - state["cooldown_cache"].get(key, 0.0) > COOLDOWN:
                try:
                    submit_violation(plate, vtype, conf, frame_b64, plate_b64, vcrop_b64, state["config"])
                    state["cooldown_cache"][key] = now
                    state["violations_sent"] += 1
                    sent_count += 1
                    sent.append({"vtype": vtype, "conf": conf, "cls": cls_name})
                except Exception:
                    skipped.append({"vtype": vtype, "conf": conf, "cls": cls_name})
            else:
                skipped.append({"vtype": vtype, "conf": conf, "cls": cls_name})

        all_v = [{"vtype": v["vtype"], "conf": v["conf"], "cls": v["cls"]} for v in sent + skipped]
        state["recent_detections"].insert(0, {
            "plate": plate,
            "violations": all_v,
            "time": datetime.now(timezone.utc).isoformat(),
            "sent_count": sent_count,
        })
        state["recent_detections"] = state["recent_detections"][:50]
        if plate:
            state["cars_detected"] = len({d["plate"] for d in state["recent_detections"] if d.get("plate")})

        banner = []
        if plate:
            banner.append(f"Plate: {plate}")
        elif plate_raw:
            banner.append(f"Plate?: {plate_raw}")
        for v in sent:
            banner.append(f"  SENT  {v['vtype'].replace('_', ' ').title()}  ({v['conf']:.0%})")
        for v in skipped:
            banner.append(f"  SKIP  {v['vtype'].replace('_', ' ').title()}  ({v['conf']:.0%})")
        state["banner_lines"] = banner
        state["banner_color"] = (34, 139, 34) if sent else (0, 120, 200)
        state["banner_exp"] = time.time() + 4
    except Exception:
        pass
    finally:
        state["detect_busy"] = False


# ── Camera loop ───────────────────────────────────────────────────────────────

def _draw_banner(frame, text, color):
    import cv2
    h, w = frame.shape[:2]
    cv2.rectangle(frame, (0, 0), (w, 58), color, -1)
    max_c = w // 14
    t = text if len(text) <= max_c else text[:max_c-3]+"..."
    cv2.putText(frame, t, (10, 40), cv2.FONT_HERSHEY_SIMPLEX, 0.72, (255,255,255), 2, cv2.LINE_AA)


def _placeholder(msg="Initializing…"):
    import cv2
    import numpy as np
    f = np.zeros((240, 320, 3), dtype=np.uint8)
    cv2.putText(f, msg, (20, 130), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (80, 80, 80), 2)
    return f


def _camera_worker():
    import cv2
    cap = state["camera_cap"]
    fc = 0

    while state["cam_running"]:
        ret, frame = cap.read()
        if not ret:
            with state["frame_lock"]:
                state["current_frame"] = _placeholder("No camera feed")
            time.sleep(0.1)
            continue

        fc += 1
        now = time.time()
        display = frame.copy()

        if (state["detection_mode"] and state["models_loaded"]
                and fc % DETECT_EVERY == 0 and not state["detect_busy"]):
            state["detect_busy"] = True
            threading.Thread(
                target=_detection_worker,
                args=(frame.copy(), encode_b64(frame)),
                daemon=True,
            ).start()

        if state["banner_lines"] and now < state["banner_exp"]:
            _draw_banner(display, " | ".join(state["banner_lines"]), state["banner_color"])

        h, w = display.shape[:2]
        import cv2
        cv2.putText(display, "RoadWatch  |  Press Ctrl+C in terminal to stop",
                    (10, h-8), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (120,120,120), 1, cv2.LINE_AA)

        with state["frame_lock"]:
            state["current_frame"] = display

    cap.release()


# ── MJPEG generator ───────────────────────────────────────────────────────────

def _gen_frames():
    import cv2
    while True:
        with state["frame_lock"]:
            frame = state["current_frame"]
        if frame is None:
            time.sleep(0.05)
            continue
        _, buf = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 75])
        yield (b"--frame\r\nContent-Type: image/jpeg\r\n\r\n" + buf.tobytes() + b"\r\n")
        time.sleep(1/25)


# ── Auto-find models ──────────────────────────────────────────────────────────

def _find_model_dir(hint_path=None):
    if hint_path:
        hint = Path(os.path.expanduser(hint_path))
        if not hint.is_absolute():
            hint = (CONFIG_FILE.parent / hint).resolve()
        roots = [hint]
    else:
        roots = [
            SCRIPT_DIR / "models",
            SCRIPT_DIR,
            Path.home() / "Desktop",
            Path.home() / "Downloads",
            Path.home() / "Documents",
            Path.home() / "MyDrive",
            Path.home() / "Google Drive",
            Path.home(),
        ]
        # macOS Google Drive
        if sys.platform == "darwin":
            roots += list(Path("/Volumes").glob("GoogleDrive*/My Drive")) + \
                     list((Path.home() / "Library/CloudStorage").glob("*/"))
        # Windows Google Drive
        if sys.platform == "win32":
            gd = Path(os.path.expandvars(r"%USERPROFILE%\Google Drive"))
            if gd.exists():
                roots.append(gd)

    # Search for the most distinctive file
    for root in roots:
        if not root.exists():
            continue
        for match in root.rglob("best_plate.pt"):
            return str(match.parent)
        for match in root.rglob("plate.pt"):
            return str(match.parent)
    return None


def _get_default_model_dir():
    bundled_models = SCRIPT_DIR / "models"
    if bundled_models.exists():
        return DEFAULT_MODEL_DIR
    return ""


def _check_models(model_dir):
    base = Path(model_dir)
    result = {}
    all_found = True
    base_files = {f.name.lower(): f.name for f in base.iterdir() if f.is_file()} if base.exists() else {}
    for key, cands in MODEL_CANDIDATES.items():
        found = next((base_files.get(n.lower()) for n in cands if n.lower() in base_files), None)
        result[key] = {"found": bool(found), "filename": found or ""}
        if not found and key not in ("vehicle",):
            all_found = False
    # OCR now handled by Plate Recognizer API — no local files needed.
    result["ocr_detector"] = {"found": True, "filename": "Plate Recognizer API"}
    result["ocr_recognizer"] = {"found": True, "filename": "Plate Recognizer API"}
    return result, all_found


# ── Worker threads for install & model loading ────────────────────────────────

def _install_worker():
    packages = ["torch", "ultralytics", "opencv-python", "requests", "Pillow"]
    for pkg in packages:
        install_q.put({"type": "installing", "package": pkg})
        try:
            subprocess.run(
                [sys.executable, "-m", "pip", "install", pkg, "-q"],
                capture_output=True, timeout=300
            )
            install_q.put({"type": "installed", "package": pkg})
        except Exception as e:
            install_q.put({"type": "error", "error": str(e)[:80]})
    state["install_done"] = True
    install_q.put({"type": "done"})


def _load_models_worker():
    try:
        from ultralytics import YOLO
        import torch
    except ImportError as e:
        load_q.put({"type": "error", "error": f"Import failed: {e}"})
        return

    raw_dir = state["config"].get("model_dir", "")
    model_dir = Path(os.path.expanduser(raw_dir))
    if not model_dir.is_absolute():
        model_dir = (CONFIG_FILE.parent / model_dir).resolve()
    models = {}

    # Case-insensitive file lookup for Windows.
    dir_files = {f.name.lower(): f for f in model_dir.iterdir() if f.is_file()} if model_dir.exists() else {}

    for key, cands in MODEL_CANDIDATES.items():
        match = next((dir_files[n.lower()] for n in cands if n.lower() in dir_files), None)
        path = str(match) if match else None
        if not path:
            if key == "vehicle":
                load_q.put({"type": "installed", "package": "vehicle model not found — skipping gatekeeper"})
                continue
            load_q.put({"type": "error", "error": f"{key} model not found in {model_dir}"})
            return
        load_q.put({"type": "loading", "model": key})
        try:
            models[key] = YOLO(path)
        except Exception as e:
            load_q.put({"type": "error", "error": f"Failed to load {key}: {e}"})
            return
        load_q.put({"type": "loaded", "model": key})

    # OCR handled by Plate Recognizer API — no local model needed.
    load_q.put({"type": "loading", "model": "Plate Recognizer API"})
    models["ocr"] = None
    load_q.put({"type": "loaded", "model": "Plate Recognizer API"})

    state["models"] = models
    state["models_loaded"] = True
    load_q.put({"type": "done"})


# ── Flask routes ──────────────────────────────────────────────────────────────

@app.route("/")
def index():
    return HTML, 200, {"Content-Type": "text/html; charset=utf-8"}


@app.route("/api/config", methods=["GET"])
def get_config():
    cfg = {}
    if CONFIG_FILE.exists():
        try:
            with open(CONFIG_FILE) as f:
                data = json.load(f)
            cfg = {
                "url":       data.get("website_url", ""),
                "secret":    data.get("secret_key",  ""),
                "camera_id": data.get("camera_id",   ""),
                "model_dir": data.get("model_dir") or _get_default_model_dir(),
            }
            state["config"].update({
                "website_url": data.get("website_url", ""),
                "secret_key": data.get("secret_key", ""),
                "camera_id": data.get("camera_id", ""),
                "model_dir": data.get("model_dir") or _get_default_model_dir(),
                "plate_recognizer_token": data.get("plate_recognizer_token", ""),
            })
        except Exception:
            pass
    return jsonify(cfg)


@app.route("/api/config", methods=["POST"])
def save_config():
    body = request.get_json(force=True)
    existing = {}
    if CONFIG_FILE.exists():
        try:
            with open(CONFIG_FILE) as f:
                existing = json.load(f)
        except Exception:
            pass
    existing.update({
        "website_url": body.get("url",       existing.get("website_url", "")),
        "secret_key":  body.get("secret",    existing.get("secret_key",  "")),
        "camera_id":   body.get("camera_id", existing.get("camera_id",   "")),
    })
    state["config"].update({
        "website_url": existing["website_url"],
        "secret_key": existing["secret_key"],
        "camera_id": existing["camera_id"],
        "plate_recognizer_token": existing.get("plate_recognizer_token", ""),
    })
    with open(CONFIG_FILE, "w") as f:
        json.dump(existing, f, indent=2)
    return jsonify({"ok": True})


@app.route("/api/test-connection", methods=["POST"])
def test_connection():
    body = request.get_json(force=True)
    url = body.get("url", "").rstrip("/")
    secret = body.get("secret", "")
    camera_id = body.get("camera_id", "")
    if not url or not secret or not camera_id:
        return jsonify({"success": False, "error": "All fields required"})
    try:
        import requests as req
        # POST with empty payload — expect 400 (validation) or 401/404; any response = reachable
        r = req.post(
            f"{url}/api/ingest",
            json={},
            headers={"Authorization": f"Bearer {secret}"},
            timeout=8,
        )
        if r.status_code == 401:
            return jsonify({"success": False, "error": "Wrong secret key (401 Unauthorized)"})
        if r.status_code == 500:
            return jsonify({"success": False, "error": "Server error — check server logs"})
        # 400 = auth OK, payload bad → connection works
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"success": False, "error": f"Cannot reach website: {e}"})


@app.route("/api/find-models")
def find_models():
    hint = request.args.get("path")
    model_dir = _find_model_dir(hint)
    if not model_dir:
        if hint:
            return jsonify({"error": "Folder not found or no .pt files inside"})
        return jsonify({"found": False})
    models, all_found = _check_models(model_dir)
    return jsonify({"found": True, "all_found": all_found,
                    "model_dir": model_dir, "models": models})


@app.route("/api/set-model-dir", methods=["POST"])
def set_model_dir():
    body = request.get_json(force=True)
    model_dir = body.get("model_dir", "")
    state["config"]["model_dir"] = model_dir
    if CONFIG_FILE.exists():
        try:
            with open(CONFIG_FILE) as f:
                data = json.load(f)
            data["model_dir"] = model_dir
            with open(CONFIG_FILE, "w") as f:
                json.dump(data, f, indent=2)
        except Exception:
            pass
    return jsonify({"ok": True})


@app.route("/stream/install")
def stream_install():
    # Start install thread if not already running
    if not any(t.name == "install" and t.is_alive() for t in threading.enumerate()):
        t = threading.Thread(target=_install_worker, name="install", daemon=True)
        t.start()

    def generate():
        while True:
            try:
                msg = install_q.get(timeout=180)
                yield f"data: {json.dumps(msg)}\n\n"
                if msg.get("type") in ("done", "error"):
                    break
            except Empty:
                yield "data: {\"type\":\"heartbeat\"}\n\n"
    return Response(generate(), mimetype="text/event-stream",
                    headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@app.route("/stream/load-models")
def stream_load_models():
    if not any(t.name == "loader" and t.is_alive() for t in threading.enumerate()):
        t = threading.Thread(target=_load_models_worker, name="loader", daemon=True)
        t.start()

    def generate():
        while True:
            try:
                msg = load_q.get(timeout=300)
                yield f"data: {json.dumps(msg)}\n\n"
                if msg.get("type") in ("done", "error"):
                    break
            except Empty:
                yield "data: {\"type\":\"heartbeat\"}\n\n"
    return Response(generate(), mimetype="text/event-stream",
                    headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@app.route("/api/start-preview", methods=["POST"])
def start_preview():
    import cv2
    idx = state["camera_index"]
    cap = cv2.VideoCapture(idx)
    if not cap.isOpened():
        return jsonify({"success": False, "error": f"Camera {idx} not found"})
    state["camera_cap"]  = cap
    state["cam_running"] = True
    state["detection_mode"] = False
    t = threading.Thread(target=_camera_worker, name="camera", daemon=True)
    t.start()
    state["cam_thread"] = t
    return jsonify({"success": True, "camera_index": idx})


@app.route("/api/next-camera", methods=["POST"])
def next_camera():
    import cv2
    # Stop current camera
    state["cam_running"] = False
    if state["cam_thread"]:
        state["cam_thread"].join(timeout=2)
    if state["camera_cap"]:
        state["camera_cap"].release()

    # Try next index
    idx = state["camera_index"] + 1
    cap = cv2.VideoCapture(idx)
    if not cap.isOpened():
        # Wrap back to 0
        cap = cv2.VideoCapture(0)
        if not cap.isOpened():
            return jsonify({"success": False, "error": "No cameras found"})
        idx = 0
    state["camera_index"] = idx
    state["camera_cap"]   = cap
    state["cam_running"]  = True
    t = threading.Thread(target=_camera_worker, name="camera", daemon=True)
    t.start()
    state["cam_thread"] = t
    return jsonify({"success": True, "camera_index": idx})


@app.route("/video_feed")
def video_feed():
    return Response(_gen_frames(),
                    mimetype="multipart/x-mixed-replace; boundary=frame")


@app.route("/api/start-detection", methods=["POST"])
def start_detection():
    if not state["models_loaded"]:
        return jsonify({"success": False, "error": "Models are not loaded yet"})
    state["detection_mode"] = True
    return jsonify({"success": True})


@app.route("/api/status")
def get_status():
    return jsonify({
        "violations_sent": state["violations_sent"],
        "cars_detected":   state["cars_detected"],
        "recent_detections": state["recent_detections"],
        "models_loaded":   state["models_loaded"],
        "cam_running":     state["cam_running"],
    })


@app.route("/api/open-website")
def open_website():
    url = state["config"].get("website_url", "")
    if url:
        webbrowser.open(url)
    return jsonify({"ok": True})


@app.route("/api/stop", methods=["POST"])
def stop_all():
    state["cam_running"]     = False
    state["detection_mode"]  = False
    state["models_loaded"]   = False
    state["models"]          = None
    state["detect_busy"]     = False
    state["banner_lines"]    = []
    return jsonify({"ok": True})


# ── Main ──────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    PORT = 8787
    print("\n" + "="*54)
    print("  RoadWatch Camera Wizard v2")
    print("="*54)
    print(f"\n  Opening browser at http://localhost:{PORT}")
    print("\n  Press Ctrl+C here when you are done.\n")

    # Open browser after a short delay so the server is ready
    threading.Timer(1.2, lambda: webbrowser.open(f"http://localhost:{PORT}")).start()

    app.run(host="0.0.0.0", port=PORT, threaded=True, debug=False)
