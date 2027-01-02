// Directeur des missions 2 à 9 : déroule les étapes décrites dans chapters.ts. Même interface que campaign.ts (mission 1).
import * as THREE from 'three';

import { createCinematic, Shot } from './cinematic';
import { createStoryUi } from './storyui';
import { createChapterSet, Person } from './chapterset';
import { audio, Music, Ambience } from './audio';
import { compoundMap } from './compound';
import { model } from './vehicles';
import { RUNS, ChapterRun, Step, Who, At, runOf } from './chapters';
import type { Line } from './story';
import { EYE } from './config';
import { solids, G } from './world';
import type { Battlefield } from './battlefield';
import type { Kind } from './weather';
import type { EventManager } from './events';
import type { Unit } from './objectives';
import type { Enemy } from './enemy';

const KEY = 'wz-chapter';
type Save = { id: string; step: number; flags: string[]; deaths: number; time: number; choice: string };
export type RunHost = {
  field: Battlefield; events: EventManager;
  player(): { x: number; z: number; yaw: number; alive: boolean };
  look(): { eye: THREE.Vector3; dir: THREE.Vector3; aiming: boolean };
  place(x: number, z: number, yaw: number): void;
  modal(open: boolean): void; feed(text: string): void; toast(text: string): void; end(won: boolean): void;
  weather(kind: Kind, hour?: number): void;
  hurt(damage: number, from: { x: number; y: number; z: number }, name: string): void;
};
const PLACE_MAP = { base: () => 0, desert: () => 1, industrie: () => 2, foret: () => 3, station: compoundMap };
const NAMES: Record<Who, string> = { mbarga: 'Mbarga', lenz: 'Lenz', calder: 'Calder', ingenieur1: 'les ingénieurs', ingenieur2: 'les ingénieurs', civil1: 'un employé', civil2: 'un employé', civil3: 'un employé' };

