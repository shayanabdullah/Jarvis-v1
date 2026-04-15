import { useState, useEffect, useRef } from "react";
import IronManHologram from "./IronManHologram";

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;500;700;900&family=Share+Tech+Mono&display=swap');

  :root {
    --w:  #ffffff;
    --w2: rgba(255,255,255,0.65);
    --w3: rgba(255,255,255,0.35);
    --w4: rgba(255,255,255,0.08);
    --w5: rgba(255,255,255,0.14);
    --bg:  #000000;
    --bg2: #080808;
    --b:   rgba(255,255,255,0.18);
    --b2:  rgba(255,255,255,0.38);
    --glow: 0 0 8px rgba(255,255,255,0.25);
  }

  .jarvis-root * { margin:0; padding:0; box-sizing:border-box; }

  .jarvis-root {
    background: var(--bg);
    color: var(--w);
    font-family: 'Share Tech Mono', monospace;
    width: 100vw;
    height: 100vh;
    overflow: hidden;
    position: relative;
    user-select: none;
  }

  .jarvis-root::after {
    content:''; position:absolute; inset:0;
    background: repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.06) 2px, rgba(0,0,0,0.06) 4px);
    pointer-events:none; z-index:999;
  }

  .jarvis-root::before {
    content:''; position:absolute; inset:0;
    background-image:
      linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px);
    background-size: 40px 40px;
    pointer-events:none;
  }

  .hud { width:100%; height:100%; position:relative; }

  .j-label { font-family:'Orbitron',monospace; font-size:9px; letter-spacing:3px; color:var(--w2); text-transform:uppercase; }
  .j-value { font-family:'Orbitron',monospace; font-size:13px; font-weight:700; color:var(--w); }
  .j-small { font-size:10px; color:var(--w3); }

  .j-panel {
    position:absolute;
    border:1px solid var(--b);
    background: var(--bg2);
    padding:10px 12px;
  }
  .j-panel::before {
    content:''; position:absolute; top:0; left:0; right:0; height:1px;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.5), transparent);
    opacity:0.5;
  }
  .j-panel-title {
    font-family:'Orbitron',monospace; font-size:8px; letter-spacing:4px;
    color:var(--w2); text-transform:uppercase;
    border-bottom:1px solid var(--b);
    padding-bottom:6px; margin-bottom:8px;
  }

  .bracket { position:absolute; width:12px; height:12px; border-color:var(--w); border-style:solid; border-width:0; }
  .bracket.tl { top:-1px; left:-1px;   border-top-width:2px;    border-left-width:2px; }
  .bracket.tr { top:-1px; right:-1px;  border-top-width:2px;    border-right-width:2px; }
  .bracket.bl { bottom:-1px; left:-1px;  border-bottom-width:2px; border-left-width:2px; }
  .bracket.br { bottom:-1px; right:-1px; border-bottom-width:2px; border-right-width:2px; }

  @keyframes j-spin  { to { transform: rotate(360deg); } }
  @keyframes j-spinR { to { transform: rotate(-360deg); } }
  @keyframes j-pulse { 0%,100%{opacity:1} 50%{opacity:0.35} }
  @keyframes j-blink { 0%,49%,51%,100%{opacity:1} 50%{opacity:0} }
  @keyframes j-scan  { 0%{top:0;opacity:.8} 100%{top:100%;opacity:0} }

  .j-clock-ring {
    width:130px; height:130px; position:relative;
    margin:0 auto 10px; display:flex; align-items:center; justify-content:center;
  }
  .j-clock-ring svg { position:absolute; top:0; left:0; }
  .ring-outer { animation: j-spin  20s linear infinite; }
  .ring-mid   { animation: j-spinR 12s linear infinite; }
  .j-clock-inner { text-align:center; z-index:2; position:relative; }
  .j-clock-month { font-family:'Orbitron',monospace; font-size:11px; letter-spacing:3px; color:var(--w2); }
  .j-clock-day   { font-family:'Orbitron',monospace; font-size:36px; font-weight:900; color:var(--w); line-height:1; text-shadow:var(--glow); }
  .j-clock-dow   { font-family:'Orbitron',monospace; font-size:9px; letter-spacing:2px; color:var(--w3); }

  .j-time-display {
    text-align:center; margin-bottom:10px;
    font-family:'Orbitron',monospace; font-size:20px; font-weight:700;
    color:var(--w); letter-spacing:3px; text-shadow:var(--glow);
  }
  .j-sep { animation: j-blink 1s step-end infinite; }

  .j-storage-row { margin-bottom:7px; }
  .j-storage-label { display:flex; justify-content:space-between; margin-bottom:3px; }
  .j-bar-track { height:3px; background:rgba(255,255,255,0.08); border-radius:2px; overflow:hidden; }
  .j-bar-fill  { height:100%; background:var(--w); box-shadow:0 0 5px rgba(255,255,255,0.3); border-radius:2px; transition:width 2s ease; }
  .j-bar-fill.dim { background:rgba(255,255,255,0.3); box-shadow:none; }

  .j-power-ring {
    width:70px; height:70px; position:relative;
    margin:6px auto; display:flex; align-items:center; justify-content:center;
  }
  .j-power-ring svg { position:absolute; top:0; left:0; animation: j-spinR 8s linear infinite; }
  .j-power-text { text-align:center; z-index:2; }
  .j-power-text .pct { font-family:'Orbitron',monospace; font-size:13px; font-weight:700; color:var(--w); }
  .j-power-text .lbl { font-size:8px; color:var(--w3); letter-spacing:1px; }

  .j-uptime-row { display:flex; justify-content:space-between; align-items:center; padding-top:6px; border-top:1px solid var(--b); }

  .j-center-area { position:absolute; top:0; left:50%; transform:translateX(-50%); width:540px; height:720px; }

  .j-arc-reactor { position:absolute; top:230px; left:50%; transform:translateX(-50%); width:220px; height:220px; }
  .j-arc-reactor svg { width:100%; height:100%; }
  .arc-outer  { animation: j-spin  30s linear infinite; }
  .arc-mid    { animation: j-spinR 18s linear infinite; }
  .arc-inner  { animation: j-spin  10s linear infinite; }

  .j-reactor-scan {
    position:absolute; left:0; right:0; height:2px;
    background:linear-gradient(90deg,transparent,rgba(255,255,255,0.4),transparent);
    animation: j-scan 3s ease-in-out infinite;
  }

  .j-rss-item { display:flex; align-items:center; gap:7px; padding:3px 0; cursor:pointer; transition:all 0.15s; border-bottom:1px solid rgba(255,255,255,0.05); }
  .j-rss-item:hover .j-rss-label { color:var(--w); text-shadow:var(--glow); }
  .j-rss-item:hover .j-rss-dot   { background:var(--w); }
  .j-rss-dot   { width:5px; height:5px; border-radius:50%; background:rgba(255,255,255,0.35); flex-shrink:0; }
  .j-rss-label { font-size:11px; color:var(--w2); }

  .j-note-item { display:flex; align-items:flex-start; gap:6px; padding:3px 0; border-bottom:1px solid rgba(255,255,255,0.05); }
  .j-note-item::before { content:'›'; color:var(--w2); flex-shrink:0; }
  .j-note-text { font-size:10px; color:var(--w2); line-height:1.4; }

  .j-comm-panel { bottom:20px; left:20px; width:210px; }
  .j-net-ring { width:90px; height:90px; position:relative; float:right; margin-left:10px; display:flex; align-items:center; justify-content:center; }
  .j-net-ring svg { position:absolute; top:0; left:0; animation: j-spinR 6s linear infinite; }
  .j-net-text { text-align:center; z-index:2; }
  .j-net-val  { font-family:'Orbitron',monospace; font-size:10px; font-weight:700; color:var(--w); display:block; }
  .j-comm-items { clear:both; }
  .j-comm-item { display:flex; align-items:center; gap:6px; padding:3px 0; cursor:pointer; }
  .j-comm-item:hover .j-comm-label { color:var(--w); }
  .j-comm-arrow { color:var(--w2); font-size:9px; }
  .j-comm-label { font-size:11px; color:var(--w2); }
  .j-emergency-btn { display:flex; align-items:center; gap:6px; padding:4px 8px; border:1px solid rgba(255,255,255,0.2); cursor:pointer; margin-top:6px; }
  .j-emergency-btn:hover { border-color:rgba(255,255,255,0.5); }
  .j-emergency-label { font-family:'Orbitron',monospace; font-size:8px; letter-spacing:2px; color:rgba(255,255,255,0.5); }
  .j-eject-btn { display:flex; align-items:center; gap:6px; padding:4px 8px; border:1px solid var(--b); cursor:pointer; margin-top:4px; }
  .j-eject-label { font-family:'Orbitron',monospace; font-size:8px; letter-spacing:2px; color:var(--w2); }

  .j-ping { width:6px; height:6px; border-radius:50%; background:var(--w); box-shadow:var(--glow); display:inline-block; animation:j-pulse 2s ease-in-out infinite; }

  .j-vis-rect { border:1px solid var(--b2); padding:4px; margin-bottom:6px; position:relative; }
  .j-vis-inner { border:1px solid var(--b); height:50px; position:relative; overflow:hidden; }
  .j-vis-scan  { position:absolute; top:0; left:0; right:0; height:1px; background:var(--w); opacity:0.5; animation:j-scan 2s ease-in-out infinite; }

  .j-sys-bar {
    position:absolute; top:0; left:0; right:0; height:2px;
    background:linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.2) 20%, rgba(255,255,255,0.8) 50%, rgba(255,255,255,0.2) 80%, transparent 100%);
    animation: j-pulse 3s ease-in-out infinite;
  }
