// Case 03 missions (English) — "Double Pix" (CapivaraPay fintech). Database 2.
// Transactions, concurrency, constraints, triggers, views and permissions, indexes,
// window functions, recursive queries, functions and procedures, OLAP.
//
// Lab missions receive in verificar():
//   run(sql)     queries the lab copy                orig(sql)  queries the original database
//   sql, res, erro  the player's last command        hist       [{sql, tipo, erro}] of the mission
//   emTransacao  true if there is a BEGIN without COMMIT/ROLLBACK   procs   lab procedures
// Returning { ok: false, silencioso: true } does not count as an error (e.g. transaction in progress).
(function () {
  'use strict';

  const ok = { ok: true };
  const nao = (motivo) => ({ ok: false, motivo });
  const espera = (motivo) => ({ ok: false, motivo, silencioso: true });
  const um = (f, sql) => { const r = f(sql).values; return r.length ? r[0][0] : null; };
  const falha = (run, sql) => { try { run(sql); return false; } catch (e) { return true; } };
  // runs tests in a temporary area and undoes everything at the end
  const testando = (run, fn) => {
    run('SAVEPOINT verificacao');
    try { return fn(); } finally { run('ROLLBACK TO verificacao'); run('RELEASE verificacao'); }
  };
  const saldo = (f, id) => um(f, `SELECT saldo FROM contas WHERE id = ${id}`);
  const perto = (a, b) => Math.abs(a - b) < 0.001;
  const fezCall = (hist) => hist.some((h) => h.tipo === 'CALL' && !h.erro);

  const CAPITULOS = [
    { n: 1, titulo: 'Double the money', patente: 'Forensic Trainee' },
    { n: 2, titulo: 'All or nothing', patente: 'Forensic Analyst' },
    { n: 3, titulo: 'Two taps at once', patente: 'Forensic Analyst' },
    { n: 4, titulo: 'The database says no', patente: 'Senior Forensic Analyst' },
    { n: 5, titulo: 'The bank\'s snitch', patente: 'Senior Forensic Analyst' },
    { n: 6, titulo: 'What the judge may see', patente: 'Specialist' },
    { n: 7, titulo: 'The slow report', patente: 'Specialist' },
    { n: 8, titulo: 'The signature of the scam', patente: 'Senior Specialist' },
    { n: 9, titulo: 'Follow the money, again', patente: 'Senior Specialist' },
    { n: 10, titulo: 'Database routines', patente: 'Head of Forensics' },
    { n: 11, titulo: 'The cube and the ticket', patente: 'Head of Forensics' },
  ];

  const LINHA_DO_TEMPO = `
   time   REQUEST A (1st tap)              REQUEST B (2nd tap)
   ─────  ───────────────────────────────  ───────────────────────────────
    t1    reads balance of account 33 → 800
    t2                                     reads balance of account 33 → 800
    t3    800 ≥ 800? yes. Sends the Pix.
    t4                                     800 ≥ 800? yes. Sends the Pix.
    t5    writes balance = 800 - 800 = 0
    t6                                     writes balance = 800 - 800 = 0`;

  const MISSOES = [
    // ---------------- CHAPTER 1 ----------------
    {
      cap: 1, titulo: 'The complaint', conceito: 'WHERE',
      briefing: `Agent, CapivaraPay, a fintech from Porto Digital (Recife's tech hub), ran a partial
close for November and found R$ 39,600 missing from the vault. Nobody broke in: the access logs
are clean. Finance only noticed one odd thing about account 33.
The table pix (Pix payments, Brazil's instant payment system) has one row per payment.`,
      tarefa: 'Show every Pix that LEFT account 33 (column conta_origem_id, the source account).',
      resposta: 'SELECT * FROM pix WHERE conta_origem_id = 33',
      dicas: ['A simple filter, like in Case 02.', 'SELECT * FROM pix WHERE conta_origem_id = ...', 'SELECT * FROM pix WHERE conta_origem_id = 33'],
      pista: 'Account 33 sent two identical Pix in the same second (Sep 19) and again one second apart (Nov 7).',
      sucesso: `Look: on Sep 19, two Pix of R$ 800 in the SAME second, to the same account.
And on Nov 7, two of R$ 4,000, one second apart. But the account only had
R$ 800 in September. How did it pay R$ 1,600?`,
    },
    {
      cap: 1, titulo: 'How many pairs?', conceito: 'HAVING',
      briefing: `Let's see if this happens in other accounts. A suspicious pair is: same source
account, same amount and same moment.`,
      tarefa: 'Group the Pix by conta_origem_id, valor (amount) and momento (timestamp) and show the groups with more than one Pix: conta_origem_id, valor, momento and the count.',
      resposta: 'SELECT conta_origem_id, valor, momento, COUNT(*) FROM pix GROUP BY conta_origem_id, valor, momento HAVING COUNT(*) > 1',
      dicas: [
        'GROUP BY with three columns, and HAVING to filter the groups.',
        'SELECT conta_origem_id, valor, momento, COUNT(*) FROM pix GROUP BY ... HAVING COUNT(*) > 1',
        'SELECT conta_origem_id, valor, momento, COUNT(*) FROM pix GROUP BY conta_origem_id, valor, momento HAVING COUNT(*) > 1',
      ],
      pista: '8 pairs of identical Pix in the same second, all leaving accounts 31 to 37, all through the API.',
      sucesso: `Eight pairs, all leaving accounts opened in August (31 to 37). Keep that in mind: in
chapter 8 you will find out that this GROUP BY let some pairs slip through.`,
    },
    {
      cap: 1, tipo: 'escolha', titulo: 'Where is the bug?', conceito: 'Concorrência',
      briefing: `Fact: account 33 had R$ 800, paid two Pix of R$ 800, and its balance today is
R$ 0, not R$ -800. The access logs are clean.`,
      tarefa: 'What does this suggest? Answer A, B, C or D.',
      opcoes: {
        A: 'A hacker got in and changed the balance by hand.',
        B: 'The second Pix was reversed later.',
        C: 'The system read the balance twice BEFORE writing: both requests saw R$ 800 and each one wrote "800 - 800".',
        D: 'Rounding error.',
      },
      correta: 'C',
      porque: {
        A: 'The access logs are clean. And an intruder would not leave the balance at exactly zero.',
        B: 'Both Pix have status concluido (completed). The money left.',
        C: 'Right. Two requests at the same time, each one thinking it is the only one. This is a CONCURRENCY problem, not a break-in.',
        D: 'A difference of R$ 800 is not rounding.',
      },
      dicas: ['If the balance ended at 0 and not -800, the second debit "did not see" the first.', 'Both requests read the balance before either one wrote.', 'Answer: C'],
      pista: 'The scam exploits a concurrency flaw: two simultaneous Pix read the same balance.',
      sucesso: `Exactly. There was no break-in: someone found out that by sending two Pix at the same
time, the system pays both and debits only one. To understand and fix this, you
need transactions. Chapter 1 complete.`,
    },

    // ---------------- CHAPTER 2: transactions ----------------
    {
      cap: 2, tipo: 'escolha', titulo: 'ACID', conceito: 'Transações',
      briefing: `A TRANSACTION groups several commands into a single unit. Databases guarantee the
ACID properties: Atomicity, Consistency, Isolation and Durability.
Situation: the CapivaraPay server crashed in the middle of a transfer, after
taking R$ 200 out of account 12 and before putting it into account 13. The money vanished.`,
      tarefa: 'Which property was violated? Answer A, B, C or D.',
      opcoes: {
        A: 'Atomicity: the transfer had to happen completely or not at all.',
        B: 'Durability: the saved data had to survive the crash.',
        C: 'Isolation: another transaction saw the halfway state.',
        D: 'None: a server crash is not the database\'s problem.',
      },
      correta: 'A',
      porque: {
        A: 'Right. Atomicity is "all or nothing": half a transfer can never be saved.',
        B: 'Durability is about what was CONFIRMED (COMMIT) surviving crashes. Here the problem is the half-saved operation.',
        C: 'Nobody else read anything. The problem is that the operation was left half done.',
        D: 'That is exactly what a transactional database solves.',
      },
      dicas: ['The problem is that the operation was left half done.', 'All or nothing.', 'Answer: A'],
      pista: null,
      sucesso: `Right. With a transaction, the debit and the credit stay together: both, or neither.`,
    },
    {
      cap: 2, lab: true, titulo: 'Safe transfer', conceito: 'Transações',
      briefing: `In the lab, redo the transfer the right way: inside a transaction.
Commands go one at a time:
   BEGIN                 opens the transaction
   UPDATE ...            (as many as you need)
   COMMIT                confirms everything  (ROLLBACK undoes everything)
The table contas (accounts) has saldo (balance) for each account.`,
      tarefa: 'Transfer R$ 200 from account 12 to account 13 inside a transaction: BEGIN, the two UPDATEs and COMMIT.',
      exemplo: [
        'BEGIN',
        'UPDATE contas SET saldo = saldo - 200 WHERE id = 12',
        'UPDATE contas SET saldo = saldo + 200 WHERE id = 13',
        'COMMIT',
      ],
      verificar: ({ run, orig, hist, emTransacao }) => {
        if (emTransacao) return espera('(transaction open: when you finish, type COMMIT)');
        const d12 = saldo(run, 12) - saldo(orig, 12);
        const d13 = saldo(run, 13) - saldo(orig, 13);
        if (perto(d12, -200) && perto(d13, 0)) {
          return nao('Account 12 lost R$ 200 and account 13 has not received it yet. If the system crashed RIGHT NOW, the money would vanish. That is why transactions exist: RESET and start with BEGIN.');
        }
        if (!perto(d12, -200) || !perto(d13, 200)) {
          return nao(`Account 12 changed by ${d12} and account 13 changed by ${d13}. It should be -200 and +200. RESET and try again.`);
        }
        const outros = 'SELECT id, saldo FROM contas WHERE id NOT IN (12, 13) ORDER BY id';
        if (JSON.stringify(run(outros).values) !== JSON.stringify(orig(outros).values)) return nao('Other accounts changed too. Did you forget the WHERE? RESET.');
        const tipos = hist.filter((h) => !h.erro).map((h) => h.tipo);
        const b = tipos.lastIndexOf('BEGIN');
        const c = Math.max(tipos.lastIndexOf('COMMIT'), tipos.lastIndexOf('END'));
        if (b < 0 || c < b || tipos.slice(b + 1, c).filter((t) => t === 'UPDATE').length < 2) {
          return nao('The balances are right, but both UPDATEs must sit BETWEEN the BEGIN and the COMMIT. RESET and redo it.');
        }
        return ok;
      },
      dicas: [
        'First command: BEGIN. Last: COMMIT.',
        'In the middle: UPDATE contas SET saldo = saldo - 200 WHERE id = 12 (and the credit to 13).',
        'BEGIN  →  UPDATE contas SET saldo = saldo - 200 WHERE id = 12  →  UPDATE contas SET saldo = saldo + 200 WHERE id = 13  →  COMMIT',
      ],
      pista: null,
      sucesso: `Atomic transfer. If anything had failed between the two UPDATEs, a ROLLBACK
(or the crash itself) would have undone the debit.`,
    },
    {
      cap: 2, lab: true, titulo: 'Undo it!', conceito: 'Transações',
      labSetup: 'BEGIN; UPDATE contas SET saldo = 0;',
      briefing: `Lab emergency: an intern opened a transaction and ran
   UPDATE contas SET saldo = 0
with no WHERE. Every account is zeroed in the copy. There is NO COMMIT yet.
Check with SELECT if you want, and save the day.`,
      tarefa: 'Undo the intern\'s UPDATE without confirming anything.',
      exemplo: 'ROLLBACK',
      verificar: ({ run, orig, emTransacao }) => {
        const todos = 'SELECT id, saldo FROM contas ORDER BY id';
        if (emTransacao) return espera('(the intern\'s transaction is still open)');
        if (JSON.stringify(run(todos).values) === JSON.stringify(orig(todos).values)) return ok;
        if (um(run, 'SELECT COUNT(*) FROM contas WHERE saldo <> 0') === 0) {
          return nao('You CONFIRMED the mistake (COMMIT): every account stayed at zero. In a real database there would be no way back. RESET and use the command that undoes.');
        }
        return nao('The balances did not go back to the original. RESET and try again.');
      },
      dicas: ['As long as there is no COMMIT, you can go back.', 'The opposite of COMMIT.', 'ROLLBACK'],
      pista: 'An open transaction can be undone with ROLLBACK; after COMMIT, it cannot.',
      sucesso: `Phew. All balances are back. ROLLBACK undoes everything since the BEGIN. Chapter 2 complete.`,
    },

    // ---------------- CHAPTER 3: concurrency ----------------
    {
      cap: 3, tipo: 'escolha', titulo: 'The timeline', conceito: 'Concorrência',
      briefing: `We reconstructed what happened to account 33 on Sep 19:
${LINHA_DO_TEMPO}

R$ 1,600 was paid, and the final balance is 0.`,
      tarefa: 'What is the name of this concurrency anomaly? Answer A, B, C or D.',
      opcoes: {
        A: 'Dirty read',
        B: 'Lost update',
        C: 'Phantom read',
        D: 'Deadlock',
      },
      correta: 'B',
      porque: {
        A: 'A dirty read is reading something another transaction has not confirmed yet. Here both read a confirmed value.',
        B: 'Right. B\'s write (t6) wiped out A\'s (t5) without knowing about it: one debit was LOST.',
        C: 'A phantom is a repeated query returning new ROWS. Here it is the same row.',
        D: 'Deadlock is one transaction waiting for another forever. Here both finished, a little too well.',
      },
      dicas: ['One of the two writes disappeared.', 'At t6, B writes over what A wrote at t5.', 'Answer: B'],
      pista: 'The anomaly is the lost update: read, calculate in the program, and write the calculated value.',
      sucesso: `Lost update. The system's mistake: read the balance, do the math in the PROGRAM and
write the finished number. Between the read and the write, the world changed.`,
    },
    {
      cap: 3, tipo: 'escolha', titulo: 'Another anomaly', conceito: 'Concorrência',
      briefing: `Another situation, in the anti-fraud report:

   time   TRANSACTION A                     TRANSACTION B (report)
    t1    BEGIN
    t2    UPDATE balance of account 8 → 9,000
    t3                                      reads balance of account 8 → 9,000
    t4    ROLLBACK (gave up)
    t5                                      report says: account 8 has 9,000`,
      tarefa: 'What anomaly is this? Answer A, B, C or D.',
      opcoes: {
        A: 'Lost update',
        B: 'Non-repeatable read',
        C: 'Dirty read: B read a value that was never confirmed',
        D: 'None: B read what was saved',
      },
      correta: 'C',
      porque: {
        A: 'Nobody wrote over anybody.',
        B: 'A non-repeatable read is reading the same row twice and seeing different values, both confirmed.',
        C: 'Right. The 9,000 never really existed: A undid it. B read "dirt".',
        D: 'It was not saved: it was inside a transaction that was undone.',
      },
      dicas: ['The value B read was undone later.', 'Reading unconfirmed data.', 'Answer: C'],
      pista: null,
      sucesso: `Dirty read. Isolation levels exist to prevent these anomalies.`,
    },
    {
      cap: 3, lab: true, titulo: 'A debit that survives two taps', conceito: 'UPDATE atômico',
      labSetup: 'UPDATE contas SET saldo = 800 WHERE id = 33;',
      briefing: `The fix: instead of reading the balance and writing a finished number, let the
DATABASE do the math and check the balance IN THE SAME COMMAND:
   UPDATE ... SET saldo = saldo - valor WHERE ... AND saldo >= valor
If two taps arrive together, the database runs one at a time, and the second one
finds no balance left: it changes 0 rows. In the lab, account 33 has R$ 800.`,
      tarefa: 'Write ONE UPDATE command that debits R$ 800 from account 33 only if it has enough balance.',
      exemplo: 'UPDATE contas SET saldo = saldo - 800 WHERE id = 33 AND saldo >= 800',
      verificar: ({ run, sql, erro }) => {
        if (erro || !/^\s*update\b/i.test(sql)) return nao('The mission asks for a single UPDATE.');
        if (!perto(saldo(run, 33), 0)) return nao(`The balance of account 33 ended at ${saldo(run, 33)}. With R$ 800 and a debit of R$ 800, it should end at 0. RESET and try again.`);
        const depois = (ini) => { run(`UPDATE contas SET saldo = ${ini} WHERE id = 33`); run(sql); return saldo(run, 33); };
        const segundo = depois(0);
        if (!perto(segundo, 0)) {
          run('UPDATE contas SET saldo = 0 WHERE id = 33');
          return nao(`I simulated the 2nd tap: the balance went to ${segundo}. The command must CHECK the balance in the WHERE. RESET and try again.`);
        }
        const r1000 = depois(1000);
        const r300 = depois(300);
        run('UPDATE contas SET saldo = 0 WHERE id = 33');
        if (!perto(r1000, 200)) return nao(`I tested with a balance of R$ 1,000: it ended at ${r1000}, it should be 200. Use saldo = saldo - 800 (the math done by the database). RESET.`);
        if (!perto(r300, 300)) return nao(`I tested with a balance of R$ 300: it ended at ${r300}. Without enough balance, nothing should change. RESET.`);
        return ok;
      },
      dicas: [
        'Two parts: the SET does the math (saldo - 800) and the WHERE checks there is enough balance.',
        'UPDATE contas SET saldo = saldo - 800 WHERE id = 33 AND ...',
        'UPDATE contas SET saldo = saldo - 800 WHERE id = 33 AND saldo >= 800',
      ],
      pista: 'Fix: UPDATE contas SET saldo = saldo - valor WHERE id = ? AND saldo >= valor (and only send the Pix if 1 row changed).',
      sucesso: `I tested the 2nd tap, a balance of R$ 1,000 and one of R$ 300: all good.
The system should only send the Pix if the UPDATE changed 1 row.`,
    },
    {
      cap: 3, tipo: 'escolha', titulo: 'Isolation levels', conceito: 'Isolamento',
      briefing: `The SQL standard defines four isolation levels, from weakest to strongest:
READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ and SERIALIZABLE.
The stronger the level, the fewer anomalies and the more waiting between transactions.`,
      tarefa: 'Which is the WEAKEST level that already prevents dirty reads? Answer A, B, C or D.',
      opcoes: {
        A: 'READ UNCOMMITTED',
        B: 'READ COMMITTED',
        C: 'REPEATABLE READ',
        D: 'Only SERIALIZABLE prevents it',
      },
      correta: 'B',
      porque: {
        A: 'The name says it all: it reads what has not been confirmed. It allows dirty reads.',
        B: 'Right. READ COMMITTED only lets you read what is already confirmed (but it still allows non-repeatable reads).',
        C: 'It also prevents them, but it is not the weakest one that does.',
        D: 'SERIALIZABLE prevents everything, but it is not the only one that prevents dirty reads.',
      },
      dicas: ['"Read only what was confirmed" in English.', 'COMMITTED = confirmed.', 'Answer: B'],
      pista: null,
      sucesso: `Right. (Fun fact: the SQLite running in this game is always SERIALIZABLE, because it only
lets one transaction write at a time.) Chapter 3 complete.`,
    },

    // ---------------- CHAPTER 4: constraints ----------------
    {
      cap: 4, tipo: 'escolha', titulo: 'The safety net', conceito: 'Restrições',
      briefing: `Imagine the table contas had the constraint  CHECK (saldo >= 0)  and the
system already used the atomic debit  saldo = saldo - 800.`,
      tarefa: 'What would happen to the 2nd tap on account 33 (which had R$ 800)? Answer A, B, C or D.',
      opcoes: {
        A: 'It would pay again, and the balance would be 0.',
        B: 'The UPDATE would leave the balance at -800, the CHECK would reject the command, and the Pix would not go out.',
        C: 'The database would delete the account.',
        D: 'Nothing: CHECK only applies to INSERT.',
      },
      correta: 'B',
      porque: {
        A: 'With saldo = saldo - 800, the 2nd debit would give -800. There is no way to end at 0.',
        B: 'Right. Even if the program forgot the "AND saldo >= 800", the database would block the negative balance.',
        C: 'A constraint rejects the command, it does not delete data.',
        D: 'CHECK applies to INSERT and to UPDATE.',
      },
      dicas: ['What is saldo - 800 when saldo is 0?', 'The CHECK rejects the command that would leave the balance negative.', 'Answer: B'],
      pista: 'Defense in layers: atomic debit in the program + CHECK (saldo >= 0) in the database.',
      sucesso: `Defense in layers: the program checks, and the database guarantees. Note that the CHECK
alone would NOT have helped with the old code: there the saved balance was 0, which is valid.`,
    },
    {
      cap: 4, lab: true, titulo: 'Limit per channel', conceito: 'Restrições',
      briefing: `CapivaraPay wants a maximum amount per Pix on each channel (app, web, api).
Create the table in the lab with these constraints:
  - canal (channel) is the primary key;
  - valor_max (maximum amount) cannot be empty (NOT NULL);
  - valor_max must be greater than zero (CHECK).`,
      tarefa: 'Create the table limites_pix (canal TEXT, valor_max REAL) with PRIMARY KEY on canal, NOT NULL and CHECK (valor_max > 0).',
      exemplo: 'CREATE TABLE limites_pix (canal TEXT PRIMARY KEY, valor_max REAL NOT NULL CHECK (valor_max > 0))',
      verificar: ({ run }) => {
        if (!run("PRAGMA table_info('limites_pix')").values.length) return nao('The table limites_pix does not exist yet.');
        const ins = (c, v) => `INSERT INTO limites_pix (canal, valor_max) VALUES ('${c}', ${v})`;
        const r = testando(run, () => ({
          vale: !falha(run, ins('teste', 1000)),
          neg: falha(run, ins('neg', -5)),
          zero: falha(run, ins('zero', 0)),
          nulo: falha(run, ins('nulo', 'NULL')),
          dup: falha(run, ins('teste', 50)),
        }));
        if (!r.vale) return nao('I could not insert a valid limit (R$ 1,000). Check the column names.');
        if (!r.neg || !r.zero) return nao('I managed to save a negative or zero limit. CHECK (valor_max > 0) is missing. RESET and create it again.');
        if (!r.nulo) return nao('I managed to save an empty limit. NOT NULL is missing on valor_max. RESET and create it again.');
        if (!r.dup) return nao('I managed to save the same channel twice. canal must be the PRIMARY KEY. RESET and create it again.');
        return ok;
      },
      dicas: [
        'The constraints go right after the type of each column.',
        'valor_max REAL NOT NULL CHECK (valor_max > 0)',
        'CREATE TABLE limites_pix (canal TEXT PRIMARY KEY, valor_max REAL NOT NULL CHECK (valor_max > 0))',
      ],
      pista: null,
      sucesso: `I tested it: a negative limit, zero, empty and a repeated channel were all rejected by
the database itself. No buggy program can save garbage in this table.`,
    },
    {
      cap: 4, tipo: 'escolha', titulo: 'The same request twice', conceito: 'Restrições',
      briefing: `Every Pix has an id_requisicao (request id), generated by the app when the person
taps "Pay". If the phone resends the SAME request (double tap, bad internet), the
id_requisicao repeats.`,
      tarefa: 'Which constraint makes the database reject the same request processed twice? Answer A, B, C or D.',
      opcoes: {
        A: 'NOT NULL on valor',
        B: 'UNIQUE on id_requisicao',
        C: 'CHECK (valor > 0)',
        D: 'FOREIGN KEY on conta_destino_id',
      },
      correta: 'B',
      porque: {
        A: 'That only prevents an empty amount.',
        B: 'Right. With UNIQUE, the second INSERT with the same id_requisicao is rejected. This is called idempotency.',
        C: 'It prevents negative amounts, not repeats.',
        D: 'It guarantees the account exists, not that the request is new.',
      },
      dicas: ['Which constraint forbids repeated values?', 'It is the same one a license plate has at the DMV.', 'Answer: B'],
      pista: 'Idempotency: UNIQUE (id_requisicao). The scammer got around it by generating different ids with a script.',
      sucesso: `Right: idempotency. But the scammer sent each request with a DIFFERENT
id_requisicao (look at the suffixes a and b), using a script. Against that, only the
atomic debit works. Chapter 4 complete.`,
    },

    // ---------------- CHAPTER 5: triggers ----------------
    {
      cap: 5, lab: true, titulo: 'Automatic audit', conceito: 'Triggers',
      briefing: `CapivaraPay did not know who was touching the balances. A TRIGGER is a block
of commands that the database runs BY ITSELF when something happens to a table.
Inside it, OLD is the row before the change and NEW is the row after.
The table auditoria_saldo (conta_id, antes, depois, quando: account, before, after, when)
already exists, empty.`,
      tarefa: "Create a trigger that, AFTER each UPDATE of saldo in contas, writes to auditoria_saldo the account id, the balance before, the balance after and datetime('now').",
      exemplo: "CREATE TRIGGER auditar_saldo AFTER UPDATE OF saldo ON contas BEGIN INSERT INTO auditoria_saldo (conta_id, antes, depois, quando) VALUES (OLD.id, OLD.saldo, NEW.saldo, datetime('now')); END",
      verificar: ({ run, orig }) => {
        if (!run("SELECT name FROM sqlite_master WHERE type = 'trigger' AND tbl_name = 'contas'").values.length) {
          return nao('There is no trigger on the table contas yet.');
        }
        const antes = saldo(orig, 1);
        const r = testando(run, () => {
          run('UPDATE contas SET saldo = saldo + 10 WHERE id = 1');
          return run('SELECT conta_id, antes, depois FROM auditoria_saldo ORDER BY id DESC LIMIT 1').values[0];
        });
        if (!r) return nao('I tested an UPDATE on the balance of account 1 and nothing showed up in auditoria_saldo.');
        if (Number(r[0]) !== 1 || !perto(r[1], antes) || !perto(r[2], antes + 10)) {
          return nao(`I tested adding 10 to account 1 (balance ${antes}). The audit saved account ${r[0]}, before ${r[1]}, after ${r[2]}. Check OLD and NEW. RESET.`);
        }
        return ok;
      },
      dicas: [
        'CREATE TRIGGER name AFTER UPDATE OF saldo ON contas BEGIN ... ; END',
        "Inside: INSERT INTO auditoria_saldo (conta_id, antes, depois, quando) VALUES (OLD.id, OLD.saldo, NEW.saldo, datetime('now'));",
        "CREATE TRIGGER auditar_saldo AFTER UPDATE OF saldo ON contas BEGIN INSERT INTO auditoria_saldo (conta_id, antes, depois, quando) VALUES (OLD.id, OLD.saldo, NEW.saldo, datetime('now')); END",
      ],
      pista: null,
      sucesso: `I tested an UPDATE and the audit recorded it by itself. No program has to
remember to audit: the database does it on its own.`,
    },
    {
      cap: 5, lab: true, titulo: 'The doorman', conceito: 'Triggers',
      briefing: `A BEFORE trigger runs BEFORE the change and can block it with
   SELECT RAISE(ABORT, 'message');
The condition goes in a WHEN, before the BEGIN.
(In SQLite you cannot add a CHECK to a table that already exists. A trigger
solves that.)`,
      tarefa: "Create a trigger that, BEFORE an UPDATE of saldo in contas, rejects the command with RAISE(ABORT, 'saldo insuficiente') when NEW.saldo < 0.",
      exemplo: "CREATE TRIGGER sem_saldo_negativo BEFORE UPDATE OF saldo ON contas WHEN NEW.saldo < 0 BEGIN SELECT RAISE(ABORT, 'saldo insuficiente'); END",
      verificar: ({ run }) => {
        if (!run("SELECT name FROM sqlite_master WHERE type = 'trigger' AND tbl_name = 'contas'").values.length) {
          return nao('There is no trigger on the table contas yet.');
        }
        const r = testando(run, () => ({
          barra: falha(run, 'UPDATE contas SET saldo = -1 WHERE id = 1'),
          deixa: !falha(run, 'UPDATE contas SET saldo = saldo + 1 WHERE id = 1'),
        }));
        if (!r.barra) return nao('I tried to leave account 1 with a balance of -1 and the database accepted it. RESET and check the WHEN and the RAISE.');
        if (!r.deixa) return nao('The trigger is blocking even UPDATEs with a positive balance. Did you forget WHEN NEW.saldo < 0? RESET.');
        return ok;
      },
      dicas: [
        'CREATE TRIGGER name BEFORE UPDATE OF saldo ON contas WHEN ... BEGIN ...; END',
        "WHEN NEW.saldo < 0 BEGIN SELECT RAISE(ABORT, 'saldo insuficiente'); END",
        "CREATE TRIGGER sem_saldo_negativo BEFORE UPDATE OF saldo ON contas WHEN NEW.saldo < 0 BEGIN SELECT RAISE(ABORT, 'saldo insuficiente'); END",
      ],
      pista: 'Triggers: AFTER to audit, BEFORE + RAISE(ABORT) to block.',
      sucesso: `I tested it: negative balance rejected, positive balance accepted. Chapter 5 complete.`,
    },

    // ---------------- CHAPTER 6: views and permissions ----------------
    {
      cap: 6, lab: true, titulo: 'A window for the judge', conceito: 'Views',
      briefing: `The judge asked for access to the scam data, but LGPD (Brazil's data-protection law)
does not allow handing over everyone's CPF (Brazilian taxpayer ID) and balance. A VIEW is a
saved query with a name: whoever uses it sees only what it shows, as if it were a table.`,
      tarefa: 'Create the view vw_pix_suspeitos with id, conta_origem_id, conta_destino_id, valor and momento of the Pix made through the API (canal = \'api\') from accounts 31 to 37.',
      exemplo: "CREATE VIEW vw_pix_suspeitos AS SELECT id, conta_origem_id, conta_destino_id, valor, momento FROM pix WHERE canal = 'api' AND conta_origem_id BETWEEN 31 AND 37",
      verificar: ({ run, orig }) => {
        if (!run("SELECT name FROM sqlite_master WHERE type = 'view' AND name = 'vw_pix_suspeitos'").values.length) {
          return nao('The view vw_pix_suspeitos does not exist yet.');
        }
        const E = window.SQLGAME_ENGINE;
        const esperado = orig("SELECT id, conta_origem_id, conta_destino_id, valor, momento FROM pix WHERE canal = 'api' AND conta_origem_id BETWEEN 31 AND 37");
        const v = E.compareResults(run('SELECT * FROM vw_pix_suspeitos'), esperado, {}, '');
        return v.ok ? ok : nao('The view exists, but it does not show what is expected. ' + (v.motivo || '') + ' DROP VIEW vw_pix_suspeitos and create it again.');
      },
      dicas: [
        'CREATE VIEW name AS SELECT ...',
        "... FROM pix WHERE canal = 'api' AND conta_origem_id BETWEEN 31 AND 37",
        "CREATE VIEW vw_pix_suspeitos AS SELECT id, conta_origem_id, conta_destino_id, valor, momento FROM pix WHERE canal = 'api' AND conta_origem_id BETWEEN 31 AND 37",
      ],
      pista: null,
      sucesso: `Now SELECT * FROM vw_pix_suspeitos works like a table, with only what is needed.
And if the query changes, whoever uses the view does not even notice.`,
    },
    {
      cap: 6, tipo: 'escolha', titulo: 'Only the window', conceito: 'GRANT e REVOKE',
      briefing: `In databases with users (PostgreSQL, MySQL, Oracle), permissions are given
with GRANT and taken away with REVOKE. The judge will have the user juiza.
(The SQLite in this game has no users, so this part is read-only.)`,
      tarefa: 'Which command lets the judge query the view and nothing else? Answer A, B, C or D.',
      opcoes: {
        A: 'GRANT ALL ON pix TO juiza;',
        B: 'GRANT SELECT ON vw_pix_suspeitos TO juiza;',
        C: 'GRANT SELECT, UPDATE ON vw_pix_suspeitos TO juiza;',
        D: 'REVOKE SELECT ON vw_pix_suspeitos FROM juiza;',
      },
      correta: 'B',
      porque: {
        A: 'It would give everything (even deleting) on the whole table, CPFs included.',
        B: 'Right. Read-only, only on the view. Least privilege.',
        C: 'She does not need to change anything. UPDATE is extra.',
        D: 'REVOKE TAKES AWAY the permission.',
      },
      dicas: ['She only needs to READ, and only the view.', 'GRANT <what> ON <where> TO <who>.', 'Answer: B'],
      pista: 'Judge: GRANT SELECT ON vw_pix_suspeitos TO juiza (least privilege).',
      sucesso: `Least privilege: each user gets the minimum they need. Chapter 6 complete.`,
    },

    // ---------------- CHAPTER 7: indexes ----------------
    {
      cap: 7, lab: true, titulo: 'Execution plan', conceito: 'Índices',
      briefing: `The report "Pix received per account" is slow: the table pix has more than 4
thousand rows (at the real CapivaraPay, millions). Run this in the lab:
   EXPLAIN QUERY PLAN SELECT * FROM pix WHERE conta_destino_id = 50
"SCAN pix" means the database reads the WHOLE table. An INDEX works like the index
at the back of a book: the database goes straight to the right rows.`,
      tarefa: 'Create an index on the column conta_destino_id of the table pix so the plan starts using the index.',
      exemplo: 'CREATE INDEX idx_pix_destino ON pix (conta_destino_id)',
      verificar: ({ run }) => {
        const plano = run('EXPLAIN QUERY PLAN SELECT * FROM pix WHERE conta_destino_id = 50').values.map((r) => r[r.length - 1]).join(' ');
        if (/USING (COVERING )?INDEX/i.test(plano)) return ok;
        return espera('(the plan still says: ' + plano + ')');
      },
      dicas: [
        'CREATE INDEX name ON table (column)',
        'CREATE INDEX idx_pix_destino ON pix (...)',
        'CREATE INDEX idx_pix_destino ON pix (conta_destino_id)',
      ],
      pista: null,
      sucesso: `Run the EXPLAIN QUERY PLAN again: now it says "SEARCH pix USING INDEX".
The database no longer reads the whole table.`,
    },
    {
      cap: 7, tipo: 'escolha', titulo: 'An index on everything?', conceito: 'Índices',
      briefing: `The intern got excited: "Then let's create an index on ALL the columns!"`,
      tarefa: 'What is the problem? Answer A, B, C or D.',
      opcoes: {
        A: 'None, indexes only bring advantages.',
        B: 'Each index takes space and has to be updated on every INSERT, UPDATE and DELETE: writes get slower.',
        C: 'Indexes delete old data.',
        D: 'Indexes only work on text columns.',
      },
      correta: 'B',
      porque: {
        A: 'An index has a cost: space and slower writes.',
        B: 'Right. An index speeds up reads and slows down writes. Create them for the queries that matter (frequent filters, JOINs, ORDER BY).',
        C: 'An index does not delete anything.',
        D: 'They work on any type.',
      },
      dicas: ['Every time a Pix is inserted, what happens to each index?', 'Faster reads, writes...', 'Answer: B'],
      pista: null,
      sucesso: `Exactly: an index is a trade-off, not a gift. Chapter 7 complete.`,
    },

    // ---------------- CHAPTER 8: window functions ----------------
    {
      cap: 8, titulo: 'The previous Pix', conceito: 'Funções de janela',
      briefing: `Remember that the GROUP BY found 8 pairs in the same second? But account 33 had a pair
one second apart, which GROUP BY does not catch. To compare a row with the
PREVIOUS one, use a window function: LAG(column) OVER (ORDER BY ...).
Unlike GROUP BY, it does not merge rows: every row stays, with one extra value.`,
      tarefa: 'For the Pix that left account 33, show id, momento and the momento of the previous Pix (LAG), using OVER (ORDER BY momento, id), ordered by momento and id.',
      resposta: 'SELECT id, momento, LAG(momento) OVER (ORDER BY momento, id) AS anterior FROM pix WHERE conta_origem_id = 33 ORDER BY momento, id',
      ordem: true,
      dicas: [
        'The third column is LAG(momento) OVER (ORDER BY momento, id).',
        'SELECT id, momento, LAG(momento) OVER (ORDER BY momento, id) AS anterior FROM pix WHERE ...',
        'SELECT id, momento, LAG(momento) OVER (ORDER BY momento, id) AS anterior FROM pix WHERE conta_origem_id = 33 ORDER BY momento, id',
      ],
      pista: null,
      sucesso: `Each Pix now "sees" the previous one. 10:10:10 and 10:10:11: one second apart.`,
    },
    {
      cap: 8, titulo: 'All the pairs', conceito: 'Funções de janela',
      briefing: `Now for ALL accounts. PARTITION BY restarts the window for each account:
   LAG(momento) OVER (PARTITION BY conta_origem_id ORDER BY momento)
To filter on the result of a window function, it has to be inside a subquery
(or a CTE with WITH). The difference in seconds comes from
   unixepoch(momento) - unixepoch(anterior)`,
      tarefa: 'Find the SECOND Pix of each pair: same valor as the previous Pix from the same account and up to 2 seconds after it. Show conta_origem_id, valor and momento.',
      resposta: 'SELECT conta_origem_id, valor, momento FROM (SELECT conta_origem_id, valor, momento, LAG(momento) OVER (PARTITION BY conta_origem_id ORDER BY momento) AS anterior, LAG(valor) OVER (PARTITION BY conta_origem_id ORDER BY momento) AS valor_anterior FROM pix) WHERE valor = valor_anterior AND unixepoch(momento) - unixepoch(anterior) <= 2',
      dicas: [
        'In the subquery, compute anterior = LAG(momento) and valor_anterior = LAG(valor), both with OVER (PARTITION BY conta_origem_id ORDER BY momento).',
        'Outside: SELECT conta_origem_id, valor, momento FROM ( ... ) WHERE valor = valor_anterior AND unixepoch(momento) - unixepoch(anterior) <= 2',
        'SELECT conta_origem_id, valor, momento FROM (SELECT conta_origem_id, valor, momento, LAG(momento) OVER (PARTITION BY conta_origem_id ORDER BY momento) AS anterior, LAG(valor) OVER (PARTITION BY conta_origem_id ORDER BY momento) AS valor_anterior FROM pix) WHERE valor = valor_anterior AND unixepoch(momento) - unixepoch(anterior) <= 2',
      ],
      pista: '14 pairs in total (not 8): six were one second apart. Loss of R$ 39,600.',
      sucesso: `FOURTEEN pairs, not eight. Six slipped past the GROUP BY by one second, one of them
across midnight. Add up the amounts: R$ 39,600, the exact gap in the vault.`,
    },
    {
      cap: 8, titulo: 'The ranking', conceito: 'Funções de janela',
      briefing: `RANK() OVER (ORDER BY ...) numbers rows by position, without merging anything.
It works together with GROUP BY: the window runs after the grouping.`,
      tarefa: "For accounts 31 to 37, show conta_origem_id, the total sent through the API (SUM(valor) with canal = 'api') and the ranking position from the largest to the smallest total (RANK).",
      resposta: "SELECT conta_origem_id, SUM(valor) AS total, RANK() OVER (ORDER BY SUM(valor) DESC) AS posicao FROM pix WHERE canal = 'api' AND conta_origem_id BETWEEN 31 AND 37 GROUP BY conta_origem_id",
      dicas: [
        'GROUP BY conta_origem_id, and the third column is RANK() OVER (ORDER BY SUM(valor) DESC).',
        "SELECT conta_origem_id, SUM(valor) AS total, RANK() OVER (ORDER BY SUM(valor) DESC) AS posicao FROM pix WHERE ... GROUP BY conta_origem_id",
        "SELECT conta_origem_id, SUM(valor) AS total, RANK() OVER (ORDER BY SUM(valor) DESC) AS posicao FROM pix WHERE canal = 'api' AND conta_origem_id BETWEEN 31 AND 37 GROUP BY conta_origem_id",
      ],
      pista: null,
      sucesso: `Account 37 leads. And the amounts grow month by month: the scammer was gaining
confidence. Chapter 8 complete. Now, where did the money go?`,
    },

    // ---------------- CHAPTER 9: recursive queries ----------------
    {
      cap: 9, titulo: 'The chain', conceito: 'Consulta recursiva',
      briefing: `The scam Pix landed in accounts 50, 51 and 52, which forwarded the money to
other accounts (table repasses, the forwarded transfers: conta_origem_id → conta_destino_id),
which forwarded it again...
There is no way to know how many JOINs we would need. A RECURSIVE query solves it:

   WITH RECURSIVE cadeia(conta, nivel) AS (
     SELECT 50, 0                              -- starting point
     UNION
     SELECT r.conta_destino_id, c.nivel + 1          -- one more step
     FROM repasses r JOIN cadeia c ON r.conta_origem_id = c.conta
   )
   SELECT * FROM cadeia;`,
      tarefa: 'Follow the repasses starting at account 50: show conta and nivel (account 50 itself enters with level 0).',
      resposta: 'WITH RECURSIVE cadeia(conta, nivel) AS (SELECT 50, 0 UNION SELECT r.conta_destino_id, c.nivel + 1 FROM repasses r JOIN cadeia c ON r.conta_origem_id = c.conta) SELECT * FROM cadeia',
      armadilhas: [{ contem: 'UNION ALL', msg: 'With UNION ALL, each repeated transfer creates repeated rows. Use UNION, which removes duplicates.' }],
      dicas: [
        'Copy the structure from the briefing: it already is the answer, if you understand each part.',
        'The top part is the start (50, 0); the bottom part takes one step from whoever is already in the chain.',
        'WITH RECURSIVE cadeia(conta, nivel) AS (SELECT 50, 0 UNION SELECT r.conta_destino_id, c.nivel + 1 FROM repasses r JOIN cadeia c ON r.conta_origem_id = c.conta) SELECT * FROM cadeia',
      ],
      pista: 'Path of the money: 50 → 55 → 58 → 60.',
      sucesso: `50 → 55 → 58 → 60. Three hops, and account 60 forwards to nobody: that is where
the money stops.`,
    },
    {
      cap: 9, titulo: 'The owners of the chain', conceito: 'Consulta recursiva',
      briefing: `Account 52 also received scam Pix. Let's see where its money went through,
now with the names of the account holders.`,
      tarefa: 'Follow the repasses starting at account 52 and show nivel and titular (account holder; JOIN with contas), ordered by level.',
      resposta: 'WITH RECURSIVE cadeia(conta, nivel) AS (SELECT 52, 0 UNION SELECT r.conta_destino_id, c.nivel + 1 FROM repasses r JOIN cadeia c ON r.conta_origem_id = c.conta) SELECT cadeia.nivel, contas.titular FROM cadeia JOIN contas ON contas.id = cadeia.conta ORDER BY cadeia.nivel',
      ordem: true,
      dicas: [
        'The same CTE as the previous mission, starting at 52.',
        'In the final SELECT: FROM cadeia JOIN contas ON contas.id = cadeia.conta ORDER BY nivel',
        'WITH RECURSIVE cadeia(conta, nivel) AS (SELECT 52, 0 UNION SELECT r.conta_destino_id, c.nivel + 1 FROM repasses r JOIN cadeia c ON r.conta_origem_id = c.conta) SELECT cadeia.nivel, contas.titular FROM cadeia JOIN contas ON contas.id = cadeia.conta ORDER BY cadeia.nivel',
      ],
      pista: 'The money ends at account 60: HV Consultoria em Sistemas.',
      sucesso: `Every path ends at HV CONSULTORIA EM SISTEMAS. Who is HV? Chapter 9 complete.`,
    },

    // ---------------- CHAPTER 10: functions and procedures ----------------
    {
      cap: 10, titulo: 'A function for LGPD', conceito: 'Funções',
      briefing: `The report for the judge needs the holders of accounts 31 to 37, but without
showing the whole CPF. CapivaraPay has a database FUNCTION for that:
   mascarar_cpf('071.385.904-62')  →  '***.385.904-**'
A function takes values and RETURNS a value. You can use it inside a SELECT,
like COUNT or SUM.`,
      tarefa: 'Show titular and the masked CPF (mascarar_cpf(cpf)) of accounts 31 to 37.',
      resposta: 'SELECT titular, mascarar_cpf(cpf) FROM contas WHERE id BETWEEN 31 AND 37',
      dicas: [
        'Use the function as if it were a column: mascarar_cpf(cpf).',
        'SELECT titular, mascarar_cpf(cpf) FROM contas WHERE ...',
        'SELECT titular, mascarar_cpf(cpf) FROM contas WHERE id BETWEEN 31 AND 37',
      ],
      pista: null,
      sucesso: `Functions keep the rule (like masking) in one place, and every report uses it the same way.`,
    },
    {
      cap: 10, tipo: 'escolha', titulo: 'Function or procedure?', conceito: 'Procedimentos',
      briefing: `Type PROCEDURES: the CapivaraPay database has a PROCEDURE (stored
procedure) called estornar_pix (reverse a Pix). It does not show up in a SELECT: it is called with
   CALL estornar_pix(5003)`,
      tarefa: 'What is the difference between a function and a procedure? Answer A, B, C or D.',
      opcoes: {
        A: 'None.',
        B: 'A function returns a value and is used inside queries; a procedure runs a sequence of commands (it can change data) and is called with CALL.',
        C: 'A procedure can only contain SELECT.',
        D: 'A function is slower.',
      },
      correta: 'B',
      porque: {
        A: 'They have different roles.',
        B: 'Right. mascarar_cpf calculates and returns; estornar_pix DOES things: it changes two accounts and the status of the Pix.',
        C: 'The opposite: procedures usually contain INSERT, UPDATE, DELETE.',
        D: 'Speed is not the difference.',
      },
      dicas: ['Type PROCEDURES and see what estornar_pix does.', 'One returns a value; the other performs actions.', 'Answer: B'],
      pista: null,
      sucesso: `Right. (In the SQLite of this game, procedures are simulated: a sequence of commands
run all-or-nothing, with no IF or LOOP.)`,
    },
    {
      cap: 10, lab: true, titulo: 'The first reversal', conceito: 'Procedimentos',
      briefing: `The judge authorized the reversal of the second Pix of the first pair: Pix 5003, for
R$ 800, from account 31 to account 50. Type PROCEDURES to read what
estornar_pix does, and call it in the lab.`,
      tarefa: 'Use the procedure estornar_pix to reverse Pix 5003.',
      exemplo: 'CALL estornar_pix(5003)',
      verificar: ({ run, orig, hist }) => {
        if (um(run, 'SELECT status FROM pix WHERE id = 5003') !== 'estornado') return espera(null);
        if (!fezCall(hist)) return nao('The Pix was marked as estornado (reversed), but the mission is to use the procedure (CALL). RESET and use CALL.');
        if (!perto(saldo(run, 50), saldo(orig, 50) - 800) || !perto(saldo(run, 31), saldo(orig, 31) + 800)) {
          return nao('The balances did not match a reversal of R$ 800. Did you call it more than once? RESET.');
        }
        return ok;
      },
      dicas: ['CALL name(value)', 'CALL estornar_pix(...)', 'CALL estornar_pix(5003)'],
      pista: null,
      sucesso: `Three commands in a single call: takes from account 50, gives back to 31, marks the Pix.
If any one of them failed, none would stick.`,
    },
    {
      cap: 10, lab: true, titulo: 'Your own procedure', conceito: 'Procedimentos',
      briefing: `Now write your own. The chief wants a procedure to block the scam
accounts. Format (all in one command):
   CREATE PROCEDURE name(parameter TYPE)
   BEGIN command; command; END
Inside the body, use the parameter name where the value would go.
The table bloqueios (blocks: conta_id, motivo, quando) already exists.`,
      tarefa: "Create bloquear_conta(p_conta INTEGER) that sets the account status to 'bloqueada' and inserts a row into bloqueios (conta_id, motivo). Then call it for account 60.",
      exemplo: [
        "CREATE PROCEDURE bloquear_conta(p_conta INTEGER) BEGIN UPDATE contas SET status = 'bloqueada' WHERE id = p_conta; INSERT INTO bloqueios (conta_id, motivo) VALUES (p_conta, 'Operação Pix em Dobro'); END",
        'CALL bloquear_conta(60)',
      ],
      verificar: ({ run, procs, hist }) => {
        const p = procs.bloquear_conta;
        if (!p) return espera(null);
        if (p.params.length !== 1) return nao('bloquear_conta must have just one parameter (p_conta). Use DROP PROCEDURE bloquear_conta and create it again.');
        if (!fezCall(hist)) return espera('(procedure created; now call it: CALL bloquear_conta(60))');
        if (um(run, 'SELECT status FROM contas WHERE id = 60') !== 'bloqueada') return nao("Account 60 did not end up with status 'bloqueada'. Check the procedure's UPDATE. RESET.");
        if (!um(run, 'SELECT COUNT(*) FROM bloqueios WHERE conta_id = 60')) return nao('No row for account 60 showed up in bloqueios. Check the procedure\'s INSERT. RESET.');
        if (um(run, "SELECT COUNT(*) FROM contas WHERE status = 'bloqueada'") !== 1) return nao('More than one account was blocked. Did you forget WHERE id = p_conta? RESET.');
        return ok;
      },
      dicas: [
        'Two commands in the body: an UPDATE on contas and an INSERT into bloqueios, both using p_conta.',
        "CREATE PROCEDURE bloquear_conta(p_conta INTEGER) BEGIN UPDATE contas SET status = 'bloqueada' WHERE id = p_conta; INSERT INTO bloqueios (conta_id, motivo) VALUES (p_conta, '...'); END",
        "CREATE PROCEDURE bloquear_conta(p_conta INTEGER) BEGIN UPDATE contas SET status = 'bloqueada' WHERE id = p_conta; INSERT INTO bloqueios (conta_id, motivo) VALUES (p_conta, 'Operação Pix em Dobro'); END   and then   CALL bloquear_conta(60)",
      ],
      pista: 'Account 60 (HV Consultoria) blocked with your procedure.',
      sucesso: `Account 60 blocked. Now you just need CALL bloquear_conta(50), (51)... for the others.
Chapter 10 complete.`,
    },

    // ---------------- CHAPTER 11: OLAP and outcome ----------------
    {
      cap: 11, titulo: 'Slicing the loss', conceito: 'OLAP',
      briefing: `Finance recorded all losses from September to November in the table perdas
(losses): mes (month), canal, cidade (city) and valor. Mixed together: ordinary fraud and the scam.
OLAP (multidimensional analysis) means looking at one number (the amount) sliced by
several DIMENSIONS (month, channel, city) to find the pattern.`,
      tarefa: 'Show mes, canal and the sum of valor, grouped by month and channel.',
      resposta: 'SELECT mes, canal, SUM(valor) FROM perdas GROUP BY mes, canal',
      dicas: ['GROUP BY with two dimensions.', 'SELECT mes, canal, SUM(valor) FROM perdas GROUP BY ...', 'SELECT mes, canal, SUM(valor) FROM perdas GROUP BY mes, canal'],
      pista: 'Losses through the API: R$ 4,300 (Sep) → R$ 12,800 (Oct) → R$ 22,500 (Nov). App and web stay steady.',
      sucesso: `App and web stay around R$ 1,000 a month: ordinary fraud. The API goes from R$ 4,300
to R$ 22,500. The whole scam sits in a single channel.`,
    },
    {
      cap: 11, titulo: 'The cross table', conceito: 'OLAP',
      briefing: `OLAP reports usually become a cross table (pivot): one dimension in the
rows, another in the columns. In plain SQL, each column is a sum with CASE:
   SUM(CASE WHEN canal = 'app' THEN valor ELSE 0 END) AS app`,
      tarefa: 'Show one row per month with four columns: mes, app, web and api (the sum of valor for each channel).',
      resposta: "SELECT mes, SUM(CASE WHEN canal = 'app' THEN valor ELSE 0 END) AS app, SUM(CASE WHEN canal = 'web' THEN valor ELSE 0 END) AS web, SUM(CASE WHEN canal = 'api' THEN valor ELSE 0 END) AS api FROM perdas GROUP BY mes",
      dicas: [
        'Group only by mes. Each channel becomes a column with SUM(CASE ...).',
        "SELECT mes, SUM(CASE WHEN canal = 'app' THEN valor ELSE 0 END) AS app, ... FROM perdas GROUP BY mes",
        "SELECT mes, SUM(CASE WHEN canal = 'app' THEN valor ELSE 0 END) AS app, SUM(CASE WHEN canal = 'web' THEN valor ELSE 0 END) AS web, SUM(CASE WHEN canal = 'api' THEN valor ELSE 0 END) AS api FROM perdas GROUP BY mes",
      ],
      pista: null,
      sucesso: `This is the format the director understands at first glance: the api column explodes.`,
    },
    {
      cap: 11, tipo: 'escolha', titulo: 'Subtotals', conceito: 'OLAP',
      briefing: `PostgreSQL, Oracle and SQL Server have OLAP extensions of GROUP BY:
   GROUP BY ROLLUP (mes, canal)
   GROUP BY CUBE (mes, canal)
(SQLite does not have them, so the game only asks.)`,
      tarefa: 'What does GROUP BY ROLLUP (mes, canal) return? Answer A, B, C or D.',
      opcoes: {
        A: 'Only the grand total.',
        B: 'The sums by month and channel, plus a subtotal for each month and the grand total.',
        C: 'The sums by month and channel, plus subtotals for each month, for each channel and the grand total.',
        D: 'The same as GROUP BY mes, canal.',
      },
      correta: 'B',
      porque: {
        A: 'It returns a lot more than that.',
        B: 'Right. ROLLUP goes up the hierarchy from left to right: (mes, canal), (mes), ().',
        C: 'That describes CUBE: all combinations of dimensions.',
        D: 'ROLLUP adds the subtotal rows.',
      },
      dicas: ['ROLLUP "rolls up" the dimensions from right to left.', '(mes, canal) → (mes) → total.', 'Answer: B'],
      pista: null,
      sucesso: `Right. ROLLUP for hierarchies (year > month > day); CUBE to cross everything with everything.`,
    },
    {
      cap: 11, titulo: 'The forgotten ticket', conceito: 'JOIN',
      briefing: `A concurrency flaw this serious went unfixed for months? Look at CapivaraPay's
internal chamados (support tickets) and who closed them. The table funcionarios holds the employees.`,
      tarefa: "Show id, titulo and the name of who closed it (JOIN chamados.fechado_por = funcionarios.usuario) for the tickets with 'Pix' in the title.",
      resposta: "SELECT c.id, c.titulo, f.nome FROM chamados c JOIN funcionarios f ON c.fechado_por = f.usuario WHERE c.titulo LIKE '%Pix%'",
      dicas: [
        'JOIN between chamados and funcionarios, and LIKE on the title.',
        "SELECT c.id, c.titulo, f.nome FROM chamados c JOIN funcionarios f ON c.fechado_por = f.usuario WHERE ...",
        "SELECT c.id, c.titulo, f.nome FROM chamados c JOIN funcionarios f ON c.fechado_por = f.usuario WHERE c.titulo LIKE '%Pix%'",
      ],
      pista: 'Tickets 4471 (Bruna Lins described the bug in August) and 4630 (anti-fraud) closed by Heitor Vasconcelos, Payments Tech Lead.',
      sucesso: `On Aug 11, the intern Bruna Lins described the bug in plain words. Three days
later, Heitor Vasconcelos closed it: "Not reproducible". In October, anti-fraud
warned again. Heitor closed it again. The scams started on Sep 5.`,
    },
    {
      cap: 11, titulo: 'HV', conceito: 'JOIN',
      briefing: `One last piece: who is behind account 60, HV Consultoria em Sistemas? The
account has a CPF: it is a sole-proprietor company (MEI), opened under the owner's CPF (the other
"companies" in the chain too). The employees also have a CPF on file.`,
      tarefa: 'Find the employee whose cpf equals the one on account 60. Show the name of that employee (just one row).',
      resposta: 'SELECT f.nome FROM funcionarios f JOIN contas c ON f.cpf = c.cpf WHERE c.id = 60',
      checar: { umaLinhaCom: ['Heitor Vasconcelos'] },
      dicas: [
        'JOIN between funcionarios and contas on cpf.',
        'SELECT f.nome FROM funcionarios f JOIN contas c ON f.cpf = c.cpf WHERE ...',
        'SELECT f.nome FROM funcionarios f JOIN contas c ON f.cpf = c.cpf WHERE c.id = 60',
      ],
      pista: 'HV Consultoria em Sistemas = Heitor Vasconcelos, the Tech Lead who closed the bug ticket.',
      sucesso: `HEITOR VASCONCELOS. He read the intern's ticket, understood the flaw, closed it
as "not reproducible" and built the scam: seven straw accounts, Pix in pairs
through the API, and the money climbing the chain up to his own company.`,
    },
  ];

  const EPILOGO = `
=================== FINAL REPORT - CASE 03 ===================

 Warrant issued:

  * HEITOR VASCONCELOS (hvasconcelos), Payments Tech Lead at
    CapivaraPay. He closed the ticket describing the flaw twice
    and exploited it with 7 straw accounts: 14 pairs of Pix
    through the API, R$ 39,600, forwarded up to HV Consultoria
    em Sistemas.

 DRCC recommendations to CapivaraPay:
   1. Atomic debit: UPDATE ... SET saldo = saldo - x
      WHERE id = ? AND saldo >= x, inside a transaction.
   2. CHECK / trigger against negative balances and UNIQUE on
      id_requisicao (idempotency).
   3. Audit trigger on every balance change.
   4. View + GRANT SELECT for external access (LGPD).
   5. Indexes on the columns used by anti-fraud.
   6. A security ticket cannot be closed by whoever is
      responsible for the code.

 And the intern Bruna Lins was hired full time.

=================================================================
`;

  const INTRO = `Monday, November 23, 2026. Ten days after XCorp.
CapivaraPay, a fintech from Porto Digital, ran a partial close for
November: R$ 39,600 missing from the vault. The access logs are clean, no password leaked,
no server was breached. Customers are spending the same balance twice.

This time the problem is INSIDE the database. You will need to
understand what happens when many things run at the same time.`;

  const PROCEDURES = [
    `CREATE PROCEDURE estornar_pix(p_pix INTEGER) BEGIN
      UPDATE contas SET saldo = saldo - (SELECT valor FROM pix WHERE id = p_pix) WHERE id = (SELECT conta_destino_id FROM pix WHERE id = p_pix);
      UPDATE contas SET saldo = saldo + (SELECT valor FROM pix WHERE id = p_pix) WHERE id = (SELECT conta_origem_id FROM pix WHERE id = p_pix);
      UPDATE pix SET status = 'estornado' WHERE id = p_pix;
    END`,
  ];

  const FUNCOES = {
    mascarar_cpf: (cpf) => (cpf == null ? null : '***' + String(cpf).slice(3, 11) + '-**'),
  };

  window.SQLGAME_CASOS_EN = window.SQLGAME_CASOS_EN || {};
  window.SQLGAME_CASOS_EN['03'] = {
    id: '03',
    titulo: 'Double Pix',
    curto: 'CAPIVARAPAY',
    nivel: 'Database 2: what happens inside the database',
    disciplina: 'DB2',
    dificuldade: 3,
    sinopse: 'Customers of the fintech CapivaraPay are spending the same balance twice. There was no break-in: the flaw is in the system itself. Find it, prove it, fix it and discover who knew about it.',
    assuntos: ['Transactions', 'Concurrency', 'Isolation', 'Constraints', 'Triggers', 'Views', 'GRANT / REVOKE', 'Indexes', 'Window functions', 'Recursive queries', 'Functions and procedures', 'OLAP'],
    manchete: 'CAPIVARAPAY: CUSTOMERS SPEND THE SAME BALANCE TWICE',
    chefe: 'CHIEF IARA',
    intro: INTRO,
    capitulos: CAPITULOS,
    missoes: MISSOES,
    epilogo: EPILOGO,
    perfil: null,
    procedimentos: PROCEDURES,
    funcoes: FUNCOES,
  };
})();
