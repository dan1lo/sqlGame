// Case 04 missions (English) — "Operation Quotes" (SQL Injection).
// Last case of the track (after Cases 01 to 03). Mixes three mission types:
//   type 'sql'     (default) the player writes a SELECT, like Case 01
//   type 'form'    the player fills in a form of the vulnerable site (FORM command)
//                  and the game shows the query the server built
//   type 'escolha' multiple choice about defense (answer with A, B, C or D)
//
// 'form' missions use `aceitar({ res, erro, entradas })` -> { ok, motivo }
// and `exemplo` (an input that works; used in the ANSWER KEY and in tests).
// 'escolha' missions use `opcoes` (letter -> text), `correta` and `porque` (letter -> explanation).
(function () {
  'use strict';

  const LOGIN = {
    url: 'lojamandacaru.com.br/login',
    campos: ['login', 'senha'],
    template: "SELECT id, login, perfil FROM usuarios WHERE login = '{login}' AND senha = '{senha}'",
    tela: (res) => res.values.length
      ? `ACCESS GRANTED. Hello, ${res.values[0][1]} (profile: ${res.values[0][2]}).`
      : 'Invalid username or password.',
  };
  const LOGIN_CORRIGIDO = Object.assign({}, LOGIN, {
    url: 'lojamandacaru.com.br/login  (FIXED VERSION)',
    template: 'SELECT id, login, perfil FROM usuarios WHERE login = ? AND senha = ?',
    parametrizado: true,
  });
  const BUSCA = {
    url: 'lojamandacaru.com.br/busca',
    campos: ['busca'],
    template: "SELECT nome, preco FROM produtos WHERE nome LIKE '%{busca}%'",
    tela: (res) => `${res.values.length} result(s) in the search.`,
  };

  const temAspa = (e) => Object.values(e).some((v) => v.includes("'"));
  const valores = (res) => res.values.flat().map(String);
  const nao = (motivo) => ({ ok: false, motivo });
  const sim = { ok: true };

  const CAPITULOS = [
    { n: 1, titulo: 'The leak', patente: 'Junior Forensic Analyst' },
    { n: 2, titulo: 'Lab: the back door', patente: 'Forensic Analyst' },
    { n: 3, titulo: 'Lab: the UNION leak', patente: 'Pentester' },
    { n: 4, titulo: 'Closing the door', patente: 'Security Specialist' },
    { n: 5, titulo: 'Who is Apostrophe?', patente: 'Incident Response Chief' },
  ];

  const MISSOES = [
    // ---------------- CHAPTER 1: log forensics ----------------
    {
      cap: 1, titulo: 'Server errors', conceito: 'WHERE',
      briefing: `New case, this time from an online store. Loja Mandacaru,
an electronics shop, found its customer data for sale on a forum. Logins and PASSWORDS
(senhas). The seller signs as "Apóstrofo" (Apostrophe). We have a copy of the site's
database and a log of everything visitors typed into the forms (table requisicoes, "requests").
Start with the obvious: when the server breaks, it logs status 500.`,
      tarefa: 'Show the requests with status equal to 500.',
      resposta: 'SELECT * FROM requisicoes WHERE status = 500',
      dicas: [
        'A simple filter on a number, like in Case 02.',
        'Structure: SELECT * FROM requisicoes WHERE status = ...',
        'SELECT * FROM requisicoes WHERE status = 500',
      ],
      pista: 'The 500 errors happen when someone types a single quote (\') in the fields.',
      sucesso: `Look at the valor (value) column: every error has a single quote (').
Even a regular customer who searched for "waterproof headphones" ("fone à prova d'água")
crashed the page. That is not normal. A well-built site accepts quotes without breaking.`,
    },
    {
      cap: 1, titulo: 'Hunting quotes', conceito: 'Aspas dentro de texto',
      briefing: `I want every request that has a quote in its value.
Problem: the quote is exactly what CLOSES a text in SQL. How do you search for it?`,
      tarefa: "Show the requests whose value contains a single quote (').",
      resposta: "SELECT * FROM requisicoes WHERE valor LIKE '%''%'",
      dicas: [
        'Use LIKE with %. The trick is to write the quote INSIDE the LIKE text.',
        "Inside an SQL text, one quote is written as TWO quotes in a row: ''",
        "SELECT * FROM requisicoes WHERE valor LIKE '%''%'",
      ],
      pista: "To write a quote inside an SQL text, double it: ''",
      sucesso: `Nine requests. Look at things like ' OR '1'='1 and UNION SELECT.
This has a name: SQL INJECTION. Someone was typing CODE into the forms.`,
    },
    {
      cap: 1, titulo: 'Where did it come from?', conceito: 'HAVING',
      briefing: `One lone quote can be a clumsy customer. Many quotes from the same IP cannot.`,
      tarefa: 'Show the ip and the NUMBER of requests with a quote in the value, only for IPs with more than 1.',
      resposta: "SELECT ip, COUNT(*) FROM requisicoes WHERE valor LIKE '%''%' GROUP BY ip HAVING COUNT(*) > 1",
      dicas: [
        'Same filter as the previous mission, plus GROUP BY ip and HAVING.',
        "Structure: SELECT ip, COUNT(*) FROM requisicoes WHERE valor LIKE '%''%' GROUP BY ip HAVING ...",
        "SELECT ip, COUNT(*) FROM requisicoes WHERE valor LIKE '%''%' GROUP BY ip HAVING COUNT(*) > 1",
      ],
      pista: 'IP 191.252.7.44 made 8 injection attempts.',
      sucesso: `191.252.7.44: eight attempts. That is our Apostrophe.`,
    },
    {
      cap: 1, titulo: 'The timeline', conceito: 'ORDER BY',
      briefing: `I want to see the attack in the order it happened, step by step.`,
      tarefa: "Show hora (time), pagina (page) and valor (value) of the requests from ip '191.252.7.44' on date '2026-12-02', in time order.",
      resposta: "SELECT hora, pagina, valor FROM requisicoes WHERE ip = '191.252.7.44' AND data = '2026-12-02' ORDER BY hora",
      ordem: true,
      dicas: [
        'Two conditions with AND, then ORDER BY.',
        "Structure: SELECT hora, pagina, valor FROM requisicoes WHERE ip = '...' AND data = '...' ORDER BY hora",
        "SELECT hora, pagina, valor FROM requisicoes WHERE ip = '191.252.7.44' AND data = '2026-12-02' ORDER BY hora",
      ],
      pista: 'Attack script: first /login (23:14 to 23:17), then /busca (23:20 to 23:31).',
      sucesso: `It is all there, in 17 minutes: first he tested the login, then the search.
To understand it (and prove it in the report), we will repeat the attack in the lab,
on an isolated copy of the site. No real person is affected.
Chapter 1 complete.`,
    },

    // ---------------- CHAPTER 2: vulnerable login ----------------
    {
      cap: 2, tipo: 'form', form: LOGIN, titulo: 'How the login works', conceito: 'Formulário',
      briefing: `This is the store's login form, running in the lab.
When you type, the server PASTES your text inside an SQL query.
I will show you the built query on every submit. First, a normal login.`,
      tarefa: 'Type FORM and log in with login  teste  and password (senha)  teste123 .',
      exemplo: { login: 'teste', senha: 'teste123' },
      aceitar: ({ res }) => (res.values[0] && res.values[0][1] === 'teste' ? sim
        : nao('Use exactly login teste and password teste123.')),
      dicas: [
        'Type FORM and press ENTER. The game will ask for the login, then the password.',
        'login: teste   senha: teste123',
        'FORM → teste → teste123',
      ],
      pista: null,
      sucesso: `See the query? What you typed went into the blanks, between quotes.
Now think: what if you type a QUOTE?`,
    },
    {
      cap: 2, tipo: 'form', form: LOGIN, titulo: 'Breaking the query', conceito: 'Formulário',
      briefing: `The first test of every attacker (and every auditor) is to type a quote
and see if the site breaks. That is what Apostrophe did at 23:14.`,
      tarefa: "Type FORM and put just a single quote (') in the login. The password can be anything.",
      exemplo: { login: "'", senha: 'x' },
      aceitar: ({ erro }) => (erro ? sim : nao('The site did not break. Try just a quote in the login field.')),
      dicas: [
        'The goal now is to cause an ERROR on purpose.',
        "In the login field, type only:  '",
        "FORM → ' → anything",
      ],
      pista: 'The login breaks with a quote: the typed text becomes part of the SQL code.',
      sucesso: `Syntax error! Your quote closed the text too early and a loose quote was left over.
This proves that what the user types becomes CODE. The site is vulnerable.`,
    },
    {
      cap: 2, tipo: 'form', form: LOGIN, titulo: 'Getting in without a password', conceito: 'Injeção: OR',
      briefing: `If you can write code, you can write a condition that is always true.
The system lets you in when the query returns at least one row.`,
      tarefa: 'Get into the system WITHOUT knowing any password, by making the WHERE always true.',
      exemplo: { login: "' OR '1'='1", senha: "' OR '1'='1" },
      aceitar: ({ res, erro, entradas }) => {
        if (erro) return nao('The query broke. Check that your quotes "match" the server\'s quotes.');
        if (!temAspa(entradas)) return nao('Without a quote you cannot leave the text. Injection starts with a quote.');
        return res.values.length ? sim : nao('No row came back. Look at the built query: AND is calculated BEFORE OR, so the password part is still blocking you. What can you do with the password field?');
      },
      dicas: [
        "Close the text with a quote and add  OR  with something always true, like '1'='1",
        "Only in the login is not enough, because AND comes before OR. Put  ' OR '1'='1  in the login AND in the password (the last quote is missing: the server completes it).",
        "FORM → ' OR '1'='1 → ' OR '1'='1",
      ],
      pista: "Login bypassed with ' OR '1'='1: the system lets you in as the first user in the table.",
      traco: { login: 'VULNERABLE (OR always true)' },
      sucesso: `You are in! As the first user in the table, with no password at all.
Look at the query: AND is calculated before OR (like multiplication before
addition). That is why the trick only in the login was not enough: the password still blocked you.
With OR '1'='1' at the end, every row passes. Now aim higher.`,
    },
    {
      cap: 2, tipo: 'form', form: LOGIN, titulo: 'Becoming administrator', conceito: 'Injeção: comentário',
      briefing: `Apostrophe did not want to get in as a customer. At 23:17 he got in as "admin".
To do that he wiped the password part out of the query. In SQL, -- turns the rest of the line into a comment.`,
      tarefa: "Log in as the admin user, without knowing the password.",
      exemplo: { login: "admin'--", senha: 'x' },
      aceitar: ({ res, erro }) => {
        if (erro) return nao('The query broke. Remember: close the quote and comment out the rest with --');
        if (!res.values.length) return nao('Nobody got in.');
        return res.values[0][1] === 'admin' ? sim : nao(`You got in as ${res.values[0][1]}, not as admin.`);
      },
      dicas: [
        'Write the login admin, close the text with a quote and comment out the rest with --',
        "Login:  admin'--",
        "FORM → admin'-- → anything",
      ],
      pista: "admin'-- gets in as administrator: the -- comments out the password check.",
      sucesso: `Administrator. Look at the built query: after the --, the password part
became a comment. Only WHERE login = 'admin' is left.
Chapter 2 complete. The worst is still ahead: how did he take EVERYONE's passwords?`,
    },

    // ---------------- CHAPTER 3: search and UNION ----------------
    {
      cap: 3, tipo: 'form', form: BUSCA, titulo: 'The product search', conceito: 'Formulário',
      briefing: `Now the search box. It shows the name and price of products.`,
      tarefa: 'Type FORM and search for  fone  (headphones).',
      exemplo: { busca: 'fone' },
      aceitar: ({ res, entradas }) => (/fone/i.test(entradas.busca) && !temAspa(entradas) && res.values.length
        ? sim : nao('Search only for the word fone.')),
      dicas: ['Type FORM and then the word fone.', 'busca: fone', 'FORM → fone'],
      pista: null,
      sucesso: `Three headphones. Look at the query: the text goes between '% and %'.
The site's screen shows TWO columns. Remember that number.`,
    },
    {
      cap: 3, titulo: 'Learning UNION', conceito: 'UNION',
      briefing: `Before repeating the attack, you need to know the command he used: UNION.
It stacks the results of two SELECTs. Try it here in the terminal, straight on the database.`,
      tarefa: 'Show, in a single column, the product names (nome) AND the user logins, using UNION.',
      resposta: 'SELECT nome FROM produtos UNION SELECT login FROM usuarios',
      dicas: [
        'Do a SELECT from produtos, write UNION and do another SELECT from usuarios.',
        'Structure: SELECT nome FROM produtos UNION SELECT login FROM usuarios',
        'SELECT nome FROM produtos UNION SELECT login FROM usuarios',
      ],
      pista: 'UNION joins two SELECTs, as long as they have the same number of columns.',
      sucesso: `Products and logins in the same list. Now imagine doing this through the search box...`,
    },
    {
      cap: 3, tipo: 'form', form: BUSCA, titulo: 'Counting columns', conceito: 'Injeção: UNION',
      briefing: `A UNION only works with the same number of columns on both sides.
Apostrophe tried 1 column at 23:22 and got an error. How many does it take?`,
      tarefa: 'Through the search, inject a UNION SELECT that makes the numbers 1 and 2 show up in the product list.',
      exemplo: { busca: "' UNION SELECT 1, 2 --" },
      aceitar: ({ res, erro }) => {
        if (erro) return nao('Error. Check the number of columns and that you ended with -- to erase the rest.');
        return res.values.some((r) => String(r[0]) === '1' && String(r[1]) === '2') ? sim
          : nao('The numbers 1 and 2 did not show up. Use UNION SELECT 1, 2');
      },
      dicas: [
        'Close the text with a quote, write UNION SELECT with numbers, and erase the rest with --',
        "busca:  ' UNION SELECT 1 --  gives an error. Try with more columns.",
        "FORM → ' UNION SELECT 1, 2 --",
      ],
      pista: 'The search query has 2 columns: UNION SELECT 1, 2 works.',
      sucesso: `The row "1 | 2" showed up in the middle of the products. Two columns confirmed.
Now just swap 1 and 2 for real columns.`,
    },
    {
      cap: 3, tipo: 'form', form: BUSCA, titulo: 'The database map', conceito: 'Catálogo do banco',
      briefing: `The attacker did not know the table names. At 23:26 he asked the database itself.
In SQLite, the sqlite_master table lists everything that exists (columns name and type).`,
      tarefa: 'Through the search, inject a UNION that shows name and type from the sqlite_master table.',
      exemplo: { busca: "' UNION SELECT name, type FROM sqlite_master --" },
      aceitar: ({ res, erro }) => {
        if (erro) return nao('Error. It is 2 columns: name and type. And do not forget the -- at the end.');
        return valores(res).includes('usuarios') ? sim : nao('The usuarios (users) table has not shown up in the list yet.');
      },
      dicas: [
        'Same idea as the previous mission, swapping 1, 2 for name, type FROM sqlite_master.',
        "busca:  ' UNION SELECT name, type FROM ... --",
        "FORM → ' UNION SELECT name, type FROM sqlite_master --",
      ],
      pista: 'The catalog (sqlite_master) gave the attacker the name of the usuarios table.',
      sucesso: `There it is: a table called usuarios (users). On MySQL or PostgreSQL he would have used
information_schema. You already know the next step.`,
    },
    {
      cap: 3, tipo: 'form', form: BUSCA, titulo: 'The passwords', conceito: 'Injeção: UNION',
      briefing: `23:31. The last request of the attack. Reproduce it.`,
      tarefa: 'Through the search, make the login and the senha (password) of every user show up.',
      exemplo: { busca: "' UNION SELECT login, senha FROM usuarios --" },
      aceitar: ({ res, erro }) => {
        if (erro) return nao('Error. Two columns: login and senha, from the usuarios table.');
        return valores(res).includes('Mand@caru2019') ? sim : nao('The admin password has not shown up yet.');
      },
      dicas: [
        'Swap name, type FROM sqlite_master for two columns of the usuarios table.',
        "busca:  ' UNION SELECT login, ... FROM usuarios --",
        "FORM → ' UNION SELECT login, senha FROM usuarios --",
      ],
      pista: 'The passwords were in PLAIN TEXT in the database. All of them leaked, including the admin\'s.',
      traco: { busca: 'VULNERABLE (UNION)', senhas: 'PLAIN TEXT' },
      sucesso: `All the passwords, readable, including the admin's. That is what ended up on the forum.
Two mistakes together: the search accepts code AND the passwords were not hashed.
Chapter 3 complete. Now the most important part: fixing it.`,
    },

    // ---------------- CHAPTER 4: defense ----------------
    {
      cap: 4, tipo: 'form', form: LOGIN_CORRIGIDO, titulo: 'The fixed login', conceito: 'Consulta parametrizada',
      briefing: `Téo, the store's programmer, rewrote the login with a PARAMETERIZED QUERY:
the query goes with blanks (?) and the values go separately. Try to break in again.`,
      tarefa: "Try the same injection as before (' OR '1'='1 or admin'--) on the fixed login and see what happens.",
      exemplo: { login: "' OR '1'='1", senha: 'x' },
      aceitar: ({ res, erro, entradas }) => {
        if (!temAspa(entradas)) return nao('Try a real injection, with a quote.');
        if (erro) return nao('Unexpected: it gave an error.');
        return res.values.length === 0 ? sim : nao('Wait, you got in? Tell your teacher: this should not happen.');
      },
      dicas: [
        'Use exactly the same input that worked in chapter 2.',
        "login:  ' OR '1'='1",
        "FORM → ' OR '1'='1 → x",
      ],
      pista: 'With a parameterized query, the injection is just a weird text: login denied.',
      sucesso: `"Invalid username or password." The database looked for a user whose login is
literally  ' OR '1'='1 . There is none. Your quote became just a character.
No error, no hole. This is how you fix it.`,
    },
    {
      cap: 4, tipo: 'escolha', titulo: 'Which code is safe?', conceito: 'Consulta parametrizada',
      briefing: `The store's board got four fix proposals. Only one really solves it.`,
      tarefa: 'What is the right fix for SQL injection? Answer A, B, C or D.',
      opcoes: {
        A: 'Replace every typed quote with nothing before building the query.',
        B: 'Block inputs that contain the words OR, UNION and SELECT.',
        C: 'Use a parameterized query (prepared statement): SQL with ? and values sent separately.',
        D: 'Validate the fields with JavaScript in the browser before sending.',
      },
      correta: 'C',
      porque: {
        A: 'Fragile patch: it breaks names like "d\'água" and in some databases other characters escape too. It does not separate code from data.',
        B: 'A blacklist always fails: you can write "oR", use other operators, encode characters... and it still blocks real customers.',
        C: 'Yes. The database gets the code and the data separately and never runs what the user typed.',
        D: 'The attacker does not need to use your browser: he sends the request straight to the server and skips the JavaScript.',
      },
      dicas: [
        'Distrust any solution that tries to "guess" what is dangerous.',
        'The right solution separates the SQL CODE from the typed DATA.',
        'Answer: C',
      ],
      pista: 'Fix 1: parameterized query EVERYWHERE that takes user data.',
      sucesso: `Exactly. Blacklists and "cleaning quotes" are patches. Separating code and data is the cure.`,
    },
    {
      cap: 4, tipo: 'escolha', titulo: 'Storing passwords', conceito: 'Segurança',
      briefing: `Even with the injection fixed, the store cannot keep passwords in plain text.
If it leaks again someday, the damage has to be small.`,
      tarefa: 'How should the passwords be stored in the database? Answer A, B, C or D.',
      opcoes: {
        A: 'In plain text, but in a table with another name, so the attacker does not find it.',
        B: 'Encrypted with a key kept on the server, so they can be recovered if the customer forgets.',
        C: 'As an MD5 hash, which is fast.',
        D: 'As a slow salted hash (bcrypt or Argon2), checking the hash at login.',
      },
      correta: 'D',
      porque: {
        A: 'You just saw that the database catalog gives away the names of all tables.',
        B: 'If the attacker gets into the server, he takes the key too and opens them all. A password does not need to be recoverable: if forgotten, replace it.',
        C: 'MD5 is too fast: an ordinary computer tests billions per second. Fast is bad for passwords.',
        D: 'Yes. A hash does not turn back into the password, the salt stops precomputed tables, and the slowness hurts anyone trying to guess.',
      },
      dicas: [
        'The password does not need to be read back, only checked.',
        'Look for the option that is slow on purpose and uses a salt.',
        'Answer: D',
      ],
      pista: 'Fix 2: passwords with a slow, salted hash (bcrypt/Argon2).',
      sucesso: `Right. And every customer of the store will get a notice to change their password.`,
    },
    {
      cap: 4, tipo: 'escolha', titulo: 'Least privilege', conceito: 'Segurança',
      briefing: `Last question of the technical report. The site connects to the database as a user.
Today that user is the database owner: it can do anything, even drop tables.`,
      tarefa: 'What should be done with the user the site uses to access the database? Answer A, B, C or D.',
      opcoes: {
        A: 'Nothing. If the injection is fixed, permissions do not matter.',
        B: 'Create a user with only the permissions the site needs (GRANT SELECT, INSERT on the right tables).',
        C: 'Change the database user password every week.',
        D: 'Show the database error message on screen to make support easier.',
      },
      correta: 'B',
      porque: {
        A: 'Security comes in layers. If another flaw shows up tomorrow, the damage depends on what this user can do.',
        B: 'Yes: the principle of least privilege. With GRANT/REVOKE, a future flaw does not become a catastrophe.',
        C: 'It does not bother the attacker: the injection uses the connection the site itself already opened.',
        D: 'The opposite! The error messages helped Apostrophe find out the number of columns.',
      },
      dicas: [
        'Think: what if ANOTHER flaw shows up in the future?',
        'Does the site need to be able to drop tables?',
        'Answer: B',
      ],
      pista: 'Fix 3: the site uses a database user with minimum permissions.',
      sucesso: `Perfect. Technical report ready.
Chapter 4 complete. Now, let's catch Apostrophe.`,
    },

    // ---------------- CHAPTER 5: the culprit ----------------
    {
      cap: 5, titulo: 'The slip-up', conceito: 'Subconsulta',
      briefing: `Attackers make mistakes. Did anyone ever buy from the store using the same IP as the attack?
Without typing the IP: find it with a subquery on the requests that used UNION.`,
      tarefa: "Show nome (name), login and cidade (city) of the user who placed pedidos (orders) from the IP that sent requests with 'UNION' in the value. Use a JOIN of pedidos with usuarios and a subquery.",
      resposta: "SELECT u.nome, u.login, u.cidade FROM pedidos p JOIN usuarios u ON p.usuario_id = u.id WHERE p.ip IN (SELECT ip FROM requisicoes WHERE valor LIKE '%UNION%')",
      exigeSubconsulta: true,
      checar: { umaLinhaCom: ['Guilherme Rocha', 'gui.rocha'] },
      dicas: [
        "The inner SELECT finds the IP (requisicoes with valor LIKE '%UNION%'). The outer one joins pedidos and usuarios.",
        "Structure: SELECT u.nome, u.login, u.cidade FROM pedidos p JOIN usuarios u ON p.usuario_id = u.id WHERE p.ip IN (SELECT ip FROM ...)",
        "SELECT u.nome, u.login, u.cidade FROM pedidos p JOIN usuarios u ON p.usuario_id = u.id WHERE p.ip IN (SELECT ip FROM requisicoes WHERE valor LIKE '%UNION%')",
      ],
      pista: 'APOSTROPHE IDENTIFIED: Guilherme Rocha (gui.rocha), from Caruaru.',
      sucesso: `Guilherme Rocha. The day before the attack he logged in with his own account
and bought a USB cable... from the same IP. One day later, he came back as Apostrophe.`,
    },
  ];

  const EPILOGO = `
=================== FINAL REPORT - CASE 04 ===================

  * GUILHERME ROCHA ("Apóstrofo") - arrested in Caruaru.
    On his computer: the Loja Mandacaru password list and
    notes about three other stores with the same flaw.

  * LOJA MANDACARU - fixed the site:
      1. parameterized queries in all forms;
      2. passwords with Argon2 hash (customers told to change them);
      3. database user with minimum permissions;
      4. generic error messages for visitors.

  * TÉO, the programmer: took a security course and now
    reviews his coworkers' code. "I thought a quote was just a quote."

 Lesson: never paste what the user typed into your SQL.
 Separate code and data. Always.

 WARNING: what you practiced here may only be done on your own
 systems or with written permission. Anything else is a crime
 (in Brazil, Law 12.737/2012, art. 154-A of the Penal Code;
 similar laws exist in most countries).

=================================================================
`;

  const INTRO = `Thursday, December 3, 2026. 9:10 AM.
A list of 12 customer logins and passwords from Loja Mandacaru showed up for sale
on a forum, signed by "Apóstrofo" (Apostrophe). The store swears nobody broke into its servers.
You will prove they did, show HOW, and help close the door.

In this case you also get to use the lab: an isolated copy of the site,
where you can repeat the attack without hurting anyone.`;

  window.SQLGAME_CASOS_EN = window.SQLGAME_CASOS_EN || {};
  window.SQLGAME_CASOS_EN['04'] = {
    id: '04',
    titulo: 'Operation Quotes',
    curto: 'QUOTES',
    nivel: 'SQL injection and defense',
    disciplina: 'Security',
    dificuldade: 4,
    sinopse: 'Customer logins and passwords from Loja Mandacaru are for sale on a forum. The store swears it was not hacked. Prove it was, repeat the attack in an isolated lab and help close the door.',
    assuntos: ['Quotes in text', 'SQL injection', 'OR / comment', 'UNION', 'Database catalog', 'Parameterized query', 'Password hash', 'Least privilege'],
    manchete: 'LOJA MANDACARU: CUSTOMER PASSWORDS FOR SALE ON FORUM; "APOSTROPHE" SIGNS',
    chefe: 'CHIEF IARA',
    intro: INTRO,
    capitulos: CAPITULOS,
    missoes: MISSOES,
    epilogo: EPILOGO,
    perfil: {
      titulo: 'FLAWS FOUND ON THE SITE',
      campos: [['login', 'login form'], ['busca', 'search box'], ['senhas', 'password storage']],
    },
  };
})();
