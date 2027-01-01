// Carte tactique : repère libre (toucher ou cliquer), zoom, déplacement, partage d'équipe et repère 3D dans le monde.
import * as THREE from 'three';
import './tacmap.css';
import { KINDS, Kind, Mark, SIZE, View, newView, toWorld, toMap, zoomAt, pan, clampView, inside, readMark, kindOf, MARKS } from './marks';

export type Shared = Mark & { id: string; name: string };
export type TacHooks = {
  canvas: HTMLCanvasElement; scene: THREE.Object3D;
  me(): { x: number; z: number; yaw: number };
  height(x: number, z: number): number; // sommet de ce qui se trouve à cet endroit (toit, plateforme ou sol)
  team(): boolean; // partage possible : partie en équipe en ligne
  send(mark: Mark | null): void;
  mates(): Shared[];
  opened(open: boolean, dropped?: boolean): void;
};

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
const DIAMOND = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1l8 9-8 9-8-9z"/></svg>';

export function createTacMap(h: TacHooks) {
  let mine: Mark | null = null, pending: Mark | null = null, kind: Kind = 'point', share = true, open = false, sent = '';
  const view: View = newView();

  // ───── Panneau ─────
  const panel = el('div'); panel.id = 'tacpanel';
  const status = el('p', 'tac-status'); status.setAttribute('role', 'status');
  const act = (label: string, cls: string, run: () => void) => {
    const b = el('button', cls, label); b.type = 'button';
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!b.disabled) run(); });
    b.addEventListener('click', e => { if (e.detail === 0) run(); }); // clavier
    return b;
  };
  const kinds = el('div', 'tac-kinds');
  const chips = KINDS.map(k => {
    const b = act(k.label, '', () => { kind = k.id; if (pending) pending.kind = kind; else if (mine) { mine = { ...mine, kind }; publish(); } refresh(); });
    b.style.setProperty('--k', k.color); kinds.append(b); return [k.id, b] as const;
  });
  const ok = act('Confirmer', 'tac-ok', () => { if (!pending) return; mine = pending; pending = null; publish(); refresh(); });
  const cancel = act('Annuler', '', () => { pending = null; refresh(); });
  const remove = act('Supprimer', 'tac-del', () => { mine = pending = null; publish(); refresh(); });
  const confirmRow = el('div', 'tac-row'); confirmRow.append(ok, cancel, remove);
  const tools = el('div', 'tac-row tac-tools');
  const centre = act('Ma position', '', () => { const m = h.me(); view.zoom = Math.max(view.zoom, 2); view.cx = m.x; view.cz = m.z; clampView(view); });
  const whole = act('Vue entière', '', () => Object.assign(view, newView()));
  const plus = act('+', 'tac-zoom', () => zoomAt(view, 1.4)), minus = act('−', 'tac-zoom', () => zoomAt(view, 1 / 1.4));
  plus.setAttribute('aria-label', 'Zoomer'); minus.setAttribute('aria-label', 'Dézoomer');
  tools.append(minus, plus, centre, whole);
  const shareBtn = act('', 'tac-share', () => { share = !share; publish(); refresh(); });
  const legend = el('p', 'tac-legend');
  legend.innerHTML = '<span class="l-me">Votre repère</span><span class="l-ally">Repère d’un équipier</span><span class="l-obj">Objectif officiel</span><span class="l-foe">Ennemi</span>';
  panel.append(el('h3', '', 'Carte tactique'), status, kinds, confirmRow, tools, shareBtn, legend);
  document.body.append(panel);

  function publish() {
    const mark = mine && share && h.team() ? mine : null, key = JSON.stringify(mark);
    if (key !== sent) { sent = key; h.send(mark); }
  }
  const describe = (m: Mark) => {
    const me = h.me(), high = h.height(m.x, m.z);
    return `${kindOf(m.kind).label} · ${Math.round(Math.hypot(m.x - me.x, m.z - me.z))} m${high > 1 ? ` · en hauteur (${Math.round(high)} m)` : ''}`;
  };
  let note = '', noteEnd = 0;
  function refresh() {
    for (const [id, b] of chips) b.setAttribute('aria-pressed', `${(pending?.kind ?? kind) === id}`);
    ok.hidden = cancel.hidden = !pending; remove.hidden = !mine;
    ok.textContent = mine ? 'Déplacer ici' : 'Confirmer';
    const text = performance.now() < noteEnd ? note : pending ? `À confirmer : ${describe(pending)}` : mine ? describe(mine) : 'Touchez la carte pour placer un repère.';
    if (status.textContent !== text) status.textContent = text;
    const team = h.team();
    shareBtn.disabled = !team; shareBtn.setAttribute('aria-pressed', `${team && share}`);
    shareBtn.textContent = !team ? 'Partage : en équipe en ligne' : share ? 'Partagé avec l’équipe' : 'Repère personnel';
  }

  // ───── Gestes sur la carte ─────
  const fingers = new Map<number, { x: number; y: number; x0: number; y0: number; moved: boolean }>();
  let spread = 0;
  const at = (x: number, y: number) => { const r = h.canvas.getBoundingClientRect(); return { u: (x - r.left) / r.width, v: (y - r.top) / r.height, w: r.width }; };
  // en capture : le toucher qui ouvre la carte ne pose pas de repère
  h.canvas.addEventListener('pointerdown', e => {
    if (document.body.dataset.ui !== 'map' || e.button > 0) return;
    e.preventDefault(); h.canvas.setPointerCapture?.(e.pointerId);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: fingers.size > 0 });
    if (fingers.size === 2) { const [a, b] = [...fingers.values()]; spread = Math.hypot(a.x - b.x, a.y - b.y); a.moved = b.moved = true; }
  }, true);
  h.canvas.addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId); if (!f) return;
    const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY;
    if (Math.hypot(e.clientX - f.x0, e.clientY - f.y0) > 10) f.moved = true;
    const { w } = at(e.clientX, e.clientY);
    if (fingers.size === 2) {
      const [a, b] = [...fingers.values()], now = Math.hypot(a.x - b.x, a.y - b.y), mid = at((a.x + b.x) / 2, (a.y + b.y) / 2);
      if (spread > 0 && now > 0) zoomAt(view, now / spread, mid.u, mid.v);
      spread = now; pan(view, dx / w / 2, dy / w / 2);
    } else if (f.moved) pan(view, dx / w, dy / w);
  });
  const lift = (e: PointerEvent) => {
    const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId);
    if (e.type !== 'pointerup' || f.moved) return;
    const p = at(e.clientX, e.clientY); if (p.u < 0 || p.u > 1 || p.v < 0 || p.v > 1) return;
    const world = toWorld(view, p.u, p.v);
    if (!inside(world)) { note = 'Hors de la zone jouable : choisissez un autre point.'; noteEnd = performance.now() + 2200; return refresh(); }
    noteEnd = 0; pending = readMark({ ...world, kind }); refresh();
  };
  h.canvas.addEventListener('pointerup', lift); h.canvas.addEventListener('pointercancel', lift);
  h.canvas.addEventListener('wheel', e => { if (!open) return; e.preventDefault(); e.stopPropagation(); const p = at(e.clientX, e.clientY); zoomAt(view, e.deltaY < 0 ? 1.2 : 1 / 1.2, p.u, p.v); }, { passive: false });

  // ───── Dessin sur la carte (repère en unités du canvas, 0 à 150) ─────
  function diamond(ctx: CanvasRenderingContext2D, m: Mark, style: 'mine' | 'ally' | 'pending', name = '') {
    const p = toMap(open ? view : newView(), m.x, m.z), edge = 5;
    const x = Math.max(edge, Math.min(SIZE - edge, p.u * SIZE)), y = Math.max(edge, Math.min(SIZE - edge, p.v * SIZE)); // hors champ : collé au bord
    const r = open ? 4.2 : 5.5, color = kindOf(m.kind).color;
    ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * .85, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r * .85, y); ctx.closePath();
    ctx.lineWidth = 1.2;
    if (style === 'mine') { ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.stroke(); }
    else if (style === 'ally') { ctx.fillStyle = '#0b1016cc'; ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = color; ctx.stroke(); }
    else { ctx.setLineDash([2, 1.4]); ctx.strokeStyle = color; ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(x, y, r + 3 + Math.sin(performance.now() / 160), 0, 7); ctx.stroke(); }
    if (open && name) { ctx.font = '600 5px Barlow, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText(name, x, y - r - 2); }
  }

  // ───── Repères dans le monde ─────
  const beams = new Map<string, THREE.Mesh>(), beamGeo = new THREE.CylinderGeometry(.09, .09, 14, 6, 1, true);
  const layer = el('div'); layer.id = 'tacmarks'; document.body.append(layer);
  const tags = new Map<string, { root: HTMLElement; text: HTMLElement }>();
  const q = new THREE.Vector3();
  function world(camera: THREE.Camera, shown: boolean) {
    const list = [...(mine ? [{ key: 'me', m: mine, name: '' }] : []), ...h.mates().map(m => ({ key: m.id, m: m as Mark, name: m.name }))];
    for (const [key, b] of beams) if (!list.some(l => l.key === key)) { b.removeFromParent(); (b.material as THREE.Material).dispose(); beams.delete(key); tags.get(key)?.root.remove(); tags.delete(key); }
    const me = h.me(), w = innerWidth, ht = innerHeight;
    for (const { key, m, name } of list) {
      let beam = beams.get(key);
      if (!beam) {
        beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ transparent: true, opacity: .34, depthWrite: false, fog: false }));
        beam.userData.keep = true; h.scene.add(beam); beams.set(key, beam);
        const root = el('div', `tag${name ? ' ally' : ''}`), text = el('span'); root.innerHTML = DIAMOND; root.append(text); layer.append(root); tags.set(key, { root, text });
      }
      const base = h.height(m.x, m.z), dist = Math.hypot(m.x - me.x, m.z - me.z);
      beam.position.set(m.x, base + 7, m.z); (beam.material as THREE.MeshBasicMaterial).color.set(kindOf(m.kind).color);
      beam.visible = shown && dist > 2.5;
      const tag = tags.get(key)!; tag.root.hidden = !shown; if (!shown) continue;
      q.set(m.x, base + 2.4, m.z).applyMatrix4(camera.matrixWorldInverse);
      const behind = q.z > -.1; q.applyMatrix4((camera as THREE.PerspectiveCamera).projectionMatrix);
      let x = q.x, y = q.y; if (behind) { x = -x; y = -y; }
      const off = behind || Math.abs(x) > .86 || Math.abs(y) > .74;
      if (off) { // hors champ : ramené sur le bord, dans la bonne direction
        const len = Math.max(Math.abs(x) / .86, Math.abs(y) / .74) || 1; x /= len; y /= len;
        if (behind && Math.abs(x) < .3) { x = x < 0 ? -.86 : .86; y = 0; }
      }
      tag.root.classList.toggle('off', off);
      tag.root.style.transform = `translate(${((x + 1) / 2 * w).toFixed(1)}px,${((1 - y) / 2 * ht).toFixed(1)}px) translate(-50%,-50%)`;
      tag.root.style.setProperty('--k', kindOf(m.kind).color);
      const label = `${name || kindOf(m.kind).label} · ${Math.round(dist)} m`; if (tag.text.textContent !== label) tag.text.textContent = label;
    }
  }

  return {
    get open() { return open; },
    get mine() { return mine; },
    get view() { return view; },
    // suit l'état de l'interface : ouverture, fermeture (bouton, clavier, mort)
    sync() {
      const now = document.body.dataset.ui === 'map';
      if (now === open) return;
      open = now; pending = null; fingers.clear(); if (open) Object.assign(view, newView()); refresh(); h.opened(open);
    },
    // la partie s'interrompt : la carte est abandonnée sans reprendre la souris
    drop() { if (open) { open = false; pending = null; fingers.clear(); h.opened(false, true); } this.hide(); },
    // à placer avant le dessin de la carte : zoom et déplacement
    apply(ctx: CanvasRenderingContext2D) {
      if (!open) return;
      ctx.translate(75, 75); ctx.scale(view.zoom, view.zoom); ctx.translate(-75 - view.cx * 1.8, -75 - view.cz * 1.8);
      ctx.strokeStyle = '#d9c79a88'; ctx.lineWidth = 1 / view.zoom; ctx.strokeRect(75 - MARKS.limit * 1.8, 75 - MARKS.limit * 1.8, MARKS.limit * 3.6, MARKS.limit * 3.6);
    },
    // repères par-dessus la carte (hors transformation)
    draw(ctx: CanvasRenderingContext2D) {
      for (const m of h.mates()) diamond(ctx, m, 'ally', m.name);
      if (mine) diamond(ctx, mine, 'mine');
      if (open && pending) diamond(ctx, pending, 'pending');
    },
    frame(camera: THREE.Camera, shown: boolean) { if (open) refresh(); publish(); world(camera, shown); },
    // nouvelle partie : les repères repartent de zéro
    reset() { mine = pending = null; sent = ''; Object.assign(view, newView()); refresh(); },
    hide() { for (const b of beams.values()) b.visible = false; for (const t of tags.values()) t.root.hidden = true; },
  };
}
