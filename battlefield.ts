// Le terrain de la partie : réserve de soldats, installations, repère d'objectif
import * as THREE from 'three';
import { scene, box, shape, G, solids, boxes } from './world';
import { Enemy, resetWorld } from './enemy';
import { Health } from './health';
import { applyDamage, Damageable } from './damage';
import type { EventManager } from './events';
import type { Unit } from './objectives';

export class Installation implements Damageable {
  health: Health; g = new THREE.Group(); private base: THREE.Mesh; private bounds = new THREE.Box3(); private solid = false;
  constructor(public id: string, public name: string, public x: number, public z: number, hp: number, public hostile: boolean, private events: EventManager) {
    this.health = new Health(hp);
    const part = (dx: number, dz: number, w: number, h: number, d: number, c: number, y = 0) => { const m = box(x + dx, z + dz, w, h, d, c, y, false, this.g); m.userData.target = this; return m; };
    if (hostile) { // antenne radio
      this.base = part(0, 0, 1.8, 1.4, 1.8, 0x56633a);
      part(0, 0, .25, 6, .25, 0x4b4f52, 1.4); part(0, 0, 2.2, .12, .12, 0x4b4f52, 5.5); part(0, 0, .12, .12, 1.6, 0x4b4f52, 4.6);
      part(0, .35, 1.3, 1.3, .15, 0xd8d8d0, 3); part(0, 0, .3, .3, .3, 0xc92f2f, 7.4);
    } else { // poste de transmission allié
      this.base = part(0, 0, 1.6, 1.2, 1.2, 0x3d5a78);
      part(-.5, 0, .1, 3.2, .1, 0x4b4f52, 1.2); part(-.05, 0, .8, .5, .06, 0x2f62a8, 3.7); part(.4, 0, .5, .4, .5, 0x222a33, 1.2);
    }
    scene.add(this.g); this.base.updateMatrixWorld(); this.bounds.setFromObject(this.base); this.show(false);
  }
  vulnerable() { return this.g.visible; }
  onDamage() {
    if (this.hostile) this.events.emit('installation-attacked', { id: this.id, hostile: true });
    if (this.health.dead) { this.g.rotation.z = 0; this.g.children.forEach((c, i) => { if (i) c.visible = false; }); if (this.hostile) this.events.emit('installation-destroyed', { id: this.id, hostile: true }); }
  }
  // active ou retire l'installation, collision comprise
  show(on: boolean) {
    this.health.reset(); this.g.visible = on; this.g.children.forEach(c => c.visible = true);
    if (on === this.solid) return; this.solid = on;
    if (on) { solids.push(this.base); boxes.push(this.bounds); }
    else { const i = solids.indexOf(this.base); if (i >= 0) solids.splice(i, 1); const j = boxes.indexOf(this.bounds); if (j >= 0) boxes.splice(j, 1); }
  }
}

export class Battlefield {
  enemies = Array.from({ length: 20 }, (_, i) => new Enemy(i));
  installations: Installation[];
  private marker = new THREE.Group();
  constructor(events: EventManager) {
    this.installations = [new Installation('post', 'Poste de transmission', -12, 8, 100, false, events), new Installation('antenna', 'Antenne ennemie', 27, -8, 500, true, events)];
    const glow = new THREE.MeshBasicMaterial({ color: 0xffc414, transparent: true, opacity: .22, depthWrite: false });
    for (const [w, h] of [[1, .08], [.03, 14]]) shape(G.cyl, 0, 0, h / 2, 0, w, h, w, this.marker).material = glow;
    this.marker.children.forEach(c => (c as THREE.Mesh).raycast = () => {});
    scene.add(this.marker); this.marker.visible = false;
  }
  installation(id: string) { return this.installations.find(i => i.id === id)!; }
  get active() { return this.enemies.filter(e => e.active); }
  spawn(u: Unit) {
    const idle = this.enemies.filter(e => !e.active), e = idle.find(e => e.type === u.kind) ?? idle[0];
    if (!e || this.active.length >= 12) return false;
    e.deploy(u); return true;
  }
  // nouvelle partie : ids = installations présentes dans la mission
  load(ids: string[]) {
    for (const e of this.enemies) e.retire();
    for (const i of this.installations) i.show(ids.includes(i.id));
    resetWorld(); this.mark();
  }
  mark(at?: { x: number; z: number }, r = 1) {
    this.marker.visible = !!at; if (!at) return;
    this.marker.position.set(at.x, 0, at.z);
    const [ring, beam] = this.marker.children; ring.scale.x = ring.scale.z = r; beam.scale.x = beam.scale.z = .25;
  }
  blast(x: number, z: number, amount: number, weapon: string) { // grenades sur les cibles hostiles
    for (const i of this.installations) if (i.hostile && Math.hypot(i.x - x, i.z - z) < 6) applyDamage({ source: { name: 'Vous', weapon }, target: i, amount, type: 'grenade', point: { x, y: 0, z } });
  }
}
