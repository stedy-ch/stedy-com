// Aussprache: echte Stimmen aus den Fan-Filmen (Ausschnitte img/say-*.m4a), Silben leuchten bei der ersten Stimme mit.
const CUT = { x06: [.08, .26, .9, 1.37], x04: [.08, .22, .65, 1.07], n25: [.08, .24, .66, 1.03] }; // Beginn Härd, öpfel, Gwürz, Ende
let a = null;
export function initSay(base) {
  const lis = [...document.querySelectorAll('#syl li')], bs = [...document.querySelectorAll('[data-say]')], clear = () => { lis.forEach((l) => l.classList.remove('on')); bs.forEach((b) => b.classList.remove('on')); };
  bs.forEach((b) => b.addEventListener('click', () => {
    a?.pause(); clear(); const k = b.dataset.say, me = a = new Audio(`${base}img/say-${k}.m4a`); me.preservesPitch = true; me.playbackRate = b.dataset.slow ? .6 : 1; b.classList.add('on');
    const tick = () => { if (a !== me) return; if (me.ended || me.paused) return clear(); const t = me.currentTime; lis.forEach((l, i) => l.classList.toggle('on', t >= CUT[k][i] && t < CUT[k][i + 1])); requestAnimationFrame(tick); };
    me.play().then(tick).catch((e) => { clear(); console.warn('Ton nicht abspielbar', e); });
  }));
}
