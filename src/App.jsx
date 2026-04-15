import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import JarvisHUD from './JarvisHUD.jsx'

// ─── Blob component — self-contained, transparent bg, fixed 300×300 ──────────
function JarvisBlob({ micActiveRef, rawDataRef, onIntensity, onTalking }) {
  const mountRef = useRef(null)

  const isDraggingRef     = useRef(false)
  const lastMouseRef      = useRef({ x: 0, y: 0 })
  const targetRotRef      = useRef({ x: 0, y: 0 })
  const intensityRef      = useRef(0)
  const intensityFastRef  = useRef(0)
  const intensitySlowRef  = useRef(0)
  const smoothedVolRef    = useRef(0)

  useEffect(() => {
    const el = mountRef.current
    if (!el) return

    const SIZE = 500

    const scene  = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000)
    camera.position.z = 1.5
    camera.position.y = 0.1

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setClearColor(0x000000, 0)   // fully transparent
    renderer.setSize(SIZE, SIZE)
    renderer.setPixelRatio(window.devicePixelRatio)
    renderer.domElement.style.background = 'transparent'
    el.appendChild(renderer.domElement)

    const composer = new EffectComposer(renderer)
    composer.addPass(new RenderPass(scene, camera))
    const bloom = new UnrealBloomPass(new THREE.Vector2(SIZE, SIZE), 1.5, 0.4, 0.85)
    bloom.threshold = 0.2; bloom.strength = 1.1; bloom.radius = 0.5
    composer.addPass(bloom)

    // ── Particles ─────────────────────────────────────────────────────────────
    const N   = 600
    const geo = new THREE.BufferGeometry()
    const pos = new Float32Array(N * 3)
    const sz  = new Float32Array(N)
    const off = new Float32Array(N)
    const nX  = new Float32Array(N); const nY = new Float32Array(N); const nZ = new Float32Array(N)
    const oX  = new Float32Array(N); const oY = new Float32Array(N); const oZ = new Float32Array(N)

    for (let i = 0; i < N; i++) {
      const theta = Math.random() * Math.PI * 2
      const phi   = Math.acos(2 * Math.random() - 1)
      const r     = 0.35 + Math.random() * 0.25
      const x = r * Math.sin(phi) * Math.cos(theta)
      const y = r * Math.sin(phi) * Math.sin(theta)
      const z = r * Math.cos(phi)
      pos[i*3]=x; pos[i*3+1]=y; pos[i*3+2]=z
      const len = Math.max(Math.sqrt(x*x+y*y+z*z), 0.001)
      nX[i]=x/len; nY[i]=y/len; nZ[i]=z/len
      oX[i]=x; oY[i]=y; oZ[i]=z
      sz[i]  = 0.01 + Math.random() * 0.012
      off[i] = Math.random() * Math.PI * 2
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('size',     new THREE.BufferAttribute(sz,  1))
    geo.setAttribute('aOffset',  new THREE.BufferAttribute(off, 1))
    geo.setAttribute('aNormX',   new THREE.BufferAttribute(nX,  1))
    geo.setAttribute('aNormY',   new THREE.BufferAttribute(nY,  1))
    geo.setAttribute('aNormZ',   new THREE.BufferAttribute(nZ,  1))
    geo.setAttribute('aOrigX',   new THREE.BufferAttribute(oX,  1))
    geo.setAttribute('aOrigY',   new THREE.BufferAttribute(oY,  1))
    geo.setAttribute('aOrigZ',   new THREE.BufferAttribute(oZ,  1))

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        color:      { value: new THREE.Color(0xffffff) },
        time:       { value: 0 },
        uIntensity: { value: 0 },
      },
      vertexShader: `
        attribute float size;
        attribute float aOffset;
        attribute float aNormX, aNormY, aNormZ;
        attribute float aOrigX, aOrigY, aOrigZ;
        uniform float time, uIntensity;

        vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
        vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
        vec4 permute(vec4 x){return mod289(((x*34.)+10.)*x);}
        vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}

        float snoise(vec3 v){
          const vec2 C=vec2(1./6.,1./3.);
          const vec4 D=vec4(0.,.5,1.,2.);
          vec3 i=floor(v+dot(v,C.yyy));
          vec3 x0=v-i+dot(i,C.xxx);
          vec3 g=step(x0.yzx,x0.xyz);
          vec3 l=1.-g;
          vec3 i1=min(g.xyz,l.zxy);
          vec3 i2=max(g.xyz,l.zxy);
          vec3 x1=x0-i1+C.xxx;
          vec3 x2=x0-i2+C.yyy;
          vec3 x3=x0-D.yyy;
          i=mod289(i);
          vec4 p=permute(permute(permute(
            i.z+vec4(0.,i1.z,i2.z,1.))
            +i.y+vec4(0.,i1.y,i2.y,1.))
            +i.x+vec4(0.,i1.x,i2.x,1.));
          float n_=0.142857142857;
          vec3 ns=n_*D.wyz-D.xzx;
          vec4 j=p-49.*floor(p*ns.z*ns.z);
          vec4 x_=floor(j*ns.z);
          vec4 y_=floor(j-7.*x_);
          vec4 x=x_*ns.x+ns.yyyy;
          vec4 y=y_*ns.x+ns.yyyy;
          vec4 h=1.-abs(x)-abs(y);
          vec4 b0=vec4(x.xy,y.xy);
          vec4 b1=vec4(x.zw,y.zw);
          vec4 s0=floor(b0)*2.+1.;
          vec4 s1=floor(b1)*2.+1.;
          vec4 sh=-step(h,vec4(0.));
          vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
          vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
          vec3 p0=vec3(a0.xy,h.x);
          vec3 p1=vec3(a0.zw,h.y);
          vec3 p2=vec3(a1.xy,h.z);
          vec3 p3=vec3(a1.zw,h.w);
          vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
          p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
          vec4 m=max(.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);
          m=m*m;
          return 105.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
        }

        void main(){
          vec3 orig=vec3(aOrigX,aOrigY,aOrigZ);
          vec3 norm=vec3(aNormX,aNormY,aNormZ);
          float ip=pow(uIntensity,.7);
          float n1=snoise(orig*1.+time*.3);
          float n2=snoise(orig*2.5-time*.5);
          float n3=snoise(orig*4.+time*.8)*.4;
          float combined=n1*.5+n2*.3+n3*.2;
          float idleBreath=sin(time*1.2+aOffset*2.)*.03;
          float volExp=ip*.8;
          float dirBias=.6+norm.y*.4;
          float slowLag=sin(time*.8+aOffset*3.)*.015*(1.-ip);
          float fastLag=sin(time*2.5+aOffset*5.)*.04*ip;
          float chaos=.15+ip*1.2;
          float totalDeform=combined*chaos*dirBias+idleBreath+slowLag+fastLag+volExp*dirBias;
          vec3 p=orig+norm*totalDeform;
          float pulse=1.+ip*.25*sin(time*3.+aOffset);
          p*=pulse;
          vec4 mvPos=modelViewMatrix*vec4(p,1.);
          gl_PointSize=size*(500./-mvPos.z)*(1.+ip*.8);
          gl_Position=projectionMatrix*mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 color;
        uniform float uIntensity;
        void main(){
          float d=length(gl_PointCoord-vec2(.5));
          if(d>.5)discard;
          float alpha=1.-smoothstep(0.,.5,d);
          alpha=mix(alpha*.5,alpha*.85,uIntensity);
          gl_FragColor=vec4(color,alpha);
        }
      `,
      transparent: true,
      blending:    THREE.AdditiveBlending,
      depthWrite:  false,
    })

    const points = new THREE.Points(geo, mat)
    scene.add(points)

    // ── Animate ───────────────────────────────────────────────────────────────
    let time = 0, frameCount = 0, rafId

    const animate = () => {
      rafId = requestAnimationFrame(animate)
      time += 0.016; frameCount++

      const raw = rawDataRef.current
      smoothedVolRef.current = smoothedVolRef.current * 0.8 + raw * 0.15
      let vol = smoothedVolRef.current
      if (vol < 0.02) vol = 0

      let norm = Math.min(vol * 6.0, 1)
      norm = Math.pow(norm, 1.4)

      intensityFastRef.current += (norm - intensityFastRef.current) * 0.2
      intensitySlowRef.current += (norm - intensitySlowRef.current) * 0.05
      const tgt = intensitySlowRef.current * 0.5 + intensityFastRef.current * 0.5
      intensityRef.current += (tgt - intensityRef.current) * 0.1

      const baseRotY = time * 0.001
      const baseRotX = Math.sin(time * 0.3) * 0.0005
      const baseAuto = micActiveRef.current ? intensityRef.current * 0.008 : 0

      points.rotation.x += (targetRotRef.current.x + baseRotX - points.rotation.x) * 0.08
      points.rotation.y += (targetRotRef.current.y + baseRotY + baseAuto - points.rotation.y) * 0.08

      if (frameCount % 3 === 0) {
        onIntensity?.(intensityRef.current)
        if (micActiveRef.current) {
          if (intensityRef.current > 0.18)      onTalking?.(true)
          else if (intensityRef.current < 0.08) onTalking?.(false)
        }
      }

      mat.uniforms.time.value       = time
      mat.uniforms.uIntensity.value = intensityRef.current
      composer.render()
    }
    animate()

    // ── Drag to rotate ────────────────────────────────────────────────────────
    const onDown = (e) => { isDraggingRef.current = true; lastMouseRef.current = { x: e.clientX, y: e.clientY } }
    const onMove = (e) => {
      if (!isDraggingRef.current) return
      targetRotRef.current.x += (e.clientY - lastMouseRef.current.y) * 0.005
      targetRotRef.current.y += (e.clientX - lastMouseRef.current.x) * 0.005
      lastMouseRef.current = { x: e.clientX, y: e.clientY }
    }
    const onUp = () => { isDraggingRef.current = false }

    el.addEventListener('mousedown', onDown)
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)

    return () => {
      cancelAnimationFrame(rafId)
      el.removeEventListener('mousedown', onDown)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement)
      renderer.dispose()
    }
  }, [])

  // Hard-coded 300×300, background transparent — no sizing ambiguity
  return (
    <div
      ref={mountRef}
      style={{
        width:      500,
        height:     500,
        background: 'transparent',
        cursor:     'grab',
        flexShrink: 0,
      }}
    />
  )
}

