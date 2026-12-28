// Cinématiques réutilisables : plans de caméra, sous-titres, voix, déclencheurs ; toujours passables.
import * as THREE from 'three';
import { el } from './kit';
import { audio } from './audio';

type P = [number, number, number];
export type Shot = { time: number; from: P; to?: P; look: P; lookTo?: P; who?: string; text?: string; enter?: () => void; tick?: (k: number, dt: number) => void };

export function createCinematic() {
  const cam = new THREE.PerspectiveCamera(55, 1, .1, 400);
  const root = el('div'), who = el('b'), text = el('p'), skip = el('button', '', 'Passer'); root.id = 'cine'; skip.type = 'button';
  const sub = el('div', 'sub'); sub.append(who, text); root.append(el('i', 'bar'), sub, skip, el('i', 'bar')); document.body.append(root);
  let shots: Shot[] = [], at = 0, t = 0, done: (() => void) | null = null;
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  const enter = (s: Shot) => {
    who.textContent = s.text ? s.who ?? '' : ''; text.textContent = s.text ?? ''; sub.hidden = !s.text; s.enter?.();
    if (s.text) audio.say(s.text);
  };
  function finish() {
    const end = done; done = null; shots = []; root.classList.remove('on'); document.body.classList.remove('cine'); audio.hush(); end?.();
  }
  const api = {
    cam,
    get active() { return !!done; },
    play(list: Shot[], after: () => void) {
      shots = list; at = 0; t = 0; done = after; root.classList.add('on'); document.body.classList.add('cine'); enter(shots[0]); api.update(0);
    },
    // passer : les déclencheurs restants sont exécutés pour laisser le décor dans son état final
    skip() { if (!done) return; for (let i = at + 1; i < shots.length; i++) shots[i].enter?.(); shots.forEach(s => s.tick?.(1, 0)); finish(); },
    stop() { done = null; finish(); },
    update(dt: number) {
      if (!done) return;
      t += dt; let s = shots[at];
      if (t >= s.time) { s.tick?.(1, dt); if (++at >= shots.length) return finish(); t = 0; s = shots[at]; enter(s); }
      const k = Math.min(1, t / s.time), e = k * k * (3 - 2 * k); s.tick?.(k, dt);
      cam.position.copy(a.set(...s.from)); if (s.to) cam.position.lerp(b.set(...s.to), e);
      a.set(...s.look); if (s.lookTo) a.lerp(b.set(...s.lookTo), e);
      cam.lookAt(a);
    },
    resize(aspect: number) { if (cam.aspect !== aspect) { cam.aspect = aspect; cam.updateProjectionMatrix(); } },
  };
  skip.onclick = () => api.skip();
  addEventListener('keydown', e => { if (done && !e.repeat && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); api.skip(); } }, true);
  return api;
}
