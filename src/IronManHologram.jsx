import { useEffect, useRef } from 'react'
import * as THREE from 'three'

/* ═══════════════════════════════════════════════════════════════════
   Iron Man Hologram — transparent bg, hologram only
   Electric blue (#00d4ff) wireframe + gold (#ffaa00) accents
   Mouse drag → rotate · Scroll → zoom
═══════════════════════════════════════════════════════════════════ */

const BLUE      = 0x00d4ff
const BLUE_DIM  = 0x004466
const BLUE_GLOW = 0x0088bb
const GOLD      = 0xffaa00

function wireMat(color = BLUE, opacity = 0.85) {
  return new THREE.MeshBasicMaterial({ color, wireframe: true, transparent: true, opacity })
}
function lineMat(color = BLUE, opacity = 0.7) {
  return new THREE.LineBasicMaterial({ color, transparent: true, opacity })
}
function edgeMat(color = BLUE, opacity = 0.5) {
  return new THREE.LineBasicMaterial({ color, transparent: true, opacity, linewidth: 1 })
}
function addEdges(geo, group, color = BLUE, opacity = 0.4) {
  const edges = new THREE.EdgesGeometry(geo)
  const line  = new THREE.LineSegments(edges, edgeMat(color, opacity))
  group.add(line)
  return line
}

// ── HELMET ────────────────────────────────────────────────────────
function buildHelmet(group) {
  const helm = new THREE.Group()

  // Cranium dome
  const domGeo = new THREE.SphereGeometry(0.52, 18, 14)
  domGeo.scale(1, 1.1, 0.92)
  helm.add(new THREE.Mesh(domGeo, wireMat(BLUE, 0.14)))
  addEdges(domGeo, helm, BLUE, 0.55)

  // Faceplate — angled trapezoidal block
  const faceGeo = new THREE.BoxGeometry(0.74, 0.64, 0.32)
  faceGeo.translate(0, -0.06, 0.28)
  addEdges(faceGeo, helm, BLUE, 0.72)

  // Brow ridge (thick)
  const browGeo = new THREE.BoxGeometry(0.54, 0.055, 0.08)
  browGeo.translate(0, 0.19, 0.6)
  addEdges(browGeo, helm, BLUE, 0.9)

  // Eye slits — angled, glowing gold
  ;[-0.17, 0.17].forEach(x => {
    const eyeGeo = new THREE.BoxGeometry(0.19, 0.055, 0.05)
    eyeGeo.translate(x, 0.12, 0.61)
    helm.add(new THREE.Mesh(eyeGeo, new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.95 })))
    addEdges(eyeGeo, helm, GOLD, 1.0)

    // Inner glow plane behind each eye
    const glowGeo = new THREE.PlaneGeometry(0.17, 0.04)
    glowGeo.translate(x, 0.12, 0.60)
    helm.add(new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({ color: 0xffdd44, transparent: true, opacity: 0.45, side: THREE.DoubleSide })))
  })

  // Center nose/forehead ridge
  const noseGeo = new THREE.BoxGeometry(0.065, 0.28, 0.07)
  noseGeo.translate(0, 0.04, 0.62)
  addEdges(noseGeo, helm, BLUE_GLOW, 0.7)

  // Cheek panels — angled outward
  ;[-0.3, 0.3].forEach(x => {
    const ckGeo = new THREE.BoxGeometry(0.18, 0.28, 0.22)
    ckGeo.translate(x, -0.04, 0.28)
    addEdges(ckGeo, helm, BLUE_GLOW, 0.52)
  })

  // Lower jaw / chin block
  const jawGeo = new THREE.BoxGeometry(0.52, 0.2, 0.3)
  jawGeo.translate(0, -0.36, 0.25)
  addEdges(jawGeo, helm, BLUE, 0.65)

  // Neck ring
  const neckGeo = new THREE.CylinderGeometry(0.29, 0.34, 0.1, 14)
  neckGeo.translate(0, -0.59, 0)
  addEdges(neckGeo, helm, BLUE, 0.55)

  // Top crest ridge
  const crestGeo = new THREE.BoxGeometry(0.08, 0.25, 0.1)
  crestGeo.translate(0, 0.44, 0.38)
  addEdges(crestGeo, helm, BLUE_GLOW, 0.75)

  // Ear bumps
  ;[-0.53, 0.53].forEach(x => {
    const earGeo = new THREE.SphereGeometry(0.07, 6, 5)
    earGeo.translate(x, 0.08, 0.05)
    addEdges(earGeo, helm, BLUE_DIM, 0.55)
  })

  helm.position.set(0, 1.62, 0)
  group.add(helm)
  return helm
}

