// Shared by translator.html and chart.html. Same table and timing as the app
// (lib/morse/code.dart, lib/morse/timing.dart): PARIS timing, dit = 1200/wpm ms.
const MORSE = {A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..',
'0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.',
'.':'.-.-.-',',':'--..--','?':'..--..','/':'-..-.','=':'-...-',"'":'.----.','!':'-.-.--','(':'-.--.',')':'-.--.-','&':'.-...',':':'---...',';':'-.-.-.','+':'.-.-.','-':'-....-','_':'..--.-','"':'.-..-.','@':'.--.-.'};
const BACK = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));

function encode(text) {
  return text.toUpperCase().trim().split(/\s+/).filter(Boolean)
    .map(w => [...w].map(c => MORSE[c]).filter(Boolean).join(' ')).filter(Boolean).join(' / ');
}
function decode(code) {
  return code.replace(/[·•]/g, '.').replace(/[−–—_]/g, '-').trim().split(/\s*\/\s*|\s{3,}/)
    .map(w => w.trim().split(/\s+/).filter(Boolean).map(p => BACK[p] || '#').join('')).join(' ');
}
function pretty(code) { return code.replace(/\./g, '·').replace(/-/g, '−'); }

let ctx = null, stopAt = 0;
function play(code, {wpm = 20, eff = 12, hz = 650, lamp = null} = {}) {
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  const u = 1.2 / wpm;
  // Farnsworth (ARRL): stretch the gaps when the overall pace is slower.
  const ta = eff < wpm ? (60 * wpm - 37.2 * eff) / (wpm * eff) : 19 * u;
  const gapLetter = eff < wpm ? 3 * ta / 19 : 3 * u, gapWord = eff < wpm ? 7 * ta / 19 : 7 * u;
  let t = ctx.currentTime + 0.05;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.frequency.value = hz; g.gain.value = 0; osc.connect(g).connect(ctx.destination);
  const ramp = 0.005, marks = [];
  for (const word of code.split(' / ')) {
    for (const letter of word.split(' ')) {
      for (const el of letter) {
        const len = el === '.' ? u : 3 * u;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + ramp);
        g.gain.setValueAtTime(0.5, t + len - ramp); g.gain.linearRampToValueAtTime(0, t + len);
        marks.push([t, t + len]); t += len + u;
      }
      t += gapLetter - u;
    }
    t += gapWord - gapLetter;
  }
  osc.start(); osc.stop(t); stopAt = t;
  if (lamp) {
    const tick = () => {
      const now = ctx.currentTime;
      lamp.classList.toggle('on', marks.some(([a, b]) => now >= a && now < b));
      if (now < stopAt) requestAnimationFrame(tick); else lamp.classList.remove('on');
    };
    requestAnimationFrame(tick);
  }
  return osc;
}
