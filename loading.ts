// Écran de chargement d'une partie : map, mode, vraie vue de la map et statut. Aucune progression inventée.
import { el, button } from './kit';
export type LoadInfo = { map: string; mode: string; image?: string };
let box: HTMLElement | null = null, timer = 0;

export function showLoading(info: LoadInfo, status: string) {
  clearTimeout(timer); box?.remove();
  box = el('div'); box.id = 'loading'; box.setAttribute('role', 'status');
  if (info.image) box.style.backgroundImage = `linear-gradient(0deg,#070907f5,#07090766 55%,#070907cc),url(${info.image})`;
  const card = el('div', 'body');
  card.append(el('b', 'logo', 'WARZONE FPS'), el('h2', '', info.map), el('p', 'mode', info.mode), el('i', 'spin'), el('p', 'status', status));
  box.append(card); document.body.append(box);
}
export function loadingStatus(status: string) { const p = box?.querySelector('.status'); if (p) p.textContent = status; }
export function failLoading(message: string, retry: () => void, back: () => void) {
  if (!box) return;
  box.classList.add('failed'); box.querySelector('.spin')?.remove(); loadingStatus(`Échec du chargement : ${message}`);
  const row = el('div', 'row');
  row.append(button('Retour au menu', () => { hideLoading(true); back(); }), button('Réessayer', () => { hideLoading(true); retry(); }, 'primary'));
  box.querySelector('.body')!.append(row);
}
export function hideLoading(now = false) {
  const b = box; if (!b) return; box = null;
  if (now) return b.remove();
  b.classList.add('out'); timer = window.setTimeout(() => b.remove(), 350);
}
