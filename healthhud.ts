// HealthHUD : barres de santé et d'armure, écran de mort
import type { Health } from './health';
import type { Armor } from './armor';
import type { PlayerState } from './playerstate';
const $ = (id: string) => document.getElementById(id)!;
const cache = new Map<string, string>();
// n'écrit dans le DOM que si la valeur change (fluidité mobile)
function set(id: string, key: 'textContent' | 'width' | 'className' | 'max', v: string) {
  if (cache.get(id + key) === v) return; cache.set(id + key, v);
  if (key === 'width') $(id).style.width = v; else if (key === 'max') $(id).dataset.max = v; else $(id)[key] = v;
}
export type DeathInfo = { state: PlayerState; timer: number; killer: string; score: number; kills: number; deaths: number; max: number; final: boolean };
export class HealthHUD {
  constructor(onRespawn: () => void) { $('respawn').onclick = onRespawn; }
  vitals(h: Health, a: Armor, protectedNow: boolean) {
    set('hpv', 'textContent', `${Math.ceil(h.hp)}`); set('hpv', 'max', `${h.max}`); set('hpb', 'width', `${h.ratio * 100}%`);
    set('arv', 'textContent', `${Math.ceil(a.value)}`); set('arv', 'max', `${a.max}`); set('arb', 'width', `${a.value / a.max * 100}%`);
    set('vit', 'className', `p${h.ratio <= .3 ? ' low' : ''}${protectedNow ? ' safe' : ''}`);
  }
  death(d: DeathInfo) {
    const dead = d.state === 'DEAD' || d.state === 'RESPAWNING', ready = d.state === 'DEAD' && d.timer <= 0 && !d.final;
    document.body.classList.toggle('dead', dead);
    set('death', 'className', d.state === 'RESPAWNING' ? 'show fading' : dead ? 'show' : '');
    if (!dead) return;
    set('killer', 'textContent', `Neutralisé par ${d.killer}`);
    set('count', 'textContent', d.final ? 'Plus de vies' : d.state === 'RESPAWNING' ? 'Retour au combat…' : ready ? 'Prêt' : `Réapparition dans ${Math.ceil(d.timer)} s`);
    set('dscore', 'textContent', `${d.score}`); set('dkills', 'textContent', `${d.kills}`); set('ddeaths', 'textContent', Number.isFinite(d.max) ? `${d.deaths}/${d.max}` : `${d.deaths}`);
    const b = $('respawn') as HTMLButtonElement; if (b.disabled === ready) b.disabled = !ready;
  }
}