// ── CHEST ─────────────────────────────────────────────────────────
function buildChest(group) {
  const chest = new THREE.Group()

  const torsoGeo = new THREE.BoxGeometry(1.12, 0.96, 0.64)
  chest.add(new THREE.Mesh(torsoGeo, wireMat(BLUE, 0.09)))
  addEdges(torsoGeo, chest, BLUE, 0.55)

  // Pec plates
  ;[-0.29, 0.29].forEach(x => {
    const pecGeo = new THREE.BoxGeometry(0.44, 0.38, 0.15)
    pecGeo.translate(x, 0.19, 0.36)
    addEdges(pecGeo, chest, BLUE, 0.68)
  })

  // Sternum center strip
  const sternGeo = new THREE.BoxGeometry(0.12, 0.6, 0.12)
  sternGeo.translate(0, 0.1, 0.36)
  addEdges(sternGeo, chest, BLUE_GLOW, 0.5)

  // Abs segments
  for (let i = 0; i < 3; i++) {
    const absGeo = new THREE.BoxGeometry(0.8, 0.12, 0.16)
    absGeo.translate(0, -0.1 - i * 0.145, 0.3)
    addEdges(absGeo, chest, BLUE_GLOW, 0.5)
  }

  // ── Arc Reactor (Mark III style) ─────────────────────────────
  // Outer ring
  const arcRing = new THREE.TorusGeometry(0.135, 0.026, 10, 32)
  arcRing.translate(0, 0.22, 0.33)
  chest.add(new THREE.Mesh(arcRing, new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, opacity: 0.98 })))

  // Inner glowing disc
  const discGeo = new THREE.CircleGeometry(0.1, 20)
  discGeo.translate(0, 0.22, 0.331)
  chest.add(new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ color: 0x00eeff, transparent: true, opacity: 0.42 })))

  // Triangle inside (Mark III)
  const triShape = new THREE.Shape()
  triShape.moveTo(0, 0.082)
  triShape.lineTo(-0.072, -0.046)
  triShape.lineTo(0.072, -0.046)
  triShape.closePath()
  const triGeo = new THREE.ShapeGeometry(triShape)
  triGeo.translate(0, 0.22, 0.335)
  chest.add(new THREE.Mesh(triGeo, new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.78 })))

  // Small spokes radiating from reactor
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2
    const pts = [
      new THREE.Vector3(Math.cos(angle) * 0.06, 0.22 + Math.sin(angle) * 0.06, 0.332),
      new THREE.Vector3(Math.cos(angle) * 0.13, 0.22 + Math.sin(angle) * 0.13, 0.332),
    ]
    const spokeGeo = new THREE.BufferGeometry().setFromPoints(pts)
    chest.add(new THREE.Line(spokeGeo, new THREE.LineBasicMaterial({ color: BLUE, transparent: true, opacity: 0.6 })))
  }

  // Shoulder collar
  const collarGeo = new THREE.BoxGeometry(1.24, 0.1, 0.56)
  collarGeo.translate(0, 0.53, 0)
  addEdges(collarGeo, chest, BLUE, 0.72)

  // Side ribs
  for (let i = 0; i < 4; i++) {
    ;[-0.57, 0.57].forEach(x => {
      const ribGeo = new THREE.BoxGeometry(0.08, 0.1, 0.52)
      ribGeo.translate(x, 0.16 - i * 0.16, 0)
      addEdges(ribGeo, chest, BLUE_DIM, 0.42)
    })
  }

  chest.position.set(0, 0.72, 0)
  group.add(chest)
  return chest
}

