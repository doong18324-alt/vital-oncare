let actx = null;

export function audio() {
  if (!actx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (C) actx = new C();
  }
  if (actx && actx.state === 'suspended') actx.resume();
  return actx;
}

export function beep(freq = 880, dur = 0.18, vol = 0.25) {
  const a = audio();
  if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.frequency.value = freq; o.type = 'sine';
  g.gain.setValueAtTime(vol, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
  o.connect(g).connect(a.destination);
  o.start(); o.stop(a.currentTime + dur + 0.02);
}

export function speak(text, rate = 1) {
  try {
    if (!window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ko-KR'; u.rate = rate;
    const v = speechSynthesis.getVoices().find(v => v.lang && v.lang.startsWith('ko'));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch (e) {}
}

let lock = null;
export async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator) lock = await navigator.wakeLock.request('screen');
    if (!on && lock) { await lock.release(); lock = null; }
  } catch (e) {}
}

export async function motionPermission() {
  audio();
  try {
    if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
      const r = await DeviceMotionEvent.requestPermission();
      if (r !== 'granted') return false;
    }
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      try { await DeviceOrientationEvent.requestPermission(); } catch (e) {}
    }
    return typeof DeviceMotionEvent !== 'undefined';
  } catch (e) { return false; }
}

export function startMotion(onSample) {
  const t0 = performance.now();
  const h = e => {
    const g = e.accelerationIncludingGravity || {}, a = e.acceleration || {}, r = e.rotationRate || {};
    onSample({
      t: (performance.now() - t0) / 1000,
      x: g.x ?? 0, y: g.y ?? 0, z: g.z ?? 0,
      lx: a.x ?? null, ly: a.y ?? null, lz: a.z ?? null,
      ra: r.alpha ?? 0, rb: r.beta ?? 0, rg: r.gamma ?? 0,
      dt: e.interval
    });
  };
  window.addEventListener('devicemotion', h);
  return () => window.removeEventListener('devicemotion', h);
}

export function sampleRate(samples) {
  if (samples.length < 3) return 0;
  return (samples.length - 1) / (samples[samples.length - 1].t - samples[0].t);
}

export function countdown(el, n = 3) {
  return new Promise(res => {
    let k = n;
    const tick = () => {
      if (k === 0) { el.textContent = '시작'; beep(1320, 0.35); res(); return; }
      el.textContent = k; beep(880, 0.15); k--; setTimeout(tick, 1000);
    };
    tick();
  });
}

export async function openCamera(facing = 'user', torch = false) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } });
  let torchOn = false;
  if (torch) {
    const track = stream.getVideoTracks()[0];
    try { await track.applyConstraints({ advanced: [{ torch: true }] }); torchOn = true; } catch (e) {}
  }
  return { stream, torchOn };
}

export function stopStream(stream) { if (stream) stream.getTracks().forEach(t => t.stop()); }

export function onVideoFrame(video, cb) {
  let alive = true;
  const loop = (now, meta) => {
    if (!alive) return;
    cb(meta && meta.mediaTime != null ? meta.mediaTime : performance.now() / 1000);
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(loop);
    else requestAnimationFrame(t => loop(t, null));
  };
  if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(loop);
  else requestAnimationFrame(t => loop(t, null));
  return () => { alive = false; };
}

let visionLib = null;
export async function mediapipe() {
  if (!visionLib) {
    const v = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
    const files = await v.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
    visionLib = { v, files };
  }
  return visionLib;
}

export async function createWithFallback(Cls, files, options) {
  for (const delegate of ['GPU', 'CPU']) {
    try { return await Cls.createFromOptions(files, { ...options, baseOptions: { ...options.baseOptions, delegate } }); } catch (e) {}
  }
  return null;
}
