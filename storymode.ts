// La campagne vue par le jeu : la mission 1 a son directeur, les missions 2 à 9 partagent le leur.
import { createCampaign, CAMPAIGN_ID, Host, GOALS, BONUS } from './campaign';
import { createChapters, RunHost } from './chapterrun';
import { CHAPTERS } from './story';
import type { Enemy } from './enemy';

export const isStory = (id: string) => CHAPTERS.some(c => c.id === id && c.playable);
export const chapterOf = (id: string) => CHAPTERS.find(c => c.id === id) ?? CHAPTERS[0];

export function createStory(host: Host & RunHost) {
  const first = createCampaign(host), next = createChapters(host, { list: () => first.done, add: first.markDone });
  let id = CAMPAIGN_ID;
  const opening = () => id === CAMPAIGN_ID;
  const cur = () => opening() ? first : next;
  return {
    select(mission: string) { id = mission; if (!opening()) next.select(mission); },
    get id() { return id; },
    get opening() { return opening(); },
    get cinema() { return cur().cinema; },
    get active() { return cur().active; },
    get busy() { return cur().busy; },
    get done() { return first.done; },
    get saved() { return !!cur().saved; },
    get choppers() { return opening() ? first.choppers : null; },
    get goals(): string[] { return opening() ? GOALS.map(g => g[1]) : next.goals; },
    get bonus(): string[] { return opening() ? BONUS.map(b => b[1]) : next.bonus; },
    // bilan commun aux deux directeurs
    get result() {
      if (!opening()) { const s = next.stats; return { time: s.time, index: s.index, secondary: s.secondary, ghost: s.ghost }; }
      const s = first.stats; return { time: s.time, index: s.index, secondary: BONUS.map(([k, t]): [string, boolean] => [t, s[k]]), ghost: s.alive && s.power };
    },
    get time() { return cur().stats.time; },
    map: () => cur().map(),
    start: (resume: boolean) => cur().start(resume),
    stop() { first.stop(); next.stop(); },
    respawnPoint: () => cur().respawnPoint(),
    playerDied: () => cur().playerDied(),
    enemyKilled(commander: boolean) { if (opening()) first.enemyKilled(commander); },
    prompt: () => cur().prompt(),
    interact: () => cur().interact(),
    update: (dt: number) => cur().update(dt),
    view: () => cur().view(),
    music: (fought: number) => cur().music(fought),
    ambience: () => cur().ambience(),
    prey: (e: Enemy) => opening() ? null : next.prey(e),
    targets: () => opening() ? [] : next.targets(),
    blast(at: { x: number; z: number }) { if (!opening()) next.blast(at); },
    fired() { if (!opening()) next.fired(); },
    debug: next.debug,
  };
}
