// Tela do jogo: terminal estilo MS-DOS, menu de casos, comandos, progresso salvo.
(function () {
  'use strict';
  const evento = (nome) => { if (window.SQLGAME_EVENTO) window.SQLGAME_EVENTO(nome); };

  const E = window.SQLGAME_ENGINE;
  // ---------- idioma (js/i18n.js) ----------
  const L = window.SQLGAME_L || ((s, ...a) => String(s).replace(/\{(\d+)\}/g, (_, i) => a[i]));
  const EN = window.SQLGAME_LANG === 'en';
  const TX = (EN && window.SQLGAME_TEXTOS_EN) || {};
  // Em inglês, os textos dos casos (casoNN-missoes-en.js) entram por cima dos portugueses.
  // O banco (seed) é sempre o português; as missões casam pela posição.
  if (EN) {
    const PT = window.SQLGAME_CASOS || {};
    const CEN = window.SQLGAME_CASOS_EN || {};
    for (const id of Object.keys(CEN)) {
      if (!PT[id] || !CEN[id]) continue;
      const en = Object.assign({}, CEN[id]);
      if (!Array.isArray(en.missoes) || en.missoes.length !== PT[id].missoes.length) delete en.missoes;
      PT[id] = Object.assign({}, PT[id], en, { seed: PT[id].seed });
    }
  }
  // rótulo de um conceito (a chave do guia continua em português)
  const CONCEITOS_EN = (EN && window.SQLGAME_CONCEITOS_EN) || {};
  const rotulo = (k) => CONCEITOS_EN[k] || k;
  const CASOS = window.SQLGAME_CASOS;
  const IDS = Object.keys(CASOS).sort();
  const EM_BREVE = (window.SQLGAME_EM_BREVE || []).filter((c) => !CASOS[c.id]);
  const TODOS = [...IDS.map((id) => CASOS[id]), ...EM_BREVE].sort((a, b) => a.id.localeCompare(b.id));
  const GUIA = Object.assign({}, window.SQLGAME_GUIA, (EN && window.SQLGAME_GUIA_EN) || {});
  const MUSICA = window.SQLGAME_MUSICA || { alternar: () => false, jingle() {}, aoMudar() {}, ligada: false };
  const SAVE_KEY = 'sqlgame-v2';
  const SAVE_ANTIGO = 'sqlgame-caso01-v1';
  const PROFESSOR = /[?&]professor\b/.test(location.search);

  const $screen = document.getElementById('screen');
  const $cmd = document.getElementById('cmd');
  const $form = document.getElementById('form');
  const $status = document.getElementById('status');
  const $prompt = document.getElementById('prompt');
  const $keyboard = document.getElementById('keyboard');
  const $crt = document.getElementById('crt');
  const $homeLista = document.getElementById('home-lista');
  const $homeDossie = document.getElementById('home-dossie');
  const $homeAgente = document.getElementById('home-agente');
  let naHome = true;
  let desafio = false;   // modo desafio: sem dicas, contra o relógio
  let selecionado = 0;

  let SQL = null;        // módulo sql.js
  let db = null;         // banco do caso aberto
  let lab = null;        // cópia do banco para missões de laboratório
  let labDe = -1;        // índice da missão dona da cópia
  let labHist = [];      // comandos rodados no laboratório nesta missão
  let casoProcs = {};    // procedimentos que já vêm com o caso
  let labProcs = {};     // procedimentos do laboratório (os do caso + os criados pelo aluno)
  let caso = null;       // objeto do caso aberto
  let gabaritos = [];
  let save = null;       // { nome, caso, casos: { '01': estado, ... } }
  let modo = 'cmd';      // 'cmd' | 'nome' | 'form'
  let formFila = null;   // { campos restantes, entradas }
  const historico = [];
  let posHist = 0;

  // ---------- saída com efeito de digitação ----------
  const fila = [];
  let digitando = false;
  let pular = false;

  function addLine(text, cls, segments) {
    const div = document.createElement('div');
    div.className = 'line ' + (cls || '');
    if (segments) {
      for (const s of segments) {
        const span = document.createElement('span');
        span.textContent = s.t;
        if (s.user) span.className = 'injetado';
        div.appendChild(span);
      }
    } else {
      div.textContent = text;
    }
    $screen.appendChild(div);
    $screen.scrollTop = $screen.scrollHeight;
    return div;
  }

  function print(text, cls) { fila.push({ text: text == null ? '' : String(text), cls }); processar(); }
  function type(text, cls) { fila.push({ text: String(text), cls, type: true }); processar(); }
  function printSegments(segments, cls) { fila.push({ segments, cls }); processar(); }

  function processar() {
    if (digitando) return;
    const item = fila.shift();
    if (!item) { pular = false; return; }
    if (!item.type || pular) {
      addLine(item.text, item.cls, item.segments);
      processar();
      return;
    }
    digitando = true;
    const div = addLine('', item.cls);
    let i = 0;
    const passo = () => {
      if (pular) i = item.text.length;
      i = Math.min(item.text.length, i + 3);
      div.textContent = item.text.slice(0, i);
      $screen.scrollTop = $screen.scrollHeight;
      if (i < item.text.length) setTimeout(passo, 12);
      else { digitando = false; processar(); }
    };
    passo();
  }

  // ---------- estado ----------
  function novoEstado() {
    return { missao: 0, pontos: 0, dicas: {}, erros: {}, pistas: [], tracos: {}, concluido: false, tentativas: 0 };
  }
  function salvar() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* modo anônimo */ } }
  function carregar() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (s) {
        // v3: a injeção de SQL passou de Caso 02 para Caso 04
        if (!s.versao && s.casos && s.casos['02'] && !s.casos['04']) {
          s.casos['04'] = s.casos['02'];
          delete s.casos['02'];
          if (s.caso === '02') s.caso = '04';
        }
        // v4: ordem de aprendizado. XCorp (consultas) passou de Caso 01 para Caso 02;
        // o Caso 01 agora é o Detran (modelo ER, DDL, normalização).
        if ((s.versao || 0) < 4 && s.casos && s.casos['01']) {
          s.casos['02'] = s.casos['01'];
          delete s.casos['01'];
          if (s.caso === '01') s.caso = '02';
        }
        s.versao = 4;
        return s;
      }
      const antigo = JSON.parse(localStorage.getItem(SAVE_ANTIGO));
      if (antigo && antigo.nome) {
        const { nome, ...resto } = antigo;
        return { versao: 4, nome, caso: '02', casos: { '02': Object.assign(novoEstado(), resto) } };
      }
    } catch (e) { /* ignora save corrompido */ }
    return null;
  }

  const st = () => (desafio ? save.desafios[caso.id] : save.casos[caso.id]);
  const hoje = () => new Date().toISOString().slice(0, 10);
  const dataBR = (iso) => (iso ? (EN ? iso.slice(0, 10) : iso.slice(0, 10).split('-').reverse().join('/')) : '');
  const relogio = (seg) => `${String(Math.floor(seg / 60)).padStart(2, '0')}:${String(seg % 60).padStart(2, '0')}`;
  // FNV-1a curto: código de verificação do certificado e do progresso (não é segurança forte)
  function hashCurto(txt) {
    let h = 0x811c9dc5;
    for (let i = 0; i < txt.length; i++) { h ^= txt.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(36).toUpperCase().padStart(7, '0');
  }
  function selo(pts, max) {
    const pct = pts / max;
    return L(pct >= 0.9 ? 'LENDA DA DRCC' : pct >= 0.7 ? 'AGENTE DE ELITE' : pct >= 0.5 ? 'BOA INVESTIGAÇÃO' : 'CASO RESOLVIDO (com ajuda!)');
  }
  const MISSOES = () => caso.missoes;
  const missaoAtual = () => caso && caso.missoes[st().missao];

  function patente() {
    if (!caso) return '---';
    if (st().concluido) return caso.capitulos[caso.capitulos.length - 1].patente;
    const m = missaoAtual();
    return caso.capitulos.find((c) => c.n === m.cap).patente;
  }

  function atualizarStatus() {
    const nome = save && save.nome ? save.nome.toUpperCase() : '---';
    if (caso && desafio) {
      const m = Math.min(st().missao + 1, MISSOES().length);
      const seg = Math.round(((st().fim || Date.now()) - st().inicio) / 1000);
      $status.textContent = L(' DRCC-DOS  │  DESAFIO CASO {0}  │  MISSÃO {1}/{2}  │  ⏱ {3}  │  {4} PTS',
        caso.id, String(m).padStart(2, '0'), MISSOES().length, relogio(seg), st().pontos);
    } else if (caso) {
      const m = Math.min(st().missao + 1, MISSOES().length);
      $status.textContent = L(' DRCC-DOS  │  CASO {0}: {1}  │  MISSÃO {2}/{3}  │  AGENTE {4} ({5})  │  {6} PTS',
        caso.id, caso.curto, String(m).padStart(2, '0'), MISSOES().length, nome, patente(), st().pontos);
    } else {
      $status.textContent = L(' DRCC-DOS  │  AGENTE {0}  │  ESCOLHA UM CASO', nome);
    }
    if (modo === 'nome') $prompt.textContent = L('NOME>');
    else if (modo === 'form') $prompt.textContent = formFila.campos[0] + ':';
    else $prompt.textContent = caso ? `C:\\DRCC\\${L('CASO')}${caso.id}${lab ? '\\LAB' : ''}>` : 'C:\\DRCC>';
  }

  // ---------- banco ----------
  const ultimo = (r) => (r.length ? r[r.length - 1] : { columns: [], values: [] });
  // Consultas do terminal (TABELAS, ESTRUTURA, SELECT) olham o laboratório quando ele está aberto.
  function rodar(sql, params) { return ultimo((lab || db).exec(sql, params || undefined)); }
  function rodarOriginal(sql) { return ultimo(db.exec(sql)); }

  // ---------- laboratório ----------
  function fecharLab() {
    if (lab) lab.close();
    lab = null;
    labDe = -1;
  }
  // Funções definidas pelo caso (ex.: mascarar_cpf). O export() do sql.js reabre o
  // banco e esquece as funções, então elas são registradas de novo a cada cópia.
  function registrarFuncoes(d) {
    for (const [nome, fn] of Object.entries(caso.funcoes || {})) d.create_function(nome, fn);
  }
  function abrirLab() {
    fecharLab();
    const m = missaoAtual();
    lab = new SQL.Database(db.export());
    registrarFuncoes(db);
    registrarFuncoes(lab);
    labProcs = Object.assign({}, casoProcs);
    labHist = [];
    if (m.labSetup) lab.run(m.labSetup);
    labDe = st().missao;
  }
  function cmdProcedimentos() {
    if (precisaCaso()) return;
    const procs = lab ? labProcs : casoProcs;
    const lista = Object.values(procs);
    if (!lista.length) { print(L('Este banco não tem procedimentos.'), 'dim'); return; }
    print(L('PROCEDIMENTOS'), 'titulo');
    for (const p of lista) {
      print(`  ${p.nome}(${p.params.join(', ')})`, 'tarefa');
      p.corpo.forEach((c) => print('      ' + c + ';', 'ascii'));
    }
    print(lab ? L('Para executar: CALL nome(valores)   (só no laboratório)') : L('Procedimentos só podem ser chamados (CALL) nas missões de laboratório.'), 'dim');
  }
  function cmdResetar() {
    const m = missaoAtual();
    if (!m || !m.lab || st().concluido) { print(L('RESETAR só funciona nas missões de laboratório.'), 'erro'); return; }
    abrirLab();
    print(L('Laboratório resetado: a cópia voltou a ser igual ao banco original.'), 'ok');
  }

  // ---------- casos ----------
  function situacao(c) {
    if (!CASOS[c.id]) return L('em breve');
    const e = save.casos[c.id];
    if (!e) return L('novo');
    if (e.concluido) return L('✔ resolvido · {0} pts', e.pontos);
    return L('missão {0}/{1}', e.missao + 1, c.missoes.length);
  }

  function menuCasos() {
    print('');
    print(L('CASOS'), 'titulo');
    TODOS.forEach((c) => {
      print(L('  Caso {0}: {1} [{2}]', c.id, c.titulo.padEnd(28), situacao(c)), CASOS[c.id] ? 'tarefa' : 'dim');
    });
    print(L('Digite CASO <número> para abrir (ex.: CASO 1), ou MENU para a tela inicial.'), 'dim');
  }

  function abrirCaso(arg, modoDesafio) {
    const id = String(parseInt(arg, 10) || arg).padStart(2, '0');
    if (!CASOS[id]) {
      if (EM_BREVE.some((c) => c.id === id)) print(L('O Caso {0} ainda está em produção. Volte em breve, agente.', id), 'erro');
      else print(L('Caso não encontrado. Digite CASOS para ver a lista.'), 'erro');
      return;
    }
    evento(`caso-${id}-${modoDesafio ? 'desafio' : 'aberto'}`);
    fecharLab();
    if (db) db.close(); // o sql.js em asm.js tem memória limitada
    caso = CASOS[id];
    db = new SQL.Database();
    db.run(caso.seed);
    registrarFuncoes(db);
    casoProcs = {};
    (caso.procedimentos || []).forEach((t) => { const p = E.parseProcedure(t); casoProcs[p.nome] = p; });
    gabaritos = caso.missoes.map((m) => (m.resposta ? rodar(m.resposta) : null));
    desafio = !!modoDesafio;
    if (desafio) save.desafios[id] = Object.assign(novoEstado(), { inicio: Date.now() });
    const novo = !desafio && !save.casos[id];
    if (novo) save.casos[id] = novoEstado();
    save.caso = id;
    salvar();
    print('');
    if (desafio) {
      print(L('>>> MODO DESAFIO · CASO {0}: {1}', id, caso.titulo.toUpperCase()), 'titulo');
      print(L('As mesmas missões, sem DICA nem GUIA, contra o relógio. Cada tentativa errada custa 10 pontos.'), 'pista');
      const rec = save.recordes[id];
      if (rec) print(L('Seu recorde: {0} pts em {1}. MENU desiste.', rec.pontos, relogio(rec.tempo)), 'dim');
      mostrarMissao();
      return;
    }
    print(L('>>> ABRINDO CASO {0}: {1}', id, caso.titulo.toUpperCase()), 'titulo');
    if (st().concluido) {
      print(L('Este caso já foi resolvido. Agora você pode:'), 'dim');
      print(L('  CERTIFICADO   gerar o certificado de conclusão'), 'dim');
      print(L('  DESAFIO       jogar de novo sem dicas, contra o relógio'), 'dim');
      print(L('  REINICIAR SIM recomeçar do zero   ·   CASOS para outro caso'), 'dim');
      atualizarStatus();
      return;
    }
    if (novo || st().missao === 0) {
      print('');
      type(caso.intro, 'chefe');
      print('');
      print(L('Como jogar: leia a TAREFA e responda com SQL, com uma letra (A a D) ou no laboratório.'), 'dim');
      print(L('Teclas F1 a F7 (ou os botões lá embaixo) abrem ajuda, dicas e o dossiê.'), 'dim');
      if (EN) print(L('Os bancos dos casos estão em português: nomes de tabelas, colunas e dados.'), 'dim');
      if (id === '01') print(L('Nunca escreveu SQL? Aperte F7 para usar blocos clicáveis.'), 'dim');
    } else {
      print(L('Retomando de onde você parou.'), 'dim');
    }
    mostrarMissao();
  }

  // ---------- missões ----------
  function mostrarMissao(comBriefing) {
    const m = missaoAtual();
    if (!m) return;
    if (m.lab && labDe !== st().missao) abrirLab();
    if (!m.lab && lab) fecharLab();
    const anterior = MISSOES()[st().missao - 1];
    if (!anterior || anterior.cap !== m.cap) {
      const cap = caso.capitulos.find((c) => c.n === m.cap);
      print('');
      print(L('══════ CAPÍTULO {0}: {1} ══════', cap.n, cap.titulo.toUpperCase()), 'titulo');
    }
    print('');
    print(L('► MISSÃO {0}/{1}: {2}   [{3}]', st().missao + 1, MISSOES().length, m.titulo, rotulo(m.conceito)), 'titulo');
    if (comBriefing !== false) (desafio ? print : type)(`${caso.chefe}: ${m.briefing}`, 'chefe');
    print(L('TAREFA: {0}', m.tarefa), 'tarefa');
    if (m.tipo === 'escolha') {
      for (const [letra, texto] of Object.entries(m.opcoes)) print(`   ${letra}) ${texto}`, 'tarefa');
      print(L('(digite a letra da resposta · F3 = dica)'), 'dim');
    } else if (m.lab) {
      print(L('[LABORATÓRIO] Você está numa CÓPIA do banco: aqui pode criar, alterar e apagar.'), 'pista');
      print(L('(RESETAR volta a cópia ao original · TABELAS e ESTRUTURA mostram a cópia · F3 = dica)'), 'dim');
    } else if (m.tipo === 'form') {
      print(L('(digite FORM para abrir {0} · F3 = dica · F6 = guia)', m.form.url), 'dim');
    } else {
      print(L('(F3 = dica · F6 = guia do comando · você pode explorar à vontade antes de responder)'), 'dim');
    }
    montarTeclado();
    atualizarStatus();
  }

  function concluirMissao() {
    const e = st();
    const m = missaoAtual();
    const usadas = e.dicas[e.missao] || 0;
    const erros = e.erros[e.missao] || 0;
    const ganho = Math.max(10, 100 - [0, 10, 30, 70][usadas] - (desafio ? 10 : 20) * erros);
    if (!desafio) evento(`caso-${caso.id}-missao-${String(e.missao + 1).padStart(2, '0')}`);
    e.pontos += ganho;
    print('');
    MUSICA.jingle();
    print(L('✔ MISSÃO CUMPRIDA  +{0} pts', ganho) + (usadas ? (usadas > 1 ? L('  (usou {0} dicas)', usadas) : L('  (usou 1 dica)')) : ''), 'ok');
    if (desafio) {
      fecharLab();
      e.missao += 1;
      e.tentativas = 0;
      salvar();
      if (MISSOES()[e.missao]) mostrarMissao(); else finalizar();
      return;
    }
    type(`${caso.chefe}: ${m.sucesso}`, 'chefe');
    if (m.pista) {
      e.pistas.push(m.pista);
      print(L('[+] PISTA NO DOSSIÊ: {0}', m.pista), 'pista');
    }
    if (m.traco) Object.assign(e.tracos, m.traco);

    const prox = MISSOES()[e.missao + 1];
    fecharLab();
    e.missao += 1;
    e.tentativas = 0;
    if (prox && prox.cap !== m.cap) {
      const nova = caso.capitulos.find((c) => c.n === prox.cap);
      print('');
      print(L('★ PROMOÇÃO! Você agora é {0}.', nova.patente.toUpperCase()), 'ok');
    }
    salvar();
    if (prox) mostrarMissao();
    else finalizar();
  }

  function finalizar() {
    const e = st();
    const max = MISSOES().length * 100;
    if (desafio) {
      e.concluido = true;
      e.fim = Date.now();
      const seg = Math.round((e.fim - e.inicio) / 1000);
      const rec = save.recordes[caso.id];
      const novoRec = !rec || e.pontos > rec.pontos || (e.pontos === rec.pontos && seg < rec.tempo);
      if (novoRec) save.recordes[caso.id] = { pontos: e.pontos, tempo: seg, data: hoje() };
      evento(`caso-${caso.id}-desafio-concluido`);
      salvar();
      print('');
      print(L('══════ DESAFIO CONCLUÍDO · CASO {0} ══════', caso.id), 'titulo');
      print(L('PONTOS: {0} de {1}    TEMPO: {2}', e.pontos, max, relogio(seg)), 'ok');
      print(novoRec ? L('★ NOVO RECORDE!') : L('Recorde: {0} pts em {1}.', rec.pontos, relogio(rec.tempo)), novoRec ? 'ok' : 'dim');
      print(L('DESAFIO para tentar de novo · CERTIFICADO · CASOS para outro caso.'), 'dim');
      desafio = false;
      $keyboard.classList.add('hidden');
      atualizarStatus();
      return;
    }
    e.concluido = true;
    if (!e.concluidoEm) evento(`caso-${caso.id}-resolvido`);
    e.concluidoEm = e.concluidoEm || hoje();
    salvar();
    print(caso.epilogo, 'ascii');
    print(L('PONTUAÇÃO FINAL: {0} de {1}', e.pontos, max), 'ok');
    print(L('AVALIAÇÃO: {0}', selo(e.pontos, max)), 'ok');
    print(L('Caso {0} encerrado. Digite CERTIFICADO para o seu certificado, DESAFIO para jogar contra o relógio, ou CASOS.', caso.id), 'dim');
    $keyboard.classList.add('hidden');
    atualizarStatus();
  }

  function registrarFalha(motivo, armadilha) {
    const ef = st();
    ef.tentativas += 1;
    ef.tent = ef.tent || {};
    ef.tent[ef.missao] = (ef.tent[ef.missao] || 0) + 1;
    if (desafio) ef.erros[ef.missao] = (ef.erros[ef.missao] || 0) + 1;
    salvar();
    if (armadilha) print(`${caso.chefe}: ${armadilha}`, 'chefe');
    else if (motivo) print(L('» Ainda não é isso. {0}', motivo), 'dim');
    else print(L('» Consulta registrada, mas ainda não responde à tarefa. (MISSAO para reler)'), 'dim');
    if (st().tentativas === 3 && !(st().dicas[st().missao] > 0)) print(L('  Travou? Digite DICA (ou aperte F3).'), 'dim');
  }

  // ---------- formulário (Caso 02) ----------
  function abrirForm() {
    const m = missaoAtual();
    if (!m || m.tipo !== 'form') { print(L('Não há formulário nesta missão. FORM só funciona nas missões de laboratório.'), 'erro'); return; }
    print(`┌── ${m.form.url} ──`, 'titulo');
    print(L('│ Preencha os campos e aperte ENTER em cada um.'), 'dim');
    formFila = { campos: m.form.campos.slice(), entradas: {}, m };
    modo = 'form';
    atualizarStatus();
  }

  function campoForm(valor) {
    const campo = formFila.campos.shift();
    formFila.entradas[campo] = valor;
    print(`│ ${campo}: ${valor}`, 'echo');
    if (formFila.campos.length) { atualizarStatus(); return; }
    const { m, entradas } = formFila;
    modo = 'cmd';
    formFila = null;
    enviarForm(m, entradas);
  }

  function enviarForm(m, entradas) {
    const out = E.runForm(m.form, entradas, (sql, params) => db.exec(sql, params || undefined));
    print(L('└── enviado.'), 'titulo');
    print(L('Consulta montada pelo servidor (em destaque, o que você digitou):'), 'dim');
    printSegments(out.q.segments, 'sqlmontado');
    if (out.q.params) print(L('Valores enviados SEPARADOS: {0}', JSON.stringify(out.q.params)), 'sqlmontado');
    if (out.erro) {
      print(L('ERRO 500 - o servidor quebrou: {0}', out.erro), 'erro');
    } else {
      if (m.form.tela) print(L('SITE: {0}', m.form.tela(out.res)), 'tarefa');
      if (out.res.columns.length && out.res.values.length) print(E.formatTable(out.res.columns, out.res.values), 'table');
    }
    const v = m.aceitar({ res: out.res, erro: out.erro, entradas });
    if (v.ok) concluirMissao();
    else registrarFalha(v.motivo);
    atualizarStatus();
  }

  // ---------- múltipla escolha ----------
  function responder(letra) {
    const m = missaoAtual();
    if (!m || m.tipo !== 'escolha') { print(L('Esta missão não é de múltipla escolha.'), 'erro'); return; }
    letra = (letra || '').trim().toUpperCase().slice(0, 1);
    if (!m.opcoes[letra]) { print(L('Responda com uma das letras: {0}', Object.keys(m.opcoes).join(', ')), 'erro'); return; }
    print(m.porque[letra], letra === m.correta ? 'pista' : 'erro');
    if (letra === m.correta) { concluirMissao(); return; }
    const e = st();
    e.erros[e.missao] = (e.erros[e.missao] || 0) + 1;
    e.tent = e.tent || {};
    e.tent[e.missao] = (e.tent[e.missao] || 0) + 1;
    salvar();
    print(L('» Tente outra letra.'), 'dim');
  }

  // ---------- comandos ----------
  const AJUDA_PT = `COMANDOS DO TERMINAL
  CASOS               lista os casos; CASO <n> abre um caso
  MENU                volta para a tela inicial (F10)
  MISSAO              mostra a missão atual de novo
  DICA                pede uma dica (custa pontos: -10, -20, -40)
  GUIA                explica o conceito desta missão
  PISTAS              abre o seu dossiê do caso
  TABELAS             lista as tabelas do banco do caso (ou SHOW TABLES)
  ESTRUTURA <tabela>  mostra as colunas de uma tabela
  FORM                preenche o formulário do site (missões de laboratório)
  A / B / C / D       responde missões de múltipla escolha
  RESETAR             volta a cópia do laboratório ao original
  PROCEDIMENTOS       lista os procedimentos do banco (CALL só no laboratório)
  TECLADO             liga/desliga os blocos de SQL clicáveis
  MUSICA              liga/desliga a trilha sonora (F8)
  TRILHA [n]          troca a música (1 a 6)
  SOBRE               quem fez o jogo
  LIMPAR              limpa a tela
  REINICIAR           apaga o progresso do caso aberto
  CERTIFICADO         certificado de um caso resolvido (para imprimir ou PDF)
  DESAFIO             rejoga um caso resolvido sem dicas, contra o relógio
  TURMA <código>      informa o código da sua turma
  EXPORTAR            gera o código de progresso para enviar ao professor
  IDIOMA              muda o jogo para inglês (English)

  Qualquer coisa que comece com SELECT é enviada ao banco.
  No LABORATÓRIO também valem CREATE, ALTER, DROP, INSERT, UPDATE, DELETE,
  BEGIN / COMMIT / ROLLBACK e CALL.
  Setas ↑ e ↓ trazem de volta comandos anteriores.`;
  const AJUDA = TX.ajuda || AJUDA_PT;

  function precisaCaso() {
    if (caso) return false;
    print(L('Abra um caso primeiro: digite CASOS.'), 'erro');
    return true;
  }

  function cmdTabelas() {
    if (precisaCaso()) return;
    const t = rodar("SELECT name, type FROM sqlite_master WHERE type IN ('table', 'view') ORDER BY type, name");
    const linhas = t.values.map(([n, tipo]) => [n + (tipo === 'view' ? ' (view)' : ''), rodar(`SELECT COUNT(*) FROM "${n}"`).values[0][0]]);
    print(E.formatTable([L('tabela'), L('linhas')], linhas), 'table');
    print(L('Use ESTRUTURA <tabela> para ver as colunas.'), 'dim');
  }

  function cmdEstrutura(nome) {
    if (precisaCaso()) return;
    if (!nome) { print(L('Uso: ESTRUTURA <tabela>   (ex.: ESTRUTURA clientes)'), 'erro'); return; }
    const limpo = nome.replace(/"/g, '');
    const info = rodar(`PRAGMA table_info("${limpo}")`);
    if (!info.values.length) { print(L('A tabela "{0}" não existe. Digite TABELAS.', nome), 'erro'); return; }
    const exemplo = rodar(`SELECT * FROM "${limpo}" LIMIT 1`);
    const fk = {};
    rodar(`PRAGMA foreign_key_list("${limpo}")`).values.forEach((r) => { fk[r[3]] = `${r[2]}.${r[4] || 'id'}`; });
    const unica = new Set();
    rodar(`PRAGMA index_list("${limpo}")`).values.filter((r) => r[2] && r[3] === 'u').forEach((r) => {
      const cols = rodar(`PRAGMA index_info("${r[1]}")`).values;
      if (cols.length === 1) unica.add(cols[0][2]);
    });
    const tipo = (t) => {
      t = (t || '').toUpperCase();
      return L(t === 'REAL' ? 'número decimal' : t === 'INTEGER' ? 'número inteiro' : t === '' ? '(sem tipo)' : 'texto');
    };
    const chave = (r) => [r[5] ? 'PK' : '', unica.has(r[1]) ? 'UNIQUE' : '', fk[r[1]] ? 'FK → ' + fk[r[1]] : '', r[3] && !r[5] ? 'NOT NULL' : ''].filter(Boolean).join(' ');
    const linhas = info.values.map((r, i) => [r[1], tipo(r[2]), chave(r), exemplo.values[0] ? exemplo.values[0][i] : '']);
    print(E.formatTable([L('coluna'), L('tipo'), L('chave'), L('exemplo')], linhas), 'table');
    if (lab) print(L('(estrutura da CÓPIA do laboratório)'), 'dim');
  }

  function cmdPistas() {
    if (precisaCaso()) return;
    const e = st();
    print(L('┌─────────────── DOSSIÊ DO CASO {0} ───────────────┐', caso.id), 'titulo');
    // Em inglês, refaz a lista pelas missões já cumpridas (o save guarda o texto em português).
    let pistas = e.pistas;
    if (EN && !desafio) {
      const feitas = MISSOES().slice(0, e.concluido ? MISSOES().length : e.missao).map((m) => m.pista).filter(Boolean);
      if (feitas.length === e.pistas.length) pistas = feitas;
    }
    if (!pistas.length) print(L('  (vazio: resolva missões para juntar pistas)'), 'dim');
    pistas.forEach((p, i) => print(`  ${String(i + 1).padStart(2)}. ${p}`, 'pista'));
    if (caso.perfil) {
      print('');
      print('  ' + caso.perfil.titulo, 'titulo');
      for (const [chave, rotulo] of caso.perfil.campos) {
        const v = e.tracos[chave];
        print(`    ${(rotulo + ' ').padEnd(26, '.')} ${v || '???'}`, v ? 'pista' : 'dim');
      }
    }
    print('└─────────────────────────────────────────────────┘', 'titulo');
  }

  function cmdDica() {
    if (precisaCaso()) return;
    if (desafio) { print(L('Modo desafio: sem dicas, agente.'), 'erro'); return; }
    if (st().concluido) { print(L('Caso encerrado. Não há mais dicas.'), 'dim'); return; }
    const e = st();
    const m = missaoAtual();
    const usadas = e.dicas[e.missao] || 0;
    if (usadas >= 3) {
      print(L('Você já viu todas as dicas desta missão:'), 'dim');
      m.dicas.forEach((d, i) => print(L('  DICA {0}: {1}', i + 1, d), 'pista'));
      return;
    }
    e.dicas[e.missao] = usadas + 1;
    salvar();
    print(L('DICA {0}/3: {1}', usadas + 1, m.dicas[usadas]), 'pista');
    if (usadas + 1 < 3) print(L('(digite DICA de novo para uma dica mais direta)'), 'dim');
  }

  function cmdGuia() {
    if (precisaCaso()) return;
    if (desafio) { print(L('Modo desafio: sem guia, agente.'), 'erro'); return; }
    const m = MISSOES()[Math.min(st().missao, MISSOES().length - 1)];
    print(L('GUIA RÁPIDO: {0}', rotulo(m.conceito)), 'titulo');
    print(GUIA[m.conceito] || L('(sem guia para este tópico)'), 'ascii');
  }

  function cmdReiniciar(arg) {
    if (precisaCaso()) return;
    if (desafio) { print(L('Você está no modo desafio. DESAFIO recomeça o desafio; MENU sai.'), 'erro'); return; }
    if (!['SIM', 'YES'].includes((arg || '').toUpperCase())) {
      print(L('Isso apaga o progresso do Caso {0}. Para confirmar, digite: REINICIAR SIM', caso.id), 'erro');
      return;
    }
    delete save.casos[caso.id];
    salvar();
    $screen.innerHTML = '';
    abrirCaso(caso.id);
  }

  // ---------- certificado, desafio, turma, exportar ----------
  function idDe(arg) {
    if (arg) return String(parseInt(arg, 10) || arg).padStart(2, '0');
    return caso ? caso.id : null;
  }

  function cmdCertificado(arg) {
    evento('certificado');
    const id = idDe(arg);
    if (!id || !CASOS[id]) { print(L('Uso: CERTIFICADO <caso>   (ex.: CERTIFICADO 1)'), 'erro'); return; }
    const e = save.casos[id];
    if (!e || !e.concluido) { print(L('Resolva o Caso {0} primeiro: o certificado sai no fim do caso.', id), 'erro'); return; }
    mostrarCertificado(id);
    print(L('Certificado aberto. Use o botão IMPRIMIR (dá para salvar em PDF).'), 'dim');
  }

  function mostrarCertificado(id) {
    const c = CASOS[id];
    const e = save.casos[id];
    const data = e.concluidoEm || hoje();
    const max = c.missoes.length * 100;
    const cod = hashCurto(`${save.nome}|${save.turma || ''}|${id}|${e.pontos}|${data}`);
    const rec = save.recordes[id];
    const div = document.createElement('div');
    div.className = 'certificado';
    div.innerHTML = `<div class="cert-folha">
      <div class="cert-topo">${L('POLÍCIA CIVIL · DIVISÃO DE REPRESSÃO A CRIMES CIBERNÉTICOS')}</div>
      <div class="cert-titulo">${L('CERTIFICADO DE CONCLUSÃO')}</div>
      <p>${L('A DRCC certifica que')}</p>
      <div class="cert-nome">${esc(save.nome)}</div>
      ${save.turma ? `<p>${L('turma')} <b>${esc(save.turma)}</b></p>` : ''}
      <p>${L('resolveu o <b>Caso {0}: {1}</b> ({2}),<br>com {3} missões sobre: {4}.', esc(id), esc(c.titulo), esc(L(c.disciplina || '')), c.missoes.length, esc((c.assuntos || []).map(rotulo).join(', ')))}</p>
      <p>${L('Pontuação: <b>{0} de {1}</b>', e.pontos, max)} · ${esc(selo(e.pontos, max))}${rec ? '<br>' + L('Recorde no modo desafio: {0} pts em {1}', rec.pontos, relogio(rec.tempo)) : ''}</p>
      <div class="cert-rodape"><span>${L('Concluído em {0}', dataBR(data))}</span><span>${L('Código de verificação: {0}', cod)}</span></div>
      <div class="cert-site">${L('DRCC-DOS · um jogo para aprender SQL · dan1lo.github.io/sqlGame')}</div>
    </div>
    <div class="cert-acoes"><button type="button" class="cert-imprimir">${L('[ IMPRIMIR / SALVAR PDF ]')}</button> <button type="button" class="cert-fechar">${L('[ FECHAR ]')}</button></div>`;
    const fechar = () => { div.remove(); document.removeEventListener('keydown', esc3, true); $cmd.focus(); };
    const esc3 = (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); fechar(); } };
    div.querySelector('.cert-imprimir').onclick = () => window.print();
    div.querySelector('.cert-fechar').onclick = fechar;
    document.addEventListener('keydown', esc3, true);
    document.body.appendChild(div);
  }

  function cmdDesafio(arg) {
    const id = idDe(arg);
    if (!id || !CASOS[id]) { print(L('Uso: DESAFIO <caso>   (ex.: DESAFIO 2)'), 'erro'); return; }
    const e = save.casos[id];
    if (!e || !e.concluido) { print(L('O modo desafio libera depois que você resolve o Caso {0}.', id), 'erro'); return; }
    $screen.innerHTML = '';
    abrirCaso(id, true);
  }

  function cmdTurma(arg) {
    const v = (arg || '').trim();
    if (!v) { print(save.turma ? L('Turma: {0}. Para trocar: TURMA <código>', save.turma) : L('Nenhuma turma informada. Use: TURMA <código que o professor passou>'), 'dim'); return; }
    save.turma = v.slice(0, 30);
    salvar();
    print(L('Turma registrada: {0}. No fim, digite EXPORTAR e envie o código ao professor.', save.turma), 'ok');
  }

  function codigoProgresso() {
    const dados = { v: 1, nome: save.nome, turma: save.turma || '', data: new Date().toISOString().slice(0, 16), casos: {}, rec: save.recordes };
    for (const [id, e] of Object.entries(save.casos)) {
      dados.casos[id] = { m: e.missao, p: e.pontos, c: e.concluido ? 1 : 0, d: e.dicas || {}, t: e.tent || {}, em: e.concluidoEm || null, n: CASOS[id] ? CASOS[id].missoes.length : 0 };
    }
    const json = JSON.stringify(dados);
    return 'DRCC1.' + btoa(unescape(encodeURIComponent(json))) + '.' + hashCurto(json);
  }

  function cmdExportar() {
    evento('exportar');
    if (!save.nome) { print(L('Identifique-se primeiro (MENU).'), 'erro'); return; }
    if (!save.turma) print(L('Dica: informe sua turma com TURMA <código> antes de exportar.'), 'dim');
    const cod = codigoProgresso();
    print(L('CÓDIGO DE PROGRESSO (copie tudo e envie ao professor):'), 'titulo');
    print(cod, 'sqlmontado');
    if (navigator.clipboard) navigator.clipboard.writeText(cod).then(() => print(L('(já copiado para a área de transferência)'), 'dim'), () => {});
  }

  // Modo professor (abra com ?professor no endereço)
  function cmdIr(n) {
    if (precisaCaso()) return;
    const i = parseInt(n, 10) - 1;
    if (!(i >= 0 && i < MISSOES().length)) { print(L('Use IR 1 a IR {0}', MISSOES().length), 'erro'); return; }
    const e = st();
    e.missao = i;
    e.concluido = false;
    e.pistas = MISSOES().slice(0, i).map((m) => m.pista).filter(Boolean);
    e.tracos = Object.assign({}, ...MISSOES().slice(0, i).map((m) => m.traco || {}));
    salvar();
    fecharLab();
    mostrarMissao();
  }

  function cmdGabarito() {
    const m = missaoAtual();
    if (!m) { print('-', 'pista'); return; }
    if (m.tipo === 'form') print('FORM → ' + m.form.campos.map((c) => m.exemplo[c]).join('  →  '), 'pista');
    else if (m.tipo === 'escolha') print(L('Resposta: {0}', m.correta), 'pista');
    else if (m.lab) print([].concat(m.exemplo).join('\n   →  '), 'pista');
    else print(m.resposta, 'pista');
  }

  function executarLab(sql, m) {
    const bloqueio = E.checkLab(sql);
    if (bloqueio) { if (bloqueio !== 'vazio') print(bloqueio, 'erro'); return; }
    const exec = (q, b) => lab.exec(q, b);
    const out = E.runLab(sql, exec, () => lab.getRowsModified(), labProcs);
    labHist.push({ sql, tipo: out.tipo, erro: out.erro });
    if (out.erro) print(out.traduzido ? out.erro : E.translateError(out.erro), 'erro');
    else if (out.msg) print(out.msg, 'ok');
    else if (out.res.columns.length) print(E.formatTable(out.res.columns, out.res.values), 'table');
    else if (out.dml) print(out.linhas === 1 ? L('(1 linha alterada na cópia)') : L('({0} linhas alteradas na cópia)', out.linhas), 'dim');
    else if (out.ddl) print(L('(estrutura alterada na cópia · ESTRUTURA <tabela> para conferir)'), 'dim');
    else print(L('(nenhuma linha encontrada)'), 'dim');
    const v = m.verificar({
      run: (q) => ultimo(lab.exec(q)), orig: rodarOriginal, sql, res: out.res, erro: out.erro,
      hist: labHist, emTransacao: E.emTransacao(exec), procs: labProcs,
    });
    if (v.ok) { concluirMissao(); return; }
    if (v.silencioso) { if (v.motivo) print(v.motivo, 'dim'); return; }
    // SELECT no laboratório é exploração: só reclama quando o aluno mudou algo.
    if (!out.erro && (out.dml || out.ddl || /^(COMMIT|END|ROLLBACK)$/.test(out.tipo))) registrarFalha(v.motivo);
  }

  function executarSQL(sql) {
    if (precisaCaso()) return;
    const mLab = missaoAtual();
    if (mLab && mLab.lab && lab && !st().concluido) { executarLab(sql, mLab); return; }
    const bloqueio = E.checkReadOnly(sql);
    if (bloqueio) { if (bloqueio !== 'vazio') print(bloqueio, 'erro'); return; }
    let res;
    try {
      res = rodar(sql);
    } catch (err) {
      print(E.translateError(String(err.message || err)), 'erro');
      return;
    }
    if (res.columns.length) print(E.formatTable(res.columns, res.values), 'table');
    else print(L('(nenhuma linha encontrada)'), 'dim');

    const m = missaoAtual();
    if (st().concluido || !m) return;
    if (m.tipo === 'form') { print(L('» Consulta de exploração. Para a missão, use o formulário: digite FORM.'), 'dim'); return; }
    if (m.tipo === 'escolha') return;
    const veredito = E.compareResults(res, gabaritos[st().missao], m, sql);
    if (veredito.ok) { concluirMissao(); return; }
    registrarFalha(veredito.motivo, E.findTrap(m, sql, res));
  }

  function comando(linha) {
    if (modo === 'form') { campoForm(linha); return; }
    const raw = linha.trim();
    if (!raw) return;
    if (modo === 'nome') {
      save.nome = raw.slice(0, 20);
      modo = 'cmd';
      salvar();
      print(L('Identidade confirmada: AGENTE {0}.', save.nome.toUpperCase()), 'ok');
      menuCasos();
      atualizarStatus();
      return;
    }
    print(`${$prompt.textContent} ${raw}`, 'echo');
    historico.push(raw);
    posHist = historico.length;

    const [palavra, ...resto] = raw.split(/\s+/);
    const cmd = palavra.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const arg = resto.join(' ');
    const m = missaoAtual();
    if (m && m.tipo === 'escolha' && /^[A-D]\)?$/i.test(raw)) { responder(raw); atualizarStatus(); return; }
    // Comandos do MySQL que muita gente já conhece: SHOW TABLES, SHOW COLUMNS FROM t, DESCRIBE t.
    const limpo = raw.replace(/;\s*$/, '').trim();
    if (/^show\s+(full\s+)?tables$/i.test(limpo)) { cmdTabelas(); atualizarStatus(); return; }
    const sc = limpo.match(/^show\s+(?:full\s+)?(?:columns|fields)\s+(?:from|in)\s+(\w+)$/i);
    if (sc) { cmdEstrutura(sc[1]); atualizarStatus(); return; }

    switch (cmd) {
      case 'AJUDA': case 'HELP': case '?': print(AJUDA, 'ascii'); break;
      case 'CASOS': case 'CASES': menuCasos(); break;
      case 'MENU': case 'SAIR': case 'INICIO': case 'HOME': case 'EXIT': case 'QUIT': mostrarHome(); break;
      case 'MUSICA': case 'SOM': case 'MUSIC': case 'SOUND':
        print(MUSICA.alternar() ? L('♪ Música ligada: {0}. (F8 desliga · TRILHA troca)', L(MUSICA.nomeTrilha)) : L('Música desligada.'), 'dim');
        break;
      case 'TRILHA': case 'TRACK': {
        const n = parseInt(arg, 10);
        const nome = MUSICA.trilha(n >= 1 && n <= MUSICA.trilhas.length ? n - 1 : undefined);
        print(L('♪ Trilha: {0}.', L(nome)) + (MUSICA.ligada ? '' : L(' (a música está desligada: F8 liga)')), 'dim');
        break;
      }
      case 'SOBRE': case 'CREDITOS': case 'ABOUT': case 'CREDITS': print(SOBRE, 'ascii'); break;
      case 'IDIOMA': case 'LANGUAGE': case 'LANG': case 'LINGUA': trocarIdioma(arg); break;
      case 'CASO': case 'CASE': abrirCaso(arg); break;
      case 'MISSAO': case 'TAREFA': case 'MISSION': case 'TASK': if (!precisaCaso()) mostrarMissao(true); break;
      case 'DICA': case 'HINT': cmdDica(); break;
      case 'GUIA': case 'GUIDE': cmdGuia(); break;
      case 'PISTAS': case 'DOSSIE': case 'CLUES': case 'DOSSIER': cmdPistas(); break;
      case 'TABELAS': case 'TABLES': cmdTabelas(); break;
      case 'ESTRUTURA': case 'DESCREVER': case 'DESC': case 'DESCRIBE': case 'STRUCTURE': cmdEstrutura(arg.replace(/;\s*$/, '')); break;
      case 'FORM': case 'FORMULARIO': if (!precisaCaso()) abrirForm(); break;
      case 'RESPONDER': case 'ANSWER': responder(arg); break;
      case 'RESETAR': case 'RESET': cmdResetar(); break;
      case 'CERTIFICADO': case 'CERTIFICATE': cmdCertificado(arg); break;
      case 'DESAFIO': case 'CHALLENGE': cmdDesafio(arg); break;
      case 'TURMA': case 'CLASS': cmdTurma(arg); break;
      case 'EXPORTAR': case 'PROGRESSO': case 'EXPORT': case 'PROGRESS': cmdExportar(); break;
      case 'PROCEDIMENTOS': case 'PROCS': case 'PROCEDURES': cmdProcedimentos(); break;
      case 'LIMPAR': case 'CLS': case 'CLEAR': $screen.innerHTML = ''; break;
      case 'TECLADO': case 'KEYBOARD': case 'BLOCKS': alternarTeclado(); break;
      case 'REINICIAR': case 'RESTART': cmdReiniciar(arg); break;
      case 'IR': case 'GOTO':
        if (PROFESSOR) cmdIr(arg); else print(L('Comando não reconhecido: "{0}". Digite AJUDA.', palavra.toUpperCase()), 'erro');
        break;
      case 'GABARITO': case 'SOLUTION':
        if (PROFESSOR) cmdGabarito(); else print(L('Boa tentativa, agente. Use DICA.'), 'erro');
        break;
      default:
        if (/^(select|with|insert|update|delete|drop|alter|create|replace|begin|commit|rollback|end|savepoint|release|call|explain)\b/i.test(raw)) executarSQL(raw);
        else print(L('Comando não reconhecido: "{0}". Digite AJUDA. Consultas começam com SELECT.', palavra), 'erro');
    }
    atualizarStatus();
  }

  // ---------- teclado de blocos ----------
  const blocosDe = (m) => (m && (m.resposta || (m.lab && [].concat(m.exemplo).join(' ')))) || null;
  const ISCAS = ['CREATE TABLE', 'TEXT', 'INTEGER', 'PRIMARY KEY', 'SELECT', 'FROM', 'WHERE', 'AND', 'OR', '*', ',', '=', 'ORDER BY', 'LIMIT', 'COUNT(*)', 'DISTINCT', 'GROUP BY', 'NULL', 'LIKE', 'IN', 'clientes', 'acessos', 'nome', 'data'];

  function montarTeclado() {
    const m = missaoAtual();
    $keyboard.innerHTML = '';
    if (!blocosDe(m)) { $keyboard.classList.add('hidden'); return; }
    const blocos = E.tokenize(blocosDe(m));
    const extras = ISCAS.filter((x) => !blocos.includes(x)).sort(() => Math.random() - 0.5).slice(0, 4);
    const todos = [...new Set([...blocos, ...extras])].sort(() => Math.random() - 0.5);
    for (const b of todos) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = b;
      btn.onclick = () => {
        const v = $cmd.value;
        const semEspaco = b === ',' || b === ')' || v.endsWith('(') || v === '';
        $cmd.value = v + (semEspaco ? '' : ' ') + b;
        $cmd.focus();
      };
      $keyboard.appendChild(btn);
    }
    const ctrl = [
      [L('⌫ apagar bloco'), () => { $cmd.value = $cmd.value.replace(/\s*('[^']*'|\S+)\s*$/, ''); }],
      [L('limpar'), () => { $cmd.value = ''; }],
      [L('▶ executar'), () => { $form.requestSubmit(); }],
    ];
    for (const [t, fn] of ctrl) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ctrl';
      btn.textContent = t;
      btn.onclick = () => { fn(); $cmd.focus(); };
      $keyboard.appendChild(btn);
    }
  }

  function alternarTeclado() {
    const m = missaoAtual();
    if (!blocosDe(m)) {
      $keyboard.classList.add('hidden');
      print(L('O teclado de blocos só existe nas missões em que você escreve SQL.'), 'dim');
      return;
    }
    const on = $keyboard.classList.toggle('hidden') === false;
    print(on ? L('Teclado de blocos LIGADO: clique nos blocos para montar a consulta.') : L('Teclado de blocos desligado.'), 'dim');
  }

  // ---------- abertura ----------
  const LOGO = String.raw`
 ____  ____   ____ ____      ____   ___  ____
|  _ \|  _ \ / ___/ ___|    |  _ \ / _ \/ ___|
| | | | |_) | |  | |   _____| | | | | | \___ \
| |_| |  _ <| |__| |__|_____| |_| | |_| |___) |
|____/|_| \_\\____\____|    |____/ \___/|____/
  DIVISÃO DE REPRESSÃO A CRIMES CIBERNÉTICOS`;

  function bootTerminal() {
    $screen.innerHTML = '';
    print(L('DRCC-DOS versão 6.22   (C) 1994-2026 Polícia Civil'), 'dim');
    print(L('Memória base: 640K OK    Leitor de SQL: SQLite carregado'), 'dim');
    print(L('Digite AJUDA para ver os comandos. F10 volta ao menu.'), 'dim');
  }

  function boot() {
    save = carregar() || { versao: 4, nome: '', caso: null, casos: {} };
    save.desafios = save.desafios || {};
    save.recordes = save.recordes || {};
    const turmaUrl = new URLSearchParams(location.search).get('turma');
    if (turmaUrl) save.turma = turmaUrl.slice(0, 30);
    salvar();
    const ultimo = TODOS.findIndex((c) => c.id === save.caso);
    selecionado = ultimo >= 0 ? ultimo : 0;
    mostrarHome();
  }

  // ---------- tela inicial ----------
  function esc(t) {
    return String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function barra(feitas, total) {
    const n = 20;
    const cheio = Math.round((feitas / total) * n);
    return '█'.repeat(cheio) + '░'.repeat(n - cheio);
  }

  function renderAgente(alerta) {
    if (save.nome) {
      const pts = Object.values(save.casos).reduce((t, e) => t + (e.pontos || 0), 0);
      const resolvidos = Object.values(save.casos).filter((e) => e.concluido).length;
      $homeAgente.innerHTML = L('AGENTE <b>{0}</b> · {1} caso(s) resolvido(s) · {2} pts ', esc(save.nome.toUpperCase()), resolvidos, pts) +
        `<button type="button" id="trocar-nome" title="${L('Trocar nome')}">${L('[trocar]')}</button>`;
      document.getElementById('trocar-nome').onclick = () => { save.nome = ''; renderAgente(); };
    } else {
      $homeAgente.innerHTML = `<span class="${alerta ? 'alerta' : ''}">${L('IDENTIFIQUE-SE, AGENTE:')}</span> ` +
        `<input id="home-nome" maxlength="20" autocomplete="off" spellcheck="false" placeholder="${L('seu nome')}"> ` +
        '<button type="button" id="home-nome-ok">[ok]</button>';
      const inp = document.getElementById('home-nome');
      const ok = () => {
        const v = inp.value.trim();
        if (!v) { renderAgente(true); document.getElementById('home-nome').focus(); return; }
        save.nome = v.slice(0, 20);
        salvar();
        renderAgente();
        renderHome();
      };
      inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); ok(); } });
      document.getElementById('home-nome-ok').onclick = ok;
      setTimeout(() => inp.focus(), 50);
    }
  }

  function renderHome() {
    $homeLista.innerHTML = '';
    TODOS.forEach((c, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'caso-card' + (i === selecionado ? ' sel' : '') + (CASOS[c.id] ? '' : ' bloqueado');
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', i === selecionado);
      btn.innerHTML = `<span class="num">${L('CASO')} ${esc(c.id)}</span>` +
        `<span class="tit">${esc(c.titulo)}</span>` +
        `<span class="linha"><span class="tag">${esc(L(c.disciplina || ''))}</span><span class="situ">${esc(situacao(c))}</span></span>`;
      btn.onclick = () => { if (selecionado === i) abrirDoHome(); else { selecionado = i; renderHome(); } };
      btn.ondblclick = abrirDoHome;
      $homeLista.appendChild(btn);
      if (i === selecionado) requestAnimationFrame(() => btn.scrollIntoView({ block: 'nearest' }));
    });
    renderDossie();
  }

  function renderDossie() {
    const c = TODOS[selecionado];
    const pronto = !!CASOS[c.id];
    const e = save.casos[c.id];
    let carimbo = '';
    if (!pronto) carimbo = `<div class="carimbo breve">${L('EM BREVE')}</div>`;
    else if (e && e.concluido) carimbo = `<div class="carimbo">${L('RESOLVIDO')}</div>`;
    let progresso = '';
    if (pronto) {
      const total = c.missoes.length;
      const feitas = e ? (e.concluido ? total : e.missao) : 0;
      progresso = `<div class="dossie-rotulo">${L('PROGRESSO')}</div>` +
        `<div><span class="barra">${barra(feitas, total)}</span> ${L('{0}/{1} missões', feitas, total)}${e ? ` · ${e.pontos} pts` : ''}</div>`;
      const rec = save.recordes[c.id];
      if (rec) progresso += `<div class="dim">${L('Recorde no desafio: {0} pts em {1}', rec.pontos, relogio(rec.tempo))}</div>`;
    }
    const acao = L(!pronto ? 'EM PRODUÇÃO' : !e || (!e.concluido && e.missao === 0) ? '▶ ABRIR DOSSIÊ' : e.concluido ? '▶ ABRIR TERMINAL DO CASO' : '▶ CONTINUAR');
    $homeDossie.innerHTML = carimbo +
      `<div class="dossie-num">${L('CASO')} ${esc(c.id)} · ${esc(L(c.disciplina || ''))} · ${L('DIFICULDADE')} ${'★'.repeat(c.dificuldade || 1)}${'☆'.repeat(5 - (c.dificuldade || 1))}</div>` +
      `<h2 class="dossie-tit">${esc(c.titulo)}</h2>` +
      `<p class="dossie-sinopse">${esc(c.sinopse || '')}</p>` +
      `<div class="dossie-rotulo">${L('O QUE VOCÊ VAI USAR')}</div>` +
      `<div class="chips">${(c.assuntos || []).map((a) => `<span class="chip">${esc(rotulo(a))}</span>`).join('')}</div>` +
      progresso +
      `<div class="dossie-acoes"><button type="button" class="abrir" id="btn-abrir" ${pronto ? '' : 'disabled'}>${acao}</button>` +
      (e && e.concluido ? `<button type="button" id="btn-desafio">${L('[ MODO DESAFIO ]')}</button><button type="button" id="btn-cert">${L('[ CERTIFICADO ]')}</button>` : '') +
      '</div>';
    const b = document.getElementById('btn-abrir');
    if (pronto) b.onclick = () => abrirDoHome();
    if (e && e.concluido) {
      document.getElementById('btn-desafio').onclick = () => abrirDoHome(true);
      document.getElementById('btn-cert').onclick = () => { if (save.nome) mostrarCertificado(c.id); else renderAgente(true); };
    }
  }

  function abrirDoHome(modoDesafio) {
    const c = TODOS[selecionado];
    if (!CASOS[c.id]) return;
    if (!save.nome) { renderAgente(true); return; }
    naHome = false;
    $crt.classList.remove('em-home');
    bootTerminal();
    if (PROFESSOR) print(L('[MODO PROFESSOR] comandos extras: IR <n>, GABARITO'), 'pista');
    abrirCaso(c.id, modoDesafio === true);
    $cmd.focus();
  }

  function mostrarHome() {
    naHome = true;
    if (desafio) { desafio = false; fecharLab(); caso = null; }
    modo = 'cmd';
    formFila = null;
    $crt.classList.add('em-home');
    document.getElementById('ticker').textContent = TODOS.map((c) => c.manchete).filter(Boolean)
      .map((m) => `◆ ${m}`).join('     ') + '     ◆ ' + L('DRCC CONTRATA: AGENTES QUE SAIBAM SQL');
    renderAgente();
    renderHome();
  }

  function modalHome(texto, imagem) {
    const div = document.createElement('div');
    div.className = 'home-modal';
    if (imagem) {
      const img = document.createElement('img');
      img.src = imagem.src;
      img.alt = imagem.alt;
      img.className = 'modal-foto';
      div.appendChild(img);
    }
    div.appendChild(document.createTextNode(texto + '\n\n' + L('[ clique ou aperte ESC para fechar ]')));
    const fechar = () => { div.remove(); document.removeEventListener('keydown', esc2, true); };
    const esc2 = (ev) => { if (ev.key === 'Escape' || ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); fechar(); } };
    div.onclick = fechar;
    document.addEventListener('keydown', esc2, true);
    document.getElementById('home').appendChild(div);
  }

  function atualizarBotoesMusica(on, nome) {
    nome = nome || MUSICA.nomeTrilha || '';
    document.querySelectorAll('.btn-musica').forEach((b) => { b.textContent = L(on ? '[ ♪ Música: ligada ]' : '[ ♪ Música: desligada ]'); });
    document.querySelectorAll('.btn-trilha').forEach((b) => { b.textContent = L('[ Trilha: {0} ]', L(nome)); });
    document.querySelectorAll('.btn-musica-f').forEach((b) => { b.innerHTML = L('<b>F8</b> Música {0}', on ? 'on' : 'off'); });
  }
  MUSICA.aoMudar(atualizarBotoesMusica);
  document.querySelectorAll('.btn-musica').forEach((b) => { b.onclick = () => MUSICA.alternar(); });
  document.querySelectorAll('.btn-trilha').forEach((b) => { b.onclick = () => MUSICA.trilha && MUSICA.trilha(); });
  atualizarBotoesMusica(MUSICA.ligada, MUSICA.nomeTrilha);

  const SOBRE_PT = `SOBRE O DRCC-DOS

  Criado por DANILO MONTEIRO
  Doutor em Ciência da Computação.
  Professor da graduação, do mestrado e do
  doutorado na CESAR School, em Recife (PE).
  Pesquisa inteligência artificial, futuro do
  trabalho e colaboração entre pessoas e IA.

  LinkedIn: linkedin.com/in/prof-danilo-monteiro
  GitHub:   github.com/dan1lo

  A ideia nasceu em 2018: ensinar SQL jogando.
  Em 2020 virou um protótipo em PHP; em 2026,
  este terminal, com quatro casos na ordem das
  disciplinas de Banco de Dados.
  Reescrito com ajuda de IA (Claude, Anthropic).

  Código: github.com/dan1lo/sqlGame
  Nomes, empresas e dados dos casos são fictícios.
  Licença CC BY-NC-ND 4.0: use e compartilhe com
  crédito; para adaptar ou vender, fale comigo.`;
  const SOBRE = TX.sobre || SOBRE_PT;

  document.getElementById('btn-sobre').onclick = () => modalHome(SOBRE, { src: 'img/danilo-dos.png', alt: L('Retrato pixelado de Danilo Monteiro') });

  // ---------- idioma ----------
  // Grava a escolha e recarrega a página com ?lang= (o resto do endereço fica igual).
  function trocarIdioma(arg) {
    const a = String(arg || '').trim().toLowerCase();
    const novo = /^(en|eng|english|ingles|inglês)$/.test(a) ? 'en' : /^(pt|pt-br|portugues|português|portuguese)$/.test(a) ? 'pt' : (EN ? 'pt' : 'en');
    try { localStorage.setItem('sqlgame-idioma', novo); } catch (e) { /* modo anônimo */ }
    const url = new URL(location.href);
    url.searchParams.set('lang', novo);
    location.href = url.toString();
  }
  const $btnIdioma = document.getElementById('btn-idioma');
  if ($btnIdioma) {
    $btnIdioma.textContent = EN ? '[ Português ]' : '[ English ]';
    $btnIdioma.lang = EN ? 'pt-BR' : 'en';
    $btnIdioma.onclick = () => trocarIdioma();
  }

  // Textos fixos do index.html
  const FKEY_EN = { AJUDA: 'HELP', MISSAO: 'MISSION', DICA: 'HINT', PISTAS: 'CLUES', TABELAS: 'TABLES', GUIA: 'GUIDE', TECLADO: 'KEYBOARD', MUSICA: 'MUSIC' };
  function traduzirPagina() {
    if (!EN) return;
    document.title = L('DRCC-DOS · SQL Game');
    const txt = (sel, t) => { const el = document.querySelector(sel); if (el) el.textContent = L(t); };
    txt('.home-sub', 'INVESTIGAÇÕES EM SQL · DIVISÃO DE REPRESSÃO A CRIMES CIBERNÉTICOS');
    txt('.home-rodape span', '↑ ↓ escolher caso · ENTER abrir · M música · T trilha');
    txt('#btn-como', '[ Como jogar ]');
    txt('#btn-prof', '[ Para professores ]');
    txt('#btn-sobre', '[ Sobre ]');
    const rot = (sel, attr, t) => { const el = document.querySelector(sel); if (el) el.setAttribute(attr, L(t)); };
    rot('#home', 'aria-label', 'Menu principal');
    rot('#home-lista', 'aria-label', 'Casos');
    rot('#keyboard', 'aria-label', 'Teclado SQL');
    document.querySelectorAll('.fkeys button').forEach((b) => {
      const tecla = b.querySelector('b');
      const nome = b.textContent.replace(tecla ? tecla.textContent : '', '').trim();
      if (b.dataset.cmd && FKEY_EN[b.dataset.cmd]) b.dataset.cmd = FKEY_EN[b.dataset.cmd];
      if (tecla && !b.classList.contains('btn-musica-f')) b.innerHTML = `<b>${tecla.textContent}</b> ${esc(L(nome))}`;
    });
  }

  traduzirPagina();

  document.getElementById('btn-como').onclick = () => modalHome(TX.como || `COMO JOGAR

Cada caso é uma investigação. Você recebe um terminal ligado ao banco de
dados do caso e uma delegada que passa as missões.

1. Leia a TAREFA da missão.
2. Responda do jeito que ela pede:
   - escrevendo uma consulta SQL e apertando ENTER;
   - digitando a letra certa (A, B, C ou D);
   - no LABORATÓRIO, uma cópia do banco onde dá para criar e alterar
     (RESETAR volta a cópia ao original).
3. Acertou? A missão é cumprida e você ganha uma pista.

Pode explorar à vontade: consultas que não respondem à tarefa só mostram
o resultado. Fora do laboratório o banco é somente leitura.

TECLAS
  F1 ajuda   F2 missão   F3 dica (custa pontos)   F4 dossiê de pistas
  F5 tabelas F6 guia do comando   F7 blocos clicáveis   F8 música
  F10 este menu

O progresso fica salvo neste navegador.`);

  document.getElementById('btn-prof').onclick = () => modalHome(TX.prof || `PARA PROFESSORES

• Abra o jogo com  ?professor  no fim do endereço
  (ex.: index.html?professor) para liberar dois comandos no terminal:
    IR <n>      pula para a missão n
    GABARITO    mostra uma resposta da missão atual

• Ordem dos casos (ordem de aprendizado):
    Caso 01  modelo ER, DDL e normalização (BD1)
    Caso 02  consultas SELECT e INSERT/UPDATE/DELETE (BD1)
    Caso 03  transações, triggers, views, índices, recursivas,
             procedimentos, OLAP (BD2)
    Caso 04  injeção de SQL e defesa (fechamento)

• As missões são validadas pelo RESULTADO da consulta, não pelo texto.
  Qualquer SQL correto é aceito.

• Turma: passe o link com  ?turma=CODIGO  (ex.: index.html?turma=BD1-2027)
  ou peça para cada estudante digitar  TURMA <código>. No fim, cada um digita
  EXPORTAR e manda o código. Cole os códigos em  professor.html
  para ver o progresso da turma, onde ela trava, e baixar CSV.
• Certificado (CERTIFICADO) e modo desafio (DESAFIO) liberam ao
  resolver um caso.

• Assuntos de cada caso: docs/ASSUNTOS-POR-CASO.md
• Roteiro e como criar missões: docs/ROTEIRO.md`);

  // ---------- eventos ----------
  $form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (digitando) { pular = true; return; }
    const v = $cmd.value;
    $cmd.value = '';
    comando(v);
  });

  $cmd.addEventListener('keydown', (ev) => {
    if (digitando && ev.key !== 'Enter') pular = true;
    if (modo !== 'cmd') return;
    if (ev.key === 'ArrowUp' && historico.length) {
      posHist = Math.max(0, posHist - 1);
      $cmd.value = historico[posHist];
      ev.preventDefault();
    } else if (ev.key === 'ArrowDown' && historico.length) {
      posHist = Math.min(historico.length, posHist + 1);
      $cmd.value = historico[posHist] || '';
      ev.preventDefault();
    }
  });

  const FKEYS = EN
    ? { F1: 'HELP', F2: 'MISSION', F3: 'HINT', F4: 'CLUES', F5: 'TABLES', F6: 'GUIDE', F7: 'KEYBOARD', F8: 'MUSIC', F10: 'MENU' }
    : { F1: 'AJUDA', F2: 'MISSAO', F3: 'DICA', F4: 'PISTAS', F5: 'TABELAS', F6: 'GUIA', F7: 'TECLADO', F8: 'MUSICA', F10: 'MENU' };
  document.addEventListener('keydown', (ev) => {
    if (naHome) {
      if (ev.target && ev.target.id === 'home-nome') return;
      if (document.querySelector('.home-modal')) return;
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
        ev.preventDefault();
        selecionado = (selecionado + (ev.key === 'ArrowDown' ? 1 : -1) + TODOS.length) % TODOS.length;
        renderHome();
      } else if (ev.key === 'Enter') {
        ev.preventDefault();
        abrirDoHome();
      } else if (ev.key === 'm' || ev.key === 'M' || ev.key === 'F8') {
        ev.preventDefault();
        MUSICA.alternar();
      } else if ((ev.key === 't' || ev.key === 'T') && MUSICA.trilha) {
        ev.preventDefault();
        MUSICA.trilha();
      }
      return;
    }
    if (FKEYS[ev.key] && modo === 'cmd') {
      ev.preventDefault();
      comando(FKEYS[ev.key]);
    }
  });
  document.querySelectorAll('.fkeys button').forEach((b) => {
    b.addEventListener('click', () => { if (modo === 'cmd') comando(b.dataset.cmd); $cmd.focus(); });
  });
  document.addEventListener('click', (ev) => {
    if (naHome) return;
    if (!window.getSelection().toString() && ev.target.tagName !== 'BUTTON') $cmd.focus();
  });
  $screen.addEventListener('click', () => { if (digitando) pular = true; });

  setInterval(() => { if (desafio && !naHome && caso) atualizarStatus(); }, 1000);

  // ---------- início ----------
  initSqlJs().then((mod) => {
    SQL = mod;
    boot();
  }).catch((err) => {
    addLine(L('Falha ao carregar o banco de dados: {0}', err), 'erro');
  });
})();
