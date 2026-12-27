// Habillage d'WARZONE FPS : démarrage, navigation, pages et scène 3D du menu. Aucune règle de jeu ici.
import './shell.css';
import * as THREE from 'three';
import { Enemy, free } from './enemy';
import { weapons } from './config';

const $ = (id: string) => document.getElementById(id)!;
const h = (tag: string, cls = '', html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });
const svg = (d: string, box = '0 0 24 24') => `<svg viewBox="${box}" aria-hidden="true"><path d="${d}"/></svg>`;
type Stats = { name: string; matches: number; wins: number; losses: number; kills: number; deaths: number };
const stats: Stats = { name: 'Recrue', matches: 0, wins: 0, losses: 0, kills: 0, deaths: 0 };
try { Object.assign(stats, JSON.parse(localStorage.getItem('eclipse-stats') ?? '{}')); } catch { /* stockage indisponible */ }
const save = () => { try { localStorage.setItem('eclipse-stats', JSON.stringify(stats)); } catch { /* ignore */ } };
export function record(result: string, kills: number, deaths: number) {
  stats.matches++; stats.kills += kills; stats.deaths += deaths;
  if (/VICTOIRE|COMPLETED|Vous gagne|BLEUE gagne/.test(result)) stats.wins++; else if (!/ÉGALITÉ|TEMPS/.test(result)) stats.losses++;
  save();
}
const GUNS = ['M2 12h18v-2h28l4 3h26v3H52l3 10h-8l-4-10H30l-4 8h-7l3-9H2z', 'M20 8h38v8H42l-3 4h-6l-4 10h-9l4-14h-2z', 'M2 14h16v-3h10V6h18v5h10v3h22v2H54v4H36l-4 8h-6l2-9H2z', 'M2 13h20v-2h54v3H52v3h22v3H36l-6 3-8 6-5-3 8-9H2z'];
const KIND = ['Fusil d’assaut · principale', 'Arme de poing · secondaire', 'Fusil de précision', 'Fusil à pompe'];
const NAV: [string, string, string][] = [
  ['play', 'Jouer', 'M7 4l13 8-13 8z'], ['multi', 'Multijoueur', 'M8 11a4 4 0 100-8 4 4 0 000 8zm9 0a3 3 0 100-6 3 3 0 000 6zM1 20c0-8 14-8 14 0zm15 0c0-3-1-5-2-6 4-2 9 0 9 6z'],
  ['gear', 'Équipement', 'M2 8h20v4h-7l-2 3v5H8l2-7H6l-2 3H2z'], ['settings', 'Paramètres', 'M10 2h4l1 3 3 2 3-1 2 4-2 2v2l2 2-2 4-3-1-3 2-1 3h-4l-1-3-3-2-3 1-2-4 2-2v-2L1 10l2-4 3 1 3-2zm2 7a3 3 0 100 6 3 3 0 000-6z'],
  ['profile', 'Profil et statistiques', 'M12 12a5 5 0 100-10 5 5 0 000 10zm-9 10c0-11 18-11 18 0z'], ['credits', 'Crédits', 'M11 10h2v8h-2zm0-5h2v3h-2zM12 1a11 11 0 110 22 11 11 0 010-22zm0 2a9 9 0 100 18 9 9 0 000-18z'],
];

