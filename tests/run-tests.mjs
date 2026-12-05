// Confere todas as missões de todos os casos: gabaritos, respostas
// alternativas que devem ser aceitas e erros comuns que devem ser recusados.
// Rodar: node tests/run-tests.mjs
import { createRequire } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');

globalThis.window = globalThis;
import { existsSync } from 'node:fs';
const arquivos = ['js/guia.js', ...(existsSync(path.join(root, 'js/guia-en.js')) ? ['js/guia-en.js'] : []), ...readdirSync(path.join(root, 'js/casos')).sort().map((f) => 'js/casos/' + f), 'js/engine.js'];
for (const f of arquivos) vm.runInThisContext(readFileSync(path.join(root, f), 'utf8'), { filename: f });

// node tests/run-tests.mjs --en  roda tudo de novo com as missões em inglês (casoNN-missoes-en.js).
const EN = process.argv.includes('--en');
const paridade = [];
if (EN) {
  const PT = window.SQLGAME_CASOS;
  const CEN = window.SQLGAME_CASOS_EN || {};
  for (const id of Object.keys(PT)) {
    const en = CEN[id];
    if (!en) { paridade.push(`caso ${id}: falta casoNN-missoes-en.js`); continue; }
    const a = PT[id].missoes, b = en.missoes || [];
    if (a.length !== b.length) paridade.push(`caso ${id}: ${a.length} missões em PT, ${b.length} em EN`);
    a.forEach((m, i) => {
      const n = b[i] || {};
      for (const k of ['cap', 'tipo', 'lab', 'correta', 'resposta', 'conceito', 'exigeSubconsulta', 'ordem']) {
        if (JSON.stringify(m[k]) !== JSON.stringify(n[k])) paridade.push(`caso ${id} missão ${i + 1}: campo ${k} diferente em EN`);
      }
      if (m.opcoes && Object.keys(m.opcoes).join() !== Object.keys(n.opcoes || {}).join()) paridade.push(`caso ${id} missão ${i + 1}: opções diferentes`);
    });
    if ((PT[id].capitulos || []).length !== (en.capitulos || []).length) paridade.push(`caso ${id}: número de capítulos diferente`);
    PT[id] = Object.assign({}, PT[id], en, { seed: PT[id].seed, _titulosPT: a.map((m) => m.titulo) });
  }
  const G = window.SQLGAME_GUIA_EN || {};
  for (const k of Object.keys(window.SQLGAME_GUIA)) if (!G[k]) paridade.push(`guia: falta "${k}" em SQLGAME_GUIA_EN`);
  for (const k of Object.keys(window.SQLGAME_GUIA)) if (!(window.SQLGAME_CONCEITOS_EN || {})[k]) paridade.push(`guia: falta rótulo "${k}" em SQLGAME_CONCEITOS_EN`);
  Object.assign(window.SQLGAME_GUIA, G);
}
// acha a missão pelo título em português (no modo --en, pela mesma posição)
const achar = (caso, t) => {
  const i = (caso._titulosPT || caso.missoes.map((m) => m.titulo)).indexOf(t);
  return caso.missoes[i];
};

const initSqlJs = require(path.join(root, 'vendor/sql-asm.js'));
const SQL = await initSqlJs();
const E = window.SQLGAME_ENGINE;
const GUIA = window.SQLGAME_GUIA;

let fail = 0;
let total = 0;
const check = (cond, msg) => { total++; if (!cond) { fail++; console.log('FALHOU:', msg); } };

function abrir(id) {
  const caso = window.SQLGAME_CASOS[id];
  const db = new SQL.Database();
  db.run(caso.seed);
  registrar(caso, db);
  const run = (sql) => { const r = db.exec(sql); return r.length ? r[r.length - 1] : { columns: [], values: [] }; };
  const exec = (sql, params) => db.exec(sql, params || undefined);
  return { caso, db, run, exec };
}

function registrar(caso, d) {
  for (const [nome, fn] of Object.entries(caso.funcoes || {})) d.create_function(nome, fn);
}

