// Chiffres à sept segments et plan de métamorphose d'un chiffre vers un autre (sans moteur 3D : testable).
export type Seg = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g';
//  a : haut · b : haut droit · c : bas droit · d : bas · e : bas gauche · f : haut gauche · g : milieu
export const DIGITS: Record<string, string> = { '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg' };
export const W = 1.3, H = 2.4, T = .28;
// centre du segment dans le repère du chiffre (base en 0) et orientation
export const SLOTS: Record<Seg, { x: number; y: number; flat: boolean }> = {
  a: { x: 0, y: H, flat: true }, b: { x: W / 2, y: H * .75, flat: false }, c: { x: W / 2, y: H * .25, flat: false },
  d: { x: 0, y: 0, flat: true }, e: { x: -W / 2, y: H * .25, flat: false }, f: { x: -W / 2, y: H * .75, flat: false }, g: { x: 0, y: H / 2, flat: true },
};
export const length = (flat: boolean) => flat ? W + T : H / 2 + T;
// stay : le segment reste · move : un segment devenu inutile vole vers sa nouvelle place
// grow : un segment naît · drop : un segment se détache et se dissout
export type Step = { kind: 'stay' | 'move' | 'grow' | 'drop'; from?: Seg; to?: Seg };
// style de la transformation, selon les chiffres en jeu
export type Style = 'none' | 'grow' | 'drop' | 'morph';
export function plan(a: string, b: string): { style: Style; steps: Step[] } {
  const from = [...DIGITS[a]] as Seg[], to = [...DIGITS[b]] as Seg[];
  const steps: Step[] = from.filter(s => to.includes(s)).map(s => ({ kind: 'stay', from: s, to: s }));
  const gone = from.filter(s => !to.includes(s)), born = to.filter(s => !from.includes(s));
  const dist = (p: Seg, q: Seg) => Math.hypot(SLOTS[p].x - SLOTS[q].x, SLOTS[p].y - SLOTS[q].y) + (SLOTS[p].flat === SLOTS[q].flat ? 0 : .4);
  // chaque segment abandonné rejoint la place libre la plus proche
  while (gone.length && born.length) {
    let best = [0, 0], d = Infinity;
    gone.forEach((g, i) => born.forEach((n, j) => { const v = dist(g, n); if (v < d) { d = v; best = [i, j]; } }));
    steps.push({ kind: 'move', from: gone.splice(best[0], 1)[0], to: born.splice(best[1], 1)[0] });
  }
  for (const s of gone) steps.push({ kind: 'drop', from: s });
  for (const s of born) steps.push({ kind: 'grow', to: s });
  const kinds = new Set(steps.map(s => s.kind));
  const style: Style = a === b ? 'none' : kinds.has('move') ? 'morph' : kinds.has('grow') ? 'grow' : 'drop';
  return { style, steps };
}