export function createChapters(host: RunHost, done: { list(): string[]; add(id: string): void }) {
  const set = createChapterSet(), cinema = createCinematic(), ui = createStoryUi(open => host.modal(open));
  const store = typeof localStorage !== 'undefined' ? localStorage : null;
  let run: ChapterRun = RUNS[0], active = false, index = 0, clock = 0;
  let save: Save = { id: '', step: 0, flags: [], deaths: 0, time: 0, choice: '' };
  const load = (): Save | null => { try { const s = JSON.parse(store?.getItem(KEY) ?? 'null'); return s && runOf(s.id) ? s : null; } catch { return null; } };
  const persist = () => { try { store?.setItem(KEY, JSON.stringify(save)); } catch { host.toast('Progression non enregistrée : stockage indisponible.'); } };
  const forget = () => { try { store?.removeItem(KEY); } catch { /* stockage indisponible */ } };

  // état de l'étape en cours
  let pending: Unit[] = [], left = 0, waveIn = 0, hold = 0, holding = false, progress = 0, seen = 0, ending = false;
  const marked = new Set<string>(), held = new Map<string, number>(), lost = new Map<string, number>();
  const hp = new Map<Who, number>(), waiting = new Set<Who>(), following = new Set<Who>(), trail: At[] = [];
  let armor: { g: THREE.Group; box: THREE.Mesh; hp: number; max: number; to: At; cool: number } | null = null;

  const step = (): Step | undefined => run.steps[index];
  const failed = (id: string) => save.flags.includes(`no:${id}`);
  const fail = (rule: string) => { for (const b of run.bonus) if (b.rule === rule && !failed(b.id)) { save.flags.push(`no:${b.id}`); persist(); host.feed(`Objectif secondaire manqué : ${b.title}`); } };
  const dist = (a: At, b: At) => Math.hypot(a.x - b.x, a.z - b.z);
  const here = (at: At, r: number) => { const p = host.player(); return p.alive && Math.hypot(p.x - at.x, p.z - at.z) < r; };
  const npcAt = (p: Person) => ({ x: p.g.position.x, z: p.g.position.z });

  function alarm() {
    if (save.flags.includes('alarm')) return;
    save.flags.push('alarm'); persist(); audio.play('deny'); host.feed('Alerte : ils vous ont repéré');
    fail('quiet');
    const b = run.bonus.find(b => b.rule === 'quiet-until');
    if (b && b.rule === 'quiet-until' && index < b.step) fail('quiet-until');
    const p = host.player(); pending.push({ kind: 1, x: p.x > 0 ? -30 : 30, z: -28, order: { type: 'attack', x: p.x, z: p.z, r: 6 } }, { kind: 0, x: p.x > 0 ? -28 : 28, z: 24, order: { type: 'attack', x: p.x, z: p.z, r: 6 } });
  }
  function begin(i: number) {
    index = i; save.step = i; persist(); hold = 0; holding = false; progress = 0; held.clear(); lost.clear();
    const s = step()!; left = s.timer ?? 0; waveIn = s.waves ? s.waves.every * .45 : 0;
    if (s.spawn) pending.push(...s.spawn);
    if (s.radio) ui.radio(s.radio);
    if (s.type === 'destroy') spawnArmor(s.from, s.to);
    if (s.type === 'escort') for (const w of s.who) following.add(w);
    if (s.type === 'defend' && s.protect) hp.set(s.protect, 100);
    for (const p of set.props.values()) if (p.def.kind === 'fire' && i >= p.def.from) p.g.visible = true;
    host.events.emit('objective-started', { title: s.goal, first: i === 0 });
  }
  function complete() {
    const s = step()!;
    host.events.emit('objective-completed', { title: s.goal, key: `${run.id}:${index}`, type: 'reach', team: 'alpha' });
    if (index + 1 < run.steps.length) return begin(index + 1);
    finale();
  }
  function finale() {
    ending = true; set.mark(null); ui.reset(); host.field.load([]); pending = [];
    const s = run.steps[run.steps.length - 1], c: At = 'at' in s ? s.at : run.start;
    const lines = [...(save.choice === 'evacuer' ? [{ who: 'Narration', text: 'Calder et ses hommes quittent la vallée avant l’aube.' }] : []), ...run.ending];
    cinema.play(shots(lines, c), () => { active = false; done.add(run.id); forget(); host.end(true); });
  }
  // trois points de vue qui se relaient autour d'un lieu
  const shots = (lines: Line[], c: At): Shot[] => lines.map((l, i) => {
    const a = i * 2.3 + .6, r = i % 2 ? 14 : 20, h = i % 2 ? 6 : 11, x = THREE.MathUtils.clamp(c.x + Math.cos(a) * r, -37, 37), z = THREE.MathUtils.clamp(c.z + Math.sin(a) * r, -37, 37);
    return { time: 3.4 + l.text.length * .045, from: [x, h, z], to: [x + (c.x - x) * .18, h - 1.2, z + (c.z - z) * .18], look: [c.x, 1.4, c.z], who: l.who, text: l.text };
  });

  function spawnArmor(from: At, to: At) {
    const g = new THREE.Group(); set.root.add(g); g.position.set(from.x, 0, from.z);
    const C = 0x4d5540, D = 0x2b2e22;
    model([['box', C, 0, 1.25, 0, 2.5, .9, 4.6], ['box', C, 0, 1.9, -.35, 2.2, .55, 2.9], ['box', C, 0, 2.38, -.5, 1.4, .5, 1.5], ['cyl', D, 0, 2.42, 1.1, .1, 2, .1, Math.PI / 2], ['box', 0x6f93a8, 0, 2, 1.12, 1.6, .22, .04],
      ['box', 0xb3261c, -.8, 1.5, 2.32, .3, .18, .04], ['box', 0xb3261c, .8, 1.5, 2.32, .3, .18, .04], ...[-1.5, 0, 1.5].flatMap(z => [-1.25, 1.25].map((x): [any, number, number, number, number, number, number, number, number, number, number] => ['cyl', 0x141517, x, .65, z, .65, .45, .65, 0, 0, Math.PI / 2]))], 0, 0, 0, g);
    const box = new THREE.Mesh(G.box); box.position.y = 1.4; box.scale.set(2.6, 2.3, 4.7); box.visible = false; g.add(box);
    armor = { g, box, hp: 1200, max: 1200, to, cool: 3 };
    box.userData.shot = (damage: number) => hitArmor(damage * .6);
    g.traverse(o => { o.userData.shot = box.userData.shot; });
    solids.push(box);

  }
  function hitArmor(damage: number) {
    if (!armor || armor.hp <= 0) return;
    armor.hp -= damage;
    if (armor.hp > 0) return;
    const i = solids.indexOf(armor.box); if (i >= 0) solids.splice(i, 1);
    armor.g.rotation.z = .16; armor.g.traverse(o => { if (o instanceof THREE.Mesh && o.visible) o.material = new THREE.MeshBasicMaterial({ color: 0x17120e }); });
    audio.play('door'); host.feed('Blindé détruit');
  }
  function dropArmor() { if (!armor) return; const i = solids.indexOf(armor.box); if (i >= 0) solids.splice(i, 1); armor.g.removeFromParent(); armor = null; }

  // les alliés à pied suivent la trace du joueur : jamais à travers un mur
  function walk(dt: number) {
    const p = host.player();
    if (p.alive && (!trail.length || dist(trail[trail.length - 1], p) > .6)) { trail.push({ x: p.x, z: p.z }); if (trail.length > 600) trail.shift(); }
    let k = 0;
    for (const who of following) {
      const n = set.people.get(who); if (!n) continue;
      n.crouch = waiting.has(who); n.speed = 0;
      const at = npcAt(n), gap = 1.9 + k++ * 1.1;
      if (waiting.has(who) || dist(at, p) <= gap) continue;
      // point le plus récent de la trace qui soit à portée : on y va, sinon on remonte la trace
      let best = -1, bd = Infinity;
      for (let i = 0; i < trail.length; i++) { const d = dist(at, trail[i]); if (d < bd + .3) { bd = d; best = i; } }
      const t = trail[Math.min(trail.length - 1, best + 2)] ?? p, dx = t.x - at.x, dz = t.z - at.z, d = Math.hypot(dx, dz);
      if (d < .05) continue;
      const v = Math.min(dist(at, p) > 8 ? 5.4 : 3.6, d / dt);
      n.g.position.x += dx / d * v * dt; n.g.position.z += dz / d * v * dt; n.g.rotation.y = Math.atan2(dx, dz); n.speed = v;
    }
  }
  function damageNpc(who: Who, amount: number) {
    const v = (hp.get(who) ?? 100) - amount; hp.set(who, v);
    if (v > 0) return;
    const n = set.people.get(who); if (!n || !n.g.visible) return;
    n.g.visible = false; following.delete(who); host.feed(`${NAMES[who]} : hors de combat`);
    if (who.startsWith('ingenieur')) { fail('escorts'); if ([...following].some(w => w.startsWith('ingenieur'))) return; }
    active = false; host.end(false);
  }

  function reset(next: ChapterRun) {
    ui.reset(); cinema.stop(); dropArmor(); set.clear(); run = next; pending = []; marked.clear(); hp.clear(); waiting.clear(); following.clear(); trail.length = 0; clock = 0; seen = 0; ending = false;
  }
  const label = (s: Step) => s.type === 'talk' || s.type === 'use' || s.type === 'choice' ? s.label : null;
  // ce que le bouton d'action propose là où se trouve le joueur
  function offer(): { text: string; act(): void } | null {
    const p = host.player(), s = step(); if (!p.alive || !s || cinema.active || ending) return null;
    if ((s.type === 'talk' || s.type === 'use' || s.type === 'choice') && dist(p, s.at) < 2.8 && !holding) return { text: label(s)!, act: () => {
      if (s.type === 'use') { if (!s.hold) return complete(); holding = true; hold = 0; audio.play('key'); return; }
      if (s.type === 'talk') return cinema.play(shots(s.lines, s.at), () => { for (const w of s.follow ?? []) following.add(w); const bars = set.props.get('cellule'); if (bars) bars.g.visible = false; host.place(p.x, p.z, p.yaw); complete(); });
      ui.choose(s.title, s.text, s.options.map(o => [o.label, () => { save.choice = o.id; persist(); cinema.play(shots(o.lines, s.at), () => { host.place(p.x, p.z, p.yaw); complete(); }); }]));
    } };
    for (const who of following) {
      const n = set.people.get(who)!;
      if (dist(p, npcAt(n)) < 2.6) { const wait = waiting.has(who); return { text: wait ? `Dire à ${NAMES[who]} de suivre` : `Dire à ${NAMES[who]} d’attendre`, act: () => { for (const w of following) wait ? waiting.delete(w) : waiting.add(w); audio.play('radio'); } }; }
    }
    return null;
  }

  function tick(dt: number) {
    const s = step()!, p = host.player();
    if (left > 0) { left -= dt; if (left <= 0) { host.feed('Temps écoulé'); active = false; return host.end(false); } }
    if (s.waves && (waveIn -= dt) <= 0) { waveIn = s.waves.every; pending.push(...s.waves.units); host.feed('Des renforts arrivent'); }
    if (s.type === 'reach') { if (here(s.at, s.r)) complete(); return; }
    if (s.type === 'use' && holding) {
      if (!here(s.at, 3)) { holding = false; host.toast('Restez sur place pour terminer.'); return; }
      hold += dt; progress = Math.min(1, hold / s.hold!);
      if (hold >= s.hold!) { audio.play('terminal'); if (s.done) { const d = set.props.get(s.done); if (d?.def.kind === 'transformer') set.wreck(s.done); else set.color(s.done, 'flag', 0x39d98a); } complete(); }
      return;
    }
    if (s.type === 'mark') {
      const v = host.look(); let aimed: string | null = null;
      if (v.aiming && p.alive) for (const id of s.targets) {
        const a = set.props.get(id)!; if (marked.has(id)) continue;
        const to = new THREE.Vector3(a.def.x, 5.4, a.def.z).sub(v.eye), d = to.length();
        if (d < 75 && v.dir.angleTo(to.normalize()) < .09 && !new THREE.Raycaster(v.eye, to, 0, d - 1.5).intersectObjects(solids, false).length) { aimed = id; break; }
      }
      progress = aimed ? progress + dt / 1.8 : 0;
      if (aimed && progress >= 1) { marked.add(aimed); progress = 0; audio.play('granted'); host.feed(`Antenne marquée ${marked.size}/${s.targets.length}`); }
      if (s.targets.every(t => marked.has(t))) complete();
      return;
    }
    if (s.type === 'escort') {
      if (here(s.at, s.r) && s.who.filter(w => following.has(w)).every(w => dist(npcAt(set.people.get(w)!), s.at) < s.r + 2)) complete();
      return;
    }
    if (s.type === 'take') {
      let all = true;
      for (const z of s.zones) {
        const foes = host.field.active.some(e => !e.dead && Math.hypot(e.x - z.x, e.z - z.z) < 4.5), mine = here(z, 4), had = held.get(z.name) ?? 0;
        if (had >= s.seconds) {
          const t = foes && !mine ? (lost.get(z.name) ?? 0) + dt : 0; lost.set(z.name, t);
          if (t > 8) { held.set(z.name, 0); lost.set(z.name, 0); set.color(z.name, 'flag', 0xff3b30); set.color(z.name, 'ring', 0xff3b30); fail('positions'); host.feed(`Position ${z.name} perdue`); all = false; }
          continue;
        }
        all = false;
        if (mine && !foes) { held.set(z.name, had + dt); set.color(z.name, 'ring', 0xffc414); if (had + dt >= s.seconds) { set.color(z.name, 'flag', 0x2f8cff); set.color(z.name, 'ring', 0x2f8cff); audio.play('objective'); host.feed(`Position ${z.name} tenue`); } }
      }
      if (all) complete();
      return;
    }
    if (s.type === 'defend') {
      if (here(s.at, s.r)) hold += dt;
      progress = Math.min(1, hold / s.seconds);
      if (hold >= s.seconds) complete();
      return;
    }
    if (s.type === 'destroy' && armor) {
      const a = armor;
      if (a.hp <= 0) { complete(); return; }
      const dx = a.to.x - a.g.position.x, dz = a.to.z - a.g.position.z, d = Math.hypot(dx, dz), front = Math.hypot(p.x - a.g.position.x, p.z - a.g.position.z);
      if (d > .3 && front > 5) { a.g.position.x += dx / d * 1.1 * dt; a.g.position.z += dz / d * 1.1 * dt; }
      a.box.updateMatrixWorld();
      if ((a.cool -= dt) <= 0) {
        a.cool = 2.6;
        const from = new THREE.Vector3(a.g.position.x, 2.5, a.g.position.z), v = host.look().eye, dir = v.clone().sub(from), len = dir.length();
        const blockedBy = new THREE.Raycaster(from, dir.normalize(), 0, len - .5).intersectObjects(solids.filter(m => m !== a.box), false).length;
        if (p.alive && len < 38 && !blockedBy) { audio.shot(2, len); if (Math.random() < .65) host.hurt(11, from, 'Blindé'); }
      }
      progress = 1 - Math.max(0, a.hp) / a.max;
    }
  }

  return {
    cinema,
    get active() { return active; },
    get busy() { return active && cinema.active; },
    get id() { return run.id; },
    get stage() { return ending ? 'ending' : `${index}`; },
    get goals() { return run.steps.map(s => s.goal); },
    get bonus() { return run.bonus.map(b => b.title); },
    get saved() { const s = load(); return s && s.id === run.id ? s : null; },
    savedFor(id: string) { return load()?.id === id; },
    select(id: string) { run = runOf(id) ?? RUNS[0]; },
    map: () => PLACE_MAP[run.place](),
    start(resume: boolean) {
      const kept = resume ? load() : null;
      reset(run); active = true;
      save = kept && kept.id === run.id ? kept : { id: run.id, step: 0, flags: [], deaths: 0, time: 0, choice: '' };
      set.build(run.props);
      for (const n of run.npcs) set.person(n.who, n.x, n.z, n.yaw);
      audio.unlock(); host.weather(run.weather, run.hour);
      pending.push(...(run.initial ?? []));
      // reprise : les alliés déjà libérés ou en route réapparaissent près du point de départ de l'étape
      const from = save.step;
      for (let i = 0; i < from; i++) { const s = run.steps[i]; if (s.type === 'talk') for (const w of s.follow ?? []) following.add(w); if (s.type === 'use' && s.done) set.wreck(s.done); if (s.type === 'talk' && s.follow) { const bars = set.props.get('cellule'); if (bars) bars.g.visible = false; } }
      const before = from > 0 ? run.steps[from - 1] : undefined, at = before && 'at' in before ? before.at : run.start;
      host.place(at.x, at.z, run.start.yaw);
      const s = run.steps[from]; if (s?.type === 'escort') for (const w of s.who) following.add(w);
      let k = 0; for (const w of following) { const n = set.people.get(w); if (n && from > 0) n.g.position.set(at.x + 1.2 * ++k, 0, at.z); }
      if (from > 0 || kept) return begin(from);
      const first = run.steps[0], focus: At = first.type === 'mark' ? { x: 0, z: -6 } : first.type === 'take' ? first.zones[1] : 'at' in first ? first.at : { x: 0, z: 0 };
      cinema.play(shots(run.intro, focus), () => { host.place(run.start.x, run.start.z, run.start.yaw); begin(0); });
    },
    stop() { if (!active && !set.props.size && !set.people.size) return; active = false; reset(run); },
    respawnPoint() { const s = run.steps[index - 1]; const at = s && 'at' in s ? s.at : run.start; return { x: at.x, z: at.z, yaw: run.start.yaw }; },
    playerDied() { save.deaths++; holding = false; fail('alive'); persist(); },
    enemyKilled() {},
    // cible que préfère un soldat : l'allié protégé s'il est plus près que le joueur
    prey(e: Enemy) {
      const p = host.player(), s = step(); let who: Who | null = null, best = Math.min(16, p.alive ? Math.hypot(e.x - p.x, e.z - p.z) : 16);
      for (const w of s?.type === 'defend' && s.protect ? [s.protect, ...following] : [...following]) {
        const n = set.people.get(w); if (!n?.g.visible || waiting.has(w)) continue;
        const d = Math.hypot(e.x - n.g.position.x, e.z - n.g.position.z); if (d < best) { best = d; who = w; }
      }
      if (!who) return null;
      const n = set.people.get(who)!;
      return { eye: new THREE.Vector3(n.g.position.x, EYE, n.g.position.z), hurt: (d: number) => damageNpc(who!, d * .3) };
    },
    targets(): THREE.Object3D[] {
      const out: THREE.Object3D[] = [];
      if (armor && armor.hp > 0) out.push(armor.g);
      for (const p of set.people.values()) if (p.who.startsWith('civil') && p.g.visible) { p.g.traverse(o => { o.userData.shot = () => civilHit(p); }); out.push(p.g); }
      return out;
    },
    blast(at: { x: number; z: number }) {
      if (armor && armor.hp > 0 && Math.hypot(at.x - armor.g.position.x, at.z - armor.g.position.z) < 5) hitArmor(420);
      for (const p of set.people.values()) if (p.who.startsWith('civil') && p.g.visible && Math.hypot(at.x - p.g.position.x, at.z - p.g.position.z) < 5) civilHit(p);
    },
    // coup de feu du joueur : l'alerte est donnée dans les missions discrètes
    fired() { if (active && run.stealth && !cinema.active && host.field.active.some(e => !e.dead && Math.hypot(e.x - host.player().x, e.z - host.player().z) < 30)) alarm(); },
    prompt() { return offer()?.text ?? null; },
    interact() { const o = offer(); o?.act(); return !!o; },
    update(dt: number) {
      clock += dt; const p = host.player();
      set.update(dt, clock, p.x, p.z);
      if (cinema.active) { set.mark(null); return cinema.update(dt); }
      if (ending) return;
      save.time += dt; ui.tick(dt);
      pending = pending.filter(u => !host.field.spawn(u));
      for (const b of run.bonus) if (b.rule === 'fast' && save.time > b.seconds) fail('fast');
      // projecteurs : le disque balaie le sol, l'entrée dans la lumière donne l'alerte
      for (const e of set.props.values()) if (e.def.kind === 'searchlight') {
        const a = clock * e.def.turn, x = Math.cos(a) * e.def.r, z = Math.sin(a) * e.def.r, disc = e.g.getObjectByName('spot')!, beam = e.g.getObjectByName('beam')!;
        disc.position.set(x, .05, z); beam.position.set(x / 2, 4.5, z / 2); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-x, 9, -z).normalize()); beam.scale.y = Math.hypot(x, 9, z) / 9;
        if (p.alive && Math.hypot(p.x - e.def.x - x, p.z - e.def.z - z) < 2.5) alarm();
      }
      if (run.stealth) { seen = host.field.active.some(e => !e.dead && e.mind.sees) ? seen + dt : Math.max(0, seen - dt); if (seen > 1) alarm(); }
      walk(dt);
      const s = step(); if (!s) return;
      set.mark(target() ?? null);
      tick(dt);
    },
    view() {
      const s = step(), p = host.player(), t = target();
      const d = t ? `${Math.round(Math.hypot(p.x - t.x, p.z - t.z))} m` : '';
      let prog = d, ratio = run.steps.length ? index / run.steps.length : 0;
      if (s?.type === 'mark') prog = progress ? `Marquage ${Math.round(progress * 100)} %` : `${marked.size}/${s.targets.length} · visez une antenne`;
      if (s?.type === 'use' && holding) prog = `${Math.round(progress * 100)} %`;
      if (s?.type === 'take') prog = s.zones.map(z => `${z.name} ${Math.min(100, Math.round((held.get(z.name) ?? 0) / s.seconds * 100))} %`).join(' · ');
      if (s?.type === 'defend') prog = here(s.at, s.r) ? `${Math.max(0, Math.ceil(s.seconds - hold))} s à tenir${s.protect ? ` · ${NAMES[s.protect]} ${Math.max(0, Math.round(hp.get(s.protect) ?? 100))} %` : ''}` : `Revenez sur la position · ${d}`;
      if (s?.type === 'destroy') prog = `Blindage ${Math.max(0, Math.round((armor?.hp ?? 0) / (armor?.max ?? 1) * 100))} %`;
      if (left > 0) prog = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')} · ${prog}`;
      return { name: `${run.name} · ${Math.min(index + 1, run.steps.length)}/${run.steps.length}`, goal: s?.goal ?? '', prog, ratio: progress || ratio, target: t,
        sec: run.bonus.map(b => `${failed(b.id) ? 'Raté :' : '○'} ${b.title}`).join('\n') };
    },
    get stats() { return { time: save.time, index: ending ? run.steps.length : index, secondary: run.bonus.map((b): [string, boolean] => [b.title, !failed(b.id)]), ghost: !save.flags.includes('alarm') && !!run.stealth }; },
    music(fought: number): Music | null {
      if (cinema.active) return ending ? 'victory' : 'briefing';
      const s = step(); if (s?.type === 'defend' || s?.type === 'destroy' || left > 0) return 'tension';
      return fought < 6 ? 'combat' : 'stealth';
    },
    ambience(): Ambience { return 'base'; },
    // ──
    debug: { set, step: () => index, armor: () => armor },
  };
  function civilHit(p: Person) { if (!p.g.visible) return; p.g.visible = false; fail('civils'); host.feed('Un civil a été touché'); }
  // où agir maintenant (repère du HUD et liseré au sol)
  function target(): At | undefined {
    const s = step(); if (!s || ending) return undefined;
    if (s.type === 'mark') { const id = s.targets.find(t => !marked.has(t)); return id ? set.props.get(id)!.def : undefined; }
    if (s.type === 'take') return s.zones.find(z => (held.get(z.name) ?? 0) < s.seconds) ?? s.zones[0];
    if (s.type === 'destroy') return armor ? { x: armor.g.position.x, z: armor.g.position.z } : undefined;
    return s.at;
  }
}

