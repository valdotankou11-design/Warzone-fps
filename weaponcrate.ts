// Fond de l'écran des armes : la caisse de l'arme, planches vertes et marquage au pochoir.
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

// dessine la caisse dans un canevas de W × H ; sans nom, les planches restent nues (vignettes)
export function crate(W: number, H: number, name?: string, ammo?: string) {
  seed = 11;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!, k = W / 1280, plank = H / 4;
  for (let i = 0; i < 4; i++) {
    const y = i * plank; x.fillStyle = ['#3d462f', '#434c33', '#39422c', '#40492f'][i]; x.fillRect(0, y, W, plank + 1);
    for (let j = 0; j < 46; j++) { x.fillStyle = rnd() < .5 ? `rgba(0,0,0,${rnd() * .16})` : `rgba(220,200,150,${rnd() * .055})`; x.fillRect(rnd() * W - 60 * k, y + rnd() * plank, (60 + rnd() * 260) * k, (1 + rnd() * 2) * k); }
    x.fillStyle = '#0e100b'; x.fillRect(0, y, W, 4 * k);
    for (const px of [22 * k, W - 22 * k]) { x.fillStyle = '#17180f'; x.beginPath(); x.arc(px, y + plank / 2, 5 * k, 0, 7); x.fill(); x.fillStyle = '#6d6a55'; x.beginPath(); x.arc(px - k, y + plank / 2 - k, 2.4 * k, 0, 7); x.fill(); }
  }
  for (let i = 0; i < 4000; i++) { x.fillStyle = rnd() < .6 ? `rgba(0,0,0,${rnd() * .25})` : `rgba(255,255,255,${rnd() * .06})`; x.beginPath(); x.arc(rnd() * W, rnd() * H, (rnd() * 1.8 + .4) * k, 0, 7); x.fill(); }
  if (name) {
    const st = document.createElement('canvas'); st.width = W; st.height = H;
    const q = st.getContext('2d')!, font = (w: number, s: number) => `${w} ${s}px "Saira Condensed",Impact,sans-serif`, edge = 52 * k;
    q.fillStyle = 'rgba(226,212,170,.34)'; q.textBaseline = 'top';
    q.font = font(900, H * .2); q.fillText(name.toUpperCase(), edge, H * .07, W * .56);
    q.textAlign = 'right'; q.font = font(800, H * .09); q.fillText((ammo ?? '').toUpperCase(), W - edge, H * .1, W * .3); q.fillText('VORAKEN · LOT 27', W - edge, H * .2, W * .3);
    // peinture usée et ponts du pochoir
    q.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 2600; i++) { q.beginPath(); q.arc(rnd() * W, rnd() * H * .35, rnd() * 2.4 * k, 0, 7); q.fill(); }
    for (let i = edge; i < W; i += H * .075) q.fillRect(i, 0, 3 * k, H * .36);
    x.drawImage(st, 0, 0);
  }
  const g = x.createRadialGradient(W * .5, H * .4, 0, W * .5, H * .4, W * .7);
  g.addColorStop(0, 'rgba(255,220,160,.14)'); g.addColorStop(1, 'rgba(0,0,0,.6)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  return c;
}
