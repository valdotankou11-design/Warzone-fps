import { lit } from './matter';
// Écran d'équipement : les vraies armes 3D du jeu, rendues par le moteur, avec leurs statistiques
import * as THREE from 'three';
import { buildGun } from './gunmodels';
import { weapons, PLAYER, BASE_WEAPONS, CARRY_SLOTS, Weapon } from './config';
import { crate } from './weaponcrate';
import { mastery, MASTERY_MAX, BONUS_PER_LEVEL } from './mastery';
import { icon } from './icons';
import { toast } from './kit';

const KEY = 'wz-arme';
const KIND: Record<Weapon['cat'], string> = { assault: 'Fusil d’assaut', smg: 'Pistolet-mitrailleur', pistol: 'Pistolet', sniper: 'Fusil de précision', shotgun: 'Fusil à pompe', lmg: 'Mitrailleuse légère' };
const ABOUT = ['Automatique et polyvalent : tir continu tant que la détente est tenue.', 'Léger, au coup par coup, rechargement le plus court.',
  'Tir unique très puissant avec lunette, pour les longues distances.', 'Huit plombs par tir : redoutable de près, inefficace au loin.',
  'Cadence élevée et recul maîtrisé, moins puissant par balle que l’AK-47.', 'Très rapide et très mobile, à réserver au combat rapproché.',
  'Semi-automatique avec lunette : deux impacts au lieu d’un seul, mais bien plus vite.', 'Semi-automatique : tire vite, chaque gerbe étant moins puissante que la pompe.',
  '100 cartouches sans recharger, au prix d’un long rechargement et d’une marche lourde.', 'Pistolet de gros calibre : deux balles au corps, fort recul, sept coups.'];
export const startWeapon = () => { try { const n = Number(localStorage.getItem(KEY)); return Number.isInteger(n) && n >= 0 && n < BASE_WEAPONS ? n : 0; } catch { return 0; } };

