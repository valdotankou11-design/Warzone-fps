// Page « Jouer » : trois catégories séparées (modes de combat, opérations, campagnes).
import './playmenu.css';
import { el } from './kit';
import { CAMPAIGNS, Campaign, missionState, progress, STATE_LABEL } from './campaigns';
import type { Mission as Operation } from './missiondata';
import type { MissionManager } from './missions';

export type PlayHost = {
  missions: MissionManager; done: () => string[]; selected: () => string; arena: () => boolean; running: () => boolean;
  pick: (id: string) => void; launch: (id: string) => void;
};
type Tab = 'combat' | 'ops' | 'campaign';
const TABS: [Tab, string][] = [['combat', 'Modes de combat'], ['ops', 'Opérations'], ['campaign', 'Campagnes']];
const DIFF: Record<string, string> = { ironshield: 'Difficile', reconquete: 'Normale', defense: 'Normale', sabotage: 'Difficile' };
const PLACE = 'Base militaire';

function art(c: Campaign) {
  const [a, b] = c.art.sky, id = `sky-${c.id}`;
  const box = el('div', 'art');
  box.innerHTML = `<svg viewBox="0 0 320 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
  <rect width="320" height="120" fill="url(#${id})"/><circle cx="244" cy="62" r="17" fill="#ffd9a0" opacity=".85"/>
  <path d="M0 92L52 50l30 26 44-46 48 52 34-28 46 36 30-20 36 26v24H0z" fill="#2b3040"/>
  <path d="M0 108l40-20 50 12 52-22 60 26 54-16 64 14v18H0z" fill="${c.art.ground}"/>
  <path d="M112 96V66h34v30M152 96V76h22v20" fill="${c.art.ground}"/><path d="M190 100l10-62 10 62M193 84h14M196 66h8" stroke="${c.art.ground}" stroke-width="3" fill="none"/>
  <circle cx="200" cy="37" r="3" fill="#ff5a4e"/><path d="M186 30q14-12 28 0M180 23q20-18 40 0" stroke="${c.art.accent}" stroke-width="1.6" fill="none" opacity=".8"/></svg>`;
  return box;
}
const row = (label: string, text: string) => { const p = el('p'); p.append(el('b', '', `${label} : `), text); return p; };
const list = (title: string, items: string[]) => { const d = el('div'), ul = el('ul'); ul.append(...items.map(t => el('li', '', t))); d.append(el('h4', '', title), ul); return d; };
const btn = (cls: string, text: string, act: () => void) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = act; return b; };