// ── ABDOMEN ───────────────────────────────────────────────────────
function buildAbdomen(group) {
  const abd = new THREE.Group()
  const mainGeo = new THREE.BoxGeometry(0.88, 0.28, 0.54)
  addEdges(mainGeo, abd, BLUE, 0.5)
  for (let i = 0; i < 2; i++) {
    const seg = new THREE.BoxGeometry(0.72, 0.08, 0.48)
    seg.translate(0, -0.1 - i * 0.1, 0)
    addEdges(seg, abd, BLUE_GLOW, 0.4)
  }
  abd.position.set(0, 0.12, 0)
  group.add(abd)
  return abd
}

// ── PELVIS ────────────────────────────────────────────────────────
function buildPelvis(group) {
  const pelvis = new THREE.Group()
  const mainGeo = new THREE.BoxGeometry(0.92, 0.22, 0.52)
  addEdges(mainGeo, pelvis, BLUE, 0.55)
  ;[-0.5, 0.5].forEach(x => {
    const hipGeo = new THREE.BoxGeometry(0.2, 0.28, 0.38)
    hipGeo.translate(x, -0.02, 0)
    addEdges(hipGeo, pelvis, BLUE_GLOW, 0.45)
  })
  const crotchGeo = new THREE.BoxGeometry(0.36, 0.18, 0.38)
  crotchGeo.translate(0, -0.18, 0)
  addEdges(crotchGeo, pelvis, BLUE, 0.4)
  pelvis.position.set(0, -0.24, 0)
  group.add(pelvis)
  return pelvis
}

// ── SHOULDER ──────────────────────────────────────────────────────
function buildShoulder(group, side) {
  const s = side
  const sh = new THREE.Group()
  const paulGeo = new THREE.SphereGeometry(0.27, 12, 10)
  paulGeo.scale(1.2, 0.9, 1)
  sh.add(new THREE.Mesh(paulGeo, wireMat(BLUE, 0.12)))
  addEdges(paulGeo, sh, BLUE, 0.62)
  for (let i = 0; i < 3; i++) {
    const plGeo = new THREE.BoxGeometry(0.44, 0.08, 0.3)
    plGeo.translate(0, -0.08 - i * 0.09, 0)
    addEdges(plGeo, sh, BLUE_GLOW, 0.45)
  }
  sh.position.set(s * 0.76, 1.05, 0)
  group.add(sh)
  return sh
}

// ── UPPER ARM ─────────────────────────────────────────────────────
function buildUpperArm(group, side) {
  const s = side
  const ua = new THREE.Group()
  const cylGeo = new THREE.CylinderGeometry(0.155, 0.135, 0.5, 10)
  ua.add(new THREE.Mesh(cylGeo, wireMat(BLUE, 0.12)))
  addEdges(cylGeo, ua, BLUE, 0.55)
  const platGeo = new THREE.BoxGeometry(0.24, 0.44, 0.08)
  platGeo.translate(0, 0, 0.155)
  addEdges(platGeo, ua, BLUE_GLOW, 0.5)
  ua.position.set(s * 0.78, 0.72, 0)
  group.add(ua)
  return ua
}

// ── ELBOW ─────────────────────────────────────────────────────────
function buildElbow(group, side) {
  const s = side
  const el = new THREE.Group()
  const sphGeo = new THREE.SphereGeometry(0.14, 8, 6)
  addEdges(sphGeo, el, BLUE, 0.6)
  const spikeGeo = new THREE.ConeGeometry(0.04, 0.2, 6)
  spikeGeo.translate(s * 0.15, 0, 0)
  spikeGeo.rotateZ(-s * Math.PI / 2)
  addEdges(spikeGeo, el, GOLD, 0.75)
  el.position.set(s * 0.78, 0.4, 0)
  group.add(el)
  return el
}

