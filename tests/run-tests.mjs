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
const arquivos = ['js/guia.js', ...readdirSync(path.join(root, 'js/casos')).sort().map((f) => 'js/casos/' + f), 'js/engine.js'];
for (const f of arquivos) vm.runInThisContext(readFileSync(path.join(root, f), 'utf8'), { filename: f });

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
  const run = (sql) => { const r = db.exec(sql); return r.length ? r[r.length - 1] : { columns: [], values: [] }; };
  const exec = (sql, params) => db.exec(sql, params || undefined);
  return { caso, db, run, exec };
}

// Laboratório: cópia do banco do caso, com o labSetup da missão.
function labDe(db, m) {
  const lab = new SQL.Database(db.export());
  if (m.labSetup) lab.run(m.labSetup);
  const ultimo = (r) => (r.length ? r[r.length - 1] : { columns: [], values: [] });
  const tenta = (sql) => {
    const out = E.runLab(sql, (q) => lab.exec(q), () => lab.getRowsModified());
    return m.verificar({ run: (q) => ultimo(lab.exec(q)), orig: (q) => ultimo(db.exec(q)), sql, res: out.res, erro: out.erro });
  };
  return { lab, tenta };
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
      const { tenta } = labDe(db, m);
      check(!tenta('SELECT 1').ok, `${nome}: aceita sem o aluno mudar nada`);
      const v = tenta(m.exemplo);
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
  const byTitle = (t) => caso.missoes.find((m) => m.titulo === t);
  const labs = [
    ['Criando uma tabela', ['CREATE TABLE apreensoes (id INTEGER PRIMARY KEY, veiculo_id INTEGER, data TEXT, motivo TEXT)'], false], // sem FK
    ['Criando uma tabela', ['CREATE TABLE apreensoes (id INTEGER, veiculo_id INTEGER REFERENCES veiculos(id), data TEXT, motivo TEXT)'], false], // sem PK
    ['Criando uma tabela', ['create table apreensoes (motivo text, data text, veiculo_id integer references veiculos, id integer primary key)'], true],
    ['Criando uma tabela', ['CREATE TABLE apreensoes (id INTEGER PRIMARY KEY, veiculo_id INTEGER, data TEXT, motivo TEXT, FOREIGN KEY (veiculo_id) REFERENCES veiculos(id))'], true],
    ['Acrescentando uma coluna', ['ALTER TABLE apreensoes ADD COLUMN agente_id INTEGER'], false],
    ['Acrescentando uma coluna', ['DROP TABLE apreensoes'], false],
    ['Desfazendo a alteração', ['DROP TABLE veiculos'], false],
    ['Consertando os telefones', ['CREATE TABLE telefones (pessoa_id INTEGER PRIMARY KEY REFERENCES pessoas(id), telefone TEXT NOT NULL)'], false],
    ['Consertando os telefones', ['CREATE TABLE telefones (pessoa_id INTEGER REFERENCES pessoas(id), telefone TEXT, PRIMARY KEY (pessoa_id, telefone))'], false], // sem NOT NULL
  ];
  for (const [titulo, cmds, esperado] of labs) {
    const { tenta } = labDe(db, byTitle(titulo));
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
  const byTitle = (t) => caso.missoes.find((m) => m.titulo === t);
  const labs = [
    ['Devolvendo o saldo', ['UPDATE clientes SET saldo = saldo + 19700'], false], // sem WHERE
    ['Limpando o ruído', ["DELETE FROM acessos WHERE usuario = 'tlins'"], false],
    ['Limpando o ruído', ['DELETE FROM acessos'], false],
  ];
  for (const [titulo, cmds, esperado] of labs) {
    const { tenta } = labDe(db, byTitle(titulo));
    let v;
    for (const c of cmds) v = tenta(c);
    check(v.ok === esperado, `caso 02 lab "${titulo}": ${cmds.join(' ; ')} -> ${v.ok}, esperado ${esperado}`);
  }
}

// ---------- Caso 02 (XCorp): alternativas ----------
{
  const { caso, run } = abrir('02');
  const M = caso.missoes;
  const byTitle = (t) => M.find((m) => m.titulo === t);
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
  const byTitle = (t) => M.find((m) => m.titulo === t);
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

console.log(`${total} verificações em ${Object.keys(window.SQLGAME_CASOS).length} casos.`);
if (fail) { console.log(`${fail} falha(s).`); process.exit(1); }
console.log('Tudo certo.');
