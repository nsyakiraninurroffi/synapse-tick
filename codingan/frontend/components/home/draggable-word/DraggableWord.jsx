'use client';

import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
    evaluateFpsWindow,
    evaluatePhysicsFallback,
    fitWordFontSizePx,
    readClientEnvironment,
} from './draggableWordHelpers';

// =========================================================================
// Konstanta Tuning Fisika & Interaksi (mudah disesuaikan untuk rasa "membal"
// sekaligus sigap dan dijamin tidak pernah macet)
// =========================================================================
const FIXED_DT = 1000 / 60;
const SUBSTEPS = 2; // 2 substep per frame (8,33ms) -> cegah tunneling tabrakan cepat
const SUBSTEP_DT = FIXED_DT / SUBSTEPS;

// Pegas balik & redaman: lebih cepat dari prototipe (0.02/0.13), tetap membal (~11% overshoot)
const SPRING_POS = 0.055;
const DAMP_POS = 0.25;
const SPRING_ANG = 0.075;
const DAMP_ANG = 0.3;

// Respons sentuhan, poke, & sapuan kursor
const POKE_STAGGER_MS = 22;
const POKE_IMPULSE_Y = 12.5;
const POKE_IMPULSE_X_SELF = 2.8;
const POKE_IMPULSE_X_SIDE = 3.8;
const HOVER_MIN_SPEED = 0.5;
const HOVER_STRENGTH = 0.28;
const HOVER_CAP = 24;
const TOUCH_DRAG_PX = 5;

// Batas kecepatan cegah huruf melompati lebar huruf tetangga saat drag/lempar ekstrem
const MAX_LINEAR_SPEED = 22;
const MAX_ANGULAR_SPEED = 0.28;

// Kategori & mask tabrakan Matter.js (aktif normal vs sementara tembus saat mode pulang)
const COLLISION_CAT_WALL = 0x0001;
const COLLISION_CAT_LETTER = 0x0002;
const COLLISION_MASK_ACTIVE = COLLISION_CAT_WALL | COLLISION_CAT_LETTER;
const COLLISION_MASK_HOMING = COLLISION_CAT_WALL;

// Mode "pulang" (homing) & pengaman kembali
const HOMING_IDLE_MS = 500; // Nonaktifkan tabrakan antar-huruf sementara bila idle >= 500ms
const STUCK_PAIR_SPEED = 1.6; // Kecepatan rendah bila ada pasangan tertukar urutan
const STUCK_CONFIRM_FRAMES = 3; // Konfirmasi singkat sebelum aktifkan homing dini
const RECOVERY_IDLE_MS = 700; // Pengaman paksa bila masih > 2px setelah idle 700ms
const RECOVERY_TRIGGER_PX = 2;
const RECOVERY_DURATION_MS = 240; // Tween kritis-teredam <= 300ms

// Syarat sleep ketat: hanya berhenti bila SEMUA huruf <= 0.5px & <= 0.5 derajat & hampir diam
const SLEEP_POS_TOL_PX = 0.5;
const SLEEP_ANG_TOL_RAD = (0.5 * Math.PI) / 180;
const SLEEP_SPEED_TOL = 0.08;
const SLEEP_ANG_SPEED_TOL = 0.015;
const SLEEP_STABLE_FRAMES = 8;

const RESIZE_DEBOUNCE_MS = 160;
const LAST_LETTER_TILT_RAD = -0.14;

const SFX_MASTER_GAIN = 0.25; // Volume master moderat
const SFX_MAX_PER_SEC = 8; // Batas laju suara maksimal ~8 suara/detik

function createWebAudioSfx(canPlayFn) {
    let ctx = null;
    let masterGain = null;
    let closed = false;
    const recentTimes = [];
    let lastHoverAt = 0;
    let lastHitAt = 0;
    let lastGrabAt = 0;

    const unlock = () => {
        if (closed || typeof window === 'undefined') return false;
        if (canPlayFn && !canPlayFn()) return false;
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return false;
            if (!ctx) {
                ctx = new AudioCtx();
                masterGain = ctx.createGain();
                masterGain.gain.setValueAtTime(SFX_MASTER_GAIN, ctx.currentTime);
                masterGain.connect(ctx.destination);
            }
            if (ctx.state === 'suspended') {
                ctx.resume().catch(() => {});
            }
            return true;
        } catch {
            return false;
        }
    };

    const playTone = (freq, duration, relVol = 0.45, type = 'sine') => {
        if (closed || !ctx || !masterGain || ctx.state !== 'running') return;
        if (canPlayFn && !canPlayFn()) return;

        const now = performance.now();
        while (recentTimes.length > 0 && now - recentTimes[0] >= 1000) {
            recentTimes.shift();
        }
        if (recentTimes.length >= SFX_MAX_PER_SEC) return;
        recentTimes.push(now);

        try {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.45), ctx.currentTime + duration);

            gain.gain.setValueAtTime(Math.max(0.01, relVol), ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

            osc.connect(gain);
            gain.connect(masterGain);
            osc.onended = () => {
                try {
                    osc.disconnect();
                    gain.disconnect();
                } catch {
                    // Abaikan
                }
            };
            osc.start();
            osc.stop(ctx.currentTime + duration);
        } catch {
            // Abaikan kegagalan audio Web Audio API tanpa error ke pengguna
        }
    };

    return {
        unlock,
        hasContext: () => Boolean(ctx),
        close: () => {
            closed = true;
            if (ctx && typeof ctx.close === 'function') {
                try {
                    ctx.close().catch(() => {});
                } catch {
                    // Abaikan
                }
            }
            ctx = null;
            masterGain = null;
            recentTimes.length = 0;
        },
        poke: (idx) => playTone(320 + idx * 35, 0.11, 0.55, 'triangle'),
        grab: () => {
            const now = performance.now();
            if (now - lastGrabAt < 120) return;
            lastGrabAt = now;
            playTone(250, 0.06, 0.32, 'sine');
        },
        hover: (speed) => {
            if (speed < 1.2) return;
            const now = performance.now();
            if (now - lastHoverAt < 120) return;
            lastHoverAt = now;
            playTone(270 + Math.min(speed * 10, 180), 0.05, Math.min(0.32, speed * 0.025), 'sine');
        },
        hit: (speed) => {
            if (speed < 1.5) return;
            const now = performance.now();
            if (now - lastHitAt < 65) return;
            lastHitAt = now;
            const vol = Math.min(0.6, speed * 0.05);
            playTone(180 + Math.min(speed * 25, 300), 0.07, vol, 'sine');
        },
    };
}

