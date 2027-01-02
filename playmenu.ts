// Page « Jouer » : trois catégories séparées (modes de combat, opérations, campagnes).
import './playmenu.css';
import { el } from './kit';
import { modeCard } from './modecard';
import { CAMPAIGNS, Campaign, missionState, progress, STATE_LABEL } from './campaigns';
import type { Mission as Operation } from './missiondata';
import type { MissionManager } from './missions';

export type PlayHost = {
  missions: MissionManager; done: () => string[]; selected: () => string; arena: () => boolean; running: () => boolean;
  pick: (id: string) => void; launch: (id: string) => void; shown?: (tab: Tab) => void;
};
export type Tab = 'combat' | 'ops' | 'campaign';
const TABS: [Tab, string][] = [['combat', 'Modes de combat'], ['ops', 'Opérations'], ['campaign', 'Campagnes']];
const DIFF: Record<string, string> = { ironshield: 'Difficile', reconquete: 'Normale', defense: 'Normale', sabotage: 'Difficile' };
const PLACE = 'Base militaire';

// illustration 3D rendue par le jeu (modeart.ts)
const pic = (id: string) => { const box = el('span', 'pic'); box.style.backgroundImage = `var(--art-${id})`; return box; };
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
    const b = btn(!host.arena() && host.selected() === 'dm' ? 'sel' : '', '', () => host.pick('dm'));
    modeCard(b, 'Match à mort', 'Seul contre les soldats IA, à votre rythme.', '15 éliminations', 'Solo', 'Sans limite', 'Choisir', 'Niveau réglable');
    b.dataset.id = 'dm'; box.prepend(b);
  }

  function status(o: Operation) { const s = host.missions.statusOf(o.id); return s === 'COMPLETED' ? 'Terminée' : s === 'LOCKED' ? 'Verrouillée' : s === 'FAILED' ? 'Échouée · à rejouer' : 'Disponible'; }
  function operations() {
    const all = host.missions.missions, grid = el('div', 'split'), cards = el('div', 'cards'), sheet = el('article', 'sheet');
    if (!all.some(m => m.id === op)) op = all.some(m => m.id === host.selected()) ? host.selected() : all[0].id;
    for (const m of all) {
      const b = btn(m.id === op ? 'card sel' : 'card', '', () => { op = m.id; render(); }); b.dataset.id = m.id;
      b.append(pic(m.id), el('b', '', m.name), el('span', '', m.description), el('small', '', `${DIFF[m.id] ?? 'Normale'} · ${m.steps.length} phase${m.steps.length > 1 ? 's' : ''} · ${status(m)}`));
      cards.append(b);
    }
    const m = host.missions.get(op)!, locked = host.missions.statusOf(m.id) === 'LOCKED';
    const go = btn('go', locked ? 'VERROUILLÉE' : 'LANCER L’OPÉRATION', () => host.launch(m.id)); go.disabled = locked; go.dataset.launch = m.id;
    sheet.append(pic(m.id), el('h3', '', m.name), el('p', '', m.description), row('Difficulté', DIFF[m.id] ?? 'Normale'), row('Lieu', PLACE), row('Vies', `${m.maxDeaths}`), row('Statut', status(m)),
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
        b.append(pic('campaign'), el('b', '', c.title), el('span', '', c.summary), gauge, el('small', '', `${c.missions.length} missions · ${p.finished}/${p.total} terminées · ${p.label}`));
        cards.append(b);
      }
      return void box.replaceChildren(el('p', 'intro', 'Une campagne est une histoire en plusieurs missions, à terminer dans l’ordre.'), cards);
    }
    const c = open, p = progress(c, done), top = el('div', 'dossier-top'), info = el('div');
    info.append(el('h3', '', c.title), el('p', '', c.story), row('Progression', `${p.finished}/${p.total} missions · ${p.label}`), row('Récompenses', c.rewards));
    const more = el('details'); more.append(el('summary', '', 'Factions et personnages'), ...c.factions.map(f => row(f.name, f.role)), ...c.characters.map(x => row(x.name, x.role)));
    info.append(more); top.append(pic('campaign'), info);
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
    combat(); operations(); campaigns(); host.shown?.(tab);
  }
  return { render, open: (id: Tab) => { if (id === 'campaign') open = null; show(id); } };
}
