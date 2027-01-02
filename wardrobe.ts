// Personnalisation du soldat et boutique : panneau à droite, soldat en 3D à gauche. Portefeuille compris.
import './wardrobe.css';
import * as THREE from 'three';
import { el, button, chip, toast, confirmBox } from './kit';
import { icon } from './icons';
import { bank } from './bank';
import { Stage, createStage, FOCUS_OF, Focus } from './stage';
import { SLOTS, SLOT_IDS, Slot, Item, Outfit, FINISHES, ITEMS, getItem, getFinish, itemsOf, statsOf, describeEffects, cleanOutfit, DEFAULT_OUTFIT } from './catalog';
import { career } from './career';
import { SHOP_GATE, RANKS } from './progression';
import { PLAYER } from './config';
import { EMOTES, getEmote, unlocked, condition, loadSlots, saveSlots, assign, Emote, Slots } from './emotes';

type Mode = 'gear' | 'shop';
const credits = (n: number) => `${n.toLocaleString('fr-FR')} cr`;
const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
const date = (t: number) => new Date(t).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });

export function createWardrobe(renderer: THREE.WebGLRenderer, sfx: (name: 'buy' | 'equip' | 'deny') => void = () => {}) {
  const stage: Stage = createStage();
  let trial: Outfit = cleanOutfit(bank.wallet.outfit), slot: Slot = 'body', picked = bank.wallet.outfit.body.id;
  let filter = { cat: 'all', state: 'all', sort: 'price' }, mode: Mode | '' = '', sub: 'soldier' | 'weapons' | 'items' | 'wallet' | 'emotes' = 'soldier';
  const can = (e: Emote) => unlocked(e, career.level, s => career.stat(s));
  const store = (() => { try { return localStorage; } catch { return undefined; } })();
  let slots: Slots = loadSlots(store, can), chosen = 'salute';
  const pictures = new Map<string, string>();
  // illustration mise en cache par tenue : la roue et le menu montrent le soldat du joueur
  const pictureKey = (id: string) => id + JSON.stringify(bank.wallet.outfit);
  const picture = (id: string) => {
    const key = pictureKey(id); let url = pictures.get(key);
    if (!url) pictures.set(key, url = stage.emoteThumb(renderer, bank.wallet.outfit, id));
    return url;
  };
  // la liste complète se remplit image par image, sans figer l'écran
  const waiting: [HTMLImageElement, string][] = [];
  const fill = () => { const next = waiting.shift(); if (!next) return; if (next[0].isConnected) next[0].src = picture(next[1]); setTimeout(fill, 16); };
  const show = (img: HTMLImageElement, id: string) => {
    const ready = pictures.get(pictureKey(id)); if (ready) return void (img.src = ready);
    waiting.push([img, id]); if (waiting.length === 1) setTimeout(fill, 60);
  };
  function place(slot: number, id: string | null) {
    const next = assign(slots, slot, id, can);
    if (!next) return toast('Émote verrouillée.', 'bad');
    slots = next; saveSlots(store, slots); sfx('equip'); draw();
  }
  const thumbs = new Map<string, string>(), roots = {} as Record<Mode, HTMLElement>, lists = {} as Record<Mode, HTMLElement>;
  const thumb = (i: Item) => {
    const finish = trial[i.slot].finish, key = i.id + finish;
    let url = thumbs.get(key);
    if (!url) thumbs.set(key, url = stage.thumbnail(renderer, { ...DEFAULT_OUTFIT, back: { id: 'back.none', finish }, ...(i.slot === 'body' ? { helmet: { id: 'helmet.none', finish } } : {}), [i.slot]: { id: i.id, finish } }, i.slot));
    return url;
  };
  const dress = () => stage.dress(trial);

  // ───── Actions ─────
  function equip(i: Item) {
    const finish = bank.ownsFinish(trial[i.slot].finish) ? trial[i.slot].finish : bank.wallet.outfit[i.slot].finish;
    const r = bank.equip(i.slot, i.id, finish);
    if (!r.ok) return toast(r.error, 'bad');
    trial[i.slot] = { id: i.id, finish }; sfx('equip');
  }
  async function buy(i: Item) {
    const r0 = bank.state(i.id);
    if (r0 === 'locked') return toast(`Débloqué au niveau ${SHOP_GATE[i.level]} : continuez à jouer.`, 'bad');
    if (bank.wallet.credits < i.price) { sfx('deny'); return toast(`Crédits insuffisants : il manque ${credits(i.price - bank.wallet.credits)}.`, 'bad'); }
    if (await confirmBox('Confirmer l’achat', `${i.name} pour ${credits(i.price)}. Solde après achat : ${credits(bank.wallet.credits - i.price)}.`, 'Acheter') === false) return;
    const r = bank.buy(i.id);
    if (!r.ok) { sfx('deny'); return toast(r.error, 'bad'); }
    sfx('buy'); toast(`${i.name} ajouté à votre inventaire et équipé.`, 'ok'); equip(i); draw();
  }
  async function buyFinish(id: string) {
    const f = getFinish(id)!;
    if (bank.wallet.credits < f.price) { sfx('deny'); return toast(`Crédits insuffisants : il manque ${credits(f.price - bank.wallet.credits)}.`, 'bad'); }
    if (await confirmBox('Confirmer l’achat', `Finition ${f.name} pour ${credits(f.price)}, utilisable sur tous vos équipements.`, 'Acheter') === false) return;
    const r = bank.buyFinish(id);
    if (!r.ok) return toast(r.error, 'bad');
    sfx('buy'); toast(`Finition ${f.name} débloquée.`, 'ok'); wear(slot, picked, id);
  }
  // essayage immédiat ; enregistré si l'article et la finition sont possédés
  function wear(s: Slot, id: string, finish: string) {
    slot = s; picked = id; trial[s] = { id, finish };
    if (bank.owns(id) && bank.ownsFinish(finish)) { const r = bank.equip(s, id, finish); if (r.ok) sfx('equip'); else toast(r.error, 'bad'); }
    stage.view(FOCUS_OF[s], s === 'back' ? Math.PI - .5 : s === 'arms' ? .8 : .35);
    dress(); draw();
  }

  // ───── Écrans ─────
  function swatches() {
    const row = el('div', 'swatches');
    for (const f of FINISHES) {
      const b = el('button', 'swatch'), owned = bank.ownsFinish(f.id); b.type = 'button';
      b.style.setProperty('--c', hex(f.color)); b.classList.toggle('camo', !!f.camo); b.classList.toggle('sel', trial[slot].finish === f.id); b.classList.toggle('locked', !owned);
      b.title = `${f.name}${owned ? '' : ` · ${credits(f.price)}`}`; b.setAttribute('aria-label', b.title);
      if (!owned) b.innerHTML = icon('lock');
      b.onclick = () => wear(slot, picked, f.id);
      row.append(b);
    }
    return row;
  }
  function card(i: Item) {
    const state = bank.state(i.id), worn = bank.wallet.outfit[i.slot].id === i.id;
    const c = el('button', `item ${state}${worn ? ' worn' : ''}${picked === i.id ? ' sel' : ''}`); c.type = 'button'; c.dataset.id = i.id;
    const img = el('img'); img.alt = ''; img.src = thumb(i); img.draggable = false;
    const body = el('span', 'body'), tags = el('span', 'tags'), effects = describeEffects(i.fx);
    body.append(el('b', '', i.name));
    if (mode === 'shop') body.append(el('small', 'cat', SLOTS[i.slot]));
    body.append(el('small', '', i.desc || (i.price ? '' : 'Inclus')));
    if (effects.length) for (const e of effects) tags.append(chip(e, /−|^$/.test(e) && !/Dégâts/.test(e) ? 'wait' : 'ok'));
    else tags.append(chip('Esthétique'));
    body.append(tags);
    const side = el('span', 'side');
    if (worn) side.append(chip('Équipé', 'ok', 'check'));
    else if (state === 'owned') side.append(chip('Possédé'));
    else if (state === 'locked') side.append(chip(`Niveau ${SHOP_GATE[i.level]}`, 'bad', 'lock'), el('small', '', credits(i.price)));
    else side.append(el('strong', '', credits(i.price)), el('small', '', 'Disponible'));
    c.append(img, body, side);
    c.onclick = () => wear(i.slot, i.id, trial[i.slot].finish);
    return c;
  }
  function footer() {
    const f = el('div', 'foot'), s = statsOf(bank.wallet.outfit), i = getItem(picked)!;
    const stats = el('div', 'facts-row');
    stats.append(chip(`Armure ${Math.min(PLAYER.maxArmor, PLAYER.startArmor + s.armorStart)}`, '', 'shield'), chip(`Vitesse ${Math.round((1 + s.speed) * 100)} %`, '', 'run'), chip(`Réserve ${Math.round((1 + s.reserve) * 100)} %`), chip(`Grenades ${2 + s.nades}`, '', 'nade'), chip(`Armes portées ${4 + s.slots}`));
    if (s.protect) stats.append(chip(`Protection ${Math.round(s.protect * 100)} %`));
    if (s.heal) stats.append(chip(`Soins +${Math.round(s.heal * 100)} %`, '', 'heal'));
    if (s.radar) stats.append(chip(`Détection ${s.radar} m`));
    const act = el('div', 'row');
    const finish = trial[i.slot].finish, state = bank.state(i.id);
    if (state !== 'owned') {
      const b = button(state === 'locked' ? `Niveau ${SHOP_GATE[i.level]} requis` : `Acheter · ${credits(i.price)}`, () => buy(i), 'primary', state === 'locked' ? 'lock' : 'check');
      b.disabled = state === 'locked'; b.dataset.act = 'buy'; act.append(b);
    }
    if (!bank.ownsFinish(finish)) { const fi = getFinish(finish)!, b = button(`Finition ${fi.name} · ${credits(fi.price)}`, () => buyFinish(finish), 'primary', 'check'); b.dataset.act = 'finish'; act.append(b); }
    f.append(stats, el('p', 'hint', 'Effets actifs en solo et en campagne. En ligne, l’équipement est uniquement visuel.'), act);
    return f;
  }
  function draw() {
    if (!mode) return;
    const root = roots[mode];
    const scroll = root.querySelector('.items')?.scrollTop ?? 0, rail = root.querySelector('.rail')?.scrollTop ?? 0;
    root.querySelectorAll(':scope .ward-tabs button').forEach(b => b.setAttribute('aria-selected', `${(b as HTMLElement).dataset.sub === sub}`));
    const list = lists[mode]; list.replaceChildren();
    if (sub === 'weapons') return;
    if (sub === 'wallet') return void list.append(wallet());
    if (sub === 'emotes') return emotes(list, scroll);
    const items = el('div', 'items');
    if (mode === 'gear') {
      const nav = el('div', 'rail');
      for (const s of SLOT_IDS) {
        const b = el('button', s === slot ? 'sel' : '', SLOTS[s]); b.type = 'button'; b.dataset.slot = s;
        b.onclick = () => { slot = s; picked = trial[s].id; stage.view(FOCUS_OF[s], s === 'back' ? Math.PI - .5 : s === 'arms' ? .8 : .35); draw(); list.querySelector('.items')!.scrollTop = 0; };
        nav.append(b);
      }
      items.append(...(slot === 'body' ? [el('p', 'hint', 'Choisissez le soldat que vous incarnez. Le choix change l’apparence seulement, jamais les règles du combat.')] : [swatches()]), ...itemsOf(slot).map(card));
      const cols = el('div', 'cols'); cols.append(nav, items); list.append(cols, footer()); nav.scrollTop = rail;
    } else {
      const bar = el('div', 'filters');
      const select = (label: string, key: keyof typeof filter, options: [string, string][]) => {
        const s = el('select'); s.ariaLabel = label; s.name = key;
        for (const [v, t] of options) s.add(new Option(t, v, false, filter[key] === v));
        s.onchange = () => { filter[key] = s.value; draw(); list.querySelector('.items')!.scrollTop = 0; }; bar.append(s);
      };
      select('Catégorie', 'cat', [['all', 'Toutes les catégories'], ...SLOT_IDS.map(s => [s, SLOTS[s]] as [string, string]), ['camo', 'Camouflages']]);
      select('État', 'state', [['all', 'Tous les états'], ['available', 'Disponibles'], ['owned', 'Possédés'], ['locked', 'Verrouillés']]);
      select('Tri', 'sort', [['price', 'Prix croissant'], ['price-desc', 'Prix décroissant'], ['name', 'Nom'], ['level', 'Niveau']]);
      list.append(bar);
      if (filter.cat === 'camo') {
        const found = FINISHES.filter(f => f.price && (filter.state === 'all' || filter.state === (bank.ownsFinish(f.id) ? 'owned' : 'available')));
        items.append(el('p', 'hint', `Aperçu sur : ${getItem(trial[slot].id)!.name}. Une finition achetée vaut pour tout l’équipement.`), ...found.map(f => {
          const c = el('button', `item${trial[slot].finish === f.id ? ' sel' : ''}`); c.type = 'button'; c.dataset.finish = f.id;
          const sw = el('span', `swatch big${f.camo ? ' camo' : ''}`); sw.style.setProperty('--c', hex(f.color));
          const body = el('span', 'body'); body.append(el('b', '', f.name), el('small', '', f.camo ? 'Motif de camouflage' : 'Couleur unie'));
          const side = el('span', 'side'); side.append(bank.ownsFinish(f.id) ? chip('Possédé') : el('strong', '', credits(f.price)));
          c.append(sw, body, side); c.onclick = () => wear(slot, picked, f.id); return c;
        }));
        if (!found.length) items.append(el('div', 'empty', 'Aucune finition avec ces filtres.'));
      } else {
        const by: Record<string, (a: Item, b: Item) => number> = { price: (a, b) => a.price - b.price, 'price-desc': (a, b) => b.price - a.price, name: (a, b) => a.name.localeCompare(b.name, 'fr'), level: (a, b) => a.level - b.level || a.price - b.price };
        const found = ITEMS.filter(i => i.price && (filter.cat === 'all' || i.slot === filter.cat) && (filter.state === 'all' || bank.state(i.id) === filter.state)).sort(by[filter.sort]);
        items.append(...found.map(card));
        if (!found.length) items.append(el('div', 'empty', 'Aucun article avec ces filtres.'));
      }
      list.append(items, footer());
    }
    items.scrollTop = scroll;
  }
  function emotes(list: HTMLElement, scroll: number) {
    const items = el('div', 'items');
    for (const e of EMOTES) {
      const open = can(e), n = slots.indexOf(e.id);
      const c = el('button', `item ${open ? 'owned' : 'locked'}${chosen === e.id ? ' sel' : ''}`); c.type = 'button'; c.dataset.emote = e.id;
      const img = el('img'); img.alt = `Illustration : ${e.name}`; show(img, e.id); img.draggable = false;
      const body = el('span', 'body'); body.append(el('b', '', e.name), el('small', 'cat', e.family), el('small', '', open ? e.desc : condition(e)));
      const side = el('span', 'side'); side.append(n >= 0 ? chip(`Roue ${n + 1}`, 'ok', 'check') : open ? chip('Disponible') : chip(`Niveau ${e.level}`, 'bad', 'lock'));
      c.append(img, body, side); c.onclick = () => { chosen = e.id; stage.emote(e.id); stage.view('full', .25); draw(); };
      items.append(c);
    }
    const e = getEmote(chosen)!, open = can(e), foot = el('div', 'foot emote-foot'), row = el('div', 'emote-slots');
    foot.append(el('p', '', open ? `${e.name} : choisissez son emplacement sur la roue.` : `${e.name} est verrouillée. ${condition(e)}.`));
    slots.forEach((id, i) => {
      const b = el('button', id === e.id ? 'sel' : ''); b.type = 'button'; b.dataset.slot = `${i}`;
      const held = getEmote(id); b.title = held ? `Emplacement ${i + 1} : ${held.name}` : `Emplacement ${i + 1} : libre`; b.setAttribute('aria-label', b.title);
      if (held) { const img = el('img'); img.src = picture(held.id); img.alt = ''; b.append(img); } else b.textContent = `${i + 1}`;
      // toucher l'emplacement qui porte déjà l'émote la retire
      b.disabled = !open; b.onclick = () => place(i, id === e.id ? null : e.id);
      row.append(b);
    });
    foot.append(row, el('p', 'hint', 'Décorative seulement : on reste vulnérable, et tout déplacement l’interrompt.'));
    list.append(items, foot); items.scrollTop = scroll;
  }
  function wallet() {
    const w = bank.wallet, p = career.progress, box = el('div', 'wallet');
    const head = el('div', 'balance'); head.append(el('small', '', 'Solde VORAKEN CREDITS'), el('b', '', credits(w.credits)), el('small', '', `Total gagné : ${credits(w.earned)}`));
    const bar = el('i', 'bar'), fill = el('b'); fill.style.width = `${Math.round(p.ratio * 100)}%`; bar.append(fill);
    const tier = bank.level + 1, next = ITEMS.filter(i => i.level === tier).map(i => i.name);
    box.append(head, el('h3', '', `Niveau ${p.level} · ${RANKS[career.rank][0]}`), bar,
      el('p', 'hint', next.length ? `Au niveau ${SHOP_GATE[tier]} : ${next.join(', ')}.` : 'Tous les articles sont accessibles.'));
    const table = (title: string, rows: typeof w.rewards, sign: string, empty: string) => {
      box.append(el('h3', '', title));
      if (!rows.length) return box.append(el('div', 'empty', empty));
      const l = el('ul', 'history');
      for (const r of rows.slice(0, 15)) { const li = el('li'); li.append(el('small', '', date(r.at)), el('span', '', r.label), el('b', sign === '+' ? 'plus' : 'minus', `${sign}${credits(r.amount)}`)); l.append(li); }
      box.append(l);
    };
    table('Dernières récompenses', w.rewards, '+', 'Aucune récompense pour l’instant : jouez une partie ou une mission.');
    table('Achats', w.purchases, '−', 'Aucun achat.');
    box.append(el('p', 'hint', 'Le niveau monte avec l’expérience de jeu. La sauvegarde reste sur cet appareil.'));
    return box;
  }
  // zone libre à gauche : glisser pour tourner, pincer ou molette pour zoomer
  function zone() {
    const z = el('div', 'stage-zone'), pointers = new Map<number, { x: number; y: number }>();
    z.setAttribute('aria-label', 'Soldat en 3D : glissez pour tourner, pincez pour zoomer');
    z.onpointerdown = e => { pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); z.setPointerCapture?.(e.pointerId); };
    z.onpointermove = e => {
      const p = pointers.get(e.pointerId); if (!p) return;
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()], before = Math.hypot(a.x - b.x, a.y - b.y); p.x = e.clientX; p.y = e.clientY;
        const after = Math.hypot(a.x - b.x, a.y - b.y); if (after > 1) stage.zoom(before / after);
      } else { stage.rotate((e.clientX - p.x) * .012); p.x = e.clientX; p.y = e.clientY; }
    };
    z.onpointerup = z.onpointercancel = e => pointers.delete(e.pointerId);
    z.addEventListener('wheel', e => stage.zoom(e.deltaY > 0 ? 1.1 : .9), { passive: true });
    const tools = el('div', 'view-tools');
    const tool = (label: string, act: () => void) => { const b = button(label, act, 'small'); b.onpointerdown = e => e.stopPropagation(); tools.append(b); };
    tool('Face', () => stage.view(stage.focus, 0)); tool('Profil', () => stage.view(stage.focus, Math.PI / 2)); tool('Dos', () => stage.view(stage.focus, Math.PI));
    for (const [label, f] of [['Entier', 'full'], ['Tête', 'head'], ['Buste', 'torso'], ['Jambes', 'legs'], ['Pieds', 'feet']] as [string, Focus][]) tool(label, () => stage.view(f));
    tool('+', () => stage.zoom(.85)); tool('−', () => stage.zoom(1.18));
    z.append(tools); return z;
  }
  function build(m: Mode, page: HTMLElement, tabs: [string, string][], extra?: HTMLElement) {
    page.querySelectorAll(':scope>:not(.page-head)').forEach(n => n.remove());
    const panel = el('div', 'ward-panel'), bar = el('div', 'tabs ward-tabs'); bar.setAttribute('role', 'tablist');
    for (const [id, label] of tabs) {
      const b = el('button', '', label); b.type = 'button'; b.dataset.sub = id; b.setAttribute('role', 'tab');
      b.onclick = () => {
        sub = id as typeof sub; page.dataset.sub = sub; reset();
        stage.emote(sub === 'emotes' ? chosen : null); if (sub === 'emotes') stage.view('full', .25); draw();
      }; bar.append(b);
    }
    lists[m] = el('div', 'ward-list');
    panel.append(page.querySelector('.page-head')!, bar, lists[m]);
    if (extra) panel.append(extra);
    page.classList.add('ward'); page.append(zone(), panel); roots[m] = page;
  }
  const reset = () => { trial = cleanOutfit(bank.wallet.outfit); picked = trial[slot].id; dress(); };
  bank.onChange(() => { for (const s of SLOT_IDS) if (bank.owns(trial[s].id) && bank.ownsFinish(trial[s].finish)) trial[s] = { ...bank.wallet.outfit[s] }; dress(); draw(); });
  dress();
  return {
    stage, build, picture,
    // émotes placées sur la roue et encore permises (une émote verrouillée n'y reste jamais)
    wheel: () => slots.map(id => { const e = getEmote(id); return e && can(e) ? e.id : null; }),
    canEmote: (id: string) => { const e = getEmote(id); return !!e && can(e); },
    // ouverture d'une page : on repart de la tenue enregistrée
    open(m: Mode | '', tab?: typeof sub) {
      mode = m; if (!m) { stage.emote(null); return reset(); }
      sub = tab ?? (m === 'gear' ? 'soldier' : 'items'); roots[m].dataset.sub = sub;
      if (m === 'shop') filter = { cat: 'all', state: 'all', sort: 'price' };
      reset(); stage.emote(sub === 'emotes' ? chosen : null);
      const first = m === 'shop' ? ITEMS.filter(i => i.price).sort((a, b) => a.price - b.price).find(i => !bank.owns(i.id)) : undefined;
      if (first) { slot = first.slot; picked = first.id; }
      stage.view('full', .35); draw();
    },
    // vrai quand le soldat doit être rendu derrière le menu ; calcule la zone libre
    render(dt: number, t: number) {
      if (!mode || sub === 'weapons') return false;
      const c = renderer.domElement, panel = roots[mode].querySelector('.ward-panel') as HTMLElement, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight;
      const left = panel.getBoundingClientRect().left;
      stage.update(dt, t, w, h, left > 80 ? left : w);
      renderer.render(stage.scene, stage.cam); return true;
    },
  };
}