// ── FOREARM ───────────────────────────────────────────────────────
function buildForearm(group, side) {
  const s = side
  const fa = new THREE.Group()
  const cylGeo = new THREE.CylinderGeometry(0.13, 0.115, 0.44, 10)
  addEdges(cylGeo, fa, BLUE, 0.55)
  const vpGeo = new THREE.BoxGeometry(0.22, 0.42, 0.08)
  vpGeo.translate(0, 0, 0.14)
  addEdges(vpGeo, fa, BLUE_GLOW, 0.55)
  // Repulsor port
  const repTorus = new THREE.TorusGeometry(0.055, 0.012, 6, 16)
  repTorus.translate(0, -0.22, 0.06)
  repTorus.rotateX(Math.PI / 2)
  fa.add(new THREE.Mesh(repTorus, new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, opacity: 0.9 })))
  fa.position.set(s * 0.78, 0.12, 0)
  group.add(fa)
  return fa
}

// ── HAND ──────────────────────────────────────────────────────────
function buildHand(group, side) {
  const s = side
  const hand = new THREE.Group()
  const palmGeo = new THREE.BoxGeometry(0.22, 0.1, 0.26)
  addEdges(palmGeo, hand, BLUE, 0.6)
  // Repulsor glow
  const repGeo = new THREE.CircleGeometry(0.065, 16)
  repGeo.translate(0, -0.055, 0)
  repGeo.rotateX(-Math.PI / 2)
  hand.add(new THREE.Mesh(repGeo, new THREE.MeshBasicMaterial({ color: 0x00eeff, transparent: true, opacity: 0.65 })))
  // Repulsor ring
  const repRing = new THREE.TorusGeometry(0.065, 0.01, 6, 16)
  repRing.translate(0, -0.055, 0)
  repRing.rotateX(-Math.PI / 2)
  hand.add(new THREE.Mesh(repRing, new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, opacity: 0.9 })))
  // Fingers
  for (let i = 0; i < 4; i++) {
    const fGeo = new THREE.BoxGeometry(0.04, 0.14, 0.04)
    fGeo.translate(-0.08 + i * 0.055, -0.12, 0.1)
    addEdges(fGeo, hand, BLUE, 0.45)
  }
  // Thumb
  const tGeo = new THREE.BoxGeometry(0.04, 0.1, 0.04)
  tGeo.translate(s * 0.12, -0.1, 0.04)
  addEdges(tGeo, hand, BLUE, 0.45)
  hand.position.set(s * 0.78, -0.18, 0)
  group.add(hand)
  return hand
}

// ── THIGH ─────────────────────────────────────────────────────────
function buildThigh(group, side) {
  const s = side
  const th = new THREE.Group()
  const cylGeo = new THREE.CylinderGeometry(0.2, 0.17, 0.58, 12)
  th.add(new THREE.Mesh(cylGeo, wireMat(BLUE, 0.1)))
  addEdges(cylGeo, th, BLUE, 0.5)
  const qpGeo = new THREE.BoxGeometry(0.32, 0.52, 0.1)
  qpGeo.translate(0, 0, 0.19)
  addEdges(qpGeo, th, BLUE_GLOW, 0.5)
  ;[-1, 1].forEach(sx => {
    const spGeo = new THREE.BoxGeometry(0.08, 0.42, 0.28)
    spGeo.translate(sx * 0.2, 0, 0)
    addEdges(spGeo, th, BLUE_DIM, 0.35)
  })
  th.position.set(s * 0.26, -0.66, 0)
  group.add(th)
  return th
}

// ── KNEE ──────────────────────────────────────────────────────────
function buildKnee(group, side) {
  const s = side
  const kn = new THREE.Group()
  const sphGeo = new THREE.SphereGeometry(0.16, 8, 6)
  sphGeo.scale(1.1, 1, 1)
  addEdges(sphGeo, kn, BLUE, 0.6)
  const kpGeo = new THREE.BoxGeometry(0.26, 0.18, 0.1)
  kpGeo.translate(0, 0, 0.16)
  addEdges(kpGeo, kn, GOLD, 0.65)
  kn.position.set(s * 0.26, -1.07, 0)
  group.add(kn)
  return kn
}

