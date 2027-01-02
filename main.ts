// Boucle de jeu, joueur, tir et HUD
import { newJet, groundOf, boost, blocked, hop, fly, recharge, impactDamage } from './thrust';
import { createThrustHud } from './thrusthud';
import { supplyStation } from './crates';
import './style.css';
import * as THREE from 'three';
import { shape, G, scene, solids, boxes, box, baseMap, collider } from './world';
import './terrain';
import './buildings';
import './vehicles';
import { bake, animateProps } from './props';
import { Enemy, free, noise, lineOfSight } from './enemy';
import { EventManager } from './events';
import { Battlefield, Installation } from './battlefield';
import { MissionManager } from './missions';
import { MissionSystem } from './missionsystem';
import { MISSIONS } from './missiondata';
import { ScoreManager } from './score';
import { RewardManager } from './rewards';
import { SupplyManager, LABELS, Owner } from './supplies';
import { createPickups } from './pickups';
import { atmosphere } from './atmosphere';
import { heli } from './vehicles';
import { detailBase } from './details';
import { KIND_NAME, clockText } from './weather';
import { visibility } from './brain';
import { ObjectiveHUD } from './objectivehud';
import { PlayerManager, LocalPlayer, NetworkManager, NET } from './net';
import { buildShell, menuScene, record, openPage, syncNav, onPlayTab, onNews } from './shell';
import { enterFullscreen, watchViewport } from './mobile';
import { initUI, updateUI } from './ui';
import { showResults, closeResults, outcomeOf, Row, Result } from './results';
import { mapPreview, previews } from './scenery';
import { showLoading, hideLoading, failLoading, progress, tipFor } from './loading';
import { playIntro } from './intro';
import { memory } from './tactics';
import { mastery } from './mastery';
import { WeaponStock, Ground } from './weaponstock';
import { createWeaponProps } from './weaponprops';
import { createWeaponPick } from './weaponpick';
import { weapons, EYE, EYE_LOW, BODY } from './config';
import { career } from './career';
import { createNametag } from './nametag';
import { buildIndex, castIndex, impactKind, Index } from './surfaces';
import { GrenadeHand, launch, predict, flyStep, beepGap, NADE } from './grenade';
import { grenadeModel, createArc } from './grenadefx';
import { labelY } from './enemy';
import { matchXp, RANKS, rankIndex } from './progression';
import { Exploits, endingAdds, Adds, Ending } from './exploits';
import { TIERS } from './titles';
import { playerName } from './shell';
import { grenadeAt } from './enemy';
import { createPlayMenu } from './playmenu';
import { createTraining } from './training';
import { findMission } from './campaigns';
import { openBoard, closeBoard, boardOpen, Board } from './scoreboard';
import { createPause } from './pause';
import { confirmBox, toast } from './kit';
import { icon } from './icons';
import { maps } from './maps';
import { Online } from './online';
import { Arena } from './arena';
import { bindDirector } from './director';
import { createViewmodel } from './viewmodel';
import { createThirdPerson } from './camera';
import { CAMPAIGN_ID, useKey } from './campaign';
import { createStory, isStory, chapterOf } from './storymode';
import { CHAPTERS } from './story';
import { runOf } from './chapters';
import { getItem } from './catalog';
import { audio, Ambience, Surface } from './audio';
import { feed } from './effects';
import { fx, Kind } from './fx';
import { sites } from './sites';
import { MODES, modeName, modeText } from './modes';
import { MAP_NAMES, NEWYEAR, yearSign, refreshNames } from './maps';
import { EVENT, eventYear } from './event';
import { combatHud, matchBar, confirmHit, confirmKill, shotPulse, resetHud } from './hudfx';
import { buildLoadout, startWeapon } from './loadout';
import { createWardrobe } from './wardrobe';
import { bank } from './bank';
import { statsOf, Stats } from './catalog';
import { matchReward, Played } from './economy';
import { onPage } from './shell';
import { settings, leaveSettings, commit } from './settings';
import { Arsenal } from './arsenal';
import { input, touch, clearInput, bindControls } from './controls';
import { createTacMap } from './tacmap';
import { BASE_WEAPONS, PLAYER, WIN_KILLS, UNLOCK_ALL, PICKUPS, SPAWNS, MEDKITS, MEDKIT, HAZARDS } from './config';
import { Health } from './health';
import { Armor } from './armor';
import { applyDamage, Damageable, DamageEvent, DamageResult, DamageType, Point, Source } from './damage';
import { PlayerStateManager } from './playerstate';
import { RespawnManager, chooseSpawn, Spot } from './respawn';
import { DeathSystem } from './death';
import { HealingSystem } from './healing';
import { createMedkits } from './medkits';
import { Medkits, MED } from './squad';
import { createSquadUI, type GiveKind, type Donor } from './squadui';
import { DamageFeedback } from './feedback';
import { HealthHUD } from './healthhud';
import { createWheel } from './emotewheel';
import { getEmote } from './emotes';
import './screens.css'; // en dernier : complète les styles précédents
import './glass.css'; // puis le verre dépoli, mêmes couleurs
import './theme.css'; // palette VORAKEN
import './menu.css'; // menu principal, cartes de mode, entraînement
import { modeArt } from './modeart';
const $ = (id: string) => document.getElementById(id) as any;
const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.shadowMap.enabled = true;
renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.35 : 1.75)); document.body.prepend(renderer.domElement);
const cam = new THREE.PerspectiveCamera(75, 1, .05, 200); cam.rotation.order = 'YXZ'; scene.add(cam);
const resize = () => { const c = renderer.domElement, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
resize();
const view = createViewmodel(cam);
const tps = createThirdPerson(); let third = false;
const myTag = createNametag(scene);
// grade et pseudo au-dessus des soldats IA, alliés comme adversaires (cachés par les murs, comme les soldats)
const botLabels = new Map<Enemy, ReturnType<typeof createNametag>>();
function labelBots(eye: THREE.Vector3, show: boolean) {
  for (const e of enemies) {
    let label = botLabels.get(e);
    if (!show || !e.active || e.dead || !e.g.visible) { label?.hide(); continue; }
    if (!label) botLabels.set(e, label = createNametag(scene));
    const rank = e.commander ? RANKS.findIndex(r => r[0] === 'Commandant') : 1 + e.type % 4;
    label.set(arena.match ? arena.tagOf(e) : { rank, title: 'rank', tier: 0 }, arena.match ? arena.nameOf(e) : e.commander ? 'Chef adverse' : e.kind);
    label.place(e.g.position.x, e.g.position.y + labelY(e.g, e.crouching), e.g.position.z, eye, 40, .72);
  }
}
// en ligne, la vue extérieure dépend du réglage choisi par l'hôte
const thirdAllowed = () => !online.active || online.allowThird;
function toggleView() {
  if (emoting) return;
  if (!thirdAllowed()) return toast('L’hôte impose la vue à la première personne.', 'info');
  commit('camtps', settings.camtps ? 0 : 1); feed(settings.camtps ? 'Vue à la troisième personne' : 'Vue à la première personne');
}
// direction d'un tir décalé sur le réticule (mêmes écarts que Raycaster.setFromCamera)
function spreadDir(base: THREE.Vector3, x: number, y: number) {
  const t = Math.tan(cam.fov * Math.PI / 360), right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
  return base.clone().addScaledVector(right, x * t * cam.aspect).addScaledVector(up, y * t).normalize();
}
bake();
detailBase(baseMap);
maps.init();
const supplies = new SupplyManager();
for (const [x, z] of [[-3, 30], [-18, -12]]) { collider(x, z, 1.4, .8, 1); supplyStation(x, z, scene); supplies.add('station', x, z, 1, 45); }
for (const p of PICKUPS) supplies.add(p.kind, p.x, p.z, 1, 40);
const updatePickups = createPickups(supplies);
const stock = new WeaponStock(), updateWeapons = createWeaponProps(stock);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
atmosphere.init(renderer);

const events = new EventManager(), field = new Battlefield(events), enemies = field.enemies, guns = new Arsenal();
const store = (() => { try { return localStorage; } catch { return undefined; } })();
const rewards = new RewardManager(store), missions = new MissionManager(MISSIONS, rewards.profile.completed, UNLOCK_ALL);
const score = new ScoreManager(events), objectiveHud = new ObjectiveHUD(events);
let mission: MissionSystem | null = null, selected = 'dm', running = '';
let playMenu: ReturnType<typeof createPlayMenu> | undefined;
bindDirector(events, field, () => mission);
const pos = new THREE.Vector3(), ray = new THREE.Raycaster();
const grenades: { m: THREE.Object3D; v: THREE.Vector3; t: number; by?: Enemy; beep?: number }[] = [];
// grenade d'un soldat : trajectoire en cloche calculée vers le point visé
Enemy.onThrow = (by, to) => {
  if (over || online.active) return;
  const from = new THREE.Vector3(by.x, 1.9, by.z), d = Math.hypot(to.x - by.x, to.z - by.z), T = Math.min(1.7, Math.max(.8, d / 14));
  const m = shape(G.ball, 0x38502a, from.x, from.y, from.z, .1, .13, .1, scene);
  grenades.push({ m, t: Math.max(2.2, T + .7), by, v: new THREE.Vector3((to.x - by.x) / T, -from.y / T + 7.5 * T, (to.z - by.z) / T) });
  sound(520, .05);
};
let nades = 2, time = 0, y = 0, over = false, started = false, ending = 0, fall = 0;
const health = new Health(PLAYER.maxHealth), armor = new Armor(PLAYER.maxArmor, PLAYER.startArmor);
const state = new PlayerStateManager(), respawner = new RespawnManager(state, PLAYER, spawn), death = new DeathSystem(state, respawner, PLAYER.maxDeaths);
const healing = new HealingSystem(); for (const m of MEDKITS) healing.add(m.x, m.z, MEDKIT);
const updateMedkits = createMedkits(healing.items);
const kits = new Medkits(); // trousses du joueur (en ligne : reflet de l'inventaire tenu par le serveur)
const hazards = HAZARDS.map(h => ({ ...h, cool: 0 }));
let deathSpot: Spot | undefined;
// effets de l'équipement, figés à chaque apparition ; en ligne l'équipement est uniquement visuel
let gear: Stats = statsOf(bank.wallet.outfit);
const NEUTRAL: Stats = { armorStart: 0, protect: 0, speed: 0, reserve: 0, nades: 0, heal: 0, radar: 0, slots: 0 };

const sound = (f: number, d = .12, bus: 'volgun' | 'volfx' = 'volfx') => audio.beep(f, d, bus);
const feedback = new DamageFeedback(sound), healthHud = new HealthHUD(() => !online.active && respawner.request());
const player: Damageable = {
  name: 'Vous', health, armor,
  vulnerable: () => state.canAct && respawner.protection <= 0 && !over,
  onDamage(e: DamageEvent, r: DamageResult) {
    feedback.hit(e.point, r.health, r.armor); view.hit();
    if (r.killed) die(e.source); else state.to('TAKING_DAMAGE');
  },
};
const exploits = new Exploits();
// compteurs d'exploits : un titre gagné est annoncé et enregistré tout de suite
function tally(adds: Adds) {
  if (arena.cfg?.training) return; // l'entraînement ne fait avancer ni titres ni statistiques
  const won = career.count(adds);
  for (const u of won) toast(`Titre obtenu : ${u.name} (${TIERS[u.tier - 1].name})`, 'ok');
  if (won.length) career.save();
}
function die(source: Source) {
  const name = source === player ? 'votre propre grenade' : source.weapon ? `${source.name} (${source.weapon})` : source.name;
  if (!death.die(name)) return;
  exploits.death(source === player ? null : arena.match ? source.name : source);
  arena.match && arena.playerDied(source.name);
  deathSpot = { x: pos.x, z: pos.z }; fall = 0; jet.vx = jet.vz = jet.vy = 0;
  clearInput(); guns.reloading = 0; guns.switching = 0; weaponPick.close(); kits.cancel(); stopEmote(); wheel.close();
  mission?.playerDied();
  if (campaign.active) campaign.playerDied();
  if (death.final && !mission && !arena.match) ending = 3;
}
const hurt = (source: Source, amount: number, type: DamageType, point: Point) => arena.cfg?.safe ? null : applyDamage({ source, target: player, amount: type === 'bullet' || type === 'grenade' ? amount * (1 - gear.protect) : amount, type, point });
// ───── Propulsion des bottes ─────
const jet = newJet(), terrain = groundOf(boxes);
let wantBoost = false, wantHop = false, push = 0, landing = 0, dip = 0;
const thrustHud = createThrustHud($('jump'));
function resetJet() { Object.assign(jet, newJet()); wantBoost = wantHop = false; push = landing = dip = 0; }
function ignite(wx: number, wz: number) {
  const first = !jet.air;
  if (kits.healing) stopHeal();
  if (online.active) online.boost({ x: pos.x, y, z: pos.z }, wx, wz); // le serveur compte et valide chaque impulsion
  push = 1; thrustHud.pulse(); input.keys.KeyC = false; audio.thrust(first);
  if (first && y < .3) fx.dust(pos.x, pos.z, true);
}
function touchdown(impact: number) {
  if (impact < 4) return;
  landing = Math.min(1, .35 + impact / 24); dip = landing; audio.footstep(y > .5 ? 'wood' : GROUND[maps.current], Math.min(1.6, .6 + impact / 14));
  if (y < .3 && impact > 9) fx.dust(pos.x, pos.z, true);
  const hurtBy = impactDamage(impact);
  // brutal mais jamais mortel ; en ligne, c'est le serveur qui le retire
  if (hurtBy && !online.active) hurt({ name: 'Atterrissage brutal' }, Math.min(hurtBy, Math.max(0, health.hp - 1)), 'environment', { x: pos.x, y, z: pos.z });
}
// place le joueur et remet caméra, vitals et capacités à neuf
function place(p: Spot) {
  weaponPick.close(); stopEmote(); wheel.close();
  pos.set(p.x, 0, p.z); y = fall = 0; resetJet();
  gear = online.active ? NEUTRAL : statsOf(bank.wallet.outfit);
  health.reset(); kits.reset(); armor.reset(rewards.has('armor') ? armor.max : armor.start + gear.armorStart);
  guns.start = startWeapon(); guns.bonus = gear.reserve; guns.extra = gear.slots; guns.reset(); resetHud(); nades = (rewards.has('grenade') ? 3 : 2) + gear.nades; clearInput(); feedback.reset(); view.reset(); tps.reset();
  cam.rotation.set(0, Math.atan2(p.x, p.z), 0); // regard vers le centre de la carte
  cam.position.set(p.x, EYE, p.z); cam.fov = 75; cam.updateProjectionMatrix();
}
function spawn() {
  if (campaign.active) { const c = campaign.respawnPoint(); place(c); cam.rotation.y = c.yaw; for (const e of field.active) e.forget(); return; }
  if (arena.match) return place(arena.spawnPoint(arena.match.fighters[0]));
  const alive = field.active.filter(e => !e.dead);
  place(chooseSpawn(SPAWNS, alive, p => free(p.x, p.z), lineOfSight, deathSpot));
  for (const e of alive) e.forget();
}
// campagne : lecture et saisie figent la partie sans ouvrir le menu pause
let reading = false, resumeStory = false;
const campaign = createStory({
  get field() { return field; }, events,
  player: () => ({ x: pos.x, z: pos.z, yaw: cam.rotation.y, alive: state.canAct }),
  look: () => ({ eye: cam.position.clone(), dir: cam.getWorldDirection(new THREE.Vector3()), aiming: input.aiming }),
  hurt: (d, from, name) => hurt({ name }, d, 'bullet', from),
  place(x, z, yaw) { pos.set(x, 0, z); y = 0; resetJet(); cam.position.set(x, EYE, z); cam.rotation.set(0, yaw, 0); },
  modal(on) {
    reading = on; clearInput(); document.body.classList.toggle('reading', on);
    if (touch) return;
    if (on) document.exitPointerLock(); else if (input.playing) renderer.domElement.requestPointerLock()?.catch?.(() => setPlaying(false));
  },
  feed, toast: t => toast(t, 'info'), end: won => end(won ? 'VICTOIRE !' : 'DÉFAITE'),
  // la campagne impose son heure et son temps, quels que soient les réglages
  weather(kind, hour) { if (hour === undefined) atmosphere.change(kind); else atmosphere.start(0, 0, { kind, hour, rate: 1 / 240 }); },
});
// accès des objectifs au terrain
const arena = new Arena(enemies, () => ({ x: pos.x, z: pos.z, alive: state.canAct }), (d, e) => hurt({ name: arena.nameOf(e) }, d, 'bullet', { x: e.x, y: 1.3, z: e.z }));
arena.onCoop = a => tally(a);
const players = new PlayerManager(), local = new LocalPlayer('p1', 'Vous'), net = new NetworkManager(players);
players.add(local);
if (import.meta.env.DEV) import('./netdebug').then(d => d.networkDebugPanel(net));
let syncIn = 0;
// reflète le joueur local et le match dans le registre multijoueur, à fréquence limitée
function syncPlayers(dt: number) {
  if ((syncIn -= dt) > 0) return; syncIn = 1 / NET.hz;
  players.syncMatch(arena.match);
  local.x = pos.x; local.y = y; local.z = pos.z; local.yaw = cam.rotation.y; local.pitch = cam.rotation.x;
  local.hp = health.hp; local.armor = armor.value; local.alive = state.canAct;
  local.weapon = guns.w.name; local.ammo = guns.ammo[guns.i]; local.reserve = guns.res[guns.i];
  const k = input.keys, moving = k.KeyW || k.KeyA || k.KeyS || k.KeyD || input.jx || input.jy;
  local.move = jet.air ? 'jump' : k.KeyC || k.ControlLeft ? 'crouch' : !moving ? 'idle' : k.ShiftLeft || input.sprint ? 'sprint' : 'walk';
  local.combat = guns.reloading > 0 ? 'reloading' : input.firing ? 'firing' : input.aiming ? 'aiming' : 'idle';
}
const online = new Online(net, enemies, {
  start() {
    gameId = `net-${Date.now()}`; closeResults(); closeBoard(); maps.use(0); atmosphere.start(2, 1); visibility.k = 1; arena.cfg = null; arena.stop(); sites.show(''); mission = null; over = false; started = true; running = selected; entered = false;
    state.reset(); respawner.reset(); death.reset(); death.maxDeaths = Infinity; field.load([]); document.body.classList.remove('pause-sub'); openPage(''); $('msg').textContent = '';
    exploits.reset(); mastery.discard(); stock.load(null); tac.reset(); toast('La partie commence : entrez dans la partie.', 'ok');
  },
  respawn(x, z) { if (!state.canAct) { state.reset(); respawner.reset(); } place({ x, z }); },
  correct(x, ny, z, fuel) { pos.x = x; pos.z = z; y = ny; jet.y = ny; jet.vy = Math.min(jet.vy, 0); jet.vx = jet.vz = 0; jet.fuel = Math.min(jet.fuel, fuel); },
  health(hp, by) { if (!state.canAct) return; if (hp < health.hp) feedback.hit({ x: pos.x, y: 1.3, z: pos.z }, health.hp - hp, 0); health.reset(); health.damage(100 - hp); if (hp <= 0) die({ name: by }); },
  kit(n, left) { kits.lots = Array(n).fill(null); kits.left = left; },
  gift(g) {
    const what = g.kind === 'med' ? `${g.n} trousse${g.n > 1 ? 's' : ''}` : `${g.n} cartouches`, i = weapons.findIndex(w => w.name === g.weapon);
    if (g.kind === 'ammo' && i >= 0) guns.res[i] = Math.max(0, guns.res[i] + (g.mine ? -g.n : g.n));
    feed(g.mine ? `Vous donnez ${what} à ${g.other}` : `${g.other} vous donne ${what}`); sound(700, .2);
  },
  coop(stat) { tally({ [stat]: 1 }); },
  end(text, result) {
    running = ''; started = over = false; closeBoard(); document.exitPointerLock(); setPlaying(false); document.body.classList.remove('pause-sub'); $('msg').textContent = result ? '' : text; showMenu();
    if (!result) { openPage('multi'); return void toast(text, 'bad'); }
    const me = result.rows.find(r => r.me), draw = /ÉGALITÉ|TEMPS/.test(result.winner);
    const won = !draw && (me?.team === undefined ? result.winner === `${me?.name} gagne` : result.winner === `Équipe ${['BLEUE', 'ROUGE'][me.team]} gagne`);
    const objectives = me ? Math.max(0, Math.round(((me.score ?? 0) - me.kills * 100 - (me.assists ?? 0) * 50) / 200)) : 0;
    finale = won ? 'victory' : draw ? null : 'defeat';
    mastery.online(result.weaponKills);
    const facts = payout(gameId, `En ligne · ${MODES[result.mode].name}`, { seconds: result.time, kills: me?.kills ?? 0, assists: me?.assists ?? 0, objectives, won, draw },
      { deaths: me?.deaths ?? 0, assists: me?.assists ?? 0, objectives, captures: result.mode === 'dom' || result.mode === 'ctf' ? objectives : 0 });
    tally({ kills: me?.kills ?? 0 });
    showResults({
      facts, outcome: draw ? 'draw' : won ? 'win' : 'lose', title: draw ? 'ÉGALITÉ' : won ? 'VICTOIRE' : 'DÉFAITE', mode: MODES[result.mode].name, map: online.mapName, duration: clock(result.time),
      winner: draw ? 'Aucun vainqueur' : result.winner.replace(/ gagne$/, ' remporte la partie'), teamScore: result.teamScore, rows: result.rows,
      actions: [{ label: 'Retour au salon', primary: true, act: () => openPage('multi') }, { label: 'Menu principal', act: () => { online.leave(); openPage(''); } }],
    });
  },
});
const bridge = {
  player: () => ({ x: pos.x, z: pos.z, alive: state.canAct }),
  soldiers: () => field.active.map(e => ({ x: e.x, z: e.z, dead: e.dead > 0, tag: e.tag })),
  spawn: (u: Parameters<Battlefield['spawn']>[0]) => field.spawn(u),
  installation: (id: string) => field.installation(id),
};
// crédits de fin de partie : une seule fois par partie, rien pour un abandon
let gameId = '';
function payout(key: string, label: string, played: Played, end: Omit<Ending, 'participated' | 'won' | 'kills'>, bonus: [string, number][] = [], xpBonus: [string, number][] = []): [string, string][] {
  const r = matchReward(played), lines = [...r.lines, ...bonus], total = lines.reduce((n, l) => n + l[1], 0);
  const got = bank.award(total, label, key), facts: [string, string][] = [];
  if (got) facts.push(...lines.map(([k, v]): [string, string] => [`Crédits · ${k}`, `+${v}`]), ['Crédits gagnés', `+${got} (solde ${bank.wallet.credits})`]);
  else facts.push(['Crédits gagnés', total ? 'Non enregistrés' : 'Aucun (participation insuffisante)']);
  const base = matchXp(played), xpLines = base.length || xpBonus.length ? [...base, ...xpBonus] : [];
  tally(endingAdds({ ...end, participated: base.length > 0 || xpBonus.length > 0, won: played.won, kills: played.kills }));
  const before = career.level, shop = bank.level, gain = career.gain(xpLines.reduce((n, l) => n + l[1], 0), key);
  if (gain.xp) facts.push(...xpLines.map(([k, v]): [string, string] => [`XP · ${k}`, `+${v}`]), ['Expérience', `+${gain.xp} XP · niveau ${career.level}`]);
  if (gain.levels.length) {
    const promoted = rankIndex(career.level) > rankIndex(before), prize = gain.levels.length * 40 + (promoted ? 150 : 0);
    const paid = bank.award(prize, promoted ? 'Montée en grade' : 'Montée de niveau', `${key}-lvl`);
    facts.push(['Niveau atteint', `${career.level}${paid ? ` · +${paid} crédits` : ''}`]);
    toast(promoted ? `Nouveau grade : ${RANKS[career.rank][0]}` : `Niveau ${career.level} atteint`, 'ok');
    if (bank.level > shop) toast('Nouveaux articles disponibles en boutique.', 'ok');
  }
  career.save();
  if (played.seconds >= 45) for (const g of mastery.commit()) {
    facts.push([`Maîtrise · ${g.name}`, `+${g.xp} · niveau ${g.level}`]);
    if (g.up) toast(`${g.name} : maîtrise niveau ${g.level}`, 'ok');
  } else mastery.discard();
  return facts;
}
function reset() {
  memory.reset(); exploits.reset(); mastery.discard(); tac.reset(); // en ligne, les armes du terrain sont coupées : le serveur ne les connaît pas
  // chaque partie repart sans souvenirs
  gameId = `solo-${Date.now()}`; time = ending = 0; over = false; started = true; deathSpot = undefined; running = selected; mission = null;
  state.reset(); respawner.reset(); death.reset(); healing.reset(); supplies.reset(); score.newMission(); objectiveHud.clear();
  for (const g of grenades) g.m.removeFromParent(); grenades.length = 0; fx.clear(); hand.reset(); arc.hide(); document.body.classList.remove('nade-held', 'nade-armed');
  const story = !arena.cfg && isStory(selected);
  const m = arena.cfg || story ? undefined : missions.get(selected);
  arena.stop(); campaign.stop(); if (story) campaign.select(selected);
  maps.use(story ? campaign.map() : m ? 0 : maps.pick());
  sites.show(arena.cfg ? arena.cfg.mode : m ? m.id : '');
  if (arena.cfg) { const d = MODES[arena.cfg.mode]; sites.intro(modeName(arena.cfg).toUpperCase(), `${MAP_NAMES[maps.current]} · ${d.teams ? 'Vous êtes dans l’équipe bleue' : arena.cfg.training ? 'Stand libre' : 'Chacun pour soi'}`, modeText(arena.cfg)); }
  else if (story) { const c = chapterOf(selected); sites.intro(c.title, `${c.place} · Campagne`, c.briefing); }
  else if (m) sites.intro(m.name, `${MAP_NAMES[0]} · Opération`, m.description);
  field.load(m ? m.steps.flatMap(s => s.type === 'defend' || s.type === 'destroy' ? [s.target] : []) : []);
  death.maxDeaths = m?.maxDeaths ?? PLAYER.maxDeaths;
  place(m?.start ?? SPAWNS[0]);
  stock.load(maps.current);
  if (!story) { const sky = atmosphere.start(settings.time, settings.weather); feed(`${clockText(sky.hour)} · ${KIND_NAME[sky.kind]}`); }
  if (arena.cfg) { death.maxDeaths = arena.cfg.mode === 'surv' ? 1 : Infinity; return place(arena.load()); }
  if (story) { death.maxDeaths = 3; return campaign.start(resumeStory); }
  if (!m) return enemies.slice(0, 7).forEach(e => e.spawn(pos));
  missions.start(m.id); mission = new MissionSystem(m, bridge, events);
}
function damage(e: Enemy, d: number, type: DamageType, point: Point, multiplier = 1, weapon = guns.w.name) {
  if (arena.match && (arena.match.state !== 'PLAYING' || !arena.hostile(e))) return;
  const before = e.health.hp;
  const r = applyDamage({ source: { name: 'Vous', weapon }, target: e, amount: d, type, point, multiplier });
  if (r && type === 'bullet') mastery.damage(weapon, before - e.health.hp, r.killed, multiplier > 1);
  if (arena.match && r) { const s = arena.playerHit(e, r.killed); if (s.protect) tally({ protects: 1, covers: +s.cover }); }
  if (!r?.killed) return;
  setTimeout(() => fx.dust(e.x, e.z, true), 550);
  const head = multiplier > 1;
  tally(exploits.kill({ weapon, head, grenade: type === 'grenade', dist: Math.hypot(e.x - pos.x, e.z - pos.z), commander: e.commander, hp: state.canAct ? health.hp : 0, victim: arena.match ? arena.nameOf(e) : e }));
  confirmHit(head, true); confirmKill(`${e.commander ? 'Commandant' : e.name} · ${weapon}`, head);
  events.emit('enemy-killed', { kind: e.kind, weapon, head, commander: e.commander, team: 'alpha' });
  feed(`Cible neutralisée : ${e.commander ? 'Commandant' : e.kind} (${weapon}${head ? ', tête' : ''})`);
  if (e.commander) mission?.commanderKilled();
  if (campaign.active) campaign.enemyKilled(e.commander);
  if (Math.random() < .35) supplies.drop(e.x, e.z);
  if (!mission && !arena.match && !campaign.active && score.kills >= WIN_KILLS) end('VICTOIRE !');
}
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function end(title: string) {
  if (over) return; over = true; document.exitPointerLock();
  if (isStory(running) && selected === running) return endStory(title === 'VICTOIRE !');
  const bonus: [string, string][] = [];
  if (mission) {
    const m = mission.mission, won = mission.status === 'COMPLETED';
    missions.finish(m.id, won);
    if (won) {
      const g = rewards.grant(m.id, m.reward, score.mission); score.add(g.points);
      bonus.push(['Score de mission', `${score.mission}`], ['Prime', `${g.points}`], ['Objectifs', `${score.objectives}`], ['Récompense', g.label]);
      const next = missions.missions.find(n => n.requires === m.id && missions.statusOf(n.id) === 'AVAILABLE'); if (next) selected = next.id;
    }
  }
  const mine = arena.match?.fighters[0];
  audio.hush();
  const drill = !!arena.cfg?.training;
  if (!drill) record(arena.match ? arena.match.winner : mission ? mission.status : title, mine ? mine.kills : score.kills, mine ? mine.deaths : death.deaths);
  const match = arena.match, winner = drill ? 'SÉANCE TERMINÉE' : match ? match.winner : mission ? mission.status : title;
  const outcome = drill ? 'draw' : outcomeOf(winner);
  finale = outcome === 'win' ? 'victory' : outcome === 'lose' ? 'defeat' : null;
  const rows: Row[] = match ? match.ranking().map(f => ({ name: f.name, team: match.teams && match.cfg.mode !== 'surv' ? f.team : undefined, kills: f.kills, deaths: f.deaths, assists: f.assists, score: f.score, me: f.id === 'p1', ai: f.id !== 'p1' }))
    : [{ name: 'Vous', kills: score.kills, deaths: death.deaths, score: score.total, me: true }];
  const facts: [string, string][] = drill ? [] : match ? match.summary() : mission ? [
    ...mission.mission.steps.map((s, i): [string, string] => [s.title, i < mission!.index ? 'Accompli' : 'Manqué']),
    ...mission.mission.secondary.map((s): [string, string] => [`Bonus : ${s.title}`, mission!.state(s) === 'ok' ? 'Réussi' : 'Manqué']), ...bonus] : [['Objectif', `${WIN_KILLS} éliminations`]];
  // on quitte l'écran de fin : la partie terminée ne doit plus être proposée à « Rejouer »
  const home = () => { started = over = false; running = ''; $('msg').textContent = ''; showMenu(); };
  const lobby = () => { home(); if (arena.cfg) arena.prepare(); openPage('play'); };
  const name = match ? modeName(match.cfg) : mission ? mission.mission.name : 'Match à mort';
  const done = mission?.status === 'COMPLETED', again = !!mission && rewards.profile.completed.includes(`paid-${mission.mission.id}`);
  const bonus2: [string, number][] = done ? [['Mission accomplie', again ? 15 : 80]] : [];
  const xp2: [string, number][] = done ? [['Opération réussie', again ? 100 : 400]] : [];
  const mode = match?.cfg.mode;
  if (drill) { mastery.discard(); facts.push(['Entraînement', 'Rien n’est enregistré']); } else facts.push(...payout(gameId, `${name} · ${outcome === 'win' ? 'victoire' : outcome === 'draw' ? 'égalité' : 'défaite'}`, {
    seconds: match ? match.time : mission ? mission.time : time, kills: mine ? mine.kills : score.kills, assists: mine ? mine.assists : 0,
    objectives: match ? match.myObjectives() : mission ? mission.index + score.objectives : 0, won: outcome === 'win', draw: outcome === 'draw',
  }, {
    deaths: mine ? mine.deaths : death.deaths, assists: mine ? mine.assists : 0, objectives: match ? match.myObjectives() : mission ? mission.index : 0,
    captures: mode === 'dom' || mode === 'ctf' ? match!.myObjectives() : 0, waves: mode === 'surv' ? match!.myObjectives() : 0, survival: mode === 'surv',
    operation: !!mission && done, secondaries: mission ? mission.mission.secondary.filter(s => mission!.state(s) === 'ok').length : 0,
  }, bonus2, xp2));
  if (mission?.status === 'COMPLETED') rewards.paid(mission.mission.id);
  const result: Result = {
    outcome, title: outcome === 'win' ? 'VICTOIRE' : outcome === 'lose' ? 'DÉFAITE' : winner,
    mode: match ? modeName(match.cfg) : mission ? mission.mission.name : 'Match à mort', map: MAP_NAMES[maps.current], duration: clock(match ? match.time : mission ? mission.time : time),
    winner: drill ? 'Rien n’est enregistré' : match ? (outcome === 'draw' ? 'Aucun vainqueur' : match.cfg.mode === 'surv' ? (outcome === 'win' ? 'Toutes les vagues sont repoussées' : 'Votre escouade est tombée') : match.winner.replace(/^Vous gagne$/, 'Vous remportez la partie').replace(/ gagne$/, ' remporte la partie'))
      : mission ? (outcome === 'win' ? 'Mission terminée' : `Mission échouée : ${mission.reason}`) : outcome === 'win' ? 'Objectif atteint' : 'Plus de vies',
    teamScore: match && match.teams && match.cfg.mode !== 'surv' ? [...match.teamScore] : undefined, rows, facts,
    actions: [
      { label: 'Rejouer', primary: true, act: () => $('play').click() },
      { label: 'Retour au lobby', act: lobby },
      { label: 'Menu principal', act: () => { arena.cfg = null; arena.match = null; openPage(''); home(); } },
    ],
  };
  setTimeout(() => showResults(result), 250);
  running = ''; closeBoard(); setPlaying(false); $('msg').textContent = ''; showMenu();
}
// fin de la mission de campagne : objectifs, statistiques, récompenses et suite
function endStory(won: boolean) {
  const id = campaign.id, chapter = chapterOf(id), goals = campaign.goals, st = campaign.result, seconds = st.time, first = won && !rewards.profile.completed.includes(`paid-${id}`);
  const reached = won ? goals.length : st.index, secondary = st.secondary.map(([title, ok]): [string, boolean] => [title, won && ok]);
  campaign.stop(); audio.hush(); finale = won ? 'victory' : 'defeat'; record(won ? 'COMPLETED' : 'FAILED', score.kills, death.deaths);
  const bonusCredits: [string, number][] = won ? [['Mission accomplie', first ? 200 : 25], ...secondary.filter(x => x[1]).map((x): [string, number] => [x[0], first ? 30 : 5])] : [];
  const xp: [string, number][] = won ? [['Mission de campagne', first ? 600 : 150], ...secondary.filter(x => x[1]).map((x): [string, number] => [x[0], first ? 80 : 20])] : [];
  const facts: [string, string][] = [
    ...goals.map((title, i): [string, string] => [title, i < reached ? 'Accompli' : 'Manqué']),
    ...secondary.map(([title, ok]): [string, string] => [`Bonus : ${title}`, ok ? 'Réussi' : 'Manqué']),
    ...payout(gameId, `Campagne · ${chapter.title} · ${won ? 'victoire' : 'échec'}`, { seconds, kills: score.kills, assists: 0, objectives: reached, won, draw: false },
      { deaths: death.deaths, objectives: reached, campaign: true, secondaries: secondary.filter(x => x[1]).length, ghost: st.ghost }, bonusCredits, xp),
  ];
  if (won) {
    const gift = id === CAMPAIGN_ID ? 'face.balaclava' : runOf(id)?.gift;
    if (first && gift && bank.gift(gift)) facts.push(['Déblocage', `${getItem(gift)!.name} (inventaire)`]);
    rewards.paid(id);
    const after = CHAPTERS[CHAPTERS.findIndex(c => c.id === id) + 1];
    facts.push(after ? ['Mission suivante', `${after.title} : ${after.context}`] : ['Campagne', 'Ligne de silence terminée']);
  }
  const home = () => { started = over = false; running = ''; $('msg').textContent = ''; showMenu(); };
  const result: Result = {
    outcome: won ? 'win' : 'lose', title: won ? 'VICTOIRE' : 'DÉFAITE', mode: chapter.title, map: chapter.place, duration: clock(seconds),
    winner: won ? 'Mission accomplie' : death.deaths >= death.maxDeaths ? 'Mission échouée : plus de vies' : 'Mission échouée', rows: [{ name: 'Vous', kills: score.kills, deaths: death.deaths, score: score.total, me: true }], facts,
    actions: [
      { label: won ? 'Rejouer' : 'Reprendre au point de passage', primary: true, act: () => { resumeStory = !won && campaign.saved; $('play').click(); } },
      { label: 'Menu principal', act: () => { openPage(''); home(); } },
    ],
  };
  setTimeout(() => showResults(result), 250);
  running = ''; closeBoard(); setPlaying(false); $('msg').textContent = ''; showMenu();
}
// abandon de la partie en cours (confirmé depuis le menu pause)
function abandon() {
  if (online.active) online.leave();
  career.save();
  arena.stop(); campaign.stop(); arena.cfg = null; sites.show(''); mission = null; started = over = false; running = ''; objectiveHud.clear(); closeBoard();
  for (const g of grenades) g.m.removeFromParent(); grenades.length = 0; hand.reset(); arc.hide();
  document.body.classList.remove('pause-sub', 'dead'); openPage(''); $('msg').textContent = 'Partie abandonnée'; showMenu();
}
function showMenu() {
  playMenu?.render();
  arena.menu($('modes'), () => { running = ''; showMenu(); });
  playMenu?.render();
  const name = arena.cfg ? modeName(arena.cfg) : isStory(selected) ? chapterOf(selected).title : missions.get(selected)?.name ?? 'Match à mort';
  if (/^(Choisissez|Sélection|$)/.test($('msg').textContent ?? '')) $('msg').textContent = `Sélection : ${name}`;
  // le bouton de lancement montre l'illustration de la partie choisie
  const art = arena.cfg ? arena.cfg.training ? 'training' : arena.cfg.mode : isStory(selected) || findMission(selected) ? 'campaign' : missions.get(selected) ? selected : 'dm';
  $('play').parentElement!.style.setProperty('--sel', `var(--art-${art})`);
  $('play').textContent = !over && started && running === selected ? 'REPRENDRE' : over && !mission ? 'REJOUER' : 'JOUER';
}
const choose = (id: string) => { arena.cfg = null; arena.match = null; selected = id; running = ''; $('msg').textContent = ''; showMenu(); };
// ───── Menu pause et tableau des scores ─────
let entered = false;
function boardData(): Board {
  if (online.active) return online.board();
  if (arena.match) return arena.scores();
  return {
    title: mission ? mission.mission.name : campaign.active ? chapterOf(campaign.id).title : 'Match à mort', subtitle: `${campaign.active ? chapterOf(campaign.id).place : MAP_NAMES[maps.current]} · ${clock(time)}`,
    rows: [{ name: 'Vous', kills: score.kills, deaths: death.deaths, score: score.total, me: true }],
    notes: [`Objectif : ${mission ? mission.objective.step.title : campaign.active ? campaign.view().goal : `${WIN_KILLS} éliminations`}`],
  };
}
const toggleBoard = () => boardOpen() ? closeBoard() : openBoard(boardData);
const pauseMenu = createPause({
  resume: () => { closeBoard(); $('play').click(); },
  board: toggleBoard,
  open: page => { closeBoard(); document.body.classList.add('pause-sub'); openPage(page); },
  quit: async () => { if (await confirmBox('Quitter la partie ?', online.active ? 'Vous quitterez aussi la room.' : 'La progression de cette partie sera perdue.', 'Quitter')) abandon(); },
});
function showPause() {
  const entering = online.active && !entered;
  pauseMenu.show({
    title: entering ? 'PARTIE PRÊTE' : online.active ? 'MENU' : 'PAUSE',
    line: `${online.active ? MODES[online.mode].name : arena.match ? modeName(arena.match.cfg) : mission ? mission.mission.name : campaign.active ? chapterOf(campaign.id).title : 'Match à mort'} · ${campaign.active ? chapterOf(campaign.id).place : MAP_NAMES[maps.current]}`,
    resume: entering ? 'Entrer dans la partie' : 'Reprendre',
    warning: online.active ? 'Partie en ligne : le match continue pendant que ce menu est ouvert.' : undefined,
    details: mission ? [mission.objective.step.title, ...mission.mission.secondary.map(x => `Bonus : ${x.title}`)] : campaign.active ? [campaign.view().goal, ...campaign.bonus.map(x => `Bonus : ${x}`)] : [],
    canGear: !online.active,
  });
}
// tableau des scores : toucher sa santé ou la liste des coéquipiers (Tab au clavier)
addEventListener('pointerdown', e => { if (!input.playing || !(e.target as HTMLElement).closest?.('#vit,#squad')) return; e.preventDefault(); e.stopPropagation(); toggleBoard(); }, true);
addEventListener('keydown', e => {
  if (e.code === 'Tab' && input.playing) { e.preventDefault(); if (!e.repeat && !boardOpen()) openBoard(boardData); }
  if (e.code === 'Escape') closeBoard();
});
addEventListener('keyup', e => { if (e.code === 'Tab' && input.playing) closeBoard(); });
// décor réel rangé pour les tirs, construit au premier tir de chaque carte
const indexed = new Map<number, Index>();
function scenerySurface(): Index {
  let s = indexed.get(maps.current);
  if (!s) indexed.set(maps.current, s = buildIndex(scene, o => o === cam || !!o.userData.dynamic));
  return s;
}
let stepDust = 0, nextRocket = 0;
function fire() {
  if (emoting || wheel.open || hand.holding) return;
  if (!state.canAct || over || arena.match?.state === 'COUNTDOWN') return; const shot = guns.fire(), g = guns.w;
  if (shot === 'empty') { if (!reload()) { sound(1200, .03, 'volgun'); guns.cool = .3; } return; }
  if (shot !== 'shot') return;
  stopHeal(); respawner.protection = 0;
  audio.shot(guns.i); fought = 0;
  const s = g.spread * (input.aiming ? .3 : 1) * (jet.air ? 1.6 : 1), targets = [...solids, ...field.installations.filter(i => i.g.visible).map(i => i.g), ...field.active.filter(e => !e.dead).map(e => e.g), ...(campaign.active ? campaign.targets() : [])];
  if (campaign.active) campaign.fired();
  const base = third ? tps.aim(cam.position, targets, g.range) : cam.getWorldDirection(new THREE.Vector3());
  const power = online.active ? g.dmg : g.dmg * (1 + mastery.bonus(g.name)); let struck = false;
  for (let i = 0; i < g.pellets; i++) {
    const x = (Math.random() - .5) * s * 2, y = (Math.random() - .5) * s * 2;
    if (third) { ray.set(cam.position, spreadDir(base, x, y)); ray.near = 0; } else ray.setFromCamera(new THREE.Vector2(x, y), cam);
    ray.far = g.range;
    const h = ray.intersectObjects(targets, true)[0];
    const shootable = h?.object.userData.shot as ((damage: number) => void) | undefined; if (shootable) { confirmHit(false); shootable(power); }
    const e = h?.object.userData.enemy as Enemy | undefined, t = h?.object.userData.target as Installation | undefined;
    if (h && e && !e.dead) { struck = true; const up = h.point.y - e.g.position.y, head = up > BODY.head * e.g.scale.y; confirmHit(head); damage(e, power, 'bullet', h.point, head ? g.head : up < BODY.legs ? .7 : 1); }
    if (h && t?.hostile) { confirmHit(false); applyDamage({ source: { name: 'Vous', weapon: g.name }, target: t, amount: g.dmg, type: 'bullet', point: h.point }); }
    // l'effet se produit sur ce qu'on voit : le décor affiché prime sur le volume de collision qui l'entoure
    let at = h?.point, kind: Kind = 'flesh', normal = ray.ray.direction.clone().negate(), mark = false;
    if (!e) {
      const v = castIndex(scenerySurface(), ray.ray.origin, ray.ray.direction, h ? h.distance + .7 : ray.far);
      if (v && !t) { at = v.point; normal = v.normal; kind = impactKind(v.kind, maps.current, v.point.y, v.normal.y); mark = true; }
      else if (h) { if (h.face) normal = h.face.normal.clone().transformDirection(h.object.matrixWorld); kind = t ? 'metal' : impactKind(1, maps.current, h.point.y, normal.y); mark = !t && !h.object.userData.hidden; }
      else continue;
    }
    if (!at) continue;
    fx.impact(at, normal, kind, mark);
    if (!i) fx.tracer(third ? tps.muzzle() : cam.localToWorld(new THREE.Vector3(.17, -.13, -1)), at);
    if (!i) audio.impact(kind, at.distanceTo(cam.position));
  }
  if (!online.active) mastery.shot(g.name, struck);
  if (online.active) { ray.set(cam.position, base); ray.far = g.range; online.fire(Math.atan2(-base.x, -base.z), Math.asin(base.y), ray.intersectObjects(solids, false)[0]?.distance ?? g.range, g.name); }
  cam.rotation.x += g.recoil; cam.rotation.y += (Math.random() - .5) * g.recoil * (1 - g.control) * 4; if (third) tps.shoot(); else fx.muzzle(cam, guns.i); view.shoot(); shotPulse(); noise(pos.x, pos.z, 35);
}
// un tir, un rechargement, une grenade ou un changement d'arme interrompent le soin ; la trousse reste dans le sac
function stopHeal() { if (!kits.cancel()) return; if (online.active) online.med(false); feed('Soins interrompus'); }
function useKit() {
  if (!state.canAct || over || emoting) return;
  if (hand.phase === 'armed' || hand.phase === 'throwing') return; hand.stow();
  if (kits.healing) return stopHeal();
  if (!kits.n) return void feed('Aucune trousse de soins');
  if (health.hp >= health.max) return void feed('Aucune blessure à soigner');
  if (online.active) return online.med(true);
  guns.reloading = 0; kits.start(health.hp, health.max); audio.play('equip');
}
function swap(n?: number) { if (!state.canAct || emoting) return; if (hand.phase === 'armed' || hand.phase === 'throwing') return void feed('Grenade dégoupillée : lancez-la'); hand.stow(); const before = guns.i; n === undefined ? guns.cycle() : guns.select(n); if (guns.i !== before) stopHeal(); }
// partage : la quantité est bornée par ce que je possède et ce que l'autre peut porter
const donor: Donor = { get kits() { return kits.n - (kits.healing ? 1 : 0); }, get canShare() { return state.canAct && (online.active ? online.teamPlay : arena.teamPlay); }, rounds: w => guns.shareable(weapons[w].ammo) };
function give(id: string, kind: GiveKind, n: number) {
  if (!donor.canShare || emoting) return;
  if (online.active) return online.give(id, kind, n);
  const who = squadUI.name(id), mate = arena.mates().find(o => o.id === id); if (!mate) return;
  if (kind === 'med') {
    const got = arena.giveKit(id, kits, n); if (got) { feed(`Vous donnez ${got} trousse${got > 1 ? 's' : ''} à ${who}`); sound(700, .2); }
    return;
  }
  const r = arena.giveAmmo(id, Math.min(n, donor.rounds(mate.weapon))); if (!r.n) return;
  guns.spend(weapons[mate.weapon].ammo, r.n); feed(`Vous donnez ${r.n} cartouches à ${who}`); sound(700, .2);
  if (r.useful) tally({ ammoGiven: 1 });
}
const squadUI = createSquadUI(give, touch);
// ───── Émotes : décoratives, le soldat reste vulnérable ; tout déplacement les interrompt ─────
const orbit = { yaw: 0, pitch: 0 };
let emoting: { id: string; t: number; length: number } | null = null, emoteReady = 0, quiet = () => {};
const wheel = createWheel({ touch, slots: () => wardrobe.wheel(), picture: id => wardrobe.picture(id), pick: playEmote });
const openWheel = { get open() { return wheel.open; }, get selected() { return wheel.selected; }, show(x?: number, y?: number) { if (state.canAct && !over && !reading && !campaign.busy) wheel.show(x, y); }, move: wheel.move, release: wheel.release, confirm: wheel.confirm, close: wheel.close, choose: wheel.choose };
function playEmote(id: string) {
  const e = getEmote(id);
  if (!e || !wardrobe.canEmote(id) || !input.playing || !state.canAct || over || reading || campaign.busy || performance.now() < emoteReady) return;
  if (online.active && online.frozen) return; // avant le départ, le serveur ignore les actions : les autres ne verraient rien
  if (jet.air) return void feed('Émote impossible en plein saut');
  if (hand.holding) return void feed('Émote impossible avec une grenade en main');
  if (kits.healing) return void feed('Émote impossible pendant un soin');
  if (guns.reloading > 0) return void feed('Émote impossible pendant un rechargement');
  if (!emoting) { orbit.yaw = Math.PI - .5; orbit.pitch = -.14; } // d'abord de face ; en changeant d'émote la caméra reste en place
  emoteReady = performance.now() + 800;
  input.aiming = input.firing = false; input.keys.KeyC = input.keys.Space = false; weaponPick.close(); squadUI.hide();
  emoting = { id, t: 0, length: e.duration }; document.body.classList.add('emoting');
  if (online.active) online.emote(id);
  quiet(); quiet = audio.jingle(e.tones);
}
function stopEmote() {
  if (!emoting) return;
  emoting = null; document.body.classList.remove('emoting'); quiet();
  if (online.active) online.emote('');
}
addEventListener('keydown', e => { if (!input.playing || e.repeat) return; if (e.code === 'KeyT') squadUI.toggle(); if (e.code === 'KeyB') squadUI.key('med', e.shiftKey); if (e.code === 'KeyN') squadUI.key('ammo', e.shiftKey); });
function reload() { if (!state.canAct || emoting || hand.holding) return false; const ok = guns.reload(); if (ok) stopHeal(); if (ok) if (ok) sound(120, .3, 'volgun'); return ok; }
// ───── Grenade en main ─────
const hand = new GrenadeHand(), arc = createArc(scene);
let nadeKey = false, mouseCharge = false;
const blockedAt = (p: { x: number; y: number; z: number }) => boxes.some(b => b.containsPoint(probe.set(p.x, p.y, p.z))), probe = new THREE.Vector3();
const aimDir = () => third ? tps.aim(cam.position, [...solids], 40) : cam.getWorldDirection(new THREE.Vector3());
// la grenade part de la main droite (et non du milieu de la vue), sauf si un mur la touche
const release = () => {
  const a = cam.rotation.y, p = { x: pos.x + Math.cos(a) * .32 - Math.sin(a) * .25, y: (third ? y + 1.75 : cam.position.y) - .08, z: pos.z - Math.sin(a) * .32 - Math.cos(a) * .25 };
  return blockedAt(p) ? { x: pos.x, y: p.y, z: pos.z } : p;
};
// bouton grenade (ou G) : équiper, puis — goupille en place — ranger ; goupille tirée : maintenir pour viser, relâcher pour lancer
function nadeButton(down: boolean) {
  if (down) {
    if (!state.canAct || online.active || emoting || over) return;
    if (hand.phase === 'none') {
      if (!nades) return void feed('Plus de grenades');
      stopHeal(); guns.reloading = 0; input.aiming = false; hand.equip(); audio.play('equip');
    } else if (hand.phase === 'held') { hand.stow(); audio.play('equip'); }
    else { nadeKey = true; hand.press(); }
  } else if (nadeKey) { nadeKey = false; throwNade(); }
}
function pinNade() { if (state.canAct && !over && hand.pin()) { nades--; respawner.protection = 0; audio.pin(); memory.grenade(); } }
// la grenade quitte la main : vol, rebonds et explosion à la fin de la mèche
function dropNade(from: { x: number; y: number; z: number }, v: { x: number; y: number; z: number }, fuse: number) {
  const m = grenadeModel(); m.pin.visible = false; m.scale.setScalar(2); m.position.set(from.x, from.y, from.z); scene.add(m); m.userData.dynamic = true;
  grenades.push({ m, t: fuse, v: new THREE.Vector3(v.x, v.y, v.z), beep: 0 });
}
function throwNade() {
  const fuse = hand.fuse, power = hand.release(); arc.hide(); if (power === null) return;
  dropNade(release(), launch(aimDir(), power), fuse); sound(160, .12);
}
function tickNade(dt: number) {
  if (hand.holding && !state.canAct) { // abattu la grenade en main : elle tombe aux pieds
    if (hand.phase === 'armed') dropNade({ x: pos.x, y: 1, z: pos.z }, { x: 0, y: 0, z: 0 }, hand.fuse);
    hand.reset();
  }
  // tir maintenu (clic ou bouton de tir) : même geste que le bouton grenade
  if (hand.phase === 'armed' && input.firing && !hand.charging) { hand.press(); mouseCharge = hand.charging; }
  else if (mouseCharge && !input.firing) { mouseCharge = false; throwNade(); }
  const ev = hand.tick(dt);
  if (ev.beep !== undefined) audio.fuse(ev.beep);
  if (ev.boom) { nadeKey = mouseCharge = false; dropNade({ x: pos.x, y: 1.3, z: pos.z }, { x: 0, y: 0, z: 0 }, 0); }
  if (hand.phase === 'armed' && hand.charging) arc.show(predict(release(), launch(aimDir(), hand.power), hand.fuse, blockedAt)); else arc.hide();
  document.body.classList.toggle('nade-held', hand.phase === 'held'); document.body.classList.toggle('nade-armed', hand.phase === 'armed');
}
const nadeView = () => hand.holding ? { since: hand.since, armed: hand.phase !== 'held', power: hand.phase === 'throwing' ? 1 : hand.power, swing: hand.phase === 'throwing' ? Math.max(.001, hand.swing / NADE.swing) : 0 } : undefined;
function nadeHint() {
  if (hand.phase === 'held') return touch ? 'Tirez la goupille · grenade : ranger' : 'F : tirer la goupille · G : ranger';
  if (hand.phase === 'armed') return touch ? 'Maintenez la grenade pour viser, relâchez pour lancer' : 'Maintenez clic ou G pour viser, relâchez pour lancer';
  return '';
}
// ce que le joueur peut recevoir du ravitaillement
const owner: Owner = {
  ammo: share => { const got = guns.refill(share); if (got) sound(500, .1); return got; },
  armor: n => { if (armor.value >= armor.max) return false; armor.reset(armor.value + n); return true; },
  grenades: n => { if (online.active || nades >= 4) return false; nades = Math.min(4, nades + n); return true; },
};
function interact() {
  if (!state.canAct || online.active || emoting) return;
  if (campaign.active && campaign.interact()) return;
  if (weaponPick.item) return weaponPick.close();
  const gun = stock.near(pos.x, y, pos.z);
  if (gun) return grab(gun);
  const kit = healing.near(pos.x, pos.z);
  if (kit && kits.n < MED.max && healing.take(kit)) { kits.add(); feed(`Trousse médicale récupérée (${kits.n}/${MED.max})`); sound(900, .25); return; }
  const item = supplies.near(pos.x, pos.z);
  if (item && supplies.use(item, owner)) { feed(`${LABELS[item.kind]} récupéré`); sound(700, .2); }
}
// ramassage : munitions si l'arme est déjà portée, sinon emplacement libre ou choix de l'arme à déposer
function grab(item: Ground, replace?: number) {
  if (!state.canAct || !item.active || stock.near(pos.x, y, pos.z, 3) === undefined) return;
  const had = guns.carried.includes(item.id);
  if (!had && guns.full && replace === undefined) return weaponPick.open(item);
  const got = guns.take(item, replace);
  if (!got.ok) return void feed(`${weapons[item.id].name} : munitions déjà au maximum`);
  stock.take(item);
  if (got.dropped) stock.drop(got.dropped, pos.x - Math.sin(cam.rotation.y) * .9, y, pos.z - Math.cos(cam.rotation.y) * .9);
  stopHeal(); feed(had ? `Munitions ${weapons[item.id].name} récupérées` : `${weapons[item.id].name} en main${got.dropped ? ` · ${weapons[got.dropped.id].name} déposé` : ''}`); audio.play('equip');
}
const weaponPick = createWeaponPick(guns, (item, id) => grab(item, id), touch);
function look(dx: number, dy: number) {
  if (!state.canAct) return;
  if (wheel.open) return wheel.nudge(dx, dy);
  if (emoting) { // le doigt ou la souris fait tourner la caméra autour du soldat, qui garde son orientation
    const o = settings.sens * .0012; orbit.yaw -= dx * o; orbit.pitch = THREE.MathUtils.clamp(orbit.pitch - dy * o * (settings.invert ? -1 : 1), -1.2, .3); return;
  }
  view.sway(dx, dy); const s = settings.sens * .001 * cam.fov / 75 * (input.aiming ? settings.ads : 1);
  cam.rotation.y -= dx * s; cam.rotation.x = THREE.MathUtils.clamp(cam.rotation.x - dy * s * (settings.invert ? -1 : 1), -1.5, 1.5);
}
function setPlaying(on: boolean) {
  input.playing = on; if (!on) { stopEmote(); wheel.close(); tac.drop(); } arena.match?.pause(!on); if (!on) audio.hush(); $('menu').style.display = on ? 'none' : ''; document.body.classList.toggle('on', on); $('scope').style.display = 'none'; clearInput();
  if (on) { entered = true; hideLoading(); openPage(''); document.body.classList.remove('pause-sub'); closeBoard(); }
  else if (!over) showMenu();
}
// construit la partie derrière l'écran de chargement (affiché avant le travail, sans fausse progression)
function load() {
  const story = !arena.cfg && isStory(selected);
  const map = !arena.cfg && missions.get(selected) ? 0 : maps.choice;
  const name = arena.cfg ? modeName(arena.cfg) : story ? chapterOf(selected).title : missions.get(selected)?.name ?? 'Match à mort';
  const m = arena.cfg || story ? undefined : missions.get(selected);
  const goal = arena.cfg ? modeText(arena.cfg) : story ? chapterOf(selected).briefing : m?.description ?? `Éliminez ${WIN_KILLS} ennemis.`;
  const tip = tipFor(arena.cfg ? MODES[arena.cfg.mode].teams ? 'equipe' : 'solo' : 'mission');
  const card = (i: number) => ({ map: story ? chapterOf(selected).place : i < 0 ? 'Map au hasard' : MAP_NAMES[i], mode: name, image: previews[i], goal, tip });
  showLoading(card(map), 1);
  const fail = (error: unknown) => { console.error(error); started = false; running = ''; failLoading((error as Error).message, () => $('play').click(), () => { openPage(''); showMenu(); }); };
  // chaque étape attend que l'écran soit dessiné avant de travailler
  const next = (work: () => void) => requestAnimationFrame(() => setTimeout(() => { try { work(); } catch (error) { fail(error); } }, 30));
  next(() => {
    if (!story && map >= 0) maps.use(map);
    progress(2);
    next(() => { reset(); resumeStory = false; showLoading(card(maps.current), 3); enter(); });
  });
}
$('play').onclick = () => {
  audio.unlock(); leaveSettings(); closeResults();
  if (online.active || !(over || !started || running !== selected)) return enter();
  if (!isStory(selected) || arena.cfg) return load();
  campaign.stop(); campaign.select(selected);
  if (resumeStory || !campaign.saved) { load(); return; }
  confirmBox('Reprendre la mission ?', 'Un point de passage est enregistré. « Annuler » recommence depuis l’introduction.', 'Reprendre').then(r => { resumeStory = r !== false; load(); });
};
document.addEventListener('pointerlockerror', () => { hideLoading(); toast('Capture de la souris refusée : cliquez sur Reprendre.', 'bad'); });
function enter() {
  if (!touch) { renderer.domElement.requestPointerLock(); return; }
  // mobile : pas de partie dans une fenêtre avec barres, sauf si le navigateur n'a pas de plein écran
  enterFullscreen(true).then(ok => {
    if (!ok && document.fullscreenEnabled) return;
    setPlaying(true); (screen.orientation as any).lock?.('landscape')?.catch(() => {});
  }).finally(() => hideLoading());
}
document.addEventListener('pointerlockchange', () => { if (!reading && !tac.open) setPlaying(!!document.pointerLockElement); });
document.addEventListener('visibilitychange', () => { if (document.hidden && input.playing) setPlaying(false); });
bindControls(renderer.domElement, { boost: () => { wantBoost = true; }, hop: () => { wantHop = true; }, look, fire, reload, nade: nadeButton, pin: pinNade, interact, view: toggleView, med: useKit, next: () => swap(), wheel: openWheel, select: n => state.canAct && !emoting && (weaponPick.item ? weaponPick.pick(n) : swap(n)), pause: () => setPlaying(false) });
// réapparition au clavier (la souris est capturée pendant la partie)
addEventListener('keydown', e => { if (input.playing && !e.repeat && !death.final && !online.active && (e.code === 'Enter' || e.code === 'Space') && respawner.request()) e.preventDefault(); });

// aide à la visée tactile
function assist(dt: number) {
  const aim = cam.getWorldDirection(new THREE.Vector3()); let best = .1, dir: THREE.Vector3 | null = null;
  for (const e of field.active) {
    if (e.dead) continue; const d = e.g.position.clone().setY(1.3).sub(cam.position), dist = d.length(), a = aim.angleTo(d.normalize());
    if (a >= best) continue; ray.set(cam.position, d); ray.far = dist;
    if (!ray.intersectObjects(solids, false).length) { best = a; dir = d; }
  }
  if (!dir) return; const k = Math.min(1, dt * 4), yaw = Math.atan2(-dir.x, -dir.z) - cam.rotation.y;
  cam.rotation.y += Math.atan2(Math.sin(yaw), Math.cos(yaw)) * k; cam.rotation.x += (Math.asin(dir.y) - cam.rotation.x) * k;
}
// carte tactique : repère libre ; la souris est libérée tant que la carte est ouverte
const tac = createTacMap({
  canvas: $('map') as HTMLCanvasElement, scene,
  me: () => ({ x: pos.x, z: pos.z, yaw: cam.rotation.y }),
  height: (x, z) => terrain.support(x, z, 60, .05),
  team: () => online.teamPlay,
  send: mark => online.sendMark(mark),
  mates: () => online.tacMarks(),
  opened: (open, dropped) => {
    input.mapping = open; if (touch || dropped) return;
    if (open) document.exitPointerLock(); else if (input.playing && !over && !reading) renderer.domElement.requestPointerLock()?.catch?.(() => setPlaying(false));
  },
});
const ctx = $('map').getContext('2d'); $('map').width = $('map').height = 450; ctx.setTransform(3, 0, 0, 3, 0, 0);
function hud(dt: number) {
  const i = guns.i;
  if (!arena.match && !online.active && campaign.active) matchBar([['Éliminations', `${score.kills}`], ['Temps', clock(campaign.time)], ['Morts', `${death.deaths}/${death.maxDeaths}`]]);
  else if (!arena.match && !online.active) matchBar([['Score', `${score.total}`], ['Éliminations', mission ? `${score.kills}` : `${score.kills}/${WIN_KILLS}`], ['Temps', clock(time)], ['Morts', `${death.deaths}/${death.maxDeaths}`]]);
  const story = campaign.active ? campaign.view() : undefined;
  objectiveHud.update(dt, mission, `Éliminez ${WIN_KILLS} ennemis`, story);
  $('obj').style.display = arena.match || online.active ? 'none' : ''; if (arena.match) arena.hud();
  healthHud.vitals(health, armor, respawner.protection > 0);
  healthHud.death({ state: state.state, timer: respawner.timer, killer: death.killer, score: score.total, kills: score.kills, deaths: death.deaths, max: death.maxDeaths, final: death.final });
  const threat = grenades.find(g => g.m.position.distanceTo(cam.position) < 7), yaw = cam.rotation.y;
  let grenade: number | undefined;
  if (threat) { const dx = threat.m.position.x - pos.x, dz = threat.m.position.z - pos.z; grenade = Math.atan2(dx * Math.cos(yaw) - dz * Math.sin(yaw), -dx * Math.sin(yaw) - dz * Math.cos(yaw)); }
  combatHud(dt, {
    weapon: i, ammo: guns.ammo[i], res: guns.res[i], reload: Math.max(0, guns.reloading), nades, meds: kits.n, healing: kits.healing, spread: guns.w.spread * (input.aiming ? .3 : 1) * (jet.air ? 1.6 : 1), aiming: input.aiming,
    scoped: input.aiming && guns.w.cat === 'sniper' && guns.reloading <= 0, hp: health.hp, maxHp: health.max, alive: state.canAct, grenade,
    canReload: guns.reloading <= 0 && guns.res[i] > 0 && guns.ammo[i] < guns.w.mag, canNade: (nades > 0 || hand.holding) && !online.active, width: renderer.domElement.clientWidth, height: renderer.domElement.clientHeight,
  });
  const kit = state.canAct ? healing.near(pos.x, pos.z) : undefined, full = kits.n >= MED.max, item = state.canAct ? supplies.near(pos.x, pos.z) : undefined;
  const prompt = campaign.active ? campaign.prompt() : null, loot = state.canAct && !online.active && !weaponPick.item ? stock.near(pos.x, y, pos.z) : undefined;
  $('use').style.visibility = prompt || loot || item || (kit && !full) ? 'visible' : 'hidden';
  $('use').classList.toggle('active', !!prompt);
  const key = useKey;
  $('hint').textContent = prompt ? `${prompt} : ${useKey}` : loot ? `${weapons[loot.id].name}${guns.carried.includes(loot.id) ? ' (munitions)' : guns.full ? ' (remplacer)' : ''} : ${useKey}` : kit && !full ? `Récupérer la trousse médicale : ${key}` : item ? `${item.kind === 'station' ? 'Se ravitailler' : LABELS[item.kind]} : ${key}` : kit ? `Sac médical plein (${MED.max})` : !guns.ammo[i] && !guns.res[i] ? 'Munitions épuisées' : '';
  if (!touch && !$('hint').textContent && kits.n && !kits.healing && health.hp < health.max * .6) $('hint').textContent = 'Se soigner : touche H';
  if (nadeHint()) $('hint').textContent = nadeHint();
  if (emoting) $('hint').textContent = touch ? 'Glissez pour tourner la caméra · bougez pour arrêter' : 'Souris : caméra · déplacez-vous pour arrêter · X : autre émote';
  squadUI.update(online.active ? online.mates(pos.x, pos.z) : arena.mates(), donor, kits.healing ? Math.max(.02, kits.progress) : 0, state.canAct);
  document.body.classList.toggle('aim', input.aiming); $('run').classList.toggle('active', input.sprint);
  $('aim').classList.toggle('active', input.aiming); $('duck').classList.toggle('active', !!input.keys.KeyC);
  thrustHud.update(jet, dt, state.canAct && !emoting);
  tac.sync(); ctx.clearRect(0, 0, 150, 150);
  ctx.save(); tac.apply(ctx);
  const grow = tac.open ? tac.view.zoom : 1;
  const dot = (x: number, z: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(75 + x * 1.8 - 2.5 / grow, 75 + z * 1.8 - 2.5 / grow, 5 / grow, 5 / grow); };
  for (const b of boxes) if (b.max.y > 2.5 && b.min.y < 2 && b.max.x - b.min.x < 20 && b.max.z - b.min.z < 20) { ctx.fillStyle = '#8886'; ctx.fillRect(75 + b.min.x * 1.8, 75 + b.min.z * 1.8, (b.max.x - b.min.x) * 1.8, (b.max.z - b.min.z) * 1.8); }
  for (const e of field.active) if (!e.dead && (e.alert > 0 || e.tag || e.commander || (arena.match && !arena.hostile(e)) || Math.hypot(e.x - pos.x, e.z - pos.z) < gear.radar)) dot(e.g.position.x, e.g.position.z, e.commander ? '#ffc414' : arena.match && !arena.hostile(e) ? '#2f8cff' : '#f33');
  if (story?.target) { ctx.strokeStyle = '#ffc414'; ctx.lineWidth = 2 / grow; ctx.beginPath(); ctx.arc(75 + story.target.x * 1.8, 75 + story.target.z * 1.8, 7 / grow, 0, 7); ctx.stroke(); }
  if (mission) { const a = mission.objective.step.at; ctx.strokeStyle = '#ffc414'; ctx.lineWidth = 2 / grow; ctx.beginPath(); ctx.arc(75 + a.x * 1.8, 75 + a.z * 1.8, 7 / grow, 0, 7); ctx.stroke(); }
  if (arena.match?.cfg.mode === 'dom') for (const q of arena.match.zones) dot(q.x, q.z, q.owner === 0 ? '#2f8cff' : q.owner === 1 ? '#ff3b30' : '#ddd');
  if (arena.match?.cfg.mode === 'ctf') for (const f of arena.match.flags) dot(f.x, f.z, f.team ? '#ff3b30' : '#2f8cff');
  ctx.save(); ctx.translate(75 + pos.x * 1.8, 75 + pos.z * 1.8); ctx.rotate(-cam.rotation.y); ctx.scale(1 / grow, 1 / grow); ctx.fillStyle = '#3cf';
  ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 5); ctx.lineTo(-5, 5); ctx.fill(); ctx.restore();
  ctx.restore(); tac.draw(ctx);
  tac.frame(third ? tps.cam : cam, state.canAct && !emoting);
}
// le réveillon : le ciel s'allume, et à minuit l'année change toute seule sans recharger la map
let salute = 0;
function rocket(d: number, high: number) {
  const a = Math.random() * Math.PI * 2, c = EVENT.colors.fireworks;
  fx.firework(new THREE.Vector3(pos.x * .3 + Math.cos(a) * d, high + Math.random() * 18, pos.z * .3 + Math.sin(a) * d), c[Math.floor(Math.random() * c.length)]); audio.firework();
}
function celebrate(dt: number) {
  const [lo, hi] = EVENT.effects.rocketEvery, year = eventYear();
  if (yearSign) {
    if (yearSign.year !== year && !yearSign.busy && yearSign.set(year)) { salute = EVENT.effects.transitionRockets; nextRocket = 0; refreshNames(); objectiveHud.announce(`BONNE ANNÉE ${year}`, 'La place passe à la nouvelle année'); }
    yearSign.update(dt);
  }
  if ((nextRocket -= dt) > 0) return;
  // pendant le passage, une salve juste au-dessus des chiffres
  if (salute > 0) { salute--; nextRocket = .22; const c = EVENT.colors.fireworks; fx.firework(new THREE.Vector3(12 + (Math.random() - .5) * 14, 9 + Math.random() * 8, 12 + (Math.random() - .5) * 8), c[salute % c.length]); audio.firework(); return; }
  nextRocket = lo + Math.random() * (hi - lo); rocket(45 + Math.random() * 25, 20);
}
function update(dt: number) {
  // pendant une cinématique ou une lecture, le monde de jeu est figé
  if (campaign.busy) { stopEmote(); wheel.close(); campaign.update(dt); cam.children.forEach(c => c.visible = false); tps.hide(); myTag.hide(); labelBots(cam.position, false); third = false; $('scope').style.display = 'none'; return; }
  time += dt; guns.tick(dt); state.tick(dt); respawner.tick(dt); healing.tick(dt);
  if (supplies.tick(dt, pos.x, pos.z, state.canAct ? owner : undefined)) { feed(`Grenades récupérées (${nades}/4)`); sound(700, .2); }
  // trousses : ramassage automatique tant que le sac n'est pas plein
  if (state.canAct && !online.active && kits.n < MED.max) { const k = healing.near(pos.x, pos.z, 1.3); if (k && healing.take(k)) { kits.add(); feed(`Trousse médicale récupérée (${kits.n}/${MED.max})`); sound(900, .25); } }
  if (ending > 0 && (ending -= dt) <= 0) return end('DÉFAITE');
  // en ligne, c'est le serveur qui termine le soin
  if (!online.active && state.canAct && kits.tick(dt)) { const got = health.heal(MED.heal * (1 + gear.heal)); feed(`Soins : +${Math.ceil(got)} PV`); sound(900, .25); }
  const alive = state.canAct, k = input.keys, crouch = k.KeyC || k.ControlLeft;
  const f = +!!k.KeyW - +!!k.KeyS - input.jy, r = +!!k.KeyD - +!!k.KeyA + input.jx;
  if (emoting) {
    input.aiming = input.firing = false;
    // interruption immédiate au premier déplacement, saut ou accroupissement
    if (!alive || Math.hypot(f, r) > .15 || k.Space || crouch || kits.healing || (emoting.t += dt) >= emoting.length) stopEmote();
  }
  const moving = alive && Math.hypot(f, r) > .1, sprint = moving && f > .3 && !crouch && !kits.healing && !input.aiming && !input.firing && (k.ShiftLeft || input.sprint || input.jy < -.95);
  if (alive && arena.match?.state !== 'COUNTDOWN' && !(online.active && online.frozen)) {
    const a = cam.rotation.y, len = Math.max(1, Math.hypot(f, r)), speed = dt * (crouch ? 2.5 : sprint ? 8 : 5) * (1 + gear.speed) * guns.w.mobility * (kits.healing ? .6 : 1) / len;
    // direction voulue dans le monde : le joystick (ou les touches) relatif à la caméra
    const wx = (r * Math.cos(a) - f * Math.sin(a)) / len, wz = (-f * Math.cos(a) - r * Math.sin(a)) / len;
    jet.y = y; recharge(jet, dt);
    if (wantBoost) { if (boost(jet, wx, wz)) ignite(wx, wz); else if (blocked(jet) !== 'cool') hop(jet); }
    else if (wantHop) hop(jet);
    if (!jet.air) {
      const ox = pos.x, oz = pos.z, dx = wx * len * speed, dz = wz * len * speed;
      if (free(pos.x + dx, pos.z, y)) pos.x += dx;
      if (free(pos.x, pos.z + dz, y)) pos.z += dz;
      const ground = terrain.support(pos.x, pos.z, y, .3);
      if (ground < y - .05) Object.assign(jet, { air: true, jet: false, top: y, vy: 0, vx: (pos.x - ox) / Math.max(dt, .001), vz: (pos.z - oz) / Math.max(dt, .001) }); // bord franchi : on tombe avec son élan
      else y = ground;
      if (moving && !jet.air && (stride += dt * (sprint ? 3.1 : crouch ? 1.6 : 2.3)) >= 1) { stride = 0; audio.footstep(y > .5 ? 'wood' : GROUND[maps.current], crouch ? .35 : sprint ? 1.2 : .8); }
    }
    if (jet.air) { jet.y = y; const step = fly(jet, pos, wx, wz, dt, terrain); y = jet.y; if (step.landed !== undefined) touchdown(step.landed); }
    fought += dt;
    if (input.firing && guns.w.auto) fire();
    if (!guns.ammo[guns.i] && guns.cool <= 0) reload();
    for (const h of hazards) if (!online.active && maps.current === 0 && (h.cool -= dt) <= 0 && y < 1 && Math.hypot(h.x - pos.x, h.z - pos.z) < h.radius) { h.cool = h.every; hurt({ name: h.name }, h.damage, 'environment', { x: h.x, y: 0, z: h.z }); }
  } else if (!alive) { fall = Math.min(1, fall + dt * 1.8); y = Math.max(terrain.support(pos.x, pos.z, y), y - dt * 6); }
  wantBoost = wantHop = false; push = Math.max(0, push - dt * 2.8); landing = Math.max(0, landing - dt * 3.6); dip = Math.max(0, dip - dt * 4);
  // mort : la caméra s'affaisse et bascule en douceur
  const eyes = alive ? (crouch ? EYE_LOW : EYE) : EYE - 1.45 * fall * fall;
  cam.position.set(pos.x, y + eyes - Math.sin(Math.min(1, dip) * Math.PI) * .16, pos.z); audio.listener(pos.x, y + eyes, pos.z, cam.rotation.y); feedback.update(dt, pos.x, pos.z, cam.rotation.y);
  cam.rotation.z = alive ? feedback.roll : .5 * fall * fall;
  cam.fov += ((input.aiming ? guns.w.fov : (sprint ? 82 : 75) + push * 7) - cam.fov) * Math.min(1, dt * 12); cam.updateProjectionMatrix();
  if (touch && alive && (input.firing || input.aiming)) assist(dt);
  view.update(dt, {
    nade: nadeView(),
    weapon: guns.i, aiming: input.aiming, speed: moving ? (sprint ? 8 : 5) : .4, sprint: !!sprint, swap: guns.switching / .35, need: Math.min(guns.w.mag - guns.ammo[guns.i], guns.res[guns.i]),
    reload: guns.reloading > 0 ? 1 - guns.reloading / guns.w.rel : -1, heal: kits.healing ? kits.progress : -1,
  });
  const scoped = alive && input.aiming && guns.w.cat === 'sniper' && guns.reloading <= 0;
  // la lunette du fusil de précision repasse toujours en vue subjective
  third = !!emoting || (!!settings.camtps && thirdAllowed() && !scoped);
  cam.children.forEach(c => c.visible = alive && !scoped && !third); $('scope').style.display = scoped ? 'block' : 'none';
  if (third) {
    const pace = moving ? (crouch ? 2.5 : sprint ? 8 : 5) / Math.max(1, Math.hypot(f, r)) : 0;
    tps.update(dt, { x: pos.x, y, z: pos.z, alive, crouch: !!crouch, aiming: input.aiming, fwd: jet.air ? -jet.vx * Math.sin(cam.rotation.y) - jet.vz * Math.cos(cam.rotation.y) : f * pace, side: jet.air ? -(jet.vx * Math.cos(cam.rotation.y) - jet.vz * Math.sin(cam.rotation.y)) : -r * pace, reload: kits.healing ? kits.progress * 3 % 1 : guns.reloading > 0 ? 1 - guns.reloading / guns.w.rel : -1, weapon: guns.i, air: jet.air, vy: jet.vy, push, land: landing }, cam, emoting ? { id: emoting.id, t: emoting.t, yaw: orbit.yaw, pitch: orbit.pitch } : undefined);
    tps.grenade(!hand.holding ? -1 : hand.phase === 'throwing' ? .45 + .55 * hand.swing / NADE.swing : .45 * hand.power);
  } else tps.hide();
  if (third && state.canAct) { myTag.set(career.tag, (online.active && online.myName) || playerName()); myTag.place(pos.x, y + 2.05, pos.z, tps.cam.position, 30, .8); } else myTag.hide();
  stock.tick(dt);
  const gunNear = state.canAct && !online.active ? stock.near(pos.x, y, pos.z) : undefined;
  if (weaponPick.item && (!state.canAct || !weaponPick.item.active || Math.hypot(weaponPick.item.x - pos.x, weaponPick.item.z - pos.z) > 3)) weaponPick.close();
  updateWeapons.update(time, gunNear);
  animateProps(time); updateMedkits(time, pos); updatePickups(time, pos); if (moving && sprint && y < .1 && (stepDust -= dt) <= 0) { stepDust = .22; fx.dust(pos.x, pos.z); }
  fx.update(dt, third ? tps.cam : cam, renderer.domElement.height, health.hp);
  cam.updateMatrixWorld();
  memory.tick(dt);
  tickNade(dt);
  if (maps.current === NEWYEAR) celebrate(dt);
  if (online.active) online.update(dt, { x: pos.x, y, z: pos.z, yaw: cam.rotation.y, pitch: cam.rotation.x, move: local.move, combat: local.combat, weapon: guns.w.name, spare: guns.res.slice(0, BASE_WEAPONS) }, third ? tps.cam.position : cam.position);
  else if (arena.match) { arena.update(dt, e => audio.shot(e.weapon, Math.hypot(e.x - pos.x, e.z - pos.z))); if (arena.match.state === 'FINISHED') return end(''); }
  else for (const e of enemies) {
    // un allié escorté plus proche que le joueur attire le tir
    const ally = campaign.active ? campaign.prey(e) : null, aim = ally ? ally.eye : cam.position;
    e.update(dt, aim, ally ? true : state.canAct, d => { audio.shot(e.weapon, Math.hypot(e.x - pos.x, e.z - pos.z)); fought = 0;
      const from = new THREE.Vector3(e.x, 1.5, e.z), to = aim.clone(); if (!d) { to.x += Math.random() * 3 - 1.5; to.y -= Math.random(); to.z += Math.random() * 3 - 1.5; } fx.tracer(from, to);
      if (d) { if (ally) ally.hurt(d); else hurt({ name: e.name }, d, 'bullet', { x: e.x, y: 1.3, z: e.z }); } });
  }
  for (const e of field.active) e.lod(cam.position);
  labelBots((third ? tps.cam : cam).position, !online.active);
  if (campaign.active && !over) { campaign.update(dt); if (campaign.active) { const v = campaign.view().target; field.mark(v, 1.2); } if (campaign.busy) return; }
  sites.update(time, arena.match?.cfg.mode === 'dom' ? arena.match.zones : undefined, mission?.mission.id === 'ironshield' ? mission.index : undefined);
  for (const e of field.active) if (!e.dead && e.spotted()) events.emit('enemy-detected', { x: e.x, z: e.z });
  for (let i = grenades.length - 1; i >= 0; i--) {
    const n = grenades[i]; flyStep(n.m.position, n.v, dt, blockedAt);
    // la mèche continue de biper en vol, moins fort avec la distance
    if (n.beep !== undefined && (n.beep -= dt) <= 0 && n.t > 0) { n.beep = beepGap(n.t); if (n.m.position.distanceTo(cam.position) < 30) audio.fuse(1 - n.t / NADE.fuse); }
    n.m.rotation.x += dt * 9; if (n.v.lengthSq() > 4) fx.trail(n.m.position);
    if (n.t < 1.5 && !n.m.userData.seen) { n.m.userData.seen = true; grenadeAt(n.m.position.x, n.m.position.z); } // les soldats proches la voient et s'écartent
    if ((n.t -= dt) > 0) continue;
    const at = n.m.position;
    fx.explosion(at, maps.current === 0 && (Math.abs(at.x) < 4 || Math.abs(at.z) < 3), cam.position);
    for (const e of field.active) if (!e.dead && e.g.position.distanceTo(at) < 6) fx.dust(e.g.position.x, e.g.position.z);
    if (n.by) { // lancée par un soldat : ses camarades ne risquent rien, les murs protègent le joueur
      arena.blast(n.by, at, 5.5, 90);
      const eye = cam.position, d = eye.distanceTo(at);
      if (d < 5.5 && arena.hitsPlayer(n.by) && lineOfSight(at, eye)) hurt({ name: arena.match ? arena.nameOf(n.by) : n.by.name }, Math.round(70 * (1 - d / 7)), 'grenade', at);
    } else {
      exploits.blast(true);
      for (const e of field.active) if (e.g.position.distanceTo(at) < 6) damage(e, 120, 'grenade', at, 1, 'Grenade');
      exploits.blast(false);
      field.blast(at.x, at.z, 200, 'Grenade');
      if (campaign.active) campaign.blast(at);
      if (cam.position.distanceTo(at) < 5) hurt(player, 60, 'grenade', at);
    }
    sound(90, .6); sound(45, 1); sound(600, .07); noise(n.m.position.x, n.m.position.z, 45); n.m.removeFromParent(); grenades.splice(i, 1);
  }  if (mission && !over) {
    mission.update(dt);
    if (mission.status !== 'ACTIVE') { // échec par mort : on laisse voir l'écran de mort
      if (mission.status === 'COMPLETED' || state.canAct) return end('');
      if (ending <= 0) ending = 3;
    }
    const o = mission.objective.step; field.mark(o.at, o.r);
  }

}
place(SPAWNS[0]); showMenu(); buildShell();
playMenu = createPlayMenu($('page-play'), {
  missions, done: () => campaign.done, selected: () => selected, arena: () => !!arena.cfg, running: () => started && !over && !!running,
  pick: choose, launch: id => { if (id !== selected || arena.cfg) choose(id); $('play').click(); },
  shown: syncNav,
});
onPlayTab(tab => playMenu!.open(tab)); onNews(() => campaign.done);
createTraining($('page-training'), cfg => { arena.cfg = cfg; arena.match = null; running = ''; $('msg').textContent = ''; showMenu(); $('play').click(); });
showMenu();
watchViewport(resize);
initUI(() => { clearInput(); tac.sync(); });
const interrupted = () => { if (touch && input.playing && ((document.fullscreenEnabled && !document.fullscreenElement) || innerHeight > innerWidth)) setPlaying(false); };
document.addEventListener('fullscreenchange', interrupted); addEventListener('resize', interrupted);
const stage = menuScene(scene); let hd = -1;
const wardrobe = createWardrobe(renderer, name => audio.play(name));
// ambiance selon le lieu, musique selon ce qui se passe
const AMBIENCE: Ambience[] = ['base', 'desert', 'industry', 'forest', 'desert', 'base', 'base'], GROUND: Surface[] = ['concrete', 'sand', 'concrete', 'grass', 'snow', 'concrete', 'concrete'];
let fought = 99, stride = 0, finale: 'victory' | 'defeat' | null = null;
function soundscape() {
  const wx = !started || over || online.active ? 'none' : atmosphere.kind === 'pluie' ? 'rain' : atmosphere.kind === 'poussiere' ? 'wind' : 'none';
  audio.weather(wx, campaign.active && campaign.ambience() === 'indoor');
  if (!started || over) { audio.music(over && finale ? finale : 'menu'); audio.ambience('menu'); return; }
  if (campaign.active) { audio.ambience(campaign.ambience()); audio.music(!state.canAct ? 'tension' : campaign.music(fought)!); return; }
  audio.ambience(AMBIENCE[maps.current]); audio.music(!state.canAct || health.hp < 30 ? 'tension' : fought < 6 ? 'combat' : 'explore');
}
events.on('objective-completed', () => audio.play('objective'));
events.on('secondary-completed', () => audio.play('objective'));
addEventListener('click', e => { if ((e.target as HTMLElement).closest?.('button')) audio.play('click'); });
const suit = () => { stage.wear(bank.wallet.outfit); view.dress(bank.wallet.outfit); tps.dress(bank.wallet.outfit); }; bank.onChange(suit); suit();
onPage((id, tab) => wardrobe.open(id === 'gear' || id === 'shop' ? id : '', tab));
setTimeout(() => {
  const host = document.createElement('div'); host.className = 'gun-host';
  buildLoadout(host, renderer, n => { guns.start = n; if (!started || over) guns.i = n; });
  wardrobe.build('gear', $('page-gear'), [['soldier', 'Soldat'], ['weapons', 'Armes'], ['emotes', 'Émotes']], host);
  wardrobe.build('shop', $('page-shop'), [['items', 'Articles'], ['wallet', 'Portefeuille']]);
  mapPreview(renderer); modeArt(renderer); playIntro(() => { introOn = false; }); }, 100);
