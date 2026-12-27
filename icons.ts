// Jeu d'icônes vectorielles d'ECLIPSE : grille 24, trait de 2
const P: Record<string, string> = {
  fire: 'M9 21V9q0-4 3-6 3 2 3 6v12zM9 17h6', aim: 'M12 2v6M12 16v6M2 12h6M16 12h6M12 11v2', rel: 'M19 12a7 7 0 1 1-3-6M16 2v5h-5',
  nade: 'M12 9a6 6 0 1 0 .1 0M9 9V5h6v4M15 5l4 1v5', jump: 'M12 15V4M6 9l6-6 6 6M5 20h14', duck: 'M12 4v11M6 10l6 6 6-6M5 20h14',
  run: 'M4 6l6 6-6 6M13 6l6 6-6 6', sw: 'M4 8h14l-4-4M20 16H6l4 4', use: 'M8 12V5q2-2 3 0v5-6q2-2 3 0v6-5q2-2 3 0v9q-1 7-6 7-4 0-7-6-1-3 2-2z',
  pause: 'M8 5v14M16 5v14', map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15', close: 'M5 5l14 14M19 5L5 19', phone: 'M8 3h8v18H8zM2 9q0-5 4-6M22 15q0 5-4 6',
  ffa: 'M12 4a8 8 0 1 0 .1 0M12 2v6M12 16v6M2 12h6M16 12h6', tdm: 'M5 4l14 14M19 4L5 18M4 16l4 4M20 16l-4 4', dom: 'M6 21V4h12l-3 4 3 4H6', ctf: 'M5 21V3M5 4h7v2h7v9h-7v-2H5', surv: 'M12 3l8 3v6q-1 6-8 9-7-3-8-9V6z',
};
export const icon = (name: string) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[name]}"/></svg>`;
