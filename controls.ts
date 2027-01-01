// InputManager : tactile, clavier et souris pilotent les mêmes actions
import { settings } from './settings';
export const JET_KEYS = ['Space', 'KeyQ', 'KeyB', 'ShiftRight', 'Mouse1'];
const jetKey = () => JET_KEYS[settings.jetkey ?? 0] ?? 'Space';
export const touch = matchMedia('(pointer: coarse)').matches;
export const input = { keys: {} as Record<string, boolean>, jx: 0, jy: 0, firing: false, aiming: false, sprint: false, playing: false, mapping: false };
const $ = (id: string) => document.getElementById(id)!;
export function clearInput() { input.firing = input.aiming = input.sprint = false; input.jx = input.jy = 0; input.keys = {}; $('knob').style.transform = ''; }
type Actions = { boost(): void; hop(): void; look(dx: number, dy: number): void; fire(): void; reload(): void; nade(down: boolean): void; pin(): void; med(): void; interact(): void; view(): void; next(): void; select(n: number): void; pause(): void; wheel: { readonly open: boolean; readonly selected: number; show(x?: number, y?: number): void; move(x: number, y: number): void; release(cancelled?: boolean): void; confirm(): void; close(): void; choose(i: number): void } };

export function bindControls(canvas: HTMLElement, a: Actions) {
  // un identifiant de doigt par élément : multitouch sans conflit
  function pad(el: HTMLElement, down: (e: PointerEvent) => void, move?: (e: PointerEvent, dx: number, dy: number) => void, up?: (e: PointerEvent) => void) {
    let id: number | null = null, x = 0, y = 0;
    el.addEventListener('pointerdown', e => { if (!touch || !input.playing || id !== null) return; e.preventDefault(); id = e.pointerId; x = e.clientX; y = e.clientY; el.setPointerCapture(id); down(e); });
    el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; move?.(e, e.clientX - x, e.clientY - y); x = e.clientX; y = e.clientY; });
    const end = (e: PointerEvent) => { if (e.pointerId !== id) return; id = null; up?.(e); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
  }
  const stick = (e: PointerEvent) => {
    const r = $('joy').getBoundingClientRect(), h = r.width / 2; let x = (e.clientX - r.x - h) / (h * .75), y = (e.clientY - r.y - h) / (h * .75);
    const n = Math.max(1, Math.hypot(x, y)); input.jx = x / n; input.jy = y / n; $('knob').style.transform = `translate(${input.jx * 40}px,${input.jy * 40}px)`;
  };
  pad($('joy'), stick, stick, () => { input.jx = input.jy = 0; input.sprint = false; $('knob').style.transform = ''; });
  const drag = (_: PointerEvent, dx: number, dy: number) => a.look(dx * 2.5, dy * 2.5);
  pad(canvas, () => {}, drag);
  for (const id of ['fire', 'fire2']) pad($(id), () => { input.firing = true; a.fire(); }, id === 'fire' ? drag : undefined, () => input.firing = false);
  pad($('jump'), () => { input.keys.Space = true; input.keys.KeyC = false; a.boost(); }, undefined, () => input.keys.Space = false);
  const taps: [string, () => void][] = [['aim', () => input.aiming = !input.aiming], ['duck', () => input.keys.KeyC = !input.keys.KeyC], ['run', () => input.sprint = !input.sprint],
    ['rel', a.reload], ['pin', a.pin], ['med', a.med], ['use', a.interact], ['sw', a.next], ['ammo', a.next], ['pause', a.pause], ['view', a.view]];
  for (const [id, fn] of taps) pad($(id), fn);
  // grenade : appui pour équiper ou viser (le doigt oriente la vue), relâchement pour lancer
  pad($('nade'), () => a.nade(true), drag, () => a.nade(false));
  // émotes : toucher ouvre la roue autour du doigt, glisser vise, relâcher joue
  pad($('emo'), e => a.wheel.show(e.clientX, e.clientY), e => a.wheel.move(e.clientX, e.clientY), e => a.wheel.release(e.type === 'pointercancel'));

  let held = 0;
  const locked = () => !!document.pointerLockElement;
  addEventListener('mousemove', e => { if (locked()) a.look(e.movementX, e.movementY); });
  addEventListener('mousedown', e => { if (!locked()) return; if (a.wheel.open) return e.button === 0 ? a.wheel.confirm() : a.wheel.close(); if (e.button === 0) { input.firing = true; a.fire(); } if (e.button === 2) input.aiming = true; if (e.button === 1 && jetKey() === 'Mouse1') { e.preventDefault(); a.boost(); } });
  addEventListener('mouseup', e => { if (e.button === 0) input.firing = false; if (e.button === 2) input.aiming = false; });
  addEventListener('wheel', e => { if (locked() && !a.wheel.open) a.next(); });
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => {
    if (!locked() && !input.mapping) return; e.preventDefault(); input.keys[e.code] = true; if (e.repeat) return;
    // propulsion sur la touche choisie ; si ce n'est pas Espace, Espace reste un saut ordinaire
    if (e.code === jetKey()) a.boost(); else if (e.code === 'Space') a.hop();
    // roue des émotes : X ouvre ou valide, chiffres 1 à 6 pour choisir directement
    if (e.code === 'KeyX') { if (a.wheel.open) a.wheel.confirm(); else { held = e.timeStamp; a.wheel.show(); } return; }
    if (a.wheel.open && e.code.startsWith('Digit')) return a.wheel.choose(+e.code.slice(5) - 1);
    if (e.code === 'KeyR') a.reload(); if (e.code === 'KeyG') a.nade(true); if (e.code === 'KeyF') a.pin(); if (e.code === 'KeyH') a.med(); if (e.code === 'KeyE') a.interact(); if (e.code === 'KeyV') a.view();
    const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code); if (n >= 0) a.select(n);
  });
  // X maintenu : relâcher valide le secteur visé ; appui bref : la roue reste ouverte
  addEventListener('keyup', e => { input.keys[e.code] = false; if (e.code === 'KeyG') a.nade(false); if (e.code === 'KeyX' && a.wheel.open && a.wheel.selected >= 0 && e.timeStamp - held > 250) a.wheel.confirm(); });
}