/**
 * Kata dengan huruf yang bisa diseret/ditiup/disentuh (fisika Matter.js, lazy-load pasca first-paint),
 * audio Web Audio lazy pasca-gestur, dan fallback statis (reduced-motion / FPS rendah / forceStatic).
 * Dipakai sebagai nama besar di halaman depan.
 */
const DraggableWord = memo(function DraggableWord({
    word = 'SynapseTick',
    forceStatic = false, // true = tampilkan teks biasa tanpa fisika (mis. mode pratinjau/admin)
    sound = true, // false = matikan efek suara
}) {
    const cleanWord = String(word || '').trim() || 'SynapseTick';
    const soundRef = useRef(sound);
    soundRef.current = sound;
    const chars = useMemo(() => Array.from(cleanWord), [cleanWord]);

    const stageRef = useRef(null);
    const wordRef = useRef(null);
    const sfxRef = useRef(null);

    const [runtimeLowFps, setRuntimeLowFps] = useState(false);
    const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
    const [saveData, setSaveData] = useState(false);
    useEffect(() => setSaveData(readClientEnvironment().saveData), []);
    const [physicsReady, setPhysicsReady] = useState(false);

    const env = useMemo(() => {
        return {
            saveData,
            prefersReducedMotion,
            forceStatic,
            runtimeLowFps,
        };
    }, [forceStatic, prefersReducedMotion, runtimeLowFps, saveData]);

    const fallbackState = useMemo(() => evaluatePhysicsFallback(env), [env]);
    const isStaticMode = fallbackState.isStatic;

    // Pantau perubahan preferensi reduced-motion secara dinamis
    useEffect(() => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        const onChange = () => setPrefersReducedMotion(mq.matches);
        onChange();
        if (typeof mq.addEventListener === 'function') {
            mq.addEventListener('change', onChange);
            return () => mq.removeEventListener('change', onChange);
        }
        mq.addListener(onChange);
        return () => mq.removeListener(onChange);
    }, []);

    // Sesuaikan ukuran huruf agar tidak pernah overflow di lebar 360px - 1366px
    useEffect(() => {
        const container = wordRef.current;
        const stage = stageRef.current;
        if (!container || !stage) return undefined;

        const applyFontScale = () => {
            const availWidth = stage.clientWidth || window.innerWidth - 32;
            const px = fitWordFontSizePx(availWidth, chars.length);
            container.style.fontSize = `${px}px`;

            // Kalibrasi halus bila lebar riil kata lebih besar daripada kontainer
            if (!container.classList.contains('is-physics')) {
                const measured = container.scrollWidth;
                if (measured > availWidth && availWidth > 0) {
                    const adjusted = Math.max(28, Math.floor(px * (availWidth / measured) * 0.96));
                    container.style.fontSize = `${adjusted}px`;
                }
            }
        };

        applyFontScale();
        let timer = null;
        const onResize = () => {
            if (timer !== null) clearTimeout(timer);
            timer = setTimeout(applyFontScale, RESIZE_DEBOUNCE_MS);
        };
        window.addEventListener('resize', onResize, { passive: true });
        return () => {
            if (timer !== null) clearTimeout(timer);
            window.removeEventListener('resize', onResize);
        };
    }, [chars]);

    // Lazy-load matter-js hanya ketika tidak dalam mode statis dan setelah first-paint
    useEffect(() => {
        const container = wordRef.current;
        if (!container || isStaticMode) {
            setPhysicsReady(false);
            if (container) {
                container.classList.remove('is-physics');
                container.style.width = '';
                container.style.height = '';
                container.querySelectorAll('span').forEach((s) => {
                    s.style.transform = '';
                    s.classList.remove('is-grabbed');
                });
            }
            return undefined;
        }

        let cancelled = false;
        let cleanupPhysics = null;
        let idleHandle = null;
        let firstPaintRaf = null;

        const startLazyPhysics = async () => {
            try {
                const mod = await import('matter-js');
                if (cancelled) return;
                const Matter = mod.default || mod;
                const { Engine, Bodies, Body, Composite, Constraint, Events } = Matter;

                const spans = [...container.querySelectorAll('span[data-dw-char="1"]')];
                if (spans.length === 0) return;

                const measureCtx = document.createElement('canvas').getContext('2d');
                let engine = null;
                let letters = [];
                let constraints = [];
                let walls = [];
                let dragState = null;
                let pendingTouch = null;
                let lastPointer = null;
                let isAwake = false;
                let isVisible = true;
                let isTabActive = !document.hidden;
                let settleFrames = 0;
                let rafId = null;
                let lastTime = 0;
                let acc = 0;
                let lastInputAt = performance.now();
                let lastImmediateStepAt = 0;
                let isHomingMode = false;
                let stuckPairFrames = 0;
                let recoveryTween = null;
                let lastContainerWidth = Math.round(stageRef.current?.clientWidth || window.innerWidth);
                const waveTimers = new Set();

                // State pemantauan FPS selama 2 detik aktif pertama
                let fpsChecked = false;
                let fpsActiveMs = 0;
                let fpsFrames = 0;
                let fpsPrevNow = 0;

                const canPlaySound = () =>
                    soundRef.current && !cancelled && !isStaticMode && isVisible && isTabActive && !document.hidden;

                const unlockAudioOnGesture = () => {
                    if (!canPlaySound()) return;
                    if (!sfxRef.current) {
                        sfxRef.current = createWebAudioSfx(canPlaySound);
                    }
                    sfxRef.current.unlock();
                };

                const clearWaveTimers = () => {
                    for (const id of waveTimers) {
                        clearTimeout(id);
                    }
                    waveTimers.clear();
                };

                const setHomingMode = (enabled) => {
                    if (isHomingMode === enabled) return;
                    isHomingMode = enabled;
                    stuckPairFrames = 0;
                    const mask = enabled ? COLLISION_MASK_HOMING : COLLISION_MASK_ACTIVE;
                    for (const l of letters) {
                        l.body.collisionFilter.mask = mask;
                        if (enabled && l.body.positionImpulse) {
                            // Hapus sisa impuls dorongan frame sebelumnya agar pulang tanpa menyentak
                            l.body.positionImpulse.x = 0;
                            l.body.positionImpulse.y = 0;
                        }
                    }
                    container.dataset.homingMode = enabled ? '1' : '0';
                };

                const MAX_LINEAR_SPEED_SQ = MAX_LINEAR_SPEED * MAX_LINEAR_SPEED;
                const clampMotion = (body) => {
                    const vel = Body.getVelocity(body);
                    const spdSq = vel.x * vel.x + vel.y * vel.y;
                    if (spdSq > MAX_LINEAR_SPEED_SQ) {
                        const scale = MAX_LINEAR_SPEED / Math.sqrt(spdSq);
                        Body.setVelocity(body, { x: vel.x * scale, y: vel.y * scale });
                    }
                    const angVel = Body.getAngularVelocity(body);
                    if (Math.abs(angVel) > MAX_ANGULAR_SPEED) {
                        Body.setAngularVelocity(body, Math.sign(angVel) * MAX_ANGULAR_SPEED);
                    }
                };

                const stepPhysicsFrame = () => {
                    for (let s = 0; s < SUBSTEPS; s++) {
                        Engine.update(engine, SUBSTEP_DT);
                    }
                };

                const stopLoop = () => {
                    if (rafId !== null) {
                        cancelAnimationFrame(rafId);
                        rafId = null;
                    }
                    container.classList.remove('is-animating');
                    fpsPrevNow = 0;
                };

                const ensureLoop = () => {
                    if (cancelled || rafId !== null || !isAwake || !isVisible || !isTabActive) return;
                    container.classList.add('is-animating');
                    lastTime = performance.now();
                    fpsPrevNow = lastTime;
                    rafId = requestAnimationFrame(loop);
                };

                const wake = (immediateStep = false, restoreCollision = true) => {
                    if (cancelled) return;
                    const now = performance.now();
                    const wasSleeping = !isAwake || rafId === null;
                    lastInputAt = now;
                    recoveryTween = null;
                    if (restoreCollision && isHomingMode) {
                        // Input baru saat mode pulang: kembalikan tabrakan antar-huruf seketika
                        setHomingMode(false);
                    }
                    isAwake = true;
                    settleFrames = 0;
                    // Jalankan 1 langkah sinkron hanya saat bangun dari sleep agar respons <= 1 frame
                    // tanpa menggandakan beban Matter.js saat loop rAF sudah berjalan aktif.
                    if (immediateStep && wasSleeping && engine && isVisible && isTabActive && now - lastImmediateStepAt >= 16) {
                        lastImmediateStepAt = now;
                        stepPhysicsFrame();
                        syncDOM();
                        acc = 0;
                        lastTime = now;
                    }
                    ensureLoop();
                };

                function syncDOM() {
                    for (const l of letters) {
                        const { x, y } = l.body.position;
                        const a = l.body.angle;
                        if (
                            Math.abs(x - l.domX) < 0.01 &&
                            Math.abs(y - l.domY) < 0.01 &&
                            Math.abs(a - l.domA) < 0.0002
                        ) {
                            continue;
                        }
                        l.domX = x;
                        l.domY = y;
                        l.domA = a;
                        l.span.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${a.toFixed(4)}rad) translate3d(${-l.cx}px, ${-l.cy}px, 0)`;
                    }
                }

                function isWithinHomeTolerance() {
                    for (const l of letters) {
                        const b = l.body;
                        if (
                            Math.abs(b.position.x - l.hx) > SLEEP_POS_TOL_PX ||
                            Math.abs(b.position.y - l.hy) > SLEEP_POS_TOL_PX ||
                            Math.abs(b.angle - l.ha) > SLEEP_ANG_TOL_RAD
                        ) {
                            return false;
                        }
                    }
                    return true;
                }

                function isSettled() {
                    if (!isWithinHomeTolerance()) return false;
                    for (const l of letters) {
                        const b = l.body;
                        if (b.speed > SLEEP_SPEED_TOL || Math.abs(b.angularVelocity) > SLEEP_ANG_SPEED_TOL) {
                            return false;
                        }
                    }
                    return true;
                }

                function hasStuckSwappedPair() {
                    for (let i = 0; i < letters.length - 1; i++) {
                        const a = letters[i];
                        for (let j = i + 1; j < letters.length; j++) {
                            const b = letters[j];
                            if (
                                a.body.position.x > b.body.position.x + 2 &&
                                a.body.speed < STUCK_PAIR_SPEED &&
                                b.body.speed < STUCK_PAIR_SPEED
                            ) {
                                return true;
                            }
                        }
                    }
                    return false;
                }

                function setup() {
                    if (cancelled) return;
                    clearWaveTimers();
                    stopLoop();
                    dragState = null;
                    pendingTouch = null;
                    recoveryTween = null;
                    isHomingMode = false;
                    stuckPairFrames = 0;
                    container.dataset.homingMode = '0';

                    if (engine) {
                        Events.off(engine);
                        Engine.clear(engine);
                    }

                    container.classList.remove('is-physics');
                    container.style.width = '';
                    container.style.height = '';
                    spans.forEach((s) => {
                        s.style.transform = '';
                        s.classList.remove('is-grabbed');
                    });

                    // Kalibrasi ukuran agar pas pada lebar aktual setelah fonts siap
                    const availWidth = stageRef.current?.clientWidth || window.innerWidth - 32;
                    let fontPx = fitWordFontSizePx(availWidth, chars.length);
                    container.style.fontSize = `${fontPx}px`;
                    const scrollW = container.scrollWidth;
                    if (scrollW > availWidth && availWidth > 0) {
                        fontPx = Math.max(28, Math.floor(fontPx * (availWidth / scrollW) * 0.96));
                        container.style.fontSize = `${fontPx}px`;
                    }

                    const cRect = container.getBoundingClientRect();
                    const computed = getComputedStyle(container);
                    if (measureCtx) {
                        measureCtx.font = `${computed.fontWeight} ${computed.fontSize} ${computed.fontFamily}`;
                    }

                    const rects = spans.map((s) => {
                        const r = s.getBoundingClientRect();
                        return { x: r.left - cRect.left, y: r.top - cRect.top, w: r.width, h: r.height };
                    });

                    container.style.width = `${cRect.width}px`;
                    container.style.height = `${cRect.height}px`;

                    engine = Engine.create({
                        gravity: { x: 0, y: 0 },
                        positionIterations: 5,
                        velocityIterations: 4,
                    });
                    // Samakan lastDelta awal dengan interval substep agar skala kecepatan Verlet konsisten
                    engine.timing.lastDelta = SUBSTEP_DT;

                    const rawBoxes = spans.map((span, idx) => {
                        const r = rects[idx];
                        const metrics = measureCtx ? measureCtx.measureText(span.textContent) : null;
                        const glyphW = metrics
                            ? metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight || r.w
                            : r.w;
                        const glyphH = metrics
                            ? metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent || r.h * 0.75
                            : r.h * 0.75;

                        const cx = r.w / 2;
                        const cy = r.h / 2;
                        const hx = r.x + cx;
                        const hy = r.y + cy;
                        const w = Math.max(6, glyphW * 0.9);
                        const h = Math.max(6, glyphH * 0.94);
                        const ha = idx === spans.length - 1 ? LAST_LETTER_TILT_RAD : 0;
                        const projW = ha === 0 ? w : Math.abs(w * Math.cos(ha)) + Math.abs(h * Math.sin(ha));
                        return { span, cx, cy, hx, hy, ha, w, h, projW };
                    });

                    // Pastikan tidak ada pasangan huruf bertetangga yang bersentuhan di posisi asal
                    // (terutama akibat rotasi huruf terakhir pada ukuran font besar) sehingga sleep bersih.
                    for (let i = 0; i < rawBoxes.length - 1; i++) {
                        const a = rawBoxes[i];
                        const b = rawBoxes[i + 1];
                        const dx = b.hx - a.hx;
                        const sumHalf = a.projW / 2 + b.projW / 2;
                        if (dx > 4 && sumHalf > dx - 2.5) {
                            const scale = Math.max(0.7, (dx - 2.5) / sumHalf);
                            a.w = Math.max(6, a.w * scale);
                            a.projW *= scale;
                            b.w = Math.max(6, b.w * scale);
                            b.projW *= scale;
                        }
                    }

                    letters = rawBoxes.map((box, idx) => {
                        const { span, cx, cy, hx, hy, ha, w, h } = box;
                        const body = Bodies.rectangle(hx, hy, w, h, {
                            chamfer: { radius: Math.min(w, h) * 0.28, quality: 2 },
                            density: 0.002,
                            frictionAir: 0.018,
                            friction: 0.08,
                            restitution: 0.35,
                            slop: 0.02,
                            // Tabrakan antar-huruf AKTIF secara default seperti prototipe
                            collisionFilter: {
                                group: 0,
                                category: COLLISION_CAT_LETTER,
                                mask: COLLISION_MASK_ACTIVE,
                            },
                        });

                        Body.setAngle(body, ha);
                        body.plugin.letterIdx = idx;

                        return { span, body, cx, cy, hx, hy, ha, w, h, domX: NaN, domY: NaN, domA: NaN };
                    });

                    constraints = [];
                    for (let i = 0; i < letters.length - 1; i++) {
                        const a = letters[i];
                        const b = letters[i + 1];
                        constraints.push(
                            Constraint.create({
                                bodyA: a.body,
                                bodyB: b.body,
                                length: Math.hypot(b.hx - a.hx, b.hy - a.hy),
                                stiffness: 0.0022,
                                damping: 0.02,
                            })
                        );
                    }

                    const pad = 200;
                    const left = -cRect.left;
                    const top = -cRect.top;
                    const vw = window.innerWidth;
                    const vh = window.innerHeight;

                    const wallOpts = {
                        isStatic: true,
                        collisionFilter: {
                            group: 0,
                            category: COLLISION_CAT_WALL,
                            mask: COLLISION_CAT_LETTER,
                        },
                    };
                    walls = [
                        Bodies.rectangle(left + vw / 2, top - pad / 2, vw + pad * 2, pad, wallOpts),
                        Bodies.rectangle(left + vw / 2, top + vh + pad / 2, vw + pad * 2, pad, wallOpts),
                        Bodies.rectangle(left - pad / 2, top + vh / 2, pad, vh + pad * 2, wallOpts),
                        Bodies.rectangle(left + vw + pad / 2, top + vh / 2, pad, vh + pad * 2, wallOpts),
                    ];

                    Composite.add(engine.world, [...letters.map((l) => l.body), ...constraints, ...walls]);

                    Events.on(engine, 'beforeUpdate', () => {
                        if (recoveryTween) return;
                        const stepScale = 1 / SUBSTEPS;
                        for (const l of letters) {
                            const grabbed = dragState && dragState.letter === l;
                            const kPos = (grabbed ? SPRING_POS * 0.08 : SPRING_POS) * stepScale;
                            const dPos = DAMP_POS * stepScale;
                            const kAng = (grabbed ? SPRING_ANG * 0.15 : SPRING_ANG) * stepScale;
                            const dAng = DAMP_ANG * stepScale;

                            const vel = Body.getVelocity(l.body);
                            Body.setVelocity(l.body, {
                                x: vel.x + (kPos * (l.hx - l.body.position.x) - dPos * vel.x),
                                y: vel.y + (kPos * (l.hy - l.body.position.y) - dPos * vel.y),
                            });

                            const angVel = Body.getAngularVelocity(l.body);
                            Body.setAngularVelocity(
                                l.body,
                                angVel + (kAng * (l.ha - l.body.angle) - dAng * angVel)
                            );
                        }
                    });

                    Events.on(engine, 'afterUpdate', () => {
                        if (recoveryTween) return;
                        for (const l of letters) {
                            clampMotion(l.body);
                        }
                    });

                    Events.on(engine, 'collisionStart', (ev) => {
                        if (!canPlaySound() || !sfxRef.current) return;
                        let maxRelSq = 0;
                        for (const { bodyA, bodyB } of ev.pairs) {
                            const vA = Body.getVelocity(bodyA);
                            const vB = Body.getVelocity(bodyB);
                            const dvx = vA.x - vB.x;
                            const dvy = vA.y - vB.y;
                            const relSq = dvx * dvx + dvy * dvy;
                            if (relSq > maxRelSq) maxRelSq = relSq;
                        }
                        if (maxRelSq >= 2.25) {
                            sfxRef.current.hit(Math.sqrt(maxRelSq));
                        }
                    });

                    container.classList.add('is-physics');
                    syncDOM();
                    setPhysicsReady(true);
                    wake();
                }

                function pokeWave(centerIdx) {
                    const dir = Math.sign(Math.random() - 0.5) || 1;
                    lastInputAt = performance.now();
                    recoveryTween = null;
                    const applyPoke = (l, idx) => {
                        if (cancelled || !engine) return;
                        if (idx === centerIdx && canPlaySound() && sfxRef.current) {
                            sfxRef.current.poke(idx);
                        }
                        const dist = Math.abs(idx - centerIdx);
                        const falloff = Math.exp(-dist * 0.75);
                        const vel = Body.getVelocity(l.body);
                        Body.setVelocity(l.body, {
                            x:
                                vel.x +
                                (idx === centerIdx
                                    ? dir * POKE_IMPULSE_X_SELF
                                    : Math.sign(idx - centerIdx) * POKE_IMPULSE_X_SIDE * falloff),
                            y: vel.y - POKE_IMPULSE_Y * falloff,
                        });
                        Body.setAngularVelocity(
                            l.body,
                            Body.getAngularVelocity(l.body) +
                                (idx === centerIdx ? dir * 0.1 : Math.sign(idx - centerIdx) * 0.035 * falloff)
                        );
                        clampMotion(l.body);
                        wake(idx === centerIdx);
                    };

                    letters.forEach((l, idx) => {
                        const dist = Math.abs(idx - centerIdx);
                        if (dist === 0) {
                            applyPoke(l, idx);
                            return;
                        }
                        const tid = setTimeout(() => {
                            waveTimers.delete(tid);
                            applyPoke(l, idx);
                        }, dist * POKE_STAGGER_MS);
                        waveTimers.add(tid);
                    });
                }

                const getPos = (e) => {
                    const r = container.getBoundingClientRect();
                    return { x: e.clientX - r.left, y: e.clientY - r.top };
                };

                const startGrab = (letter, idx, pos, pointerId, pointerType, timestamp) => {
                    if (!engine) return;
                    const c = Constraint.create({
                        pointA: { ...pos },
                        bodyB: letter.body,
                        pointB: { x: pos.x - letter.body.position.x, y: pos.y - letter.body.position.y },
                        length: 0,
                        stiffness: 0.28,
                        damping: 0.12,
                    });
                    Composite.add(engine.world, c);
                    dragState = {
                        letter,
                        c,
                        idx,
                        t: timestamp,
                        sx: pos.x,
                        sy: pos.y,
                        moved: 0,
                        id: pointerId,
                    };
                    letter.span.classList.add('is-grabbed');
                    if (pointerType === 'mouse' && typeof letter.span.setPointerCapture === 'function') {
                        try {
                            letter.span.setPointerCapture(pointerId);
                        } catch {
                            // Abaikan jika browser menolak pointer capture
                        }
                    }
                    if (canPlaySound() && sfxRef.current) {
                        sfxRef.current.grab();
                    }
                    wake(true);
                };

                const onDown = (e) => {
                    const span = e.target.closest('span[data-dw-char="1"]');
                    const idx = spans.indexOf(span);
                    if (idx === -1 || !letters[idx]) return;

                    const pos = getPos(e);
                    unlockAudioOnGesture();

                    if (e.pointerType === 'mouse') {
                        e.preventDefault();
                        startGrab(letters[idx], idx, pos, e.pointerId, e.pointerType, performance.now());
                    } else {
                        // Sentuhan HP: jangan preventDefault agar scroll vertikal tetap lancar
                        lastInputAt = performance.now();
                        pendingTouch = {
                            letter: letters[idx],
                            idx,
                            id: e.pointerId,
                            t: lastInputAt,
                            sx: pos.x,
                            sy: pos.y,
                        };
                    }
                };

                const onMove = (e) => {
                    if (!isVisible && !dragState && !pendingTouch) return;
                    const pos = getPos(e);
                    if (pendingTouch && e.pointerId === pendingTouch.id) {
                        const adx = Math.abs(pos.x - pendingTouch.sx);
                        const ady = Math.abs(pos.y - pendingTouch.sy);
                        if (ady > TOUCH_DRAG_PX + 2 && ady > adx) {
                            // Gerakan vertikal: serahkan ke browser scroll tanpa membajak
                            pendingTouch = null;
                            return;
                        }
                        if (adx > TOUCH_DRAG_PX && adx >= ady) {
                            const pt = pendingTouch;
                            pendingTouch = null;
                            startGrab(pt.letter, pt.idx, pos, pt.id, e.pointerType, pt.t);
                        }
                    }

                    if (dragState && e.pointerId === dragState.id) {
                        dragState.c.pointA.x = pos.x;
                        dragState.c.pointA.y = pos.y;
                        dragState.moved = Math.max(
                            dragState.moved,
                            Math.hypot(pos.x - dragState.sx, pos.y - dragState.sy)
                        );
                        wake(true);
                    } else if (e.pointerType === 'mouse') {
                        const dx = lastPointer ? pos.x - lastPointer.x : e.movementX || 0;
                        const dy = lastPointer ? pos.y - lastPointer.y : e.movementY || 0;
                        const speed = Math.hypot(dx, dy);
                        if (speed > HOVER_MIN_SPEED) {
                            let nudged = false;
                            for (const l of letters) {
                                if (
                                    Math.abs(pos.x - l.body.position.x) < l.w * 0.56 &&
                                    Math.abs(pos.y - l.body.position.y) < l.h * 0.56
                                ) {
                                    const f = Math.min(1, HOVER_CAP / speed) * HOVER_STRENGTH;
                                    const vel = Body.getVelocity(l.body);
                                    Body.setVelocity(l.body, { x: vel.x + dx * f, y: vel.y + dy * f });
                                    Body.setAngularVelocity(
                                        l.body,
                                        Body.getAngularVelocity(l.body) +
                                            dx * f * 0.004 * Math.sign(pos.y - l.body.position.y || 1)
                                    );
                                    clampMotion(l.body);
                                    nudged = true;
                                }
                            }
                            if (nudged) {
                                if (canPlaySound() && sfxRef.current) {
                                    sfxRef.current.hover(speed);
                                }
                                wake(true);
                            }
                        }
                    }
                    lastPointer = pos;
                };

                const onUp = (e) => {
                    if (pendingTouch && e.pointerId === pendingTouch.id) {
                        const pt = pendingTouch;
                        pendingTouch = null;
                        if (e.type === 'pointerup' && performance.now() - pt.t < 260) {
                            pokeWave(pt.idx);
                        }
                        return;
                    }
                    if (!dragState || e.pointerId !== dragState.id) return;
                    const { letter, c, idx, t, moved } = dragState;
                    if (engine) {
                        Composite.remove(engine.world, c);
                    }
                    letter.span.classList.remove('is-grabbed');
                    dragState = null;
                    clampMotion(letter.body);
                    if (e.type === 'pointerup' && moved < 10 && performance.now() - t < 260) {
                        pokeWave(idx);
                    }
                    wake(true);
                };

                function loop(now) {
                    rafId = null;
                    if (cancelled || !engine || !isAwake || !isVisible || !isTabActive) return;

                    // Ukur FPS nyata pada 2 detik aktif pertama (abaikan jeda tab/frame outlier > 250ms)
                    if (!fpsChecked) {
                        if (fpsPrevNow > 0) {
                            const rawDt = now - fpsPrevNow;
                            if (rawDt > 0 && rawDt < 250) {
                                fpsActiveMs += rawDt;
                                fpsFrames += 1;
                            }
                            const fpsStatus = evaluateFpsWindow(fpsFrames, fpsActiveMs);
                            if (fpsStatus.evaluated) {
                                fpsChecked = true;
                                if (fpsStatus.shouldFallback) {
                                    setRuntimeLowFps(true);
                                    return;
                                }
                            }
                        }
                        fpsPrevNow = now;
                    }

                    const dt = Math.min(34, Math.max(0, now - lastTime));
                    lastTime = now;

                    // Mode pulang ("homing"): aktif sementara bila idle >= 500ms atau ada pasangan tertukar
                    // yang macet berkecepatan rendah, lalu matikan lagi begitu semua huruf kembali ke asalnya.
                    if (!recoveryTween && !dragState && waveTimers.size === 0) {
                        if (!isHomingMode && !isWithinHomeTolerance()) {
                            const idleElapsed = now - lastInputAt;
                            if (idleElapsed >= HOMING_IDLE_MS) {
                                setHomingMode(true);
                            } else if (hasStuckSwappedPair()) {
                                if (++stuckPairFrames >= STUCK_CONFIRM_FRAMES) {
                                    setHomingMode(true);
                                }
                            } else {
                                stuckPairFrames = 0;
                            }
                        } else if (isHomingMode && isWithinHomeTolerance()) {
                            setHomingMode(false);
                        }
                    } else {
                        stuckPairFrames = 0;
                    }

                    // Pengaman pemulihan wajib: bila tanpa input >= 700ms masih ada huruf > 2px dari asal,
                    // jalankan tween kritis-teredam (<= 240ms) ke posisi & urutan tepat tanpa macet.
                    if (!recoveryTween && !dragState && waveTimers.size === 0 && now - lastInputAt >= RECOVERY_IDLE_MS) {
                        let needsRecovery = false;
                        for (const l of letters) {
                            if (
                                Math.hypot(l.body.position.x - l.hx, l.body.position.y - l.hy) > RECOVERY_TRIGGER_PX ||
                                Math.abs(l.body.angle - l.ha) > 0.035
                            ) {
                                needsRecovery = true;
                                break;
                            }
                        }
                        if (needsRecovery) {
                            setHomingMode(true);
                            recoveryTween = {
                                startAt: now,
                                from: letters.map((l) => ({
                                    x: l.body.position.x,
                                    y: l.body.position.y,
                                    angle: l.body.angle,
                                })),
                            };
                        }
                    }

                    if (recoveryTween) {
                        const progress = Math.min(1, (now - recoveryTween.startAt) / RECOVERY_DURATION_MS);
                        const eased = 1 - Math.pow(1 - progress, 3);
                        letters.forEach((l, idx) => {
                            const start = recoveryTween.from[idx];
                            Body.setPosition(l.body, {
                                x: start.x + (l.hx - start.x) * eased,
                                y: start.y + (l.hy - start.y) * eased,
                            });
                            Body.setAngle(l.body, start.angle + (l.ha - start.angle) * eased);
                            Body.setVelocity(l.body, { x: 0, y: 0 });
                            Body.setAngularVelocity(l.body, 0);
                        });
                        if (progress >= 1) {
                            recoveryTween = null;
                            setHomingMode(false);
                            acc = 0;
                        }
                        syncDOM();
                    } else {
                        acc += dt;
                        // Maksimal 1 langkah tetap (2 substep) per frame rAF agar perangkat lambat/CPU 4x
                        // tidak masuk spiral frame-ganda yang memicu long task.
                        if (acc >= FIXED_DT) {
                            stepPhysicsFrame();
                            acc = Math.min(acc - FIXED_DT, FIXED_DT * 0.5);
                        }
                        if (isHomingMode && isWithinHomeTolerance()) {
                            setHomingMode(false);
                        }
                        syncDOM();
                    }

                    if (!dragState && !recoveryTween && waveTimers.size === 0 && isSettled()) {
                        if (++settleFrames >= SLEEP_STABLE_FRAMES) {
                            setHomingMode(false);
                            letters.forEach((l) => {
                                Body.setPosition(l.body, { x: l.hx, y: l.hy });
                                Body.setAngle(l.body, l.ha);
                                Body.setVelocity(l.body, { x: 0, y: 0 });
                                Body.setAngularVelocity(l.body, 0);
                            });
                            syncDOM();
                            isAwake = false;
                            container.classList.remove('is-animating');
                            fpsPrevNow = 0;
                            return;
                        }
                    } else {
                        settleFrames = 0;
                    }

                    rafId = requestAnimationFrame(loop);
                }

                let resizeTimer = null;
                const onResize = () => {
                    const nextW = Math.round(stageRef.current?.clientWidth || window.innerWidth);
                    if (Math.abs(nextW - lastContainerWidth) < 4) return;
                    lastContainerWidth = nextW;
                    if (resizeTimer !== null) clearTimeout(resizeTimer);
                    resizeTimer = setTimeout(() => {
                        resizeTimer = null;
                        setup();
                    }, RESIZE_DEBOUNCE_MS);
                };

                const onVisibilityChange = () => {
                    isTabActive = !document.hidden;
                    if (!isTabActive) {
                        stopLoop();
                    } else if (isAwake && isVisible) {
                        ensureLoop();
                    }
                };

                let observer = null;
                if (typeof IntersectionObserver === 'function' && stageRef.current) {
                    observer = new IntersectionObserver(
                        (entries) => {
                            const entry = entries[0];
                            isVisible = Boolean(entry?.isIntersecting);
                            if (!isVisible) {
                                stopLoop();
                            } else if (isAwake && isTabActive) {
                                ensureLoop();
                            }
                        },
                        { threshold: 0.05 }
                    );
                    observer.observe(stageRef.current);
                }

                const onPageGesture = () => {
                    unlockAudioOnGesture();
                    if (sfxRef.current?.hasContext()) {
                        window.removeEventListener('pointerdown', onPageGesture, true);
                        window.removeEventListener('touchstart', onPageGesture, true);
                        window.removeEventListener('keydown', onPageGesture, true);
                    }
                };

                container.addEventListener('pointerdown', onDown);
                window.addEventListener('pointerdown', onPageGesture, { capture: true, passive: true });
                window.addEventListener('touchstart', onPageGesture, { capture: true, passive: true });
                window.addEventListener('keydown', onPageGesture, { capture: true, passive: true });
                window.addEventListener('pointermove', onMove, { passive: true });
                window.addEventListener('pointerup', onUp);
                window.addEventListener('pointercancel', onUp);
                window.addEventListener('resize', onResize, { passive: true });
                document.addEventListener('visibilitychange', onVisibilityChange);

                const readyFonts = document.fonts?.ready || Promise.resolve();
                readyFonts.then(() => {
                    if (!cancelled) {
                        setup();
                    }
                });

                cleanupPhysics = () => {
                    clearWaveTimers();
                    if (resizeTimer !== null) clearTimeout(resizeTimer);
                    stopLoop();
                    container.classList.remove('is-physics', 'is-animating');
                    delete container.dataset.homingMode;
                    container.style.width = '';
                    container.style.height = '';
                    spans.forEach((s) => {
                        s.style.transform = '';
                        s.classList.remove('is-grabbed');
                    });
                    if (observer) observer.disconnect();
                    container.removeEventListener('pointerdown', onDown);
                    window.removeEventListener('pointerdown', onPageGesture, true);
                    window.removeEventListener('touchstart', onPageGesture, true);
                    window.removeEventListener('keydown', onPageGesture, true);
                    window.removeEventListener('pointermove', onMove);
                    window.removeEventListener('pointerup', onUp);
                    window.removeEventListener('pointercancel', onUp);
                    window.removeEventListener('resize', onResize);
                    document.removeEventListener('visibilitychange', onVisibilityChange);
                    if (engine) {
                        Events.off(engine);
                        Engine.clear(engine);
                    }
                    setPhysicsReady(false);
                };
            } catch {
                // Jika pemuatan dinamis gagal, pertahankan teks statis
                setPhysicsReady(false);
            }
        };

        firstPaintRaf = requestAnimationFrame(() => {
            idleHandle = setTimeout(() => {
                startLazyPhysics();
            }, 0);
        });

        return () => {
            cancelled = true;
            if (firstPaintRaf !== null) cancelAnimationFrame(firstPaintRaf);
            if (idleHandle !== null) clearTimeout(idleHandle);
            if (cleanupPhysics) cleanupPhysics();
            if (sfxRef.current) {
                sfxRef.current.close();
                sfxRef.current = null;
            }
        };
    }, [chars, isStaticMode]);

    const physicsState = isStaticMode ? 'static' : physicsReady ? 'active' : 'loading';

    return (
        <div
            ref={stageRef}
            className="dw-lockup"
            data-physics-mode={physicsState}
            data-fallback-reason={fallbackState.reason || ''}
        >
            <span className="dw-sr-only">{cleanWord}</span>

            <div aria-hidden="true" className="dw-stage">
                <div
                    ref={wordRef}
                    className={`dw-word ${isStaticMode ? 'is-static' : ''}`}
                >
                    {chars.map((ch, idx) =>
                        ch === ' ' ? (
                            <span key={`sp-${idx}`} className="dw-space">
                                &nbsp;
                            </span>
                        ) : (
                            <span
                                key={`ch-${idx}`}
                                data-dw-char="1"
                                className={
                                    isStaticMode && idx === chars.length - 1 ? 'dw-last-tilt' : undefined
                                }
                            >
                                {ch}
                            </span>
                        )
                    )}
                </div>
            </div>
        </div>
    );
});

export default DraggableWord;
