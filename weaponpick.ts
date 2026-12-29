// Choix de l'arme à remplacer : la partie continue pendant qu'on décide
import './weaponpick.css';
import { el } from './kit';
import { weapons } from './config';
import type { Arsenal } from './arsenal';
import type { Ground } from './weaponstock';

export function createWeaponPick(guns: Arsenal, replace: (item: Ground, id: number) => void, touch: boolean) {
  const box = el('div'); box.id = 'wpick'; box.hidden = true; document.body.append(box);
  let item: Ground | null = null;
  const close = () => { item = null; box.hidden = true; };
  const pick = (slot: number) => { const id = guns.carried[slot], it = item; if (it && id !== undefined) { close(); replace(it, id); } };
  return {
    get item() { return item; }, close, pick,
    open(i: Ground) {
      item = i; box.hidden = false;
      const head = el('p', '', `Emplacements pleins (${guns.carried.length}/${guns.slots}). Remplacer quelle arme par ${weapons[i.id].name} ?`), list = el('div', 'list');
      guns.carried.forEach((id, n) => {
        const b = el('button'); b.type = 'button'; b.dataset.slot = `${n}`;
        b.append(el('b', '', `${touch ? '' : `[${n + 1}] `}${weapons[id].name}`), el('small', '', `${guns.ammo[id]} + ${guns.res[id]} · REMPLACER`));
        b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); pick(n); }; list.append(b);
      });
      const no = el('button', 'cancel', touch ? 'Annuler' : 'Annuler [E]'); no.type = 'button'; no.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); close(); };
      box.replaceChildren(head, list, no);
    },
  };
}