`;

const MONTHS = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
const DAYS   = ['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'];

function Brackets({ tl=true, tr=true, bl=true, br=true }) {
  return (
    <>
      {tl && <div className="bracket tl" />}
      {tr && <div className="bracket tr" />}
      {bl && <div className="bracket bl" />}
      {br && <div className="bracket br" />}
    </>
  );
}

function ClockRing({ month, day, dow, ticksRef }) {
  return (
    <div className="j-clock-ring">
      <svg width="130" height="130" viewBox="0 0 130 130">
        <g className="ring-outer">
          <circle cx="65" cy="65" r="60" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1"/>
          <g ref={ticksRef}></g>
        </g>
        <g className="ring-mid">
          <circle cx="65" cy="65" r="48" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" strokeDasharray="4 4"/>
        </g>
        <circle cx="65" cy="65" r="56" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="2"
          strokeDasharray="100 252" strokeDashoffset="0"
          transform="rotate(-90 65 65)" style={{filter:'drop-shadow(0 0 3px #fff)'}}/>
        <circle cx="65" cy="65" r="40" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1"/>
        <circle cx="65" cy="65" r="38" fill="rgba(255,255,255,0.02)" stroke="none"/>
      </svg>
      <div className="j-clock-inner">
        <div className="j-clock-month">{month}</div>
        <div className="j-clock-day">{day}</div>
        <div className="j-clock-dow">{dow}</div>
      </div>
    </div>
  );
}

function LeftPanel({ month, day, dow, hours, minutes, seconds, uptime, ticksRef, storage, battery }) {
  const totalG = storage.total > 0 ? (storage.total / 1e9).toFixed(0) : '--';
  const usedG = storage.used > 0 ? (storage.used / 1e9).toFixed(0) : '--';
  const freeG = storage.total > 0 ? ((storage.total - storage.used) / 1e9).toFixed(0) : '--';
  const usedPct = storage.total > 0 ? Math.round((storage.used / storage.total) * 100) : 0;
  const freePct = storage.total > 0 ? 100 - usedPct : 0;
  const battPct = battery.level != null ? battery.level : '--';
  const battLbl = battery.charging ? 'CHARGING' : battery.level != null ? 'DISCHARGING' : '--';
  const battDash = battery.level != null ? `${(battery.level / 100) * 188} ${188 - (battery.level / 100) * 188}` : '170 18';

  return (
    <div className="j-panel" style={{top:20,left:20,width:210}}>
      <Brackets />
      <ClockRing month={month} day={day} dow={dow} ticksRef={ticksRef} />

      <div className="j-time-display">
        {hours}<span className="j-sep">:</span>{minutes}
        <span style={{fontSize:13,opacity:0.45}}>{seconds}</span>
      </div>

      <div className="j-panel-title">Primary Storage</div>
      <div className="j-storage-row">
        <div className="j-storage-label">
          <span className="j-small">Full Capacity</span>
          <span className="j-value" style={{fontSize:11}}>{totalG} G</span>
        </div>
        <div className="j-bar-track"><div className="j-bar-fill" style={{width:`${usedPct}%`}}/></div>
      </div>
      <div className="j-storage-row">
        <div className="j-storage-label">
          <span className="j-small">Free Capacity</span>
          <span className="j-value" style={{fontSize:11}}>{freeG} G</span>
        </div>
        <div className="j-bar-track"><div className="j-bar-fill dim" style={{width:`${freePct}%`}}/></div>
      </div>

      <div className="j-panel-title" style={{marginTop:8}}>Power</div>
      <div className="j-power-ring">
        <svg width="70" height="70" viewBox="0 0 70 70">
          <circle cx="35" cy="35" r="30" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="4"/>
          <circle cx="35" cy="35" r="30" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="4"
            strokeDasharray={battDash} strokeDashoffset="0"
            transform="rotate(-90 35 35)" style={{filter:'drop-shadow(0 0 4px #fff)'}}/>
          <circle cx="35" cy="35" r="22" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1" strokeDasharray="3 3"/>
        </svg>
        <div className="j-power-text">
          <div className="pct">{battPct}%</div>
          <div className="lbl">{battLbl}</div>
        </div>
      </div>

      <div className="j-uptime-row">
        <span className="j-small">Uptime</span>
        <span className="j-value" style={{fontSize:10}}>{uptime}</span>
      </div>
    </div>
  );
}

function WastePanel() {
  return (
    <div className="j-panel" style={{bottom:200,left:20,width:210}}>
      <Brackets tl={true} tr={false} bl={false} br={true} />
      <div className="j-panel-title">Waste Status</div>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
        <div>
          <div className="j-small">Files</div>
          <div className="j-value">490 FILES</div>
        </div>
        <div className="j-ping"/>
      </div>
    </div>
  );
}

function CommPanel({ netDown, netUp }) {
  return (
    <div className="j-panel j-comm-panel">
      <Brackets tl={true} tr={false} bl={false} br={true} />
      <div className="j-panel-title">Communication</div>
      <div className="j-net-ring">
        <svg width="90" height="90" viewBox="0 0 90 90">
          <circle cx="45" cy="45" r="38" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="6"/>
          <circle cx="45" cy="45" r="38" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="6"
            strokeDasharray="60 180" strokeDashoffset="0"
            transform="rotate(-90 45 45)" style={{filter:'drop-shadow(0 0 4px #fff)'}}/>
          <circle cx="45" cy="45" r="29" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" strokeDasharray="2 4"/>
          <circle cx="45" cy="45" r="20" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.15)" strokeWidth="1"/>
        </svg>
        <div className="j-net-text">
          <span className="j-net-val">{netDown}</span>
          <span className="j-net-val">{netUp}</span>
        </div>
      </div>
      <div className="j-comm-items">
        <div className="j-comm-item"><span className="j-comm-arrow">▶</span><span className="j-comm-label">Browser</span></div>
        <div className="j-comm-item"><span className="j-comm-arrow">▶</span><span className="j-comm-label">Themes</span></div>
        <div className="j-emergency-btn">
          <div style={{width:6,height:6,background:'rgba(255,255,255,0.4)',borderRadius:'50%'}}/>
          <span className="j-emergency-label">Emergency Maneuvers</span>
        </div>
        <div className="j-eject-btn"><span className="j-eject-label">⏏ Eject</span></div>
      </div>
    </div>
  );
}

function climateLabel(humidity) {
  if (humidity >= 80) return 'VERY HUMID';
  if (humidity >= 60) return 'HUMID';
  if (humidity >= 40) return 'MODERATE';
  if (humidity >= 20) return 'DRY';
  return 'ARID';
}

function WeatherBar() {
  const [weather, setWeather] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const OWM_KEY = import.meta.env.VITE_OWM_API_KEY;
    const fetchWeather = async (lat, lon) => {
      try {
        const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${OWM_KEY}`);
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        const cond = data.weather?.[0]?.main ?? 'Unknown';
        const icon = data.weather?.[0]?.icon ?? '';
        setWeather({
          temp: Math.round(data.main.temp),
          tempMax: Math.round(data.main.temp_max),
          tempMin: Math.round(data.main.temp_min),
          humidity: data.main.humidity,
          wind: Math.round((data.wind.speed ?? 0) * 3.6),
          condition: cond,
          city: data.name ?? '',
        });
        
      } catch {}
    };

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => fetchWeather(pos.coords.latitude, pos.coords.longitude),
        () => fetchWeather(40.71, -74.01),
        { timeout: 8000 }
      );
    } else {
      fetchWeather(40.71, -74.01);
    }

    return () => { cancelled = true; };
  }, []);

  const temp = weather?.temp ?? '--';
  const city = weather?.city ?? '';
  const condition = weather?.condition ?? 'Loading...';
  const tempRange = weather ? `${weather.tempMax}° / ${weather.tempMin}°` : '--° / --°';
  const climate = weather ? climateLabel(weather.humidity) : '--';
  const wind = weather ? `${weather.wind} KM/H` : '-- KM/H';


  return (
    <div className="j-panel" style={{position:'absolute',top:10,left:'50%',transform:'translateX(-50%)',width:420,padding:'8px 14px'}}>
      <Brackets />
      <div style={{position:'absolute',right:10,top:'50%',transform:'translateY(-50%)',width:80,height:80}}>
        <svg width="80" height="80" viewBox="0 0 80 80">
          <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="5"/>
          <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth="5"
            strokeDasharray="150 64" strokeDashoffset="0"
            transform="rotate(-90 40 40)" style={{filter:'drop-shadow(0 0 4px #fff)'}}/>
          <circle cx="40" cy="40" r="26" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.15)" strokeWidth="1" strokeDasharray="3 3"/>
        </svg>
        <div style={{position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center',textAlign:'center'}}>
          <div>
            <div style={{fontFamily:'Orbitron',fontSize:20,fontWeight:900,color:'#fff',textShadow:'var(--glow)',lineHeight:1}}>{temp}</div>
            <div style={{fontFamily:'Orbitron',fontSize:9,color:'var(--w2)'}}>°C</div>
          </div>
        </div>
      </div>
      <div style={{marginRight:100}}>
        <div style={{fontFamily:'Orbitron,monospace',fontSize:14,letterSpacing:6,color:'#fff',textShadow:'var(--glow)'}}>{condition}{city ? ` — ${city.toUpperCase()}` : ''}</div>
        <div style={{fontSize:9,letterSpacing:3,color:'var(--w3)',marginBottom:4}}>Atmospheric Analysis</div>
        <div style={{display:'flex',gap:16,marginTop:4}}>
          <div><div className="j-label" style={{fontSize:8}}>TEMPERATURE</div><div className="j-value" style={{fontSize:10}}>{tempRange}</div></div>
          <div><div className="j-label" style={{fontSize:8}}>CLIMATE</div><div className="j-value" style={{fontSize:10}}>{climate}</div></div>
          <div><div className="j-label" style={{fontSize:8}}>WIND</div><div className="j-value" style={{fontSize:10}}>{wind}</div></div>
        </div>
      </div>
    </div>
  );
}

