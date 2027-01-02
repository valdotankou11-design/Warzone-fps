// Habillage de VORAKEN : démarrage, navigation, pages et scène 3D du menu. Aucune règle de jeu ici.
import './shell.css';
import { wordmark } from './logo';
import * as THREE from 'three';
import { Enemy, free } from './enemy';
import { button } from './kit';
import { buildSettings, leaveSettings } from './settings';
import { bank } from './bank';
import { career } from './career';
import { emblem } from './badges';
import { profilePanel } from './profilepanel';
import { RANKS } from './progression';
import { CAMPAIGNS, missionState } from './campaigns';
import { mapOpen, NEWYEAR, XMAS } from './season';
import type { Tab as PlayTab } from './playmenu';
import type { Outfit } from './catalog';

const $ = (id: string) => document.getElementById(id)!;
const h = (tag: string, cls = '', html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });
const svg = (d: string, box = '0 0 24 24') => `<svg viewBox="${box}" aria-hidden="true"><path d="${d}"/></svg>`;
type Stats = { name: string; matches: number; wins: number; losses: number; kills: number; deaths: number };
const stats: Stats = { name: 'Recrue', matches: 0, wins: 0, losses: 0, kills: 0, deaths: 0 };
try { Object.assign(stats, JSON.parse(localStorage.getItem('eclipse-stats') ?? '{}')); } catch { /* stockage indisponible */ }
export const playerName = () => stats.name;
const save = () => { try { localStorage.setItem('eclipse-stats', JSON.stringify(stats)); } catch { /* ignore */ } };
export function record(result: string, kills: number, deaths: number) {
  stats.matches++; stats.kills += kills; stats.deaths += deaths;
  if (/VICTOIRE|COMPLETED|Vous gagne|BLEUE gagne/.test(result)) stats.wins++; else if (!/ÉGALITÉ|TEMPS/.test(result)) stats.losses++;
  save();
}
// navigation : les façons de jouer d'abord, le reste en second
type Nav = { id: string; label: string; hint?: string; page: string; tab?: PlayTab; icon: string };
const ICON = {
  play: 'M7 4l13 8-13 8z', campaign: 'M4 3h2v18H4zm4 1h12l-3 4.5L20 13H8z', ops: 'M12 2l10 10-10 10L2 12zm0 5l-5 5 5 5 5-5z',
  multi: 'M8 11a4 4 0 100-8 4 4 0 000 8zm9 0a3 3 0 100-6 3 3 0 000 6zM1 20c0-8 14-8 14 0zm15 0c0-3-1-5-2-6 4-2 9 0 9 6z',
  training: 'M12 2a10 10 0 100 20 10 10 0 000-20zm0 2.500a7.500 7.500 0 110 15 7.500 7.500 0 010-15zm0 3.500a4 4 0 100 8 4 4 0 000-8z',
  gear: 'M2 8h20v4h-7l-2 3v5H8l2-7H6l-2 3H2z', shop: 'M3 7h18l-2 13H5zM8 7V5a4 4 0 018 0v2h-2V5a2 2 0 00-4 0v2z',
  settings: 'M10 2h4l1 3 3 2 3-1 2 4-2 2v2l2 2-2 4-3-1-3 2-1 3h-4l-1-3-3-2-3 1-2-4 2-2v-2L1 10l2-4 3 1 3-2zm2 7a3 3 0 100 6 3 3 0 000-6z',
  profile: 'M12 12a5 5 0 100-10 5 5 0 000 10zm-9 10c0-11 18-11 18 0z', credits: 'M11 10h2v8h-2zm0-5h2v3h-2zM12 1a11 11 0 110 22 11 11 0 010-22zm0 2a9 9 0 100 18 9 9 0 000-18z',
};
const NAV: Nav[] = [
  { id: 'play', label: 'Jouer', hint: 'Modes de combat', page: 'play', tab: 'combat', icon: ICON.play },
  { id: 'multi', label: 'Multijoueur', hint: 'Salons en ligne', page: 'multi', icon: ICON.multi },
  { id: 'campaign', label: 'Campagne', hint: 'Histoire en missions', page: 'play', tab: 'campaign', icon: ICON.campaign },
  { id: 'ops', label: 'Opérations', hint: 'Missions à phases', page: 'play', tab: 'ops', icon: ICON.ops },
  { id: 'training', label: 'Entraînement', hint: 'Stand libre', page: 'training', icon: ICON.training },
  { id: 'gear', label: 'Équipement', page: 'gear', icon: ICON.gear }, { id: 'profile', label: 'Profil', page: 'profile', icon: ICON.profile },
  { id: 'shop', label: 'Boutique', page: 'shop', icon: ICON.shop }, { id: 'settings', label: 'Paramètres', page: 'settings', icon: ICON.settings },
  { id: 'credits', label: 'Crédits', page: 'credits', icon: ICON.credits },
];
// met en évidence l'entrée correspondant à la page (et à l'onglet) ouverts
export let syncNav: (tab?: PlayTab) => void = () => {};
let playTab: (tab: PlayTab) => void = () => {};
export const onPlayTab = (fn: typeof playTab) => { playTab = fn; };
// missions de campagne terminées : sert à annoncer la suivante
let doneMissions: () => readonly string[] = () => [];
let news: () => void = () => {};
export const onNews = (fn: typeof doneMissions) => { doneMissions = fn; news(); };

