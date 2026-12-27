// Écran de résultat de match : verdict, durée et statistiques de chaque combattant
import './results.css';
export type Row = { name: string; team?: number; kills: number; deaths: number; assists?: number; score: number; me?: boolean };
export function showResults(verdict: string, info: string, rows: Row[], replay?: () => void, extra: [string, string][] = []) {
  document.getElementById('results')?.remove();
  const el = (tag: string, text = '', cls = '') => Object.assign(document.createElement(tag), { textContent: text, className: cls });
  const box = el('div'), card = el('div', '', 'card'), table = el('table'), actions = el('div', '', 'actions'); box.id = 'results';
  const teams = rows.some(r => r.team !== undefined);
  const line = (cells: (string | number)[], tag: string, cls = '') => { const tr = el('tr', '', cls); tr.append(...cells.map(c => el(tag, String(c)))); table.append(tr); };
  line(['#', 'Combattant', ...(teams ? ['Équipe'] : []), 'Élim.', 'Morts', 'Assist.', 'Ratio', 'Score'], 'th');
  [...rows].sort((a, b) => b.score - a.score || b.kills - a.kills).forEach((r, i) =>
    line([i + 1, r.name, ...(teams ? [r.team ? 'Rouge' : 'Bleue'] : []), r.kills, r.deaths, r.assists ?? '—', (r.kills / Math.max(1, r.deaths)).toFixed(2), r.score], 'td', r.me ? 'me' : ''));
  const button = (label: string, act?: () => void) => { const b = el('button', label) as HTMLButtonElement; b.onclick = () => { box.remove(); act?.(); }; actions.append(b); };
  if (replay) button('Rejouer', replay);
  button('Continuer');
  const scroll = el('div', '', 'scroll'); scroll.append(table);
  const facts = el('div', '', 'facts');
  for (const [label, value] of extra) { const d = el('div'); d.append(el('b', value), el('span', label)); facts.append(d); }
  card.append(el('h2', verdict, /DÉFAITE/.test(verdict) ? 'lost' : ''), el('p', info), facts, scroll, actions);
  box.append(card); document.body.append(box);
}