// ── SHIN ──────────────────────────────────────────────────────────
function buildShin(group, side) {
  const s = side
  const sh = new THREE.Group()
  const cylGeo = new THREE.CylinderGeometry(0.155, 0.13, 0.5, 10)
  addEdges(cylGeo, sh, BLUE, 0.5)
  const spGeo = new THREE.BoxGeometry(0.28, 0.46, 0.1)
  spGeo.translate(0, 0, 0.155)
  addEdges(spGeo, sh, BLUE_GLOW, 0.55)
  sh.position.set(s * 0.26, -1.4, 0)
  group.add(sh)
  return sh
}

// ── BOOT ──────────────────────────────────────────────────────────
function buildBoot(group, side) {
  const s = side
  const bt = new THREE.Group()
  const ankleGeo = new THREE.BoxGeometry(0.26, 0.18, 0.28)
  addEdges(ankleGeo, bt, BLUE, 0.6)
  const footGeo = new THREE.BoxGeometry(0.26, 0.1, 0.46)
  footGeo.translate(0, -0.12, 0.1)
  addEdges(footGeo, bt, BLUE, 0.6)
  const thrGeo = new THREE.TorusGeometry(0.065, 0.016, 6, 16)
  thrGeo.translate(0, -0.18, 0.1)
  thrGeo.rotateX(Math.PI / 2)
  bt.add(new THREE.Mesh(thrGeo, new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.92 })))
  const toeGeo = new THREE.ConeGeometry(0.04, 0.16, 6)
  toeGeo.rotateX(-Math.PI / 2)
  toeGeo.translate(0, -0.12, 0.32)
  addEdges(toeGeo, bt, GOLD, 0.7)
  bt.position.set(s * 0.26, -1.75, 0)
  group.add(bt)
  return bt
}

