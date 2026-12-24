/**
 * Pemilih kursi 3D. Denah (Event.layout) hanya berisi parameter; semua geometri dibangun di sini:
 * kurva superellipse mengelilingi lapangan, dibagi jadi blok, lalu kursi diletakkan baris demi baris
 * dengan jarak dan ketinggian yang naik ke belakang.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface TierDef {
  key: string; code: number; name: string; typeId: string;
  sections: number; rows: number; perRow: number;
  offset: number; rowDepth: number; rise: number; baseHeight: number;
}
export interface StadiumLayout {
  kind: 'stadium'; stage: boolean; closedSections: number[];
  pitch: { width: number; depth: number };
  ring: { a: number; b: number; exponent: number };
  tiers: TierDef[];
}

export interface SeatInfo {
  key: string; section: string; row: number; number: number; tier: TierDef; index: number;
  pos: THREE.Vector3; inward: THREE.Vector3;
}
export interface SectionInfo {
  code: string; tier: TierDef; index: number; closed: boolean;
  center: THREE.Vector3; inward: THREE.Vector3; width: number;
  seats: SeatInfo[]; slab: THREE.Mesh; mesh: THREE.InstancedMesh | null;
}

export type Mode = 'overview' | 'section' | 'seat';

export interface Callbacks {
  hoverSection(code: string | null, x: number, y: number): void;
  hoverSeat(key: string | null, x: number, y: number): void;
  pickSection(code: string): void;
  pickSeat(key: string): void;
}

export interface Options {
  layout: StadiumLayout;
  /** Warna tiap kategori tiket (typeId -> hex). */
  colors: Record<string, string>;
  stageTitle?: string;
  /** Tanpa putaran otomatis (mis. untuk pengguna yang mematikan animasi). */
  still?: boolean;
  /** Suasana siang (mode terang); selain itu malam. */
  day?: boolean;
  /** Untuk stadion di tengah halaman: roda mouse dan geser vertikal tetap menggulir halaman. */
  embedded?: boolean;
  callbacks: Callbacks;
}

export interface Stadium {
  sections: Map<string, SectionInfo>;
  seats: Map<string, SeatInfo>;
  showOverview(): void;
  showSection(code: string): void;
  showSeat(key: string): void;
  setTaken(taken: Set<string>): void;
  setSelected(selected: Set<string>): void;
  /** Jeda atau lanjutkan render, mis. saat scene keluar dari layar. */
  setActive(active: boolean): void;
  dispose(): void;
}

const TAKEN = new THREE.Color('#2a3144');
const SELECTED = new THREE.Color('#3cd7f0');
const HOVER = new THREE.Color('#ffffff');
const TAKEN_DAY = new THREE.Color('#8d8a93');
const SELECTED_DAY = new THREE.Color('#0891b2');
const NIGHT = 0x0c0c0e;
const DAY_SKY = 0xcfe6f7;
const SKIN = ['#f1c9a5', '#d9a577', '#b97f56', '#8d5a3b', '#e8b48e'].map((c) => new THREE.Color(c));
const SHIRTS = ['#e4572e', '#f3a712', '#2e86ab', '#3b7d4f', '#f4f1de', '#8e5572', '#33415c', '#d1495b', '#66a5ad', '#efc7c2'].map((c) => new THREE.Color(c));
/** Acak tapi tetap: orang yang sama duduk di kursi yang sama setiap kali digambar. */
const pick = <T,>(list: T[], n: number) => list[Math.abs(Math.imul(n + 7, 2654435761) >> 8) % list.length];

const sgn = (v: number) => (v < 0 ? -1 : 1);
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const pad2 = (n: number) => String(n).padStart(2, '0');

/** Kurva tertutup superellipse yang diparameterkan menurut panjang busur. */
class Ring {
  private xs: number[] = [];
  private zs: number[] = [];
  private cum: number[] = [0];
  length = 0;
  constructor(private a: number, private b: number, private n: number) {
    const m = 4000;
    for (let i = 0; i <= m; i += 1) {
      const th = (i / m) * Math.PI * 2;
      const c = Math.cos(th);
      const s = Math.sin(th);
      this.xs.push(a * sgn(c) * Math.pow(Math.abs(c), 2 / n));
      this.zs.push(b * sgn(s) * Math.pow(Math.abs(s), 2 / n));
      if (i) this.cum.push(this.cum[i - 1] + Math.hypot(this.xs[i] - this.xs[i - 1], this.zs[i] - this.zs[i - 1]));
    }
    this.length = this.cum[m];
  }
  /** Titik pada kurva di posisi t (0..1, melingkar), beserta normal keluar. */
  at(t: number) {
    const target = (((t % 1) + 1) % 1) * this.length;
    let lo = 0;
    let hi = this.cum.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (this.cum[mid] <= target) lo = mid; else hi = mid;
    }
    const f = (target - this.cum[lo]) / Math.max(1e-9, this.cum[hi] - this.cum[lo]);
    const x = this.xs[lo] + (this.xs[hi] - this.xs[lo]) * f;
    const z = this.zs[lo] + (this.zs[hi] - this.zs[lo]) * f;
    const gx = sgn(x) * Math.pow(Math.abs(x), this.n - 1) / Math.pow(this.a, this.n);
    const gz = sgn(z) * Math.pow(Math.abs(z), this.n - 1) / Math.pow(this.b, this.n);
    const len = Math.hypot(gx, gz) || 1;
    return { x, z, nx: gx / len, nz: gz / len };
  }
}

