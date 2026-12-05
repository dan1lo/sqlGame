// Tela do jogo: terminal estilo MS-DOS, menu de casos, comandos, progresso salvo.
(function () {
  'use strict';

  const E = window.SQLGAME_ENGINE;
  const CASOS = window.SQLGAME_CASOS;
  const IDS = Object.keys(CASOS).sort();
  const EM_BREVE = (window.SQLGAME_EM_BREVE || []).filter((c) => !CASOS[c.id]);
  const TODOS = [...IDS.map((id) => CASOS[id]), ...EM_BREVE].sort((a, b) => a.id.localeCompare(b.id));
  const GUIA = window.SQLGAME_GUIA;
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

  const st = () => save.casos[caso.id];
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
    if (caso) {
      const m = Math.min(st().missao + 1, MISSOES().length);
      $status.textContent =
        ` DRCC-DOS  │  CASO ${caso.id}: ${caso.curto}  │  MISSÃO ${String(m).padStart(2, '0')}/${MISSOES().length}  │  ` +
        `AGENTE ${nome} (${patente()})  │  ${st().pontos} PTS`;
    } else {
      $status.textContent = ` DRCC-DOS  │  AGENTE ${nome}  │  ESCOLHA UM CASO`;
    }
    if (modo === 'nome') $prompt.textContent = 'NOME>';
    else if (modo === 'form') $prompt.textContent = formFila.campos[0] + ':';
    else $prompt.textContent = caso ? `C:\\DRCC\\CASO${caso.id}${lab ? '\\LAB' : ''}>` : 'C:\\DRCC>';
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
    if (!lista.length) { print('Este banco não tem procedimentos.', 'dim'); return; }
    print('PROCEDIMENTOS', 'titulo');
    for (const p of lista) {
      print(`  ${p.nome}(${p.params.join(', ')})`, 'tarefa');
      p.corpo.forEach((c) => print('      ' + c + ';', 'ascii'));
    }
    print(lab ? 'Para executar: CALL nome(valores)   (só no laboratório)' : 'Procedimentos só podem ser chamados (CALL) nas missões de laboratório.', 'dim');
  }
  function cmdResetar() {
    const m = missaoAtual();
    if (!m || !m.lab || st().concluido) { print('RESETAR só funciona nas missões de laboratório.', 'erro'); return; }
    abrirLab();
    print('Laboratório resetado: a cópia voltou a ser igual ao banco original.', 'ok');
  }

  // ---------- casos ----------
  function situacao(c) {
    if (!CASOS[c.id]) return 'em breve';
    const e = save.casos[c.id];
    if (!e) return 'novo';
    if (e.concluido) return `✔ resolvido · ${e.pontos} pts`;
    return `missão ${e.missao + 1}/${c.missoes.length}`;
  }

  function menuCasos() {
    print('');
    print('CASOS', 'titulo');
    TODOS.forEach((c) => {
      print(`  Caso ${c.id}: ${c.titulo.padEnd(28)} [${situacao(c)}]`, CASOS[c.id] ? 'tarefa' : 'dim');
    });
    print('Digite CASO <número> para abrir (ex.: CASO 1), ou MENU para a tela inicial.', 'dim');
  }

  function abrirCaso(arg) {
    const id = String(parseInt(arg, 10) || arg).padStart(2, '0');
    if (!CASOS[id]) {
      if (EM_BREVE.some((c) => c.id === id)) print(`O Caso ${id} ainda está em produção. Volte em breve, agente.`, 'erro');
      else print('Caso não encontrado. Digite CASOS para ver a lista.', 'erro');
      return;
    }
    fecharLab();
    if (db) db.close(); // o sql.js em asm.js tem memória limitada
    caso = CASOS[id];
    db = new SQL.Database();
    db.run(caso.seed);
    registrarFuncoes(db);
    casoProcs = {};
    (caso.procedimentos || []).forEach((t) => { const p = E.parseProcedure(t); casoProcs[p.nome] = p; });
    gabaritos = caso.missoes.map((m) => (m.resposta ? rodar(m.resposta) : null));
    const novo = !save.casos[id];
    if (novo) save.casos[id] = novoEstado();
    save.caso = id;
    salvar();
    print('');
    print(`>>> ABRINDO CASO ${id}: ${caso.titulo.toUpperCase()}`, 'titulo');
    if (st().concluido) {
      print('Este caso já foi resolvido. Digite REINICIAR SIM para jogar de novo, ou CASOS para outro.', 'dim');
      atualizarStatus();
      return;
    }
    if (novo || st().missao === 0) {
      print('');
      type(caso.intro, 'chefe');
      print('');
      print('Como jogar: leia a TAREFA e responda com SQL, com uma letra (A a D) ou no laboratório.', 'dim');
      print('Teclas F1 a F7 (ou os botões lá embaixo) abrem ajuda, dicas e o dossiê.', 'dim');
      if (id === '01') print('Nunca escreveu SQL? Aperte F7 para usar blocos clicáveis.', 'dim');
    } else {
      print('Retomando de onde você parou.', 'dim');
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
      print(`══════ CAPÍTULO ${cap.n}: ${cap.titulo.toUpperCase()} ══════`, 'titulo');
    }
    print('');
    print(`► MISSÃO ${st().missao + 1}/${MISSOES().length}: ${m.titulo}   [${m.conceito}]`, 'titulo');
    if (comBriefing !== false) type(`${caso.chefe}: ${m.briefing}`, 'chefe');
    print('TAREFA: ' + m.tarefa, 'tarefa');
    if (m.tipo === 'escolha') {
      for (const [letra, texto] of Object.entries(m.opcoes)) print(`   ${letra}) ${texto}`, 'tarefa');
      print('(digite a letra da resposta · F3 = dica)', 'dim');
    } else if (m.lab) {
      print('[LABORATÓRIO] Você está numa CÓPIA do banco: aqui pode criar, alterar e apagar.', 'pista');
      print('(RESETAR volta a cópia ao original · TABELAS e ESTRUTURA mostram a cópia · F3 = dica)', 'dim');
    } else if (m.tipo === 'form') {
      print(`(digite FORM para abrir ${m.form.url} · F3 = dica · F6 = guia)`, 'dim');
    } else {
      print('(F3 = dica · F6 = guia do comando · você pode explorar à vontade antes de responder)', 'dim');
    }
    montarTeclado();
    atualizarStatus();
  }

  function concluirMissao() {
    const e = st();
    const m = missaoAtual();
    const usadas = e.dicas[e.missao] || 0;
    const erros = e.erros[e.missao] || 0;
    const ganho = Math.max(10, 100 - [0, 10, 30, 70][usadas] - 20 * erros);
    e.pontos += ganho;
    print('');
    MUSICA.jingle();
    print(`✔ MISSÃO CUMPRIDA  +${ganho} pts${usadas ? `  (usou ${usadas} dica${usadas > 1 ? 's' : ''})` : ''}`, 'ok');
    type(`${caso.chefe}: ${m.sucesso}`, 'chefe');
    if (m.pista) {
      e.pistas.push(m.pista);
      print('[+] PISTA NO DOSSIÊ: ' + m.pista, 'pista');
    }
    if (m.traco) Object.assign(e.tracos, m.traco);

    const prox = MISSOES()[e.missao + 1];
    fecharLab();
    e.missao += 1;
    e.tentativas = 0;
    if (prox && prox.cap !== m.cap) {
      const nova = caso.capitulos.find((c) => c.n === prox.cap);
      print('');
      print(`★ PROMOÇÃO! Você agora é ${nova.patente.toUpperCase()}.`, 'ok');
    }
    salvar();
    if (prox) mostrarMissao();
    else finalizar();
  }

  function finalizar() {
    const e = st();
    e.concluido = true;
    salvar();
    print(caso.epilogo, 'ascii');
    const max = MISSOES().length * 100;
    print(`PONTUAÇÃO FINAL: ${e.pontos} de ${max}`, 'ok');
    const pct = e.pontos / max;
    const selo = pct >= 0.9 ? 'LENDA DA DRCC' : pct >= 0.7 ? 'AGENTE DE ELITE' : pct >= 0.5 ? 'BOA INVESTIGAÇÃO' : 'CASO RESOLVIDO (com ajuda!)';
    print(`AVALIAÇÃO: ${selo}`, 'ok');
    print(`Caso ${caso.id} encerrado. Digite CASOS para escolher outro caso.`, 'dim');
    $keyboard.classList.add('hidden');
    atualizarStatus();
  }

  function registrarFalha(motivo, armadilha) {
    st().tentativas += 1;
    if (armadilha) print(`${caso.chefe}: ${armadilha}`, 'chefe');
    else if (motivo) print('» Ainda não é isso. ' + motivo, 'dim');
    else print('» Consulta registrada, mas ainda não responde à tarefa. (MISSAO para reler)', 'dim');
    if (st().tentativas === 3 && !(st().dicas[st().missao] > 0)) print('  Travou? Digite DICA (ou aperte F3).', 'dim');
  }

  // ---------- formulário (Caso 02) ----------
  function abrirForm() {
    const m = missaoAtual();
    if (!m || m.tipo !== 'form') { print('Não há formulário nesta missão. FORM só funciona nas missões de laboratório.', 'erro'); return; }
    print(`┌── ${m.form.url} ──`, 'titulo');
    print('│ Preencha os campos e aperte ENTER em cada um.', 'dim');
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
    print('└── enviado.', 'titulo');
    print('Consulta montada pelo servidor (em destaque, o que você digitou):', 'dim');
    printSegments(out.q.segments, 'sqlmontado');
    if (out.q.params) print('Valores enviados SEPARADOS: ' + JSON.stringify(out.q.params), 'sqlmontado');
    if (out.erro) {
      print('ERRO 500 - o servidor quebrou: ' + out.erro, 'erro');
    } else {
      if (m.form.tela) print('SITE: ' + m.form.tela(out.res), 'tarefa');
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
    if (!m || m.tipo !== 'escolha') { print('Esta missão não é de múltipla escolha.', 'erro'); return; }
    letra = (letra || '').trim().toUpperCase().slice(0, 1);
    if (!m.opcoes[letra]) { print(`Responda com uma das letras: ${Object.keys(m.opcoes).join(', ')}`, 'erro'); return; }
    print(m.porque[letra], letra === m.correta ? 'pista' : 'erro');
    if (letra === m.correta) { concluirMissao(); return; }
    const e = st();
    e.erros[e.missao] = (e.erros[e.missao] || 0) + 1;
    salvar();
    print('» Tente outra letra.', 'dim');
  }

  // ---------- comandos ----------
  const AJUDA = `COMANDOS DO TERMINAL
  CASOS               lista os casos; CASO <n> abre um caso
  MENU                volta para a tela inicial (F10)
  MISSAO              mostra a missão atual de novo
  DICA                pede uma dica (custa pontos: -10, -20, -40)
  GUIA                explica o conceito desta missão
  PISTAS              abre o seu dossiê do caso
  TABELAS             lista as tabelas do banco do caso
  ESTRUTURA <tabela>  mostra as colunas de uma tabela
  FORM                preenche o formulário do site (missões de laboratório)
  A / B / C / D       responde missões de múltipla escolha
  RESETAR             volta a cópia do laboratório ao original
  PROCEDIMENTOS       lista os procedimentos do banco (CALL só no laboratório)
  TECLADO             liga/desliga os blocos de SQL clicáveis
  MUSICA              liga/desliga a trilha sonora (F8)
  LIMPAR              limpa a tela
  REINICIAR           apaga o progresso do caso aberto

  Qualquer coisa que comece com SELECT é enviada ao banco.
  No LABORATÓRIO também valem CREATE, ALTER, DROP, INSERT, UPDATE, DELETE,
  BEGIN / COMMIT / ROLLBACK e CALL.
  Setas ↑ e ↓ trazem de volta comandos anteriores.`;

  function precisaCaso() {
    if (caso) return false;
    print('Abra um caso primeiro: digite CASOS.', 'erro');
    return true;
  }

  function cmdTabelas() {
    if (precisaCaso()) return;
    const t = rodar("SELECT name, type FROM sqlite_master WHERE type IN ('table', 'view') ORDER BY type, name");
    const linhas = t.values.map(([n, tipo]) => [n + (tipo === 'view' ? ' (view)' : ''), rodar(`SELECT COUNT(*) FROM "${n}"`).values[0][0]]);
    print(E.formatTable(['tabela', 'linhas'], linhas), 'table');
    print('Use ESTRUTURA <tabela> para ver as colunas.', 'dim');
  }

  function cmdEstrutura(nome) {
    if (precisaCaso()) return;
    if (!nome) { print('Uso: ESTRUTURA <tabela>   (ex.: ESTRUTURA clientes)', 'erro'); return; }
    const limpo = nome.replace(/"/g, '');
    const info = rodar(`PRAGMA table_info("${limpo}")`);
    if (!info.values.length) { print(`A tabela "${nome}" não existe. Digite TABELAS.`, 'erro'); return; }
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
      return t === 'REAL' ? 'número decimal' : t === 'INTEGER' ? 'número inteiro' : t === '' ? '(sem tipo)' : 'texto';
    };
    const chave = (r) => [r[5] ? 'PK' : '', unica.has(r[1]) ? 'UNIQUE' : '', fk[r[1]] ? 'FK → ' + fk[r[1]] : '', r[3] && !r[5] ? 'NOT NULL' : ''].filter(Boolean).join(' ');
    const linhas = info.values.map((r, i) => [r[1], tipo(r[2]), chave(r), exemplo.values[0] ? exemplo.values[0][i] : '']);
    print(E.formatTable(['coluna', 'tipo', 'chave', 'exemplo'], linhas), 'table');
    if (lab) print('(estrutura da CÓPIA do laboratório)', 'dim');
  }

  function cmdPistas() {
    if (precisaCaso()) return;
    const e = st();
    print(`┌─────────────── DOSSIÊ DO CASO ${caso.id} ───────────────┐`, 'titulo');
    if (!e.pistas.length) print('  (vazio: resolva missões para juntar pistas)', 'dim');
    e.pistas.forEach((p, i) => print(`  ${String(i + 1).padStart(2)}. ${p}`, 'pista'));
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
    if (st().concluido) { print('Caso encerrado. Não há mais dicas.', 'dim'); return; }
    const e = st();
    const m = missaoAtual();
    const usadas = e.dicas[e.missao] || 0;
    if (usadas >= 3) {
      print('Você já viu todas as dicas desta missão:', 'dim');
      m.dicas.forEach((d, i) => print(`  DICA ${i + 1}: ${d}`, 'pista'));
      return;
    }
    e.dicas[e.missao] = usadas + 1;
    salvar();
    print(`DICA ${usadas + 1}/3: ${m.dicas[usadas]}`, 'pista');
    if (usadas + 1 < 3) print('(digite DICA de novo para uma dica mais direta)', 'dim');
  }

  function cmdGuia() {
    if (precisaCaso()) return;
    const m = MISSOES()[Math.min(st().missao, MISSOES().length - 1)];
    print(`GUIA RÁPIDO: ${m.conceito}`, 'titulo');
    print(GUIA[m.conceito] || '(sem guia para este tópico)', 'ascii');
  }

  function cmdReiniciar(arg) {
    if (precisaCaso()) return;
    if ((arg || '').toUpperCase() !== 'SIM') {
      print(`Isso apaga o progresso do Caso ${caso.id}. Para confirmar, digite: REINICIAR SIM`, 'erro');
      return;
    }
    delete save.casos[caso.id];
    salvar();
    $screen.innerHTML = '';
    abrirCaso(caso.id);
  }

  // Modo professor (abra com ?professor no endereço)
  function cmdIr(n) {
    if (precisaCaso()) return;
    const i = parseInt(n, 10) - 1;
    if (!(i >= 0 && i < MISSOES().length)) { print(`Use IR 1 a IR ${MISSOES().length}`, 'erro'); return; }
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
    else if (m.tipo === 'escolha') print('Resposta: ' + m.correta, 'pista');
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
    else if (out.dml) print(`(${out.linhas} linha${out.linhas === 1 ? '' : 's'} alterada${out.linhas === 1 ? '' : 's'} na cópia)`, 'dim');
    else if (out.ddl) print('(estrutura alterada na cópia · ESTRUTURA <tabela> para conferir)', 'dim');
    else print('(nenhuma linha encontrada)', 'dim');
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
    else print('(nenhuma linha encontrada)', 'dim');

    const m = missaoAtual();
    if (st().concluido || !m) return;
    if (m.tipo === 'form') { print('» Consulta de exploração. Para a missão, use o formulário: digite FORM.', 'dim'); return; }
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
      print(`Identidade confirmada: AGENTE ${save.nome.toUpperCase()}.`, 'ok');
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

    switch (cmd) {
      case 'AJUDA': case 'HELP': case '?': print(AJUDA, 'ascii'); break;
      case 'CASOS': menuCasos(); break;
      case 'MENU': case 'SAIR': case 'INICIO': mostrarHome(); break;
      case 'MUSICA': case 'SOM': print(MUSICA.alternar() ? '♪ Música ligada. (F8 desliga)' : 'Música desligada.', 'dim'); break;
      case 'CASO': abrirCaso(arg); break;
      case 'MISSAO': case 'TAREFA': if (!precisaCaso()) mostrarMissao(true); break;
      case 'DICA': case 'HINT': cmdDica(); break;
      case 'GUIA': cmdGuia(); break;
      case 'PISTAS': case 'DOSSIE': cmdPistas(); break;
      case 'TABELAS': case 'TABLES': cmdTabelas(); break;
      case 'ESTRUTURA': case 'DESCREVER': case 'DESC': case 'DESCRIBE': cmdEstrutura(arg); break;
      case 'FORM': case 'FORMULARIO': if (!precisaCaso()) abrirForm(); break;
      case 'RESPONDER': responder(arg); break;
      case 'RESETAR': case 'RESET': cmdResetar(); break;
      case 'PROCEDIMENTOS': case 'PROCS': cmdProcedimentos(); break;
      case 'LIMPAR': case 'CLS': case 'CLEAR': $screen.innerHTML = ''; break;
      case 'TECLADO': alternarTeclado(); break;
      case 'REINICIAR': cmdReiniciar(arg); break;
      case 'IR':
        if (PROFESSOR) cmdIr(arg); else print('Comando não reconhecido: "IR". Digite AJUDA.', 'erro');
        break;
      case 'GABARITO':
        if (PROFESSOR) cmdGabarito(); else print('Boa tentativa, agente. Use DICA.', 'erro');
        break;
      default:
        if (/^(select|with|insert|update|delete|drop|alter|create|replace|begin|commit|rollback|end|savepoint|release|call|explain)\b/i.test(raw)) executarSQL(raw);
        else print(`Comando não reconhecido: "${palavra}". Digite AJUDA. Consultas começam com SELECT.`, 'erro');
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
      ['⌫ apagar bloco', () => { $cmd.value = $cmd.value.replace(/\s*('[^']*'|\S+)\s*$/, ''); }],
      ['limpar', () => { $cmd.value = ''; }],
      ['▶ executar', () => { $form.requestSubmit(); }],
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
      print('O teclado de blocos só existe nas missões em que você escreve SQL.', 'dim');
      return;
    }
    const on = $keyboard.classList.toggle('hidden') === false;
    print(on ? 'Teclado de blocos LIGADO: clique nos blocos para montar a consulta.' : 'Teclado de blocos desligado.', 'dim');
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
    print('DRCC-DOS versão 6.22   (C) 1994-2026 Polícia Civil', 'dim');
    print('Memória base: 640K OK    Leitor de SQL: SQLite carregado', 'dim');
    print('Digite AJUDA para ver os comandos. F10 volta ao menu.', 'dim');
  }

  function boot() {
    save = carregar() || { versao: 4, nome: '', caso: null, casos: {} };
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
      $homeAgente.innerHTML = `AGENTE <b>${esc(save.nome.toUpperCase())}</b> · ${resolvidos} caso(s) resolvido(s) · ${pts} pts ` +
        '<button type="button" id="trocar-nome" title="Trocar nome">[trocar]</button>';
      document.getElementById('trocar-nome').onclick = () => { save.nome = ''; renderAgente(); };
    } else {
      $homeAgente.innerHTML = `<span class="${alerta ? 'alerta' : ''}">IDENTIFIQUE-SE, AGENTE:</span> ` +
        '<input id="home-nome" maxlength="20" autocomplete="off" spellcheck="false" placeholder="seu nome"> ' +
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
      btn.innerHTML = `<span class="num">CASO ${esc(c.id)}</span>` +
        `<span class="tit">${esc(c.titulo)}</span>` +
        `<span class="linha"><span class="tag">${esc(c.disciplina || '')}</span><span class="situ">${esc(situacao(c))}</span></span>`;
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
    if (!pronto) carimbo = '<div class="carimbo breve">EM BREVE</div>';
    else if (e && e.concluido) carimbo = '<div class="carimbo">RESOLVIDO</div>';
    let progresso = '';
    if (pronto) {
      const total = c.missoes.length;
      const feitas = e ? (e.concluido ? total : e.missao) : 0;
      progresso = `<div class="dossie-rotulo">PROGRESSO</div>` +
        `<div><span class="barra">${barra(feitas, total)}</span> ${feitas}/${total} missões${e ? ` · ${e.pontos} pts` : ''}</div>`;
    }
    const acao = !pronto ? 'EM PRODUÇÃO' : !e || (!e.concluido && e.missao === 0) ? '▶ ABRIR DOSSIÊ' : e.concluido ? '▶ ABRIR TERMINAL DO CASO' : '▶ CONTINUAR';
    $homeDossie.innerHTML = carimbo +
      `<div class="dossie-num">CASO ${esc(c.id)} · ${esc(c.disciplina || '')} · DIFICULDADE ${'★'.repeat(c.dificuldade || 1)}${'☆'.repeat(5 - (c.dificuldade || 1))}</div>` +
      `<h2 class="dossie-tit">${esc(c.titulo)}</h2>` +
      `<p class="dossie-sinopse">${esc(c.sinopse || '')}</p>` +
      `<div class="dossie-rotulo">O QUE VOCÊ VAI USAR</div>` +
      `<div class="chips">${(c.assuntos || []).map((a) => `<span class="chip">${esc(a)}</span>`).join('')}</div>` +
      progresso +
      `<div class="dossie-acoes"><button type="button" class="abrir" id="btn-abrir" ${pronto ? '' : 'disabled'}>${acao}</button></div>`;
    const b = document.getElementById('btn-abrir');
    if (pronto) b.onclick = abrirDoHome;
  }

  function abrirDoHome() {
    const c = TODOS[selecionado];
    if (!CASOS[c.id]) return;
    if (!save.nome) { renderAgente(true); return; }
    naHome = false;
    $crt.classList.remove('em-home');
    bootTerminal();
    if (PROFESSOR) print('[MODO PROFESSOR] comandos extras: IR <n>, GABARITO', 'pista');
    abrirCaso(c.id);
    $cmd.focus();
  }

  function mostrarHome() {
    naHome = true;
    modo = 'cmd';
    formFila = null;
    $crt.classList.add('em-home');
    document.getElementById('ticker').textContent = TODOS.map((c) => c.manchete).filter(Boolean)
      .map((m) => `◆ ${m}`).join('     ') + '     ◆ DRCC CONTRATA: AGENTES QUE SAIBAM SQL';
    renderAgente();
    renderHome();
  }

  function modalHome(texto) {
    const div = document.createElement('div');
    div.className = 'home-modal';
    div.textContent = texto + '\n\n[ clique ou aperte ESC para fechar ]';
    const fechar = () => { div.remove(); document.removeEventListener('keydown', esc2, true); };
    const esc2 = (ev) => { if (ev.key === 'Escape' || ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); fechar(); } };
    div.onclick = fechar;
    document.addEventListener('keydown', esc2, true);
    document.getElementById('home').appendChild(div);
  }

  function atualizarBotoesMusica(on) {
    document.querySelectorAll('.btn-musica').forEach((b) => { b.textContent = `[ ♪ Música: ${on ? 'ligada' : 'desligada'} ]`; });
    document.querySelectorAll('.btn-musica-f').forEach((b) => { b.innerHTML = `<b>F8</b> Música ${on ? 'on' : 'off'}`; });
  }
  MUSICA.aoMudar(atualizarBotoesMusica);
  document.querySelectorAll('.btn-musica').forEach((b) => { b.onclick = () => MUSICA.alternar(); });

  document.getElementById('btn-como').onclick = () => modalHome(`COMO JOGAR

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

  document.getElementById('btn-prof').onclick = () => modalHome(`PARA PROFESSORES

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

  const FKEYS = { F1: 'AJUDA', F2: 'MISSAO', F3: 'DICA', F4: 'PISTAS', F5: 'TABELAS', F6: 'GUIA', F7: 'TECLADO', F8: 'MUSICA', F10: 'MENU' };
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

  // ---------- início ----------
  initSqlJs().then((mod) => {
    SQL = mod;
    boot();
  }).catch((err) => {
    addLine('Falha ao carregar o banco de dados: ' + err, 'erro');
  });
})();
