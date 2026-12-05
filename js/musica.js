// Trilhas 8-bit originais, geradas na hora com Web Audio (sem arquivos de áudio).
//   1. Investigação: lá menor, 104 BPM, baixo sincopado, arpejo e melodia que entra e sai.
//   2. Perseguição: ré menor, 132 BPM, bumbo e caixa, baixo em oitavas, lead em dente de serra.
//   3. Frevo Digital: si bemol maior, 150 BPM, caixa de frevo, baixo nos tempos, "metais" em onda quadrada.
//   4. Interrogatório: mi menor, 80 BPM, batida de coração, relógio, sinos soltos.
//   5. Plantão da Madrugada: lo-fi, 72 BPM, acordes com sétima, swing e chiado de vinil. É a trilha padrão.
//   6. Jazz da Delegacia: dó menor, 120 BPM com swing, baixo caminhando, prato de condução,
//      acordes de piano no contratempo e um trompete abafado.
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

  // ---------- trilha 3: Frevo Digital ----------
  // Duas partes que se alternam a cada volta: A (Bb Eb F7 Bb) e B (Gm Cm F Bb).
  const T3 = {
    nome: 'Frevo Digital',
    bpm: 150,
    baixo: [[46, 39, 41, 46], [43, 48, 41, 46]],
    quinta: [[53, 46, 48, 53], [50, 55, 48, 53]],
    metais: [
      [ // parte A
        { 0: 77, 2: 74, 3: 77, 6: 82, 8: 81, 10: 79, 11: 77, 14: 74 },
        { 0: 79, 2: 75, 3: 79, 6: 82, 8: 84, 10: 82, 11: 79, 14: 75 },
        { 0: 81, 2: 77, 3: 81, 6: 84, 8: 87, 10: 84, 11: 81, 14: 75 },
        { 0: 74, 2: 77, 4: 82, 8: 82 },
      ],
      [ // parte B
        { 0: 79, 2: 82, 3: 79, 6: 74, 8: 79, 10: 82, 11: 86, 14: 82 },
        { 0: 84, 2: 79, 3: 84, 6: 87, 8: 84, 10: 79, 11: 75, 14: 72 },
        { 0: 77, 2: 81, 3: 84, 6: 89, 8: 87, 9: 86, 10: 84, 11: 81, 14: 77 },
        { 0: 82, 2: 77, 4: 74, 8: 70 },
      ],
    ],
    agendar(p, t, v, PASSO) {
      const c = Math.floor(p / 16);
      const d = p % 16;
      const parte = v % 2;
      // baixo: tônica no tempo, quinta no contratempo
      if (d % 4 === 0) nota(this.baixo[parte][c], t, PASSO * 1.5, 'triangle', 0.9);
      if (d % 4 === 2) nota(this.quinta[parte][c], t, PASSO * 1.2, 'triangle', 0.6);
      // bateria de frevo: surdo nos tempos, caixa em semicolcheias com acentos
      if (d === 0 || d === 8) bumbo(t, 0.8);
      caixa(t, d % 4 === 2 || d === 15 ? 0.3 : 0.07);
      // "metais": notas curtas, a última de cada parte é longa
      const n = this.metais[parte][c][d];
      if (n !== undefined && v >= 1) {
        const longa = c === 3 && d === 8;
        nota(n, t, PASSO * (longa ? 6 : 1.3), 'square', 0.17);
        if (!longa) nota(n - 12, t, PASSO * 1.1, 'square', 0.06);
      }
      // na primeira volta, só ritmo e baixo, com estocadas de acorde
      if (v === 0 && (d === 2 || d === 6 || d === 10 || d === 14)) nota(this.quinta[0][c] + 24, t, PASSO * 0.6, 'square', 0.08);
    },
  };

  // ---------- trilha 4: Interrogatório ----------
  const T4 = {
    nome: 'Interrogatório',
    bpm: 80,
    baixo: [40, 36, 33, 35],                                   // Em C Am B
    sinos: { 6: 76, 22: 79, 26: 78, 38: 72, 44: 71, 54: 75, 58: 71 },
    resposta: { 10: 83, 30: 84, 46: 81, 62: 78 },
    agendar(p, t, v, PASSO) {
      const c = Math.floor(p / 16);
      const d = p % 16;
      // baixo longo, um por compasso
      if (d === 0) nota(this.baixo[c], t, PASSO * 15, 'triangle', 0.7);
      // batida de coração: tum-tum
      if (d === 0 || d === 8) bumbo(t, 0.55);
      if (d === 2 || d === 10) bumbo(t, 0.3);
      // relógio da sala
      if (d % 4 === 0) chiado(t, 0.05, 0.02, 'highpass', 9000);
      // sinos soltos, e uma resposta aguda nas voltas pares
      if (this.sinos[p] !== undefined) nota(this.sinos[p], t, PASSO * 8, 'sine', 0.22);
      if (v % 2 === 1 && this.resposta[p] !== undefined) nota(this.resposta[p], t, PASSO * 10, 'sine', 0.1);
    },
  };

  // ---------- trilha 5: Plantão da Madrugada ----------
  const T5 = {
    nome: 'Plantão da Madrugada',
    bpm: 72,
    acordes: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], // Fmaj7 Em7 Dm7 Cmaj7
    baixo: [41, 40, 38, 36],
    melodia: { 4: 72, 7: 71, 8: 69, 20: 67, 24: 64, 36: 65, 39: 64, 40: 62, 52: 60, 56: 64, 60: 67 },
    agendar(p, t, v, PASSO) {
      const c = Math.floor(p / 16);
      const d = p % 16;
      const swing = d % 4 === 2 ? PASSO * 0.33 : 0;   // colcheia do contratempo atrasada
      // acorde macio no começo do compasso e um toque leve no fim
      if (d === 0) this.acordes[c].forEach((m) => nota(m, t, PASSO * 14, 'triangle', 0.045));
      if (d === 10) this.acordes[c].slice(1).forEach((m) => nota(m + 12, t + swing, PASSO * 2, 'sine', 0.03));
      // baixo
      if (d === 0) nota(this.baixo[c], t, PASSO * 5, 'triangle', 0.8);
      if (d === 7) nota(this.baixo[c] + 7, t + PASSO * 0.33, PASSO * 3, 'triangle', 0.5);
      // bateria preguiçosa
      if (d === 0 || d === 9) bumbo(t + (d === 9 ? PASSO * 0.33 : 0), 0.6);
      if (d === 4 || d === 12) caixa(t, 0.13);
      if (d % 2 === 0) chimbal(t + swing, d % 4 === 0 ? 0.08 : 0.05);
      // chiado de vinil
      if (Math.random() < 0.2) chiado(t + Math.random() * PASSO, 0.025, 0.015, 'highpass', 4000);
      // melodia só nas voltas ímpares
      if (v % 2 === 1 && this.melodia[p] !== undefined) nota(this.melodia[p], t + swing, PASSO * 3, 'triangle', 0.16);
    },
  };

  // ---------- trilha 6: Jazz da Delegacia ----------
  // ii-V-i em dó menor e volta pelo Ab7: Dm7(b5) G7 Cm7 Ab7.
  const T6 = {
    nome: 'Jazz da Delegacia',
    bpm: 120,
    // baixo caminhando: quatro semínimas por compasso, a última aproxima o próximo acorde
    baixo: [[38, 41, 45, 44], [43, 47, 50, 49], [48, 51, 43, 45], [44, 48, 51, 39]],
    piano: [[53, 56, 60, 62], [53, 56, 59, 62], [51, 55, 58, 62], [51, 54, 60, 63]],
    trompete: {
      0: 72, 6: 74, 8: 77, 12: 75, 14: 74,
      16: 71, 22: 74, 24: 77, 26: 80, 28: 79,
      32: 75, 40: 72, 42: 70, 44: 67,
      48: 68, 54: 72, 56: 75, 60: 78, 62: 77,
    },
    agendar(p, t, v, PASSO) {
      const c = Math.floor(p / 16);
      const d = p % 16;
      const swing = d % 4 === 2 ? PASSO * 0.33 : 0;
      // baixo
      if (d % 4 === 0) nota(this.baixo[c][d / 4], t, PASSO * 3.6, 'triangle', 0.85);
      // prato de condução: tim, tim-ga-tim
      if (d % 4 === 0) chiado(t, d % 8 === 0 ? 0.1 : 0.14, 0.25, 'highpass', 6000);
      if (d === 6 || d === 14) chiado(t + swing, 0.08, 0.12, 'highpass', 6000);
      // chimbal de pé nos tempos 2 e 4, vassourinha leve na caixa
      if (d === 4 || d === 12) chiado(t, 0.06, 0.04, 'highpass', 9000);
      if (d % 2 === 0 && Math.random() < 0.5) chiado(t + swing, 0.025, 0.08, 'bandpass', 2500);
      // piano: acordes curtos no contratempo (o padrão muda a cada volta)
      const comp = v % 2 ? [6, 10] : [2, 14];
      if (comp.includes(d)) this.piano[c].forEach((m) => nota(m, t + swing, PASSO * 1.4, 'triangle', 0.06));
      // trompete abafado: entra na segunda volta, descansa a cada quatro
      const m = this.trompete[p];
      if (m !== undefined && v >= 1 && v % 4 !== 3) {
        const longa = p === 32 || p === 8 || p === 62;
        nota(m, t + swing, PASSO * (longa ? 5 : 1.8), 'square', 0.09);
        nota(m, t + swing, PASSO * (longa ? 5 : 1.8), 'sine', 0.12);
      }
    },
  };

  const TRILHAS = [T1, T2, T3, T4, T5, T6];
  const PADRAO = 4; // Plantão da Madrugada, para quem nunca escolheu uma trilha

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

  {
    const salvo = parseInt(ler(PREF_TRILHA), 10);
    atual = Number.isNaN(salvo) ? PADRAO : Math.min(TRILHAS.length - 1, Math.max(0, salvo));
  }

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
