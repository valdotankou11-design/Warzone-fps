const el = (id: string) => document.getElementById(id)!;
const pop = (n: HTMLElement, frames: Keyframe[], ms: number) => n.animate(frames, { duration: ms, fill: 'forwards' });
export const hitmarker = (head: boolean) => { el('hit').style.color = head ? '#ffc414' : '#fff'; pop(el('hit'), [{ opacity: 1 }, { opacity: 0 }], 250); };
export function feed(text: string) { const d = document.createElement('div'); d.textContent = text; el('feed').prepend(d); setTimeout(() => d.remove(), 2500); }
