// Briques communes des écrans : éléments, notifications, confirmation, portraits. Aucune règle de jeu ici.
import { icon } from './icons';

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e;
}
export function button(label: string, act: () => void, cls = '', ic = '') {
  const b = el('button', `btn ${cls}`.trim()); b.type = 'button';
  if (ic) b.innerHTML = icon(ic);
  b.append(el('span', '', label)); b.onclick = act; return b;
}
export const chip = (label: string, cls = '', ic = '') => { const s = el('span', `chip ${cls}`.trim()); if (ic) s.innerHTML = icon(ic); s.append(label); return s; };

let stack: HTMLElement | undefined;
export function toast(text: string, kind: 'ok' | 'bad' | 'info' = 'info') {
  if (!stack) { stack = el('div'); stack.id = 'toasts'; stack.setAttribute('role', 'status'); document.body.append(stack); }
  if ([...stack.children].some(c => c.textContent === text)) return;
  const t = el('div', `toast ${kind}`); t.innerHTML = icon(kind === 'ok' ? 'check' : kind === 'bad' ? 'warn' : 'info'); t.append(el('span', '', text));
  stack.append(t); while (stack.children.length > 3) stack.firstElementChild!.remove();
  setTimeout(() => t.remove(), kind === 'bad' ? 5000 : 3000);
}

// fenêtre de confirmation ; résout false si l'on annule (bouton, fond ou Échap)
export function confirmBox(title: string, text: string, ok = 'Confirmer', password = false): Promise<string | false> {
  document.getElementById('confirm')?.dispatchEvent(new Event('cancel'));
  return new Promise(resolve => {
    const veil = el('div'), card = el('form', 'card'), row = el('div', 'row'), input = el('input');
    veil.id = 'confirm'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', title);
    const done = (v: string | false) => { veil.remove(); removeEventListener('keydown', key, true); resolve(v); };
    const key = (e: KeyboardEvent) => { if (e.code === 'Escape') { e.stopPropagation(); done(false); } };
    const go = button(ok, () => {}, 'primary'); go.type = 'submit'; go.onclick = null;
    card.onsubmit = e => { e.preventDefault(); done(password ? input.value : 'ok'); };
    card.append(el('h3', '', title), el('p', '', text));
    if (password) { Object.assign(input, { type: 'password', maxLength: 40, placeholder: 'Mot de passe', ariaLabel: 'Mot de passe' }); card.append(input); }
    row.append(button('Annuler', () => done(false)), go); card.append(row); veil.append(card); document.body.append(veil);
    veil.addEventListener('cancel', () => done(false));
    veil.onpointerdown = e => { if (e.target === veil) done(false); };
    addEventListener('keydown', key, true);
    (password ? input : go).focus();
  });
}

// portrait militaire vectoriel : couleur d'équipe, variante stable selon le pseudo
export function avatar(name: string, color = '#d9c79a') {
  const h = [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const skin = ['#e0b48f', '#c58f66', '#8d5a3b', '#f0c9a4'][h % 4], helmet = ['#4d5a32', '#5c5340', '#3d4a3a', '#6a6248'][(h >> 3) % 4];
  const gear = (h >> 6) % 3 === 0 ? '<path fill="#10140f" d="M13 21h22v5H13z"/>' : (h >> 6) % 3 === 1 ? '<path fill="#2b3522" d="M15 30q9 8 18 0l-2 7H17z"/>' : '';
  const s = el('span', 'avatar');
  s.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#141a12" d="M0 0h48v48H0z"/><path fill="${color}" opacity=".22" d="M0 0h48v48H0z"/><path fill="${helmet}" d="M5 48q2-12 19-12t19 12z"/><path fill="${color}" d="M9 41h7v4H9z"/><path fill="${skin}" d="M15 18h18v12q-9 11-18 0z"/>${gear}<path fill="${helmet}" d="M11 22q0-16 13-16t13 16l-3-1H14z"/><path fill="${color}" d="M21 9h6v4h-6z"/><path stroke="#10140f" stroke-width="2" d="M18 24h4m4 0h4"/></svg>`;
  return s;
}
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
