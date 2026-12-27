// Menu pause : panneau latéral qui laisse la scène visible. L'état du jeu reste géré par main.ts.
import { el, button } from './kit';

export type PauseInfo = { title: string; line: string; resume: string; warning?: string; details?: string[]; canGear: boolean };
export type PauseActions = { resume(): void; board(): void; open(page: 'gear' | 'settings'): void; quit(): void };

export function createPause(a: PauseActions) {
  const box = el('div'), panel = el('nav'), title = el('h2'), line = el('p', 'line'), warn = el('p', 'warn'), details = el('ul');
  box.id = 'pausemenu'; panel.setAttribute('aria-label', 'Menu pause');
  const resume = button('Reprendre', () => a.resume(), 'primary', 'play');
  const gear = button('Équipement', () => a.open('gear'), '', 'gun0');
  panel.append(title, line, warn, details, resume, button('Tableau des scores', () => a.board(), '', 'list'), gear,
    button('Paramètres', () => a.open('settings'), '', 'gear'), button('Quitter la partie', () => a.quit(), 'danger', 'exit'));
  box.append(panel); document.body.append(box);
  return {
    show(i: PauseInfo) {
      title.textContent = i.title; line.textContent = i.line; resume.querySelector('span')!.textContent = i.resume;
      warn.textContent = i.warning ?? ''; warn.hidden = !i.warning;
      details.replaceChildren(...(i.details ?? []).map(d => el('li', '', d))); gear.hidden = !i.canGear;
    },
  };
}