// ouverture d'une page depuis l'extérieur (pause, fin de match) ; '' revient au menu
export let openPage: (id: string) => void = () => {};
// atelier et boutique : prévenus à chaque changement de page
let pageHook: (id: string, tab?: 'wallet') => void = () => {};
export const onPage = (fn: typeof pageHook) => { pageHook = fn; };
export function buildShell() {
  const menu = $('menu'), head = h('header'), nav = h('nav'), main = h('main'), dock = h('div', 'dock'), pages: Record<string, HTMLElement> = {};
  const brand = h('div', 'brand', wordmark()), who = h('button', 'who'); head.append(brand, who);
  const back = () => { const paused = document.body.classList.contains('pause-sub'); open(''); if (paused) document.body.classList.remove('pause-sub'); };
  const header = (title: string) => { const d = h('div', 'page-head'); d.append(button('Retour', back, 'back', 'back'), h('h2', '', title)); return d; };
  const page = (id: string, title: string) => { const p = pages[id] = h('section', 'page'); p.append(header(title)); p.id = `page-${id}`; p.hidden = true; main.append(p); return p; };
  const open = openPage = (id: string) => {
    if (menu.dataset.page === 'settings' && id !== 'settings') leaveSettings();
    for (const k in pages) pages[k].hidden = k !== id;
    menu.dataset.page = id; main.scrollTop = 0; syncNav(); news();
    if (id === 'training') pages.training.dispatchEvent(new Event('open'));
    if (id === 'profile') profile();
    if (id === 'multi') document.getElementById('online')?.dispatchEvent(new Event('open'));
    pageHook(id);
  };
  let tab: PlayTab = 'combat';
  syncNav = next => {
    if (next) tab = next;
    for (const b of nav.querySelectorAll('button')) { const n = NAV.find(n => n.id === b.dataset.id)!; b.classList.toggle('active', n.page === menu.dataset.page && (!n.tab || n.tab === tab)); }
  };
  const main5 = h('div', 'nav-main'), rest = h('div', 'nav-more'); nav.append(main5, rest);
  for (const n of NAV) {
    const b = h('button', '', `${svg(n.icon)}<span>${n.label}${n.hint ? `<small>${n.hint}</small>` : ''}</span>`); b.dataset.id = n.id;
    b.onclick = () => {
      if (b.classList.contains('active')) return open('');
      open(n.page); if (n.tab) playTab(n.tab);
    };
    (n.hint ? main5 : rest).append(b);
  }
  page('play', 'Jouer').append($('modes'));
  page('multi', 'Multijoueur').append($('online'));
  page('training', 'Entraînement'); // contenu construit par training.ts
  page('gear', 'Équipement'); page('shop', 'Boutique'); // contenu construit par wardrobe.ts
  buildSettings(page('settings', 'Paramètres'));
  const prof = page('profile', 'Profil local');
  function profile() {
    prof.innerHTML = '<p>Enregistré sur cet appareil. Les statistiques ci-dessous ne comptent pas encore les parties en ligne (l’expérience et les titres, si).</p>';
    const name = Object.assign(document.createElement('input'), { value: stats.name, maxLength: 20, ariaLabel: 'Pseudo' });
    name.onchange = () => { stats.name = name.value.trim() || 'Recrue'; save(); label(); panel.render(); };
    prof.prepend(header('Profil local'));
    const values = [['Matchs', stats.matches], ['Victoires', stats.wins], ['Défaites', stats.losses], ['Éliminations', stats.kills], ['Morts', stats.deaths], ['Ratio É/M', (stats.kills / Math.max(1, stats.deaths)).toFixed(2)]];
    panel.render(); prof.append(name, h('dl', 'stats', values.map(([k, v]) => `<div><dd>${v}</dd><dt>${k}</dt></div>`).join('')), panel.box);
  }
  const panel = profilePanel(playerName);
  // carte de profil : emblème, nom, niveau, grade et progression réelle
  const label = () => {
    const p = career.progress, text = h('span', 'id'), bar = h('i', 'xp');
    who.innerHTML = emblem(career.tag, 30); bar.style.setProperty('--p', `${Math.round(p.ratio * 100)}%`);
    const name = h('b'), grade = h('small'); name.textContent = stats.name; grade.textContent = `Niveau ${p.level} · ${RANKS[career.rank][0]}`;
    text.append(name, grade, bar); who.append(text); who.title = 'Profil';
  };
  label(); career.onChange(label); who.onclick = () => open('profile');
  const money = h('button', 'credits'); head.insertBefore(money, who); money.title = 'Portefeuille';
  const balance = () => { money.textContent = `${bank.wallet.credits.toLocaleString('fr-FR')} cr`; };
  money.onclick = () => { open('shop'); pageHook('shop', 'wallet'); }; bank.onChange(balance); balance();
  page('credits', 'Crédits').append(h('p', '', 'VORAKEN, FPS militaire tactique. Rendu avec Three.js.'));
  dock.append($('msg'), $('play'));
  menu.querySelector('h1')?.remove();
  // à faire maintenant : uniquement des informations vraies, tirées de la partie enregistrée et de la date
  const feed = h('aside', 'news');
  news = () => {
    const done = doneMissions(), items: [string, string, () => void][] = [], go = (page: string, t?: PlayTab) => () => { open(page); if (t) playTab(t); };
    const season = mapOpen(NEWYEAR) ? ['Événement', 'La map du Réveillon est ouverte'] : mapOpen(XMAS) ? ['Événement', 'La map de la Veillée de Noël est ouverte'] : null;
    if (season) items.push([season[0], season[1], go('play', 'combat')]);
    for (const c of CAMPAIGNS) { const i = c.missions.findIndex((_, i) => missionState(c, i, done) === 'playable'); if (i >= 0) items.push(['Campagne', `Mission ${i + 1} : ${c.missions[i].title}`, go('play', 'campaign')]); }
    const p = career.progress; if (p.next !== null) items.push(['Progression', `${(p.next - p.xp).toLocaleString('fr-FR')} XP avant le niveau ${p.level + 1}`, go('profile')]);
    feed.replaceChildren(...items.map(([kind, text, act]) => { const b = h('button'), k = h('small'), t = h('span'); k.textContent = kind; t.textContent = text; b.append(k, t); b.onclick = act; return b; }));
  };
  news(); career.onChange(news);
  menu.append(head, nav, main, feed, dock, h('footer', '', 'VORAKEN · version de développement'));
  // Échap : ferme la fenêtre de préparation, sinon la page ouverte
  addEventListener('keydown', e => {
    if (e.code !== 'Escape' || document.pointerLockElement || document.getElementById('confirm')) return;
    const cfg = document.querySelector<HTMLButtonElement>('#modecfg [data-back]'); if (cfg) return cfg.click();
    if (menu.dataset.page) back();
  });
  open('');
}

// Scène du menu : un soldat dans la base, filmé par une caméra séparée de celle du jeu
export function menuScene(scene: THREE.Scene) {
  const soldier = new Enemy(0), cam = new THREE.PerspectiveCamera(45, 1, .1, 200);
  let x = 0, z = 24; for (let r = 0; r < 12 && !free(x, z, 0, 1.5); r++) z += r % 2 ? r : -r;
  soldier.lower(.38); soldier.untag();
  return {
    show(on: boolean) { soldier.g.visible = on; },
    wear(outfit: Outfit) { soldier.wear(outfit, false); },
    camera(t: number) {
      const wide = innerWidth > innerHeight; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
      soldier.g.position.set(x, 0, z); soldier.g.rotation.y = .25 + Math.sin(t * .4) * .06; soldier.g.scale.y = 1 + Math.sin(t * 1.8) * .006;
      // plan héroïque : caméra un peu basse, le soldat dans le tiers droit, le décor derrière lui
      cam.position.set(x + .5 + Math.sin(t * .12) * .35, wide ? 1.35 : 1.75, z + (wide ? 3.7 : 6)); cam.lookAt(x - (wide ? .75 : 0), wide ? 1.18 : .7, z);
      return cam;
    },
  };
}
