// Écran de chargement d'une partie : vue réelle de la map, mode, objectif, conseil et avancement réel.
import { el, button } from './kit';
import { wordmark } from './logo';
export type LoadInfo = { map: string; mode: string; image?: string; goal?: string; tip?: string };
// étapes réellement franchies par le jeu : la barre n'avance que lorsqu'une étape est finie
export const STEPS = ['Construction de la map', 'Mise en place de la partie', 'Entrée dans la partie'];
let box: HTMLElement | null = null, timer = 0;

const TIPS: Record<string, string[]> = {
  commun: [
    'Les bottes permettent jusqu’à quatre impulsions par vol : gardez-en une pour changer de direction.',
    'Ouvrez la carte et touchez un point pour poser votre repère.',
    'La réserve de propulsion se recharge seulement au sol.',
    'Vous pouvez tirer dès que vos bottes touchent le sol.',
    'Un atterrissage de très haut coûte des points de vie.',
  ],
  equipe: ['En ligne, votre repère peut être partagé avec l’équipe.', 'Restez groupés : un équipier peut vous donner des trousses et des munitions.'],
  solo: ['En chacun pour soi, changez de position après chaque élimination.', 'Les toits offrent la vue, mais vous rendent visible de partout.'],
  mission: ['Lisez l’objectif en haut à gauche : il change au fil de l’opération.', 'Prenez une trousse avant d’entrer dans un bâtiment défendu.'],
};
let turn = Math.floor(Math.random() * 100);
export function tipFor(kind: keyof typeof TIPS) { const list = [...(TIPS[kind] ?? []), ...TIPS.commun]; return list[turn++ % list.length]; }

export function showLoading(info: LoadInfo, step: number) {
  clearTimeout(timer);
  if (!box) {
    box = el('div'); box.id = 'loading'; box.setAttribute('role', 'status');
    const brand = el('b', 'logo'); brand.innerHTML = wordmark();
    const bar = el('div', 'progress'); bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', `${STEPS.length}`); bar.append(el('i'));
    const card = el('div', 'body');
    card.append(brand, el('p', 'mode'), el('h2'), el('p', 'goal'), bar, el('p', 'step'), el('p', 'status'), el('p', 'tip'));
    box.append(card); document.body.append(box);
  }
  box.style.backgroundImage = info.image ? `linear-gradient(0deg,#0d110ef7,#0d110e66 55%,#0d110ecc),url(${info.image})` : '';
  const set = (sel: string, text = '') => { box!.querySelector(sel)!.textContent = text; };
  set('h2', info.map); set('.mode', info.mode); set('.goal', info.goal); set('.tip', info.tip ? `Conseil : ${info.tip}` : '');
  progress(step);
}
// step : numéro de l'étape en cours (1 à 3) ; les précédentes sont terminées
export function progress(step: number) {
  if (!box) return;
  (box.querySelector('.progress i') as HTMLElement).style.width = `${Math.round((step - 1) / STEPS.length * 100)}%`;
  box.querySelector('.progress')!.setAttribute('aria-valuenow', `${step - 1}`);
  box.querySelector('.step')!.textContent = `Étape ${step} sur ${STEPS.length}`;
  loadingStatus(`${STEPS[step - 1]}…`);
}
export function loadingStatus(status: string) { const p = box?.querySelector('.status'); if (p) p.textContent = status; }
export function failLoading(message: string, retry: () => void, back: () => void) {
  if (!box) return;
  box.classList.add('failed'); loadingStatus(`Échec du chargement : ${message}`);
  const row = el('div', 'row');
  row.append(button('Retour au menu', () => { hideLoading(true); back(); }), button('Réessayer', () => { hideLoading(true); retry(); }, 'primary'));
  box.querySelector('.body')!.append(row);
}
export function hideLoading(now = false) {
  const b = box; if (!b) return; box = null;
  if (now) return b.remove();
  (b.querySelector('.progress i') as HTMLElement).style.width = '100%'; // la partie est à l'écran : terminé
  b.classList.add('out'); timer = window.setTimeout(() => b.remove(), 350);
}
