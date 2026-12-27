const el = (id: string) => document.getElementById(id)!;
export function feed(text: string) { const d = document.createElement('div'); d.textContent = text; el('feed').prepend(d); setTimeout(() => d.remove(), 2500); }
