// Directeur de la campagne : déroule « Opération Silent Entry » (cinématiques, interactions, objectifs, points de passage).
import * as THREE from 'three';
import './campaign.css';
import { compoundMap, createSet, within, SPOTS } from './compound';
import { createCinematic, Shot } from './cinematic';
import { Interactions } from './interact';
import { INTRO, BRIEFING, TALK, ENDING, CHAPTERS, UNIVERSE, FACTIONS, CHARACTERS, Line } from './story';
import { audio, Music, Ambience } from './audio';
import { el, button } from './kit';
import { touch } from './controls';
import type { Battlefield } from './battlefield';
import type { EventManager } from './events';
import type { Unit } from './objectives';

export const CAMPAIGN_ID = 'silent-entry';
const KEY = 'wz-campaign';
export type Stage = 'intro' | 'briefing' | 'talk' | 'document' | 'code' | 'infiltrate' | 'download' | 'extract' | 'ending';
// étapes visibles, dans l'ordre de la mission
export const GOALS: [Stage, string][] = [['talk', 'Parler à l’ingénieure Lenz'], ['document', 'Trouver le plan d’accès'], ['code', 'Ouvrir la porte sécurisée'], ['infiltrate', 'Atteindre la salle serveur'], ['download', 'Récupérer les données'], ['extract', 'Rejoindre l’extraction']];
export const BONUS = [['power', 'Couper le groupe électrogène'], ['officer', 'Neutraliser l’officier'], ['alive', 'Ne pas mourir']] as const;
const CHECKPOINTS = ['talk', 'document', 'infiltrate', 'extract'] as const;
type Save = { done: string[]; checkpoint: typeof CHECKPOINTS[number] | null; code: string; power: boolean; officer: boolean; deaths: number; time: number };

export type Host = {
  field: Battlefield; events: EventManager;
  player(): { x: number; z: number; yaw: number; alive: boolean };
  place(x: number, z: number, yaw: number): void;
  modal(open: boolean): void;   // libère la souris et fige la partie pendant une lecture ou une saisie
  feed(text: string): void; toast(text: string): void;
  end(won: boolean): void;
};

const unit = (kind: number, x: number, z: number, r = 5, tag?: string, commander = false): Unit => ({ kind, x, z, tag, commander, order: { type: 'hold', x, z, r } });
const rush = (kind: number, x: number, z: number): Unit => ({ kind, x, z, order: { type: 'attack', x: 0, z: -29, r: 5 } });
const OUTSIDE = [unit(0, 11, 9, 4), unit(1, 23, 17, 4)];
const INSIDE = [unit(0, -8, -8, 6), unit(0, 8, -10, 5), unit(3, -20, -14, 5), unit(2, 16, -22, 4), unit(1, -4, -21, 5), unit(3, 3, -22, 5, 'officer', true), unit(0, 24, -16, 5)];

