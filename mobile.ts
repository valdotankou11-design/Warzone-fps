// Plein écran, dimensions réelles de la zone visible et clavier virtuel
import './mobile.css';
const root = document.documentElement;
const icon = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const ENTER = 'M3 3h7v2H5v5H3zm11 0h7v7h-2V5h-5zM3 14h2v5h5v2H3zm16 0h2v7h-7v-2h5z', EXIT = 'M8 3h2v7H3V8h5zm6 0h2v5h5v2h-7zM3 14h7v7H8v-5H3zm11 0h7v2h-5v5h-2z';
const btn = Object.assign(document.createElement('button'), { id: 'fs', type: 'button' }), toast = Object.assign(document.createElement('div'), { id: 'fsmsg' });
toast.setAttribute('role', 'status'); document.body.append(btn, toast);
let timer = 0;
const say = (t: string) => { toast.textContent = t; clearTimeout(timer); timer = window.setTimeout(() => toast.textContent = '', 4000); };
export async function enterFullscreen(explain = false) {
  if (document.fullscreenElement) return true;
  try {
    if (!root.requestFullscreen) throw new Error();
    await root.requestFullscreen({ navigationUI: 'hide' }); return true;
  } catch { if (explain) say('Plein écran refusé par ce navigateur. Essayez « Ajouter à l’écran d’accueil ».'); return false; }
}
const paint = () => { const on = !!document.fullscreenElement; btn.innerHTML = icon(on ? EXIT : ENTER); btn.ariaLabel = on ? 'Quitter le plein écran' : 'Plein écran'; };
btn.onclick = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => say('Sortie impossible : utilisez le geste retour.')); else enterFullscreen(true); };
paint();
// appelle fn après chaque changement réel de taille (Android se stabilise parfois en retard)
export function watchViewport(fn: () => void) {
  let frame = 0, late = 0;
  const run = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(fn); clearTimeout(late); late = window.setTimeout(fn, 350); };
  addEventListener('resize', run); addEventListener('orientationchange', run); visualViewport?.addEventListener('resize', run);
  document.addEventListener('fullscreenchange', () => { paint(); run(); });
  new ResizeObserver(run).observe(root); fn();
}
addEventListener('focusin', e => { const t = e.target as HTMLElement; if (t.matches('input:not([type=range]):not([type=checkbox]),select')) setTimeout(() => t.scrollIntoView({ block: 'center' }), 300); });
