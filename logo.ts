// Identité VORAKEN : le mot-symbole où la mascotte tient la place du O, et ses déclinaisons. Tout en vectoriel.
export const BRAND = 'VORAKEN';
export const COLORS = { graphite: '#111613', ivory: '#e8e6da', amber: '#d58b3f' };
const H = 100, GAP = 13;
// lettres sur une hauteur de 100, fût de 24, angles coupés
const LETTERS: Record<string, [width: number, path: string]> = {
  V: [82, 'M0 0H26L41 68L56 0H82L55 100H27Z'],
  R: [74, 'M0 0H52L72 19V45L59 57L74 100H48L36 61H24V100H0ZM24 22V40H44L48 36V26L44 22Z'],
  A: [82, 'M28 0H54L82 100H57L53 83H29L25 100H0ZM34 61H48L41 29Z'],
  K: [78, 'M0 0H24V38L48 0H76L47 47L78 100H50L31 66L24 75V100H0Z'],
  E: [62, 'M0 0H62V22H24V39H55V61H24V78H62V100H0Z'],
  N: [74, 'M0 0H25L50 56V0H74V100H49L24 44V100H0Z'],
};
const MASCOT = 100;
// la mascotte en lettre : casque, lunettes, cagoule et regard, inscrits dans la hauteur d'une capitale
function mascot(mono: boolean) {
  if (mono) return '<path fill-rule="evenodd" d="M50 0C76 0 97 17 97 42V46H99V54H96V72C96 90 76 100 50 100S4 90 4 72V54H1V46H3V42C3 17 24 0 50 0ZM27 17V33H73V17ZM20 53V71H80V53ZM14 44V47H86V44Z"/>'
    + '<ellipse cx="37" cy="64" rx="5" ry="5.5"/><ellipse cx="63" cy="64" rx="5" ry="5.5"/><path d="M24 53l25 6v-3l-22-5zm52 0l-25 6v-3l22-5zM31 22h38v6H31z"/>';
  return '<path fill="#d9a21f" d="M3 48C3 18 24 0 50 0S97 18 97 48Z"/><path fill="#d8412f" d="M44 1h12v13H44z"/>'
    + '<path fill="#a97a12" d="M26 15h48l4 4v13l-4 4H26l-4-4V19z"/><path fill="#20343c" d="M28 19h44v13H28z"/><path fill="#5f8a96" d="M32 21h14l-6 9h-8z"/>'
    + '<path fill="#2a2723" d="M12 48H88V74C88 91 70 100 50 100S12 91 12 74Z"/>'
    + '<path fill="#d9a21f" d="M3 46h15v30l-6 6-9-9zm94 0H82v30l6 6 9-9z"/><path fill="#a97a12" d="M1 42h98v9H1z"/>'
    + '<path fill="#f2c29a" d="M22 53h56l4 5v8l-6 6H24l-6-6v-8z"/>'
    + '<ellipse fill="#1a0f0c" cx="38" cy="63.5" rx="4.6" ry="6"/><ellipse fill="#1a0f0c" cx="62" cy="63.5" rx="4.6" ry="6"/>'
    + '<circle fill="#fff" cx="39.8" cy="61" r="1.6"/><circle fill="#fff" cx="63.8" cy="61" r="1.6"/>'
    + '<path fill="#5a1d12" d="M26 54l22 5v-4.500l-21-4zm48 0l-22 5v-4.500l21-4z"/><path fill="#171614" d="M34 82h32l-4 5H38z"/>';
}
const svg = (box: string, body: string, cls: string, label = BRAND) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" class="${cls}" role="img" aria-label="${label}">${body}</svg>`;

// logo complet : V [mascotte] RAKEN
export function wordmark({ mono = false, color = COLORS.ivory, cls = 'wordmark' } = {}) {
  let x = 0, body = '';
  for (const ch of BRAND) {
    const o = ch === 'O', w = o ? MASCOT : LETTERS[ch][0];
    body += `<g transform="translate(${x})" fill="${color}">${o ? mascot(mono) : `<path fill-rule="evenodd" d="${LETTERS[ch][1]}"/>`}</g>`;
    x += w + GAP;
  }
  return svg(`0 0 ${x - GAP} ${H}`, body, cls);
}
// symbole seul
export const symbol = ({ mono = false, color = COLORS.ivory, cls = 'mark' } = {}) => svg('0 0 100 100', `<g fill="${color}">${mascot(mono)}</g>`, cls);
// logo compact : symbole dans un écusson, mot-symbole dessous
export function compact({ color = COLORS.ivory, cls = 'compact' } = {}) {
  const badge = `<path d="M100 4l86 34v66l-86 62-86-62V38z" fill="${COLORS.graphite}" stroke="${COLORS.amber}" stroke-width="6"/><g transform="translate(46 30) scale(1.08)">${mascot(false)}</g>`;
  let x = 0, word = '';
  for (const ch of BRAND) { const o = ch === 'O', w = o ? MASCOT : LETTERS[ch][0]; word += `<g transform="translate(${x})">${o ? mascot(false) : `<path fill-rule="evenodd" d="${LETTERS[ch][1]}"/>`}</g>`; x += w + GAP; }
  return svg('0 0 200 214', `${badge}<g fill="${color}" transform="translate(4 184) scale(${192 / (x - GAP)})">${word}</g>`, cls);
}
// icône d'application : symbole sur fond graphite, marge de sécurité comprise
export const appIcon = () => svg('0 0 512 512', `<path fill="${COLORS.graphite}" d="M0 0h512v512H0z"/><path fill="${COLORS.amber}" d="M96 428h320v14H96z"/><g transform="translate(96 88) scale(3.2)">${mascot(false)}</g>`, 'appicon');
