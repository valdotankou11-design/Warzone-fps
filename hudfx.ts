// HUD de combat : réticule, munitions, bandeau de match, confirmations et effets du joueur. Présentation seule.
import './hud.css';
import { icon } from './icons';
import { weapons } from './config';

const $ = (id: string) => document.getElementById(id)!;
const el = (id: string, html = '', parent: HTMLElement = document.body) => { const d = document.createElement('div'); d.id = id; d.innerHTML = html; parent.append(d); return d; };
const cache = new Map<Element, string>();
const html = (n: Element, v: string) => { if (cache.get(n) !== v) { cache.set(n, v); n.innerHTML = v; } };
const attr = (n: HTMLElement, key: string, v: string) => { if (n.dataset[key] !== v) n.dataset[key] = v; };
const flash = (n: HTMLElement, ms: number, peak = 1) => n.animate?.([{ opacity: peak }, { opacity: 0 }], { duration: ms });

$('cross').innerHTML = '<b class="t"></b><b class="b"></b><b class="l"></b><b class="r"></b><b class="c"></b>';
$('ammo').innerHTML = '<div class="gun"><span></span><em></em></div><div class="count"><strong></strong><small></small></div><div class="extra"></div><div class="rl"><i></i></div>';
$('hit').innerHTML = '<svg viewBox="0 0 40 40"><path d="M8 8l7 7M32 8l-7 7M8 32l7-7M32 32l-7-7"/></svg>';
$('scope').innerHTML = '<i></i><i></i><b></b>';
const kill = el('killmsg'), heal = el('fxheal'), ready = el('fxready'), ads = el('fxads'), low = el('fxlow'), nadeWarn = el('nadewarn', `${icon('warn')}<span>GRENADE</span>`);
let kills = 0, killTimer = 0, gunShown = -1, wasReloading = false, lastHp = -1, pulse = 0, hitTimer = 0;

export function confirmHit(head: boolean, killed = false) {
  const n = $('hit'); n.className = killed ? 'kill' : head ? 'head' : '';
  n.style.opacity = '1'; clearTimeout(hitTimer); hitTimer = window.setTimeout(() => n.style.opacity = '0', killed ? 260 : 110);
}
export function confirmKill(name: string, head: boolean) {
  kills = kill.classList.contains('show') ? kills + 1 : 1;
  kill.innerHTML = `${icon('skull')}<b>${head ? 'TIR À LA TÊTE' : 'ÉLIMINATION'}${kills > 1 ? ` ×${kills}` : ''}</b><span></span>`;
  kill.querySelector('span')!.textContent = name; kill.classList.add('show');
  clearTimeout(killTimer); killTimer = window.setTimeout(() => kill.classList.remove('show'), 1600);
}
export const shotPulse = () => { pulse = 1; };

export type HudState = {
  weapon: number; ammo: number; res: number; reload: number; nades: number; meds: number; healing: boolean; spread: number; aiming: boolean; scoped: boolean;
  hp: number; maxHp: number; alive: boolean; canReload: boolean; canNade: boolean; width: number; height: number;
  grenade?: number; // angle d'une grenade dangereuse, en radians
};
export function combatHud(dt: number, s: HudState) {
  const w = weapons[s.weapon], reloading = s.reload > 0, box = $('ammo');
  pulse = Math.max(0, pulse - dt * 8);
  // réticule : l'écartement correspond à la zone réelle de dispersion (tirage en coordonnées écran)
  const cross = $('cross');
  cross.style.setProperty('--gx', `${Math.max(3, s.spread * s.width / 2 + pulse * 4).toFixed(1)}px`);
  cross.style.setProperty('--gy', `${Math.max(3, s.spread * s.height / 2 + pulse * 4).toFixed(1)}px`);
  attr(cross, 'mode', s.scoped ? 'scope' : s.aiming ? 'ads' : reloading ? 'reload' : 'hip');

  if (gunShown !== s.weapon) {
    html(box.querySelector('.gun span')!, icon('gun' + w.like)); box.querySelector('.gun em')!.textContent = w.name;
    if (gunShown >= 0) box.animate?.([{ transform: 'translateY(8px)', opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 220, composite: 'add' });
    gunShown = s.weapon; wasReloading = false;
  }
  html(box.querySelector('strong')!, `${s.ammo}`);
  html(box.querySelector('small')!, `/ ${s.res}`);
  html(box.querySelector('.extra')!, reloading ? `Rechargement ${s.reload.toFixed(1)} s` : `${icon('nade')}${s.nades}<span class="med">${icon('med')}${s.meds}</span>`);
  (box.querySelector('.rl i') as HTMLElement).style.width = reloading ? `${(1 - s.reload / w.rel) * 100}%` : '0';
  attr(box, 'state', reloading ? 'reload' : s.ammo === 0 ? 'empty' : s.ammo <= w.mag * .25 ? 'low' : '');
  if (wasReloading && !reloading && s.alive && s.ammo > 0) flash(ready, 420);
  wasReloading = reloading;

  if (lastHp >= 0 && s.alive && s.hp > lastHp + 1 && lastHp > 0) flash(heal, 600);
  lastHp = s.alive ? s.hp : -1;
  low.classList.toggle('on', s.alive && s.hp <= s.maxHp * .3);
  ads.classList.toggle('on', s.alive && s.aiming && !s.scoped);

  nadeWarn.classList.toggle('on', s.grenade !== undefined);
  if (s.grenade !== undefined) nadeWarn.style.setProperty('--a', `${s.grenade.toFixed(2)}rad`);

  // boutons tactiles indisponibles
  $('rel').classList.toggle('off', !s.canReload); $('nade').classList.toggle('off', !s.canNade);
  attr($('nade'), 'n', `${s.nades}`);
  $('med').classList.toggle('off', !s.meds || s.hp >= s.maxHp); $('med').classList.toggle('active', s.healing); attr($('med'), 'n', `${s.meds}`);
}
// bandeau de match : valeurs séparées et lisibles
export function matchBar(items: [string, string][]) {
  html($('top'), items.map(([k, v]) => `<span><small>${k}</small><b>${v}</b></span>`).join(''));
}
export function resetHud() { kills = 0; lastHp = -1; wasReloading = false; gunShown = -1; cache.delete($('top')); kill.classList.remove('show'); $('hit').style.opacity = '0'; }
// retour visuel à l'appui sur les commandes tactiles
addEventListener('pointerdown', e => (e.target as HTMLElement).closest?.('#touch>div')?.classList.add('pressed'));
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => document.querySelectorAll('#touch>div.pressed').forEach(n => n.classList.remove('pressed')));
