// Jeu d'icônes vectorielles d'ECLIPSE : grille 24, trait de 2
const P: Record<string, string> = {
  fire: 'M9 21v-3h6v3zM9 16V9c0-3 1.500-5 3-6 1.500 1 3 3 3 6v7z',
  aim: 'M12 5a7 7 0 1 0 .1 0M12 1v7M12 16v7M1 12h7M16 12h7',
  rel: 'M20 12a8 8 0 1 1-3-6.200M17.500 1.500v4.800h-4.800M10 9h4v7h-4z',
  med: 'M4 8h16v12H4zM9 8V5h6v3M12 11v6M9 14h6',
  nade: 'M11 8a6.500 6.500 0 1 0 .1 0M8.500 8.200V5h5v3.200M13.500 5.500h3l2.500 6M9.500 3h3M8 12.500h6M8 16.500h6M11 9v11',
  jump: 'M13 3a1.500 1.500 0 1 0 .1 0M6 11l4-3h4l3 3M12 8v6l4 3-1 4M12 14l-4 2-3-1',
  duck: 'M14 5a1.500 1.500 0 1 0 .1 0M13 9l-5 3 1 4M9 16h6v5M8 12l-2 4-1 5M13 9l3 4h4',
  run: 'M15 3a1.500 1.500 0 1 0 .1 0M7 9l4-2h3l2 4h4M13 7l-3 7 4 3-1 5M10 14l-3 4H3M2 7h3M1 11h4',
  sw: 'M3 8h15l-4-4M21 16H6l4 4', use: 'M8 12V5q2-2 3 0v5-6q2-2 3 0v6-5q2-2 3 0v9q-1 7-6 7-4 0-7-6-1-3 2-2z',
  view: 'M2 12q10-12 20 0-10 12-20 0zM12 9a3 3 0 1 0 .1 0',
  pause: 'M8 5v14M16 5v14', map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15', close: 'M5 5l14 14M19 5L5 19', phone: 'M8 3h8v18H8zM2 9q0-5 4-6M22 15q0 5-4 6',
  ffa: 'M12 4a8 8 0 1 0 .1 0M12 2v6M12 16v6M2 12h6M16 12h6', tdm: 'M5 4l14 14M19 4L5 18M4 16l4 4M20 16l-4 4', dom: 'M6 21V4h12l-3 4 3 4H6', ctf: 'M5 21V3M5 4h7v2h7v9h-7v-2H5', surv: 'M12 3l8 3v6q-1 6-8 9-7-3-8-9V6z',
  skull: 'M12 3a8 8 0 0 0-5 14v3h10v-3a8 8 0 0 0-5-14M9 10.500v2M15 10.500v2M10 20v-2M14 20v-2',
  heal: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z', warn: 'M12 3l10 18H2zM12 10v5M12 18v.500', shield: 'M12 3l8 3v6q-1 6-8 9-7-3-8-9V6z',
  check: 'M4 12l5 5L20 6', info: 'M12 3a9 9 0 1 0 .1 0M12 11v6M12 7v.500', back: 'M15 5l-7 7 7 7', play: 'M7 4l13 8-13 8z', list: 'M4 6h16M4 12h16M4 18h16', exit: 'M10 4H4v16h6M9 12h11M16 8l4 4-4 4',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4v6M9 14v6', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', refresh: 'M20 12a8 8 0 1 1-2.500-5.800M19 3v4h-4', host: 'M4 18h16M4 18L3 7l5 4 4-6 4 6 5-4-1 11', signal: 'M5 20v-3M10 20v-7M15 20V9M20 20V4',
  // silhouettes des quatre armes (mêmes proportions que les modèles 3D)
  gun0: 'M2 10h5l2-1h7V7h1v2h5v1h-4v2h-5l1 2 2 4-3 1-2-5h-2l-1 4H6l1-4-5 2z',
  gun1: 'M4 7h16v4h-7l-1 3h-2l-1 5H5l2-8H4zM10 11v2',
  gun2: 'M1 12l6-2h2V8h-1V6h9v2h-2v2h8v1h-7v2h-4v3h-2v-3H9l-2 4-1-3-5 2z',
  gun3: 'M2 11l6-2h15v2H11v1h9v3h-7v-2h-3l-2 4H5l1-3-4 2z',
};
export const icon = (name: string) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[name]}"/></svg>`;
