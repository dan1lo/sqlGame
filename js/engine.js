// Lógica do jogo que não depende da tela: validar consultas, comparar
// resultados, traduzir erros do SQLite e desenhar tabelas em texto.
// Fica separado para poder ser testado no Node (tests/run-tests.mjs).
(function (root) {
  'use strict';

  function stripComments(sql) {
    return sql.replace(/--[^\n]*/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ');
  }

  // Só deixamos rodar consultas de leitura. Retorna null se está ok,
  // ou uma mensagem explicando o bloqueio.
  function checkReadOnly(sql) {
    const clean = stripComments(sql).trim().replace(/;\s*$/, '');
    if (!clean) return 'vazio';
    if (/;\s*\S/.test(clean)) {
      return 'Uma consulta por vez, agente. Tire o segundo comando depois do ";".';
    }
    const first = clean.split(/\s+/)[0].toUpperCase();
    if (first === 'SELECT' || first === 'WITH') return null;
    if (['INSERT', 'UPDATE', 'DELETE', 'DROP', 'ALTER', 'CREATE', 'REPLACE', 'TRUNCATE'].includes(first)) {
      return `ACESSO NEGADO: "${first}" alteraria as provas. A perícia tem acesso SOMENTE LEITURA.\nUse SELECT para consultar.`;
    }
    return null; // deixa o SQLite reclamar com erro de sintaxe
  }

  // No laboratório (cópia do banco) pode tudo, mas um comando por vez.
  function checkLab(sql) {
    const clean = stripComments(sql).trim().replace(/;\s*$/, '');
    if (!clean) return 'vazio';
    if (/;\s*\S/.test(clean)) return 'Um comando por vez, agente. Tire o segundo comando depois do ";".';
    if (/^(attach|detach|pragma|vacuum)\b/i.test(clean)) return 'Esse comando não está disponível no laboratório.';
    return null;
  }

  // Roda um comando no laboratório e diz o que aconteceu.
  // exec(sql) -> resultado do sql.js; mudadas() -> linhas alteradas pelo último comando.
  function runLab(sql, exec, mudadas) {
    const tipo = stripComments(sql).trim().split(/\s+/)[0].toUpperCase();
    try {
      const r = exec(sql);
      const res = r.length ? r[r.length - 1] : { columns: [], values: [] };
      const dml = ['INSERT', 'UPDATE', 'DELETE', 'REPLACE'].includes(tipo);
      const ddl = ['CREATE', 'ALTER', 'DROP'].includes(tipo);
      return { res, erro: null, tipo, dml, ddl, linhas: dml ? mudadas() : 0 };
    } catch (err) {
      return { res: { columns: [], values: [] }, erro: String(err.message || err), tipo, dml: false, ddl: false, linhas: 0 };
    }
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
        return { ok: false, motivo: 'O resultado está certo, mas esta missão pede uma SUBCONSULTA: um (SELECT ...) dentro do WHERE.' };
      }
      return igual;
    }

    if (mission.checar && mission.checar.umaLinhaCom) {
      const alvo = mission.checar.umaLinhaCom.map(String);
      const temAlvo = (row) => row.some((v) => alvo.includes(String(v)));
      if (r.values.length === 1 && temAlvo(r.values[0])) return { ok: true };
      if (r.values.length > 1) {
        return { ok: false, motivo: `Vieram ${r.values.length} suspeitos. A juíza precisa de UM nome só: falta filtro.` };
      }
      return { ok: false, motivo: r.values.length === 0 ? 'Nenhum suspeito encontrado. Algum filtro está errado (confira acentos e maiúsculas).' : '' };
    }

    const exp = expected;
    if (r.values.length === 0 && exp.values.length > 0) {
      return { ok: false, motivo: 'A consulta não trouxe nenhuma linha. Confira os filtros (aspas, maiúsculas, acentos).' };
    }
    const nCols = r.columns.length;
    const eCols = exp.columns.length;
    if (nCols !== eCols) {
      return { ok: false, motivo: `Você trouxe ${nCols} coluna(s), mas a missão pede ${eCols}. Releia a tarefa (comando MISSAO).` };
    }
    if (r.values.length !== exp.values.length) {
      return { ok: false, motivo: `Você trouxe ${r.values.length} linha(s), mas a resposta tem ${exp.values.length}.` };
    }

    if (mission.ordem) {
      const a = r.values.map(rowKey);
      const b = exp.values.map(rowKey);
      if (a.every((k, i) => k === b[i])) return { ok: true };
      const a2 = r.values.map(rowKeySorted);
      const b2 = exp.values.map(rowKeySorted);
      if (a2.every((k, i) => k === b2[i])) return { ok: true };
      if (sameMultiset(a, b) || sameMultiset(a2, b2)) {
        return { ok: false, motivo: 'As linhas estão certas, mas a ORDEM não. Confira o ORDER BY (ASC ou DESC?).' };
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
      return `A tabela "${m[1]}" não existe. Digite TABELAS para ver as que existem.`;
    }
    if ((m = msg.match(/no such column: (\S+)/))) {
      return `A coluna "${m[1]}" não existe. Digite ESTRUTURA <tabela> para ver as colunas.\n` +
        'Se era um texto, lembre de colocar entre aspas SIMPLES: \'assim\'.';
    }
    if ((m = msg.match(/near "([^"]*)": syntax error/))) {
      return `Erro de sintaxe perto de "${m[1]}". Confira vírgulas, aspas e a ordem:\n` +
        'SELECT ... FROM ... WHERE ... GROUP BY ... HAVING ... ORDER BY ... LIMIT ...';
    }
    if (/incomplete input/.test(msg)) {
      return 'O comando ficou incompleto. Faltou fechar aspas ou parênteses?';
    }
    if ((m = msg.match(/ambiguous column name: (\S+)/))) {
      return `A coluna "${m[1]}" existe nas duas tabelas. Diga de qual: tabela.${m[1]} (ou apelido.${m[1]}).`;
    }
    if (/misuse of aggregate/.test(msg)) {
      return 'Função de agregação (COUNT, SUM...) no lugar errado. No filtro de grupos use HAVING, não WHERE.';
    }
    if (/do not have the same number of result columns/.test(msg)) {
      return 'Os dois lados do UNION precisam ter o MESMO número de colunas.';
    }
    if ((m = msg.match(/table "?(\w+)"? already exists/))) {
      return `A tabela "${m[1]}" já existe. No laboratório, digite RESETAR para voltar ao banco original.`;
    }
    if ((m = msg.match(/duplicate column name: (\S+)/))) {
      return `A coluna "${m[1]}" já existe nessa tabela.`;
    }
    if (/cannot drop/.test(msg)) {
      return 'Não deu para remover essa coluna. Confira o nome com ESTRUTURA <tabela>.';
    }
    if (/UNIQUE constraint failed: (\S+)/.test(msg)) {
      return 'Já existe uma linha com esse valor numa coluna que não pode repetir (PK ou UNIQUE): ' + msg.split(': ')[1];
    }
    if (/NOT NULL constraint failed/.test(msg)) {
      return 'Uma coluna NOT NULL ficou vazia: ' + msg.split(': ')[1];
    }
    if (/unrecognized token/.test(msg)) {
      return 'Tem um caractere estranho na consulta. Aspas abertas e não fechadas?';
    }
    return 'Erro do banco: ' + msg;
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
    let footer = `${values.length} linha(s)`;
    if (values.length > maxRows) footer += ` (mostrando as primeiras ${maxRows})`;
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
      return { q, res: { columns: [], values: [] }, erro: 'O servidor recusou: o driver executa um comando por vez (o ; não abre um segundo comando aqui).' };
    }
    try {
      const r = exec(q.sql, q.params);
      return { q, res: r.length ? r[r.length - 1] : { columns: [], values: [] }, erro: null };
    } catch (e) {
      return { q, res: { columns: [], values: [] }, erro: String(e.message || e) };
    }
  }

  const api = { checkLab, runLab, buildForm, runForm, checkReadOnly, compareResults, findTrap, translateError, formatTable, tokenize, normValue };
  root.SQLGAME_ENGINE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
