// Interface d'escouade : mini-profils, bouton de soutien à proximité, don, progression du soin. Lit des données, ne décide rien.
import './squad.css';
import { tagText, type Tag } from './progression';
import { emblem } from './badges';
import { weapons } from './config';
import { el } from './kit';
import { MED, SHARE, CONDITION, condition } from './squad';

export type Mate = { id: string; name: string; tag: Tag; ai: boolean; alive: boolean; hp: number; max: number; dist: number; weapon: number; meds: number; healing: boolean; ammoRatio: number; ammoSpace: number };
export type Donor = { kits: number; canShare: boolean; rounds(weapon: number): number };
export type GiveKind = 'med' | 'ammo';
// une main qui en saisit une autre : le soutien
const AID = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 31l8 9 8-8"/><path d="M11 40l-8-9M45 17l-8-9-8 8"/><path d="M15 36l7 4c3 1.500 5 .500 7-1.500l8-9-7-8-6 5c-3 2.500-7 0-5-3.500l8-8c2-2 5-2 8 0l5 4"/><path d="M11 28l8-8c2-2 4-2.500 6-1.500"/></svg>';
type Give = (id: string, kind: GiveKind, n: number) => void;

export function createSquadUI(give: Give, touch: boolean) {
  const add = <T extends HTMLElement>(node: T, id: string) => { node.id = id; node.hidden = true; document.body.append(node); return node; };
  const list = add(el('div'), 'squad'), panel = add(el('div'), 'give'), bar = add(el('div'), 'healbar');
  bar.append(el('span', '', 'Soin en cours'), el('i'));
  // près d'un coéquipier, seul ce bouton apparaît ; le panneau de don ne s'ouvre qu'à la demande
  const aid = add(el('button'), 'aid'); aid.type = 'button'; aid.setAttribute('aria-label', 'Soutenir le coéquipier');
  aid.innerHTML = AID + (touch ? '' : '<small>T</small>');
  let open = false, can = false;
  const show = () => { aid.hidden = open || !can; panel.hidden = !open || !can; };
  aid.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); open = true; show(); };
  let shown = '', offer = '', target = '', kits = 1, mags = 1, last: { mate: Mate; donor: Donor } | null = null;
  const names: Record<string, string> = {};

  function row(m: Mate) {
    const state = condition(m.hp, m.max, m.alive), r = el('div', `mate ${state}`), head = el('div', 'mh'), pct = m.alive ? Math.round(m.hp / m.max * 100) : 0;
    const icon = el('span', 'me'); icon.innerHTML = emblem(m.tag, 18);
    const rank = tagText(m.tag);
    head.append(icon, el('b', '', m.name), el('em', '', m.ai ? `${rank} · IA` : rank), el('small', '', `${Math.round(m.dist)} m`));
    const life = el('div', 'life'), fill = el('i'); fill.style.width = `${pct}%`; fill.style.background = `hsl(${Math.round(pct * 1.15)} 75% 48%)`; life.append(fill);
    const status = state !== 'ok' ? CONDITION[state] : m.healing ? 'Se soigne' : m.ammoRatio < SHARE.ammoLow ? 'Munitions basses' : '';
    r.append(head, life); if (status) r.append(el('u', '', m.healing && m.alive ? 'Se soigne' : status));
    return r;
  }
  // quantité proposée, bornée par ce que j'ai et ce que l'autre peut porter
  function amounts(m: Mate, d: Donor) {
    const mag = weapons[m.weapon].mag, rounds = Math.min(d.rounds(m.weapon), m.ammoSpace);
    return { maxKits: m.healing ? Math.min(d.kits, MED.max - m.meds) : Math.max(0, Math.min(d.kits, MED.max - m.meds)), mag, rounds, maxMags: Math.ceil(rounds / mag) };
  }
  function drawOffer() {
    if (!last) return;
    const { mate: m, donor: d } = last, a = amounts(m, d);
    kits = Math.max(1, Math.min(kits, a.maxKits)); mags = Math.max(1, Math.min(mags, a.maxMags));
    can = a.maxKits > 0 || a.rounds > 0; show();
    const key = [m.id, a.maxKits, a.rounds, m.weapon, kits, mags].join('|'); if (key === offer) return; offer = key;
    const line = (kind: GiveKind, label: string, value: string, step: (s: number) => void, send: () => void, shortcut: string) => {
      const l = el('div', 'gl'), press = (text: string, cls: string, act: () => void) => { const b = el('button', cls, text); b.type = 'button'; b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); act(); }; return b; };
      l.dataset.kind = kind;
      l.append(el('span', '', label), press('−', 'st', () => { step(-1); drawOffer(); }), el('b', '', value), press('+', 'st', () => { step(1); drawOffer(); }), press(touch ? 'Donner' : `Donner (${shortcut})`, 'go', send));
      return l;
    };
    const lines: HTMLElement[] = [];
    if (a.maxKits > 0) lines.push(line('med', 'Trousse', `${kits}`, s => kits += s, () => give(m.id, 'med', kits), 'B'));
    if (a.rounds > 0) lines.push(line('ammo', weapons[m.weapon].ammo, `${Math.min(a.rounds, mags * a.mag)}`, s => mags += s, () => give(m.id, 'ammo', Math.min(a.rounds, mags * a.mag)), 'N'));
    const head = el('h4', '', `Aider ${m.name}`), close = el('button', 'x', '×'); close.type = 'button'; close.setAttribute('aria-label', 'Fermer');
    close.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); open = false; show(); }; head.append(close);
    panel.replaceChildren(head, ...lines);
  }
  return {
    // nom du coéquipier, pour les messages de confirmation
    name: (id: string) => names[id] ?? 'Coéquipier',
    update(mates: Mate[], donor: Donor, heal: number, on: boolean) {
      bar.hidden = !on || heal <= 0; if (!bar.hidden) (bar.lastElementChild as HTMLElement).style.width = `${heal * 100}%`;
      const sorted = on ? [...mates].sort((a, b) => a.dist - b.dist).slice(0, touch ? 5 : 6) : [];
      for (const m of mates) names[m.id] = m.name;
      const key = sorted.map(m => [m.id, Math.round(m.hp), m.alive, Math.round(m.dist), m.healing, m.ammoRatio < SHARE.ammoLow, m.tag.title, m.tag.rank, m.name].join()).join(';');
      if (key !== shown) { shown = key; list.replaceChildren(...sorted.map(row)); }
      list.hidden = !sorted.length;
      const inRange = (m: Mate) => m.alive && m.dist <= SHARE.range;
      // panneau ouvert : on reste sur le même coéquipier, même si un autre passe plus près
      const near = donor.canShare ? (open ? sorted.find(m => m.id === target && inRange(m)) : undefined) ?? sorted.find(inRange) : undefined;
      if (!near) { last = null; open = can = false; show(); offer = ''; target = ''; return; }
      if (near.id !== target) { target = near.id; kits = mags = 1; open = false; }
      last = { mate: near, donor }; drawOffer();
    },
    toggle() { if (last && can) { open = !open; show(); } },
    // raccourcis PC : B trousse, N chargeur ; avec Maj, tout ce qui peut être donné
    key(kind: GiveKind, all: boolean) {
      if (!last) return false;
      const a = amounts(last.mate, last.donor), n = kind === 'med' ? (all ? a.maxKits : Math.min(1, a.maxKits)) : (all ? a.rounds : Math.min(a.mag, a.rounds));
      if (n > 0) give(last.mate.id, kind, n);
      return true;
    },
    hide() { list.hidden = panel.hidden = bar.hidden = aid.hidden = true; open = can = false; shown = offer = target = ''; last = null; list.textContent = ''; },
  };
}