// Laboratório: cópia do banco do caso, com o labSetup da missão (como no terminal).
const abertos = [];
const fecharLabs = () => { while (abertos.length) abertos.pop().close(); };
function labDe(db, m, caso) {
  fecharLabs(); // o sql.js em asm.js tem memória limitada: uma cópia por vez
  const lab = new SQL.Database(db.export());
  abertos.push(lab);
  registrar(caso, db);
  registrar(caso, lab);
  const procs = {};
  (caso.procedimentos || []).forEach((t) => { const p = E.parseProcedure(t); procs[p.nome] = p; });
  const hist = [];
  if (m.labSetup) lab.run(m.labSetup);
  const ultimo = (r) => (r.length ? r[r.length - 1] : { columns: [], values: [] });
  const exec = (q, b) => lab.exec(q, b);
  const tenta = (sql) => {
    const out = E.runLab(sql, exec, () => lab.getRowsModified(), procs);
    hist.push({ sql, tipo: out.tipo, erro: out.erro });
    return m.verificar({ run: (q) => ultimo(lab.exec(q)), orig: (q) => ultimo(db.exec(q)), sql, res: out.res, erro: out.erro,
      hist, emTransacao: E.emTransacao(exec), procs });
  };
  // roda uma lista de comandos e devolve o veredito do último
  const seq = (cmds) => { let v; for (const c of [].concat(cmds)) v = tenta(c); return v; };
  return { lab, tenta, seq };
}

// ---------- verificações gerais, para todo caso ----------
for (const id of Object.keys(window.SQLGAME_CASOS).sort()) {
  const { caso, db, run, exec } = abrir(id);
  check(caso.missoes && caso.missoes.length, `caso ${id} sem missões`);
  caso.missoes.forEach((m, i) => {
    const nome = `caso ${id} missão ${i + 1} (${m.titulo})`;
    check(m.dicas && m.dicas.length === 3, `${nome}: precisa de 3 dicas`);
    check(GUIA[m.conceito], `${nome}: conceito "${m.conceito}" sem guia`);
    check(caso.capitulos.some((c) => c.n === m.cap), `${nome}: capítulo ${m.cap} não existe`);
    if (m.tipo === 'form') {
      const out = E.runForm(m.form, m.exemplo, exec);
      check(m.aceitar({ res: out.res, erro: out.erro, entradas: m.exemplo }).ok, `${nome}: exemplo não é aceito (${out.erro || out.q.sql})`);
    } else if (m.lab) {
      check(m.exemplo && typeof m.verificar === 'function', `${nome}: laboratório sem exemplo/verificar`);
      const { tenta, seq } = labDe(db, m, caso);
      check(!tenta('SELECT 1').ok, `${nome}: aceita sem o aluno mudar nada`);
      const v = seq(m.exemplo);
      check(v.ok, `${nome}: exemplo não é aceito (${v.motivo})`);
      check(run('SELECT COUNT(*) FROM sqlite_master').values[0][0] > 0, `${nome}: banco original sumiu`);
    } else if (m.tipo === 'escolha') {
      check(m.opcoes[m.correta], `${nome}: letra correta inexistente`);
      check(Object.keys(m.opcoes).every((k) => m.porque[k]), `${nome}: falta explicação para alguma letra`);
    } else {
      const exp = run(m.resposta);
      check(exp.values.length > 0, `${nome}: gabarito volta vazio`);
      check(E.compareResults(exp, exp, m, m.resposta).ok, `${nome}: não aceita o próprio gabarito`);
    }
  });
}

