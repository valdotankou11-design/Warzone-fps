// Briques d'interface communes aux missions de campagne : document à lire, clavier à code, liaison radio.
// Une nouvelle mission ne fournit que ses textes ; rien ici ne connaît la station Kessar.
import { el, button } from './kit';
import { audio } from './audio';
import type { Line } from './story';

export type Doc = { header: string; title: string; paragraphs: string[]; code?: string; action: string };
export function createStoryUi(modal: (open: boolean) => void) {
  let overlay: HTMLElement | null = null, typed: (k: string) => void = () => {};
  let bar: HTMLElement | null = null, queue: Line[] = [], wait = 0;
  function close() { if (!overlay) return; overlay.remove(); overlay = null; removeEventListener('keydown', keys, true); modal(false); }
  function keys(e: KeyboardEvent) {
    const digit = /^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1];
    const k = digit ?? (e.code === 'Backspace' ? '⌫' : e.code === 'Enter' || e.code === 'NumpadEnter' ? 'OK' : e.code === 'Escape' || e.code === 'KeyE' ? 'close' : '');
    if (!k) return; e.preventDefault(); e.stopPropagation(); typed(k);
  }
  function open(box: HTMLElement, onKey: (k: string) => void) {
    close(); overlay = el('div'); overlay.id = 'story'; overlay.append(box); document.body.append(overlay); typed = onKey;
    modal(true); setTimeout(() => addEventListener('keydown', keys, true));
  }
  function read(d: Doc) {
    const sheet = el('article', 'sheet');
    sheet.append(el('small', '', d.header), el('h3', '', d.title), ...d.paragraphs.slice(0, 1).map(t => el('p', '', t)));
    if (d.code) sheet.append(el('p', 'code', d.code.split('').join(' ')));
    sheet.append(...d.paragraphs.slice(1).map(t => el('p', '', t)), button(d.action, close, 'primary'));
    open(sheet, k => { if (k === 'close' || k === 'OK') close(); });
    audio.play('paper');
  }
  // code à quatre chiffres ; hint s'affiche avant la saisie, granted est appelé quand le code est bon
  function keypad(title: string, code: string, hint: string, granted: () => void) {
    const pad = el('div', 'keypad'), screen = el('output', '', '____'), grid = el('div', 'digits'), note = el('p', 'hint', hint);
    let value = '', locked = false;
    const show = () => screen.textContent = value.padEnd(4, '_');
    const press = (k: string) => {
      if (k === 'close') return close(); if (locked) return;
      if (k === '⌫') value = value.slice(0, -1);
      else if (k === 'OK') {
        if (value.length < 4) return audio.play('deny');
        locked = true;
        if (value === code) {
          pad.classList.add('ok'); note.textContent = 'ACCÈS AUTORISÉ'; audio.play('granted');
          setTimeout(() => { close(); granted(); }, 700);
        } else {
          pad.classList.add('bad'); note.textContent = 'CODE REFUSÉ'; audio.play('deny');
          setTimeout(() => { pad.classList.remove('bad'); value = ''; locked = false; note.textContent = 'La porte reste verrouillée.'; show(); }, 900);
        }
        return;
      } else if (value.length < 4) value += k;
      audio.play('key'); show();
    };
    for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK']) grid.append(button(k, () => press(k)));
    pad.append(el('small', '', title), screen, grid, note, button('Fermer', close, 'small'));
    open(pad, press);
  }
  // décision à prendre : la mission attend la réponse, la fenêtre ne se ferme pas sans choisir
  function choose(title: string, paragraphs: string[], options: (string | (() => void))[][]) {
    const sheet = el('article', 'sheet');
    sheet.append(el('h3', '', title), ...paragraphs.map(t => el('p', '', t)), ...options.map(([label, act]) => button(label as string, () => { close(); (act as () => void)(); }, 'primary')));
    open(sheet, () => {});
  }
  // liaison radio : les répliques défilent en bandeau pendant le jeu, sans figer la partie
  const hide = () => { bar?.remove(); bar = null; };
  function radio(lines: Line[]) { queue.push(...lines); }
  return {
    read, keypad, choose, radio, close,
    get talking() { return !!bar || queue.length > 0; },
    tick(dt: number) {
      if ((wait -= dt) > 0) return;
      const line = queue.shift();
      if (!line) return hide();
      if (!bar) { bar = el('div'); bar.id = 'radio'; bar.setAttribute('role', 'status'); document.body.append(bar); }
      bar.replaceChildren(el('b', '', line.who), el('span', '', line.text));
      wait = 2.2 + line.text.length * .055; audio.play('radio'); audio.say(line.text);
    },
    reset() { close(); hide(); queue = []; wait = 0; },
  };
}
