// Case 02 missions, English version. Each mission is checked by the RESULT of
// the query, not by its text: any SQL that returns the same rows is accepted.
// The database itself stays in Portuguese (table names, columns, data values).
// Functional fields (cap, tipo, lab, correta, resposta, exemplo, ordem, checar,
// exigeSubconsulta, conceito, contem, traco) are identical to the PT file.

(function () {
'use strict';
const CAPITULOS = [
  { n: 1, titulo: 'A real case', patente: 'Recruit' },
  { n: 2, titulo: 'The early hours of Friday the 13th', patente: 'Agent' },
  { n: 3, titulo: 'Follow the money', patente: 'Investigator' },
  { n: 4, titulo: 'The network of straw accounts', patente: 'Senior Investigator' },
  { n: 5, titulo: 'Tracking the ghost', patente: 'Inspector' },
  { n: 6, titulo: 'The warrant', patente: 'Detective Chief' },
  { n: 7, titulo: 'What the script changed', patente: 'Data Forensics Expert' },
];


const MISSOES = [
  // ---------------- CHAPTER 1 ----------------
  {
    cap: 1, titulo: 'Getting to know the database', conceito: 'SELECT *',
    briefing: `Agent, at the Detran case you saw the tables from the inside. Now you will
learn to ASK them QUESTIONS. In the early hours of Friday, November 13th,
Banco XCorp was hacked and someone siphoned money from several customers.
The bank gave us READ-ONLY access to their database.
You will investigate with SQL. Start with the basics: meet the customers.`,
    tarefa: 'Show ALL columns of ALL customers (table clientes, "customers").',
    resposta: 'SELECT * FROM clientes',
    dicas: [
      'To see everything in a table, use SELECT with an asterisk.',
      'Structure: SELECT * FROM <table>',
      'SELECT * FROM clientes',
    ],
    pista: 'The bank has 20 customers. Account numbers look like 0000-0.',
    sucesso: `Good. That is a query: you ask, the database answers.
Agent tip: type TABELAS to see what else is in here.`,
  },
  {
    cap: 1, titulo: 'Only what matters', conceito: 'SELECT colunas',
    briefing: `Too much on the screen, right? In an investigation we only pull what we need.`,
    tarefa: 'Show only the NAME and the ACCOUNT of every customer (columns nome and conta).',
    resposta: 'SELECT nome, conta FROM clientes',
    dicas: [
      'Replace the * with the names of the columns you want.',
      'Structure: SELECT column1, column2 FROM clientes',
      'SELECT nome, conta FROM clientes',
    ],
    pista: null,
    sucesso: `Much better. Choosing columns keeps the evidence readable.`,
  },
  {
    cap: 1, titulo: 'Peeking at the records', conceito: 'LIMIT',
    briefing: `The acessos table (access log) keeps every login and every action in the bank's system.
That is where the intruder left traces. But first, just take a peek.`,
    tarefa: 'Show the first 5 rows of the acessos table.',
    resposta: 'SELECT * FROM acessos LIMIT 5',
    dicas: [
      'There is a keyword that limits how many rows come back.',
      'Structure: SELECT * FROM acessos LIMIT <number>',
      'SELECT * FROM acessos LIMIT 5',
    ],
    pista: 'The acessos table records user (usuario), IP, date (data), time (hora), action (acao), success (sucesso, 1/0) and device (dispositivo).',
    sucesso: `Perfect. Now you know what each column holds.
Chapter 1 complete. Time to go to the crime scene.`,
  },

  // ---------------- CHAPTER 2 ----------------
  {
    cap: 2, titulo: 'The night of the attack', conceito: 'WHERE',
    briefing: `The attack happened on November 13th, 2026.
Dates here use the format 'YYYY-MM-DD', inside single quotes.`,
    tarefa: "Show all acessos from the day '2026-11-13'.",
    resposta: "SELECT * FROM acessos WHERE data = '2026-11-13'",
    dicas: [
      'You need to FILTER the rows by the data (date) column.',
      "Structure: SELECT * FROM acessos WHERE data = '...'",
      "SELECT * FROM acessos WHERE data = '2026-11-13'",
    ],
    pista: null,
    sucesso: `Look at the times: someone was in the system at 3 in the morning.
And look at the dispositivo (device) column. Nobody at the bank uses that.`,
  },
  {
    cap: 2, titulo: 'Failed attempts', conceito: 'WHERE com número',
    briefing: `When someone types the wrong password, the system records sucesso (success) = 0.
Intruders usually fail a lot before they get in.`,
    tarefa: 'Show all accesses that FAILED (sucesso equal to 0).',
    resposta: 'SELECT * FROM acessos WHERE sucesso = 0',
    dicas: [
      'Filter by the sucesso column. Numbers do not take quotes.',
      'Structure: SELECT * FROM acessos WHERE sucesso = <number>',
      'SELECT * FROM acessos WHERE sucesso = 0',
    ],
    pista: "At 02:51 someone tried to log in as 'admin', 'root' and 'mqueiroz' and failed.",
    sucesso: `Classic: they guessed generic accounts like admin and root.
But someone MANAGED to get in. We need to know who.`,
  },
  {
    cap: 2, titulo: 'Who got in?', conceito: 'AND',
    briefing: `Put the clues together: the 13th, before 6 AM, and successful.`,
    tarefa: "Show the accesses from the day '2026-11-13', before '06:00', with sucesso = 1.",
    resposta: "SELECT * FROM acessos WHERE data = '2026-11-13' AND hora < '06:00' AND sucesso = 1",
    dicas: [
      'You need THREE conditions at the same time. Join them with AND.',
      "Structure: WHERE data = '...' AND hora < '...' AND sucesso = ...",
      "SELECT * FROM acessos WHERE data = '2026-11-13' AND hora < '06:00' AND sucesso = 1",
    ],
    pista: "The intruder logged in as user 'rsantos'. Device: Linux. (SUSPECT USES LINUX)",
    traco: { sistema: 'Linux' },
    sucesso: `User rsantos. And the computer was Linux, with Firefox.
Write this down: our hacker uses LINUX. Who is rsantos?`,
  },
  {
    cap: 2, titulo: 'Who is rsantos?', conceito: 'WHERE',
    briefing: `The funcionarios table (employees) has the username of each person at the bank.`,
    tarefa: "Find in the funcionarios table who has the usuario (username) 'rsantos'.",
    resposta: "SELECT * FROM funcionarios WHERE usuario = 'rsantos'",
    dicas: [
      'Same idea as before, but on the funcionarios table.',
      "Structure: SELECT * FROM funcionarios WHERE usuario = '...'",
      "SELECT * FROM funcionarios WHERE usuario = 'rsantos'",
    ],
    pista: 'rsantos = Roberto Santos, FIRED on 09/30/2026. His account still worked!',
    sucesso: `Roberto Santos was fired in September (ativo = 0).
Even so, his password worked on the first try in the early hours. Strange...
Is he the culprit? Or did someone use his account?`,
  },
  {
    cap: 2, titulo: 'Guessing passwords', conceito: 'IN',
    briefing: `I only want to see the attempts on the generic accounts the intruder guessed.`,
    tarefa: "Show the accesses where usuario is 'admin' or 'root'.",
    resposta: "SELECT * FROM acessos WHERE usuario IN ('admin', 'root')",
    dicas: [
      'You can use OR, but there is a shortcut for lists: IN.',
      "Structure: WHERE usuario IN ('...', '...')",
      "SELECT * FROM acessos WHERE usuario IN ('admin', 'root')",
    ],
    pista: 'All the attempts came from IP 45.83.91.20.',
    sucesso: `All from the same IP: 45.83.91.20. Keep that number.`,
  },
  {
    cap: 2, titulo: 'Covering tracks', conceito: 'LIKE',
    briefing: `Hackers try to wipe the logs after the job. If they failed, it got recorded.
I do not know the exact text of the action, only that it has the word APAGAR (Portuguese for "erase").`,
    tarefa: "Show the accesses whose acao (action) contains the word 'APAGAR'.",
    resposta: "SELECT * FROM acessos WHERE acao LIKE '%APAGAR%'",
    dicas: [
      'To search for a piece of text, use LIKE with %.',
      "Structure: WHERE acao LIKE '%...%'",
      "SELECT * FROM acessos WHERE acao LIKE '%APAGAR%'",
    ],
    pista: "At 08:31, from INSIDE the bank, the employee 'dfarias' also tried to APAGAR LOGS (erase logs).",
    sucesso: `Two attempts! One from the intruder at 03:41...
and another at 08:31, from an internal IP, by user dfarias. Why would an
employee erase logs the morning after the attack?`,
  },
  {
    cap: 2, titulo: 'Suspicious files', conceito: 'LIKE',
    briefing: `The intruder uploaded some file to the server. Upload actions start with UPLOAD.`,
    tarefa: "Show the accesses whose acao STARTS with 'UPLOAD'.",
    resposta: "SELECT * FROM acessos WHERE acao LIKE 'UPLOAD%'",
    dicas: [
      'The % can go only at the end: then the text must START with what comes before it.',
      "Structure: WHERE acao LIKE '...%'",
      "SELECT * FROM acessos WHERE acao LIKE 'UPLOAD%'",
    ],
    pista: 'File sangria.py: the intruder codes in PYTHON. (SUSPECT USES PYTHON)',
    traco: { linguagem: 'Python' },
    sucesso: `sangria.py: a Python script. One more piece of the profile:
our hacker codes in PYTHON.`,
  },
  {
    cap: 2, titulo: 'Who touched the account?', conceito: 'LIKE',
    briefing: `If Roberto's password worked on the first try, maybe someone changed it before.
Look for actions that mention 'rsantos' in the text.`,
    tarefa: "Show the accesses whose acao contains 'rsantos'.",
    resposta: "SELECT * FROM acessos WHERE acao LIKE '%rsantos%'",
    dicas: [
      'It is a text-fragment search again, now on the acao column.',
      "Structure: WHERE acao LIKE '%...%'",
      "SELECT * FROM acessos WHERE acao LIKE '%rsantos%'",
    ],
    pista: "The night before, at 23:58, dfarias ALTERAR SENHA (changed the password) of rsantos. There is someone on the inside!",
    sucesso: `The night before, at 23:58, dfarias changed the password on Roberto's account.
Three hours later, the intruder got in with that account. We have someone on the INSIDE.
(And if they already had the password, why try admin and root first? Keep that question.)
Chapter 2 complete. Now let's go after the money.`,
  },

  // ---------------- CHAPTER 3 ----------------
  {
    cap: 3, titulo: 'Unexplained transfers', conceito: 'IS NULL',
    briefing: `Every normal transfer has a description: "Aluguel" (rent), "Pizza"...
The intruder's script did not fill in that field. It stayed empty: NULL.
The table is transferencias (transfers), and the column is descricao (description).`,
    tarefa: 'Show the transferencias whose descricao is empty (NULL).',
    resposta: 'SELECT * FROM transferencias WHERE descricao IS NULL',
    armadilhas: [{ contem: '= NULL', msg: 'Careful: "= NULL" never works, because NULL is not equal to anything. Use IS NULL.' }],
    dicas: [
      'NULL is special: you do not compare it with =.',
      'Structure: WHERE column IS NULL',
      'SELECT * FROM transferencias WHERE descricao IS NULL',
    ],
    pista: 'The fraudulent transfers have descricao NULL, all in the early hours of the 13th.',
    sucesso: `We found the transfers from the scam. From 03:03 to 03:38, one after another.`,
  },
  {
    cap: 3, titulo: 'Largest to smallest', conceito: 'ORDER BY',
    briefing: `I want to see those scam transfers sorted by amount (valor), largest first.`,
    tarefa: 'Show the transferencias with descricao NULL, sorted by valor from LARGEST to SMALLEST.',
    resposta: 'SELECT * FROM transferencias WHERE descricao IS NULL ORDER BY valor DESC',
    ordem: true,
    dicas: [
      'Use the same filter as the previous mission and add a sort.',
      'Structure: ... WHERE descricao IS NULL ORDER BY valor DESC',
      'SELECT * FROM transferencias WHERE descricao IS NULL ORDER BY valor DESC',
    ],
    pista: 'No transfer went over R$ 10,000: that is the amount where the bank alarm goes off.',
    sucesso: `See? The largest is R$ 9,990. None reaches R$ 10,000, which is when the
bank alarm triggers. Whoever did this knew the internal rules.`,
  },
  {
    cap: 3, titulo: 'How many were there?', conceito: 'COUNT',
    briefing: `The judge will ask: how many fraudulent transfers were made?
I do not want you to count on the screen. I want the database to count.`,
    tarefa: 'COUNT how many transferencias have descricao NULL.',
    resposta: 'SELECT COUNT(*) FROM transferencias WHERE descricao IS NULL',
    dicas: [
      'There is a function that counts rows.',
      'Structure: SELECT COUNT(*) FROM ... WHERE ...',
      'SELECT COUNT(*) FROM transferencias WHERE descricao IS NULL',
    ],
    pista: 'There were 12 fraudulent transfers.',
    sucesso: `12 transfers. Noted in the report.`,
  },
  {
    cap: 3, titulo: 'The size of the hole', conceito: 'SUM',
    briefing: `And how much money left, in total?`,
    tarefa: 'SUM the valor of all transferencias with descricao NULL.',
    resposta: 'SELECT SUM(valor) FROM transferencias WHERE descricao IS NULL',
    dicas: [
      'COUNT counts rows. To add up values, the function is a different one.',
      'Structure: SELECT SUM(column) FROM ... WHERE ...',
      'SELECT SUM(valor) FROM transferencias WHERE descricao IS NULL',
    ],
    pista: 'Total siphoned: R$ 116,340.00.',
    sucesso: `R$ 116,340.00 in a little over half an hour. Where did that money go?`,
  },
  {
    cap: 3, titulo: 'Where did it go?', conceito: 'DISTINCT',
    briefing: `The money went to a few destination accounts, but they repeat.
I want the list WITHOUT repeats.`,
    tarefa: 'Show the destination accounts (conta_destino) of the transferencias with descricao NULL, without repeating.',
    resposta: 'SELECT DISTINCT conta_destino FROM transferencias WHERE descricao IS NULL',
    dicas: [
      'There is a keyword that removes repeated rows. It goes right after SELECT.',
      'Structure: SELECT DISTINCT column FROM ... WHERE ...',
      'SELECT DISTINCT conta_destino FROM transferencias WHERE descricao IS NULL',
    ],
    pista: 'The money went to 3 accounts: 7781-2, 4410-9 and 9932-0.',
    sucesso: `Only three accounts received everything. In police slang, these are "straw" accounts
(laranjas, "oranges").
Chapter 3 complete.`,
  },

  // ---------------- CHAPTER 4 ----------------
  {
    cap: 4, titulo: 'How much each straw account got', conceito: 'GROUP BY',
    briefing: `For each destination account, I want the total it received in the scam.`,
    tarefa: 'Show conta_destino and the SUM of valor, grouping by conta_destino (only transferencias with descricao NULL).',
    resposta: 'SELECT conta_destino, SUM(valor) FROM transferencias WHERE descricao IS NULL GROUP BY conta_destino',
    dicas: [
      'You want a total PER account. That is grouping.',
      'Structure: SELECT conta_destino, SUM(valor) FROM ... WHERE ... GROUP BY conta_destino',
      'SELECT conta_destino, SUM(valor) FROM transferencias WHERE descricao IS NULL GROUP BY conta_destino',
    ],
    pista: null,
    sucesso: `Two accounts got almost R$ 49 thousand each. Account 4410-9 got less,
but do not forget it.`,
  },
  {
    cap: 4, titulo: 'The main accounts', conceito: 'HAVING',
    briefing: `I only want the accounts that received 3 or more of the scam transfers.`,
    tarefa: 'Show conta_destino and the NUMBER of transfers (descricao NULL), only for accounts with 3 or more.',
    resposta: 'SELECT conta_destino, COUNT(*) FROM transferencias WHERE descricao IS NULL GROUP BY conta_destino HAVING COUNT(*) >= 3',
    dicas: [
      'Group by account and count. Then filter the GROUPS (not the rows).',
      'Structure: ... GROUP BY conta_destino HAVING COUNT(*) >= 3',
      'SELECT conta_destino, COUNT(*) FROM transferencias WHERE descricao IS NULL GROUP BY conta_destino HAVING COUNT(*) >= 3',
    ],
    pista: 'Accounts 7781-2 and 9932-0 received 5 transfers each.',
    sucesso: `7781-2 and 9932-0, five transfers each. Those are the main accounts.`,
  },
  {
    cap: 4, titulo: 'Brute force', conceito: 'HAVING',
    briefing: `Let's confirm where the attack came from. Group the failed attempts by IP.`,
    tarefa: 'Show the ip and the number of accesses that failed (sucesso = 0), only for IPs with 3 or more failures.',
    resposta: 'SELECT ip, COUNT(*) FROM acessos WHERE sucesso = 0 GROUP BY ip HAVING COUNT(*) >= 3',
    dicas: [
      'First WHERE (failures only), then GROUP BY ip, then HAVING.',
      'Structure: SELECT ip, COUNT(*) FROM acessos WHERE ... GROUP BY ip HAVING ...',
      'SELECT ip, COUNT(*) FROM acessos WHERE sucesso = 0 GROUP BY ip HAVING COUNT(*) >= 3',
    ],
    pista: 'IP 45.83.91.20 failed 6 times: 5 wrong logins and one attempt to erase the logs.',
    sucesso: `Six failures from the same IP: five wrong logins in a row (brute force)
and one attempt to erase the logs.
Chapter 4 complete. Time to find out WHERE that IP is.`,
  },

  // ---------------- CHAPTER 5 ----------------
  {
    cap: 5, titulo: 'Where is that IP?', conceito: 'WHERE',
    briefing: `The ips table says which city (cidade) each address is in.`,
    tarefa: "Show the data for ip '45.83.91.20' in the ips table.",
    resposta: "SELECT * FROM ips WHERE ip = '45.83.91.20'",
    dicas: [
      'It is a simple WHERE, on the ips table.',
      "Structure: SELECT * FROM ips WHERE ip = '...'",
      "SELECT * FROM ips WHERE ip = '45.83.91.20'",
    ],
    pista: 'IP 45.83.91.20 is a VPN in Amsterdam. The real city is still hidden.',
    sucesso: `Amsterdam... but the tipo (type) is "vpn". A VPN hides the real location.
The hacker is NOT necessarily in Amsterdam. We need a slip-up.`,
  },
  {
    cap: 5, titulo: 'The VPN dropped', conceito: 'JOIN',
    briefing: `Cross rsantos's accesses on the 13th with the ips table, to see the city of each action.
Both tables have the ip column in common.`,
    tarefa: "Show hora, acao, ip and cidade of the accesses by usuario 'rsantos' on the day '2026-11-13' (JOIN acessos with ips).",
    resposta: "SELECT a.hora, a.acao, a.ip, i.cidade FROM acessos a JOIN ips i ON a.ip = i.ip WHERE a.usuario = 'rsantos' AND a.data = '2026-11-13'",
    dicas: [
      'Join acessos and ips on the ip column. Use aliases (a and i) so you do not get confused.',
      'Structure: SELECT a.hora, a.acao, a.ip, i.cidade FROM acessos a JOIN ips i ON a.ip = i.ip WHERE ...',
      "SELECT a.hora, a.acao, a.ip, i.cidade FROM acessos a JOIN ips i ON a.ip = i.ip WHERE a.usuario = 'rsantos' AND a.data = '2026-11-13'",
    ],
    pista: 'At 03:01 the VPN dropped and the real IP showed up: FLORIANÓPOLIS. (SUSPECT LIVES IN FLORIANÓPOLIS)',
    traco: { cidade: 'Florianópolis' },
    sucesso: `GOT IT! At 03:01 the VPN dropped for a minute and the real IP leaked: Florianópolis.
Our hacker lives in FLORIANÓPOLIS.`,
  },
  {
    cap: 5, titulo: 'The account owners', conceito: 'JOIN',
    briefing: `Who owns the accounts that received the money?
The transfer's conta_destino is a customer's account.`,
    tarefa: 'Show, without repeating, conta_destino, nome and cidade of the customers who received transferencias with descricao NULL.',
    resposta: 'SELECT DISTINCT t.conta_destino, c.nome, c.cidade FROM transferencias t JOIN clientes c ON t.conta_destino = c.conta WHERE t.descricao IS NULL',
    dicas: [
      'Join transferencias with clientes: conta_destino on one side equals conta on the other.',
      'Structure: SELECT DISTINCT t.conta_destino, c.nome, c.cidade FROM transferencias t JOIN clientes c ON ... WHERE ...',
      'SELECT DISTINCT t.conta_destino, c.nome, c.cidade FROM transferencias t JOIN clientes c ON t.conta_destino = c.conta WHERE t.descricao IS NULL',
    ],
    pista: 'Straw accounts: Juliana Prado (Florianópolis, customer since 10/29) and DIEGO FARIAS (Recife).',
    sucesso: `Juliana Prado, from Florianópolis, opened her account two weeks before the scam.
The IP that leaked is also from Florianópolis, but it is not hers: the carrier says it
belongs to another address, and she is not in the hacker registry.
And Diego Farias... that name rings a bell. But wait: there were THREE accounts.
Why did only two show up?`,
  },
  {
    cap: 5, titulo: 'The missing account', conceito: 'LEFT JOIN',
    briefing: `A regular JOIN hides rows with no match. I want to see all three accounts,
even the one that does not belong to any customer of the bank.`,
    tarefa: 'Show, without repeating, conta_destino and the customer nome for the transferencias with descricao NULL, including accounts with NO owner in the bank.',
    resposta: 'SELECT DISTINCT t.conta_destino, c.nome FROM transferencias t LEFT JOIN clientes c ON t.conta_destino = c.conta WHERE t.descricao IS NULL',
    dicas: [
      'Replace JOIN with a type of join that keeps all rows from the left table.',
      'Structure: ... FROM transferencias t LEFT JOIN clientes c ON t.conta_destino = c.conta WHERE ...',
      'SELECT DISTINCT t.conta_destino, c.nome FROM transferencias t LEFT JOIN clientes c ON t.conta_destino = c.conta WHERE t.descricao IS NULL',
    ],
    pista: 'Account 9932-0 is not from XCorp (nome NULL): it belongs to a bank abroad. Cooperation request sent.',
    sucesso: `9932-0 came back with nome NULL: it is not an XCorp account. It is at a bank abroad.
I already sent the international cooperation request. Back to Diego.`,
  },
  {
    cap: 5, titulo: 'Employee and customer', conceito: 'JOIN',
    briefing: `I have a hunch. Cross funcionarios with clientes by name.`,
    tarefa: 'Show the employee nome and usuario and the customer conta, for people who are both employee and customer (JOIN on name).',
    resposta: 'SELECT f.nome, f.usuario, c.conta FROM funcionarios f JOIN clientes c ON f.nome = c.nome',
    dicas: [
      'Join funcionarios and clientes using the nome column in both.',
      'Structure: SELECT f.nome, f.usuario, c.conta FROM funcionarios f JOIN clientes c ON f.nome = c.nome',
      'SELECT f.nome, f.usuario, c.conta FROM funcionarios f JOIN clientes c ON f.nome = c.nome',
    ],
    pista: 'Diego Farias (username dfarias, IT technician) owns account 4410-9, which received R$ 18,900.',
    sucesso: `Diego Farias: support technician, username dfarias, owner of account 4410-9.
He changed Roberto's password, got part of the money and tried to erase the logs.
Chapter 5 complete. Only the hacker is left.`,
  },

  // ---------------- CHAPTER 6 ----------------
  {
    cap: 6, titulo: 'Suspects in the city', conceito: 'Subconsulta',
    briefing: `The suspeitos table (suspects) is our registry of known hackers.
I want the suspects who live in the city of the residential IP that leaked,
but WITHOUT typing the city name: let a subquery look it up in the ips table.`,
    tarefa: "Show the suspects whose cidade equals the cidade of the IP with tipo 'residencial' (use a subquery).",
    resposta: "SELECT * FROM suspeitos WHERE cidade = (SELECT cidade FROM ips WHERE tipo = 'residencial')",
    exigeSubconsulta: true,
    dicas: [
      'The inner SELECT finds the city; the outer one uses that city in the WHERE.',
      "Structure: SELECT * FROM suspeitos WHERE cidade = (SELECT cidade FROM ips WHERE tipo = '...')",
      "SELECT * FROM suspeitos WHERE cidade = (SELECT cidade FROM ips WHERE tipo = 'residencial')",
    ],
    pista: null,
    sucesso: `Four suspects in Florianópolis. We need to narrow it down.`,
  },
  {
    cap: 6, titulo: 'The straw accounts, again', conceito: 'Subconsulta',
    briefing: `For the report: list the names of the customers whose accounts received money from the scam,
using IN with a subquery.`,
    tarefa: 'Show the nome of the customers whose conta is in the list of conta_destino from the transferencias with descricao NULL.',
    resposta: 'SELECT nome FROM clientes WHERE conta IN (SELECT conta_destino FROM transferencias WHERE descricao IS NULL)',
    exigeSubconsulta: true,
    dicas: [
      'The subquery returns a list of accounts. Use IN to test whether the customer account is in it.',
      'Structure: SELECT nome FROM clientes WHERE conta IN (SELECT conta_destino FROM ... WHERE ...)',
      'SELECT nome FROM clientes WHERE conta IN (SELECT conta_destino FROM transferencias WHERE descricao IS NULL)',
    ],
    pista: 'Report: Diego Farias and Juliana Prado received money from the scam.',
    sucesso: `Report done. Now, the grand finale.`,
  },
  {
    cap: 6, titulo: 'The arrest warrant', conceito: 'Tudo junto',
    briefing: `Open your dossier (command PISTAS, "clues"). You gathered three traits of the hacker.
Use all of them to find ONE person in the suspeitos table.
If more than one comes back, a filter is missing. If the wrong person comes back, the judge will not sign.`,
    tarefa: 'Find in the suspeitos table the ONLY suspect who matches all the clues in the dossier.',
    resposta: "SELECT * FROM suspeitos WHERE cidade = 'Florianópolis' AND sistema = 'Linux' AND linguagem = 'Python'",
    checar: { umaLinhaCom: ['Lívia Torres', 'Byte Fantasma'] },
    armadilhas: [
      { contem: 'Zumbi', msg: 'Zumbi lives in Amsterdam... but Amsterdam was just the VPN! Remember where the real IP leaked.' },
      { contem: 'Sombra', msg: 'Sombra lives in Recife. The attack did not come from Recife: check the city in the dossier.' },
      { contem: 'Nébula', msg: 'Nébula lives in Curitiba. You are missing a filter on the city.' },
    ],
    dicas: [
      'Type PISTAS and look at the three traits: city (cidade), system (sistema) and language (linguagem).',
      "Structure: SELECT * FROM suspeitos WHERE cidade = '...' AND sistema = '...' AND linguagem = '...'",
      "SELECT * FROM suspeitos WHERE cidade = 'Florianópolis' AND sistema = 'Linux' AND linguagem = 'Python'",
    ],
    pista: 'HACKER IDENTIFIED: Lívia Torres, the "Byte Fantasma" (Ghost Byte).',
    sucesso: `It is her. Lívia Torres, known as "Byte Fantasma".
Florianópolis, Linux, Python, bank intrusion specialist.`,
  },

  // ---------------- CHAPTER 7: modifications (DML) ----------------
  {
    cap: 7, titulo: 'The command log', conceito: 'DML',
    briefing: `Before closing the report, the bank asks for one thing: to know EXACTLY what the
sangria.py script changed in the data. The bank logs every modification command
in the log_sql table: who, when, the text of the command and whether it worked.`,
    tarefa: "Show all commands in log_sql run by the usuario 'rsantos'.",
    resposta: "SELECT * FROM log_sql WHERE usuario = 'rsantos'",
    dicas: [
      'It is a simple WHERE, on the log_sql table.',
      "Structure: SELECT * FROM log_sql WHERE usuario = '...'",
      "SELECT * FROM log_sql WHERE usuario = 'rsantos'",
    ],
    pista: 'The script ran INSERT on transferencias and UPDATE on clientes, in pairs.',
    sucesso: `Look at the comando (command) column. These are not SELECTs: they are commands that CHANGE data.
INSERT, UPDATE and DELETE are the part of DML that modifies. Let's understand each one.`,
  },
  {
    cap: 7, tipo: 'escolha', titulo: 'Reading an UPDATE', conceito: 'UPDATE e DELETE',
    briefing: `One of the script's commands was this:

    UPDATE clientes SET saldo = saldo - 9800 WHERE conta = '9011-5';`,
    tarefa: 'What did this command do? Answer A, B, C or D.',
    opcoes: {
      A: 'It created a new account with a balance of R$ 9,800.',
      B: 'It took R$ 9,800 off the balance of account 9011-5, and only that account.',
      C: 'It took R$ 9,800 off the balance of all customers.',
      D: 'It showed the balance of account 9011-5 minus 9,800, without changing anything.',
    },
    correta: 'B',
    porque: {
      A: 'Creating a new row is INSERT. UPDATE changes rows that already exist.',
      B: 'Right. SET says what changes (saldo becomes saldo - 9800); WHERE says in which rows.',
      C: 'It would be like that if there were NO WHERE. The WHERE limits it to account 9011-5.',
      D: 'That would be a SELECT saldo - 9800 ... UPDATE actually saves the change.',
    },
    dicas: ['Look at the WHERE.', 'SET changes, WHERE chooses the rows.', 'Answer: B'],
    pista: 'UPDATE ... SET ... WHERE: changes columns in the rows that pass the WHERE.',
    sucesso: `Exactly. And the script did this right after each fake transfer.`,
  },
  {
    cap: 7, tipo: 'escolha', titulo: 'Reading an INSERT', conceito: 'DML',
    briefing: `And this other one, always before the UPDATE:

    INSERT INTO transferencias
    VALUES (9, '9011-5', '7781-2', 9800, '2026-11-13', '03:03', NULL);`,
    tarefa: 'What did this command do? Answer A, B, C or D.',
    opcoes: {
      A: 'It added a new row to the transferencias table, with an empty description.',
      B: 'It changed transfer number 9, which already existed.',
      C: 'It created the transferencias table.',
      D: 'It moved the money by itself, with nothing else needed.',
    },
    correta: 'A',
    porque: {
      A: 'Right. INSERT adds rows. The values go in column order, and the NULL went into descricao.',
      B: 'Changing an existing row is UPDATE. INSERT always creates a new row.',
      C: 'Creating a table is CREATE TABLE, a DDL command, like in the Detran case.',
      D: 'The INSERT only recorded the transfer. The UPDATEs after it are what touched the balances.',
    },
    dicas: ['INSERT = to insert.', 'Remember why the scam transfers had descricao NULL.', 'Answer: A'],
    pista: 'INSERT INTO table VALUES (...): creates a new row.',
    sucesso: `That is why the scam transfers had a NULL description: the script sent NULL.`,
  },
  {
    cap: 7, titulo: 'Before and after', conceito: 'EXCEPT e INTERSECT',
    briefing: `The bank kept a copy of the customers from before the attack: backup_clientes.
Compare before with after. EXCEPT returns the rows of the first SELECT
that do NOT appear in the second.`,
    tarefa: 'Show id, nome and saldo of the customers in the backup that are NOT the same in the current clientes table (use EXCEPT).',
    resposta: 'SELECT id, nome, saldo FROM backup_clientes EXCEPT SELECT id, nome, saldo FROM clientes',
    dicas: [
      'Two SELECTs with the same columns, joined by EXCEPT.',
      'Structure: SELECT id, nome, saldo FROM backup_clientes EXCEPT SELECT ... FROM clientes',
      'SELECT id, nome, saldo FROM backup_clientes EXCEPT SELECT id, nome, saldo FROM clientes',
    ],
    pista: '12 customers had their balance changed: 10 lost money, 2 (Juliana and Diego) gained.',
    sucesso: `Twelve balances changed. Ten accounts lost money and two gained:
Juliana's and Diego's. The numbers match the log.`,
  },
  {
    cap: 7, titulo: 'What did not change', conceito: 'EXCEPT e INTERSECT',
    briefing: `Now the opposite: which customers are the SAME before and after?
INTERSECT returns only the rows that appear in both SELECTs.`,
    tarefa: 'Show id, nome and saldo of the customers that are identical in clientes and backup_clientes (use INTERSECT).',
    resposta: 'SELECT id, nome, saldo FROM clientes INTERSECT SELECT id, nome, saldo FROM backup_clientes',
    dicas: [
      'Same idea, swapping EXCEPT for INTERSECT.',
      'Structure: SELECT id, nome, saldo FROM clientes INTERSECT SELECT ... FROM backup_clientes',
      'SELECT id, nome, saldo FROM clientes INTERSECT SELECT id, nome, saldo FROM backup_clientes',
    ],
    pista: '8 customers were not affected.',
    sucesso: `Eight customers untouched. 12 + 8 = 20: everyone accounted for.`,
  },
  {
    cap: 7, tipo: 'escolha', titulo: 'The DELETE that failed', conceito: 'UPDATE e DELETE',
    briefing: `At the end, the script tried this, and the database DENIED it for lack of permission:

    DELETE FROM acessos;`,
    tarefa: 'If it had worked, what would have happened? Answer A, B, C or D.',
    opcoes: {
      A: 'The acessos table would stop existing.',
      B: 'Only the rows of user rsantos would be erased.',
      C: 'ALL rows in acessos would be erased, and the table would be left empty.',
      D: 'Nothing, because DELETE needs a WHERE to work.',
    },
    correta: 'C',
    porque: {
      A: 'Making the table disappear is DROP TABLE (DDL). DELETE erases rows and leaves the table, empty.',
      B: "For that you would need WHERE usuario = 'rsantos'. Without WHERE, it applies to all rows.",
      C: 'Right. DELETE without WHERE erases everything. That is why the golden rule: write the WHERE first.',
      D: 'WHERE is optional, and that is the danger: without it, the command applies to the whole table.',
    },
    dicas: ['Without WHERE, which rows are hit?', 'DELETE erases rows, DROP erases the table.', 'Answer: C'],
    pista: 'DELETE without WHERE erases all rows. Only the missing permission saved the evidence.',
    sucesso: `Exactly. What saved the evidence was the database permission, not the hacker.`,
  },
  {
    cap: 7, lab: true, titulo: 'Recording the refund', conceito: 'DML',
    briefing: `The judge ordered the money returned to customer Sofia Cardoso (account 9011-5), who lost
R$ 19,700, taken from Juliana's account (7781-2). First, record the refund.
You are in the LAB: a copy of the database where changes are allowed.
Made a mistake? Type RESET to put the copy back to the original.`,
    tarefa: "Insert into transferencias the row: id 21, origin '7781-2', destination '9011-5', valor 19700, data '2026-11-14', hora '10:00', descricao 'Estorno judicial'.",
    exemplo: "INSERT INTO transferencias VALUES (21, '7781-2', '9011-5', 19700, '2026-11-14', '10:00', 'Estorno judicial')",
    verificar: ({ run }) => {
      const r = run('SELECT conta_origem, conta_destino, valor, descricao FROM transferencias WHERE id = 21').values[0];
      if (!r) return { ok: false, motivo: 'There is no transfer with id 21 yet.' };
      if (r[0] !== '7781-2' || r[1] !== '9011-5') return { ok: false, motivo: 'Check origin and destination: it leaves 7781-2 and goes to 9011-5.' };
      if (Number(r[2]) !== 19700) return { ok: false, motivo: 'The amount (valor) must be 19700.' };
      if (!/estorno/i.test(r[3] || '')) return { ok: false, motivo: "The description must be 'Estorno judicial' (Portuguese for \"judicial refund\")." };
      return { ok: true };
    },
    dicas: [
      'INSERT INTO table VALUES (...), with the values in column order (use ESTRUTURA transferencias).',
      "Text goes in single quotes, numbers without quotes: (21, '7781-2', '9011-5', 19700, ...)",
      "INSERT INTO transferencias VALUES (21, '7781-2', '9011-5', 19700, '2026-11-14', '10:00', 'Estorno judicial')",
    ],
    pista: 'Refund recorded in the lab (transfer 21).',
    sucesso: `Recorded. Now the balance.`,
  },
  {
    cap: 7, lab: true, titulo: 'Giving back the balance', conceito: 'UPDATE e DELETE',
    briefing: `Now give the R$ 19,700 back to the balance of account 9011-5. ONLY that account.
(Lab: RESET puts it back to the original.)`,
    tarefa: "Increase by 19700 the saldo (balance) of account '9011-5' in the clientes table, without touching any other account.",
    exemplo: "UPDATE clientes SET saldo = saldo + 19700 WHERE conta = '9011-5'",
    verificar: ({ run, orig }) => {
      const sofia = run("SELECT saldo FROM clientes WHERE conta = '9011-5'").values[0][0];
      const outros = "SELECT id, saldo FROM clientes WHERE conta <> '9011-5' ORDER BY id";
      if (JSON.stringify(run(outros).values) !== JSON.stringify(orig(outros).values)) {
        return { ok: false, motivo: 'Other accounts changed! Did you forget the WHERE? Type RESET and try again.' };
      }
      if (Math.abs(sofia - 279700) > 0.001) return { ok: false, motivo: `The balance of 9011-5 is ${sofia}. It should end up at 279700 (260000 + 19700).` };
      return { ok: true };
    },
    dicas: [
      'UPDATE ... SET saldo = saldo + ... WHERE ...',
      "Do not forget WHERE conta = '9011-5', or everyone gets money.",
      "UPDATE clientes SET saldo = saldo + 19700 WHERE conta = '9011-5'",
    ],
    pista: "Sofia's balance restored in the lab: R$ 279,700.",
    sucesso: `Balance back to what it was before the attack. The bank will repeat this for the other accounts.
In a real bank, the debit on Juliana's account goes in together, in the SAME transaction:
either both things happen, or neither. That is a topic for Case 03.`,
  },
  {
    cap: 7, lab: true, titulo: 'Cleaning the noise', conceito: 'UPDATE e DELETE',
    briefing: `Last task. For the report, forensics wants to remove from the analysis copy the two
failed login attempts by the intern tlins (typing mistakes, unrelated to
the case). Only those two rows.
(Lab: RESET puts it back to the original.)`,
    tarefa: "Delete from the acessos table the rows of usuario 'tlins' with sucesso = 0.",
    exemplo: "DELETE FROM acessos WHERE usuario = 'tlins' AND sucesso = 0",
    verificar: ({ run }) => {
      const total = run('SELECT COUNT(*) FROM acessos').values[0][0];
      const falhas = run("SELECT COUNT(*) FROM acessos WHERE usuario = 'tlins' AND sucesso = 0").values[0][0];
      if (total < 36) return { ok: false, motivo: `Only ${total} rows left: you deleted too much! Type RESET. Use both conditions in the WHERE.` };
      if (falhas > 0) return { ok: false, motivo: "tlins's failed attempts are still there." };
      return total === 36 ? { ok: true } : { ok: false, motivo: 'Something different happened. Type RESET and try again.' };
    },
    dicas: [
      'DELETE FROM table WHERE condition. Here there are TWO conditions.',
      "WHERE usuario = 'tlins' AND sucesso = 0",
      "DELETE FROM acessos WHERE usuario = 'tlins' AND sucesso = 0",
    ],
    pista: 'Noise removed from the analysis copy.',
    sucesso: `Two rows, not one more. Now you know how to read AND write modifications.
Case closed.`,
  },
];

const EPILOGO = `
=================== FINAL REPORT - CASE 02 ===================

 Warrants issued by the judge of the 4th Criminal Court:

  * LÍVIA TORRES ("Byte Fantasma") - arrested in Florianópolis.
    On her laptop: the file sangria.py.

  * DIEGO FARIAS (dfarias) - arrested in Recife.
    Changed a former employee's password, received R$ 18,900 and tried
    to erase the logs. Met Lívia on a hacker forum.
    The attempts with admin and root were a smokescreen, to make
    the attack look like an outside job.

  * JULIANA PRADO - opened account 7781-2 at Lívia's request,
    in exchange for R$ 2,000. She will answer as a straw account holder.

  * ROBERTO SANTOS - innocent. His account should have been
    blocked in September and was not. The bank has been notified.

 * REFUNDS - the bank used your modification report to
    return the money to the 10 affected accounts.

 Lesson for XCorp: block the accounts of people who leave the company.
 Lesson for you: SQL is a magnifying glass. Whoever knows how to ask, finds.

=================================================================
`;

const INTRO = `Friday, November 13th, 2026. 8:40 AM.
The DRCC phone rings: Banco XCorp woke up R$ 116 thousand short.
No alarm went off. Nobody saw anything. But banks keep a record of everything,
and everything is in a database.

The case is yours now. Your weapon is SQL.`;

window.SQLGAME_CASOS_EN = window.SQLGAME_CASOS_EN || {};
window.SQLGAME_CASOS_EN['02'] = {
  id: '02',
  titulo: 'Friday the 13th at Banco XCorp',
  curto: 'XCORP',
  nivel: 'DML: queries (SELECT through JOIN and subqueries) and modifications',
  disciplina: 'DB1',
  dificuldade: 2,
  sinopse: "In the early hours of Friday the 13th, someone got into Banco XCorp's system and siphoned R$ 116 thousand without setting off a single alarm. The bank's records keep everything. You just need to know how to ask.",
  assuntos: ['SELECT', 'WHERE', 'LIKE', 'IN', 'IS NULL', 'ORDER BY', 'COUNT / SUM', 'DISTINCT', 'GROUP BY', 'HAVING', 'JOIN', 'LEFT JOIN', 'Subqueries', 'EXCEPT / INTERSECT', 'INSERT / UPDATE / DELETE'],
  manchete: 'BANCO XCORP: R$ 116 THOUSAND SIPHONED IN THE EARLY HOURS OF FRIDAY THE 13TH',
  chefe: 'CHIEF IARA',
  intro: INTRO,
  capitulos: CAPITULOS,
  missoes: MISSOES,
  epilogo: EPILOGO,
  perfil: {
    titulo: 'HACKER PROFILE',
    campos: [['cidade', 'city'], ['sistema', 'system'], ['linguagem', 'language']],
  },
};
})();
