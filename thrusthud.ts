// Indicateur de propulsion : réserve, impulsions restantes, état. Le bouton tactile de saut en reprend l'aspect.
import './thrust.css';
import { THRUST, Jet, blocked } from './thrust';

export function createThrustHud(button: HTMLElement) {
  const box = document.createElement('div'); box.id = 'thrust'; box.setAttribute('role', 'status'); box.setAttribute('aria-label', 'Propulsion');
  box.innerHTML = `<div class="pips">${'<i></i>'.repeat(THRUST.maxBoosts)}</div><div class="tank"><b></b></div><small></small>`;
  const flash = document.createElement('div'); flash.id = 'thrustflash';
  document.body.append(box, flash);
  const pips = [...box.querySelectorAll('i')], bar = box.querySelector('b')!, label = box.querySelector('small')!;
  let last = '', glow = 0;
  return {
    pulse() { glow = 1; },
    update(j: Jet, dt: number, show: boolean) {
      glow = Math.max(0, glow - dt * 3.5); flash.style.opacity = show ? (glow * .8).toFixed(2) : '0';
      const why = blocked(j), left = Math.max(0, Math.min(THRUST.maxBoosts - j.boosts, Math.floor(j.fuel / THRUST.cost)));
      const state = !show ? 'off' : j.air ? (why === null || why === 'cool' ? 'air' : 'empty') : why === 'fuel' ? 'charge' : j.fuel < THRUST.tank - .5 ? 'recover' : 'ready';
      const text = { off: '', air: 'EN VOL', empty: 'ÉPUISÉ', charge: 'RECHARGE', recover: 'RÉCUPÉRATION', ready: 'PROPULSION' }[state];
      const key = `${state}|${left}|${Math.round(j.fuel)}|${why === 'cool'}`;
      if (key === last) return; last = key;
      box.dataset.state = button.dataset.thrust = state; box.classList.toggle('cool', why === 'cool'); button.classList.toggle('cool', why === 'cool');
      label.textContent = text; bar.style.width = `${j.fuel}%`; button.style.setProperty('--fuel', `${j.fuel * 3.6}deg`);
      pips.forEach((p, i) => p.classList.toggle('on', i < left));
    },
  };
}
