export function fftInPlace(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}

export const nextPow2 = n => 1 << Math.ceil(Math.log2(Math.max(2, n)));
export const mean = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
export const std = a => { const m = mean(a); return Math.sqrt(mean(a.map(v => (v - m) ** 2))) || 1e-9; };
export const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };

export function detrend(x) {
  const n = x.length, tm = (n - 1) / 2, xm = mean(x);
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) { num += (i - tm) * (x[i] - xm); den += (i - tm) ** 2; }
  const k = den ? num / den : 0;
  return x.map((v, i) => v - xm - k * (i - tm));
}

export function resample(samples, fs, keys) {
  const t0 = samples[0].t, t1 = samples[samples.length - 1].t;
  const n = Math.floor((t1 - t0) * fs) + 1, out = {};
  keys.forEach(k => out[k] = []);
  let j = 0;
  for (let i = 0; i < n; i++) {
    const t = t0 + i / fs;
    while (j < samples.length - 2 && samples[j + 1].t < t) j++;
    const a = samples[j], c = samples[Math.min(j + 1, samples.length - 1)], w = c.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (c.t - a.t))) : 0;
    keys.forEach(k => out[k].push(a[k] + (c[k] - a[k]) * w));
  }
  return out;
}

export function bandpass(x, fs, lo, hi) {
  const n = x.length, N = nextPow2(n * 2), re = new Float64Array(N), im = new Float64Array(N);
  const d = detrend(x);
  for (let i = 0; i < n; i++) re[i] = d[i];
  fftInPlace(re, im);
  const tlo = Math.min(0.2, lo * 0.5), thi = 0.3;
  for (let k = 0; k < N; k++) {
    const f = Math.min(k, N - k) * fs / N;
    let g = 0;
    if (f >= lo && f <= hi) g = 1;
    else if (f > lo - tlo && f < lo) g = (f - (lo - tlo)) / tlo;
    else if (f > hi && f < hi + thi) g = 1 - (f - hi) / thi;
    re[k] *= g; im[k] *= g;
  }
  for (let k = 0; k < N; k++) im[k] = -im[k];
  fftInPlace(re, im);
  const out = [];
  for (let i = 0; i < n; i++) out.push(re[i] / N);
  return out;
}

export function spectralPeak(x, fs, lo, hi, harmonic = true) {
  const n = x.length, N = Math.max(4096, nextPow2(n)), re = new Float64Array(N), im = new Float64Array(N);
  const d = detrend(x);
  for (let i = 0; i < n; i++) re[i] = d[i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1)));
  fftInPlace(re, im);
  const df = fs / N, P = [];
  for (let k = 0; k < N / 2; k++) P.push(re[k] * re[k] + im[k] * im[k]);
  const kLo = Math.max(1, Math.ceil(lo / df)), kHi = Math.min(P.length - 2, Math.floor(hi / df));
  let kp = kLo;
  for (let k = kLo; k <= kHi; k++) if (P[k] > P[kp]) kp = k;
  let delta = 0;
  const a = P[kp - 1], b = P[kp], c = P[kp + 1], den = a - 2 * b + c;
  if (den) delta = 0.5 * (a - c) / den;
  const f0 = (kp + delta) * df, w = 0.12;
  let sig = 0, tot = 0;
  for (let k = Math.ceil(lo * 0.85 / df); k <= Math.min(P.length - 1, Math.floor(hi * 1.35 / df)); k++) {
    const f = k * df;
    tot += P[k];
    if (Math.abs(f - f0) <= w || (harmonic && Math.abs(f - 2 * f0) <= w)) sig += P[k];
  }
  return { f: f0, sqi: tot ? sig / tot : 0, amp: Math.sqrt(b) * 2 / mean(Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1)))) / n };
}

