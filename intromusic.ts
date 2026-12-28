// Musique de l'intro : marche militaire originale synthétisée (aucun fichier audio à charger)
// Tambour de marche, timbales, nappe grave, thème de cuivres en ré mineur, accord final.
export function composeMusic(sr: number, total: number, hits: number[], stamps: number[], end: number) {
  const out = new Float32Array(Math.ceil(sr * total));
  let seed = 7; const noise = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;
  function add(at: number, dur: number, f: (t: number) => number) {
    const i0 = Math.max(0, Math.round(at * sr)), n = Math.min(Math.round(dur * sr), out.length - i0);
    for (let i = 0; i < n; i++) out[i0 + i] += f(i / sr);
  }
  const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
  const timpani = (at: number, a: number, f = 73) => add(at, .7, t => a * Math.sin(2 * Math.PI * f * t * (1 + .25 * Math.exp(-t * 18))) * Math.exp(-t * 6) + a * .25 * noise() * Math.exp(-t * 60));
  const snare = (at: number, a: number) => { let prev = 0; add(at, .14, t => { const x = noise(), y = x - prev * .7; prev = x; return a * (y * .7 + Math.sin(2 * Math.PI * 190 * t) * .4) * Math.exp(-t * 32); }); };
  // cuivre : harmoniques en dents de scie, adoucies, avec vibrato
  function brass(at: number, dur: number, midi: number, a: number) {
    const f = hz(midi); let low = 0;
    add(at, dur + .12, t => {
      const env = Math.min(1, t / .045) * (t > dur ? Math.max(0, 1 - (t - dur) / .12) : 1), ph = f * t + .0035 * f / 5.5 * Math.sin(2 * Math.PI * 5.5 * t);
      let s = 0; for (const d of [0, .0022]) s += 2 * ((ph * (1 + d)) % 1) - 1;
      low += (s - low) * Math.min(1, (900 + 2600 * env) * 2 * Math.PI / sr);
      return a * env * low * .5;
    });
  }
  const beat = .5; // 120 battements par minute
  const fin = Math.floor((end - .2) / beat) * beat + .2;
  // nappe grave qui monte
  for (const [m, a] of [[38, .11], [45, .06]]) brass(0, fin, m, a);
  // thème : [note MIDI, durée en temps]
  const theme: [number, number][] = [[62, 1], [62, .5], [62, .5], [65, 1.5], [64, .5], [62, 1], [69, 2], [67, 1], [65, .5], [67, .5], [69, 1.5], [70, .5], [69, 1], [67, 1], [65, 1], [67, 1], [69, 2], [72, 1], [70, 1], [69, 1], [73, 1]];
  let t = .2;
  for (const [m, len] of theme) {
    const d = len * beat; if (t >= fin - .05) break;
    brass(t, Math.min(d, fin - t) * .9, m, .2); brass(t, Math.min(d, fin - t) * .9, m - 12, .12); t += d;
  }
  // percussions de marche, de plus en plus fortes
  for (let n = 0, at = .2; at < fin - .05; n++, at += beat) {
    const v = .6 + .4 * at / fin;
    if (n % 2 === 0) timpani(at, .42 * v); else timpani(at, .2 * v, 55);
    snare(at, .2 * v); snare(at + beat * .5, .12 * v); snare(at + beat * .75, .09 * v);
  }
  for (let i = 0; i < 16; i++) snare(fin - .8 + i * .05, .05 + i * .012); // roulement
  // accord héroïque (ré majeur) et cymbale
  for (const [m, a] of [[38, .2], [50, .18], [57, .16], [62, .16], [66, .13], [69, .11]]) brass(fin, 2, m, a);
  timpani(fin, .7); timpani(fin + .25, .4); timpani(fin + .5, .55);
  add(fin, 1.8, s => .16 * noise() * Math.exp(-s * 2.6));
  // impacts synchronisés avec les lettres
  for (const h of hits) { timpani(h, .55, 95); add(h, .08, s => .25 * noise() * Math.exp(-s * 55)); }
  for (const s of stamps) timpani(s, .45, 120);
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * 1.1) * .85 * Math.min(1, (total - i / sr) / .5);
  return { samples: out, finale: fin };
}
