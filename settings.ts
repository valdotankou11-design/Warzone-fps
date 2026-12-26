// SettingsManager : réglages sauvegardés sur l'appareil
const defs: [string, string, number, number, number][] = [ // clé, libellé, min, max, défaut
  ['sens', 'Sensibilité caméra', .5, 4, 2], ['ads', 'Sensibilité visée', .2, 1.5, .7], ['vol', 'Volume', 0, 1, .5],
  ['size', 'Taille des boutons', .8, 1.2, 1], ['opacity', 'Opacité des boutons', .3, 1, .9],
  ['hd', 'Haute résolution', 0, 1, 1],
  ['invert', 'Inverser la vue verticale', 0, 1, 0], ['swap', 'Commandes en miroir', 0, 1, 0],
  ['diff', 'Difficulté (facile → difficile)', 1, 3, 2]];
export const settings: Record<string, number> = {};
let saved: Record<string, number> = {};
try { saved = JSON.parse(localStorage.getItem('wz') ?? '{}'); } catch { /* stockage indisponible */ }
function apply() {
  const s = document.documentElement.style; s.setProperty('--s', '' + settings.size); s.setProperty('--o', '' + settings.opacity);
  document.body.classList.toggle('swap', !!settings.swap);
  try { localStorage.setItem('wz', JSON.stringify(settings)); } catch { /* ignore */ }
}
for (const [key, label, min, max, def] of defs) {
  settings[key] = saved[key] ?? def;
  const row = document.createElement('label'), i = document.createElement('input'), check = min === 0 && max === 1 && key !== 'vol';
  i.type = check ? 'checkbox' : 'range';
  if (check) i.checked = !!settings[key]; else { i.min = '' + min; i.max = '' + max; i.step = key === 'diff' ? '1' : '.05'; i.value = '' + settings[key]; }
  i.oninput = () => { settings[key] = check ? +i.checked : +i.value; apply(); };
  row.append(label, i); document.getElementById('settings')!.append(row);
}
apply();