// ─── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [micActive,   setMicActive]   = useState(false)
  const [typedText, setTypedText]   = useState('')
  const [micLevel,    setMicLevel]    = useState(0)
  const [transcript,  setTranscript]  = useState('')
  const [botReply,    setBotReply]    = useState('')
  const [isTalking,   setIsTalking]   = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [hotKeyMode, setHotKeyMode] = useState('toggle') // 'toggle' or 'hold'
  const [modifierKey, setModifierKey] = useState('')
  const [customKey, setCustomKey] = useState('Space')
  const [isProcessing, setIsProcessing] = useState(false)

  const micActiveRef      = useRef(false)
  const rawDataRef        = useRef(0)
  const audioContextRef   = useRef(null)
  const analyserRef       = useRef(null)
  const timeDomainRef     = useRef(null)
  const isSpeakingRef     = useRef(false)
  const silenceTimerRef   = useRef(null)
  const lastTranscriptRef = useRef('')
  const recognitionRef    = useRef(null)

  const speakTtsFn = (txt) => {
    try {
      const u = new SpeechSynthesisUtterance(txt)
      u.rate = 1.05
      speechSynthesis.speak(u)
    } catch {}
  }

  const processText = async (text) => {
    const lowerText = text.toLowerCase()
    console.log('[Jarvis] Processing:', text)
    
    if (lowerText.startsWith('search ') || (lowerText.startsWith('search for '))) {
      let query = text.substring(7).trim()
      if (lowerText.startsWith('search for ')) {
        query = text.substring(11).trim()
      }
      const reply = `Searching for ${query}, Sir.`
      setBotReply(reply)
      window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, '_blank')
      speakTtsFn(reply)
      isSpeakingRef.current = false
      lastTranscriptRef.current = ''
      setTranscript('')
      return
    } else if (lowerText.startsWith('open ')) {
      let site = text.substring(5).trim().toLowerCase()
      site = site.replace(/ /g, '').replace('dot', '.')
      if (!site.includes('.') && !site.includes('http')) {
        site = site + '.com'
      }
      if (!site.startsWith('http')) {
        site = 'https://' + site
      }
      const reply = `Opening ${site}, Sir.`
      setBotReply(reply)
      speakTtsFn(reply)
      window.open(site, '_blank')
      isSpeakingRef.current = false
      lastTranscriptRef.current = ''
      setTranscript('')
      return
    } else if (lowerText.includes('what time')) {
      const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      const reply = `The time is ${time}, Sir.`
      setBotReply(reply)
      speakTtsFn(reply)
      isSpeakingRef.current = false
      lastTranscriptRef.current = ''
      setTranscript('')
      return
    } else if (lowerText.includes('what date')) {
      const date = new Date().toLocaleDateString()
      const reply = `Today's date is ${date}, Sir.`
      setBotReply(reply)
      speakTtsFn(reply)
      isSpeakingRef.current = false
      lastTranscriptRef.current = ''
      setTranscript('')
      return
    } else if (lowerText.includes('play music') || lowerText.includes('play some music')) {
      const reply = 'Playing music, Sir.'
      setBotReply(reply)
      window.open('https://music.youtube.com', '_blank')
      speakTtsFn(reply)
      isSpeakingRef.current = false
      lastTranscriptRef.current = ''
      setTranscript('')
      return
    } else if (lowerText.startsWith('send email') || lowerText.startsWith('email ')) {
      const emailMatch = text.match(/(?:to|send to)\s+(\S+@\S+|\w+(?:\s+\w+)*)/i)
      if (emailMatch) {
        const email = emailMatch[1].replace(/\s+/g, '')
        const subject = encodeURIComponent('Message from Jarvis')
        window.open(`mailto:${email}?subject=${subject}`, '_blank')
        const reply = `Opening email to ${email}, Sir.`
        setBotReply(reply)
        speakTtsFn(reply)
        isSpeakingRef.current = false
        lastTranscriptRef.current = ''
        setTranscript('')
        return
      }
} else if (lowerText.startsWith('whatsapp') || lowerText.startsWith('send whatsapp') || lowerText.startsWith('message ')) {
      console.log('[Jarvis] Matching WhatsApp command')
      const phoneMatch = text.match(/(\d{10,})/)
      if (phoneMatch) {
        const phone = phoneMatch[1]
        let message = text.replace(/^(whatsapp|send whatsapp|message)\s+\d+\s*/i, '').trim()
        const encodedMsg = message ? encodeURIComponent(message) : ''
        const url = encodedMsg ? `https://wa.me/${phone}?text=${encodedMsg}` : `https://wa.me/${phone}`
        console.log('[Jarvis] Opening WhatsApp URL:', url)
        window.open(url, '_blank')
        const reply = message ? `Sending WhatsApp message, Sir.` : `Opening WhatsApp, Sir.`
        setBotReply(reply)
        speakTtsFn(reply)
        isSpeakingRef.current = false
        lastTranscriptRef.current = ''
        setTranscript('')
        return
      }
    } else if (lowerText.startsWith('send sms') || lowerText.startsWith('send text') || lowerText.startsWith('text ')) {
      console.log('[Jarvis] Matching SMS command')
      const phoneMatch = text.match(/(\d{10,})/)
      if (phoneMatch) {
        const phone = phoneMatch[1]
        let message = text.replace(/^(send sms|send text|text to)\s+\d+\s*/i, '').trim()
        const encodedMsg = message ? encodeURIComponent(message) : ''
        window.open(`sms:${phone}${encodedMsg ? `?body=${encodedMsg}` : ''}`, '_blank')
        const reply = 'Opening SMS, Sir.'
        setBotReply(reply)
        speakTtsFn(reply)
        isSpeakingRef.current = false
        lastTranscriptRef.current = ''
        setTranscript('')
        return
      }
    } else if (lowerText.startsWith('send telegram')) {
      console.log('[Jarvis] Matching Telegram command')
      const phoneMatch = text.match(/(\d{10,})/)
      if (phoneMatch) {
        const phone = phoneMatch[1]
        window.open(`https://t.me/${phone}`, '_blank')
        const reply = 'Opening Telegram, Sir.'
        setBotReply(reply)
        speakTtsFn(reply)
        isSpeakingRef.current = false
        lastTranscriptRef.current = ''
        setTranscript('')
        return
      }
    } else if (lowerText.startsWith('discord')) {
      console.log('[Jarvis] Matching Discord command')
      window.open('https://discord.com/app', '_blank')
      const reply = 'Opening Discord, Sir.'
      setBotReply(reply)
      speakTtsFn(reply)
      isSpeakingRef.current = false
      lastTranscriptRef.current = ''
      setTranscript('')
      return
    } else if (lowerText.startsWith('call ') || lowerText.startsWith('dial ')) {
      console.log('[Jarvis] Matching call command')
      const phoneMatch = text.match(/(\d{10,})/)
      if (phoneMatch) {
        const phone = phoneMatch[1]
        window.open(`tel:${phone}`, '_blank')
        const reply = `Calling ${phone}, Sir.`
        setBotReply(reply)
        speakTtsFn(reply)
        isSpeakingRef.current = false
        lastTranscriptRef.current = ''
        setTranscript('')
        return
      }
    } else if (lowerText.startsWith('send sms') || lowerText.startsWith('text ')) {
      const phoneMatch = text.match(/(\d{10,})/)
      if (phoneMatch) {
        const phone = phoneMatch[1]
        const msgMatch = text.match(/(?:send sms|text\s+to)\s+\d+\s+(.+)$/i)
        const message = msgMatch ? encodeURIComponent(msgMatch[1]) : ''
        window.open(`smsto:${phone}:${message}`, '_blank')
        const reply = 'Opening SMS, Sir.'
        setBotReply(reply)
        speakTtsFn(reply)
        isSpeakingRef.current = false
        lastTranscriptRef.current = ''
        setTranscript('')
        return
      }
    } else if (lowerText.startsWith('send telegram')) {
      const phoneMatch = text.match(/(\d{10,})/)
      if (phoneMatch) {
        const phone = phoneMatch[1]
        window.open(`https://t.me/${phone}`, '_blank')
        const reply = 'Opening Telegram, Sir.'
        setBotReply(reply)
        speakTtsFn(reply)
        isSpeakingRef.current = false
        lastTranscriptRef.current = ''
        setTranscript('')
        return
      }
    } else if (lowerText.startsWith('discord')) {
      window.open('https://discord.com/app', '_blank')
      const reply = 'Opening Discord, Sir.'
      setBotReply(reply)
      speakTtsFn(reply)
      isSpeakingRef.current = false
      lastTranscriptRef.current = ''
      setTranscript('')
      return
    } else if (lowerText.includes('set alarm') || lowerText.includes('remind me')) {
      const reply = 'Setting alarms requires a companion app, Sir. For now, I can open the clock app.'
      setBotReply(reply)
      window.open('https://clock.google.com', '_blank')
      speakTtsFn(reply)
      isSpeakingRef.current = false
      lastTranscriptRef.current = ''
      setTranscript('')
      return
    } else if (lowerText.includes('call ') || lowerText.includes('make a call')) {
      const phoneMatch = text.match(/(\d{10,})/)
      if (phoneMatch) {
        const phone = phoneMatch[1]
        window.open(`tel:${phone}`, '_blank')
        const reply = `Calling ${phone}, Sir.`
        setBotReply(reply)
        speakTtsFn(reply)
        isSpeakingRef.current = false
        lastTranscriptRef.current = ''
        setTranscript('')
        return
      }
    } else if (lowerText.includes('weather')) {
      window.open('https://weather.com', '_blank')
      const reply = 'Checking weather, Sir.'
      setBotReply(reply)
      speakTtsFn(reply)
      isSpeakingRef.current = false
      lastTranscriptRef.current = ''
      setTranscript('')
      return
    }
    
    setTranscript(text); setBotReply('Thinking...')
    setIsProcessing(true)
    try {
      const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY || import.meta.env.VITE_GROQ_API_KEY
      console.log('[Jarvis] Using OpenRouter API')
      
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
          'HTTP-Referer': 'http://localhost:5173',
          'X-Title': 'Jarvis'
        },
        body: JSON.stringify({
          model: 'openai/gpt-oss-120b:free',
          messages: [
            { role: 'system', content: 'You are JARVIS from Iron Man. Always say "Sir". Be concise, formal, helpful.' },
            { role: 'user', content: text }
          ],
          max_tokens: 256,
        }),
      })
      
      if (!res.ok) {
        if (res.status === 429) {
          setBotReply('Rate limited, Sir. Please wait a moment.')
          speakTtsFn('Rate limited, Sir. Please wait a moment.')
          isSpeakingRef.current = false
          return
        }
        throw new Error(`API error: ${res.status}`)
      }
      
      const data = await res.json()
      console.log('[Jarvis] Response:', data)
      
      if (data.error) {
        setBotReply(data.error.message || 'I encountered an error, Sir.')
        speakTtsFn('I encountered an error, Sir.')
        isSpeakingRef.current = false
        return
      }
      
      const reply = data.choices?.[0]?.message?.content?.trim() || 'I couldn\'t process that, Sir.'
      if (true) {
        setBotReply(reply)
        try {
          const res = await fetch('http://localhost:8001/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: reply })
          })
          if (res.ok) {
            const blob = await res.blob()
            const url = URL.createObjectURL(blob)
            const audio = new Audio(url)
            await audio.play()
          } else {
            throw new Error('TTS failed')
          }
        } catch (ttsErr) {
          console.log('[Jarvis] Using browser TTS')
          const utterance = new SpeechSynthesisUtterance(reply)
          utterance.rate = 1.05
          speechSynthesis.speak(utterance)
        }
        isSpeakingRef.current = false
        lastTranscriptRef.current = ''
        setTranscript('')
        setIsProcessing(false)
      }
    } catch (err) {
      console.error('[Jarvis] API Error:', err)
      setBotReply('I encountered an error, Sir.')
      isSpeakingRef.current = false
      setIsProcessing(false)
    }
  }

  useEffect(() => { micActiveRef.current = micActive }, [micActive])

  // ── Microphone ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!micActive) {
      rawDataRef.current = 0; setMicLevel(0)
      audioContextRef.current?.close()
      audioContextRef.current = null; analyserRef.current = null
      return
    }

    let alive = true, stream = null;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        })
        if (!alive) { stream.getTracks().forEach(t => t.stop()); return }

        const Ctx = window.AudioContext || window.webkitAudioContext
        audioContextRef.current = new Ctx()
        if (audioContextRef.current.state === 'suspended') await audioContextRef.current.resume()

        const src = audioContextRef.current.createMediaStreamSource(stream)
        analyserRef.current = audioContextRef.current.createAnalyser()
        analyserRef.current.fftSize = 512
        analyserRef.current.smoothingTimeConstant = 0.85
        src.connect(analyserRef.current)
        timeDomainRef.current = new Float32Array(analyserRef.current.fftSize)

        const tick = () => {
          if (!alive) return
          analyserRef.current?.getFloatTimeDomainData(timeDomainRef.current)
          let sum = 0
          for (const s of timeDomainRef.current) sum += s * s
          rawDataRef.current = Math.sqrt(sum / timeDomainRef.current.length)
          requestAnimationFrame(tick)
        }
        tick()
      } catch (e) {
        console.error('Mic error:', e)
        if (alive) setMicActive(false)
      }
    })()

    return () => {
      alive = false
      stream?.getTracks().forEach(t => t.stop())
      audioContextRef.current?.close()
      audioContextRef.current = null; analyserRef.current = null
    }
  }, [micActive])

  // ── Speech recognition ──────────────────────────────────────────────────────
  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) return

    if (!micActive) {
      try { recognitionRef.current?.stop() } catch {}
      recognitionRef.current = null
      isSpeakingRef.current  = false
      clearTimeout(silenceTimerRef.current)
      setTranscript(''); setBotReply('')
      return
    }

    let alive = true

    const start = () => {
      if (!alive || !micActive) return
      try {
        const r = new SR()
        r.continuous = true; r.interimResults = true
        r.lang = 'en-US'; r.maxAlternatives = 3

        r.onresult = (e) => {
          let fin = '', int = ''
          for (let i = e.resultIndex; i < e.results.length; i++) {
            if (e.results[i].isFinal) fin += e.results[i][0].transcript
            else int += e.results[i][0].transcript
          }
          const cur = fin || int
          setTranscript(cur); lastTranscriptRef.current = cur

if (fin && !isSpeakingRef.current) {
            isSpeakingRef.current = true
            clearTimeout(silenceTimerRef.current)
            const text = lastTranscriptRef.current.trim()
            if (text && alive) {
              silenceTimerRef.current = setTimeout(() => processText(text), 2500)
            }
          }
        }
        r.onerror = (e) => {
          console.log('[Jarvis] Speech error:', e.error)
          if (e.error === 'aborted') return
          if (alive && micActive) {
            setTimeout(() => {
              if (micActive && alive) start()
            }, 500)
          }
        }
        r.onend = () => {
          console.log('[Jarvis] Speech ended, micActive:', micActive, 'alive:', alive)
          if (alive && micActive) {
            setTimeout(() => {
              if (micActive && alive) start()
            }, 100)
          }
        }
        r.start()
        recognitionRef.current = r
      } catch { if (alive && micActive) setTimeout(start, 500) }
    }

    start()
    return () => {
      alive = false
      try { recognitionRef.current?.stop() } catch {}
      recognitionRef.current = null
      clearTimeout(silenceTimerRef.current)
    }
  }, [micActive])

  // ── Keyboard shortcuts ───────────────────────────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e) => {
      const key = e.code === 'Space' ? 'Space' : e.code
      const hasModifier = modifierKey ? (
        (modifierKey === 'ControlLeft' && e.ctrlKey) ||
        (modifierKey === 'ShiftLeft' && e.shiftKey) ||
        (modifierKey === 'AltLeft' && e.altKey)
      ) : true
      
      if (key === customKey && hasModifier && !e.repeat) {
        if (hotKeyMode === 'hold') {
          if (!micActive) setMicActive(true)
        } else {
          setMicActive(v => !v)
        }
      }
    }

    const handleKeyUp = (e) => {
      const key = e.code === 'Space' ? 'Space' : e.code
      if (key === customKey && hotKeyMode === 'hold' && micActive) {
        setMicActive(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [customKey, hotKeyMode, micActive, modifierKey])

// ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div style={{ width: '100%', minHeight: '100vh'}}>
           {/* Settings Modal */}
        {showSettings && (
          <div style={{
            position: 'fixed', inset: 0, zIndex: 1000,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
          }} onClick={() => setShowSettings(false)}>
            <div style={{
              width: 320, background: 'rgba(8,8,12,0.98)', 
              border: '1px solid rgba(0,200,255,0.2)', borderRadius: 16,
              padding: 28, boxShadow: '0 0 60px rgba(0,200,255,0.08), 0 25px 50px rgba(0,0,0,0.6)',
              outline: '1px solid rgba(255,255,255,0.05)'
            }} onClick={e => e.stopPropagation()}>
              <div style={{ fontFamily: "'Orbitron', monospace", fontSize: 14, color: '#fff', marginBottom: 24, letterSpacing: 4, textAlign: 'center', textShadow: '0 0 20px rgba(0,200,255,0.5)' }}>
                SETTINGS
              </div>
              
              {/* Mode */}
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.5)', marginBottom: 8, letterSpacing: 2 }}>MODE</div>
                <select 
                  value={hotKeyMode} 
                  onChange={(e) => setHotKeyMode(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)', color: '#fff', borderRadius: 8, fontFamily: "'Orbitron', monospace", fontSize: 11, cursor: 'pointer' }}
                >
                  <option value="toggle">Toggle (Press to On/Off)</option>
                  <option value="hold">Hold to Talk (Release to send)</option>
                </select>
              </div>

              {/* Modifier Key */}
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.5)', marginBottom: 8, letterSpacing: 2 }}>MODIFIER</div>
                <select 
                  value={modifierKey}
                  onChange={(e) => setModifierKey(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)', color: '#fff', borderRadius: 8, fontFamily: "'Orbitron', monospace", fontSize: 11, cursor: 'pointer' }}
                >
                  <option value="">(None)</option>
                  <option value="ControlLeft">Control</option>
                  <option value="ShiftLeft">Shift</option>
                  <option value="AltLeft">Alt</option>
                </select>
              </div>

              {/* Key Binding */}
              <div style={{ marginBottom: 24 }}>
                <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.5)', marginBottom: 8, letterSpacing: 2 }}>KEY</div>
                <button 
                  onKeyDown={(e) => { e.preventDefault(); setCustomKey(e.code === 'Space' ? 'Space' : e.code) }}
                  onClick={() => setCustomKey('Press Any Key...')}
                  style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(0,200,255,0.3)', color: customKey === 'Press Any Key...' ? 'rgba(255,255,255,0.4)' : '#00d4ff', borderRadius: 8, fontFamily: "'Orbitron', monospace", fontSize: 12, cursor: 'pointer', textAlign: 'center', boxShadow: '0 0 10px rgba(0,200,255,0.1)' }}
                >
                  {customKey === 'Space' ? 'SPACEBAR' : customKey.replace('Key', '').replace('Digit', '')}
                </button>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: 12 }}>
                <button
                  onClick={() => setShowSettings(false)}
                  style={{ flex: 1, padding: '12px', background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: 'rgba(255,255,255,0.7)', borderRadius: 8, fontFamily: "'Orbitron', monospace", fontSize: 10, letterSpacing: 2, cursor: 'pointer' }}
                >
                  CLOSE
                </button>
                <button
                  onClick={() => setShowSettings(false)}
                  style={{ flex: 1, padding: '12px', background: 'rgba(0,200,255,0.12)', border: '1px solid rgba(0,200,255,0.5)', color: '#00d4ff', borderRadius: 8, fontFamily: "'Orbitron', monospace", fontSize: 10, letterSpacing: 2, cursor: 'pointer', boxShadow: '0 0 15px rgba(0,200,255,0.15)' }}
                >
                  SAVE
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Settings Button */}
        <button
          onClick={() => setShowSettings(v => !v)}
          style={{
            position: 'absolute', top: 20, left: '30%', zIndex: 50,
            padding: '8px 14px', background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.15)', color: 'rgba(255,255,255,0.7)',
            fontFamily: "'Orbitron', monospace", fontSize: 9, letterSpacing: '0.2em',
            borderRadius: 6, cursor: 'pointer', pointerEvents: 'all',
          }}
        >
          ⚙ SETTINGS
        </button>

      <JarvisHUD className="min-h-screen! relative!">

   
        {/*
         * Center column — stretches full height, flex column, items centered.
         * No child uses absolute positioning so nothing collapses to 0 width.
         */}
        <div
          style={{
            position:        'absolute',
            top:             '15%',
            left:            '50%',
            transform:       'translateX(-50%)',
            height:          '100%',
            display:         'flex',
            flexDirection:   'column',
            alignItems:      'center',
            justifyContent:  'center',
            zIndex:          10,
            pointerEvents:   'none',    // pass-through by default
          }}
        >
          {/* Title */}
          <div style={{ textAlign: 'center', marginBottom: 6, pointerEvents: 'none' }}>
            <h1 style={{
              fontFamily:    "'Orbitron', monospace",
              fontSize:      36,
              fontWeight:    900,
              color:         'rgba(255,255,255,0.9)',
              letterSpacing: '0.3em',
              textShadow:    '0 0 20px rgba(255,255,255,0.8), 0 0 40px rgba(255,255,255,0.5)',
              margin:        0,
            }}>
              JARVIS
            </h1>
            <p style={{
              fontFamily:    "'Orbitron', monospace",
              fontSize:      9,
              letterSpacing: '0.45em',
              color:         'rgba(255,255,255,0.35)',
              marginTop:     4,
              margin:        0,
              paddingTop:    4,
            }}>
              VOICE ASSISTANT
            </p>
          </div>

          {/* ── BLOB — 500×500 explicit, transparent, draggable ── */}
          <div style={{ pointerEvents: 'all' }}>
            <JarvisBlob
              micActiveRef={micActiveRef}
              rawDataRef={rawDataRef}
              onIntensity={setMicLevel}
              onTalking={setIsTalking}
            />
          </div>

          {/* Mic level bar */}
          {micActive && (
            <div style={{
              width: 200, height: 4, marginTop: 10,
              background: 'rgba(255,255,255,0.1)',
              borderRadius: 4, overflow: 'hidden',
            }}>
              <div style={{
                height: '100%', background: '#fff',
                borderRadius: 4, transition: 'width 100ms',
                width: `${micLevel * 100}%`,
              }} />
            </div>
          )}

          {/* Bot reply */}
          {(micActive || botReply) && (
            <p style={{
              marginTop:     10,
              fontFamily:    "'Orbitron', monospace",
              fontSize:      10,
              color:         '#00d4ff',
              textShadow:    '0 0 10px rgba(0,212,255,0.8)',
              letterSpacing: '0.05em',
              textAlign:     'center',
              maxWidth:      320,
              pointerEvents: 'none',
            }}>
              {isProcessing ? 'Processing...' : botReply}
            </p>
          )}

          {/* Start / Stop button */}
          <button
            onClick={() => setMicActive(v => !v)}
            style={{
              marginTop:      14,
              padding:        '6px 28px',
              background:     'rgba(255,255,255,0.07)',
              border:         `1px solid ${micActive ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.25)'}`,
              color:          micActive ? '#fff' : 'rgba(255,255,255,0.75)',
              fontFamily:     "'Orbitron', monospace",
              fontSize:       10,
              letterSpacing:  '0.25em',
              borderRadius:   8,
              cursor:         'pointer',
              backdropFilter: 'blur(4px)',
              whiteSpace:     'nowrap',
              transition:     'all 0.2s',
              pointerEvents:  'all',
            }}
          >
            {hotKeyMode === 'hold' ? (micActive ? 'SPEAK NOW...' : `HOLD ${customKey}`) : (micActive ? (isTalking ? 'LISTENING...' : transcript || 'READY') : `START (${customKey})`)}
          </button>

   
        </div>

      </JarvisHUD>
             {/* Text input */}
          <div style={{ marginTop: 12, display: 'flex', gap: 6, position: 'absolute', bottom: 40, left: '50%', transform: 'translateX(-50%)',
                zIndex: 99999999999, maxWidth: 400, marginLeft: 'auto', marginRight: 'auto', pointerEvents: 'all' }}>
            <input
              type="text"
              value={typedText}
              onChange={(e) => setTypedText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && typedText.trim()) {
                  processText(typedText.trim())
                  setTypedText('')
                  setMicActive(true)
                }
              }}
              placeholder="Or type here..."
              style={{
                flex: 1,
                padding: '8px 12px',
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: 6,
                color: '#fff',
                fontFamily: "'Orbitron', monospace",
                fontSize: 10,
                outline: 'none',
                letterSpacing: '0.1em',
            
              }}
            />
            <button
              onClick={() => {
                if (typedText.trim()) {
                  processText(typedText.trim())
                  setTypedText('')
                  setMicActive(true)
                }
              }}
              style={{
                padding: '8px 14px',
                background: 'rgba(0,212,255,0.2)',
                border: '1px solid rgba(0,212,255,0.5)',
                borderRadius: 6,
                color: '#00d4ff',
                fontFamily: "'Orbitron', monospace",
                fontSize: 10,
                letterSpacing: '0.1em',
                cursor: 'pointer',
              }}
            >
              SEND
            </button>
          </div>
    </div>
  )
}
