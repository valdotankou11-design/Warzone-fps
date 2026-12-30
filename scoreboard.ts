// Tableau des scores en cours de partie. Il n'affiche que les données fournies par le match.
import { el, avatar } from './kit';
import { icon } from './icons';
import { TEAM } from './modes';

export type ScoreRow = { name: string; team?: number; kills: number; deaths: number; assists?: number; score: number; me?: boolean; ping?: number; ai?: boolean; down?: boolean };
export type Board = { title: string; subtitle: string; rows: ScoreRow[]; teamScore?: number[]; notes?: string[] };

export const teamColor = (team?: number) => team === undefined || !TEAM[team] ? '#d9c79a' : `#${TEAM[team].color.toString(16).padStart(6, '0')}`;

// colonnes réellement disponibles : assistances et ping n'apparaissent que si la partie les fournit
export function scoreTable(rows: ScoreRow[]) {
  const table = el('table', 'score'), assists = rows.some(r => r.assists !== undefined), ping = rows.some(r => r.ping !== undefined);
  const line = (cells: (string | Node)[], tag: 'th' | 'td', cls = '') => {
    const tr = el('tr', cls); for (const c of cells) { const d = el(tag); d.append(c); tr.append(d); } table.append(tr);
  };
  line(['#', 'Combattant', 'Élim.', 'Morts', ...(assists ? ['Assist.'] : []), 'Score', ...(ping ? ['Ping'] : [])], 'th');
  [...rows].sort((a, b) => b.score - a.score || b.kills - a.kills || a.deaths - b.deaths).forEach((r, i) => {
    const who = el('span', 'who-cell'); who.append(avatar(r.name, teamColor(r.team)), el('span', '', r.name));
    if (r.ai) who.append(el('small', '', 'IA'));
    line([`${i + 1}`, who, `${r.kills}`, `${r.deaths}`, ...(assists ? [`${r.assists ?? 0}`] : []), `${r.score}`, ...(ping ? [r.ping === undefined ? '—' : `${r.ping} ms`] : [])], 'td', `${r.me ? 'me' : ''}${r.down ? ' down' : ''}`);
  });
  return table;
}
export function scoreGroups(rows: ScoreRow[], teamScore?: number[]) {
  const wrap = el('div', teamScore ? 'groups two' : 'groups');
  if (!teamScore) { wrap.append(scoreTable(rows)); return wrap; }
  TEAM.forEach((t, i) => {
    const g = el('section', 'team'), head = el('header');
    g.style.setProperty('--team', teamColor(i));
    head.append(el('b', '', `Équipe ${t.name}`), el('strong', '', `${teamScore[i]}`));
    g.append(head, scoreTable(rows.filter(r => r.team === i))); wrap.append(g);
  });
  return wrap;
}

let box: HTMLElement | null = null, source: (() => Board) | null = null, timer = 0, shown = '';
export const boardOpen = () => !!box;
export function openBoard(data: () => Board) {
  closeBoard(); source = data;
  box = el('div'); box.id = 'scoreboard'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Tableau des scores');
  document.body.append(box); paint(); timer = window.setInterval(paint, 500);
}
export function closeBoard() { clearInterval(timer); box?.remove(); box = null; source = null; shown = ''; }
function paint() {
  if (!box || !source) return;
  const d = source(), key = JSON.stringify(d); if (key === shown) return; shown = key;
  // l'en-tête reste en place : recréé à chaque seconde, son bouton de fermeture perdait des touchers
  let title = box.querySelector('header div'), scroll = box.querySelector('.scroll');
  if (!title || !scroll) {
    const head = el('header', 'head'), close = el('button', 'x'); title = el('div'); scroll = el('div', 'scroll');
    close.type = 'button'; close.innerHTML = icon('close'); close.ariaLabel = 'Fermer le tableau des scores'; close.onclick = closeBoard;
    head.append(title, close); box.append(head, scroll);
  }
  const top = scroll.scrollTop;
  title.replaceChildren(el('h3', '', d.title), el('p', '', d.subtitle));
  scroll.replaceChildren(scoreGroups(d.rows, d.teamScore));
  for (const n of d.notes ?? []) scroll.append(el('p', 'note', n));
  scroll.scrollTop = top;
}