const webLinks = ['gmail','wikipedia','da-rainmeter','da-creatived','lifehacker','io9','gizmodo','kotaku','twitter','facebook','youtube'];

function RightPanel() {
  return (
    <div className="j-panel" style={{top:20,right:20,width:180}}>
      <Brackets />
      <div className="j-panel-title">Web Links</div>
      {webLinks.map(link => (
        <div className="j-rss-item" key={link}>
          <div className="j-rss-dot"/>
          <span className="j-rss-label">{link}</span>
        </div>
      ))}
    </div>
  );
}

function VisualsPanel() {
  return (
    <div className="j-panel" style={{position:'absolute',top:20,right:220,width:160,padding:'10px 12px'}}>
      <Brackets />
      <div className="j-panel-title">Visuals</div>
      <div className="j-vis-rect">
        <div className="j-vis-inner">
          <div className="j-vis-scan"/>
          <svg width="100%" height="100%" viewBox="0 0 148 50" preserveAspectRatio="none">
            <line x1="0" y1="25" x2="148" y2="25" stroke="rgba(255,255,255,0.15)" strokeWidth="1"/>
            <polyline points="0,35 20,20 40,30 60,15 80,28 100,18 120,32 148,22" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="1"/>
            <circle cx="148" cy="22" r="3" fill="#fff"/>
          </svg>
        </div>
      </div>
      <div className="j-label" style={{fontSize:8,marginBottom:2}}>Reader</div>
      <div style={{fontFamily:'Orbitron,monospace',fontSize:10,color:'var(--w2)'}}>timesofindia</div>
      <div style={{height:1,background:'var(--b)',margin:'6px 0'}}/>
      <svg width="100%" height="6" viewBox="0 0 148 6">
        <rect x="0" y="2" width="148" height="2" fill="rgba(255,255,255,0.08)" rx="1"/>
        <rect x="0" y="2" width="90"  height="2" fill="rgba(255,255,255,0.8)"  rx="1"/>
        <circle cx="92" cy="3" r="3" fill="#fff" style={{filter:'drop-shadow(0 0 3px #fff)'}}/>
      </svg>
    </div>
  );
}

