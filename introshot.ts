// Final de l'intro : coup de feu vers le joueur, écran brisé, éclats qui tombent. Sons synthétisés.
// Temps en secondes à partir de la fin de la musique.
export const SHOT = 1.05, IMPACT = 1.42, BREAK = 1.6;

export function addShotSounds(out: Float32Array, sr: number, start: number) {
  let seed = 99; const noise = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;
  function add(at: number, dur: number, f: (t: number) => number) {
    const i0 = Math.round((start + at) * sr), n = Math.min(Math.round(dur * sr), out.length - i0);
    for (let i = 0; i < n; i++) out[i0 + i] = Math.max(-1, Math.min(1, out[i0 + i] + f(i / sr)));
  }
  const click = (at: number) => add(at, .05, t => .35 * noise() * Math.exp(-t * 140) + .2 * Math.sin(2 * Math.PI * 1800 * t) * Math.exp(-t * 90));
  click(.45); click(.6); // arme armée
  let low = 0; // détonation
  add(SHOT, .8, t => { low += (noise() - low) * .25; return (noise() * Math.exp(-t * 28) * .9 + low * Math.exp(-t * 7) * 1.4 + Math.sin(2 * Math.PI * 62 * t) * Math.exp(-t * 9) * .8) * .6; });
  // verre : choc puis éclats qui tintent
  let prev = 0; add(IMPACT, .5, t => { const x = noise(), y = x - prev; prev = x; return y * Math.exp(-t * 11) * .55; });
  for (let i = 0; i < 46; i++) {
    const at = IMPACT + (i < 14 ? i * .018 : .3 + (i - 14) * .031), f = 2300 + (noise() + 1) * 2100, a = .16 * (1 - i / 60);
    add(at, .14, t => a * Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 38));
  }
}

// découpe l'image en éclats autour du point d'impact ; draw(ctx, t) dessine leur état à l'instant t
export function makeShatter(picture: HTMLCanvasElement, w: number, h: number) {
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cx = w / 2, cy = h / 2, rays = 15, far = Math.hypot(w, h) * .62, radii = [0, h * .09, h * .23, h * .46, far];
  const angle = Array.from({ length: rays }, (_, i) => (i + rnd() * .55) / rays * Math.PI * 2);
  const ring = radii.map((r, k) => angle.map(a => { const rr = k === 0 ? 0 : k === radii.length - 1 ? far * 1.15 : r * (.75 + rnd() * .5); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; }));
  const shards: { pts: number[][]; x: number; y: number; vx: number; vy: number; spin: number; delay: number }[] = [];
  for (let k = 0; k < radii.length - 1; k++) for (let i = 0; i < rays; i++) {
    const j = (i + 1) % rays, pts = k === 0 ? [ring[0][i], ring[1][i], ring[1][j]] : [ring[k][i], ring[k + 1][i], ring[k + 1][j], ring[k][j]];
    const x = pts.reduce((s, p) => s + p[0], 0) / pts.length, y = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    shards.push({ pts, x, y, vx: (x - cx) * (.25 + rnd() * .5), vy: -rnd() * h * .25, spin: (rnd() - .5) * 4, delay: .3 + k * .07 + rnd() * .14 });
  }
  return function draw(c: CanvasRenderingContext2D, t: number) {
    for (const s of shards) {
      const fall = Math.max(0, t - s.delay), dx = s.vx * fall, dy = s.vy * fall + h * 2.6 * fall * fall;
      if (s.y + dy - h * .6 > h) continue;
      c.save(); c.translate(s.x + dx, s.y + dy); c.rotate(s.spin * fall); c.scale(1, 1 - Math.min(.35, fall * .5)); c.translate(-s.x, -s.y);
      c.beginPath(); s.pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
      c.save(); c.clip(); c.drawImage(picture, 0, 0, w, h); if (fall > 0) { c.fillStyle = `rgba(220,240,255,${.06 + .1 * Math.abs(Math.sin(fall * 7 + s.spin))})`; c.fillRect(0, 0, w, h); } c.restore();
      // fissures : apparaissent depuis le centre
      const grow = Math.min(1, t / .16), near = Math.hypot(s.x - cx, s.y - cy) <= far * grow;
      if (near) { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.4; c.stroke(); c.strokeStyle = 'rgba(10,20,25,.5)'; c.lineWidth = .6; c.translate(1.5, 1.5); c.stroke(); }
      c.restore();
    }
    // trou de la balle
    if (t < .42) { c.fillStyle = '#05070a'; c.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, r = h * (i % 2 ? .018 : .036); c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } c.fill(); }
  };
}

// image figée au moment de l'impact : fond de l'intro + rendu 3D
export function snapshot(scene: HTMLCanvasElement, w: number, h: number, behind?: HTMLCanvasElement) {
  const out = document.createElement('canvas'); out.width = Math.round(w); out.height = Math.round(h); const c = out.getContext('2d')!;
  const g = c.createRadialGradient(w * .5, h * .45, 0, w * .5, h * .45, Math.hypot(w * .5, h * .55));
  g.addColorStop(0, '#38463a'); g.addColorStop(.45, '#1b211e'); g.addColorStop(1, '#111613'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  if (behind) { const k = Math.max(w / behind.width, h / behind.height); c.drawImage(behind, (w - behind.width * k) / 2, h - behind.height * k, behind.width * k, behind.height * k); }
  c.drawImage(scene, 0, 0, w, h); return out;
}