export function buildShell() {
  const menu = $('menu'), head = h('header'), nav = h('nav'), main = h('main'), dock = h('div', 'dock'), pages: Record<string, HTMLElement> = {};
  const brand = h('div', 'brand', 'WARZONE FPS'), who = h('button', 'who'); head.append(brand, who);
  const page = (id: string, title: string) => { const p = pages[id] = h('section', 'page', `<h2>${title}</h2>`); p.id = `page-${id}`; p.hidden = true; main.append(p); return p; };
  const open = (id: string) => {
    for (const k in pages) pages[k].hidden = k !== id;
    for (const b of nav.children) b.classList.toggle('active', (b as HTMLElement).dataset.id === id);
    menu.dataset.page = id; main.scrollTop = 0;
    if (id === 'profile') profile();
    const box = document.getElementById('online'); if (id === 'multi' && box?.children.length === 1) (box.firstElementChild as HTMLElement).click();
  };
  for (const [id, label, icon] of NAV) { const b = h('button', '', `${svg(icon)}<span>${label}</span>`); b.dataset.id = id; b.onclick = () => open(menu.dataset.page === id ? '' : id); nav.append(b); }
  page('play', 'Modes de combat').append($('modes'), h('h3', '', 'Opérations'), $('missions'));
  page('multi', 'Multijoueur').append($('online'));
  const gear = page('gear', 'Équipement'), grid = h('div', 'guns'); gear.append(h('p', '', 'Les quatre armes vous accompagnent en mission. Touches 1 à 4 pour changer.'), grid);
  weapons.forEach((w, i) => grid.append(h('article', '', `${svg(GUNS[i], '0 0 80 32')}<h3>${w.name}</h3><p>${KIND[i]}</p><dl><dt>Dégâts</dt><dd>${w.dmg}${w.pellets > 1 ? ` × ${w.pellets}` : ''}</dd><dt>Cadence</dt><dd>${Math.round(60 / w.rate)}/min</dd><dt>Portée</dt><dd>${w.range} m</dd><dt>Chargeur</dt><dd>${w.mag} + ${w.res}</dd><dt>Rechargement</dt><dd>${w.rel} s</dd></dl>`)));
  const set = page('settings', 'Paramètres'), rows = [...$('settings').children] as HTMLElement[];
  const cats: [string, string[]][] = [['Graphismes', ['Haute résolution']], ['Audio', ['Volume']], ['Contrôles', ['Sensibilité', 'Taille', 'Opacité', 'Inverser', 'miroir']], ['Gameplay', ['Difficulté']]];
  for (const [title, keys] of cats) { const f = h('fieldset', '', `<legend>${title}</legend>`); f.append(...rows.filter(r => keys.some(k => r.textContent!.includes(k)))); set.append(f); }
  set.append($('keys'));
  const prof = page('profile', 'Profil local');
  function profile() {
    prof.innerHTML = '<h2>Profil local</h2><p>Enregistré sur cet appareil. Les parties en ligne ne sont pas encore comptées.</p>';
    const name = Object.assign(document.createElement('input'), { value: stats.name, maxLength: 20, ariaLabel: 'Pseudo' });
    name.onchange = () => { stats.name = name.value.trim() || 'Recrue'; save(); who.textContent = stats.name; };
    const values = [['Matchs', stats.matches], ['Victoires', stats.wins], ['Défaites', stats.losses], ['Éliminations', stats.kills], ['Morts', stats.deaths], ['Ratio É/M', (stats.kills / Math.max(1, stats.deaths)).toFixed(2)]];
    prof.append(name, h('dl', 'stats', values.map(([k, v]) => `<div><dd>${v}</dd><dt>${k}</dt></div>`).join('')));
  }
  who.textContent = stats.name; who.onclick = () => open('profile');
  page('credits', 'Crédits').append(h('p', '', 'WARZONE FPS, FPS militaire low-poly. Rendu avec Three.js.'));
  dock.append($('msg'), $('play'));
  menu.querySelector('h1')?.remove();
  menu.append(head, nav, main, dock, h('footer', '', 'WARZONE FPS · version de développement'));
  open('');
}

// Scène du menu : un soldat dans la base, filmé par une caméra séparée de celle du jeu
export function menuScene(scene: THREE.Scene) {
  const soldier = new Enemy(0), cam = new THREE.PerspectiveCamera(45, 1, .1, 200);
  let x = 0, z = 24; for (let r = 0; r < 12 && !free(x, z, 0, 1.5); r++) z += r % 2 ? r : -r;
  soldier.lower(.38);
  return {
    show(on: boolean) { soldier.g.visible = on; },
    camera(t: number) {
      const wide = innerWidth > innerHeight; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
      soldier.g.position.set(x, 0, z); soldier.g.rotation.y = .25 + Math.sin(t * .4) * .06; soldier.g.scale.y = 1 + Math.sin(t * 1.8) * .006;
      cam.position.set(x + Math.sin(t * .12) * .6, 1.75, z + (wide ? 4.6 : 6)); cam.lookAt(x - (wide ? 1.5 : 0), wide ? 1.25 : .7, z);
      return cam;
    },
  };
}