export function buildLoadout(page: HTMLElement, renderer: THREE.WebGLRenderer, equip: (n: number) => void) {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xeaf2ff, 0x6a6048, 1.8)); lit(scene, 1);
  const sun = new THREE.DirectionalLight(0xffe2b0, 2.2); sun.position.set(2, 3, 2); scene.add(sun);
  const cam = new THREE.PerspectiveCamera(30, 2, .05, 20);
  const models = weapons.map((_, i) => { const g = buildGun(i).group, pivot = new THREE.Group(); const k = weapons[i].like; g.position.z = [.16, .065, .27, .18][k]; g.position.y = [.04, -.02, -.01, .0][k]; pivot.add(g); pivot.visible = false; scene.add(pivot); return pivot; });
  const dist = [1.65, .75, 2.15, 1.7, 1.55, 1.15, 2.25, 1.65, 2, .88];
  // fond : la caisse de l'arme, avec l'ombre de sa silhouette exacte portée sur les planches
  const back = document.createElement('canvas'), ink = document.createElement('canvas');
  const white = new THREE.Color(0xffffff), black = new THREE.MeshBasicMaterial({ color: 0, toneMapped: false });
  const woods = new Map<string, HTMLCanvasElement>();
  let texture: THREE.CanvasTexture | null = null;
  function dress(i: number, w: number, h: number, named: boolean) {
    const c = renderer.domElement, k = Math.min(1, 1280 / c.width), W = Math.round(c.width * k), H = Math.round(c.height * k);
    const cw = Math.round(w * k), ch = Math.round(h * k), cx = Math.round((W - cw) / 2), cy = Math.round((H - ch) / 2);
    scene.background = white; scene.overrideMaterial = black; renderer.render(scene, cam); scene.overrideMaterial = null;
    ink.width = W; ink.height = H; ink.getContext('2d')!.drawImage(c, 0, 0, W, H);
    const key = `${named ? i : ''}:${cw}x${ch}`;
    let wood = woods.get(key); if (!wood) { if (woods.size > 40) woods.clear(); wood = crate(cw, ch, named ? weapons[i].name : undefined, weapons[i].ammo); woods.set(key, wood); }
    if (back.width !== W || back.height !== H) { back.width = W; back.height = H; texture?.dispose(); texture = null; }
    const x = back.getContext('2d')!;
    x.fillStyle = '#14170f'; x.fillRect(0, 0, W, H); x.drawImage(wood, cx, cy);
    x.globalCompositeOperation = 'multiply'; x.globalAlpha = .6; x.filter = `blur(${Math.max(2, cw / 180)}px)`;
    x.drawImage(ink, cw * .01, ch * .045);
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.filter = 'none';
    if (!texture) { texture = new THREE.CanvasTexture(back); texture.colorSpace = THREE.SRGBColorSpace; }
    texture.needsUpdate = true; scene.background = texture;
  }
  // une image par rendu : la boucle principale reprend la main à l'image suivante
  // ratio : largeur / hauteur de la zone à remplir ; la longueur de l'arme y garde toujours la même place
  const shot = (i: number, yaw: number, ratio = 2, named = true) => {
    const c = renderer.domElement; cam.aspect = c.width / c.height; cam.updateProjectionMatrix();
    const w = Math.min(c.width, c.height * ratio), h = w / ratio;
    const wide = 1.07 * dist[i] * Math.max(1, .42 * ratio); // largeur visible voulue dans l'image recadrée
    const d = wide / (2 * Math.tan(cam.fov * Math.PI / 360) * w / c.height);
    models.forEach((m, n) => { m.visible = n === i; }); models[i].rotation.y = yaw;
    cam.position.set(0, d * .12, d); cam.lookAt(0, -.08 * wide / ratio, 0); // cadrage un peu haut : le nom de l’arme occupe le bas
    dress(i, w, h, named);
    renderer.render(scene, cam);
    const out = document.createElement('canvas'); out.width = 640; out.height = Math.round(640 / ratio);
    out.getContext('2d')!.drawImage(c, (c.width - w) / 2, (c.height - h) / 2, w, h, 0, 0, out.width, out.height);
    return out.toDataURL('image/jpeg', .9);
  };
  const box = document.createElement('div'); box.className = 'loadout'; page.append(box);
  let sel = startWeapon(), yaw = -1.25, group = 'all';
  const max = (f: (w: Weapon) => number) => Math.max(...weapons.map(f));
  const num = (v: number) => v.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
  // toutes les valeurs affichées sont celles que le moteur de jeu utilise
  const bars: [string, (w: Weapon) => number, (w: Weapon) => string][] = [
    ['Dégâts', w => w.dmg * w.pellets, w => { const b = mastery.bonus(w.name); return `${w.dmg}${w.pellets > 1 ? ` × ${w.pellets}` : ''}${b ? ` → ${num(w.dmg * (1 + b))}` : ''}`; }],
    ['Cadence', w => 1 / w.rate, w => `${Math.round(60 / w.rate)}/min`], ['Portée', w => w.range, w => `${w.range} m`],
    ['Précision', w => 1 - w.spread * 10, w => w.spread <= .005 ? 'Très haute' : w.spread <= .015 ? 'Haute' : w.spread <= .03 ? 'Moyenne' : 'Faible'],
    ['Recul', w => w.recoil, w => num(w.recoil * 1000)], ['Contrôle', w => w.control, w => `${Math.round(w.control * 100)} %`],
    ['Mobilité', w => w.mobility, w => `${Math.round(w.mobility * 100)} %`], ['Tête', w => w.head, w => `× ${num(w.head)}`],
    ['Chargeur', w => w.mag, w => `${w.mag} + ${w.res}`], ['Rechargement', w => 1 / w.rel, w => `${num(w.rel)} s`],
  ];
  const thumbs = weapons.map((_, i) => shot(i, -Math.PI / 2 + .25, 2, false));
  const GROUPS: [string, string, (w: Weapon) => boolean][] = [['all', 'Toutes', () => true], ['base', 'De départ', w => weapons.indexOf(w) < BASE_WEAPONS], ['field', 'Sur le terrain', w => weapons.indexOf(w) >= BASE_WEAPONS]];
  // le modèle est redessiné au format exact de sa zone (et à chaque changement de taille)
  let zone = 2;
  const redraw = () => { const img = box.querySelector<HTMLImageElement>('figure img'); if (img) img.src = shot(sel, yaw, zone); };
  const watcher = new ResizeObserver(([e]) => {
    const { width, height } = e.contentRect; if (!width || !height) return;
    const next = width / height; if (Math.abs(next - zone) > .03) { zone = next; redraw(); }
  });
  function draw() {
    const scrolled = box.querySelector('.slots')?.scrollLeft ?? 0, down = box.scrollTop;
    const w = weapons[sel], on = startWeapon(), base = sel < BASE_WEAPONS, p = mastery.progress(w.name);
    const shows = (x: Weapon) => GROUPS.find(g => g[0] === group)![2](x);
    box.innerHTML = `<div class="tabs" role="tablist">${GROUPS.map(([id, t]) => `<button type="button" role="tab" data-g="${id}" aria-selected="${id === group}">${t}</button>`).join('')}</div>
      <figure><img alt="Modèle 3D : ${w.name}" draggable="false"><figcaption>${w.name}<small>${KIND[w.cat]} · ${w.ammo} · ${w.auto ? 'Automatique' : 'Coup par coup'} · glissez pour tourner</small></figcaption></figure>
      <div class="info"><div class="mastery"><b>Maîtrise ${p.level} / ${MASTERY_MAX}</b><i><em style="width:${p.ratio * 100}%"></em></i><small>${p.next === null ? 'Niveau maximal' : `${num(p.xp - p.from)} / ${num(p.next - p.from)} vers le niveau ${p.level + 1}`} · ${mastery.kills(w.name)} éliminations · bonus de dégâts +${num(p.level * BONUS_PER_LEVEL * 100)} % (solo et campagne)</small></div>
      <div>${bars.map(([label, v, text]) => `<div class="stat"><span>${label}</span><i><b style="width:${Math.round(v(w) / max(v) * 100)}%"></b></i><span>${text(w)}</span></div>`).join('')}</div>
      ${base ? `<button type="button" class="equip">${on === sel ? 'Arme en main au départ' : 'Prendre en main au départ'}</button>` : '<p class="where">À trouver sur le terrain : bâtiments, dépôts et postes. Elle est perdue à la mort.</p>'}</div>
      <div class="slots">${weapons.map((x, i) => `<button type="button" data-i="${i}" class="${i === sel ? 'sel' : ''}" ${shows(x) ? '' : 'hidden'}><img alt="" src="${thumbs[i]}"><b>${x.name}</b><small>${i >= BASE_WEAPONS ? 'Terrain' : on === i ? 'En main' : 'De départ'} · M${mastery.level(x.name)}</small></button>`).join('')}</div>
      <p class="desc">${ABOUT[sel]}</p>
      <div class="kit"><span>${icon('gun0')}${CARRY_SLOTS} armes portées, +1 avec le sac d’assaut ou de raid</span><span>${icon('nade')}Grenades : 2 au départ</span><span>${icon('shield')}Armure : ${PLAYER.startArmor} / ${PLAYER.maxArmor}</span><span>${icon('heal')}Trousses à ramasser sur le terrain</span></div>
      <div class="missing"><span class="chip">${icon('lock')}Accessoires d’arme : indisponibles</span></div>`;
    box.querySelectorAll<HTMLButtonElement>('[data-g]').forEach(b => b.onclick = () => { group = b.dataset.g!; if (!shows(weapons[sel])) sel = weapons.findIndex(shows); draw(); });
    const img = box.querySelector('figure img') as HTMLImageElement; redraw();
    watcher.disconnect(); watcher.observe(img.parentElement!);
    // rangée des armes : défilement gardé d'un choix à l'autre, molette sur PC
    const row = box.querySelector<HTMLElement>('.slots')!, chosen = row.querySelector<HTMLElement>('.sel')!;
    box.scrollTop = down; row.scrollLeft = scrolled;
    const reveal = () => { const a = chosen.getBoundingClientRect(), b = row.getBoundingClientRect(); if (!b.width) return; if (a.left < b.left) row.scrollLeft -= b.left - a.left + 8; else if (a.right > b.right) row.scrollLeft += a.right - b.right + 8; };
    reveal();
    row.addEventListener('wheel', e => { if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || row.scrollWidth <= row.clientWidth) return; e.preventDefault(); row.scrollLeft += e.deltaY; }, { passive: false });
    let x: number | null = null;
    img.onpointerdown = e => { x = e.clientX; img.setPointerCapture(e.pointerId); };
    img.onpointermove = e => { if (x === null) return; yaw += (e.clientX - x) * .012; x = e.clientX; redraw(); };
    img.onpointerup = img.onpointercancel = () => x = null;
    row.querySelectorAll<HTMLButtonElement>('button').forEach((b, i) => b.onclick = () => { sel = i; yaw = -1.25; draw(); });
    const equipButton = box.querySelector<HTMLButtonElement>('.equip');
    if (equipButton) equipButton.onclick = () => { try { localStorage.setItem(KEY, `${sel}`); toast(`${weapons[sel].name} sera en main au départ.`, 'ok'); } catch { toast('Impossible d’enregistrer le choix sur cet appareil.', 'bad'); } equip(sel); draw(); };
  }
  draw();
  // le pochoir utilise la police du jeu : on le repeint dès qu'elle est chargée
  document.fonts?.load('900 40px "Saira Condensed"').then(() => { woods.clear(); redraw(); }).catch(() => {});
}