// ---------- Caso 01 (Detran): laboratório de DDL ----------
{
  const { caso, db, run } = abrir('01');
  const byTitle = (t) => achar(caso, t);
  const labs = [
    ['Criando uma tabela', ['CREATE TABLE apreensoes (id INTEGER PRIMARY KEY, veiculo_id INTEGER, data TEXT, motivo TEXT)'], false], // sem FK
    ['Criando uma tabela', ['CREATE TABLE apreensoes (id INTEGER, veiculo_id INTEGER REFERENCES veiculos(id), data TEXT, motivo TEXT)'], false], // sem PK
    ['Criando uma tabela', ['create table apreensoes (motivo text, data text, veiculo_id integer references veiculos, id integer primary key)'], true],
    ['Criando uma tabela', ['CREATE TABLE apreensoes (id INTEGER PRIMARY KEY, veiculo_id INTEGER, data TEXT, motivo TEXT, FOREIGN KEY (veiculo_id) REFERENCES veiculos(id))'], true],
    ['Acrescentando uma coluna', ['ALTER TABLE apreensoes ADD COLUMN funcionario_id INTEGER'], false],
    ['Acrescentando uma coluna', ['DROP TABLE apreensoes'], false],
    ['Acrescentando uma coluna', ['ALTER TABLE apreensoes ADD (funcionario_id INTEGER REFERENCES funcionarios(id))'], true], // forma Oracle
    ['Acrescentando uma coluna', ['alter table apreensoes add funcionario_id integer references funcionarios'], true],
    ['Desfazendo a alteração', ['DROP TABLE veiculos'], false],
    ['Consertando os telefones', ['CREATE TABLE telefones (pessoa_id INTEGER PRIMARY KEY REFERENCES pessoas(id), telefone TEXT NOT NULL)'], false],
    ['Consertando os telefones', ['CREATE TABLE telefones (pessoa_id INTEGER REFERENCES pessoas(id), telefone TEXT, PRIMARY KEY (pessoa_id, telefone))'], false], // sem NOT NULL
  ];
  for (const [titulo, cmds, esperado] of labs) {
    const { tenta } = labDe(db, byTitle(titulo), caso);
    let v;
    for (const c of cmds) v = tenta(c);
    check(v.ok === esperado, `caso 01 lab "${titulo}": ${cmds.join(' ; ')} -> ${v.ok}, esperado ${esperado}`);
  }
  // a coluna isento existe no banco atual e não no backup
  const cols = (t) => run(`PRAGMA table_info('${t}')`).values.map((r) => r[1]);
  check(cols('veiculos').includes('isento') && !cols('backup_veiculos').includes('isento'), 'caso 01: isento deveria existir só em veiculos');
}

// ---------- Caso 02 (XCorp): laboratório de DML ----------
{
  const { caso, db } = abrir('02');
  const byTitle = (t) => achar(caso, t);
  const labs = [
    ['Devolvendo o saldo', ['UPDATE clientes SET saldo = saldo + 19700'], false], // sem WHERE
    ['Limpando o ruído', ["DELETE FROM acessos WHERE usuario = 'tlins'"], false],
    ['Limpando o ruído', ['DELETE FROM acessos'], false],
  ];
  for (const [titulo, cmds, esperado] of labs) {
    const { tenta } = labDe(db, byTitle(titulo), caso);
    let v;
    for (const c of cmds) v = tenta(c);
    check(v.ok === esperado, `caso 02 lab "${titulo}": ${cmds.join(' ; ')} -> ${v.ok}, esperado ${esperado}`);
  }
}