type Profile = [number, number][];

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createStadium(host: HTMLElement, options: Options): Stadium {
  const { layout, colors, callbacks } = options;
  const day = Boolean(options.day);
  const SKY = day ? DAY_SKY : NIGHT;
  const S = layout.tiers[0].sections;
  const ring = new Ring(layout.ring.a, layout.ring.b, layout.ring.exponent);
  const closed = new Set(layout.closedSections);

  // ---------- renderer dan scene
  // Resolusi adaptif: mulai dari kualitas tinggi, turun otomatis kalau perangkat tidak mencapai ~45 fps.
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const maxRatio = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 1.75);
  const minRatio = 0.75;
  let ratio = maxRatio;
  const renderer = new THREE.WebGLRenderer({ antialias: maxRatio < 2, powerPreference: 'high-performance' });
  renderer.setPixelRatio(ratio);
  renderer.setClearColor(SKY);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = day ? 1.05 : 1.2;
  renderer.domElement.style.cssText = `display:block;width:100%;height:100%;touch-action:${options.embedded ? 'pan-y' : 'none'};outline:none`;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(SKY, 0.0021);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1800);

  scene.add(day ? new THREE.HemisphereLight(0xffffff, 0x8f9a80, 1.7) : new THREE.HemisphereLight(0xa9bce6, 0x1d1a20, 1.35));
  // Siang: matahari sore yang hangat. Malam: cahaya bulan.
  const moon = new THREE.DirectionalLight(day ? 0xffe3b8 : 0x8fb0ff, day ? 1.9 : 0.7);
  moon.position.set(-80, 120, 60);
  scene.add(moon);

  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(o: T) => { disposables.push(o); return o; };

  // ---------- bangun permukaan dari profil (jarak keluar, tinggi) yang disapukan sepanjang kurva
  function strip(profile: Profile, t0: number, t1: number, segs: number, uRepeat = 1) {
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const cols = profile.length;
    for (let i = 0; i <= segs; i += 1) {
      const t = t0 + ((t1 - t0) * i) / segs;
      const p = ring.at(t);
      profile.forEach(([d, y], j) => {
        pos.push(p.x + p.nx * d, y, p.z + p.nz * d);
        uv.push((i / segs) * uRepeat, cols > 1 ? j / (cols - 1) : 0);
      });
    }
    for (let i = 0; i < segs; i += 1) {
      for (let j = 0; j < cols - 1; j += 1) {
        const a = i * cols + j;
        const b = a + 1;
        const c = a + cols;
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return track(g);
  }

  const concrete = track(new THREE.MeshStandardMaterial({ color: day ? 0xd8d2c6 : 0x252b3c, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }));
  const deck = track(new THREE.MeshStandardMaterial({ color: day ? 0xbfb7a8 : 0x313a50, roughness: 0.9, side: THREE.DoubleSide }));

  // ---------- tanah, lapangan, kota
  const ground = new THREE.Mesh(
    track(new THREE.CircleGeometry(900, 48)),
    track(new THREE.MeshStandardMaterial({ color: day ? 0xaebf94 : 0x121118, roughness: 1 })),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  scene.add(ground);

  const { width: pw, depth: pd } = layout.pitch;
  const pitchTex = track(canvasTexture(1024, 660, (g) => {
    for (let i = 0; i < 14; i += 1) {
      g.fillStyle = i % 2 ? '#14773f' : '#106a37';
      g.fillRect((i * 1024) / 14, 0, 1024 / 14 + 1, 660);
    }
    g.strokeStyle = 'rgba(255,255,255,.85)';
    g.lineWidth = 4;
    g.strokeRect(22, 22, 980, 616);
    g.beginPath(); g.moveTo(512, 22); g.lineTo(512, 638); g.stroke();
    g.beginPath(); g.arc(512, 330, 78, 0, Math.PI * 2); g.stroke();
    g.strokeRect(22, 150, 150, 360); g.strokeRect(852, 150, 150, 360);
    g.strokeRect(22, 240, 56, 180); g.strokeRect(946, 240, 56, 180);
  }));
  const pitch = new THREE.Mesh(
    track(new THREE.PlaneGeometry(pw + 6, pd + 6)),
    track(new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.9, emissive: 0x0b5a2c, emissiveIntensity: day ? 0.22 : 0.55 })),
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.y = 0.02;
  scene.add(pitch);

  // siang: pepohonan di sekitar stadion
  if (day) {
    const n = 420;
    const crown = new THREE.InstancedMesh(track(new THREE.IcosahedronGeometry(3.2, 0)), track(new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true })), n);
    const greens = ['#5f8f4e', '#76a35b', '#4d7c49', '#8fb06a'].map((c) => new THREE.Color(c));
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const r = 150 + Math.pow(Math.random(), 0.8) * 330;
      const k = 0.6 + Math.random() * 0.9;
      o.position.set(Math.cos(ang) * r, 2.6 * k, Math.sin(ang) * r);
      o.scale.set(k, k, k);
      o.updateMatrix();
      crown.setMatrixAt(i, o.matrix);
      crown.setColorAt(i, pick(greens, i));
    }
    scene.add(crown);
    disposables.push({ dispose: () => crown.dispose() });
  }

  // lampu kota di kejauhan
  if (!day) {
    const n = 2600;
    const p = new Float32Array(n * 3);
    const c = new Float32Array(n * 3);
    const palette = [new THREE.Color('#ffd9a0'), new THREE.Color('#fff2d8'), new THREE.Color('#9cc4ff'), new THREE.Color('#ff9a7a')];
    for (let i = 0; i < n; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const r = 230 + Math.pow(Math.random(), 0.7) * 520;
      p.set([Math.cos(ang) * r, Math.random() * Math.random() * 26, Math.sin(ang) * r], i * 3);
      const col = palette[Math.floor(Math.random() * palette.length)].clone().multiplyScalar(0.55 + Math.random() * 0.6);
      c.set([col.r, col.g, col.b], i * 3);
    }
    const g = track(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    scene.add(new THREE.Points(g, track(new THREE.PointsMaterial({ size: 2.4, vertexColors: true, sizeAttenuation: true, fog: false, transparent: true, opacity: 0.9 }))));
  }

  // ---------- badan tribun, geladak antar tingkat, atap, fasad
  const glowStrip = track(canvasTexture(256, 64, (g) => {
    g.fillStyle = day ? '#e9e4da' : '#14121a'; g.fillRect(0, 0, 256, 64);
    g.fillStyle = day ? '#9fb6c9' : '#1d2334';
    for (let x = 0; x < 256; x += 16) g.fillRect(x + 2, 6, 12, 52);
    g.fillStyle = day ? '#c4d8e8' : '#ffdca0';
    for (let x = 0; x < 256; x += 16) for (let y = 10; y < 56; y += 14) if (Math.random() < 0.28) g.fillRect(x + 5, y, 6, 7);
  }));
  glowStrip.wrapS = THREE.RepeatWrapping;
  const facadeMat = track(new THREE.MeshStandardMaterial({ map: glowStrip, emissiveMap: glowStrip, emissive: 0xffffff, emissiveIntensity: day ? 0.1 : 0.9, roughness: 1, side: THREE.DoubleSide }));

  const topY = (tier: TierDef) => tier.baseHeight + (tier.rows - 1) * tier.rise;
  const dIn = (tier: TierDef) => tier.offset - 0.3;
  const dOut = (tier: TierDef) => tier.offset + 0.45 + (tier.rows - 1) * tier.rowDepth + 0.6;
  const yAt = (tier: TierDef, d: number) => tier.baseHeight - 0.02 + ((d - (tier.offset + 0.45)) * tier.rise) / tier.rowDepth;

  const bowl = new THREE.Group();
  scene.add(bowl);
  layout.tiers.forEach((tier, i) => {
    const d0 = dIn(tier);
    const d1 = dOut(tier);
    const body: Profile = [[d0, 0], [d0, yAt(tier, d0)], [d1, yAt(tier, d1)], [d1, 0]];
    bowl.add(new THREE.Mesh(strip(body, 0, 1, 360), concrete));
    const next = layout.tiers[i + 1];
    if (next) bowl.add(new THREE.Mesh(strip([[d1, yAt(tier, d1)], [dIn(next), yAt(next, dIn(next))]], 0, 1, 360), deck));
  });
  const outer = layout.tiers[layout.tiers.length - 1];
  const roofY = topY(outer) + 5;
  const lastOut = dOut(outer);
  bowl.add(new THREE.Mesh(strip([[lastOut, yAt(outer, lastOut)], [lastOut, roofY], [lastOut + 7, roofY]], 0, 1, 360), concrete));
  bowl.add(new THREE.Mesh(strip([[lastOut + 7, roofY + 0.2], [lastOut + 7, 0]], 0, 1, 360, 40), facadeMat));

  // cincin cahaya di tepi atap
  {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 360; i += 1) {
      const p = ring.at(i / 360);
      pts.push(new THREE.Vector3(p.x + p.nx * lastOut, roofY + 0.4, p.z + p.nz * lastOut));
    }
    const tube = track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 480, 0.45, 6, true));
    bowl.add(new THREE.Mesh(tube, track(new THREE.MeshBasicMaterial({ color: day ? 0xffffff : 0xcfeaff, fog: false }))));
    const halo = track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 240, 1.8, 6, true));
    if (!day) bowl.add(new THREE.Mesh(halo, track(new THREE.MeshBasicMaterial({ color: 0x5fa8ff, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending }))));
  }

  // ---------- lampu sorot di empat sudut
  const glowTex = track(canvasTexture(128, 128, (g) => {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,244,214,1)');
    grad.addColorStop(0.25, 'rgba(255,225,160,.55)');
    grad.addColorStop(1, 'rgba(255,225,160,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  }));
  const towers: [number, number][] = [[0.125, 1], [0.375, 1], [0.625, 1], [0.875, 1]];
  towers.forEach(([t]) => {
    const p = ring.at(t);
    const d = lastOut + 3;
    const x = p.x + p.nx * d;
    const z = p.z + p.nz * d;
    const h = roofY + 12;
    const mast = new THREE.Mesh(track(new THREE.CylinderGeometry(0.5, 0.8, h, 8)), concrete);
    mast.position.set(x, h / 2, z);
    scene.add(mast);
    const panel = new THREE.Mesh(track(new THREE.BoxGeometry(9, 4.5, 1)), track(new THREE.MeshBasicMaterial({ color: 0xfff3d2, fog: false })));
    panel.position.set(x, h + 2, z);
    panel.lookAt(0, 0, 0);
    scene.add(panel);
    const glow = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.8 })));
    glow.scale.set(20, 20, 1);
    glow.position.set(x - p.nx * 2, h + 2, z - p.nz * 2);
    if (day) return;
    scene.add(glow);
    const light = new THREE.PointLight(0xffe6b0, 1.6, 190, 1.4);
    light.position.set(x - p.nx * 8, h - 2, z - p.nz * 8);
    scene.add(light);
  });

  // ---------- panggung (konser)
  const stageFront = new THREE.Vector3(0, 3, 0);
  if (layout.stage) {
    const sx = -pw / 2 + 5;
    const stage = new THREE.Group();
    stage.position.set(sx, 0, 0);
    const deckMesh = new THREE.Mesh(track(new THREE.BoxGeometry(18, 1.8, 30)), track(new THREE.MeshStandardMaterial({ color: 0x151a26, roughness: 0.6 })));
    deckMesh.position.y = 0.9;
    stage.add(deckMesh);
    const runway = new THREE.Mesh(track(new THREE.BoxGeometry(16, 1.2, 4)), track(new THREE.MeshStandardMaterial({ color: 0x151a26, roughness: 0.6 })));
    runway.position.set(17, 0.6, 0);
    stage.add(runway);
    const screenTex = track(canvasTexture(1024, 400, (g) => {
      const grad = g.createLinearGradient(0, 0, 1024, 400);
      grad.addColorStop(0, '#2f9bf5'); grad.addColorStop(0.5, '#3cd7f0'); grad.addColorStop(1, '#ff6f59');
      g.fillStyle = grad; g.fillRect(0, 0, 1024, 400);
      g.fillStyle = 'rgba(0,0,0,.28)';
      for (let y = 0; y < 400; y += 8) g.fillRect(0, y, 1024, 3);
      g.fillStyle = '#fff';
      g.font = '800 92px "Bricolage Grotesque Variable", system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText((options.stageTitle ?? 'LIVE').toUpperCase(), 512, 200);
    }));
    const screen = new THREE.Mesh(track(new THREE.PlaneGeometry(30, 11.7)), track(new THREE.MeshBasicMaterial({ map: screenTex, fog: false, side: THREE.DoubleSide })));
    screen.rotation.y = Math.PI / 2;
    screen.position.set(-8, 8.2, 0);
    stage.add(screen);
    for (const z of [-15.5, 15.5]) {
      const tower = new THREE.Mesh(track(new THREE.BoxGeometry(1, 16, 1)), concrete);
      tower.position.set(-8, 8, z);
      stage.add(tower);
    }
    const truss = new THREE.Mesh(track(new THREE.BoxGeometry(1, 0.9, 32)), track(new THREE.MeshStandardMaterial({ color: 0x2a3042, metalness: 0.5, roughness: 0.4 })));
    truss.position.set(2, 15, 0);
    stage.add(truss);
    const beamColors = [0x2f9bf5, 0xff6f59, 0x3cd7f0, 0x8cebfa, 0x2f9bf5, 0xff6f59];
    beamColors.forEach((c, i) => {
      const z = -13 + i * 5.2;
      const cone = new THREE.Mesh(
        track(new THREE.ConeGeometry(4.2, 34, 16, 1, true)),
        track(new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })),
      );
      cone.position.set(2 + (i % 2 ? 6 : 3), 15 - 17, z);
      cone.rotation.z = (i % 2 ? 1 : -1) * 0.25;
      if (!day) stage.add(cone);
      const lamp = new THREE.Mesh(track(new THREE.SphereGeometry(0.5, 8, 8)), track(new THREE.MeshBasicMaterial({ color: c, fog: false })));
      lamp.position.set(2, 14.4, z);
      stage.add(lamp);
    });
    const glow = new THREE.PointLight(0x3cd7f0, 1.8, 90, 1.5);
    glow.position.set(sx + 8, 12, 0);
    scene.add(glow);
    scene.add(stage);
    stageFront.set(sx + 8, 6, 0);
  }

  // ---------- orang: penonton, kerumunan di depan panggung, dan yang tampil
  const bodyGeo = track(new THREE.CapsuleGeometry(0.27, 0.42, 3, 8));
  const headGeo = track(new THREE.SphereGeometry(0.22, 10, 8));
  const cloth = track(new THREE.MeshStandardMaterial({ roughness: 0.85 }));
  const skin = track(new THREE.MeshStandardMaterial({ roughness: 0.7 }));
  const person = new THREE.Object3D();
  // Malam: pakaian dan wajah diberi sedikit pantulan lampu supaya penonton tetap terlihat.
  if (!day) for (const m of [cloth, skin]) m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * 0.22;');
  };
  /** Sekelompok orang dari dua InstancedMesh (badan dan kepala). */
  function people(spots: { pos: THREE.Vector3; seed: number }[], size = 1) {
    const group = new THREE.Group();
    const bodies = new THREE.InstancedMesh(bodyGeo, cloth, Math.max(1, spots.length));
    const heads = new THREE.InstancedMesh(headGeo, skin, Math.max(1, spots.length));
    bodies.count = heads.count = spots.length;
    spots.forEach(({ pos, seed }, i) => {
      const tall = size * (0.9 + (Math.abs(seed * 37) % 23) / 100);
      person.scale.set(size, tall, size);
      person.position.set(pos.x, pos.y + 0.48 * tall, pos.z);
      person.updateMatrix();
      bodies.setMatrixAt(i, person.matrix);
      bodies.setColorAt(i, pick(SHIRTS, seed));
      person.scale.set(size, size, size);
      person.position.y = pos.y + 1.14 * tall;
      person.updateMatrix();
      heads.setMatrixAt(i, person.matrix);
      heads.setColorAt(i, pick(SKIN, seed * 3 + 1));
    });
    bodies.frustumCulled = heads.frustumCulled = false;
    group.add(bodies, heads);
    return group;
  }
  const dropPeople = (group: THREE.Group) => group.children.forEach((m) => (m as THREE.InstancedMesh).dispose());

  const dancers: THREE.Group[] = [];
  if (layout.stage) {
    const sx = -pw / 2 + 5;
    const band = people([-9, -3, 3, 9].map((z, i) => ({ pos: new THREE.Vector3(sx + 3 - (i % 2) * 3, 1.8, z), seed: i + 2 })), 2.1);
    const singer = people([{ pos: new THREE.Vector3(sx + 22, 1.2, 0), seed: 11 }], 2.3);
    // Penonton berdiri di lapangan, mengerumuni panggung dan landasannya.
    const floor: { pos: THREE.Vector3; seed: number }[][] = [[], []];
    for (let i = 0; i < 520; i += 1) {
      const x = sx + 12 + Math.pow(Math.random(), 1.6) * 34;
      const z = (Math.random() - 0.5) * (pd - 12);
      if (x < sx + 27 && Math.abs(z) < 4) continue;
      floor[i % 2].push({ pos: new THREE.Vector3(x, 0, z), seed: i });
    }
    for (const g of [band, singer, ...floor.map((f) => people(f, 1.35))]) {
      scene.add(g);
      dancers.push(g);
      disposables.push({ dispose: () => dropPeople(g) });
    }
  }

  // ---------- kursi dan slab klik per blok
  const seatGeo = (() => {
    const cushion = new THREE.BoxGeometry(1, 0.14, 0.56); cushion.translate(0, 0.46, 0.02);
    const back = new THREE.BoxGeometry(1, 0.52, 0.1); back.translate(0, 0.78, -0.27);
    const leg = new THREE.BoxGeometry(0.9, 0.4, 0.42); leg.translate(0, 0.2, -0.04);
    const merged = mergeGeometries([cushion, back, leg].map((g) => g.toNonIndexed()))!;
    merged.computeVertexNormals();
    return track(merged);
  })();
  const seatMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.05 }));
  // Warna kursi ikut menyala sedikit supaya tetap terbaca di malam hari.
  seatMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * ' + (day ? '0.1' : '0.34') + ';',
    );
  };

  const sections = new Map<string, SectionInfo>();
  const seats = new Map<string, SeatInfo>();
  const tierColor = (tier: TierDef) => new THREE.Color(colors[tier.typeId] ?? '#a394ff');
  const MARGIN = 0.07;
  const dummy = new THREE.Object3D();
  const slabs: THREE.Mesh[] = [];

  for (const tier of layout.tiers) {
    for (let s = 0; s < tier.sections; s += 1) {
      const code = `${tier.code}${pad2(s + 1)}`;
      const isClosed = closed.has(s);
      const tA = (s - 0.5) / S;
      const tB = (s + 0.5) / S;
      const m = (tB - tA) * 0.03;
      const d0 = dIn(tier);
      const d1 = dOut(tier);
      const slabGeo = strip([[d0, yAt(tier, d0) + 0.02], [d1, yAt(tier, d1) + 0.02]], tA + m, tB - m, 12);
      const slabMat = new THREE.MeshStandardMaterial({
        color: day ? 0xa9a296 : 0x1d2130, roughness: 0.9, emissive: isClosed ? 0x000000 : tierColor(tier), emissiveIntensity: 0, side: THREE.DoubleSide,
      });
      disposables.push(slabMat);
      const slab = new THREE.Mesh(slabGeo, slabMat);
      slab.userData.code = code;
      scene.add(slab);
      slabs.push(slab);

      const mid = ring.at(s / S);
      const midRow = (tier.rows + 1) / 2;
      const dMid = tier.offset + 0.45 + (midRow - 1) * tier.rowDepth;
      const center = new THREE.Vector3(mid.x + mid.nx * dMid, tier.baseHeight + (midRow - 1) * tier.rise, mid.z + mid.nz * dMid);
      const info: SectionInfo = {
        code, tier, index: s, closed: isClosed, center,
        inward: new THREE.Vector3(-mid.nx, 0, -mid.nz),
        width: ((ring.length + 2 * Math.PI * dMid) / S) * (1 - 2 * MARGIN),
        seats: [], slab, mesh: null,
      };
      sections.set(code, info);
      if (isClosed) continue;

      const mesh = new THREE.InstancedMesh(seatGeo, seatMat, tier.rows * tier.perRow);
      mesh.frustumCulled = false;
      let n = 0;
      for (let row = 1; row <= tier.rows; row += 1) {
        const d = tier.offset + 0.45 + (row - 1) * tier.rowDepth;
        const spacing = (((ring.length + 2 * Math.PI * d) / S) * (1 - 2 * MARGIN)) / tier.perRow;
        for (let k = 1; k <= tier.perRow; k += 1) {
          const t = (s - 0.5 + MARGIN + (1 - 2 * MARGIN) * ((k - 0.5) / tier.perRow)) / S;
          const p = ring.at(t);
          const pos = new THREE.Vector3(p.x + p.nx * d, tier.baseHeight + (row - 1) * tier.rise, p.z + p.nz * d);
          dummy.position.copy(pos);
          dummy.rotation.set(0, Math.atan2(-p.nx, -p.nz), 0);
          dummy.scale.set(spacing * 0.78, 1, 1);
          dummy.updateMatrix();
          mesh.setMatrixAt(n, dummy.matrix);
          const seat: SeatInfo = { key: `${code}:${row}:${k}`, section: code, row, number: k, tier, index: n, pos, inward: new THREE.Vector3(-p.nx, 0, -p.nz) };
          info.seats.push(seat);
          seats.set(seat.key, seat);
          n += 1;
        }
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.userData.code = code;
      info.mesh = mesh;
      scene.add(mesh);
    }
  }

  // ---------- warna kursi
  let taken = new Set<string>();
  let selected = new Set<string>();
  let hoverSeat: SeatInfo | null = null;
  let hoverSection: SectionInfo | null = null;
  const tmp = new THREE.Color();

  function paint(seat: SeatInfo) {
    const mesh = sections.get(seat.section)!.mesh!;
    if (selected.has(seat.key)) tmp.copy(day ? SELECTED_DAY : SELECTED);
    else if (taken.has(seat.key)) tmp.copy(day ? TAKEN_DAY : TAKEN);
    else if (hoverSeat === seat) tmp.copy(HOVER);
    else tmp.copy(tierColor(seat.tier));
    mesh.setColorAt(seat.index, tmp);
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  function paintAll() {
    for (const section of Array.from(sections.values())) {
      if (!section.mesh) continue;
      for (const seat of section.seats) {
        if (selected.has(seat.key)) tmp.copy(day ? SELECTED_DAY : SELECTED);
        else if (taken.has(seat.key)) tmp.copy(day ? TAKEN_DAY : TAKEN);
        else tmp.copy(tierColor(seat.tier));
        section.mesh.setColorAt(seat.index, tmp);
      }
      section.mesh.instanceColor!.needsUpdate = true;
    }
  }
  paintAll();

  // Kursi yang sudah terjual ditempati orang.
  let audience: THREE.Group | null = null;
  function seatPeople() {
    if (audience) { scene.remove(audience); dropPeople(audience); }
    const spots: { pos: THREE.Vector3; seed: number }[] = [];
    let n = 0;
    for (const seat of Array.from(seats.values())) {
      n += 1;
      if (taken.has(seat.key)) spots.push({ pos: seat.pos.clone().setY(seat.pos.y + 0.16), seed: n });
    }
    audience = people(spots);
    scene.add(audience);
  }

  function setHoverSeat(next: SeatInfo | null) {
    if (next === hoverSeat) return;
    const prev = hoverSeat;
    hoverSeat = next;
    if (prev) paint(prev);
    if (next) paint(next);
  }
  function setHoverSection(next: SectionInfo | null) {
    if (next === hoverSection) return;
    if (hoverSection) (hoverSection.slab.material as THREE.MeshStandardMaterial).emissiveIntensity = 0;
    hoverSection = next;
    if (next && !next.closed) (next.slab.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.55;
  }

  // ---------- kamera: tiga mode dengan perpindahan halus
  interface Pose { pos: THREE.Vector3; target: THREE.Vector3; fov: number }
  const orbit = { az: 0.6, el: 0.62, radius: 200, fov: 45, auto: !options.still, zoomed: false };
  const orbitTarget = new THREE.Vector3(0, 3, 0);
  const look = { yaw: 0, pitch: 0 };
  // Yang tampil menyusul sasaran sedikit demi sedikit, jadi gerakan tidak patah-patah.
  const shown = { az: orbit.az, el: orbit.el, radius: orbit.radius, yaw: 0, pitch: 0 };
  const spin = { az: 0, el: 0 }; // sisa dorongan setelah geseran dilepas (radian per detik)
  let movedAt = 0;
  let mode: Mode = 'overview';
  let current: SectionInfo | null = null;
  let currentSeat: SeatInfo | null = null;
  let tween: { from: Pose; to: Pose; start: number; dur: number; lift: number; done?: () => void } | null = null;
  const orbitMax = () => Math.max(360, orbit.radius * 1.6);
  const live: Pose = { pos: new THREE.Vector3(), target: new THREE.Vector3(), fov: 45 };

  const orbitPose = (): Pose => ({
    pos: new THREE.Vector3(
      orbitTarget.x + Math.cos(shown.el) * Math.sin(shown.az) * shown.radius,
      orbitTarget.y + Math.sin(shown.el) * shown.radius,
      orbitTarget.z + Math.cos(shown.el) * Math.cos(shown.az) * shown.radius,
    ),
    target: orbitTarget.clone(),
    fov: orbit.fov,
  });

  function sectionPose(section: SectionInfo): Pose {
    const fov = 50;
    const aspect = Math.max(0.4, camera.aspect);
    const tanHalf = Math.tan((fov * Math.PI) / 360);
    const spanY = section.tier.rows * section.tier.rise + 4;
    const dist = Math.min(60, Math.max((section.width * 0.62) / (tanHalf * aspect), (spanY * 0.8) / tanHalf, 14 + section.tier.rows));
    const pos = section.center.clone().addScaledVector(section.inward, dist);
    pos.y += 6 + section.tier.rows * 0.7;
    return { pos, target: section.center.clone().add(new THREE.Vector3(0, 0.4, 0)), fov };
  }

  const eye = new THREE.Vector3();
  function seatPose(seat: SeatInfo): Pose {
    eye.copy(seat.pos).add(new THREE.Vector3(0, 1.25, 0)).addScaledVector(seat.inward, 0.15);
    return { pos: eye.clone(), target: layout.stage ? stageFront.clone() : new THREE.Vector3(0, 2.5, 0), fov: camera.aspect < 0.9 ? 86 : 72 };
  }

  function applyLook(pose: Pose): Pose {
    // Menoleh sedikit dari kursi: geser titik tatap mengitari mata.
    const dir = pose.target.clone().sub(pose.pos);
    const dist = dir.length();
    const yaw = Math.atan2(dir.x, dir.z) + shown.yaw;
    const pitch = Math.asin(dir.y / dist) + shown.pitch;
    const t = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(dist).add(pose.pos);
    return { pos: pose.pos, target: t, fov: pose.fov };
  }

  function fly(to: Pose, dur: number, lift = 0, done?: () => void) {
    const from: Pose = { pos: live.pos.clone(), target: live.target.clone(), fov: live.fov };
    tween = { from, to, start: performance.now(), dur, lift, done };
    host.dataset.flying = 'true';
  }

  const flightLift = (from: THREE.Vector3, to: THREE.Vector3) => from.distanceTo(to) * 0.12;

  // ---------- tampilan
  function showOverview() {
    mode = 'overview';
    current = null;
    currentSeat = null;
    look.yaw = look.pitch = shown.yaw = shown.pitch = 0;
    spin.az = spin.el = 0;
    setHoverSeat(null);
    orbit.auto = false;
    const to = orbitPose();
    fly(to, 1300, flightLift(live.pos, to.pos), () => { orbit.auto = !options.still; });
  }
  function showSection(code: string) {
    const section = sections.get(code);
    if (!section || section.closed) return;
    mode = 'section';
    current = section;
    currentSeat = null;
    look.yaw = look.pitch = shown.yaw = shown.pitch = 0;
    spin.az = spin.el = 0;
    setHoverSection(null);
    orbit.auto = false;
    const to = sectionPose(section);
    fly(to, 1200, flightLift(live.pos, to.pos));
  }
  function showSeat(key: string) {
    const seat = seats.get(key);
    if (!seat) return;
    mode = 'seat';
    current = sections.get(seat.section)!;
    currentSeat = seat;
    look.yaw = look.pitch = shown.yaw = shown.pitch = 0;
    spin.az = spin.el = 0;
    setHoverSeat(null);
    orbit.auto = false;
    fly(seatPose(seat), 1100, 0);
  }

  // ---------- input
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const el = renderer.domElement;
  const pointers = new Map<number, { x: number; y: number }>();
  let down: { x: number; y: number; t: number; moved: boolean } | null = null;
  let pinch = 0;

  const toNdc = (e: { clientX: number; clientY: number }) => {
    const r = el.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  function pickSeat(): SeatInfo | null {
    if (!current?.mesh) return null;
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObject(current.mesh, false)[0];
    return hit && hit.instanceId !== undefined ? current.seats[hit.instanceId] : null;
  }
  function pickSection(): SectionInfo | null {
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(slabs, false)[0];
    return hit ? sections.get(hit.object.userData.code) ?? null : null;
  }

  function hover(e: PointerEvent) {
    if (e.pointerType === 'touch' || tween || mode === 'seat') return;
    const at = toNdc(e);
    if (mode === 'section') {
      const seat = pickSeat();
      setHoverSeat(seat);
      callbacks.hoverSeat(seat?.key ?? null, at.x, at.y);
      if (!seat) {
        const other = pickSection();
        const shown = other && other !== current ? other : null;
        setHoverSection(shown);
        callbacks.hoverSection(shown?.code ?? null, at.x, at.y);
      } else {
        setHoverSection(null);
        callbacks.hoverSection(null, at.x, at.y);
      }
      el.style.cursor = seat || hoverSection ? 'pointer' : 'grab';
    } else {
      const section = pickSection();
      setHoverSection(section);
      callbacks.hoverSection(section?.code ?? null, at.x, at.y);
      el.style.cursor = section && !section.closed ? 'pointer' : 'grab';
    }
  }

  const onDown = (e: PointerEvent) => {
    inputAt = performance.now();
    spin.az = spin.el = 0;
    el.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
    if (pointers.size === 2) {
      const [a, b] = Array.from(pointers.values());
      pinch = Math.hypot(a.x - b.x, a.y - b.y);
      if (down) down.moved = true;
    }
  };
  const onMove = (e: PointerEvent) => {
    inputAt = performance.now();
    const prev = pointers.get(e.pointerId);
    if (!prev) return hover(e);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2 && mode === 'overview') {
      const [a, b] = Array.from(pointers.values());
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) orbit.zoomed = true;
      orbit.radius = Math.min(orbitMax(), Math.max(80, orbit.radius * (pinch / d)));
      pinch = d;
      return;
    }
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.moved = true;
    if (!down?.moved) return;
    if (mode === 'overview' && !tween) {
      orbit.auto = false;
      orbit.az -= dx * 0.006;
      orbit.el = clampEl(orbit.el + dy * 0.004);
      const at = performance.now();
      const seconds = Math.max(0.012, (at - movedAt) / 1000);
      movedAt = at;
      spin.az = Math.max(-3, Math.min(3, (-dx * 0.006) / seconds));
      spin.el = Math.max(-1.5, Math.min(1.5, (dy * 0.004) / seconds));
    } else if (mode === 'seat') {
      look.yaw = Math.max(-1.3, Math.min(1.3, look.yaw - dx * 0.004));
      look.pitch = Math.max(-0.6, Math.min(0.6, look.pitch + dy * 0.003));
    }
  };
  // Browser mengambil alih sentuhan untuk menggulir halaman: itu bukan ketukan.
  const onCancel = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    pinch = 0;
    down = null;
    spin.az = spin.el = 0;
  };
  const onUp = (e: PointerEvent) => {
    const start = down;
    if (performance.now() - movedAt > 90) spin.az = spin.el = 0; // ditahan diam sebelum dilepas
    pointers.delete(e.pointerId);
    pinch = 0;
    if (pointers.size === 0) down = null;
    if (!start || start.moved || performance.now() - start.t > 600 || tween) return;
    toNdc(e);
    if (mode === 'section') {
      const seat = pickSeat();
      if (seat) return callbacks.pickSeat(seat.key);
      const other = pickSection();
      if (other && other !== current && !other.closed) callbacks.pickSection(other.code);
    } else if (mode === 'overview') {
      const section = pickSection();
      if (section && !section.closed) callbacks.pickSection(section.code);
    }
  };
  const onLeave = () => {
    setHoverSeat(null);
    setHoverSection(null);
    callbacks.hoverSeat(null, 0, 0);
    callbacks.hoverSection(null, 0, 0);
  };
  const onWheel = (e: WheelEvent) => {
    if (mode !== 'overview' || options.embedded) return;
    e.preventDefault();
    inputAt = performance.now();
    orbit.zoomed = true;
    orbit.radius = Math.min(orbitMax(), Math.max(80, orbit.radius * Math.exp(e.deltaY * 0.001)));
  };
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onCancel);
  el.addEventListener('pointerleave', onLeave);
  el.addEventListener('wheel', onWheel, { passive: false });

  // ---------- ukuran dan putaran render
  // Perangkat yang kuat menggambar 60 fps terus. Yang lambat: 30 fps saat diam, berhenti saat halaman digulir.
  let scrollAt = -1e9;
  let inputAt = -1e9;
  let drawnAt = 0;
  let slow = false;
  let weak = false; // perangkat tanpa GPU yang memadai: tidak berputar sendiri
  const clampEl = (value: number) => Math.min(1.2, Math.max(0.28, value));
  const onScroll = () => { scrollAt = performance.now(); };
  if (options.embedded) window.addEventListener('scroll', onScroll, { passive: true });

  function resize() {
    drawnAt = 0; scrollAt = -1e9; // ukuran berubah mengosongkan kanvas, jadi gambar ulang segera
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // Layar tegak butuh jarak lebih jauh agar seluruh stadion muat.
    orbit.fov = camera.aspect < 0.9 ? 60 : 45;
    if (!orbit.zoomed) orbit.radius = Math.max(190, 96 / (Math.tan((orbit.fov * Math.PI) / 360) * Math.min(1, camera.aspect)));
    if (mode === 'section' && current && !tween) {
      const pose = sectionPose(current);
      live.pos.copy(pose.pos);
    }
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  // Pose awal: langsung di orbit.
  {
    shown.radius = orbit.radius;
    const pose = orbitPose();
    live.pos.copy(pose.pos); live.target.copy(pose.target); live.fov = pose.fov;
  }

  let raf = 0;
  let running = true;
  let tick = performance.now();
  let drew = false;
  const perf = { sum: 0, n: 0 };
  const frame = (now: number) => {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    // Jeda setelah frame yang digambar menunjukkan berat tidaknya gambar di perangkat ini.
    if (drew) { perf.sum += now - tick; perf.n += 1; }
    tick = now;
    drew = false;
    const gliding = Math.abs(spin.az) > 0.02 || Math.abs(spin.el) > 0.02;
    const busy = tween || gliding || pointers.size > 0 || now - inputAt < 800;
    if (slow && now - scrollAt < 160) return;
    if (!busy && slow && now - drawnAt < (weak ? 600 : 32)) return;
    const dt = Math.min(0.1, (now - drawnAt) / 1000);
    drawnAt = now;
    drew = true;

    if (gliding && pointers.size === 0 && mode === 'overview' && !tween) {
      orbit.az += spin.az * dt;
      orbit.el = clampEl(orbit.el + spin.el * dt);
      const fade = Math.exp(-dt * 3.2);
      spin.az *= fade; spin.el *= fade;
    } else if (pointers.size === 0) {
      spin.az = spin.el = 0;
    }
    // Stadion di halaman depan kembali berputar pelan setelah ditinggal.
    if (options.embedded && !options.still && !weak && !gliding && mode === 'overview' && now - inputAt > 4000) orbit.auto = true;
    const follow = 1 - Math.exp(-dt * 14);
    shown.az += (orbit.az - shown.az) * follow;
    shown.el += (orbit.el - shown.el) * follow;
    shown.radius += (orbit.radius - shown.radius) * follow;
    shown.yaw += (look.yaw - shown.yaw) * follow;
    shown.pitch += (look.pitch - shown.pitch) * follow;

    if (tween) {
      const k = Math.min(1, (now - tween.start) / tween.dur);
      const e = ease(k);
      // Tujuan overview ikut bergerak bila orbit berputar selama terbang.
      const to = mode === 'overview' ? orbitPose() : mode === 'seat' && currentSeat ? seatPose(currentSeat) : tween.to;
      live.pos.lerpVectors(tween.from.pos, to.pos, e);
      live.pos.y += Math.sin(Math.PI * e) * tween.lift;
      live.target.lerpVectors(tween.from.target, to.target, e);
      live.fov = tween.from.fov + (to.fov - tween.from.fov) * e;
      if (k >= 1) {
        const done = tween.done;
        tween = null;
        done?.();
      }
    } else if (mode === 'overview') {
      if (orbit.auto) orbit.az += dt * 0.07;
      const pose = orbitPose();
      live.pos.copy(pose.pos); live.target.copy(pose.target); live.fov = pose.fov;
    } else if (mode === 'seat' && currentSeat) {
      const pose = applyLook(seatPose(currentSeat));
      live.pos.copy(pose.pos); live.target.copy(pose.target); live.fov = pose.fov;
    }

    if (!options.still) dancers.forEach((g, i) => { g.position.y = Math.abs(Math.sin(now / 380 + i * 1.7)) * 0.22; });

    const flying = tween ? 'true' : 'false';
    if (host.dataset.flying !== flying) host.dataset.flying = flying;
    // Kabut mengikuti jarak kamera supaya stadium tetap terlihat saat dilihat dari jauh.
    (scene.fog as THREE.FogExp2).density = Math.min(0.0021, (day ? 0.2 : 0.42) / Math.max(1, live.pos.length()));
    camera.fov = live.fov;
    camera.updateProjectionMatrix();
    camera.position.copy(live.pos);
    camera.lookAt(live.target);
    renderer.render(scene, camera);

    // Tiap ~20 frame yang digambar, naik/turunkan resolusi sesuai kemampuan perangkat.
    if (perf.n >= 20) {
      const avg = perf.sum / perf.n;
      perf.sum = 0; perf.n = 0;
      slow = avg > 21;
      if (avg > 70 && !weak) { weak = true; orbit.auto = false; }
      if (avg > 24 && ratio > minRatio) { ratio = Math.max(minRatio, ratio - 0.25); renderer.setPixelRatio(ratio); resize(); }
      else if (avg < 15 && ratio < maxRatio) { ratio = Math.min(maxRatio, ratio + 0.25); renderer.setPixelRatio(ratio); resize(); }
    }
  };
  raf = requestAnimationFrame(frame);

  return {
    sections,
    seats,
    showOverview,
    showSection,
    showSeat,
    setTaken(next) { taken = next; paintAll(); seatPeople(); },
    setSelected(next) { selected = next; paintAll(); },
    setActive(active) {
      if (active === running) return;
      running = active;
      if (active) { drawnAt = 0; drew = false; perf.sum = 0; perf.n = 0; raf = requestAnimationFrame(frame); } else cancelAnimationFrame(raf);
    },
    dispose() {
      cancelAnimationFrame(raf);
      observer.disconnect();
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onCancel);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('wheel', onWheel);
      window.removeEventListener('scroll', onScroll);
      if (audience) dropPeople(audience);
      for (const d of disposables) d.dispose();
      for (const section of Array.from(sections.values())) section.mesh?.dispose();
      renderer.dispose();
      el.remove();
    },
  };
}
