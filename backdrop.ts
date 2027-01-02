// Décor de l'introduction : crête de montagnes, base avancée (tour de guet, hangar, antennes), brume au sol.
export function backdrop() {
  const W = 1600, H = 900, c = document.createElement('canvas'); c.width = W; c.height = H; c.className = 'backdrop';
  const x = c.getContext('2d')!; let seed = 31; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const sky = x.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#111613'); sky.addColorStop(.5, '#1b211e'); sky.addColorStop(.74, '#4a4a38'); sky.addColorStop(.8, '#6a5536'); sky.addColorStop(1, '#111613');
  x.fillStyle = sky; x.fillRect(0, 0, W, H);
  const ridge = (base: number, amp: number, step: number, color: string) => { x.fillStyle = color; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= W; i += step) x.lineTo(i, base - rnd() * amp); x.lineTo(W, H); x.fill(); };
  ridge(660, 210, 120, '#2a332c'); ridge(720, 130, 90, '#222a24');
  x.fillStyle = '#151b17';
  const rect = (a: number, b: number, w: number, h: number) => x.fillRect(a, b, w, h);
  const line = (a: number, b: number, d: number, e: number, w = 4) => { x.strokeStyle = '#151b17'; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); };
  // tour de guet
  line(150, 780, 185, 520, 10); line(290, 780, 255, 520, 10); line(158, 720, 274, 610); line(282, 720, 166, 610); rect(150, 470, 140, 62); rect(135, 452, 170, 20);
  // hangar en berceau et bâtiment
  x.beginPath(); x.moveTo(1080, 790); x.lineTo(1080, 700); x.quadraticCurveTo(1230, 570, 1380, 700); x.lineTo(1380, 790); x.fill();
  rect(1400, 640, 200, 150); rect(1440, 610, 60, 30);
  // antenne et parabole
  line(1010, 780, 1010, 500, 6); for (let y = 520; y < 700; y += 40) line(985, y, 1035, y, 3);
  x.beginPath(); x.ellipse(1520, 590, 42, 20, -.5, 0, 7); x.fill();
  // conteneurs, sacs de sable, barbelés
  rect(330, 730, 150, 60); rect(360, 672, 90, 58); for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(520 + i * 46, 782, 27, 13, 0, 0, 7); x.fill(); }
  for (let i = 0; i < W; i += 34) { x.strokeStyle = '#151b17'; x.lineWidth = 2; x.beginPath(); x.arc(i, 806, 20, 0, 7); x.stroke(); }
  // quelques fenêtres éclairées, ambre
  x.fillStyle = '#d58b3f'; for (const [a, b] of [[170, 492], [250, 492], [1425, 680], [1550, 680], [1200, 730]]) x.fillRect(a, b, 14, 10);
  x.fillStyle = '#111613'; x.fillRect(0, 806, W, H - 806);
  const fog = x.createLinearGradient(0, 700, 0, 880); fog.addColorStop(0, '#858c8700'); fog.addColorStop(.6, '#858c8722'); fog.addColorStop(1, '#858c8700');
  x.fillStyle = fog; x.fillRect(0, 700, W, 180);
  return c;
}