let last = performance.now(), shadows = -1, shownUi = '', introOn = true;
renderer.setAnimationLoop((now: number) => {
  if (introOn) { audio.music('none'); audio.ambience('none'); return; } // menu non dessiné et sons du jeu muets tant que l'intro joue
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (input.playing && !over && !reading) { update(dt); syncPlayers(dt); if (!over) { if (!campaign.busy) hud(dt); if (online.active) online.hud(); } }
  if (shadows !== settings.shadows) { shadows = settings.shadows; for (const o of scene.children) if ((o as THREE.DirectionalLight).isDirectionalLight) o.castShadow = !!shadows; renderer.shadowMap.needsUpdate = true; }
  fx.density(settings.fxq);
  if (hd !== settings.hd) { hd = settings.hd; renderer.setPixelRatio(hd ? Math.min(devicePixelRatio, touch ? 1.35 : 1.75) : 1); resize(); }
  // décor du menu tant qu'aucune partie n'est en cours ; en pause, on garde la vue du joueur
  const idle = !input.playing && (!started || over);
  stage.show(idle); cam.visible = !idle; if (idle) { tps.hide(); myTag.hide(); labelBots(cam.position, false); }
  // le ciel avance avec la partie (figé en pause) ; la nuit et le mauvais temps réduisent la vue des soldats en solo
  atmosphere.update(input.playing ? dt : 0, idle ? stage.camera(now / 1000) : campaign.busy ? campaign.cinema.cam : third ? tps.cam : cam, idle);
  visibility.k = online.active ? 1 : atmosphere.sight;
  heli.visible = !campaign.active; // la campagne a son propre appareil
  audio.rotor(started && !over && input.playing && heli.visible ? heli.position : campaign.active && input.playing && campaign.choppers ? campaign.choppers : null);
  soundscape();
  updateUI({ playing: input.playing, started, over, canAct: state.canAct, respawning: state.state === 'RESPAWNING' });
  const ui = document.body.dataset.ui ?? '';
  if (ui !== shownUi) { shownUi = ui; if (ui === 'pause') showPause(); if (ui === 'menu' || ui === 'end') document.body.classList.remove('pause-sub'); }
  if (!input.playing && wardrobe.render(dt, now / 1000)) return;
  if (campaign.busy && !idle) { campaign.cinema.resize(cam.aspect); renderer.render(scene, campaign.cinema.cam); return; }
  renderer.render(scene, idle ? stage.camera(now / 1000) : third ? tps.cam : cam);
});
