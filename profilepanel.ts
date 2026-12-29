// Carrière dans la page Profil : niveau, grades, titres (aperçu et choix de ce qui s'affiche au-dessus de la tête).
import './profilepanel.css';
import { el, toast } from './kit';
import { career } from './career';
import { RANKS, MAX_LEVEL, xpFor, tagText } from './progression';
import { TITLES, TIERS, Title } from './titles';
import { rankBadge, titleBadge } from './badges';
import { drawTag } from './nametag';

const day = (at: number) => new Date(at).toLocaleDateString('fr-FR');
const n = (v: number) => v.toLocaleString('fr-FR');
let family = '', preview = '';

export function profilePanel(name: () => string) {
  const box = el('div', 'career');
  const render = () => {
    const p = career.progress, rank = career.rank, next = RANKS[rank + 1];
    const head = el('div', 'career-head'), info = el('div'), bar = el('i', 'xpbar'); bar.style.setProperty('--p', `${p.ratio * 100}%`);
    head.innerHTML = rankBadge(rank, 56);
    info.append(el('h3', '', `${RANKS[rank][0]} · niveau ${p.level}`), bar,
      el('p', '', p.next === null ? `${n(p.xp)} XP · niveau maximal` : `${n(p.xp - p.from)} / ${n(p.next - p.from)} XP vers le niveau ${p.level + 1} · total ${n(p.xp)}`),
      el('p', 'hint', next ? `Prochain grade : ${next[0]} au niveau ${next[1]}.` : `Grade le plus élevé atteint (niveau ${MAX_LEVEL} maximum).`));
    head.append(info);

    // aperçu de l'étiquette : le titre choisi ou survolé
    const shown = preview || career.data.equipped, canvas = el('canvas', 'tag-preview');
    drawTag(canvas, { rank, title: shown === 'none' ? '' : shown, tier: shown && shown !== 'rank' ? Math.max(1, career.tier(shown)) : 0 }, name());
    const choose = el('div', 'tag-choice');
    for (const [id, label] of [['', 'Aucun titre'], ['rank', 'Mon grade']] as const) {
      const b = el('button', career.data.equipped === id ? 'sel' : '', label); b.type = 'button'; b.dataset.title = id || 'none';
      b.onclick = () => { preview = ''; career.equip(id); render(); }; choose.append(b);
    }
    const look = el('div', 'tag-zone'); look.append(el('h4', '', 'Au-dessus de votre tête'), canvas, choose);

    const ranks = el('details'), rl = el('div', 'ranks'); ranks.append(el('summary', '', `Grades (${rank + 1}/${RANKS.length})`), rl);
    RANKS.forEach(([title, level], i) => { const c = el('div', i <= rank ? 'on' : ''); c.innerHTML = rankBadge(i, 30); c.append(el('b', '', title), el('small', '', `Niveau ${level} · ${n(xpFor(level))} XP`)); rl.append(c); });
    const hist = el('details'), hl = el('ul'); hist.append(el('summary', '', 'Historique des niveaux'), hl);
    if (!career.data.history.length) hl.append(el('li', '', 'Aucun niveau gagné pour l’instant.'));
    for (const h of career.data.history.slice(-20).reverse()) hl.append(el('li', '', `Niveau ${h.level} · ${day(h.at)}`));

    const families = [...new Set(TITLES.map(t => t.family))], filter = el('select'); filter.setAttribute('aria-label', 'Famille de titres');
    filter.add(new Option('Toutes les familles', '')); for (const f of families) filter.add(new Option(f, f, false, f === family));
    filter.onchange = () => { family = filter.value; render(); };
    const grid = el('div', 'titles');
    const card = (t: Title) => {
      const tier = career.tier(t.id), value = career.stat(t.stat), goal = t.tiers[tier], hidden = t.secret && !tier;
      const c = el('article', `title-card${tier ? ' on' : ''}${career.data.equipped === t.id ? ' sel' : ''}`); c.dataset.id = t.id;
      c.innerHTML = titleBadge(t.family, tier ? TIERS[tier - 1].color : null, 40);
      const body = el('div'), head = el('b', '', hidden ? 'TITRE SECRET' : t.name), cls = el('small', '', tier ? `${TIERS[tier - 1].name} · obtenu le ${day(career.data.unlocked[t.id][tier - 1])}` : 'Verrouillé');
      if (tier) cls.style.color = TIERS[tier - 1].color;
      body.append(head, cls);
      if (hidden) body.append(el('p', 'hint', 'Condition cachée : elle se découvre en jouant.'));
      else {
        body.append(el('p', '', `« ${t.motto} » ${t.story}`), el('p', 'hint', goal ? `${t.how} : ${n(value)} / ${n(goal)}${t.tiers.length > 1 ? ` (${TIERS[tier].name})` : ''}` : `${t.how} : ${n(value)} · palier maximal`));
        if (goal) { const g = el('i', 'xpbar'); g.style.setProperty('--p', `${Math.min(100, value / goal * 100)}%`); body.append(g); }
        if (t.tiers.length > 1) body.append(el('small', 'steps', t.tiers.map((v, i) => `${TIERS[i].name} ${n(v)}`).join(' · ')));
        const row = el('div', 'row');
        const see = el('button', '', 'Aperçu'); see.type = 'button'; see.onclick = () => { preview = t.id; render(); box.querySelector('.tag-zone')!.scrollIntoView({ block: 'nearest' }); };
        const use = el('button', '', career.data.equipped === t.id ? 'Équipé' : 'Équiper'); use.type = 'button'; use.disabled = !tier; use.dataset.equip = t.id;
        use.onclick = () => { if (career.equip(t.id)) { preview = ''; toast(`Titre équipé : ${t.name}`, 'ok'); render(); } };
        row.append(see, use); body.append(row);
      }
      c.append(body); return c;
    };
    grid.append(...TITLES.filter(t => !family || t.family === family).sort((a, b) => career.tier(b.id) - career.tier(a.id)).map(card));
    box.replaceChildren(head, look, ranks, hist, el('h3', '', `Titres d’exploits (${TITLES.filter(t => career.tier(t.id)).length}/${TITLES.length} obtenus)`), filter, grid);
    if (preview) box.querySelector('.tag-zone h4')!.textContent = `Aperçu : ${tagText({ rank, title: preview })}`;
  };
  return { box, render };
}
