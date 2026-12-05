// Trilha 8-bit original, gerada na hora com Web Audio (sem arquivos de áudio).
// Lá menor, clima de investigação: baixo sincopado, arpejo, chimbal e uma melodia
// que entra e sai. Também toca um jingle quando uma missão é cumprida.
(function () {
  'use strict';

  const PREF = 'sqlgame-musica';
  const BPM = 104;
  const PASSO = 60 / BPM / 4; // semicolcheia

  // Am - F - G - E (um compasso cada)
  const ACORDES = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]];
  const BAIXO = [45, 41, 43, 40];
  const RITMO_BAIXO = [0, 3, 6, 8, 11, 14];
  const MELODIA = {
    0: 69, 4: 72, 6: 71, 8: 69, 12: 64,
    16: 65, 20: 69, 24: 72, 28: 71,
    32: 71, 36: 74, 40: 72, 42: 71, 44: 67,
    48: 68, 52: 71, 56: 76,
  };

  let ctx = null;
  let master = null;
  let ruido = null;
  let timer = null;
  let passo = 0;
  let volta = 0;
  let proximo = 0;
  let ligada = false;

  const freq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

  function preparar() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.1;
    master.connect(ctx.destination);
    const len = ctx.sampleRate * 0.2;
    ruido = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }

  function nota(midi, t, dur, tipo, vol) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = tipo;
    o.frequency.value = freq(midi);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function chimbal(t, vol) {
    const s = ctx.createBufferSource();
    s.buffer = ruido;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 7000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    s.connect(f).connect(g).connect(master);
    s.start(t);
    s.stop(t + 0.06);
  }

  function agendar(p, t) {
    const compasso = Math.floor(p / 16);
    const dentro = p % 16;
    const acorde = ACORDES[compasso];
    if (RITMO_BAIXO.includes(dentro)) nota(BAIXO[compasso], t, PASSO * 2.2, 'triangle', 0.9);
    nota(acorde[dentro % 3] + 12, t, PASSO * 0.9, 'square', 0.12);
    if (dentro % 4 === 2) chimbal(t, 0.25);
    if (dentro % 8 === 4) chimbal(t, 0.12);
    if (volta % 4 >= 1 && MELODIA[p] !== undefined) {
      nota(MELODIA[p], t, PASSO * (p === 56 ? 7 : 3.5), 'square', 0.22);
    }
  }

  function tique() {
    while (proximo < ctx.currentTime + 0.12) {
      agendar(passo, proximo);
      proximo += PASSO;
      passo += 1;
      if (passo === 64) { passo = 0; volta += 1; }
    }
  }

  function ligar() {
    preparar();
    if (ctx.state === 'suspended') ctx.resume();
    if (timer) return;
    passo = 0;
    volta = 0;
    proximo = ctx.currentTime + 0.05;
    timer = setInterval(tique, 25);
    ligada = true;
    salvarPref(true);
    avisar();
  }

  function desligar() {
    clearInterval(timer);
    timer = null;
    ligada = false;
    salvarPref(false);
    avisar();
  }

  function alternar() { if (ligada) desligar(); else ligar(); return ligada; }

  // Arpejo curto de vitória (toca mesmo com a trilha desligada? não: só se a música estiver ligada).
  function jingle() {
    if (!ligada || !ctx) return;
    const t = ctx.currentTime + 0.02;
    [69, 73, 76, 81].forEach((m, i) => nota(m, t + i * 0.07, 0.25, 'square', 0.3));
  }

  function salvarPref(v) { try { localStorage.setItem(PREF, v ? '1' : '0'); } catch (e) { /* ignora */ } }
  const ouvintes = [];
  function avisar() { ouvintes.forEach((fn) => fn(ligada)); }

  // Navegadores só deixam tocar som depois de um clique ou tecla.
  // Se a pessoa deixou ligada da última vez, liga no primeiro gesto.
  function religarNoPrimeiroGesto() {
    let pref = null;
    try { pref = localStorage.getItem(PREF); } catch (e) { /* ignora */ }
    if (pref !== '1') return;
    const go = () => {
      document.removeEventListener('keydown', go, true);
      document.removeEventListener('pointerdown', go, true);
      if (!ligada) ligar();
    };
    document.addEventListener('keydown', go, true);
    document.addEventListener('pointerdown', go, true);
  }
  religarNoPrimeiroGesto();

  window.SQLGAME_MUSICA = {
    ligar, desligar, alternar, jingle,
    get ligada() { return ligada; },
    aoMudar(fn) { ouvintes.push(fn); },
  };
})();