// ---------- Caso 03 (CapivaraPay): laboratórios de BD2 ----------
{
  const { caso, db, run } = abrir('03');
  const byTitle = (t) => achar(caso, t);
  const labs = [
    ['Transferência segura', ['UPDATE contas SET saldo = saldo - 200 WHERE id = 12', 'UPDATE contas SET saldo = saldo + 200 WHERE id = 13'], false], // sem transação
    ['Transferência segura', ['BEGIN', 'UPDATE contas SET saldo = saldo - 200 WHERE id = 12', 'UPDATE contas SET saldo = saldo + 200 WHERE id = 13'], false], // sem COMMIT
    ['Transferência segura', ['BEGIN TRANSACTION', 'UPDATE contas SET saldo = saldo + 200 WHERE id = 13', 'UPDATE contas SET saldo = saldo - 200 WHERE id = 12', 'END'], true],
    ['Desfaça!', ['COMMIT'], false],
    ['Desfaça!', ['SELECT * FROM contas', 'ROLLBACK'], true],
    ['O débito à prova de dois toques', ['UPDATE contas SET saldo = saldo - 800 WHERE id = 33'], false],
    ['O débito à prova de dois toques', ['UPDATE contas SET saldo = 0 WHERE id = 33'], false],
    ['O débito à prova de dois toques', ['UPDATE contas SET saldo = saldo - 800 WHERE id = 33 AND saldo = 800'], false],
    ['O débito à prova de dois toques', ['UPDATE contas SET saldo = saldo - 800 WHERE saldo - 800 >= 0 AND id = 33;'], true],
    ['Limite por canal', ['CREATE TABLE limites_pix (canal TEXT PRIMARY KEY, valor_max REAL CHECK (valor_max > 0))'], false], // sem NOT NULL
    ['Limite por canal', ['CREATE TABLE limites_pix (canal TEXT, valor_max REAL NOT NULL CHECK (valor_max > 0))'], false], // sem PK
    ['Limite por canal', ['CREATE TABLE limites_pix (canal TEXT NOT NULL, valor_max REAL NOT NULL, PRIMARY KEY (canal), CHECK (valor_max > 0))'], true],
    ['Auditoria automática', ["CREATE TRIGGER t AFTER UPDATE OF saldo ON contas BEGIN INSERT INTO auditoria_saldo (conta_id, antes, depois, quando) VALUES (NEW.id, NEW.saldo, NEW.saldo, datetime('now')); END"], false],
    ['O porteiro', ["CREATE TRIGGER t BEFORE UPDATE OF saldo ON contas BEGIN SELECT RAISE(ABORT, 'nao'); END"], false], // barra tudo
    ['Uma janela para a juíza', ["CREATE VIEW vw_pix_suspeitos AS SELECT id, conta_origem_id, valor, momento FROM pix WHERE canal = 'api' AND conta_origem_id BETWEEN 31 AND 37"], false],
    ['Uma janela para a juíza', ["CREATE VIEW vw_pix_suspeitos AS SELECT id, conta_origem_id, conta_destino_id, valor, momento FROM pix WHERE canal = 'api'"], false],
    ['Uma janela para a juíza', ["CREATE VIEW vw_pix_suspeitos AS SELECT momento, valor, conta_destino_id, conta_origem_id, id FROM pix WHERE conta_origem_id >= 31 AND conta_origem_id <= 37 AND canal = 'api'"], true],
    ['Plano de execução', ['CREATE INDEX i ON pix (conta_origem_id)'], false],
    ['Plano de execução', ['CREATE INDEX i ON pix (conta_destino_id, momento)'], true],
    ['O primeiro estorno', ["UPDATE pix SET status = 'estornado' WHERE id = 5003"], false],
    ['O primeiro estorno', ['CALL estornar_pix(5003)', 'CALL estornar_pix(5003)'], false],
    ['Seu procedimento', ["CREATE PROCEDURE bloquear_conta(p_conta INTEGER) BEGIN UPDATE contas SET status = 'bloqueada'; INSERT INTO bloqueios (conta_id, motivo) VALUES (p_conta, 'x'); END", 'CALL bloquear_conta(60)'], false],
    ['Seu procedimento', ["CREATE PROCEDURE bloquear_conta(p_conta INTEGER) BEGIN UPDATE contas SET status = 'bloqueada' WHERE id = p_conta; END", 'CALL bloquear_conta(60)'], false],
    ['Seu procedimento', ["create or replace procedure bloquear_conta(p_conta int) as begin insert into bloqueios (conta_id, motivo) values (p_conta, 'golpe; Pix'); update contas set status = 'bloqueada' where id = p_conta; end;", 'call bloquear_conta(60);'], true],
  ];
  for (const [titulo, cmds, esperado] of labs) {
    const { seq } = labDe(db, byTitle(titulo), caso);
    const v = seq(cmds);
    check(v.ok === esperado, `caso 03 lab "${titulo}": ${cmds.join(' ; ')} -> ${v.ok} (${v.motivo}), esperado ${esperado}`);
  }
  // procedimento com erro no meio não deixa nada pela metade
  {
    const { lab, tenta } = labDe(db, byTitle('Seu procedimento'), caso);
    tenta("CREATE PROCEDURE p(x INTEGER) BEGIN UPDATE contas SET status = 'z' WHERE id = x; INSERT INTO tabela_que_nao_existe VALUES (1); END");
    tenta('CALL p(5)');
    check(lab.exec("SELECT COUNT(*) FROM contas WHERE status = 'z'")[0].values[0][0] === 0, 'caso 03: CALL com erro deixou alteração pela metade');
  }
  const sqls = [
    ['Todos os pares', 'SELECT conta_origem_id, valor, momento FROM pix GROUP BY conta_origem_id, valor, momento HAVING COUNT(*) > 1', false],
    ['Todos os pares', "WITH x AS (SELECT conta_origem_id, valor, momento, LAG(momento) OVER w AS ant, LAG(valor) OVER w AS vant FROM pix WINDOW w AS (PARTITION BY conta_origem_id ORDER BY momento, id)) SELECT momento, valor, conta_origem_id FROM x WHERE vant = valor AND strftime('%s', momento) - strftime('%s', ant) < 3", true],
    ['A cadeia', 'WITH RECURSIVE cadeia(conta, nivel) AS (SELECT 50, 0 UNION ALL SELECT r.conta_destino_id, c.nivel + 1 FROM repasses r JOIN cadeia c ON r.conta_origem_id = c.conta) SELECT * FROM cadeia', false],
    ['A tabela cruzada', "SELECT mes, SUM(CASE WHEN canal = 'api' THEN valor END) AS api, SUM(CASE WHEN canal = 'web' THEN valor END) AS web, SUM(CASE WHEN canal = 'app' THEN valor END) AS app FROM perdas GROUP BY mes", true],
    ['HV', "SELECT nome FROM funcionarios WHERE cpf = (SELECT cpf FROM contas WHERE titular LIKE 'HV%')", true],
  ];
  for (const [titulo, sql, esperado] of sqls) {
    const m = byTitle(titulo);
    const got = E.compareResults(run(sql), run(m.resposta), m, sql).ok;
    check(got === esperado, `caso 03 "${titulo}": ${sql} -> ${got}, esperado ${esperado}`);
  }
  check(run('SELECT SUM(valor) FROM perdas WHERE canal = \'api\'').values[0][0] === 39600, 'caso 03: prejuízo pela API deveria ser 39600');
  check(run(byTitle('Todos os pares').resposta).values.length === 14, 'caso 03: deveriam ser 14 pares');
  check(run(byTitle('Quantos pares?').resposta).values.length === 8, 'caso 03: GROUP BY deveria achar 8 pares');
}

