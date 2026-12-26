// Panneau de débogage réseau (F3), chargé en développement seulement
import { NET, NetworkManager } from './net';
export function networkDebugPanel(net: NetworkManager) {
  const el = document.body.appendChild(document.createElement('pre'));
  el.style.cssText = 'position:fixed;left:8px;top:110px;z-index:50;margin:0;padding:6px;background:#000b;color:#9f9;font:11px monospace;pointer-events:none;display:none';
  addEventListener('keydown', e => { if (e.code === 'F3') { e.preventDefault(); el.style.display = el.style.display === 'none' ? 'block' : 'none'; } });
  setInterval(() => {
    if (el.style.display === 'none') return;
    const c = net.connection.state, p = net.players.all;
    el.textContent = `Réseau : ${c}\nSynchro : ${c === 'online' ? 'active' : 'inactive (solo)'} · ${NET.hz} Hz prévus\nEnvoyés ${net.sent} · reçus ${net.received} · rejetés ${net.rejected}\nLatence : —\nJoueurs : ${p.length}\n${p.map(q => `${q.id} ${q.kind} éq.${q.team}`).join('\n')}`;
  }, 500);
}