export function findPeaks(x, fs, rateBpm) {
  const minDist = Math.max(2, Math.floor(0.6 * fs * 60 / rateBpm)), cand = [];
  for (let i = 1; i < x.length - 1; i++) if (x[i] > x[i - 1] && x[i] >= x[i + 1] && x[i] > 0) cand.push(i);
  cand.sort((a, b) => x[b] - x[a]);
  const kept = [];
  for (const c of cand) if (kept.every(k => Math.abs(k - c) >= minDist)) kept.push(c);
  kept.sort((a, b) => a - b);
  return kept.map(i => {
    const a = x[i - 1], b = x[i], c = x[i + 1], den = a - 2 * b + c;
    return (i + (den ? 0.5 * (a - c) / den : 0)) / fs;
  });
}

export function hrvFromPeaks(pt) {
  const ibi = [];
  for (let i = 1; i < pt.length; i++) ibi.push((pt[i] - pt[i - 1]) * 1000);
  if (ibi.length < 5) return null;
  const med = median(ibi);
  const clean = ibi.filter(v => v > med * 0.75 && v < med * 1.25);
  if (clean.length < 5) return null;
  const diffs = [];
  for (let i = 1; i < clean.length; i++) diffs.push(clean[i] - clean[i - 1]);
  return {
    beats: clean.length + 1,
    hrPeak: 60000 / mean(clean),
    rmssd: Math.sqrt(mean(diffs.map(d => d * d))),
    sdnn: std(clean),
    pnn50: 100 * diffs.filter(d => Math.abs(d) > 50).length / diffs.length
  };
}

export function pos(rgb, fs) {
  const n = rgb.r.length, L = Math.round(1.6 * fs), h = new Array(n).fill(0);
  for (let s = 0; s + L <= n; s++) {
    let mr = 0, mg = 0, mb = 0;
    for (let k = 0; k < L; k++) { mr += rgb.r[s + k]; mg += rgb.g[s + k]; mb += rgb.b[s + k]; }
    mr /= L; mg /= L; mb /= L;
    const s1 = [], s2 = [];
    for (let k = 0; k < L; k++) {
      const r = rgb.r[s + k] / mr, g = rgb.g[s + k] / mg, b = rgb.b[s + k] / mb;
      s1.push(g - b); s2.push(g + b - 2 * r);
    }
    const alpha = std(s1) / std(s2), seg = s1.map((v, k) => v + alpha * s2[k]), m = mean(seg);
    for (let k = 0; k < L; k++) h[s + k] += seg[k] - m;
  }
  return h;
}

export function analyzePulse(samples, fs = 30, mode = 'pos') {
  if (samples.length < fs * 4) return null;
  let raw;
  if (mode === 'pos') raw = pos(resample(samples, fs, ['r', 'g', 'b']), fs);
  else raw = resample(samples, fs, ['v']).v.map(v => -v);
  const f = bandpass(raw, fs, 0.7, 3.0);
  const s = spectralPeak(f, fs, 0.7, 3.0);
  const hr = s.f * 60;
  return { hr, sqi: s.sqi, filtered: f, hrv: hrvFromPeaks(findPeaks(f, fs, hr)) };
}

export const MG = 1000 / 9.80665;

export function swayMetrics(samples, fs = 50) {
  const r = resample(samples, fs, ['x', 'y', 'z']);
  const smooth = a => a.map((v, i) => { let s = 0, n = 0; for (let k = i - 2; k <= i + 2; k++) if (k >= 0 && k < a.length) { s += a[k]; n++; } return s / n; });
  const ml = smooth(detrend(r.x)), ap = smooth(detrend(r.z));
  const dur = ml.length / fs;
  let path = 0;
  for (let i = 1; i < ml.length; i++) path += Math.hypot(ml[i] - ml[i - 1], ap[i] - ap[i - 1]);
  const mx = mean(ml), mz = mean(ap);
  let sxx = 0, szz = 0, sxz = 0;
  for (let i = 0; i < ml.length; i++) { const a = ml[i] - mx, b = ap[i] - mz; sxx += a * a; szz += b * b; sxz += a * b; }
  sxx /= ml.length; szz /= ml.length; sxz /= ml.length;
  const det = Math.max(0, sxx * szz - sxz * sxz);
  return {
    rmsML: Math.sqrt(sxx) * MG,
    rmsAP: Math.sqrt(szz) * MG,
    pathRate: path * MG / dur,
    area95: Math.PI * 5.991 * Math.sqrt(det) * MG * MG
  };
}
