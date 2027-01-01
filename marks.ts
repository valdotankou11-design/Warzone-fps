// Repères tactiques : catégories, validation, et conversion carte ↔ monde (partagé jeu et serveur).
export const KINDS = [
  { id: 'point', label: 'Repère', color: '#8fe8ff' },
  { id: 'attack', label: 'Attaquer', color: '#ff9a3d' },
  { id: 'defend', label: 'Défendre', color: '#7dff9a' },
  { id: 'danger', label: 'Danger', color: '#ff5db1' },
  { id: 'enemy', label: 'Ennemi signalé', color: '#ff4d4d' },
] as const;
export type Kind = typeof KINDS[number]['id'];
export type Mark = { x: number; z: number; kind: Kind };
export const MARKS = { limit: 39, every: 250 }; // demi-largeur de la zone jouable ; cadence maximale (ms)
export const kindOf = (id: string) => KINDS.find(k => k.id === id) ?? KINDS[0];
const clamp = (v: number) => Math.max(-MARKS.limit, Math.min(MARKS.limit, Math.round(v * 100) / 100));
export function readMark(d: { x?: unknown; z?: unknown; kind?: unknown }): Mark | null {
  if (!Number.isFinite(d.x) || !Number.isFinite(d.z)) return null;
  return { x: clamp(d.x as number), z: clamp(d.z as number), kind: kindOf(String(d.kind)).id };
}

// ───── Vue de la carte : carré de SIZE unités, 1,8 unité par mètre, nord en haut ─────
export const SIZE = 150, SCALE = 1.8, ZOOM = { min: 1, max: 4 };
export type View = { cx: number; cz: number; zoom: number }; // point du monde au centre, grossissement
export const newView = (): View => ({ cx: 0, cz: 0, zoom: 1 });
// (u, v) : position sur la carte, de 0 à 1
export const toWorld = (view: View, u: number, v: number) => ({ x: view.cx + (u - .5) * SIZE / (SCALE * view.zoom), z: view.cz + (v - .5) * SIZE / (SCALE * view.zoom) });
export const toMap = (view: View, x: number, z: number) => ({ u: .5 + (x - view.cx) * SCALE * view.zoom / SIZE, v: .5 + (z - view.cz) * SCALE * view.zoom / SIZE });
export const inside = (p: { x: number; z: number }) => Math.abs(p.x) <= MARKS.limit && Math.abs(p.z) <= MARKS.limit;
// la vue ne sort pas de la zone jouable
export function clampView(view: View) {
  view.zoom = Math.max(ZOOM.min, Math.min(ZOOM.max, view.zoom));
  const room = Math.max(0, SIZE / 2 / SCALE * (1 - 1 / view.zoom));
  view.cx = Math.max(-room, Math.min(room, view.cx)); view.cz = Math.max(-room, Math.min(room, view.cz));
  return view;
}
// grossir en gardant fixe le point visé
export function zoomAt(view: View, factor: number, u = .5, v = .5) {
  const held = toWorld(view, u, v);
  view.zoom = Math.max(ZOOM.min, Math.min(ZOOM.max, view.zoom * factor));
  const now = toWorld(view, u, v); view.cx += held.x - now.x; view.cz += held.z - now.z;
  return clampView(view);
}
export const pan = (view: View, du: number, dv: number) => { view.cx -= du * SIZE / (SCALE * view.zoom); view.cz -= dv * SIZE / (SCALE * view.zoom); return clampView(view); };
