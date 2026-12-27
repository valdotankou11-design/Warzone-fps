// Source unique de l'état de l'interface (body[data-ui]) : la visibilité est décrite dans ui.css
import './ui.css';
import { icon } from './icons';
export type UIState = 'menu' | 'play' | 'map' | 'pause' | 'dead' | 'respawn' | 'end';
const $ = (id: string) => document.getElementById(id)!;
let mapOpen = false, current: UIState = 'menu', changed = () => {};
export function updateUI(g: { playing: boolean; started: boolean; over: boolean; canAct: boolean; respawning: boolean }) {
  if (!g.playing || !g.canAct || g.over) mapOpen = false;
  const s: UIState = g.over ? 'end' : !g.playing ? (g.started ? 'pause' : 'menu') : g.respawning ? 'respawn' : !g.canAct ? 'dead' : mapOpen ? 'map' : 'play';
  if (s !== current) document.body.dataset.ui = current = s;
}
function setMap(open: boolean) {
  if (open ? current !== 'play' : current !== 'map') return;
  mapOpen = open; document.body.dataset.ui = current = open ? 'map' : 'play'; changed();
}
export function initUI(onMapChange: () => void) {
  changed = onMapChange; document.body.dataset.ui = current;
  for (const id of ['fire', 'fire2', 'aim', 'rel', 'nade', 'jump', 'duck', 'run', 'sw', 'use', 'pause']) $(id).innerHTML = icon(id === 'fire2' ? 'fire' : id);
  $('hit').innerHTML = icon('close'); $('rot').innerHTML = `${icon('phone')}<p>Tournez votre téléphone en paysage</p>`;
  const button = (id: string, i: string, label: string, act: () => void) => {
    const b = Object.assign(document.createElement('button'), { id, type: 'button', innerHTML: icon(i), ariaLabel: label });
    b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); act(); }; document.body.append(b);
  };
  button('mapbtn', 'map', 'Ouvrir la carte', () => setMap(true)); button('mapclose', 'close', 'Fermer la carte', () => setMap(false));
  $('map').addEventListener('pointerdown', e => { e.stopPropagation(); setMap(true); });
  addEventListener('keydown', e => { if (e.code === 'Escape') setMap(false); else if (e.key.toLowerCase() === 'm' && !e.repeat) setMap(current === 'play'); });
}