// ── SCAN LINE ─────────────────────────────────────────────────────
function buildScanLine(group) {
  const geo = new THREE.PlaneGeometry(2.4, 0.014)
  const mat = new THREE.MeshBasicMaterial({ color: 0x00eeff, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
  const mesh = new THREE.Mesh(geo, mat)
  group.add(mesh)
  return mesh
}

// ── PARTICLES ─────────────────────────────────────────────────────
function buildParticles(scene) {
  const N = 260
  const geo = new THREE.BufferGeometry()
  const pos = new Float32Array(N * 3)
  for (let i = 0; i < N; i++) {
    pos[i*3]   = (Math.random() - 0.5) * 5.8
    pos[i*3+1] = (Math.random() - 0.5) * 5.8
    pos[i*3+2] = (Math.random() - 0.5) * 5.8
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const mat = new THREE.PointsMaterial({ color: 0x00aacc, size: 0.025, transparent: true, opacity: 0.5 })
  const pts = new THREE.Points(geo, mat)
  scene.add(pts)
  return pts
}

// ── GROUND RINGS ──────────────────────────────────────────────────
function buildGroundRing(scene) {
  const g = new THREE.Group()
  for (let r = 0; r < 3; r++) {
    const geo = new THREE.TorusGeometry(0.72 + r * 0.48, 0.006, 4, 80)
    geo.rotateX(Math.PI / 2)
    const mat = new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, opacity: 0.22 - r * 0.05 })
    g.add(new THREE.Mesh(geo, mat))
  }
  const lMat = lineMat(BLUE, 0.18)
  ;[0, Math.PI / 2].forEach(angle => {
    const pts2 = [new THREE.Vector3(-2.0, 0, 0), new THREE.Vector3(2.0, 0, 0)]
    const lineGeo = new THREE.BufferGeometry().setFromPoints(pts2)
    const line = new THREE.Line(lineGeo, lMat)
    line.rotateY(angle)
    g.add(line)
  })
  g.position.y = -2.05
  scene.add(g)
  return g
}

/* ══════════════════════════════════════════════════════════════════
   REACT COMPONENT — hologram only, transparent background
══════════════════════════════════════════════════════════════════ */
export default function IronManHologram() {
  const mountRef   = useRef(null)
  const rafRef     = useRef(null)
  const isDragging = useRef(false)
  const lastMouse  = useRef({ x: 0, y: 0 })
  const rotation   = useRef({ x: 0.1, y: 0 })
  const velocity   = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const el = mountRef.current
    if (!el) return

    const W = 300
    const H = 500

    // Renderer — fully transparent background
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(W, H)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x000000, 0)   // alpha=0 → transparent
    el.appendChild(renderer.domElement)

    const scene  = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 100)
    camera.position.set(0, 0, 5.5)

    scene.add(new THREE.AmbientLight(0x001133, 2))

    const armor = new THREE.Group()
    armor.position.y = 0.3
    scene.add(armor)

    buildHelmet(armor)
    buildChest(armor)
    buildAbdomen(armor)
    buildPelvis(armor)

    ;[-1, 1].forEach(side => {
      buildShoulder(armor, side)
      buildUpperArm(armor, side)
      buildElbow(armor, side)
      buildForearm(armor, side)
      buildHand(armor, side)
      buildThigh(armor, side)
      buildKnee(armor, side)
      buildShin(armor, side)
      buildBoot(armor, side)
    })

    const scanLine = buildScanLine(armor)
    const particles = buildParticles(scene)
    buildGroundRing(scene)

    // Resize
    const onResize = () => {
      const w = el.clientWidth, h = el.clientHeight
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    window.addEventListener('resize', onResize)

    // Drag
    const onDown = (e) => {
      isDragging.current = true
      const src = e.touches ? e.touches[0] : e
      lastMouse.current = { x: src.clientX, y: src.clientY }
      velocity.current  = { x: 0, y: 0 }
    }
    const onMove = (e) => {
      if (!isDragging.current) return
      const src = e.touches ? e.touches[0] : e
      const dx  = src.clientX - lastMouse.current.x
      const dy  = src.clientY - lastMouse.current.y
      velocity.current.x = dy * 0.005
      velocity.current.y = dx * 0.005
      rotation.current.x += dy * 0.005
      rotation.current.y += dx * 0.005
      lastMouse.current = { x: src.clientX, y: src.clientY }
    }
    const onUp = () => { isDragging.current = false }

    const onWheel = (e) => {
      camera.position.z = Math.max(2.5, Math.min(10, camera.position.z + e.deltaY * 0.006))
    }

    el.addEventListener('mousedown',  onDown)
    el.addEventListener('touchstart', onDown, { passive: true })
    window.addEventListener('mousemove', onMove)
    window.addEventListener('touchmove', onMove, { passive: true })
    window.addEventListener('mouseup',   onUp)
    window.addEventListener('touchend',  onUp)
    el.addEventListener('wheel', onWheel, { passive: true })

    // Animate
    let t = 0
    const animate = () => {
      rafRef.current = requestAnimationFrame(animate)
      t += 0.016

      if (!isDragging.current) {
        velocity.current.x *= 0.94
        velocity.current.y *= 0.94
        rotation.current.x += velocity.current.x
        rotation.current.y += velocity.current.y
        if (Math.abs(velocity.current.y) < 0.001) {
          armor.rotation.y = rotation.current.y + Math.sin(t * 0.3) * 0.12
        } else {
          armor.rotation.y = rotation.current.y
        }
      } else {
        armor.rotation.y = rotation.current.y
      }
      armor.rotation.x = Math.max(-1.1, Math.min(1.1, rotation.current.x))

      scanLine.position.y = 2.2 - ((t * 0.7) % 4.4)
      scanLine.material.opacity = 0.35 + 0.15 * Math.sin(t * 3)

      particles.rotation.y = t * 0.04
      particles.rotation.x = t * 0.018

      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(rafRef.current)
      window.removeEventListener('resize',    onResize)
      el.removeEventListener('mousedown',    onDown)
      el.removeEventListener('touchstart',   onDown)
      window.removeEventListener('mousemove',   onMove)
      window.removeEventListener('touchmove',   onMove)
      window.removeEventListener('mouseup',     onUp)
      window.removeEventListener('touchend',    onUp)
      el.removeEventListener('wheel', onWheel)
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement)
      renderer.dispose()
    }
  }, [])

  // Outer div is fully transparent — just a sized canvas mount
  return (
    <div
      ref={mountRef}
      className=" absolute bottom-0! right-0! cursor-grab active:cursor-grabbing select-none"
      style={{ background: 'transparent' }}
    />
  )
}
