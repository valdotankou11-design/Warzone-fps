// SettingsManager : réglages par catégorie, aperçu immédiat, « Appliquer » pour enregistrer sur l'appareil
import { el, button, toast, confirmBox } from './kit';
import { TIMES, WEATHERS } from './weather';

type Def = { key: string; label: string; cat: string; def: number; min?: number; max?: number; step?: number; show?: (v: number) => string };
const pct = (v: number) => `${Math.round(v * 100)} %`, times = (v: number) => `× ${v.toFixed(2)}`;
const defs: Def[] = [ // sans min/max : case à cocher
  { key: 'hd', label: 'Haute résolution', cat: 'Graphismes', def: 1 },
  { key: 'shadows', label: 'Ombres', cat: 'Graphismes', def: 1 },
  { key: 'fxq', label: 'Densité des effets (particules, débris)', cat: 'Graphismes', def: 1, min: .3, max: 1, step: .05, show: pct },
  { key: 'vol', label: 'Volume général', cat: 'Audio', def: .5, min: 0, max: 1, step: .05, show: pct },
  { key: 'volmusic', label: 'Volume de la musique', cat: 'Audio', def: .7, min: 0, max: 1, step: .05, show: pct },
  { key: 'volamb', label: 'Volume de l’ambiance', cat: 'Audio', def: .8, min: 0, max: 1, step: .05, show: pct },
  { key: 'volvoice', label: 'Volume de la voix (narration)', cat: 'Audio', def: .8, min: 0, max: 1, step: .05, show: pct },
  { key: 'volgun', label: 'Volume des armes', cat: 'Audio', def: 1, min: 0, max: 1, step: .05, show: pct },
  { key: 'volfx', label: 'Volume des effets (impacts, explosions, objets)', cat: 'Audio', def: 1, min: 0, max: 1, step: .05, show: pct },
  { key: 'sens', label: 'Sensibilité de la caméra (souris et tactile)', cat: 'Commandes', def: 2, min: .5, max: 4, step: .05, show: times },
  { key: 'ads', label: 'Sensibilité de visée', cat: 'Commandes', def: .7, min: .2, max: 1.5, step: .05, show: times },
  { key: 'jetkey', label: 'Touche de propulsion (PC)', cat: 'Commandes', def: 0, min: 0, max: 4, step: 1, show: v => ['Espace', 'A (AZERTY) / Q', 'B', 'Maj droite', 'Clic molette'][v] },
  { key: 'invert', label: 'Inverser la vue verticale', cat: 'Commandes', def: 0 },
  { key: 'size', label: 'Taille des boutons tactiles', cat: 'Commandes', def: 1, min: .8, max: 1.2, step: .05, show: pct },
  { key: 'opacity', label: 'Opacité des boutons tactiles', cat: 'Commandes', def: .9, min: .3, max: 1, step: .05, show: pct },
  { key: 'swap', label: 'Commandes tactiles en miroir', cat: 'Commandes', def: 0 },
  { key: 'time', label: 'Heure de la partie (solo)', cat: 'Monde', def: 0, min: 0, max: 4, step: 1, show: v => TIMES[v] },
  { key: 'weather', label: 'Météo (solo)', cat: 'Monde', def: 0, min: 0, max: 6, step: 1, show: v => WEATHERS[v] },
  { key: 'hud', label: 'Taille du HUD', cat: 'Interface', def: 1, min: .8, max: 1.2, step: .05, show: pct },
  { key: 'showmap', label: 'Afficher la minicarte', cat: 'Interface', def: 1 },
  { key: 'showfeed', label: 'Afficher le journal des éliminations', cat: 'Interface', def: 1 },
  { key: 'showboard', label: 'Afficher le mini classement (PC)', cat: 'Interface', def: 1 },
  { key: 'camtps', label: 'Vue à la troisième personne (touche V)', cat: 'Gameplay', def: 0 },
  { key: 'diff', label: 'Difficulté des bots', cat: 'Gameplay', def: 2, min: 1, max: 3, step: 1, show: v => ['Facile', 'Normale', 'Difficile'][v - 1] },
];
const NOTES: Record<string, string> = {
  Monde: '« Cycle » : la journée avance pendant la partie jusqu’au soir puis à la nuit. « Variable » : la météo est tirée selon la map. La nuit, la pluie, le brouillard et la poussière réduisent aussi la vue des soldats. En ligne : toujours de jour et dégagé, pour que tout le monde voie pareil.',
  Audio: 'La musique démarre au premier contact avec l’écran (règle des navigateurs). La voix utilise la synthèse vocale de l’appareil.',
  Commandes: 'PC : ZQSD/WASD bouger · Maj sprint · C accroupi · Espace propulsion (réglable ci-dessus ; appuyez de nouveau en l’air) · Clic tirer · Clic droit viser · R recharger · 1-4 armes · G grenade · E interagir · V changer de vue · M carte et marqueur · Tab scores · Échap pause. Les autres touches ne sont pas réassignables.',
};

