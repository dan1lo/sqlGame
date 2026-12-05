// Lógica do jogo que não depende da tela: validar consultas, comparar
// resultados, traduzir erros do SQLite e desenhar tabelas em texto.
// Fica separado para poder ser testado no Node (tests/run-tests.mjs).
(function (root) {
  'use strict';

  // Tradução (js/i18n.js). No Node não existe: fica em português.
  const L = root.SQLGAME_L || ((s, ...a) => s.replace(/\{(\d+)\}/g, (_, i) => a[i]));

  function stripComments(sql) {
    return sql.replace(/--[^\n]*/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ');
  }

  // Só deixamos rodar consultas de leitura. Retorna null se está ok,
  // ou uma mensagem explicando o bloqueio.
  function checkReadOnly(sql) {
    const clean = stripComments(sql).trim().replace(/;\s*$/, '');
    if (!clean) return 'vazio';
    if (/;\s*\S/.test(clean)) {
      return L('Uma consulta por vez, agente. Tire o segundo comando depois do ";".');
    }
    const first = clean.split(/\s+/)[0].toUpperCase();
    if (first === 'SELECT' || first === 'WITH') return null;
    if (['INSERT', 'UPDATE', 'DELETE', 'DROP', 'ALTER', 'CREATE', 'REPLACE', 'TRUNCATE',
      'BEGIN', 'COMMIT', 'ROLLBACK', 'END', 'SAVEPOINT', 'RELEASE', 'CALL'].includes(first)) {
      return L('ACESSO NEGADO: "{0}" alteraria as provas. A perícia tem acesso SOMENTE LEITURA.\nUse SELECT para consultar.', first);
    }
    return null; // deixa o SQLite reclamar com erro de sintaxe
  }

  // No laboratório (cópia do banco) pode tudo, mas um comando por vez.
  // Exceção: CREATE TRIGGER e CREATE PROCEDURE têm vários comandos entre BEGIN e END.
  const COM_CORPO = /^\s*create\s+(?:temp(?:orary)?\s+)?(?:trigger|(?:or\s+replace\s+)?procedure)\b/i;
  function checkLab(sql) {
    const clean = stripComments(sql).trim().replace(/;\s*$/, '');
    if (!clean) return 'vazio';
    if (!COM_CORPO.test(clean) && /;\s*\S/.test(semAspas(clean))) {
      return L('Um comando por vez, agente. Tire o segundo comando depois do ";".');
    }
    if (/^(attach|detach|pragma|vacuum)\b/i.test(clean)) return L('Esse comando não está disponível no laboratório.');
    return null;
  }

  // troca o conteúdo de 'textos' por espaços, para procurar ; fora de aspas
  function semAspas(sql) { return sql.replace(/'(?:[^']|'')*'/g, (m) => ' '.repeat(m.length)); }

  // separa comandos por ; fora de aspas
  function splitStatements(sql) {
    const out = [];
    let atual = '';
    const re = /'(?:[^']|'')*'|;|[^';]+|'/g;
    let m;
    while ((m = re.exec(sql))) {
      if (m[0] === ';') { if (atual.trim()) out.push(atual.trim()); atual = ''; } else atual += m[0];
    }
    if (atual.trim()) out.push(atual.trim());
    return out;
  }

  // ---------- procedimentos (simulados: o SQLite não tem stored procedures) ----------
  // CREATE PROCEDURE nome(p1 TIPO, p2 TIPO) BEGIN comando; comando; END
  // Sem IF/LOOP: o corpo é uma sequência de comandos, rodada tudo-ou-nada.
  function parseProcedure(sql) {
    const m = stripComments(sql).trim().replace(/;\s*$/, '')
      .match(/^create\s+(?:or\s+replace\s+)?procedure\s+(\w+)\s*\(([^)]*)\)\s*(?:as\s+)?begin\b([\s\S]*)\bend$/i);
    if (!m) {
      return { erro: L('Formato do procedimento:\n  CREATE PROCEDURE nome(parametro TIPO, ...) BEGIN comando; comando; END') };
    }
    const params = m[2].split(',').map((p) => p.trim().split(/\s+/)[0]).filter(Boolean);
    const corpo = splitStatements(m[3]);
    if (!corpo.length) return { erro: L('O procedimento está vazio: coloque comandos entre BEGIN e END.') };
    if (corpo.some((c) => /^(if|while|loop|declare|for)\b/i.test(c))) {
      return { erro: L('No jogo, procedimentos são só uma sequência de comandos SQL (sem IF, LOOP ou DECLARE).') };
    }
    return { nome: m[1].toLowerCase(), params, corpo, texto: sql.trim() };
  }

  function parseArgs(txt) {
    const args = [];
    const re = /\s*('(?:[^']|'')*'|-?\d+(?:\.\d+)?|null)\s*(?:,|$)/gi;
    let m, pos = 0;
    if (!txt.trim()) return args;
    while (pos < txt.length && (m = re.exec(txt)) && m.index === pos) {
      const v = m[1];
      if (/^null$/i.test(v)) args.push(null);
      else if (v[0] === "'") args.push(v.slice(1, -1).replace(/''/g, "'"));
      else args.push(Number(v));
      pos = re.lastIndex;
      if (m[0] === '' ) break;
    }
    return pos >= txt.length ? args : null;
  }

  // troca os nomes dos parâmetros por :nome (fora de aspas) para o banco ligar os valores
  function bindParams(stmt, params, args) {
    const bind = {};
    const nomes = params.map((p) => p.toLowerCase());
    const sql = stmt.replace(/'(?:[^']|'')*'|[A-Za-z_]\w*/g, (tok) => {
      const i = nomes.indexOf(tok.toLowerCase());
      if (tok[0] === "'" || i < 0) return tok;
      bind[':' + nomes[i]] = args[i];
      return ':' + nomes[i];
    });
    return { sql, bind };
  }

  function runCall(sql, exec, mudadas, procs) {
    const m = stripComments(sql).trim().replace(/;\s*$/, '').match(/^call\s+(\w+)\s*\(([\s\S]*)\)$/i);
    if (!m) return { erro: L('Formato: CALL nome_do_procedimento(valor, valor)') };
    const proc = procs && procs[m[1].toLowerCase()];
    if (!proc) return { erro: L('O procedimento "{0}" não existe. Digite PROCEDIMENTOS para ver os que existem.', m[1]) };
    const args = parseArgs(m[2]);
    if (!args) return { erro: L("Não entendi os valores do CALL. Use números ou 'textos' separados por vírgula.") };
    if (args.length !== proc.params.length) {
      return { erro: L('{0} espera {1} valor(es): ({2}). Você passou {3}.', proc.nome, proc.params.length, proc.params.join(', '), args.length) };
    }
    let linhas = 0;
    exec('SAVEPOINT chamada');
    try {
      for (const c of proc.corpo) {
        const b = bindParams(c, proc.params, args);
        exec(b.sql, b.bind);
        linhas += mudadas();
      }
    } catch (err) {
      exec('ROLLBACK TO chamada');
      exec('RELEASE chamada');
      return { erro: L('Erro dentro do procedimento {0} (nada foi alterado): {1}', proc.nome, String(err.message || err)) };
    }
    exec('RELEASE chamada');
    return { erro: null, linhas, proc };
  }

  // Roda um comando no laboratório e diz o que aconteceu.
  // exec(sql, params) -> resultado do sql.js; mudadas() -> linhas alteradas pelo último comando;
  // procs: { nome: procedimento } (os criados pelo aluno entram aqui).
  function runLab(sql, exec, mudadas, procs) {
    const tipo = stripComments(sql).trim().split(/[\s(]+/)[0].toUpperCase();
    const vazio = { columns: [], values: [] };
    const base = { res: vazio, erro: null, tipo, dml: false, ddl: false, linhas: 0, msg: null };
    if (COM_CORPO.test(sql) && /procedure/i.test(sql.split(/\(/)[0])) {
      const p = parseProcedure(sql);
      if (p.erro) return Object.assign(base, { erro: p.erro, traduzido: true });
      if (procs) procs[p.nome] = p;
      return Object.assign(base, { ddl: true, msg: L('Procedimento {0}({1}) criado, com {2} comando(s). Use CALL {0}(...).', p.nome, p.params.join(', '), p.corpo.length) });
    }
    if (tipo === 'DROP' && /^\s*drop\s+procedure\s+(\w+)/i.test(sql)) {
      const nome = sql.match(/procedure\s+(\w+)/i)[1].toLowerCase();
      if (!procs || !procs[nome]) return Object.assign(base, { erro: L('O procedimento "{0}" não existe.', nome), traduzido: true });
      delete procs[nome];
      return Object.assign(base, { ddl: true, msg: L('Procedimento {0} apagado.', nome) });
    }
    if (tipo === 'CALL') {
      const r = runCall(sql, exec, mudadas, procs);
      if (r.erro) return Object.assign(base, { erro: r.erro, traduzido: true });
      return Object.assign(base, { dml: true, linhas: r.linhas, msg: L('CALL {0}: {1} comando(s) executado(s), {2} linha(s) alterada(s).', r.proc.nome, r.proc.corpo.length, r.linhas) });
    }
    // ALTER TABLE t ADD (col tipo, ...) é a forma do Oracle; o padrão (e o SQLite) usa ADD COLUMN col tipo.
    let nota = null;
    const alt = sql.match(/^\s*alter\s+table\s+(\w+)\s+add\s*\(([\s\S]*)\)\s*;?\s*$/i);
    if (alt) {
      const cols = [];
      let nivel = 0, atual = '';
      for (const ch of alt[2]) {
        if (ch === '(') nivel++;
        if (ch === ')') nivel--;
        if (ch === ',' && nivel === 0) { cols.push(atual.trim()); atual = ''; } else atual += ch;
      }
      if (atual.trim()) cols.push(atual.trim());
      sql = cols.map((c) => `ALTER TABLE ${alt[1]} ADD COLUMN ${c}`).join(';\n');
      nota = L('(ADD (...) é a forma do Oracle; no padrão SQL e no SQLite: {0})', sql.split(';')[0].trim());
    }
    try {
      const r = exec(sql);
      const res = r.length ? r[r.length - 1] : vazio;
      const dml = ['INSERT', 'UPDATE', 'DELETE', 'REPLACE'].includes(tipo);
      const ddl = ['CREATE', 'ALTER', 'DROP'].includes(tipo);
      const tx = { BEGIN: L('Transação aberta. Nada é definitivo até o COMMIT.'), COMMIT: L('COMMIT: alterações confirmadas.'),
        END: L('COMMIT: alterações confirmadas.'), ROLLBACK: L('ROLLBACK: alterações desfeitas.') };
      const msg = tx[tipo] && !/^\s*rollback\s+to\b/i.test(sql) ? tx[tipo] : null;
      return Object.assign(base, { res, dml, ddl, linhas: dml ? mudadas() : 0, msg: nota ? (msg ? msg + ' ' : '') + nota : msg });
    } catch (err) {
      return Object.assign(base, { erro: String(err.message || err) });
    }
  }

  // Há uma transação aberta? (o SQLite recusa BEGIN dentro de outra transação)
  function emTransacao(exec) {
    try { exec('BEGIN'); } catch (e) { return true; }
    exec('ROLLBACK');
    return false;
  }

  function normValue(v) {
    if (v === null || v === undefined) return 'NULL';
    if (typeof v === 'number') {
      return Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
    }
    if (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v.trim())) {
      return normValue(Number(v));
    }
    return String(v).trim();
  }

  function rowKey(row) { return row.map(normValue).join('␟'); }
  function rowKeySorted(row) { return row.map(normValue).sort().join('␟'); }

  function sameMultiset(a, b) {
    if (a.length !== b.length) return false;
    const count = new Map();
    for (const k of a) count.set(k, (count.get(k) || 0) + 1);
    for (const k of b) {
      const c = count.get(k);
      if (!c) return false;
      count.set(k, c - 1);
    }
    return true;
  }

  // Compara o resultado do aluno com o da missão.
  // result/expected: { columns: [...], values: [[...], ...] }
  // Retorna { ok: bool, motivo: string }
  function compareResults(result, expected, mission, sql) {
    const r = result || { columns: [], values: [] };

    if (mission.exigeSubconsulta && !/\(\s*select\b/i.test(stripComments(sql))) {
      // ainda checa o resultado para dar um retorno melhor
      const igual = compareResults(r, expected, Object.assign({}, mission, { exigeSubconsulta: false }), sql);
      if (igual.ok) {
        return { ok: false, motivo: L('O resultado está certo, mas esta missão pede uma SUBCONSULTA: um (SELECT ...) dentro do WHERE.') };
      }
      return igual;
    }

    if (mission.checar && mission.checar.umaLinhaCom) {
      const alvo = mission.checar.umaLinhaCom.map(String);
      const temAlvo = (row) => row.some((v) => alvo.includes(String(v)));
      if (r.values.length === 1 && temAlvo(r.values[0])) return { ok: true };
      if (r.values.length > 1) {
        return { ok: false, motivo: L('Vieram {0} suspeitos. A juíza precisa de UM nome só: falta filtro.', r.values.length) };
      }
      return { ok: false, motivo: r.values.length === 0 ? L('Nenhum suspeito encontrado. Algum filtro está errado (confira acentos e maiúsculas).') : '' };
    }

    const exp = expected;
    if (r.values.length === 0 && exp.values.length > 0) {
      return { ok: false, motivo: L('A consulta não trouxe nenhuma linha. Confira os filtros (aspas, maiúsculas, acentos).') };
    }
    const nCols = r.columns.length;
    const eCols = exp.columns.length;
    if (nCols !== eCols) {
      return { ok: false, motivo: L('Você trouxe {0} coluna(s), mas a missão pede {1}. Releia a tarefa (comando MISSAO).', nCols, eCols) };
    }
    if (r.values.length !== exp.values.length) {
      return { ok: false, motivo: L('Você trouxe {0} linha(s), mas a resposta tem {1}.', r.values.length, exp.values.length) };
    }

    if (mission.ordem) {
      const a = r.values.map(rowKey);
      const b = exp.values.map(rowKey);
      if (a.every((k, i) => k === b[i])) return { ok: true };
      const a2 = r.values.map(rowKeySorted);
      const b2 = exp.values.map(rowKeySorted);
      if (a2.every((k, i) => k === b2[i])) return { ok: true };
      if (sameMultiset(a, b) || sameMultiset(a2, b2)) {
        return { ok: false, motivo: L('As linhas estão certas, mas a ORDEM não. Confira o ORDER BY (ASC ou DESC?).') };
      }
      return { ok: false, motivo: '' };
    }

    if (sameMultiset(r.values.map(rowKey), exp.values.map(rowKey))) return { ok: true };
    // colunas na ordem trocada também valem
    if (sameMultiset(r.values.map(rowKeySorted), exp.values.map(rowKeySorted))) return { ok: true };
    return { ok: false, motivo: '' };
  }

  function findTrap(mission, sql, result) {
    if (!mission.armadilhas) return null;
    const flat = (sql + ' ' + (result ? JSON.stringify(result.values) : '')).toUpperCase();
    for (const t of mission.armadilhas) {
      if (flat.includes(t.contem.toUpperCase())) return t.msg;
    }
    return null;
  }

  // Erros do SQLite em português, com uma dica de comando.
  function translateError(msg) {
    let m;
    if ((m = msg.match(/no such table: (\S+)/))) {
      return L('A tabela "{0}" não existe. Digite TABELAS para ver as que existem.', m[1]);
    }
    if ((m = msg.match(/no such column: (\S+)/))) {
      return L('A coluna "{0}" não existe. Digite ESTRUTURA <tabela> para ver as colunas.\nSe era um texto, lembre de colocar entre aspas SIMPLES: \'assim\'.', m[1]);
    }
    if ((m = msg.match(/near "([^"]*)": syntax error/))) {
      return L('Erro de sintaxe perto de "{0}". Confira vírgulas, aspas e a ordem:\nSELECT ... FROM ... WHERE ... GROUP BY ... HAVING ... ORDER BY ... LIMIT ...', m[1]);
    }
    if (/incomplete input/.test(msg)) {
      return L('O comando ficou incompleto. Faltou fechar aspas ou parênteses?');
    }
    if ((m = msg.match(/ambiguous column name: (\S+)/))) {
      return L('A coluna "{0}" existe nas duas tabelas. Diga de qual: tabela.{0} (ou apelido.{0}).', m[1]);
    }
    if (/misuse of aggregate/.test(msg)) {
      return L('Função de agregação (COUNT, SUM...) no lugar errado. No filtro de grupos use HAVING, não WHERE.');
    }
    if (/do not have the same number of result columns/.test(msg)) {
      return L('Os dois lados do UNION precisam ter o MESMO número de colunas.');
    }
    if ((m = msg.match(/table "?(\w+)"? already exists/))) {
      return L('A tabela "{0}" já existe. No laboratório, digite RESETAR para voltar ao banco original.', m[1]);
    }
    if ((m = msg.match(/duplicate column name: (\S+)/))) {
      return L('A coluna "{0}" já existe nessa tabela.', m[1]);
    }
    if (/cannot start a transaction within a transaction/.test(msg)) {
      return L('Já existe uma transação aberta. Termine com COMMIT (confirmar) ou ROLLBACK (desfazer).');
    }
    if (/cannot (commit|rollback) - no transaction is active/.test(msg)) {
      return L('Não há transação aberta. Comece com BEGIN.');
    }
    if (/CHECK constraint failed/.test(msg)) {
      return L('O banco recusou: uma restrição CHECK não foi respeitada ({0}).', msg.split(': ').pop());
    }
    if (/FOREIGN KEY constraint failed/.test(msg)) {
      return L('O banco recusou: a chave estrangeira aponta para algo que não existe.');
    }
    if (/cannot drop/.test(msg)) {
      return L('Não deu para remover essa coluna. Confira o nome com ESTRUTURA <tabela>.');
    }
    if (/UNIQUE constraint failed: (\S+)/.test(msg)) {
      return L('Já existe uma linha com esse valor numa coluna que não pode repetir (PK ou UNIQUE): {0}', msg.split(': ')[1]);
    }
    if (/NOT NULL constraint failed/.test(msg)) {
      return L('Uma coluna NOT NULL ficou vazia: {0}', msg.split(': ')[1]);
    }
    if (/unrecognized token/.test(msg)) {
      return L('Tem um caractere estranho na consulta. Aspas abertas e não fechadas?');
    }
    return L('Erro do banco: {0}', msg);
  }

  function cellText(v) {
    if (v === null || v === undefined) return 'NULL';
    if (typeof v === 'number' && !Number.isInteger(v)) return v.toFixed(2);
    return String(v);
  }

  // Desenha uma tabela em ASCII, estilo terminal antigo.
  function formatTable(columns, values, maxRows) {
    maxRows = maxRows || 40;
    const rows = values.slice(0, maxRows).map((r) => r.map(cellText));
    const widths = columns.map((c, i) =>
      Math.min(40, Math.max(String(c).length, ...rows.map((r) => r[i].length))));
    const cut = (s, w) => (s.length > w ? s.slice(0, w - 1) + '…' : s);
    const line = '+' + widths.map((w) => '-'.repeat(w + 2)).join('+') + '+';
    const fmt = (cells) => '| ' + cells.map((c, i) => cut(c, widths[i]).padEnd(widths[i])).join(' | ') + ' |';
    const out = [line, fmt(columns.map(String)), line, ...rows.map(fmt), line];
    let footer = L('{0} linha(s)', values.length);
    if (values.length > maxRows) footer += L(' (mostrando as primeiras {0})', maxRows);
    out.push(footer);
    return out.join('\n');
  }

  // Quebra a resposta em "blocos" para o modo TECLADO (homenagem ao jogo de 2020).
  function tokenize(sql) {
    const tokens = [];
    const re = /'[^']*'|\(|\)|,|[<>]=|<>|[=<>*]|[^\s(),=<>*]+/g;
    let m;
    while ((m = re.exec(sql))) tokens.push(m[0]);
    return tokens;
  }

  // Monta a consulta de um formulário do jogo.
  // Vulnerável: cola o texto do aluno no lugar de {campo}.
  // Parametrizado: mantém os ? e devolve os valores separados.
  // segments: [{t: texto, user: bool}] para destacar na tela o que o aluno digitou.
  function buildForm(form, entradas) {
    if (form.parametrizado) {
      return {
        sql: form.template,
        params: form.campos.map((c) => entradas[c]),
        segments: [{ t: form.template, user: false }],
      };
    }
    const segments = [];
    const re = /\{(\w+)\}/g;
    let last = 0, m;
    while ((m = re.exec(form.template))) {
      segments.push({ t: form.template.slice(last, m.index), user: false });
      segments.push({ t: entradas[m[1]] || '', user: true });
      last = re.lastIndex;
    }
    segments.push({ t: form.template.slice(last), user: false });
    return { sql: segments.map((x) => x.t).join(''), params: null, segments };
  }

  // Executa o formulário. exec(sql, params) deve devolver o array do sql.js.
  // Nunca roda mais de um comando (como a maioria dos drivers web).
  function runForm(form, entradas, exec) {
    const q = buildForm(form, entradas);
    if (!form.parametrizado && /;\s*\S/.test(stripComments(q.sql).replace(/'[^']*'/g, "''"))) {
      return { q, res: { columns: [], values: [] }, erro: L('O servidor recusou: o driver executa um comando por vez (o ; não abre um segundo comando aqui).') };
    }
    try {
      const r = exec(q.sql, q.params);
      return { q, res: r.length ? r[r.length - 1] : { columns: [], values: [] }, erro: null };
    } catch (e) {
      return { q, res: { columns: [], values: [] }, erro: String(e.message || e) };
    }
  }

  const api = { checkLab, runLab, emTransacao, parseProcedure, splitStatements, parseArgs, buildForm, runForm, checkReadOnly, compareResults, findTrap, translateError, formatTable, tokenize, normValue };
  root.SQLGAME_ENGINE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
