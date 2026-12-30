// Affiche les installations du mode en cours, leur état de contrôle et l'introduction de partie
import * as THREE from 'three';
import { scene, box, solids, boxes } from './world';
import { merge, solid, Part } from './parts';
import { resetWorld } from './enemy';
import { LAYOUTS, SITES, Place } from './sitedata';

const COLORS = [0x2f8cff, 0xff3b30], NEUTRAL = 0xd8d8d0;
type Live = { g: THREE.Group; walls: THREE.Mesh[]; bounds: THREE.Box3[]; flag?: THREE.Mesh; panel?: THREE.MeshBasicMaterial; tag?: THREE.SpriteMaterial };
const cache = new Map<string, Live>();
let active: Live[] = [];
function letter(l: string) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d')!;
  k.fillStyle = '#fff'; k.beginPath(); k.moveTo(32, 2); k.lineTo(62, 32); k.lineTo(32, 62); k.lineTo(2, 32); k.fill();
  k.fillStyle = '#111'; k.font = '900 30px sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(l, 32, 34);
  return new THREE.CanvasTexture(c);
}
function build(p: Place): Live {
  const key = p.id + p.x; let s = cache.get(key); if (s) return s;
  const spec = SITES[p.id], g = new THREE.Group(); scene.add(g);
  const mesh = new THREE.Mesh(merge(spec.parts.map(q => [q[0], q[1], q[2] + p.x, q[3], q[4] + p.z, ...q.slice(5)] as unknown as Part)), solid);
  mesh.castShadow = mesh.receiveShadow = true; g.add(mesh);
  const walls = spec.walls.map(([x, z, w, h, d]) => { const m = box(p.x + x, p.z + z, w, h, d, 0, 0, false, g); m.visible = false; m.userData.hidden = true; m.updateMatrixWorld(); return m; });
  s = { g, walls, bounds: walls.map(m => new THREE.Box3().setFromObject(m)) };
  if (p.letter) {
    box(p.x + 2, p.z + 2, .12, 5, .12, 0x4b4f52, 0, false, g);
    s.panel = new THREE.MeshBasicMaterial({ color: NEUTRAL, side: THREE.DoubleSide });
    s.flag = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1), s.panel); s.flag.position.set(p.x + 2.95, 4.4, p.z + 2); s.flag.raycast = () => {}; g.add(s.flag);
    s.tag = new THREE.SpriteMaterial({ map: letter(p.letter), depthTest: false, sizeAttenuation: false });
    const tag = new THREE.Sprite(s.tag); tag.position.set(p.x, 7.5, p.z); tag.scale.setScalar(.06); tag.raycast = () => {}; g.add(tag);
  }
  cache.set(key, s); return s;
}
export const sites = {
  // nom = mode de combat ou identifiant de mission ; à appeler après le choix de la map
  show(name: string) {
    for (const s of active) { s.g.visible = false; for (const m of s.walls) { const i = solids.indexOf(m); if (i >= 0) solids.splice(i, 1); } for (const b of s.bounds) { const i = boxes.indexOf(b); if (i >= 0) boxes.splice(i, 1); } }
    active = (LAYOUTS[name] ?? []).map(build);
    for (const s of active) { s.g.visible = true; solids.push(...s.walls); boxes.push(...s.bounds); }
    resetWorld();
  },
  // drapeaux et repères : couleur du camp, hissage selon la capture, clignotement si contesté
  update(t: number, zones?: { owner: number; gauge: number; contested: boolean; side: number }[], phase?: number) {
    active.forEach((s, i) => {
      if (!s.flag || !s.panel || !s.tag) return;
      const z = zones?.[i]; let color = NEUTRAL, height = 1, busy = false;
      if (z) { busy = z.contested || (z.gauge > 0 && z.gauge < 1); color = z.owner >= 0 ? COLORS[z.owner] : z.side >= 0 && z.gauge > 0 ? COLORS[z.side] : NEUTRAL; height = z.owner >= 0 ? 1 : z.gauge; }
      else if (phase !== undefined) { color = i < phase ? COLORS[0] : COLORS[1]; busy = i === phase; }
      if (busy && Math.sin(t * 7) > 0) color = 0xffc414;
      s.panel.color.setHex(color); s.tag.color.setHex(color);
      s.flag.position.y = 1.4 + 3 * height; s.flag.rotation.y = Math.sin(t * 3 + i) * .22;
    });
  },
  intro(title: string, line: string, goal: string) {
    // identifiant propre : « intro » est celui de la cinématique de lancement, dont le style plein écran étirait ce bandeau
    document.getElementById('matchintro')?.remove();
    const d = document.createElement('div'); d.id = 'matchintro';
    d.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);width:min(520px,62vw);top:20%;z-index:3;pointer-events:none;text-align:center;color:#fff;padding:6px 14px;line-height:1.25;background:linear-gradient(90deg,transparent,#0c100cd9 15%,#0c100cd9 85%,transparent)';
    for (const [text, font] of [[title, '800 clamp(18px,6vh,28px) "Saira Condensed",sans-serif'], [line, '600 12px Barlow,sans-serif'], [goal, '400 12px Barlow,sans-serif']]) { const e = d.appendChild(document.createElement('div')); e.textContent = text; e.style.font = font; }
    document.body.append(d); d.animate([{ opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: 1, offset: .85 }, { opacity: 0 }], { duration: 4000, fill: 'forwards' }).onfinish = () => d.remove();
  },
};