export const settings: Record<string, number> = {};
let saved: Record<string, number> = {};
try { saved = JSON.parse(localStorage.getItem('wz') ?? '{}') ?? {}; } catch { /* stockage indisponible */ }
const clean = (d: Def, v: unknown) => typeof v !== 'number' || !Number.isFinite(v) ? d.def : d.min === undefined ? +!!v : Math.min(d.max!, Math.max(d.min, v));
for (const d of defs) settings[d.key] = saved[d.key] = clean(d, saved[d.key]);

function preview() {
  const s = document.documentElement.style; s.setProperty('--s', '' + settings.size); s.setProperty('--o', '' + settings.opacity); s.setProperty('--hud-s', '' + settings.hud);
  const c = document.body.classList;
  c.toggle('swap', !!settings.swap); c.toggle('no-map', !settings.showmap); c.toggle('no-feed', !settings.showfeed); c.toggle('no-board', !settings.showboard);
}
function store() {
  try { localStorage.setItem('wz', JSON.stringify(saved)); return true; } catch { toast('Impossible d’enregistrer : le stockage de l’appareil est indisponible.', 'bad'); return false; }
}
const dirty = () => defs.some(d => settings[d.key] !== saved[d.key]);
let paint = () => {};
// réglage choisi ailleurs que dans la page (difficulté d'un match) : enregistré tout de suite
export function commit(key: string, value: number) { settings[key] = saved[key] = value; store(); paint(); }
// on quitte la page sans appliquer : retour aux valeurs enregistrées
export function leaveSettings() {
  if (!dirty()) return;
  Object.assign(settings, saved); preview(); paint(); toast('Modifications non appliquées annulées.', 'info');
}

export function buildSettings(page: HTMLElement) {
  const cats = [...new Set(defs.map(d => d.cat))], tabs = el('div', 'tabs'), panels: HTMLElement[] = [], inputs = new Map<string, [HTMLInputElement, HTMLOutputElement]>();
  tabs.setAttribute('role', 'tablist');
  const open = (n: number) => { panels.forEach((p, i) => p.hidden = i !== n); [...tabs.children].forEach((b, i) => b.setAttribute('aria-selected', `${i === n}`)); };
  cats.forEach((cat, n) => {
    const tab = el('button', '', cat); tab.type = 'button'; tab.setAttribute('role', 'tab'); tab.onclick = () => open(n); tabs.append(tab);
    const panel = el('div', 'panel'); panels.push(panel);
    if (cat === 'Graphismes') {
      const row = el('div', 'row');
      const preset = (label: string, v: Record<string, number>) => row.append(button(label, () => { Object.assign(settings, v); preview(); paint(); }, 'small'));
      preset('Performance (mobile)', { hd: 0, shadows: 0, fxq: .45 }); preset('Équilibré', { hd: 0, shadows: 1, fxq: .7 }); preset('Qualité', { hd: 1, shadows: 1, fxq: 1 });
      panel.append(row);
    }
    for (const d of defs.filter(d => d.cat === cat)) {
      const row = el('label', 'opt'), i = el('input'), out = el('output'), check = d.min === undefined;
      i.type = check ? 'checkbox' : 'range'; i.name = d.key;
      if (!check) Object.assign(i, { min: `${d.min}`, max: `${d.max}`, step: `${d.step}` });
      i.oninput = () => { settings[d.key] = check ? +i.checked : +i.value; preview(); paint(); };
      row.append(el('span', '', d.label), i, out); inputs.set(d.key, [i, out]); panel.append(row);
    }
    if (NOTES[cat]) panel.append(el('p', 'hint', NOTES[cat]));
  });
  const bar = el('div', 'apply'), state = el('span', 'state');
  state.setAttribute('role', 'status');
  const undo = button('Annuler', () => { Object.assign(settings, saved); preview(); paint(); }, 'small');
  const apply = button('Appliquer', () => {
    const before = { ...saved }; saved = { ...settings };
    if (store()) toast('Paramètres enregistrés.', 'ok'); else saved = before;
    paint();
  }, 'small primary', 'check');
  const reset = button('Réinitialiser', async () => {
    if (!await confirmBox('Réinitialiser les paramètres ?', 'Tous les réglages reviennent à leurs valeurs par défaut.', 'Réinitialiser')) return;
    for (const d of defs) settings[d.key] = saved[d.key] = d.def;
    preview(); paint(); if (store()) toast('Paramètres réinitialisés.', 'ok');
  }, 'small', 'refresh');
  bar.append(state, reset, undo, apply);
  paint = () => {
    for (const d of defs) { const [i, out] = inputs.get(d.key)!; if (i.type === 'checkbox') i.checked = !!settings[d.key]; else i.value = `${settings[d.key]}`; out.textContent = d.show ? d.show(settings[d.key]) : ''; }
    const changed = dirty(); bar.classList.toggle('dirty', changed); state.textContent = changed ? 'Modifications non enregistrées' : 'Réglages enregistrés'; apply.disabled = undo.disabled = !changed;
  };
  page.append(tabs, ...panels, bar); open(0); paint();
}
preview();
