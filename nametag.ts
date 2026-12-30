// Étiquette au-dessus d'un soldat : titre choisi avec son emblème (grade ou exploit), pseudo.
import * as THREE from 'three';
import { tagText, Tag } from './progression';
import { TIERS } from './titles';
import { emblem } from './badges';

const W = 400, H = 72, badges = new Map<string, HTMLImageElement>();
function badge(tag: Tag) {
  const svg = emblem(tag, 96);
  let img = badges.get(svg);
  if (!img) { img = new Image(); img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; badges.set(svg, img); }
  return img;
}
export function drawTag(canvas: HTMLCanvasElement, tag: Tag, name: string, onLoad?: () => void) {
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d')!, img = badge(tag), title = tagText(tag).toUpperCase();
  const paint = () => {
    c.clearRect(0, 0, W, H); c.textBaseline = 'middle'; c.textAlign = 'left'; c.lineWidth = 4; c.strokeStyle = '#000c'; c.lineJoin = 'round';
    c.font = '700 24px "Saira Condensed", sans-serif';
    const top = title ? c.measureText(title).width : 0; c.font = '600 22px Barlow, sans-serif';
    const text = Math.min(W - 70, Math.max(top, c.measureText(name).width)), x = (W - text - 58) / 2;
    c.drawImage(img, x, 10, 48, 52);
    if (title) { c.font = '700 24px "Saira Condensed", sans-serif'; c.fillStyle = tag.title !== 'rank' && tag.tier ? TIERS[tag.tier - 1].color : '#e8c766'; c.strokeText(title, x + 58, 23, text); c.fillText(title, x + 58, 23, text); }
    c.font = '600 22px Barlow, sans-serif'; c.fillStyle = '#fff'; c.strokeText(name, x + 58, title ? 51 : 36, text); c.fillText(name, x + 58, title ? 51 : 36, text);
  };
  if (img.complete) paint(); else img.addEventListener('load', () => { paint(); onLoad?.(); }, { once: true });
}
// sprite 3D : taille à l'écran bornée, masqué trop près ou trop loin, caché par les murs
export function createNametag(scene: THREE.Scene) {
  const canvas = document.createElement('canvas'), tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sprite.raycast = () => {}; sprite.visible = false; sprite.center.set(.5, 0); scene.add(sprite); // ancré par le bas : ne recouvre jamais le repère
  let key = '';
  return {
    sprite,
    set(tag: Tag, name: string) {
      const k = `${tag.rank}|${tag.title}|${tag.tier}|${name}`; if (k === key) return; key = k;
      drawTag(canvas, tag, name, () => tex.needsUpdate = true); tex.needsUpdate = true;
    },
    // eye : caméra ; max : distance au-delà de laquelle l'étiquette disparaît
    place(x: number, y: number, z: number, eye: THREE.Vector3, max: number, size = 1) {
      sprite.position.set(x, y, z); const d = eye.distanceTo(sprite.position);
      sprite.visible = d > 1.6 && d < max;
      const h = Math.max(.42, Math.min(d, 22) * .12) * size; sprite.scale.set(h * W / H, h, 1);
      (sprite.material as THREE.SpriteMaterial).opacity = Math.min(1, (max - d) / 6);
    },
    hide() { sprite.visible = false; },
    dispose() { sprite.removeFromParent(); tex.dispose(); sprite.material.dispose(); },
  };
}