// ---------- Caso 02 (XCorp): alternativas ----------
{
  const { caso, run } = abrir('02');
  const M = caso.missoes;
  const byTitle = (t) => achar(caso, t);
  const cases = [
    ['Só o que interessa', 'select conta, nome from clientes;', true],
    ['Chutando senhas', "SELECT * FROM acessos WHERE usuario = 'admin' OR usuario = 'root'", true],
    ['Quem conseguiu entrar?', "SELECT * FROM acessos WHERE sucesso = 1 AND data = '2026-11-13' AND hora <= '05:59'", true],
    ['Transferências sem explicação', 'SELECT * FROM transferencias WHERE descricao = NULL', false],
    ['Do maior para o menor', 'SELECT * FROM transferencias WHERE descricao IS NULL ORDER BY valor', false],
    ['Quantas foram?', 'SELECT COUNT(id) AS total FROM transferencias WHERE descricao IS NULL', true],
    ['Para onde foi?', 'SELECT conta_destino FROM transferencias WHERE descricao IS NULL GROUP BY conta_destino', true],
    ['Para onde foi?', 'SELECT conta_destino FROM transferencias WHERE descricao IS NULL', false],
    ['As contas principais', 'SELECT conta_destino, COUNT(*) AS n FROM transferencias WHERE descricao IS NULL GROUP BY conta_destino HAVING n > 2', true],
    ['A VPN caiu', "SELECT acessos.hora, acessos.acao, ips.ip, ips.cidade FROM acessos INNER JOIN ips ON acessos.ip = ips.ip WHERE usuario = 'rsantos' AND data = '2026-11-13'", true],
    ['A conta que sumiu', 'SELECT DISTINCT t.conta_destino, c.nome FROM transferencias t JOIN clientes c ON t.conta_destino = c.conta WHERE t.descricao IS NULL', false],
    ['Suspeitos na cidade', "SELECT * FROM suspeitos WHERE cidade = 'Florianópolis'", false],
    ['O mandado de prisão', "SELECT nome FROM suspeitos WHERE cidade = 'Florianópolis' AND linguagem = 'Python' AND sistema = 'Linux'", true],
    ['O mandado de prisão', "SELECT * FROM suspeitos WHERE cidade = 'Florianópolis' AND linguagem = 'Python'", false],
    ['O mandado de prisão', "SELECT * FROM suspeitos WHERE cidade = 'Amsterdã' AND linguagem = 'Python' AND sistema = 'Linux'", false],
  ];
  for (const [titulo, sql, esperado] of cases) {
    const m = byTitle(titulo);
    const got = E.compareResults(run(sql), run(m.resposta), m, sql).ok;
    check(got === esperado, `caso 02 "${titulo}": ${sql} -> ${got}, esperado ${esperado}`);
  }
  const tracos = Object.assign({}, ...M.filter((m) => m.traco).map((m) => m.traco));
  const where = Object.entries(tracos).map(([k, v]) => `${k} = '${v}'`).join(' AND ');
  check(run(`SELECT nome FROM suspeitos WHERE ${where}`).values.length === 1, 'caso 02: dossiê não leva a um único suspeito');
}

