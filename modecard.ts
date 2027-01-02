// Contenu d'une carte de mode : illustration, titre, description, objectif, joueurs, durée, difficulté, accès.
export function modeCard(b: HTMLElement, title: string, text: string, objective: string, players: string, duration: string, action: string, difficulty = 'Niveau réglable') {
  const e = (tag: string, cls: string, content = '') => Object.assign(document.createElement(tag), { className: cls, textContent: content });
  const meta = e('span', 'meta'); meta.append(e('i', '', players), e('i', '', duration), e('i', '', difficulty));
  b.replaceChildren(e('span', 'pic'), e('b', 'name', title), e('span', 'desc', text), e('span', 'goal', objective), meta, e('span', 'cta', action));
}