const notes = [
  'mail nick fury','beer party with cap and thor','stark expo board meet',
  'richards and sue dinner','training session with thing','boxing practice with happy',
  'armor defence testing w/d rhodey','complete jarvis upgrades','stane follow-up'
];

function NotesPanel() {
  return (
    <div className="j-panel" style={{bottom:20,right:20,width:200}}>
      <Brackets />
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
        <div className="j-panel-title" style={{margin:0,border:'none',padding:0}}>Notes</div>
        <div style={{display:'flex',gap:4}}>
          <div style={{width:10,height:10,background:'rgba(255,255,255,0.5)'}}/>
          <div style={{width:10,height:10,background:'rgba(255,255,255,0.25)'}}/>
          <div style={{width:10,height:10,background:'rgba(255,255,255,0.1)'}}/>
          <div style={{width:16,height:10,border:'1px solid var(--b2)',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center'}}>
            <span style={{fontSize:10,color:'#fff',lineHeight:1}}>+</span>
          </div>
        </div>
      </div>
      {notes.map((n,i) => (
        <div className="j-note-item" key={i}>
          <div className="j-note-text">{n}</div>
        </div>
      ))}
    </div>
  );
}

export default function JarvisHUD({className, children}) {
  const now = new Date();
  const [time, setTime]   = useState(now);
  const loadTime = useRef(Math.floor(Date.now() / 1000));
  const [uptimeSec, setUptimeSec] = useState(0);
  const [netDown, setNetDown] = useState('0.1k');
  const [netUp, setNetUp]     = useState('0.0k');
  const [storage, setStorage] = useState({ total: 0, used: 0 });
  const [battery, setBattery] = useState({ level: null, charging: false });
  const ticksRef = useRef(null);

  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const id = setInterval(() => setUptimeSec(Math.floor(Date.now() / 1000) - loadTime.current), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage.estimate().then(est => {
        setStorage({ total: est.quota || 0, used: est.usage || 0 });
      }).catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (!navigator.getBattery) return;
    let batt;
    const update = () => {
      setBattery({ level: Math.round(batt.level * 100), charging: batt.charging });
    };
    navigator.getBattery().then(b => {
      batt = b;
      update();
      b.addEventListener('chargingchange', update);
      b.addEventListener('levelchange', update);
    }).catch(() => {});
    return () => {
      if (batt) {
        batt.removeEventListener('chargingchange', update);
        batt.removeEventListener('levelchange', update);
      }
    };
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setNetDown((Math.random()*2).toFixed(1)+'k');
      setNetUp((Math.random()*1).toFixed(1)+'k');
    }, 2000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!ticksRef.current) return;
    const g = ticksRef.current;
    g.innerHTML = '';
    for (let i = 0; i < 60; i++) {
      const a = (i * 6) * Math.PI / 180;
      const r1 = i % 5 === 0 ? 56 : 58, r2 = 62;
      const x1=65+r1*Math.sin(a), y1=65-r1*Math.cos(a);
      const x2=65+r2*Math.sin(a), y2=65-r2*Math.cos(a);
      const ln = document.createElementNS('http://www.w3.org/2000/svg','line');
      ln.setAttribute('x1',x1); ln.setAttribute('y1',y1);
      ln.setAttribute('x2',x2); ln.setAttribute('y2',y2);
      ln.setAttribute('stroke', i%5===0 ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.18)');
      ln.setAttribute('stroke-width', i%5===0 ? '2' : '1');
      g.appendChild(ln);
    }
  }, []);

  const h = time.getHours().toString().padStart(2,'0');
  const m = time.getMinutes().toString().padStart(2,'0');
  const s = time.getSeconds().toString().padStart(2,'0');
  const month = MONTHS[time.getMonth()];
  const day   = time.getDate().toString().padStart(2,'0');
  const dow   = DAYS[time.getDay()];

  const ud = Math.floor(uptimeSec/86400);
  const uh = Math.floor((uptimeSec%86400)/3600);
  const um = Math.floor((uptimeSec%3600)/60);
  const uptime = `${ud}d ${uh}h ${um}min`;

  return (
    <>
      <style>{css}</style>
      <div className={`jarvis-root ${className}`}>
        <div className={`hud`}>
          <div className="j-sys-bar"/>
          <LeftPanel month={month} day={day} dow={dow} hours={h} minutes={m} seconds={s} uptime={uptime} ticksRef={ticksRef} storage={storage} battery={battery} />
          <WastePanel />
          <CommPanel netDown={netDown} netUp={netUp} />
          <WeatherBar />
          <div className="j-center-area" style={{ pointerEvents: 'none' }}>
            {children}
          </div>
          <RightPanel />
          <VisualsPanel />
<IronManHologram/>
        </div>
      </div>
    </>
  );
}
