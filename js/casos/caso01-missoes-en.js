// Case 01 missions (English version) — "Operation Rubber" (Detran of Vale do Mandacaru).
// First case of the track: ER model, DDL and normalization. Almost no SELECT:
// the player only uses SELECT * to "open" a table. Real queries and
// data changes (DML) come in Case 02.
//
// Mission types used here:
//   'sql'     (default) checked by the result, like in the other cases
//   'escolha' multiple choice (A, B, C, D)
//   lab: true the player writes DDL on a COPY of the database; `verificar({ run, orig })`
//             looks at the resulting structure. `labSetup` runs first, on the copy.
(function () {
  'use strict';

  const ok = { ok: true };
  const nao = (motivo) => ({ ok: false, motivo });
  const colunas = (run, t) => run(`PRAGMA table_info('${t}')`).values.map((r) => ({ nome: r[1], tipo: r[2], notnull: r[3], pk: r[5] }));
  const fks = (run, t) => run(`PRAGMA foreign_key_list('${t}')`).values.map((r) => ({ tabela: r[2], de: r[3], para: r[4] }));

  const DIAGRAMA_SEM_CARD = `
   ┌────────────┐           ┌────────────┐           ┌────────────┐
   │  PESSOA    │   owns    │  VEICULO   │   gets    │   MULTA    │
   │ id         │───────────│ id         │───────────│ id         │
   │ nome       │           │ placa      │           │ data       │
   │ cidade     │           │ modelo     │           │ infracao   │
   └────────────┘           │ cor        │           │ valor      │
                            └────────────┘           └────────────┘`;

  const DIAGRAMA_COMPLETO = `
   ┌────────────┐ 1       N ┌────────────────┐ 1       N ┌────────────────┐
   │  PESSOA    │───────────│  VEICULO       │───────────│   MULTA        │
   │ id    (PK) │   owns    │ id        (PK) │   gets    │ id        (PK) │
   │ nome       │           │ placa          │           │ data           │
   │ cidade     │           │ modelo         │           │ infracao       │
   └────────────┘           │ pessoa_id (FK) │           │ valor          │
                            └────────────────┘           │ veiculo_id(FK) │
                                                         └────────────────┘`;

  const CAPITULOS = [
    { n: 1, titulo: 'First day at the DRCC', patente: 'Recruit' },
    { n: 2, titulo: 'The Detran model', patente: 'Agent' },
    { n: 3, titulo: 'The structure was tampered with', patente: 'Investigator' },
    { n: 4, titulo: 'In the lab', patente: 'Senior Investigator' },
    { n: 5, titulo: 'The old spreadsheet', patente: 'Inspector' },
    { n: 6, titulo: 'Who did it?', patente: 'Chief Inspector' },
  ];

  const MISSOES = [
    // ---------------- CHAPTER 1 ----------------
    {
      cap: 1, titulo: 'Opening a table', conceito: 'SELECT *',
      briefing: `Welcome to the DRCC, the Cybercrime Division.
I'm Chief Inspector Iara Coutinho. Your first case: the Detran (state vehicle
registry) of Vale do Mandacaru thinks someone tampered with their database.
Before you investigate, you need to know how a database is organized.
In a relational database, data lives in TABLES. To open a whole table
and see what's inside, use:  SELECT * FROM table_name
(Smarter questions come in the next case. For now, just open it.)`,
      tarefa: 'Open the table veiculos (vehicles).',
      resposta: 'SELECT * FROM veiculos',
      dicas: [
        'Type exactly the command from the example, swapping in the table name.',
        'SELECT * FROM <table>',
        'SELECT * FROM veiculos',
      ],
      pista: 'The Detran has 16 registered vehicles. Type TABLES to see the other tables.',
      sucesso: `That's a table: each row is a vehicle, each column is a piece of information about it.
Tip: type TABLES to see all the Detran tables.`,
    },
    {
      cap: 1, tipo: 'escolha', titulo: 'Rows and columns', conceito: 'Tabelas',
      briefing: `Before moving on, let's agree on the vocabulary.`,
      tarefa: 'In the table veiculos, what is a ROW and what is a COLUMN? Answer A, B, C or D.',
      opcoes: {
        A: 'A row is a characteristic (plate, color...); a column is a vehicle.',
        B: 'A row is a vehicle; a column is a characteristic every vehicle has (plate, color...).',
        C: 'Row and column are the same thing, only the direction changes.',
        D: 'Each row is a different table.',
      },
      correta: 'B',
      porque: {
        A: "It's the other way around: each vehicle takes a whole row.",
        B: 'Right. Row = one record (one vehicle). Column = one attribute, with the same type of data in every row.',
        C: 'No: rows are the records, columns are the attributes. They play different roles.',
        D: 'A table has many rows. Each row is one record of that table.',
      },
      dicas: ['Look at the table you opened: how many vehicles are in each row?', 'One row = one vehicle.', 'Answer: B'],
      pista: null,
      sucesso: `Exactly. Rows are records, columns are attributes. Chapter 1 complete.`,
    },

    // ---------------- CHAPTER 2: ER model ----------------
    {
      cap: 2, tipo: 'escolha', titulo: 'Entities and attributes', conceito: 'Modelo ER',
      briefing: `Before creating tables, whoever designs a database draws an ENTITY-
RELATIONSHIP (ER) MODEL. This is the simplified Detran model
(pessoas = people, veiculos = vehicles, multas = fines):
${DIAGRAMA_SEM_CARD}

PESSOA, VEICULO and MULTA are ENTITIES: real-world things the Detran
keeps information about. "owns" and "gets" are RELATIONSHIPS.`,
      tarefa: "In the model, what is 'placa' (plate)? Answer A, B, C or D.",
      opcoes: {
        A: 'An entity.',
        B: 'A relationship between PESSOA and VEICULO.',
        C: 'An attribute of the entity VEICULO.',
        D: 'A table.',
      },
      correta: 'C',
      porque: {
        A: 'An entity is a "thing" with several pieces of data of its own (person, vehicle, fine). A plate is one piece of data about a vehicle.',
        B: "A relationship links entities (owns, gets). A plate doesn't link anything.",
        C: 'Right. Attributes are the characteristics of an entity. Plate, model and color describe a vehicle.',
        D: 'In the database, each entity usually becomes a table, and each attribute a column. The plate becomes a column.',
      },
      dicas: ['What does the plate describe?', 'Entity = thing; attribute = characteristic of the thing.', 'Answer: C'],
      pista: 'In the ER model: entities become tables, attributes become columns.',
      sucesso: `Right. An entity becomes a table, an attribute becomes a column. That simple.`,
    },
    {
      cap: 2, tipo: 'escolha', titulo: 'Primary key', conceito: 'Chave primária',
      briefing: `Type  DESCRIBE veiculos  and look at the id column: it is marked as the PRIMARY KEY.`,
      tarefa: 'What is the primary key (PK) for? Answer A, B, C or D.',
      opcoes: {
        A: 'To identify each row uniquely: two vehicles never have the same id.',
        B: "To store the table's password.",
        C: 'To sort the table alphabetically.',
        D: 'To connect the table to the internet.',
      },
      correta: 'A',
      porque: {
        A: "Right. A PK doesn't repeat and is never empty, so it points to exactly ONE row.",
        B: "Key here has nothing to do with passwords. It's a column that identifies the row.",
        C: "Sorting is something else (you'll see ORDER BY in the next case).",
        D: "It has nothing to do with networks. It's a concept of the database itself.",
      },
      dicas: ["Think of a person's ID card number.", 'Can the PK value repeat?', 'Answer: A'],
      pista: 'Primary key (PK): identifies each row; it does not repeat and is never empty.',
      sucesso: `Exactly. The PK is the row's "ID number". And the plate? It is also unique: notice the UNIQUE.`,
    },
    {
      cap: 2, tipo: 'escolha', titulo: 'Cardinality', conceito: 'Cardinalidade',
      briefing: `Go back to the model. Detran rules:
  - a person can own SEVERAL vehicles;
  - each vehicle has ONE owner at a time.`,
      tarefa: 'What is the cardinality of the relationship PESSOA owns VEICULO? Answer A, B, C or D.',
      opcoes: {
        A: '1:1 (one to one)',
        B: '1:N (one to many): one person, many vehicles',
        C: 'N:N (many to many)',
        D: 'N:1 on the person side: many people for one vehicle',
      },
      correta: 'B',
      porque: {
        A: "It would be 1:1 if each person could own only one vehicle. That's not the case.",
        B: 'Right. The 1 goes on the person side, the N goes on the vehicle side.',
        C: 'It would be N:N if a vehicle had several owners AT THE SAME TIME. Here it is one owner at a time.',
        D: "It's inverted: it is one person for several vehicles.",
      },
      dicas: ['How many owners does a vehicle have at a time? And how many vehicles can a person have?', 'One owner, several vehicles.', 'Answer: B'],
      pista: 'PESSOA 1:N VEICULO; VEICULO 1:N MULTA.',
      sucesso: `Right. And VEICULO gets MULTA is also 1:N: one car, many fines.
${DIAGRAMA_COMPLETO}`,
    },
    {
      cap: 2, tipo: 'escolha', titulo: 'Where the foreign key goes', conceito: 'Chave estrangeira',
      briefing: `In the full diagram you see (FK): FOREIGN KEY. It is a column that stores the PK
of ANOTHER table, to link the two. In a 1:N relationship, it goes on one side only.
Type  DESCRIBE veiculos  and check.`,
      tarefa: 'In the relationship PESSOA 1:N VEICULO, where does the foreign key go? Answer A, B, C or D.',
      opcoes: {
        A: 'In pessoas, in a column veiculo_id.',
        B: 'In veiculos, in a column pessoa_id that stores the id of the person.',
        C: 'In both tables at the same time.',
        D: 'In a new table, just for this.',
      },
      correta: 'B',
      porque: {
        A: 'It would not fit in pessoas: a person with 3 cars would need 3 veiculo_id columns. That is why the FK goes on the N side.',
        B: 'Right. The FK goes on the N side: each vehicle says who the owner is (pessoa_id → pessoas.id).',
        C: 'One is enough, and two would create repeated information that can become contradictory.',
        D: 'A new table is only needed in N:N relationships. This one is 1:N.',
      },
      dicas: ['The FK goes on the "many" (N) side.', 'Which one has many: person or vehicle?', 'Answer: B'],
      pista: 'In 1:N, the foreign key (FK) goes on the N side. E.g. veiculos.pessoa_id → pessoas.id.',
      sucesso: `Golden rule: in 1:N, the FK lives on the N side. That is why multas has veiculo_id.`,
    },
    {
      cap: 2, tipo: 'escolha', titulo: 'Many to many', conceito: 'Relação N:N',
      briefing: `Over the years, a vehicle goes through SEVERAL owners, and a person may have had
SEVERAL vehicles. Looking at the history, PESSOA and VEICULO become N:N.
Type  DESCRIBE transferencias  to see how the Detran solved this (transferencias = transfers).`,
      tarefa: 'How does a relational database store an N:N relationship? Answer A, B, C or D.',
      opcoes: {
        A: 'By putting several FKs separated by commas in a single column.',
        B: 'By creating columns dono1_id, dono2_id, dono3_id... in veiculos.',
        C: 'With an intermediate (associative) table, like transferencias, that has an FK to both.',
        D: "It can't: relational databases don't store N:N.",
      },
      correta: 'C',
      porque: {
        A: 'A list in one cell breaks the rules of the relational model (you will see this in normalization).',
        B: 'And the car that has 4 owners? There will always be too many or too few columns.',
        C: 'Right. The N:N becomes two 1:N with a table in the middle. Each row of transferencias links one person to one vehicle.',
        D: 'It can: with an associative table.',
      },
      dicas: ['Remember: in 1:N the FK goes on the N side. And if both sides are N?', 'A table in the middle, with FKs to both.', 'Answer: C'],
      pista: 'N:N becomes an associative table with FKs to both sides (e.g. transferencias).',
      sucesso: `Right. Here is how it looks:

   ┌────────┐ 1    N ┌────────────────────────┐ N    1 ┌─────────┐
   │ PESSOA │────────│  TRANSFERENCIA         │────────│ VEICULO │
   └────────┘        │ pessoa_origem_id  (FK) │        └─────────┘
                     │ pessoa_destino_id (FK) │
                     │ veiculo_id        (FK) │
                     │ data                   │
                     └────────────────────────┘`,
    },
    {
      cap: 2, tipo: 'escolha', titulo: 'You draw it', conceito: 'Modelo ER',
      briefing: `The Detran also wants to record WHO issued each fine. Rules:
  - an employee (traffic agent) issues MANY fines;
  - each fine is issued by ONE employee.
The agents are already in the table funcionarios (employees).`,
      tarefa: 'Which diagram represents this, and where does the FK go? Answer A, B, C or D.',
      opcoes: {
        A: 'FUNCIONARIO 1 ──issues── N MULTA, with funcionario_id (FK) in multas',
        B: 'FUNCIONARIO N ──issues── N MULTA, with associative table funcionario_multa',
        C: 'FUNCIONARIO 1 ──issues── 1 MULTA, with multa_id (FK) in funcionarios',
        D: 'FUNCIONARIO 1 ──issues── N MULTA, with multa_id (FK) in funcionarios',
      },
      correta: 'A',
      porque: {
        A: 'Right. 1:N, and the FK goes on the N side (multas.funcionario_id).',
        B: 'Each fine has only ONE employee, so it is not N:N.',
        C: 'An employee issues many fines, not one.',
        D: 'The cardinality is right, but the FK is on the wrong side: it goes on the N side.',
      },
      dicas: ['Cardinality first, then the FK rule.', "It's 1:N. And the FK goes on the side...", 'Answer: A'],
      pista: null,
      sucesso: `Perfect: you just did some modeling. Chapter 2 complete.
Now let's see how this model becomes code: DDL.`,
    },

    // ---------------- CHAPTER 3: DDL (reading) ----------------
    {
      cap: 3, titulo: 'The catalog', conceito: 'DDL',
      briefing: `The model becomes tables through DDL (Data Definition Language) commands, like
CREATE TABLE. The database keeps the text of these commands in a catalog:
in SQLite, the table sqlite_master, with the columns name and sql.`,
      tarefa: 'Show the columns name and sql of the table sqlite_master.',
      resposta: 'SELECT name, sql FROM sqlite_master',
      dicas: [
        'Instead of *, write the names of the two columns separated by a comma.',
        'SELECT name, sql FROM ...',
        'SELECT name, sql FROM sqlite_master',
      ],
      pista: 'sqlite_master stores the CREATE TABLE of every table.',
      sucesso: `There are the CREATE TABLE statements of all the tables. Compare the one for
veiculos with the one for backup_veiculos carefully (the backup is from Sep 20, 6 p.m.).`,
    },
    {
      cap: 3, tipo: 'escolha', titulo: 'Before and after', conceito: 'ALTER TABLE',
      briefing: `backup_veiculos was copied late afternoon on Sep 20. The table veiculos is today's.
Compare the two definitions in the previous result (or DESCRIBE veiculos and
DESCRIBE backup_veiculos). Notice how the CREATE TABLE of veiculos ends.`,
      tarefa: 'Which DDL command explains the difference? Answer A, B, C or D.',
      opcoes: {
        A: 'CREATE TABLE veiculos (...), creating the table again.',
        B: 'ALTER TABLE veiculos ADD COLUMN isento INTEGER DEFAULT 0',
        C: 'DROP TABLE veiculos',
        D: 'None: the two are the same.',
      },
      correta: 'B',
      porque: {
        A: 'Recreating the table would wipe the data. And the new column shows up "hanging" at the end, which is the mark of an ALTER.',
        B: 'Right. Someone ADDED the column isento after the backup. Does an "exempt" car not get fined?',
        C: 'If it were a DROP, the table would not even exist anymore.',
        D: 'Look again: veiculos has one more column.',
      },
      dicas: ["Which column exists in veiculos and doesn't exist in backup_veiculos?", 'Adding a column to a table that already exists is ALTER TABLE.', 'Answer: B'],
      pista: 'After Sep 20 at 6 p.m., someone ran ALTER TABLE veiculos ADD COLUMN isento.',
      sucesso: `We found the first trace: an "isento" (exempt) column that did not exist before. Three cars
have isento = 1. Who created this, and why? Keep the question in mind.`,
    },
    {
      cap: 3, tipo: 'escolha', titulo: 'Reading a CREATE TABLE', conceito: 'CREATE TABLE',
      briefing: `Excerpt from the CREATE TABLE of veiculos:

    CREATE TABLE veiculos (
      id INTEGER PRIMARY KEY,
      placa TEXT UNIQUE,
      ...
      pessoa_id INTEGER REFERENCES pessoas(id)
    )`,
      tarefa: 'What does  pessoa_id INTEGER REFERENCES pessoas(id)  mean? Answer A, B, C or D.',
      opcoes: {
        A: 'pessoa_id is an integer that points to the id of a person: it is the foreign key.',
        B: 'pessoa_id is the primary key of veiculos.',
        C: "pessoa_id automatically copies the person's name.",
        D: 'pessoa_id cannot repeat.',
      },
      correta: 'A',
      porque: {
        A: 'Right. INTEGER is the type; REFERENCES pessoas(id) declares the FK, the arrow of the ER diagram.',
        B: 'The PK is id (PRIMARY KEY). pessoa_id is an FK.',
        C: 'The FK stores only the id. The name stays in the table pessoas: no repeated data.',
        D: 'The one that does not repeat is the plate (UNIQUE). A person can have several cars, so pessoa_id repeats.',
      },
      dicas: ['REFERENCES = refers to.', "It's the arrow (FK) of the diagram.", 'Answer: A'],
      pista: 'PRIMARY KEY, UNIQUE and REFERENCES are declared in the CREATE TABLE.',
      sucesso: `Exactly. Everything you drew in the ER shows up in the CREATE TABLE: PK, FK and types.`,
    },
    {
      cap: 3, tipo: 'escolha', titulo: 'DDL or DML?', conceito: 'DDL',
      briefing: `SQL commands are split into two big groups:
  - DDL changes the STRUCTURE (the tables, the columns);
  - DML changes the DATA (the rows).`,
      tarefa: 'Which list has ONLY DDL commands? Answer A, B, C or D.',
      opcoes: {
        A: 'SELECT, INSERT, UPDATE',
        B: 'CREATE TABLE, ALTER TABLE, DROP TABLE',
        C: 'CREATE TABLE, INSERT, DELETE',
        D: 'UPDATE, ALTER TABLE, SELECT',
      },
      correta: 'B',
      porque: {
        A: 'Those are DML: they query and change data. They are the topic of Case 02.',
        B: 'Right. Creating, altering and dropping TABLES is DDL.',
        C: 'CREATE TABLE is DDL, but INSERT and DELETE work on rows: DML.',
        D: 'Only ALTER TABLE is DDL there.',
      },
      dicas: ['DDL is about TABLE.', 'Look for the list where every command ends with TABLE.', 'Answer: B'],
      pista: 'DDL: CREATE / ALTER / DROP (structure). DML: SELECT / INSERT / UPDATE / DELETE (data).',
      sucesso: `Right. Chapter 3 complete. Now you will WRITE DDL.`,
    },

    // ---------------- CHAPTER 4: DDL (writing, in the lab) ----------------
    {
      cap: 4, lab: true, titulo: 'Creating a table', conceito: 'CREATE TABLE',
      briefing: `The precinct wants to record vehicle SEIZURES inside the Detran database.
You will work in the LAB: a copy of the database where creating and altering is allowed.
Made a mistake? Type RESET to put the copy back to the original.`,
      tarefa: 'Create the table apreensoes (seizures) with: id (integer, primary key), veiculo_id (integer, FK to veiculos.id), data (text, the date) and motivo (text, the reason).',
      exemplo: 'CREATE TABLE apreensoes (id INTEGER PRIMARY KEY, veiculo_id INTEGER REFERENCES veiculos(id), data TEXT, motivo TEXT)',
      verificar: ({ run }) => {
        const cols = colunas(run, 'apreensoes');
        if (!cols.length) return nao('The table apreensoes does not exist yet.');
        const nomes = cols.map((c) => c.nome);
        const falta = ['id', 'veiculo_id', 'data', 'motivo'].filter((n) => !nomes.includes(n));
        if (falta.length) return nao('Missing columns: ' + falta.join(', ') + '. Type RESET and create it again (or use ALTER TABLE).');
        if (!cols.find((c) => c.nome === 'id').pk) return nao('The column id must be PRIMARY KEY. RESET and try again.');
        if (!fks(run, 'apreensoes').some((f) => f.de === 'veiculo_id' && f.tabela === 'veiculos')) {
          return nao('veiculo_id must be a foreign key: veiculo_id INTEGER REFERENCES veiculos(id). RESET and try again.');
        }
        return ok;
      },
      dicas: [
        'CREATE TABLE name (column type, column type, ...)',
        'id INTEGER PRIMARY KEY, veiculo_id INTEGER REFERENCES veiculos(id), ...',
        'CREATE TABLE apreensoes (id INTEGER PRIMARY KEY, veiculo_id INTEGER REFERENCES veiculos(id), data TEXT, motivo TEXT)',
      ],
      pista: 'You created your first table, with PK and FK.',
      sucesso: `Created, with PK and FK. Type DESCRIBE apreensoes to admire your work.`,
    },
    {
      cap: 4, lab: true, titulo: 'Adding a column', conceito: 'ALTER TABLE',
      labSetup: 'CREATE TABLE apreensoes (id INTEGER PRIMARY KEY, veiculo_id INTEGER REFERENCES veiculos(id), data TEXT, motivo TEXT)',
      briefing: `They forgot one detail: the seizure must also say WHICH employee made it.
The table apreensoes already exists here in the lab. Don't drop it: alter it.`,
      tarefa: 'Add to apreensoes the column funcionario_id (integer), as an FK to funcionarios.id.',
      exemplo: 'ALTER TABLE apreensoes ADD COLUMN funcionario_id INTEGER REFERENCES funcionarios(id)',
      verificar: ({ run }) => {
        const cols = colunas(run, 'apreensoes');
        if (!cols.length) return nao('The table apreensoes is gone! Type RESET.');
        if (!cols.some((c) => c.nome === 'funcionario_id')) return nao('The column funcionario_id does not exist yet.');
        if (!fks(run, 'apreensoes').some((f) => f.de === 'funcionario_id' && f.tabela === 'funcionarios')) {
          return nao('funcionario_id must point to funcionarios: ... REFERENCES funcionarios(id). RESET and try again.');
        }
        return ok;
      },
      dicas: [
        'It is the same command the suspect used on veiculos.',
        'ALTER TABLE table ADD COLUMN column type REFERENCES other(id)',
        'ALTER TABLE apreensoes ADD COLUMN funcionario_id INTEGER REFERENCES funcionarios(id)',
      ],
      pista: null,
      sucesso: `Done, without losing anything that already existed. That is why ALTER and not another CREATE.`,
    },
    {
      cap: 4, lab: true, titulo: 'Undoing the change', conceito: 'ALTER TABLE',
      briefing: `In the lab, undo what the suspect did to veiculos: remove the column isento.`,
      tarefa: 'Remove the column isento from the table veiculos.',
      exemplo: 'ALTER TABLE veiculos DROP COLUMN isento',
      verificar: ({ run }) => {
        const cols = colunas(run, 'veiculos');
        if (!cols.length) return nao('The whole table veiculos is gone! Did you use DROP TABLE? Type RESET: it is only the column.');
        if (cols.some((c) => c.nome === 'isento')) return nao('The column isento is still there.');
        if (cols.length !== 6) return nao('Some other column changed. Type RESET and try again.');
        return ok;
      },
      dicas: [
        'It is also an ALTER TABLE, but with DROP COLUMN.',
        'ALTER TABLE veiculos DROP COLUMN ...',
        'ALTER TABLE veiculos DROP COLUMN isento',
      ],
      pista: null,
      sucesso: `Column removed, and the 16 vehicles are still there. Notice: DROP COLUMN, not DROP TABLE.`,
    },
    {
      cap: 4, tipo: 'escolha', titulo: 'DROP or DELETE?', conceito: 'DDL',
      briefing: `Two commands beginners mix up (and that take systems down):

    DROP TABLE apreensoes;
    DELETE FROM apreensoes;`,
      tarefa: "What's the difference? Answer A, B, C or D.",
      opcoes: {
        A: 'None, they are synonyms.',
        B: 'DROP TABLE deletes the whole table (structure and data); DELETE deletes the rows and the table keeps existing, empty.',
        C: 'DROP deletes only the rows; DELETE deletes the table.',
        D: 'DELETE only works on empty tables.',
      },
      correta: 'B',
      porque: {
        A: 'No! One is DDL (structure), the other is DML (data).',
        B: 'Right. DROP is DDL: the table disappears. DELETE is DML: the rows disappear, the "shell" stays.',
        C: "It's inverted.",
        D: 'DELETE is exactly for removing rows from a table that has data.',
      },
      dicas: ['One is DDL and the other is DML.', 'DDL changes the structure.', 'Answer: B'],
      pista: 'DROP TABLE deletes the table; DELETE FROM deletes rows (the table stays).',
      sucesso: `Exactly. Chapter 4 complete. Now, the Detran's old spreadsheet.`,
    },

    // ---------------- CHAPTER 5: normalization ----------------
    {
      cap: 5, titulo: 'The old spreadsheet', conceito: 'Normalização',
      briefing: `Until 2025, the Detran kept everything in a single spreadsheet, which was imported into
the database as the table planilha_antiga (old spreadsheet). One row per fine, with the car
and owner data repeated in each one.`,
      tarefa: 'Open the table planilha_antiga.',
      resposta: 'SELECT * FROM planilha_antiga',
      dicas: ['Like the first mission.', 'SELECT * FROM ...', 'SELECT * FROM planilha_antiga'],
      pista: null,
      sucesso: `Notice how much is repeated: model, owner, phone numbers, city...
A table like this causes problems. Let's find each one.`,
    },
    {
      cap: 5, tipo: 'escolha', titulo: 'First normal form', conceito: 'Formas normais',
      briefing: `Look at the column telefones_dono (owner phone numbers). In some rows you see, for example:
'87 99901-1111, 87 98802-2222'`,
      tarefa: 'Which rule does this column break? Answer A, B, C or D.',
      opcoes: {
        A: '1NF: each cell must hold a single (atomic) value, not a list.',
        B: '3NF: the phone number depends on the city.',
        C: 'None: storing several phone numbers together saves space.',
        D: 'The primary key rule.',
      },
      correta: 'A',
      porque: {
        A: 'Right. With a list in the cell, you cannot even search for a phone number properly. 1NF asks for atomic values.',
        B: 'The problem here is more basic: there are TWO values in one cell.',
        C: 'And how would you find who has the phone number 87 98802-2222? Or change only one of them?',
        D: 'The PK (row) exists. The problem is the content of the cell.',
      },
      dicas: ['How many values fit in a cell?', 'Atomic = a single value.', 'Answer: A'],
      pista: '1NF: atomic values. Phone numbers become their own table (one phone number per row).',
      sucesso: `Exactly. The fix is a phone table, one number per row. You will create it shortly.`,
    },
    {
      cap: 5, tipo: 'escolha', titulo: 'The anomaly', conceito: 'Normalização',
      briefing: `Now look at rows 3 and 4 of the spreadsheet. Same plate (QRT4E21), same month
(July 2024)... and DIFFERENT OWNERS: Luciana Mota and Rogério Paiva.`,
      tarefa: 'Which problem of the non-normalized table does this show? Answer A, B, C or D.',
      opcoes: {
        A: 'None: the car may have been sold in the middle of the month.',
        B: 'Update anomaly: the owner is repeated in several rows, and one of them was changed without the others.',
        C: 'Insertion anomaly: you cannot register a car that has no fine.',
        D: 'Typo in the plate.',
      },
      correta: 'B',
      porque: {
        A: 'If it were a sale, it would be in transferencias. There, Rogério only buys the car in 2026; in 2024 the owner was Luciana.',
        B: 'Right. When the same fact (who the owner is) is repeated, just ONE row diverging is enough for the database to contradict itself. And which of the two is right? The spreadsheet cannot say.',
        C: 'That anomaly exists in this spreadsheet too, but it is not what rows 3 and 4 show.',
        D: 'The plate is right in both. What differs is the owner.',
      },
      dicas: ['The same fact appears in several rows. What happens if only one is changed?', 'Updating one copy and forgetting the others.', 'Answer: B'],
      pista: 'Contradictory spreadsheet: row 4 links ROGÉRIO PAIVA to QRT4E21 already in 2024, two years before the official purchase (2026).',
      sucesso: `And the name Rogério Paiva shows up linked to the car two years before he bought it.
Maybe Luciana was the owner only on paper. Take note. In a normalized table the owner lives
in ONE place only, and the contradiction would show up right away.`,
    },
    {
      cap: 5, tipo: 'escolha', titulo: 'Second and third normal forms', conceito: 'Formas normais',
      briefing: `Each row of the spreadsheet is a FINE. But model and owner do not depend on the fine:
they depend only on the PLATE. And cidade_dono (owner's city) depends on the owner, not on the plate.`,
      tarefa: 'What does normalization (2NF/3NF) tell you to do? Answer A, B, C or D.',
      opcoes: {
        A: 'Nothing: just be careful when typing.',
        B: 'Put everything into an even bigger table.',
        C: 'Split into tables by subject: what depends on the plate goes to veiculos, what depends on the owner goes to pessoas, and multas keeps only what belongs to the fine, plus the FKs.',
        D: 'Delete the repeated columns and lose the data.',
      },
      correta: 'C',
      porque: {
        A: 'Care does not scale. The structure has to prevent the contradiction.',
        B: "It's the opposite: the more stuff together, the more repetition.",
        C: 'Right. Each fact in one place only, linked by keys. It is exactly the ER model from chapter 2.',
        D: 'Nothing is lost: the data moves to other tables and is linked by FKs.',
      },
      dicas: ['Each piece of data must depend on the key of the table it is in.', 'Split by subject and link with FKs.', 'Answer: C'],
      pista: '2NF/3NF: each column depends only on the key of its table. Split by subject and link with FKs.',
      sucesso: `Notice: the normalized spreadsheet becomes exactly the tables pessoas, veiculos and multas.
The ER model and normalization get to the same place.`,
    },
    {
      cap: 5, lab: true, titulo: 'Fixing the phone numbers', conceito: 'CREATE TABLE',
      briefing: `Time to fix 1NF. In the lab, create a table telefones (phone numbers) with one phone number
per row. The primary key is COMPOSITE: the same person cannot have the same
phone number twice, but can have several phone numbers.
Composite PK syntax:  PRIMARY KEY (column1, column2)  at the end of the list.`,
      tarefa: 'Create telefones with pessoa_id (integer, FK to pessoas.id), telefone (text, NOT NULL) and PRIMARY KEY (pessoa_id, telefone).',
      exemplo: 'CREATE TABLE telefones (pessoa_id INTEGER REFERENCES pessoas(id), telefone TEXT NOT NULL, PRIMARY KEY (pessoa_id, telefone))',
      verificar: ({ run }) => {
        const cols = colunas(run, 'telefones');
        if (!cols.length) return nao('The table telefones does not exist yet.');
        const p = cols.find((c) => c.nome === 'pessoa_id');
        const t = cols.find((c) => c.nome === 'telefone');
        if (!p || !t) return nao('It needs the columns pessoa_id and telefone. RESET and try again.');
        if (!p.pk || !t.pk) return nao('The PK must be composite: PRIMARY KEY (pessoa_id, telefone). RESET and try again.');
        if (!fks(run, 'telefones').some((f) => f.de === 'pessoa_id' && f.tabela === 'pessoas')) return nao('pessoa_id needs REFERENCES pessoas(id).');
        if (!t.notnull) return nao('telefone must be NOT NULL.');
        return ok;
      },
      dicas: [
        'Two columns, and at the end the composite PK in parentheses.',
        'CREATE TABLE telefones (pessoa_id INTEGER REFERENCES pessoas(id), telefone TEXT NOT NULL, PRIMARY KEY (...))',
        'CREATE TABLE telefones (pessoa_id INTEGER REFERENCES pessoas(id), telefone TEXT NOT NULL, PRIMARY KEY (pessoa_id, telefone))',
      ],
      pista: 'Table telefones created: 1NF solved, with a composite primary key.',
      sucesso: `Now each phone number is a row. Finding, changing or deleting one of them is easy.`,
    },
    {
      cap: 5, tipo: 'escolha', titulo: 'The normalized design', conceito: 'Normalização',
      briefing: `Putting it all together: what should the old spreadsheet have become?`,
      tarefa: 'Which design is normalized? Answer A, B, C or D.',
      opcoes: {
        A: 'planilha(placa, modelo, dono, telefones, cidade, multa, valor)',
        B: 'veiculos(placa, modelo, dono, telefone1, telefone2) and multas(placa, modelo, dono, data, valor)',
        C: 'pessoas(id, nome, cidade), telefones(pessoa_id, telefone), veiculos(id, placa, modelo, pessoa_id) and multas(id, veiculo_id, data, infracao, valor)',
        D: 'One table per fine.',
      },
      correta: 'C',
      porque: {
        A: 'It is the spreadsheet itself: it repeats everything and has a list of phone numbers.',
        B: 'Telefone1/telefone2 is the same list in disguise, and multas repeats model and owner.',
        C: 'Right. Each fact in one place, no lists, everything linked by FKs. It is the ER model from chapter 2 plus the phone table.',
        D: 'A table is for a TYPE of thing, not for each thing.',
      },
      dicas: ['Look for the option with no lists and no repetition.', 'Each entity with its own table and FKs linking them.', 'Answer: C'],
      pista: null,
      sucesso: `Right. Chapter 5 complete. What's left is finding out who tampered with the database.`,
    },

    // ---------------- CHAPTER 6: outcome ----------------
    {
      cap: 6, titulo: 'The command log', conceito: 'SELECT *',
      briefing: `The Detran database records the commands that were run in log_comandos (command log).
Open the table and look for the ALTER TABLE.`,
      tarefa: 'Open the table log_comandos.',
      resposta: 'SELECT * FROM log_comandos',
      dicas: ['Like before.', 'SELECT * FROM ...', 'SELECT * FROM log_comandos'],
      pista: 'On Sep 20 at 11:31 p.m., the user wpaiva ran the ALTER TABLE. And right after, several other commands.',
      sucesso: `Sep 20, 11:31 p.m.: user wpaiva, ALTER TABLE veiculos ADD COLUMN isento.
And after it come UPDATE, DELETE, INSERT and a swapped procedure (quitar_multa).
Notice: after that, every new fine on those cars is "paid" by the user sistema.
Reading data commands (DML) is the topic of the next case. For now, who is wpaiva?
Open the table funcionarios.`,
    },
    {
      cap: 6, tipo: 'escolha', titulo: 'Who did it?', conceito: 'Chave estrangeira',
      briefing: `Open the table funcionarios (SELECT * FROM funcionarios) and cross-check it with what you
gathered in the dossier (clues).`,
      tarefa: 'Who changed the structure of the database, and what links them to the "exempt" cars? Answer A, B, C or D.',
      opcoes: {
        A: 'Cristina Barros, traffic agent, because she issued fines to those cars.',
        B: 'Wellington Paiva (wpaiva), IT analyst. Rogério Paiva, owner of QRT4E21, has the same last name.',
        C: 'Samara Queiroz, clerk, because she changed a person\'s city.',
        D: 'The user "sistema", because of an automatic error.',
      },
      correta: 'B',
      porque: {
        A: 'Issuing fines is her job. The ALTER TABLE was by wpaiva.',
        B: 'Right. wpaiva = Wellington Paiva. One of the exempt cars belongs to Rogério Paiva, and the other two get fined in Recife, far from where the owners live (Arcoverde and Salgueiro): cloned plates.',
        C: 'Her UPDATE (2:25 p.m.) is a service request from the weekend shift, in the afternoon. The ALTER was at 11:31 p.m., by wpaiva.',
        D: 'The user sistema only ran the payment of one fine, the day before.',
      },
      dicas: ['The log gives the user. The table funcionarios gives the name.', 'wpaiva = ?', 'Answer: B'],
      pista: 'Responsible: Wellington Paiva (wpaiva), IT analyst at the Detran.',
      sucesso: `Wellington Paiva. He created a column to mark three cars as "exempt".
Two of them are cloned plates driving around Recife; the third belongs to Rogério Paiva,
his relative (same last name; the police later confirmed they are brothers).
What he did to the DATA (fines deleted, owner swapped, procedure swapped)
is in the log, in DML commands. The Detran forensics team continues with that log; in the next
case you learn to read that kind of command.`,
    },
  ];

  const EPILOGO = `
=================== FINAL REPORT - CASE 01 ===================

 Warrants issued:

  * WELLINGTON PAIVA (wpaiva), IT analyst at the Detran - removed
    from duty and arrested. He created the "isento" column to protect
    three cars of a cloned-plate ring tied to his brother.

  * ROGÉRIO PAIVA - under investigation. Owner of QRT4E21, his name
    appears linked to the car since 2024 in the old spreadsheet.

 DRCC recommendations to the Detran:
   1. Whoever changes the database structure (DDL) needs approval.
   2. The old spreadsheet goes out of use: the data moves to
      normalized tables, with phone numbers in their own table.
   3. Seizures are now recorded in the table you created.

 The Detran forensics team continues with the log: the DATA commands
 that Wellington ran after the ALTER (UPDATE, DELETE, INSERT).
 Reading that kind of command is what you learn in Case 02.

==============================================================
`;

  const INTRO = `Thursday, September 24, 2026. Your first day at the DRCC.
The Detran of Vale do Mandacaru called: three cars with dozens of fines
stopped being charged. The old fines vanished and the new ones show up
as paid, with nobody having paid them.
Nobody there can explain it. Someone tampered with the database.

Before hunting culprits, you will learn how a database is designed
and built. That is what will let you see what was tampered with.`;

  window.SQLGAME_CASOS_EN = window.SQLGAME_CASOS_EN || {};
  window.SQLGAME_CASOS_EN['01'] = {
    id: '01',
    titulo: 'Operation Rubber',
    curto: 'DETRAN',
    nivel: 'ER model, DDL and normalization',
    disciplina: 'DB1',
    dificuldade: 1,
    sinopse: 'The fines of three cars vanished from the Detran, and the new ones show up as paid. Someone tampered with the database structure. Learn how a database is designed (ER model), built (DDL) and organized (normalization), and find out what was changed.',
    assuntos: ['Tables', 'ER model', 'Cardinality', 'Primary key', 'Foreign key', 'CREATE TABLE', 'ALTER TABLE', 'DROP', 'Normalization (1NF, 2NF, 3NF)'],
    manchete: 'DETRAN: FINES OF THREE CARS VANISH FROM THE SYSTEM',
    chefe: 'CHIEF IARA',
    intro: INTRO,
    capitulos: CAPITULOS,
    missoes: MISSOES,
    epilogo: EPILOGO,
    perfil: null,
  };
})();
