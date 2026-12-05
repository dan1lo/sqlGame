// Missões do Caso 01 — "Operação Borracha" (Detran do Vale do Mandacaru).
// Primeiro caso da trilha: Modelo ER, DDL e normalização. Quase sem SELECT:
// o aluno só usa SELECT * para "abrir" uma tabela. Consultas de verdade e
// modificações (DML) vêm no Caso 02.
//
// Tipos de missão usados aqui:
//   'sql'     (padrão) validada pelo resultado, como nos outros casos
//   'escolha' múltipla escolha (A, B, C, D)
//   lab: true o aluno escreve DDL numa CÓPIA do banco; `verificar({ run, orig })`
//             olha a estrutura resultante. `labSetup` roda antes, na cópia.
(function () {
  'use strict';

  const ok = { ok: true };
  const nao = (motivo) => ({ ok: false, motivo });
  const colunas = (run, t) => run(`PRAGMA table_info('${t}')`).values.map((r) => ({ nome: r[1], tipo: r[2], notnull: r[3], pk: r[5] }));
  const fks = (run, t) => run(`PRAGMA foreign_key_list('${t}')`).values.map((r) => ({ tabela: r[2], de: r[3], para: r[4] }));

  const DIAGRAMA_SEM_CARD = `
   ┌────────────┐           ┌────────────┐           ┌────────────┐
   │  PESSOA    │  possui   │  VEICULO   │  recebe   │   MULTA    │
   │ id         │───────────│ id         │───────────│ id         │
   │ nome       │           │ placa      │           │ data       │
   │ cidade     │           │ modelo     │           │ infracao   │
   └────────────┘           │ cor        │           │ valor      │
                            └────────────┘           └────────────┘`;

  const DIAGRAMA_COMPLETO = `
   ┌────────────┐ 1       N ┌────────────────┐ 1       N ┌────────────────┐
   │  PESSOA    │───────────│  VEICULO       │───────────│   MULTA        │
   │ id    (PK) │  possui   │ id        (PK) │  recebe   │ id        (PK) │
   │ nome       │           │ placa          │           │ data           │
   │ cidade     │           │ modelo         │           │ infracao       │
   └────────────┘           │ pessoa_id (FK) │           │ valor          │
                            └────────────────┘           │ veiculo_id(FK) │
                                                         └────────────────┘`;

  const CAPITULOS = [
    { n: 1, titulo: 'Primeiro dia na DRCC', patente: 'Recruta' },
    { n: 2, titulo: 'O modelo do Detran', patente: 'Agente' },
    { n: 3, titulo: 'A estrutura foi mexida', patente: 'Investigador(a)' },
    { n: 4, titulo: 'No laboratório', patente: 'Investigador(a) Sênior' },
    { n: 5, titulo: 'A planilha antiga', patente: 'Inspetor(a)' },
    { n: 6, titulo: 'Quem mexeu?', patente: 'Delegado(a)' },
  ];

  const MISSOES = [
    // ---------------- CAPÍTULO 1 ----------------
    {
      cap: 1, titulo: 'Abrindo uma tabela', conceito: 'SELECT *',
      briefing: `Boas-vindas à DRCC, a Divisão de Repressão a Crimes Cibernéticos.
Sou a delegada Iara Coutinho. Seu primeiro caso: o Detran do Vale do Mandacaru
desconfia que alguém mexeu no banco de dados deles. Antes de investigar,
você precisa saber como um banco é organizado.
Num banco relacional, os dados ficam em TABELAS. Para abrir uma tabela inteira
e olhar o que tem nela, use:  SELECT * FROM nome_da_tabela
(Perguntas mais espertas você aprende no próximo caso. Por ora, só abrir.)`,
      tarefa: 'Abra a tabela veiculos.',
      resposta: 'SELECT * FROM veiculos',
      dicas: [
        'Digite exatamente o comando do exemplo, trocando o nome da tabela.',
        'SELECT * FROM <tabela>',
        'SELECT * FROM veiculos',
      ],
      pista: 'O Detran tem 16 veículos cadastrados. Digite TABELAS para ver as outras tabelas.',
      sucesso: `Isso é uma tabela: cada linha é um veículo, cada coluna é uma informação sobre ele.
Dica: digite TABELAS para ver todas as tabelas do Detran.`,
    },
    {
      cap: 1, tipo: 'escolha', titulo: 'Linhas e colunas', conceito: 'Tabelas',
      briefing: `Antes de seguir, vamos combinar o vocabulário.`,
      tarefa: 'Na tabela veiculos, o que é uma LINHA e o que é uma COLUNA? Responda A, B, C ou D.',
      opcoes: {
        A: 'Linha é uma característica (placa, cor...); coluna é um veículo.',
        B: 'Linha é um veículo; coluna é uma característica que todo veículo tem (placa, cor...).',
        C: 'Linha e coluna são a mesma coisa, só muda a direção.',
        D: 'Cada linha é uma tabela diferente.',
      },
      correta: 'B',
      porque: {
        A: 'É o contrário: cada veículo ocupa uma linha inteira.',
        B: 'Isso. Linha = um registro (um veículo). Coluna = um atributo, com o mesmo tipo de dado em todas as linhas.',
        C: 'Não: linhas são os registros, colunas são os atributos. Elas têm papéis diferentes.',
        D: 'Uma tabela tem muitas linhas. Cada linha é um registro dessa tabela.',
      },
      dicas: ['Olhe a tabela que você abriu: quantos veículos há em cada linha?', 'Uma linha = um veículo.', 'Resposta: B'],
      pista: null,
      sucesso: `Exato. Linhas são registros, colunas são atributos. Capítulo 1 concluído.`,
    },

    // ---------------- CAPÍTULO 2: Modelo ER ----------------
    {
      cap: 2, tipo: 'escolha', titulo: 'Entidades e atributos', conceito: 'Modelo ER',
      briefing: `Antes de criar tabelas, quem projeta um banco desenha um MODELO ENTIDADE-
RELACIONAMENTO (ER). Este é o modelo simplificado do Detran:
${DIAGRAMA_SEM_CARD}

PESSOA, VEICULO e MULTA são ENTIDADES: coisas do mundo real sobre as quais
o Detran guarda informação. "possui" e "recebe" são RELACIONAMENTOS.`,
      tarefa: "No modelo, o que é 'placa'? Responda A, B, C ou D.",
      opcoes: {
        A: 'Uma entidade.',
        B: 'Um relacionamento entre PESSOA e VEICULO.',
        C: 'Um atributo da entidade VEICULO.',
        D: 'Uma tabela.',
      },
      correta: 'C',
      porque: {
        A: 'Entidade é uma "coisa" com vários dados próprios (pessoa, veículo, multa). Placa é um dado de um veículo.',
        B: 'Relacionamento liga entidades (possui, recebe). Placa não liga nada.',
        C: 'Isso. Atributos são as características de uma entidade. Placa, modelo e cor descrevem um veículo.',
        D: 'No banco, cada entidade costuma virar uma tabela, e cada atributo uma coluna. Placa vira coluna.',
      },
      dicas: ['Placa descreve o quê?', 'Entidade = coisa; atributo = característica da coisa.', 'Resposta: C'],
      pista: 'No modelo ER: entidades viram tabelas, atributos viram colunas.',
      sucesso: `Isso. Entidade vira tabela, atributo vira coluna. Simples assim.`,
    },
    {
      cap: 2, tipo: 'escolha', titulo: 'Chave primária', conceito: 'Chave primária',
      briefing: `Digite  ESTRUTURA veiculos  e repare na coluna id: ela está marcada como CHAVE PRIMÁRIA.`,
      tarefa: 'Para que serve a chave primária (PK)? Responda A, B, C ou D.',
      opcoes: {
        A: 'Identificar cada linha de forma única: dois veículos nunca têm o mesmo id.',
        B: 'Guardar a senha da tabela.',
        C: 'Ordenar a tabela em ordem alfabética.',
        D: 'Ligar a tabela à internet.',
      },
      correta: 'A',
      porque: {
        A: 'Isso. A PK não repete e não fica vazia, então aponta para UMA linha só.',
        B: 'Chave aqui não tem nada a ver com senha. É uma coluna que identifica a linha.',
        C: 'Ordenar é outra coisa (você verá ORDER BY no próximo caso).',
        D: 'Não tem relação com rede. É um conceito do próprio banco.',
      },
      dicas: ['Pense no RG ou no CPF de uma pessoa.', 'O valor da PK pode se repetir?', 'Resposta: A'],
      pista: 'Chave primária (PK): identifica cada linha; não repete e não fica vazia.',
      sucesso: `Exato. A PK é o "CPF" da linha. E a placa? Ela também é única: repare no UNIQUE.`,
    },
    {
      cap: 2, tipo: 'escolha', titulo: 'Cardinalidade', conceito: 'Cardinalidade',
      briefing: `Volte ao modelo. Regras do Detran:
  - uma pessoa pode ser dona de VÁRIOS veículos;
  - cada veículo tem UM dono de cada vez.`,
      tarefa: 'Qual é a cardinalidade do relacionamento PESSOA possui VEICULO? Responda A, B, C ou D.',
      opcoes: {
        A: '1:1 (um para um)',
        B: '1:N (um para muitos): uma pessoa, muitos veículos',
        C: 'N:N (muitos para muitos)',
        D: 'N:1 do lado da pessoa: muitas pessoas para um veículo',
      },
      correta: 'B',
      porque: {
        A: 'Seria 1:1 se cada pessoa só pudesse ter um veículo. Não é o caso.',
        B: 'Isso. Do lado da pessoa vai o 1, do lado do veículo vai o N.',
        C: 'Seria N:N se um veículo tivesse vários donos AO MESMO TEMPO. Aqui é um dono de cada vez.',
        D: 'Está invertido: é uma pessoa para vários veículos.',
      },
      dicas: ['Quantos donos um veículo tem de cada vez? E quantos veículos uma pessoa pode ter?', 'Um dono, vários veículos.', 'Resposta: B'],
      pista: 'PESSOA 1:N VEICULO; VEICULO 1:N MULTA.',
      sucesso: `Isso. E VEICULO recebe MULTA também é 1:N: um carro, muitas multas.
${DIAGRAMA_COMPLETO}`,
    },
    {
      cap: 2, tipo: 'escolha', titulo: 'Onde fica a chave estrangeira', conceito: 'Chave estrangeira',
      briefing: `No diagrama completo aparece (FK): CHAVE ESTRANGEIRA. É uma coluna que guarda a PK
de OUTRA tabela, para ligar as duas. Num relacionamento 1:N, ela fica num lado só.
Digite  ESTRUTURA veiculos  e confira.`,
      tarefa: 'No relacionamento PESSOA 1:N VEICULO, onde fica a chave estrangeira? Responda A, B, C ou D.',
      opcoes: {
        A: 'Em pessoas, numa coluna veiculo_id.',
        B: 'Em veiculos, numa coluna pessoa_id que guarda o id da pessoa.',
        C: 'Nas duas tabelas ao mesmo tempo.',
        D: 'Numa tabela nova, só para isso.',
      },
      correta: 'B',
      porque: {
        A: 'Em pessoas não caberia: uma pessoa com 3 carros precisaria de 3 colunas veiculo_id. Por isso a FK vai no lado N.',
        B: 'Isso. A FK vai no lado N: cada veículo diz quem é o dono (pessoa_id → pessoas.id).',
        C: 'Uma só basta, e duas criariam informação repetida que pode ficar contraditória.',
        D: 'Tabela nova só é preciso em relacionamentos N:N. Este é 1:N.',
      },
      dicas: ['A FK vai no lado do "muitos" (N).', 'Quem tem muitos: pessoa ou veículo?', 'Resposta: B'],
      pista: 'Em 1:N, a chave estrangeira (FK) fica do lado N. Ex.: veiculos.pessoa_id → pessoas.id.',
      sucesso: `Regra de ouro: em 1:N, a FK mora no lado N. Por isso multas tem veiculo_id.`,
    },
    {
      cap: 2, tipo: 'escolha', titulo: 'Muitos para muitos', conceito: 'Relação N:N',
      briefing: `Ao longo dos anos, um veículo passa por VÁRIOS donos, e uma pessoa pode ter tido
VÁRIOS veículos. Olhando o histórico, PESSOA e VEICULO viram N:N.
Digite  ESTRUTURA transferencias  para ver como o Detran resolveu isso.`,
      tarefa: 'Como um banco relacional guarda um relacionamento N:N? Responda A, B, C ou D.',
      opcoes: {
        A: 'Colocando várias FKs separadas por vírgula numa coluna só.',
        B: 'Criando colunas dono1_id, dono2_id, dono3_id... em veiculos.',
        C: 'Com uma tabela intermediária (associativa), como transferencias, que tem FK para as duas.',
        D: 'Não dá: bancos relacionais não guardam N:N.',
      },
      correta: 'C',
      porque: {
        A: 'Lista numa célula quebra as regras do modelo relacional (você vai ver isso na normalização).',
        B: 'E o carro que tiver 4 donos? Sempre vai faltar ou sobrar coluna.',
        C: 'Isso. O N:N vira dois 1:N com uma tabela no meio. Cada linha de transferencias liga uma pessoa a um veículo.',
        D: 'Dá, sim: com uma tabela associativa.',
      },
      dicas: ['Lembre: em 1:N a FK vai no lado N. E se os dois lados forem N?', 'Uma tabela no meio, com FK para as duas.', 'Resposta: C'],
      pista: 'N:N vira uma tabela associativa com FK para os dois lados (ex.: transferencias).',
      sucesso: `Isso. Veja como fica:

   ┌────────┐ 1    N ┌────────────────────────┐ N    1 ┌─────────┐
   │ PESSOA │────────│  TRANSFERENCIA         │────────│ VEICULO │
   └────────┘        │ pessoa_origem_id  (FK) │        └─────────┘
                     │ pessoa_destino_id (FK) │
                     │ veiculo_id        (FK) │
                     │ data                   │
                     └────────────────────────┘`,
    },
    {
      cap: 2, tipo: 'escolha', titulo: 'Desenhe você', conceito: 'Modelo ER',
      briefing: `O Detran quer guardar também QUEM aplicou cada multa. Regras:
  - um funcionário (agente de trânsito) aplica MUITAS multas;
  - cada multa é aplicada por UM funcionário.
Os agentes já estão na tabela funcionarios.`,
      tarefa: 'Qual diagrama representa isso, e onde fica a FK? Responda A, B, C ou D.',
      opcoes: {
        A: 'FUNCIONARIO 1 ──aplica── N MULTA, com funcionario_id (FK) em multas',
        B: 'FUNCIONARIO N ──aplica── N MULTA, com tabela associativa funcionario_multa',
        C: 'FUNCIONARIO 1 ──aplica── 1 MULTA, com multa_id (FK) em funcionarios',
        D: 'FUNCIONARIO 1 ──aplica── N MULTA, com multa_id (FK) em funcionarios',
      },
      correta: 'A',
      porque: {
        A: 'Isso. 1:N, e a FK fica do lado N (multas.funcionario_id).',
        B: 'Cada multa tem UM funcionário só, então não é N:N.',
        C: 'Um funcionário aplica muitas multas, não uma.',
        D: 'A cardinalidade está certa, mas a FK está do lado errado: ela vai no lado N.',
      },
      dicas: ['Primeiro a cardinalidade, depois a regra da FK.', 'É 1:N. E a FK vai no lado...', 'Resposta: A'],
      pista: null,
      sucesso: `Perfeito: você acabou de modelar. Capítulo 2 concluído.
Agora vamos ver como esse modelo vira código: a DDL.`,
    },

    // ---------------- CAPÍTULO 3: DDL (ler) ----------------
    {
      cap: 3, titulo: 'O catálogo', conceito: 'DDL',
      briefing: `O modelo vira tabelas com comandos de DDL (Data Definition Language), como
CREATE TABLE. O banco guarda o texto desses comandos num catálogo:
no SQLite, a tabela sqlite_master, com as colunas name e sql.`,
      tarefa: 'Mostre as colunas name e sql da tabela sqlite_master.',
      resposta: 'SELECT name, sql FROM sqlite_master',
      dicas: [
        'Em vez de *, escreva os nomes das duas colunas separados por vírgula.',
        'SELECT name, sql FROM ...',
        'SELECT name, sql FROM sqlite_master',
      ],
      pista: 'sqlite_master guarda o CREATE TABLE de cada tabela.',
      sucesso: `Aí estão os CREATE TABLE de todas as tabelas. Compare com atenção o de
veiculos com o de backup_veiculos (o backup é de 20/09, às 18h).`,
    },
    {
      cap: 3, tipo: 'escolha', titulo: 'Antes e depois', conceito: 'ALTER TABLE',
      briefing: `O backup_veiculos foi copiado no fim da tarde de 20/09. A tabela veiculos é a de hoje.
Compare as duas definições no resultado anterior (ou ESTRUTURA veiculos e
ESTRUTURA backup_veiculos). Repare como termina o CREATE TABLE de veiculos.`,
      tarefa: 'Que comando DDL explica a diferença? Responda A, B, C ou D.',
      opcoes: {
        A: 'CREATE TABLE veiculos (...), criando a tabela de novo.',
        B: 'ALTER TABLE veiculos ADD COLUMN isento INTEGER DEFAULT 0',
        C: 'DROP TABLE veiculos',
        D: 'Nenhum: as duas são iguais.',
      },
      correta: 'B',
      porque: {
        A: 'Recriar a tabela apagaria os dados. E a coluna nova aparece "pendurada" no fim, que é a marca de um ALTER.',
        B: 'Isso. Alguém ACRESCENTOU a coluna isento depois do backup. Um carro "isento" não recebe multa?',
        C: 'Se fosse DROP, a tabela nem existiria mais.',
        D: 'Olhe de novo: veiculos tem uma coluna a mais.',
      },
      dicas: ['Qual coluna existe em veiculos e não existe em backup_veiculos?', 'Acrescentar coluna numa tabela que já existe é ALTER TABLE.', 'Resposta: B'],
      pista: 'Depois de 20/09 às 18h, alguém rodou ALTER TABLE veiculos ADD COLUMN isento.',
      sucesso: `Achamos a primeira marca: uma coluna "isento" que não existia. Três carros estão
com isento = 1. Quem criou isso, e por quê? Guarde a pergunta.`,
    },
    {
      cap: 3, tipo: 'escolha', titulo: 'Lendo um CREATE TABLE', conceito: 'CREATE TABLE',
      briefing: `Trecho do CREATE TABLE de veiculos:

    CREATE TABLE veiculos (
      id INTEGER PRIMARY KEY,
      placa TEXT UNIQUE,
      ...
      pessoa_id INTEGER REFERENCES pessoas(id)
    )`,
      tarefa: 'O que significa  pessoa_id INTEGER REFERENCES pessoas(id) ? Responda A, B, C ou D.',
      opcoes: {
        A: 'pessoa_id é um número inteiro que aponta para o id de uma pessoa: é a chave estrangeira.',
        B: 'pessoa_id é a chave primária de veiculos.',
        C: 'pessoa_id copia automaticamente o nome da pessoa.',
        D: 'pessoa_id não pode se repetir.',
      },
      correta: 'A',
      porque: {
        A: 'Isso. INTEGER é o tipo; REFERENCES pessoas(id) declara a FK, a seta do diagrama ER.',
        B: 'A PK é o id (PRIMARY KEY). pessoa_id é FK.',
        C: 'A FK guarda só o id. O nome continua na tabela pessoas: nada de repetir dados.',
        D: 'Quem não repete é a placa (UNIQUE). Uma pessoa pode ter vários carros, então pessoa_id repete.',
      },
      dicas: ['REFERENCES = faz referência a.', 'É a seta (FK) do diagrama.', 'Resposta: A'],
      pista: 'PRIMARY KEY, UNIQUE e REFERENCES são declarados no CREATE TABLE.',
      sucesso: `Exato. Tudo o que você desenhou no ER aparece no CREATE TABLE: PK, FK e tipos.`,
    },
    {
      cap: 3, tipo: 'escolha', titulo: 'DDL ou DML?', conceito: 'DDL',
      briefing: `Comandos SQL se dividem em dois grandes grupos:
  - DDL mexe na ESTRUTURA (as tabelas, as colunas);
  - DML mexe nos DADOS (as linhas).`,
      tarefa: 'Qual lista tem SÓ comandos DDL? Responda A, B, C ou D.',
      opcoes: {
        A: 'SELECT, INSERT, UPDATE',
        B: 'CREATE TABLE, ALTER TABLE, DROP TABLE',
        C: 'CREATE TABLE, INSERT, DELETE',
        D: 'UPDATE, ALTER TABLE, SELECT',
      },
      correta: 'B',
      porque: {
        A: 'Esses são DML: consultam e mudam dados. São o assunto do Caso 02.',
        B: 'Isso. Criar, alterar e apagar TABELAS é DDL.',
        C: 'CREATE TABLE é DDL, mas INSERT e DELETE mexem em linhas: DML.',
        D: 'Só ALTER TABLE é DDL aí.',
      },
      dicas: ['DDL fala de TABLE.', 'Procure a lista em que todos terminam com TABLE.', 'Resposta: B'],
      pista: 'DDL: CREATE / ALTER / DROP (estrutura). DML: SELECT / INSERT / UPDATE / DELETE (dados).',
      sucesso: `Isso. Capítulo 3 concluído. Agora você vai ESCREVER DDL.`,
    },

    // ---------------- CAPÍTULO 4: DDL (escrever, no laboratório) ----------------
    {
      cap: 4, lab: true, titulo: 'Criando uma tabela', conceito: 'CREATE TABLE',
      briefing: `A delegacia quer registrar as APREENSÕES de veículos dentro do banco do Detran.
Você vai trabalhar no LABORATÓRIO: uma cópia do banco onde é permitido criar e alterar.
Errou? Digite RESETAR para voltar a cópia ao original.`,
      tarefa: 'Crie a tabela apreensoes com: id (inteiro, chave primária), veiculo_id (inteiro, FK para veiculos.id), data (texto) e motivo (texto).',
      exemplo: 'CREATE TABLE apreensoes (id INTEGER PRIMARY KEY, veiculo_id INTEGER REFERENCES veiculos(id), data TEXT, motivo TEXT)',
      verificar: ({ run }) => {
        const cols = colunas(run, 'apreensoes');
        if (!cols.length) return nao('A tabela apreensoes ainda não existe.');
        const nomes = cols.map((c) => c.nome);
        const falta = ['id', 'veiculo_id', 'data', 'motivo'].filter((n) => !nomes.includes(n));
        if (falta.length) return nao('Faltam colunas: ' + falta.join(', ') + '. Digite RESETAR e crie de novo (ou use ALTER TABLE).');
        if (!cols.find((c) => c.nome === 'id').pk) return nao('A coluna id precisa ser PRIMARY KEY. RESETAR e tente de novo.');
        if (!fks(run, 'apreensoes').some((f) => f.de === 'veiculo_id' && f.tabela === 'veiculos')) {
          return nao('veiculo_id precisa ser chave estrangeira: veiculo_id INTEGER REFERENCES veiculos(id). RESETAR e tente de novo.');
        }
        return ok;
      },
      dicas: [
        'CREATE TABLE nome (coluna tipo, coluna tipo, ...)',
        'id INTEGER PRIMARY KEY, veiculo_id INTEGER REFERENCES veiculos(id), ...',
        'CREATE TABLE apreensoes (id INTEGER PRIMARY KEY, veiculo_id INTEGER REFERENCES veiculos(id), data TEXT, motivo TEXT)',
      ],
      pista: 'Você criou sua primeira tabela, com PK e FK.',
      sucesso: `Criada, com PK e FK. Digite ESTRUTURA apreensoes para admirar sua obra.`,
    },
    {
      cap: 4, lab: true, titulo: 'Acrescentando uma coluna', conceito: 'ALTER TABLE',
      labSetup: 'CREATE TABLE apreensoes (id INTEGER PRIMARY KEY, veiculo_id INTEGER REFERENCES veiculos(id), data TEXT, motivo TEXT)',
      briefing: `Esqueceram de um detalhe: a apreensão também precisa dizer QUAL funcionário a fez.
A tabela apreensoes já existe aqui no laboratório. Não apague: altere.`,
      tarefa: 'Acrescente em apreensoes a coluna funcionario_id (inteiro), como FK para funcionarios.id.',
      exemplo: 'ALTER TABLE apreensoes ADD COLUMN funcionario_id INTEGER REFERENCES funcionarios(id)',
      verificar: ({ run }) => {
        const cols = colunas(run, 'apreensoes');
        if (!cols.length) return nao('A tabela apreensoes sumiu! Digite RESETAR.');
        if (!cols.some((c) => c.nome === 'funcionario_id')) return nao('A coluna funcionario_id ainda não existe.');
        if (!fks(run, 'apreensoes').some((f) => f.de === 'funcionario_id' && f.tabela === 'funcionarios')) {
          return nao('funcionario_id precisa apontar para funcionarios: ... REFERENCES funcionarios(id). RESETAR e tente de novo.');
        }
        return ok;
      },
      dicas: [
        'É o mesmo comando que o suspeito usou em veiculos.',
        'ALTER TABLE tabela ADD COLUMN coluna tipo REFERENCES outra(id)',
        'ALTER TABLE apreensoes ADD COLUMN funcionario_id INTEGER REFERENCES funcionarios(id)',
      ],
      pista: null,
      sucesso: `Feito, sem perder nada do que já existia. Por isso ALTER e não um CREATE de novo.`,
    },
    {
      cap: 4, lab: true, titulo: 'Desfazendo a alteração', conceito: 'ALTER TABLE',
      briefing: `No laboratório, desfaça o que o suspeito fez em veiculos: remova a coluna isento.`,
      tarefa: 'Remova a coluna isento da tabela veiculos.',
      exemplo: 'ALTER TABLE veiculos DROP COLUMN isento',
      verificar: ({ run }) => {
        const cols = colunas(run, 'veiculos');
        if (!cols.length) return nao('A tabela veiculos inteira sumiu! Você usou DROP TABLE? Digite RESETAR: é só a coluna.');
        if (cols.some((c) => c.nome === 'isento')) return nao('A coluna isento ainda está lá.');
        if (cols.length !== 6) return nao('Alguma outra coluna mudou. Digite RESETAR e tente de novo.');
        return ok;
      },
      dicas: [
        'Também é um ALTER TABLE, mas com DROP COLUMN.',
        'ALTER TABLE veiculos DROP COLUMN ...',
        'ALTER TABLE veiculos DROP COLUMN isento',
      ],
      pista: null,
      sucesso: `Coluna removida, e os 16 veículos continuam lá. Repare: DROP COLUMN, não DROP TABLE.`,
    },
    {
      cap: 4, tipo: 'escolha', titulo: 'DROP ou DELETE?', conceito: 'DDL',
      briefing: `Dois comandos que iniciantes confundem (e que derrubam sistemas):

    DROP TABLE apreensoes;
    DELETE FROM apreensoes;`,
      tarefa: 'Qual é a diferença? Responda A, B, C ou D.',
      opcoes: {
        A: 'Nenhuma, são sinônimos.',
        B: 'DROP TABLE apaga a tabela inteira (estrutura e dados); DELETE apaga as linhas e a tabela continua existindo, vazia.',
        C: 'DROP apaga só as linhas; DELETE apaga a tabela.',
        D: 'DELETE só funciona com tabelas vazias.',
      },
      correta: 'B',
      porque: {
        A: 'Não! Um é DDL (estrutura), o outro é DML (dados).',
        B: 'Isso. DROP é DDL: some a tabela. DELETE é DML: somem as linhas, a "casca" fica.',
        C: 'Está invertido.',
        D: 'DELETE serve justamente para apagar linhas de uma tabela com dados.',
      },
      dicas: ['Um é DDL e o outro é DML.', 'DDL mexe na estrutura.', 'Resposta: B'],
      pista: 'DROP TABLE apaga a tabela; DELETE FROM apaga linhas (a tabela fica).',
      sucesso: `Exato. Capítulo 4 concluído. Agora, a planilha antiga do Detran.`,
    },

    // ---------------- CAPÍTULO 5: normalização ----------------
    {
      cap: 5, titulo: 'A planilha antiga', conceito: 'Normalização',
      briefing: `Até 2025, o Detran guardava tudo numa planilha só, que foi importada para o banco
como a tabela planilha_antiga. Uma linha por multa, com os dados do carro
e do dono repetidos em cada uma.`,
      tarefa: 'Abra a tabela planilha_antiga.',
      resposta: 'SELECT * FROM planilha_antiga',
      dicas: ['Como na primeira missão.', 'SELECT * FROM ...', 'SELECT * FROM planilha_antiga'],
      pista: null,
      sucesso: `Repare em quanta coisa se repete: modelo, dono, telefones, cidade...
Uma tabela assim causa problemas. Vamos achar cada um.`,
    },
    {
      cap: 5, tipo: 'escolha', titulo: 'Primeira forma normal', conceito: 'Formas normais',
      briefing: `Olhe a coluna telefones_dono. Em algumas linhas aparece, por exemplo:
'87 99901-1111, 87 98802-2222'`,
      tarefa: 'Que regra essa coluna quebra? Responda A, B, C ou D.',
      opcoes: {
        A: '1FN: cada célula deve ter um valor só (atômico), não uma lista.',
        B: '3FN: telefone depende da cidade.',
        C: 'Nenhuma: guardar vários telefones juntos economiza espaço.',
        D: 'A regra da chave primária.',
      },
      correta: 'A',
      porque: {
        A: 'Isso. Com uma lista na célula, não dá nem para procurar direito um telefone. A 1FN pede valores atômicos.',
        B: 'O problema aqui é mais básico: há DOIS valores numa célula.',
        C: 'E como você acharia quem tem o telefone 87 98802-2222? Ou trocaria só um deles?',
        D: 'A PK (linha) existe. O problema é o conteúdo da célula.',
      },
      dicas: ['Quantos valores cabem numa célula?', 'Atômico = um valor só.', 'Resposta: A'],
      pista: '1FN: valores atômicos. Telefones viram uma tabela própria (um telefone por linha).',
      sucesso: `Exato. A correção é uma tabela de telefones, um por linha. Você vai criá-la já já.`,
    },
    {
      cap: 5, tipo: 'escolha', titulo: 'A anomalia', conceito: 'Normalização',
      briefing: `Agora olhe as linhas 3 e 4 da planilha. Mesma placa (QRT4E21), mesmo mês
(julho de 2024)... e DONOS DIFERENTES: Luciana Mota e Rogério Paiva.`,
      tarefa: 'Que problema da tabela não normalizada isso mostra? Responda A, B, C ou D.',
      opcoes: {
        A: 'Nenhum: o carro pode ter sido vendido no meio do mês.',
        B: 'Anomalia de atualização: o dono está repetido em várias linhas, e uma delas foi mudada sem as outras.',
        C: 'Anomalia de inserção: não dá para cadastrar um carro sem multa.',
        D: 'Erro de digitação na placa.',
      },
      correta: 'B',
      porque: {
        A: 'Se fosse venda, estaria em transferencias. Lá o Rogério só compra o carro em 2026; em 2024 a dona era a Luciana.',
        B: 'Isso. Quando o mesmo fato (quem é o dono) fica repetido, basta UMA linha divergir para o banco se contradizer. E qual das duas está certa? A planilha não tem como dizer.',
        C: 'Essa anomalia existe nessa planilha também, mas não é o que as linhas 3 e 4 mostram.',
        D: 'A placa está certa nas duas. O que diverge é o dono.',
      },
      dicas: ['O mesmo fato aparece em várias linhas. O que acontece se só uma for alterada?', 'Atualizar uma cópia e esquecer as outras.', 'Resposta: B'],
      pista: 'Planilha contraditória: a linha 4 liga ROGÉRIO PAIVA ao QRT4E21 já em 2024, dois anos antes da compra oficial (2026).',
      sucesso: `E o nome Rogério Paiva aparece ligado ao carro dois anos antes de comprá-lo.
Talvez a Luciana fosse dona só no papel. Anote. Numa tabela normalizada o dono fica
em UM lugar só, e a contradição apareceria na hora.`,
    },
    {
      cap: 5, tipo: 'escolha', titulo: 'Segunda e terceira formas normais', conceito: 'Formas normais',
      briefing: `Cada linha da planilha é uma MULTA. Mas modelo e dono não dependem da multa:
dependem só da PLACA. E cidade_dono depende do dono, não da placa.`,
      tarefa: 'O que a normalização (2FN/3FN) manda fazer? Responda A, B, C ou D.',
      opcoes: {
        A: 'Nada: basta tomar cuidado ao digitar.',
        B: 'Juntar tudo numa tabela ainda maior.',
        C: 'Separar em tabelas por assunto: o que depende da placa vai para veiculos, o que depende do dono vai para pessoas, e multas guarda só o que é da multa, mais as FKs.',
        D: 'Apagar as colunas repetidas e perder os dados.',
      },
      correta: 'C',
      porque: {
        A: 'Cuidado não escala. A estrutura tem que impedir a contradição.',
        B: 'É o contrário: mais coisa junta, mais repetição.',
        C: 'Isso. Cada fato num lugar só, ligado por chaves. É exatamente o modelo ER do capítulo 2.',
        D: 'Não se perde nada: os dados mudam de tabela e são ligados por FKs.',
      },
      dicas: ['Cada dado deve depender da chave da tabela onde está.', 'Separe por assunto e ligue com FKs.', 'Resposta: C'],
      pista: '2FN/3FN: cada coluna depende só da chave da sua tabela. Separar por assunto e ligar com FKs.',
      sucesso: `Repare: a planilha normalizada vira exatamente as tabelas pessoas, veiculos e multas.
O modelo ER e a normalização chegam ao mesmo lugar.`,
    },
    {
      cap: 5, lab: true, titulo: 'Consertando os telefones', conceito: 'CREATE TABLE',
      briefing: `Hora de consertar a 1FN. Crie no laboratório uma tabela telefones com um telefone
por linha. A chave primária é COMPOSTA: a mesma pessoa não pode ter o mesmo
telefone duas vezes, mas pode ter vários telefones.
Sintaxe de PK composta:  PRIMARY KEY (coluna1, coluna2)  no fim da lista.`,
      tarefa: 'Crie telefones com pessoa_id (inteiro, FK para pessoas.id), telefone (texto, NOT NULL) e PRIMARY KEY (pessoa_id, telefone).',
      exemplo: 'CREATE TABLE telefones (pessoa_id INTEGER REFERENCES pessoas(id), telefone TEXT NOT NULL, PRIMARY KEY (pessoa_id, telefone))',
      verificar: ({ run }) => {
        const cols = colunas(run, 'telefones');
        if (!cols.length) return nao('A tabela telefones ainda não existe.');
        const p = cols.find((c) => c.nome === 'pessoa_id');
        const t = cols.find((c) => c.nome === 'telefone');
        if (!p || !t) return nao('Precisa das colunas pessoa_id e telefone. RESETAR e tente de novo.');
        if (!p.pk || !t.pk) return nao('A PK deve ser composta: PRIMARY KEY (pessoa_id, telefone). RESETAR e tente de novo.');
        if (!fks(run, 'telefones').some((f) => f.de === 'pessoa_id' && f.tabela === 'pessoas')) return nao('pessoa_id precisa de REFERENCES pessoas(id).');
        if (!t.notnull) return nao('telefone precisa ser NOT NULL.');
        return ok;
      },
      dicas: [
        'Duas colunas, e no fim a PK composta entre parênteses.',
        'CREATE TABLE telefones (pessoa_id INTEGER REFERENCES pessoas(id), telefone TEXT NOT NULL, PRIMARY KEY (...))',
        'CREATE TABLE telefones (pessoa_id INTEGER REFERENCES pessoas(id), telefone TEXT NOT NULL, PRIMARY KEY (pessoa_id, telefone))',
      ],
      pista: 'Tabela telefones criada: 1FN resolvida, com chave primária composta.',
      sucesso: `Agora cada telefone é uma linha. Achar, trocar ou apagar um deles fica fácil.`,
    },
    {
      cap: 5, tipo: 'escolha', titulo: 'O projeto normalizado', conceito: 'Normalização',
      briefing: `Juntando tudo: o que a planilha antiga deveria ter virado?`,
      tarefa: 'Qual projeto está normalizado? Responda A, B, C ou D.',
      opcoes: {
        A: 'planilha(placa, modelo, dono, telefones, cidade, multa, valor)',
        B: 'veiculos(placa, modelo, dono, telefone1, telefone2) e multas(placa, modelo, dono, data, valor)',
        C: 'pessoas(id, nome, cidade), telefones(pessoa_id, telefone), veiculos(id, placa, modelo, pessoa_id) e multas(id, veiculo_id, data, infracao, valor)',
        D: 'Uma tabela por multa.',
      },
      correta: 'C',
      porque: {
        A: 'É a própria planilha: repete tudo e tem lista de telefones.',
        B: 'Telefone1/telefone2 é a mesma lista disfarçada, e multas repete modelo e dono.',
        C: 'Isso. Cada fato num lugar, sem listas, tudo ligado por FKs. É o modelo ER do capítulo 2 mais a tabela de telefones.',
        D: 'Tabela é para um TIPO de coisa, não para cada coisa.',
      },
      dicas: ['Procure a opção sem listas e sem repetição.', 'Cada entidade com sua tabela e FKs ligando.', 'Resposta: C'],
      pista: null,
      sucesso: `Isso. Capítulo 5 concluído. Falta descobrir quem mexeu no banco.`,
    },

    // ---------------- CAPÍTULO 6: desfecho ----------------
    {
      cap: 6, titulo: 'O log de comandos', conceito: 'SELECT *',
      briefing: `O banco do Detran grava os comandos executados em log_comandos.
Abra a tabela e procure o ALTER TABLE.`,
      tarefa: 'Abra a tabela log_comandos.',
      resposta: 'SELECT * FROM log_comandos',
      dicas: ['Como antes.', 'SELECT * FROM ...', 'SELECT * FROM log_comandos'],
      pista: 'Em 20/09 às 23:31, o usuário wpaiva executou o ALTER TABLE. E, logo depois, vários outros comandos.',
      sucesso: `20/09, 23:31: usuário wpaiva, ALTER TABLE veiculos ADD COLUMN isento.
E depois dele vêm UPDATE, DELETE, INSERT e um procedimento trocado (quitar_multa).
Repare: depois disso, toda multa nova desses carros é "quitada" pelo usuário sistema.
Ler comandos de dados (DML) é assunto do próximo caso. Por ora, quem é wpaiva?
Abra a tabela funcionarios.`,
    },
    {
      cap: 6, tipo: 'escolha', titulo: 'Quem mexeu?', conceito: 'Chave estrangeira',
      briefing: `Abra a tabela funcionarios (SELECT * FROM funcionarios) e cruze com o que você
juntou no dossiê (PISTAS).`,
      tarefa: 'Quem alterou a estrutura do banco, e o que o liga aos carros "isentos"? Responda A, B, C ou D.',
      opcoes: {
        A: 'Cristina Barros, agente de trânsito, porque aplicou multas nesses carros.',
        B: 'Wellington Paiva (wpaiva), analista de TI. Rogério Paiva, dono do QRT4E21, tem o mesmo sobrenome.',
        C: 'Samara Queiroz, atendente, porque alterou a cidade de uma pessoa.',
        D: 'O usuário "sistema", por um erro automático.',
      },
      correta: 'B',
      porque: {
        A: 'Aplicar multa é o trabalho dela. O ALTER TABLE foi de wpaiva.',
        B: 'Isso. wpaiva = Wellington Paiva. Um dos carros isentos é do Rogério Paiva, e os outros dois levam multa no Recife, longe de onde os donos moram (Arcoverde e Salgueiro): placas clonadas.',
        C: 'O UPDATE dela (14:25) é um atendimento do plantão de fim de semana, à tarde. O ALTER foi às 23:31, por wpaiva.',
        D: 'O usuário sistema só rodou o pagamento de uma multa, no dia anterior.',
      },
      dicas: ['O log diz o usuário. A tabela funcionarios diz o nome.', 'wpaiva = ?', 'Resposta: B'],
      pista: 'Responsável: Wellington Paiva (wpaiva), analista de TI do Detran.',
      sucesso: `Wellington Paiva. Ele criou uma coluna para marcar três carros como "isentos".
Dois deles são placas clonadas rodando no Recife; o terceiro é do Rogério Paiva,
parente dele (mesmo sobrenome; a polícia confirmou depois que são irmãos).
O que ele fez com os DADOS (multas apagadas, dono trocado, procedimento trocado)
está no log, em comandos DML. A perícia do Detran segue com esse log; no próximo
caso você aprende a ler esse tipo de comando.`,
    },
  ];

  const EPILOGO = `
=================== RELATÓRIO FINAL - CASO 01 ===================

 Mandados expedidos:

  * WELLINGTON PAIVA (wpaiva), analista de TI do Detran - afastado
    e preso. Criou a coluna "isento" para proteger três carros
    de uma quadrilha de placas clonadas ligada ao irmão.

  * ROGÉRIO PAIVA - investigado. Dono do QRT4E21, o nome dele
    aparece ligado ao carro desde 2024 na planilha antiga.

 Recomendações da DRCC ao Detran:
   1. Quem altera a estrutura do banco (DDL) precisa de aprovação.
   2. A planilha antiga sai de uso: os dados vão para tabelas
      normalizadas, com telefones numa tabela própria.
   3. Apreensões passam a ser registradas na tabela que você criou.

 A perícia do Detran segue com o log: os comandos de DADOS que
 o Wellington rodou depois do ALTER (UPDATE, DELETE, INSERT).
 Ler esse tipo de comando é o que você aprende no Caso 02.

=================================================================
`;

  const INTRO = `Quinta-feira, 24 de setembro de 2026. Seu primeiro dia na DRCC.
O Detran do Vale do Mandacaru ligou: três carros com dezenas de multas
pararam de ser cobrados. As multas antigas sumiram e as novas aparecem
como pagas, sem ninguém ter pago.
Ninguém lá sabe explicar. Alguém mexeu no banco de dados.

Antes de caçar culpados, você vai aprender como um banco é projetado
e construído. É isso que vai permitir enxergar o que foi mexido.`;

  window.SQLGAME_CASOS = window.SQLGAME_CASOS || {};
  window.SQLGAME_CASOS['01'] = Object.assign(window.SQLGAME_CASOS['01'] || {}, {
    id: '01',
    titulo: 'Operação Borracha',
    curto: 'DETRAN',
    nivel: 'Modelo ER, DDL e normalização',
    disciplina: 'BD1',
    dificuldade: 1,
    sinopse: 'As multas de três carros sumiram do Detran, e as novas aparecem como pagas. Alguém mexeu na estrutura do banco. Aprenda como um banco é projetado (modelo ER), construído (DDL) e organizado (normalização), e descubra o que foi alterado.',
    assuntos: ['Tabelas', 'Modelo ER', 'Cardinalidade', 'Chave primária', 'Chave estrangeira', 'CREATE TABLE', 'ALTER TABLE', 'DROP', 'Normalização (1FN, 2FN, 3FN)'],
    manchete: 'DETRAN: MULTAS DE TRÊS CARROS SOMEM DO SISTEMA',
    chefe: 'DELEGADA IARA',
    intro: INTRO,
    capitulos: CAPITULOS,
    missoes: MISSOES,
    epilogo: EPILOGO,
    perfil: null,
  });
})();
