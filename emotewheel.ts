// Roue des émotes : six secteurs illustrés autour du point touché (ou au centre avec la souris).
import './emotes.css';
import { getEmote, SLOTS, Slots } from './emotes';

export type WheelDeps = { slots(): Slots; picture(id: string): string; pick(id: string): void; touch: boolean };

export function createWheel(d: WheelDeps) {
  const root = document.createElement('div'); root.id = 'wheel'; root.setAttribute('role', 'menu'); root.setAttribute('aria-label', 'Roue des émotes');
  const ring = document.createElement('div'); ring.className = 'ring';
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '-100 -100 200 200');
  const point = (r: number, a: number) => `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`;
  const sectors = Array.from({ length: SLOTS }, (_, i) => {
    const a = i * Math.PI * 2 / SLOTS, h = Math.PI / SLOTS - .025, path = document.createElementNS(NS, 'path');
    path.setAttribute('d', `M${point(34, a - h)}L${point(98, a - h)}A98 98 0 0 1 ${point(98, a + h)}L${point(34, a + h)}A34 34 0 0 0 ${point(34, a - h)}Z`);
    svg.append(path); return path;
  });
  const cells = Array.from({ length: SLOTS }, (_, i) => {
    const c = document.createElement('figure'), a = i * Math.PI * 2 / SLOTS;
    c.style.left = `${50 + Math.sin(a) * 33}%`; c.style.top = `${50 - Math.cos(a) * 33}%`; ring.append(c); return c;
  });
  const hub = document.createElement('p'); ring.prepend(svg); ring.append(hub); root.append(ring); document.body.append(root);

  let open = false, sel = -1, cx = 0, cy = 0, vx = 0, vy = 0, left = false, opened = 0, slots: Slots = [];
  const radius = () => ring.offsetWidth / 2 || 150;
  function highlight(i: number) {
    sel = i;
    sectors.forEach((s, n) => s.classList.toggle('on', n === i));
    cells.forEach((c, n) => c.classList.toggle('on', n === i));
    const e = i >= 0 ? getEmote(slots[i]) : undefined;
    hub.textContent = i < 0 ? '✕ Annuler' : e ? e.name : 'Emplacement libre';
    hub.classList.toggle('cancel', i < 0);
  }
  // vecteur depuis le centre : zone centrale = annulation, sinon le secteur visé
  function aim(dx: number, dy: number) {
    const r = radius(), dist = Math.hypot(dx, dy);
    if (dist > r * .34) left = true;
    highlight(dist < r * .34 || dist > r * 1.25 ? -1 : (Math.round(Math.atan2(dx, -dy) / (Math.PI * 2 / SLOTS)) + SLOTS) % SLOTS);
  }
  function close() { open = false; root.classList.remove('open'); sel = -1; }
  function confirm() {
    if (!open) return; const id = sel >= 0 ? slots[sel] : null; close();
    if (id) d.pick(id);
  }
  // mode tactile « touchez puis choisissez » : la roue reste ouverte, un second toucher décide
  root.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!d.touch) return; root.setPointerCapture?.(e.pointerId); aim(e.clientX - cx, e.clientY - cy); });
  root.addEventListener('pointermove', e => { if (d.touch && e.buttons) aim(e.clientX - cx, e.clientY - cy); });
  root.addEventListener('pointerup', e => { if (d.touch && performance.now() - opened > 80) { aim(e.clientX - cx, e.clientY - cy); confirm(); } });

  return {
    get open() { return open; },
    get selected() { return sel; },
    show(x?: number, y?: number) {
      slots = d.slots(); open = true; left = false; vx = vy = 0; opened = performance.now();
      cells.forEach((c, i) => {
        const e = getEmote(slots[i]); c.classList.toggle('empty', !e); c.replaceChildren();
        if (!e) return void c.append(document.createTextNode('+'));
        const img = document.createElement('img'); img.src = d.picture(e.id); img.alt = e.name; img.draggable = false;
        const b = document.createElement('figcaption'); b.textContent = d.touch ? e.name : `${i + 1} · ${e.name}`; c.append(img, b);
      });
      root.classList.add('open');
      const r = radius(), W = innerWidth, H = innerHeight, keep = (v: number, max: number) => Math.max(r + 4, Math.min(max - r - 4, v));
      cx = keep(x ?? W / 2, W); cy = keep(y ?? H / 2, H);
      ring.style.left = `${cx}px`; ring.style.top = `${cy}px`; highlight(-1);
    },
    // doigt resté sur le bouton : glisser vers un secteur
    move(x: number, y: number) { if (open) aim(x - cx, y - cy); },
    // doigt levé : un secteur visé joue, un retour au centre annule, un simple toucher laisse la roue ouverte
    release(cancelled = false) { if (!open) return; if (cancelled) return close(); if (sel >= 0) confirm(); else if (left) close(); },
    // souris capturée : les déplacements dirigent un curseur virtuel
    nudge(dx: number, dy: number) {
      if (!open) return; vx += dx; vy += dy; const m = radius() * .8, n = Math.hypot(vx, vy);
      if (n > m) { vx *= m / n; vy *= m / n; }
      aim(vx, vy);
    },
    choose(i: number) { if (open && i >= 0 && i < SLOTS && slots[i]) { highlight(i); confirm(); } },
    confirm, close,
  };
}
export type Wheel = ReturnType<typeof createWheel>;
