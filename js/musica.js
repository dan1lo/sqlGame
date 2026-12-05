// Trilhas 8-bit originais, geradas na hora com Web Audio (sem arquivos de áudio).
//   1. Investigação: lá menor, 104 BPM, baixo sincopado, arpejo e melodia que entra e sai.
//   2. Perseguição: ré menor, 132 BPM, bumbo e caixa, baixo em oitavas, lead em dente de serra.
// Também toca um jingle quando uma missão é cumprida.
(function () {
  'use strict';

  const PREF = 'sqlgame-musica';
  const PREF_TRILHA = 'sqlgame-trilha';

  let ctx = null;
  let master = null;
  let ruido = null;
  let timer = null;
  let passo = 0;
  let volta = 0;
  let proximo = 0;
  let ligada = false;
  let atual = 0;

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

  function chiado(t, vol, dur, tipoFiltro, corte) {
    const s = ctx.createBufferSource();
    s.buffer = ruido;
    const f = ctx.createBiquadFilter();
    f.type = tipoFiltro;
    f.frequency.value = corte;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(master);
    s.start(t);
    s.stop(t + dur + 0.01);
  }
  const chimbal = (t, vol) => chiado(t, vol, 0.05, 'highpass', 7000);
  const caixa = (t, vol) => chiado(t, vol, 0.14, 'bandpass', 1800);

  function bumbo(t, vol) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + 0.2);
  }

  // ---------- trilha 1: Investigação ----------
  const T1 = {
    nome: 'Investigação',
    bpm: 104,
    acordes: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]], // Am F G E
    baixo: [45, 41, 43, 40],
    ritmoBaixo: [0, 3, 6, 8, 11, 14],
    melodia: {
      0: 69, 4: 72, 6: 71, 8: 69, 12: 64,
      16: 65, 20: 69, 24: 72, 28: 71,
      32: 71, 36: 74, 40: 72, 42: 71, 44: 67,
      48: 68, 52: 71, 56: 76,
    },
    agendar(p, t, v, PASSO) {
      const c = Math.floor(p / 16);
      const d = p % 16;
      if (this.ritmoBaixo.includes(d)) nota(this.baixo[c], t, PASSO * 2.2, 'triangle', 0.9);
      nota(this.acordes[c][d % 3] + 12, t, PASSO * 0.9, 'square', 0.12);
      if (d % 4 === 2) chimbal(t, 0.25);
      if (d % 8 === 4) chimbal(t, 0.12);
      if (v % 4 >= 1 && this.melodia[p] !== undefined) {
        nota(this.melodia[p], t, PASSO * (p === 56 ? 7 : 3.5), 'square', 0.22);
      }
    },
  };

  // ---------- trilha 2: Perseguição ----------
  const T2 = {
    nome: 'Perseguição',
    bpm: 132,
    baixo: [38, 34, 36, 33],                                            // D Bb C A
    acordes: [[62, 65, 69], [58, 62, 65], [60, 64, 67], [57, 61, 64]],
    melodia: {
      0: 74, 3: 72, 6: 74, 8: 77, 10: 76, 12: 74,
      16: 70, 19: 72, 22: 74, 24: 77, 28: 74,
      32: 72, 35: 74, 38: 76, 40: 79, 42: 77, 44: 76,
      48: 73, 50: 76, 52: 79, 56: 81, 60: 79,
    },
    agendar(p, t, v, PASSO) {
      const c = Math.floor(p / 16);
      const d = p % 16;
      // baixo em oitavas, colcheias
      if (d % 2 === 0) nota(this.baixo[c] + (d % 4 === 2 ? 12 : 0), t, PASSO * 1.6, 'triangle', 0.85);
      // bateria
      if (d === 0 || d === 8 || d === 10) bumbo(t, 0.9);
      if (d === 4 || d === 12) caixa(t, 0.35);
      if (d % 2 === 1) chimbal(t, 0.12);
      // acorde em "stab" no contratempo
      if (d === 2 || d === 6 || d === 14) this.acordes[c].forEach((m) => nota(m, t, PASSO * 0.7, 'square', 0.05));
      // lead entra depois da primeira volta
      if (v % 4 >= 1 && this.melodia[p] !== undefined) {
        const longa = p === 56 || p === 24 || p === 40;
        nota(this.melodia[p], t, PASSO * (longa ? 4 : 2.2), 'sawtooth', 0.11);
      }
      // virada na última volta do ciclo
      if (v % 4 === 3 && c === 3 && d >= 12) caixa(t, 0.25);
    },
  };

  const TRILHAS = [T1, T2];

  function tique() {
    const tr = TRILHAS[atual];
    const PASSO = 60 / tr.bpm / 4;
    while (proximo < ctx.currentTime + 0.12) {
      tr.agendar(passo, proximo, volta, PASSO);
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
    salvar(PREF, '1');
    avisar();
  }

  function desligar() {
    clearInterval(timer);
    timer = null;
    ligada = false;
    salvar(PREF, '0');
    avisar();
  }

  function alternar() { if (ligada) desligar(); else ligar(); return ligada; }

  // Troca de trilha (n = índice; sem n, vai para a próxima). Se estiver tocando, recomeça na nova.
  function trilha(n) {
    atual = (n === undefined ? atual + 1 : n) % TRILHAS.length;
    if (atual < 0) atual = 0;
    salvar(PREF_TRILHA, String(atual));
    if (ligada) { clearInterval(timer); timer = null; ligada = false; ligar(); } else avisar();
    return TRILHAS[atual].nome;
  }

  // Arpejo curto de vitória (só se a música estiver ligada).
  function jingle() {
    if (!ligada || !ctx) return;
    const t = ctx.currentTime + 0.02;
    [69, 73, 76, 81].forEach((m, i) => nota(m, t + i * 0.07, 0.25, 'square', 0.3));
  }

  function salvar(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignora */ } }
  function ler(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  const ouvintes = [];
  function avisar() { ouvintes.forEach((fn) => fn(ligada, TRILHAS[atual].nome)); }

  atual = Math.min(TRILHAS.length - 1, Math.max(0, parseInt(ler(PREF_TRILHA), 10) || 0));

  // Navegadores só deixam tocar som depois de um clique ou tecla.
  // Se a pessoa deixou ligada da última vez, liga no primeiro gesto.
  (function religarNoPrimeiroGesto() {
    if (ler(PREF) !== '1') return;
    const go = () => {
      document.removeEventListener('keydown', go, true);
      document.removeEventListener('pointerdown', go, true);
      if (!ligada) ligar();
    };
    document.addEventListener('keydown', go, true);
    document.addEventListener('pointerdown', go, true);
  })();

  window.SQLGAME_MUSICA = {
    ligar, desligar, alternar, jingle, trilha,
    get ligada() { return ligada; },
    get nomeTrilha() { return TRILHAS[atual].nome; },
    trilhas: TRILHAS.map((t) => t.nome),
    aoMudar(fn) { ouvintes.push(fn); },
  };
})();