export function createCampaign(host: Host) {
  const set = createSet(), cinema = createCinematic(), use = new Interactions();
  const store = typeof localStorage !== 'undefined' ? localStorage : null;
  let save: Save = { done: [], checkpoint: null, code: '', power: false, officer: false, deaths: 0, time: 0 };
  try { save = { ...save, ...JSON.parse(store?.getItem(KEY) ?? '{}') }; } catch { /* sauvegarde illisible */ }
  const persist = () => { try { store?.setItem(KEY, JSON.stringify(save)); } catch { host.toast('Progression non enregistrée : stockage indisponible.'); } };

  let stage: Stage = 'intro', active = false, download = 0, pending: Unit[] = [], clock = 0, discovery = 0, hasCode = false, emitter: (() => void) | null = null, landing = 0;
  let overlay: HTMLElement | null = null;

  function goal(next: Stage) {
    const i = GOALS.findIndex(g => g[0] === stage), j = GOALS.findIndex(g => g[0] === next);
    if (i >= 0 && j > i) host.events.emit('objective-completed', { title: GOALS[i][1], key: `${CAMPAIGN_ID}:${stage}`, type: 'reach', team: 'alpha' });
    stage = next;
    if (j >= 0) host.events.emit('objective-started', { title: GOALS[j][1], first: j === 0 });
  }
  const checkpoint = (c: Save['checkpoint']) => { save.checkpoint = c; persist(); };
  const bonus = (id: 'power' | 'officer') => { if (save[id]) return; save[id] = true; persist(); host.events.emit('secondary-completed', { title: BONUS.find(b => b[0] === id)![1], key: `${CAMPAIGN_ID}:${id}` }); };
  const spawn = (list: Unit[]) => { pending.push(...list); };

  // ───── fenêtres : lecture du document et clavier à code ─────
  function close() { if (!overlay) return; overlay.remove(); overlay = null; removeEventListener('keydown', keys, true); host.modal(false); }
  let typed: (k: string) => void = () => {};
  function keys(e: KeyboardEvent) {
    const digit = /^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1];
    const k = digit ?? (e.code === 'Backspace' ? '⌫' : e.code === 'Enter' || e.code === 'NumpadEnter' ? 'OK' : e.code === 'Escape' || e.code === 'KeyE' ? 'close' : '');
    if (!k) return; e.preventDefault(); e.stopPropagation(); typed(k);
  }
  function open(box: HTMLElement, onKey: (k: string) => void) {
    close(); overlay = el('div'); overlay.id = 'story'; overlay.append(box); document.body.append(overlay); typed = onKey;
    host.modal(true); setTimeout(() => addEventListener('keydown', keys, true));
  }
  function readDocument() {
    const sheet = el('article', 'sheet'), codes = el('p', 'code', save.code.split('').join(' '));
    sheet.append(el('small', '', 'CONSORTIUM OCRE · DIFFUSION RESTREINTE'), el('h3', '', 'Consigne du poste de garde'),
      el('p', '', 'Portail nord : le code du jour remplace celui d’hier à 06:00. Ne le communiquez à personne hors de la section de garde.'), codes,
      el('p', '', 'Rappel : les données de déploiement restent en salle serveur. Toute copie doit être signalée à l’officier.'));
    const ok = button('Mémoriser le code', close, 'primary'); sheet.append(ok);
    open(sheet, k => { if (k === 'close' || k === 'OK') close(); });
    audio.play('paper');
  }
  function keypad() {
    const pad = el('div', 'keypad'), screen = el('output', '', '____'), grid = el('div', 'digits'), note = el('p', 'hint', hasCode ? 'Saisissez le code du jour.' : 'Code inconnu : trouvez la consigne du poste de garde.');
    let value = '', locked = false;
    const show = () => screen.textContent = value.padEnd(4, '_');
    const press = (k: string) => {
      if (k === 'close') return close(); if (locked) return;
      if (k === '⌫') value = value.slice(0, -1);
      else if (k === 'OK') {
        if (value.length < 4) return audio.play('deny');
        locked = true;
        if (value === save.code) {
          pad.classList.add('ok'); note.textContent = 'ACCÈS AUTORISÉ'; audio.play('granted');
          setTimeout(() => { close(); set.openDoor(); audio.play('door'); spawn(INSIDE); goal('infiltrate'); checkpoint('infiltrate'); }, 700);
        } else {
          pad.classList.add('bad'); note.textContent = 'CODE REFUSÉ'; audio.play('deny');
          setTimeout(() => { pad.classList.remove('bad'); value = ''; locked = false; note.textContent = 'La porte reste verrouillée.'; show(); }, 900);
        }
        return;
      } else if (value.length < 4) value += k;
      audio.play('key'); show();
    };
    for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK']) { const b = button(k, () => press(k)); grid.append(b); }
    pad.append(el('small', '', 'PORTAIL NORD'), screen, grid, note, button('Fermer', close, 'small'));
    open(pad, press);
  }

  // ───── cinématiques ─────
  const talkShots = (lines: Line[], views: [[number, number, number], [number, number, number]][], time = 6): Shot[] => lines.map((l, i) => { const [from, look] = views[i % views.length]; return { time, from, to: [from[0] + .15, from[1], from[2] - .1], look, who: l.who, text: l.text }; });
  function intro() {
    stage = 'intro'; set.patrol(true); host.place(SPOTS.start.x, SPOTS.start.z, SPOTS.start.yaw);
    const t = (i: number, shot: Omit<Shot, 'who' | 'text'>): Shot => ({ ...shot, who: INTRO[i].who, text: INTRO[i].text });
    cinema.play([
      t(0, { time: 6.5, from: [-44, 34, 44], to: [-22, 30, 30], look: [0, 0, -8] }),
      t(1, { time: 6.5, from: [-38, 7, -2], to: [-20, 4.5, -8], look: [-30, 1, -16], lookTo: [-6, 1, -12] }),
      t(2, { time: 6.5, from: [2, 3, -12], to: [8, 8, -16], look: [21, 9, -30], lookTo: [21, 14, -30] }),
      t(3, { time: 6, from: [6, 14, 40], to: [-9, 3, 29], look: [-20, 2, 28] }),
    ], briefing);
  }
  function briefing() {
    stage = 'briefing'; set.patrol(false);
    cinema.play(talkShots(BRIEFING, [[[-19.2, 1.9, 29.6], [-23.6, 1.45, 26.8]], [[-19.8, 1.75, 27.2], [-22.6, 1.45, 25]], [[-23.2, 1.9, 26], [-21.2, 1.1, 30]]]), () => { goal('talk'); checkpoint('talk'); });
  }
  function talk() {
    const p = host.player();
    cinema.play(talkShots(TALK, [[[-19.7, 1.5, 28.6], [-21.2, 1.1, 30]], [[-22.6, 1.45, 28.9], [-21.2, 1.15, 30]]], 6.5), () => { host.place(p.x, p.z, p.yaw); goal('document'); checkpoint('document'); spawn(OUTSIDE); });
  }
  function extraction() {
    stage = 'ending'; set.heli.visible = true; host.field.load([]); pending = []; landing = 0;
    const P = SPOTS.pad;
    const lines = talkShots(ENDING, [[[P.x - 11, 3, P.z - 8], [P.x, 3, P.z]], [[P.x - 9, 6.5, P.z + 5], [P.x, 4, P.z]]], 6);
    const descend: Shot = { time: 5, from: [P.x - 11, 2.2, P.z - 5], look: [P.x, 7, P.z], lookTo: [P.x, 1.5, P.z], tick: k => set.heli.position.set(P.x, 18 * (1 - k) * (1 - k), P.z) };
    lines[1].tick = k => set.heli.position.set(P.x + 10 * k * k, 9 * k * k, P.z + 4 * k * k);
    cinema.play([descend, ...lines], () => { active = false; save.checkpoint = null; if (!save.done.includes(CAMPAIGN_ID)) save.done.push(CAMPAIGN_ID); persist(); host.end(true); });
  }

  // ───── interactions ─────
  use.add({ id: 'lenz', ...SPOTS.lenz, reach: 2.6, label: () => stage === 'talk' ? 'Parler à l’ingénieure Lenz' : null, act: talk });
  use.add({ id: 'document', ...SPOTS.document, reach: 2.4, label: () => stage === 'document' ? 'Prendre la consigne' : hasCode && stage === 'code' ? 'Relire la consigne' : null, act: () => {
    const first = stage === 'document'; hasCode = true; set.takeDocument(); discovery = 8; audio.play('pickup'); if (first) goal('code'); readDocument();
  } });
  use.add({ id: 'keypad', ...SPOTS.keypad, reach: 2.2, label: () => stage === 'document' || stage === 'code' ? 'Utiliser le clavier' : null, act: keypad });
  use.add({ id: 'generator', ...SPOTS.generator, reach: 2.8, label: () => !save.power && (stage === 'infiltrate' || stage === 'download') ? 'Couper le groupe électrogène' : null, act: () => { set.cutPower(); emitter?.(); emitter = null; audio.play('door'); bonus('power'); host.feed('Groupe électrogène coupé : les renforts sont ralentis'); } });
  use.add({ id: 'terminal', ...SPOTS.terminal, reach: 2.6, label: () => stage === 'infiltrate' ? 'Lancer le transfert des données' : null, act: () => {
    goal('download'); download = 0; set.terminal('busy'); audio.play('terminal');
    spawn(save.power ? [rush(0, -34, -34), rush(1, 34, -34)] : [rush(0, -34, -34), rush(1, 34, -34), rush(0, -34, -3), rush(2, 30, -3), rush(1, 0, -38)]);
    host.feed('Transfert lancé : restez dans la salle serveur');
  } });

  return {
    cinema,
    get active() { return active; },
    get busy() { return active && cinema.active; },
    get stage() { return stage; },
    get code() { return save.code; },
    get saved() { return save.checkpoint; },
    get completed() { return save.done.includes(CAMPAIGN_ID); },
    get stats() { return { power: save.power, officer: save.officer, alive: !save.deaths, time: save.time, index: stage === 'ending' || !active && save.done.length ? GOALS.length : Math.max(0, GOALS.findIndex(g => g[0] === stage)) }; },
    map: compoundMap,
    // à appeler après le chargement de la map ; resume : reprendre au dernier point de passage
    start(resume: boolean) {
      close(); active = true; pending = []; download = 0; clock = 0; discovery = 0; use.nearest(0, 0, 0);
      const at = resume ? save.checkpoint : null;
      if (!at) save = { ...save, checkpoint: null, code: `${1000 + Math.floor(Math.random() * 9000)}`, power: false, officer: false, deaths: 0, time: 0 };
      set.reset(); set.show(); hasCode = false; persist();
      emitter?.(); audio.unlock(); emitter = save.power ? null : audio.emitter(SPOTS.generator.x, 1, SPOTS.generator.z);
      if (save.power) set.cutPower();
      if (!at) return intro();
      if (at === 'talk') { const s = SPOTS.start; host.place(s.x, s.z, s.yaw); stage = 'briefing'; goal('talk'); }
      else if (at === 'document') { const s = SPOTS.field; host.place(s.x, s.z, s.yaw); stage = 'talk'; goal('document'); spawn(OUTSIDE); }
      else if (at === 'infiltrate') { const s = SPOTS.inside; host.place(s.x, s.z, s.yaw); hasCode = true; set.takeDocument(); set.openDoor(true); stage = 'code'; goal('infiltrate'); spawn(INSIDE); }
      else { const s = SPOTS.server; host.place(s.x, s.z, Math.PI); set.takeDocument(); set.openDoor(true); set.terminal('done'); stage = 'download'; goal('extract'); }
    },
    // abandon ou retour au menu : le décor et les fenêtres disparaissent
    stop() { active = false; cinema.stop(); close(); set.hide(); emitter?.(); emitter = null; pending = []; },
    respawnPoint() {
      const c = save.checkpoint;
      return c === 'infiltrate' ? SPOTS.inside : c === 'extract' ? { ...SPOTS.server, yaw: Math.PI } : c === 'document' ? SPOTS.field : SPOTS.start;
    },
    playerDied() { save.deaths++; persist(); },
    enemyKilled(commander: boolean) { if (commander) bonus('officer'); },
    prompt() { const p = host.player(), i = p.alive && !cinema.active ? use.nearest(p.x, p.z, p.yaw) : undefined; return i ? i.label() : null; },
    interact() { const p = host.player(); const r = use.use(p.x, p.z, p.yaw); if (r.why) host.toast(r.why); return r.ok; },
    update(dt: number) {
      clock += dt; const p = host.player();
      set.update(dt, clock, p.x, p.z);
      if (cinema.active) return cinema.update(dt);
      save.time += dt; discovery -= dt;
      pending = pending.filter(u => !host.field.spawn(u));
      if (stage === 'download') {
        if (p.alive && within('server', p.x, p.z)) download = Math.min(1, download + dt / 24);
        if (download >= 1) { set.terminal('done'); audio.play('granted'); goal('extract'); checkpoint('extract'); host.feed('Données récupérées'); }
      } else if (stage === 'extract' && p.alive && Math.hypot(p.x - SPOTS.pad.x, p.z - SPOTS.pad.z) < 4.5) { goal('ending'); host.events.emit('objective-completed', { title: GOALS[5][1], key: `${CAMPAIGN_ID}:extract-done`, type: 'extract', team: 'alpha' }); extraction(); }
    },
    // ce que le HUD affiche
    view() {
      const i = GOALS.findIndex(g => g[0] === stage), p = host.player();
      const at: Record<string, { x: number; z: number }> = { talk: SPOTS.lenz, document: SPOTS.document, code: SPOTS.keypad, infiltrate: SPOTS.terminal, download: SPOTS.terminal, extract: SPOTS.pad };
      const target = at[stage], dist = target ? `${Math.round(Math.hypot(p.x - target.x, p.z - target.z))} m` : '';
      return {
        name: `SILENT ENTRY · ${Math.max(1, i + 1)}/${GOALS.length}`, goal: i < 0 ? '' : GOALS[i][1],
        prog: stage === 'download' ? (within('server', p.x, p.z) ? `Transfert ${Math.floor(download * 100)} %` : `Revenez dans la salle serveur · ${dist}`) : dist,
        sec: BONUS.map(([id, t]) => `${id === 'alive' ? (save.deaths ? 'Raté :' : '○') : save[id] ? 'Fait :' : '○'} ${t}`).join('\n'),
        ratio: stage === 'download' ? download : Math.max(0, i) / GOALS.length, target,
      };
    },
    music(fought: number): Music | null {
      if (stage === 'intro') return 'intro'; if (stage === 'briefing' || stage === 'talk' && cinema.active) return 'briefing';
      if (stage === 'ending') return 'victory'; if (stage === 'download') return 'tension';
      if (fought < 6) return 'combat'; if (discovery > 0) return 'discovery';
      return stage === 'talk' ? 'briefing' : 'stealth';
    },
    ambience(): Ambience { const p = host.player(); return !cinema.active && (within('briefing', p.x, p.z) || within('server', p.x, p.z) || within('post', p.x, p.z)) || stage === 'briefing' ? 'indoor' : 'base'; },
  };
}
// dossier consultable depuis la page Jouer : univers, personnages et les neuf chapitres
export function dossier() {
  const box = el('details', 'dossier'), list = el('ol');
  const row = (label: string, text: string) => { const p = el('p'); p.append(el('b', '', `${label} : `), text); return p; };
  box.append(el('summary', '', 'Dossier de campagne : Ligne de silence'), el('p', '', UNIVERSE),
    ...FACTIONS.map(f => row(f.name, f.role)), ...Object.values(CHARACTERS).map(c => row(c.name, c.role)));
  for (const c of CHAPTERS) {
    const item = el('li'), d = el('details'), title = el('summary', '', `${c.title} · ${c.kind}`);
    title.append(el('span', c.playable ? 'tag on' : 'tag', c.playable ? 'Jouable' : 'En préparation'));
    d.append(title, row('Contexte', c.context), row('Briefing', c.briefing), row('Objectifs', c.goals.join(', ')), row('Bonus', c.bonus.join(', ')),
      row('Personnages', c.cast.join(', ')), row('Lieu', c.place), row('Événements', c.events), row('Réussite', c.success), row('Récompense', c.reward));
    item.append(d); list.append(item);
  }
  box.append(list); return box;
}
export const useKey = touch ? 'bouton main' : 'touche E';
export const NEXT = CHAPTERS[1];