export function createPlayMenu(page: HTMLElement, host: PlayHost) {
  const bar = el('div', 'play-tabs'), panels = {} as Record<Tab, HTMLElement>;
  bar.setAttribute('role', 'tablist');
  let tab: Tab = 'combat', op = '', open: Campaign | null = null, chapter = 0;
  try { const t = localStorage.getItem('wz-play-tab') as Tab; if (TABS.some(x => x[0] === t)) tab = t; } catch { /* stockage indisponible */ }
  for (const [id, label] of TABS) {
    const b = btn('', label, () => show(id)); b.dataset.tab = id; b.setAttribute('role', 'tab'); bar.append(b);
    panels[id] = el('div', 'play-panel'); panels[id].dataset.panel = id;
  }
  panels.combat.append(...[...page.children].filter(c => !c.classList.contains('page-head')));
  page.append(bar, ...Object.values(panels));

  function show(id: Tab) {
    tab = id; try { localStorage.setItem('wz-play-tab', id); } catch { /* ignore */ }
    // le bouton JOUER du bas ne doit pas lancer une opération depuis l'onglet des modes de combat
    if (id === 'combat' && !host.running() && !host.arena() && host.selected() !== 'dm') host.pick('dm');
    else render();
    page.parentElement!.scrollTop = 0;
  }

  function combat() {
    const box = document.getElementById('modes')!;
    box.querySelector('[data-id=dm]')?.remove();
    const b = btn(!host.arena() && host.selected() === 'dm' ? 'sel' : '', 'MATCH À MORT\n15 éliminations contre l’IA\nSolo · partie libre', () => host.pick('dm'));
    b.dataset.id = 'dm'; box.prepend(b);
  }

  function status(o: Operation) { const s = host.missions.statusOf(o.id); return s === 'COMPLETED' ? 'Terminée' : s === 'LOCKED' ? 'Verrouillée' : s === 'FAILED' ? 'Échouée · à rejouer' : 'Disponible'; }
  function operations() {
    const all = host.missions.missions, grid = el('div', 'split'), cards = el('div', 'cards'), sheet = el('article', 'sheet');
    if (!all.some(m => m.id === op)) op = all.some(m => m.id === host.selected()) ? host.selected() : all[0].id;
    for (const m of all) {
      const b = btn(m.id === op ? 'card sel' : 'card', '', () => { op = m.id; render(); }); b.dataset.id = m.id;
      b.append(el('b', '', m.name), el('span', '', m.description), el('small', '', `${DIFF[m.id] ?? 'Normale'} · ${m.steps.length} phase${m.steps.length > 1 ? 's' : ''} · ${status(m)}`));
      cards.append(b);
    }
    const m = host.missions.get(op)!, locked = host.missions.statusOf(m.id) === 'LOCKED';
    const go = btn('go', locked ? 'VERROUILLÉE' : 'LANCER L’OPÉRATION', () => host.launch(m.id)); go.disabled = locked; go.dataset.launch = m.id;
    sheet.append(el('h3', '', m.name), el('p', '', m.description), row('Difficulté', DIFF[m.id] ?? 'Normale'), row('Lieu', PLACE), row('Vies', `${m.maxDeaths}`), row('Statut', status(m)),
      list('Phases, dans la même partie', m.steps.map(s => s.title)), list('Objectifs secondaires', m.secondary.map(s => s.title)), row('Récompense', `${m.reward.label} · ${m.reward.points} points`), go);
    grid.append(cards, sheet); panels.ops.replaceChildren(el('p', 'intro', 'Une opération se joue en une seule partie, avec plusieurs phases successives.'), grid);
  }

  function campaigns() {
    const done = host.done(), box = panels.campaign;
    if (!open) {
      const cards = el('div', 'cards wide');
      for (const c of CAMPAIGNS) {
        const p = progress(c, done), b = btn('card campaign', '', () => { open = c; chapter = Math.max(0, c.missions.findIndex((_, i) => missionState(c, i, done) === 'playable')); render(); page.parentElement!.scrollTop = 0; });
        b.dataset.id = c.id;
        const gauge = el('i', 'gauge'); gauge.style.setProperty('--p', `${p.ratio * 100}%`);
        b.append(art(c), el('b', '', c.title), el('span', '', c.summary), gauge, el('small', '', `${c.missions.length} missions · ${p.finished}/${p.total} terminées · ${p.label}`));
        cards.append(b);
      }
      return void box.replaceChildren(el('p', 'intro', 'Une campagne est une histoire en plusieurs missions, à terminer dans l’ordre.'), cards);
    }
    const c = open, p = progress(c, done), top = el('div', 'dossier-top'), info = el('div');
    info.append(el('h3', '', c.title), el('p', '', c.story), row('Progression', `${p.finished}/${p.total} missions · ${p.label}`), row('Récompenses', c.rewards));
    const more = el('details'); more.append(el('summary', '', 'Factions et personnages'), ...c.factions.map(f => row(f.name, f.role)), ...c.characters.map(x => row(x.name, x.role)));
    info.append(more); top.append(art(c), info);
    const grid = el('div', 'split'), cards = el('div', 'cards'), sheet = el('article', 'sheet');
    c.missions.forEach((m, i) => {
      const s = missionState(c, i, done), b = btn(`card mission ${s}${i === chapter ? ' sel' : ''}`, '', () => { chapter = i; render(); }); b.dataset.id = m.id;
      b.append(el('b', '', `${i + 1}. ${m.title}`), el('span', '', m.kind), el('small', '', STATE_LABEL[s])); cards.append(b);
    });
    const m = c.missions[chapter], s = missionState(c, chapter, done);
    const can = s === 'playable' || s === 'done' && !!m.playable;
    const go = btn('go', can ? s === 'done' ? 'REJOUER LA MISSION' : 'LANCER LA MISSION' : s === 'locked' ? `TERMINEZ D’ABORD LA MISSION ${chapter}` : 'BIENTÔT DISPONIBLE', () => host.launch(m.id));
    go.disabled = !can; go.dataset.launch = m.id;
    sheet.append(el('h3', '', m.title), row('État', STATE_LABEL[s]), el('p', '', m.context), row('Briefing', m.briefing), list('Objectifs principaux', m.goals), list('Objectifs secondaires', m.bonus),
      row('Personnages', m.cast.join(', ')), row('Lieu', m.place), row('Difficulté', m.difficulty), row('Événements', m.events), row('Réussite', m.success), row('Récompense', m.reward), go);
    grid.append(cards, sheet);
    box.replaceChildren(btn('up', '‹ Toutes les campagnes', () => { open = null; render(); }), top, grid);
  }

  function render() {
    for (const b of bar.children as HTMLCollectionOf<HTMLElement>) { b.classList.toggle('active', b.dataset.tab === tab); b.setAttribute('aria-selected', `${b.dataset.tab === tab}`); }
    for (const [id] of TABS) panels[id].hidden = id !== tab;
    document.getElementById('menu')!.classList.toggle('own-launch', tab !== 'combat' && !host.running());
    combat(); operations(); campaigns();
  }
  return { render };
}
