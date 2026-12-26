// DamageFeedback : direction des dégâts, bords rouges, secousse légère et son (présentation seule)
import type { Point } from './damage';
type Sound = (freq: number, duration?: number) => void;
export class DamageFeedback {
  roll = 0; // inclinaison de caméra à appliquer, en radians
  private red = 0;
  private marks: { el: HTMLElement; t: number; x: number; z: number }[] = [];
  private hurt = document.getElementById('hurt')!;
  constructor(private sound: Sound) {
    for (let i = 0; i < 4; i++) { const el = document.createElement('div'); el.className = 'dir'; document.getElementById('dmg')!.append(el); this.marks.push({ el, t: 0, x: 0, z: 0 }); }
  }
  hit(from: Point, health: number, armor: number) {
    this.red = Math.min(1, Math.max(this.red, .35 + health / 40));
    this.roll = (Math.random() < .5 ? -1 : 1) * Math.min(.035, .012 + health / 1000);
    // réutilise le repère d'une même source, sinon le plus ancien
    const m = this.marks.find(o => o.t > 0 && Math.hypot(o.x - from.x, o.z - from.z) < 3) ?? this.marks.reduce((a, b) => (b.t < a.t ? b : a));
    m.x = from.x; m.z = from.z; m.t = 1.2;
    this.sound(health > 0 ? 110 : 80, .18); if (armor > 0) this.sound(650, .05);
  }
  update(dt: number, x: number, z: number, yaw: number) {
    this.red = Math.max(0, this.red - dt * 1.8); this.roll *= Math.max(0, 1 - dt * 9);
    this.hurt.style.opacity = this.red.toFixed(2);
    for (const m of this.marks) {
      m.t = Math.max(0, m.t - dt); m.el.style.opacity = Math.min(1, m.t * 2).toFixed(2);
      if (m.t <= 0) continue;
      const dx = m.x - x, dz = m.z - z; // angle de la source par rapport au regard
      const a = Math.atan2(dx * Math.cos(yaw) - dz * Math.sin(yaw), -dx * Math.sin(yaw) - dz * Math.cos(yaw));
      m.el.style.transform = `rotate(${a.toFixed(3)}rad)`;
    }
  }
  reset() { this.red = this.roll = 0; this.hurt.style.opacity = '0'; for (const m of this.marks) { m.t = 0; m.el.style.opacity = '0'; } }
}
