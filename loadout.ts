// Écran d'équipement : les vraies armes 3D du jeu, rendues par le moteur, avec leurs statistiques
import * as THREE from 'three';
import { buildGun } from './gunmodels';
import { weapons, PLAYER } from './config';
import { icon } from './icons';
import { toast } from './kit';

const KIND = ['Principale · fusil d’assaut', 'Secondaire · arme de poing', 'Principale · fusil de précision', 'Principale · fusil à pompe'];
const KEY = 'wz-arme';
const ABOUT = ['Automatique et polyvalent : tir continu tant que la détente est tenue.', 'Léger, au coup par coup, rechargement le plus court.',
  'Tir unique très puissant avec lunette, pour les longues distances.', 'Huit plombs par tir : redoutable de près, inefficace au loin.'];
const GROUP = ['primary', 'secondary', 'primary', 'primary'];
export const startWeapon = () => { try { const n = Number(localStorage.getItem(KEY)); return Number.isInteger(n) && n >= 0 && n < weapons.length ? n : 0; } catch { return 0; } };

export function buildLoadout(page: HTMLElement, renderer: THREE.WebGLRenderer, equip: (n: number) => void) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x141a12);
  scene.add(new THREE.HemisphereLight(0xeaf2ff, 0x40382a, 1.8));
  const sun = new THREE.DirectionalLight(0xffe2b0, 2.2); sun.position.set(2, 3, 2); scene.add(sun);
  const cam = new THREE.PerspectiveCamera(30, 2, .05, 20);
  const models = weapons.map((_, i) => { const g = buildGun(i).group, pivot = new THREE.Group(); g.position.z = [.16, .065, .27, .18][i]; g.position.y = [.04, -.02, -.01, .0][i]; pivot.add(g); pivot.visible = false; scene.add(pivot); return pivot; });
  const dist = [1.65, .62, 2.15, 1.7];
  // une image par rendu : la boucle principale reprend la main à l'image suivante
  const shot = (i: number, yaw: number) => {
    const c = renderer.domElement; cam.aspect = c.width / c.height; cam.updateProjectionMatrix();
    const d = dist[i] * Math.max(1, 2 / cam.aspect);
    models.forEach((m, n) => { m.visible = n === i; }); models[i].rotation.y = yaw;
    cam.position.set(0, d * .12, d); cam.lookAt(0, 0, 0); renderer.render(scene, cam);
    // recadrage au format 2:1
    const out = document.createElement('canvas'); out.width = 640; out.height = 320;
    const w = Math.min(c.width, c.height * 2), h = w / 2;
    out.getContext('2d')!.drawImage(c, (c.width - w) / 2, (c.height - h) / 2, w, h, 0, 0, 640, 320);
    return out.toDataURL('image/jpeg', .9);
  };
  const box = document.createElement('div'); box.className = 'loadout'; page.querySelectorAll(':scope>:not(.page-head)').forEach(n => n.remove()); page.append(box);
  let sel = startWeapon(), yaw = -1.25, group = 'all';
  const max = (f: (w: typeof weapons[number]) => number) => Math.max(...weapons.map(f));
  const bars: [string, (w: typeof weapons[number]) => number, (w: typeof weapons[number]) => string][] = [
    ['Dégâts', w => w.dmg * w.pellets, w => `${w.dmg}${w.pellets > 1 ? ` × ${w.pellets}` : ''}`], ['Cadence', w => 1 / w.rate, w => `${Math.round(60 / w.rate)}/min`],
    ['Portée', w => w.range, w => `${w.range} m`], ['Précision', w => 1 - w.spread * 10, w => w.spread <= .005 ? 'Très haute' : w.spread <= .015 ? 'Haute' : w.spread <= .03 ? 'Moyenne' : 'Faible'],
    ['Chargeur', w => w.mag, w => `${w.mag} + ${w.res}`], ['Rechargement', w => 1 / w.rel, w => `${w.rel} s`],
  ];
  const thumbs = weapons.map((_, i) => shot(i, -Math.PI / 2 + .25));
  function draw() {
    const w = weapons[sel], on = startWeapon();
    box.innerHTML = `<div class="tabs" role="tablist">${[['all', 'Toutes les armes'], ['primary', 'Principales'], ['secondary', 'Secondaire']].map(([id, t]) => `<button type="button" role="tab" data-g="${id}" aria-selected="${id === group}">${t}</button>`).join('')}</div>
      <figure><img alt="Modèle 3D : ${w.name}" draggable="false"><figcaption>${w.name}<small>${KIND[sel]} · glissez pour tourner</small></figcaption></figure>
      <div><div>${bars.map(([label, v, text]) => `<div class="stat"><span>${label}</span><i><b style="width:${Math.round(v(w) / max(v) * 100)}%"></b></i><span>${text(w)}</span></div>`).join('')}</div>
      <button type="button" class="equip">${on === sel ? 'Arme en main au départ' : 'Prendre en main au départ'}</button></div>
      <div class="slots">${weapons.map((x, i) => `<button type="button" class="${i === sel ? 'sel' : ''}" ${group !== 'all' && GROUP[i] !== group ? 'hidden' : ''}><img alt="" src="${thumbs[i]}"><b>${x.name}</b><small>${on === i ? 'En main' : `Touche ${i + 1}`}</small></button>`).join('')}</div>
      <p class="desc">${ABOUT[sel]}</p>
      <div class="kit"><span>${icon('nade')}Grenades : 2 au départ</span><span>${icon('shield')}Armure : ${PLAYER.startArmor} / ${PLAYER.maxArmor}</span><span>${icon('heal')}Trousses à ramasser sur le terrain</span></div>
      <div class="missing"><span class="chip">${icon('lock')}Accessoires d’arme : indisponibles</span><span class="chip">${icon('lock')}Apparence du soldat : indisponible</span></div>`;
    box.querySelectorAll<HTMLButtonElement>('[data-g]').forEach(b => b.onclick = () => { group = b.dataset.g!; if (group !== 'all' && GROUP[sel] !== group) sel = GROUP.indexOf(group); draw(); });
    const img = box.querySelector('figure img') as HTMLImageElement; img.src = shot(sel, yaw);
    let x: number | null = null;
    img.onpointerdown = e => { x = e.clientX; img.setPointerCapture(e.pointerId); };
    img.onpointermove = e => { if (x === null) return; yaw += (e.clientX - x) * .012; x = e.clientX; img.src = shot(sel, yaw); };
    img.onpointerup = img.onpointercancel = () => x = null;
    box.querySelectorAll<HTMLButtonElement>('.slots button').forEach((b, i) => b.onclick = () => { sel = i; yaw = -1.25; draw(); });
    (box.querySelector('.equip') as HTMLButtonElement).onclick = () => { try { localStorage.setItem(KEY, `${sel}`); toast(`${weapons[sel].name} sera en main au départ.`, 'ok'); } catch { toast('Impossible d’enregistrer le choix sur cet appareil.', 'bad'); } equip(sel); draw(); };
  }
  draw();
}
