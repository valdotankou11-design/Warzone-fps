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
const NAV: [string, string, string][] = [
  ['play', 'Jouer', 'M7 4l13 8-13 8z'], ['multi', 'Multijoueur', 'M8 11a4 4 0 100-8 4 4 0 000 8zm9 0a3 3 0 100-6 3 3 0 000 6zM1 20c0-8 14-8 14 0zm15 0c0-3-1-5-2-6 4-2 9 0 9 6z'],
  ['gear', 'Équipement', 'M2 8h20v4h-7l-2 3v5H8l2-7H6l-2 3H2z'], ['shop', 'Boutique', 'M3 7h18l-2 13H5zM8 7V5a4 4 0 018 0v2h-2V5a2 2 0 00-4 0v2z'], ['settings', 'Paramètres', 'M10 2h4l1 3 3 2 3-1 2 4-2 2v2l2 2-2 4-3-1-3 2-1 3h-4l-1-3-3-2-3 1-2-4 2-2v-2L1 10l2-4 3 1 3-2zm2 7a3 3 0 100 6 3 3 0 000-6z'],
  ['profile', 'Profil et statistiques', 'M12 12a5 5 0 100-10 5 5 0 000 10zm-9 10c0-11 18-11 18 0z'], ['credits', 'Crédits', 'M11 10h2v8h-2zm0-5h2v3h-2zM12 1a11 11 0 110 22 11 11 0 010-22zm0 2a9 9 0 100 18 9 9 0 000-18z'],
];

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
    for (const b of nav.children) b.classList.toggle('active', (b as HTMLElement).dataset.id === id);
    menu.dataset.page = id; main.scrollTop = 0;
    if (id === 'profile') profile();
    if (id === 'multi') document.getElementById('online')?.dispatchEvent(new Event('open'));
    pageHook(id);
  };
  for (const [id, label, icon] of NAV) { const b = h('button', '', `${svg(icon)}<span>${label}</span>`); b.dataset.id = id; b.onclick = () => open(menu.dataset.page === id ? '' : id); nav.append(b); }
  page('play', 'Jouer').append($('modes'));
  page('multi', 'Multijoueur').append($('online'));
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
  const label = () => { who.innerHTML = emblem(career.tag, 18); who.append(stats.name); };
  label(); career.onChange(label); who.onclick = () => open('profile');
  const money = h('button', 'credits'); head.insertBefore(money, who); money.title = 'Portefeuille';
  const balance = () => { money.textContent = `${bank.wallet.credits.toLocaleString('fr-FR')} cr`; };
  money.onclick = () => { open('shop'); pageHook('shop', 'wallet'); }; bank.onChange(balance); balance();
  page('credits', 'Crédits').append(h('p', '', 'VORAKEN, FPS militaire tactique. Rendu avec Three.js.'));
  dock.append($('msg'), $('play'));
  menu.querySelector('h1')?.remove();
  menu.append(head, nav, main, dock, h('footer', '', 'VORAKEN · version de développement'));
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
      cam.position.set(x + Math.sin(t * .12) * .6, 1.75, z + (wide ? 4.6 : 6)); cam.lookAt(x - (wide ? 1.5 : 0), wide ? 1.25 : .7, z);
      return cam;
    },
  };
}
