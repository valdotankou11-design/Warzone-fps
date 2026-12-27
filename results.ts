// Écran de fin de match : victoire, défaite ou égalité, avec les seules données réelles de la partie
import './results.css';
import { el, button } from './kit';
import { scoreGroups, ScoreRow } from './scoreboard';

export type Row = ScoreRow;
export type Outcome = 'win' | 'lose' | 'draw';
export type Result = {
  outcome: Outcome; title: string; mode: string; map: string; winner: string; duration?: string;
  teamScore?: number[]; rows: Row[]; facts?: [string, string][];
  actions: { label: string; primary?: boolean; act?: () => void }[];
};
const MARK: Record<Outcome, string> = {
  win: 'M32 6l7 15 17 2-12 12 3 17-15-8-15 8 3-17L8 23l17-2z', lose: 'M32 4l24 9v17q-3 22-24 30Q11 52 8 30V13zm-9 17l18 18m0-18L23 39', draw: 'M12 24h40M12 40h40',
};
export function outcomeOf(winner: string): Outcome {
  return /VICTOIRE|COMPLETED|Vous gagne|BLEUE gagne/.test(winner) ? 'win' : /ÉGALITÉ|TEMPS/.test(winner) ? 'draw' : 'lose';
}
export function closeResults() { document.getElementById('results')?.remove(); }

export function showResults(r: Result) {
  closeResults();
  const box = el('div'), card = el('div', `card ${r.outcome}`), banner = el('header'), body = el('div', 'body'), actions = el('div', 'actions');
  box.id = 'results'; box.className = r.outcome; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', r.title);
  const mark = el('span', 'mark'); mark.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="${MARK[r.outcome]}"/></svg>`;
  const head = el('div');
  head.append(el('h2', '', r.title), el('p', 'ctx', [r.mode, r.map, r.duration].filter(Boolean).join(' · ')), el('p', 'winner', r.winner));
  banner.append(mark, head);
  if (r.teamScore) { const s = el('div', 'final'); s.append(el('b', 't0', `${r.teamScore[0]}`), el('span', '', '–'), el('b', 't1', `${r.teamScore[1]}`)); banner.append(s); }

  const me = r.rows.find(x => x.me);
  if (me) {
    const mine = el('section', 'mine'), tiles = el('div', 'tiles');
    const rank = [...r.rows].sort((a, b) => b.score - a.score || b.kills - a.kills).indexOf(me) + 1;
    const stats: [string, string][] = [['Score', `${me.score}`], ['Éliminations', `${me.kills}`], ['Morts', `${me.deaths}`],
      ...(me.assists !== undefined ? [['Assistances', `${me.assists}`] as [string, string]] : []),
      ['Ratio', (me.kills / Math.max(1, me.deaths)).toFixed(2)], ...(r.rows.length > 1 ? [['Rang', `${rank} / ${r.rows.length}`] as [string, string]] : [])];
    for (const [k, v] of stats) { const d = el('div'); d.append(el('b', '', v), el('span', '', k)); tiles.append(d); }
    mine.append(el('h3', '', 'Vos statistiques'), tiles); body.append(mine);
  }
  if (r.facts?.length) {
    const sum = el('section'), facts = el('div', 'facts');
    for (const [k, v] of r.facts) { const d = el('div'); d.append(el('span', '', k), el('b', '', v)); facts.append(d); }
    sum.append(el('h3', '', 'Résumé de la partie'), facts); body.append(sum);
  }
  if (r.rows.length > 1) { const sum = el('section'); sum.append(el('h3', '', 'Classement'), scoreGroups(r.rows, r.teamScore)); body.append(sum); }

  for (const a of r.actions) actions.append(button(a.label, () => { box.remove(); a.act?.(); }, a.primary ? 'primary' : ''));
  card.append(banner, body, actions); box.append(card); document.body.append(box);
}