// ---------- Caso 04: formulários, aceitos e recusados ----------
{
  const { caso, run, exec } = abrir('04');
  const M = caso.missoes;
  const byTitle = (t) => achar(caso, t);
  const tenta = (titulo, entradas) => {
    const m = byTitle(titulo);
    const out = E.runForm(m.form, entradas, exec);
    return m.aceitar({ res: out.res, erro: out.erro, entradas }).ok;
  };
  const forms = [
    ['Como o login funciona', { login: 'teste', senha: 'errada' }, false],
    ['Quebrando a consulta', { login: 'ana.souza', senha: 'x' }, false],
    ['Entrando sem senha', { login: "' OR '1'='1", senha: 'x' }, false], // AND vem antes do OR
    ['Entrando sem senha', { login: "' OR 1=1 --", senha: '' }, true],
    ['Entrando sem senha', { login: 'teste', senha: 'teste123' }, false],
    ['Virando administrador', { login: "admin' --", senha: '' }, true],
    ['Virando administrador', { login: "' OR '1'='1' --", senha: '' }, false], // entra como ana.souza
    ['Contando colunas', { busca: "' UNION SELECT 1 --" }, false],
    ['Contando colunas', { busca: "%' UNION SELECT 1,2--" }, true],
    ['As senhas', { busca: "' UNION SELECT senha, login FROM usuarios --" }, true],
    ['As senhas', { busca: "'; SELECT login, senha FROM usuarios --" }, false],
    ['O login corrigido', { login: "admin'--", senha: 'x' }, true],
    ['O login corrigido', { login: 'teste', senha: 'teste123' }, false],
  ];
  for (const [titulo, entradas, esperado] of forms) {
    check(tenta(titulo, entradas) === esperado, `caso 04 "${titulo}": ${JSON.stringify(entradas)} -> esperado ${esperado}`);
  }
  const sqls = [
    ['Caçando aspas', "SELECT * FROM requisicoes WHERE instr(valor, '''') > 0", true],
    ['Caçando aspas', "SELECT * FROM requisicoes WHERE valor LIKE '%UNION%'", false],
    ['O descuido', "SELECT u.nome FROM usuarios u JOIN pedidos p ON p.usuario_id = u.id WHERE p.ip = (SELECT ip FROM requisicoes WHERE valor LIKE '%UNION%' LIMIT 1)", true],
    ['O descuido', "SELECT u.nome FROM usuarios u JOIN pedidos p ON p.usuario_id = u.id WHERE p.ip = '191.252.7.44'", false],
  ];
  for (const [titulo, sql, esperado] of sqls) {
    const m = byTitle(titulo);
    const got = E.compareResults(run(sql), run(m.resposta), m, sql).ok;
    check(got === esperado, `caso 04 "${titulo}": ${sql} -> ${got}, esperado ${esperado}`);
  }
  // o banco do laboratório não pode ser alterado por injeção empilhada
  const antes = run('SELECT COUNT(*) FROM usuarios').values[0][0];
  E.runForm(byTitle('As senhas').form, { busca: "'; DELETE FROM usuarios; --" }, exec);
  check(run('SELECT COUNT(*) FROM usuarios').values[0][0] === antes, 'caso 04: injeção empilhada apagou dados');
}

// ---------- somente leitura ----------
check(E.checkReadOnly('DROP TABLE clientes') !== null, 'DROP deveria ser bloqueado');
check(E.checkReadOnly('select * from clientes; delete from clientes') !== null, 'dois comandos deveriam ser bloqueados');
check(E.checkReadOnly('SELECT 1;') === null, 'SELECT simples deveria passar');
check(E.checkLab('CREATE TABLE x (id INTEGER)') === null, 'laboratório deveria aceitar CREATE');
check(E.checkLab('DELETE FROM a; DROP TABLE b') !== null, 'laboratório: dois comandos deveriam ser bloqueados');
check(E.checkLab("CREATE TRIGGER t AFTER INSERT ON a BEGIN INSERT INTO b VALUES (1); END") === null, 'laboratório deveria aceitar trigger com ; no corpo');
check(E.checkReadOnly('BEGIN') !== null && E.checkReadOnly('CALL x(1)') !== null, 'BEGIN e CALL deveriam ser bloqueados fora do laboratório');

for (const p of paridade) { total++; fail++; console.log('FALHOU (EN):', p); }
console.log(`${total} verificações em ${Object.keys(window.SQLGAME_CASOS).length} casos${EN ? ' (inglês)' : ''}.`);
if (fail) { console.log(`${fail} falha(s).`); process.exit(1); }
console.log('Tudo certo.');
