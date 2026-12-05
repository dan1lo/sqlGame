// Idioma da interface: português (padrão) ou inglês.
// Escolha: ?lang=en / ?lang=pt no endereço (fica salva em localStorage 'sqlgame-idioma'),
// o botão [ English ] / [ Português ] da tela inicial ou o comando IDIOMA / LANGUAGE.
// Carregar ANTES dos outros scripts do jogo.
//
// SQLGAME_L('texto em português {0}', valor) devolve o texto em inglês (se lang = 'en' e
// houver tradução no dicionário EN abaixo) ou o próprio português, trocando {0}, {1}...
// Os textos dos casos ficam em js/casos/casoNN-missoes-en.js e o guia em js/guia-en.js.
(function () {
  'use strict';

  var CHAVE = 'sqlgame-idioma';
  var lang = null;
  try {
    var q = new URLSearchParams(location.search).get('lang');
    q = q && q.toLowerCase().slice(0, 2);
    if (q === 'en' || q === 'pt') {
      lang = q;
      try { localStorage.setItem(CHAVE, q); } catch (e) { /* modo anônimo */ }
    }
  } catch (e) { /* navegador antigo */ }
  if (!lang) {
    try { lang = localStorage.getItem(CHAVE); } catch (e) { /* modo anônimo */ }
  }
  if (lang !== 'en') lang = 'pt';
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = lang === 'en' ? 'en' : 'pt-BR';
  }

  // ---------- dicionário: português exato -> inglês ----------
  var EN = {
    // página e tela inicial
    'DRCC-DOS · SQL Game': 'DRCC-DOS · SQL Game',
    'INVESTIGAÇÕES EM SQL · DIVISÃO DE REPRESSÃO A CRIMES CIBERNÉTICOS': 'SQL INVESTIGATIONS · CYBERCRIME DIVISION',
    '↑ ↓ escolher caso · ENTER abrir · M música · T trilha': '↑ ↓ pick a case · ENTER open · M music · T track',
    '[ Como jogar ]': '[ How to play ]',
    '[ Para professores ]': '[ For teachers ]',
    '[ Sobre ]': '[ About ]',
    'Menu principal': 'Main menu',
    'Casos': 'Cases',
    'Teclado SQL': 'SQL keyboard',
    'Ajuda': 'Help',
    'Missão': 'Mission',
    'Dica': 'Hint',
    'Pistas': 'Clues',
    'Tabelas': 'Tables',
    'Guia': 'Guide',
    'Teclado': 'Blocks',
    'Menu': 'Menu',
    '[ ♪ Música: ligada ]': '[ ♪ Music: on ]',
    '[ ♪ Música: desligada ]': '[ ♪ Music: off ]',
    '[ Trilha: {0} ]': '[ Track: {0} ]',
    '<b>F8</b> Música {0}': '<b>F8</b> Music {0}',
    'Investigação': 'Investigation',
    'Perseguição': 'Chase',
    'Frevo Digital': 'Digital Frevo',
    'Interrogatório': 'Interrogation',
    'Plantão da Madrugada': 'Night Shift',
    'Jazz da Delegacia': 'Precinct Jazz',
    'AGENTE <b>{0}</b> · {1} caso(s) resolvido(s) · {2} pts ': 'AGENT <b>{0}</b> · {1} solved · {2} pts ',
    'Trocar nome': 'Change name',
    '[trocar]': '[change]',
    'IDENTIFIQUE-SE, AGENTE:': 'IDENTIFY YOURSELF, AGENT:',
    'seu nome': 'your name',
    'CASO': 'CASE',
    'EM BREVE': 'COMING SOON',
    'RESOLVIDO': 'SOLVED',
    'PROGRESSO': 'PROGRESS',
    '{0}/{1} missões': '{0}/{1} missions',
    'Recorde no desafio: {0} pts em {1}': 'Challenge record: {0} pts in {1}',
    'DIFICULDADE': 'DIFFICULTY',
    'O QUE VOCÊ VAI USAR': 'WHAT YOU WILL USE',
    'EM PRODUÇÃO': 'IN PRODUCTION',
    '▶ ABRIR DOSSIÊ': '▶ OPEN CASE FILE',
    '▶ ABRIR TERMINAL DO CASO': '▶ OPEN CASE TERMINAL',
    '▶ CONTINUAR': '▶ CONTINUE',
    '[ MODO DESAFIO ]': '[ CHALLENGE MODE ]',
    '[ CERTIFICADO ]': '[ CERTIFICATE ]',
    'DRCC CONTRATA: AGENTES QUE SAIBAM SQL': 'DRCC IS HIRING: AGENTS WHO KNOW SQL',
    '[ clique ou aperte ESC para fechar ]': '[ click or press ESC to close ]',
    'Retrato pixelado de Danilo Monteiro': 'Pixel-art portrait of Danilo Monteiro',
    'BD1': 'DB1',
    'BD2': 'DB2',
    'Segurança': 'Security',
    'em breve': 'coming soon',
    'novo': 'new',
    '✔ resolvido · {0} pts': '✔ solved · {0} pts',
    'missão {0}/{1}': 'mission {0}/{1}',

    // barra de status e prompt
    ' DRCC-DOS  │  DESAFIO CASO {0}  │  MISSÃO {1}/{2}  │  ⏱ {3}  │  {4} PTS': ' DRCC-DOS  │  CHALLENGE CASE {0}  │  MISSION {1}/{2}  │  ⏱ {3}  │  {4} PTS',
    ' DRCC-DOS  │  CASO {0}: {1}  │  MISSÃO {2}/{3}  │  AGENTE {4} ({5})  │  {6} PTS': ' DRCC-DOS  │  CASE {0}: {1}  │  MISSION {2}/{3}  │  AGENT {4} ({5})  │  {6} PTS',
    ' DRCC-DOS  │  AGENTE {0}  │  ESCOLHA UM CASO': ' DRCC-DOS  │  AGENT {0}  │  PICK A CASE',
    'NOME>': 'NAME>',

    // terminal: abertura
    'DRCC-DOS versão 6.22   (C) 1994-2026 Polícia Civil': 'DRCC-DOS version 6.22   (C) 1994-2026 Civil Police',
    'Memória base: 640K OK    Leitor de SQL: SQLite carregado': 'Base memory: 640K OK    SQL reader: SQLite loaded',
    'Digite AJUDA para ver os comandos. F10 volta ao menu.': 'Type HELP to see the commands. F10 goes back to the menu.',
    '[MODO PROFESSOR] comandos extras: IR <n>, GABARITO': '[TEACHER MODE] extra commands: GOTO <n>, SOLUTION',
    'Falha ao carregar o banco de dados: {0}': 'Could not load the database: {0}',
    'Identidade confirmada: AGENTE {0}.': 'Identity confirmed: AGENT {0}.',

    // casos
    'CASOS': 'CASES',
    '  Caso {0}: {1} [{2}]': '  Case {0}: {1} [{2}]',
    'Digite CASO <número> para abrir (ex.: CASO 1), ou MENU para a tela inicial.': 'Type CASE <number> to open one (e.g. CASE 1), or MENU for the home screen.',
    'O Caso {0} ainda está em produção. Volte em breve, agente.': 'Case {0} is still in production. Come back soon, agent.',
    'Caso não encontrado. Digite CASOS para ver a lista.': 'Case not found. Type CASES to see the list.',
    '>>> MODO DESAFIO · CASO {0}: {1}': '>>> CHALLENGE MODE · CASE {0}: {1}',
    'As mesmas missões, sem DICA nem GUIA, contra o relógio. Cada tentativa errada custa 10 pontos.': 'Same missions, no HINT or GUIDE, against the clock. Each wrong try costs 10 points.',
    'Seu recorde: {0} pts em {1}. MENU desiste.': 'Your record: {0} pts in {1}. MENU gives up.',
    '>>> ABRINDO CASO {0}: {1}': '>>> OPENING CASE {0}: {1}',
    'Este caso já foi resolvido. Agora você pode:': 'This case is already solved. Now you can:',
    '  CERTIFICADO   gerar o certificado de conclusão': '  CERTIFICATE   get your certificate of completion',
    '  DESAFIO       jogar de novo sem dicas, contra o relógio': '  CHALLENGE     play again with no hints, against the clock',
    '  REINICIAR SIM recomeçar do zero   ·   CASOS para outro caso': '  RESTART YES   start over   ·   CASES for another case',
    'Como jogar: leia a TAREFA e responda com SQL, com uma letra (A a D) ou no laboratório.': 'How to play: read the TASK and answer with SQL, with a letter (A to D), or in the lab.',
    'Teclas F1 a F7 (ou os botões lá embaixo) abrem ajuda, dicas e o dossiê.': 'Keys F1 to F7 (or the buttons at the bottom) open help, hints and the case file.',
    'Os bancos dos casos estão em português: nomes de tabelas, colunas e dados.': 'Note: the case databases are in Portuguese (table names, column names and data).',
    'Nunca escreveu SQL? Aperte F7 para usar blocos clicáveis.': 'Never written SQL? Press F7 to use clickable blocks.',
    'Retomando de onde você parou.': 'Picking up where you left off.',

    // missões
    '══════ CAPÍTULO {0}: {1} ══════': '══════ CHAPTER {0}: {1} ══════',
    '► MISSÃO {0}/{1}: {2}   [{3}]': '► MISSION {0}/{1}: {2}   [{3}]',
    'TAREFA: {0}': 'TASK: {0}',
    '(digite a letra da resposta · F3 = dica)': '(type the letter of your answer · F3 = hint)',
    '[LABORATÓRIO] Você está numa CÓPIA do banco: aqui pode criar, alterar e apagar.': '[LAB] You are in a COPY of the database: here you can create, change and delete.',
    '(RESETAR volta a cópia ao original · TABELAS e ESTRUTURA mostram a cópia · F3 = dica)': '(RESET restores the copy · TABLES and STRUCTURE show the copy · F3 = hint)',
    '(digite FORM para abrir {0} · F3 = dica · F6 = guia)': '(type FORM to open {0} · F3 = hint · F6 = guide)',
    '(F3 = dica · F6 = guia do comando · você pode explorar à vontade antes de responder)': '(F3 = hint · F6 = command guide · feel free to explore before you answer)',
    '✔ MISSÃO CUMPRIDA  +{0} pts': '✔ MISSION COMPLETE  +{0} pts',
    '  (usou {0} dicas)': '  ({0} hints used)',
    '  (usou 1 dica)': '  (1 hint used)',
    '[+] PISTA NO DOSSIÊ: {0}': '[+] NEW CLUE IN THE CASE FILE: {0}',
    '★ PROMOÇÃO! Você agora é {0}.': '★ PROMOTION! You are now {0}.',
    '══════ DESAFIO CONCLUÍDO · CASO {0} ══════': '══════ CHALLENGE COMPLETE · CASE {0} ══════',
    'PONTOS: {0} de {1}    TEMPO: {2}': 'POINTS: {0} of {1}    TIME: {2}',
    '★ NOVO RECORDE!': '★ NEW RECORD!',
    'Recorde: {0} pts em {1}.': 'Record: {0} pts in {1}.',
    'DESAFIO para tentar de novo · CERTIFICADO · CASOS para outro caso.': 'CHALLENGE to try again · CERTIFICATE · CASES for another case.',
    'PONTUAÇÃO FINAL: {0} de {1}': 'FINAL SCORE: {0} of {1}',
    'AVALIAÇÃO: {0}': 'RATING: {0}',
    'Caso {0} encerrado. Digite CERTIFICADO para o seu certificado, DESAFIO para jogar contra o relógio, ou CASOS.': 'Case {0} closed. Type CERTIFICATE for your certificate, CHALLENGE to play against the clock, or CASES.',
    'LENDA DA DRCC': 'DRCC LEGEND',
    'AGENTE DE ELITE': 'ELITE AGENT',
    'BOA INVESTIGAÇÃO': 'GOOD INVESTIGATION',
    'CASO RESOLVIDO (com ajuda!)': 'CASE SOLVED (with some help!)',
    '» Ainda não é isso. {0}': '» Not quite. {0}',
    '» Consulta registrada, mas ainda não responde à tarefa. (MISSAO para reler)': '» Query logged, but it does not answer the task yet. (MISSION to read it again)',
    '  Travou? Digite DICA (ou aperte F3).': '  Stuck? Type HINT (or press F3).',
    'Esta missão não é de múltipla escolha.': 'This mission is not multiple choice.',
    'Responda com uma das letras: {0}': 'Answer with one of these letters: {0}',
    '» Tente outra letra.': '» Try another letter.',

    // formulário
    'Não há formulário nesta missão. FORM só funciona nas missões de laboratório.': 'There is no form in this mission. FORM only works in lab missions.',
    '│ Preencha os campos e aperte ENTER em cada um.': '│ Fill in each field and press ENTER.',
    '└── enviado.': '└── sent.',
    'Consulta montada pelo servidor (em destaque, o que você digitou):': 'Query built by the server (highlighted: what you typed):',
    'Valores enviados SEPARADOS: {0}': 'Values sent SEPARATELY: {0}',
    'ERRO 500 - o servidor quebrou: {0}': 'ERROR 500 - the server crashed: {0}',
    'SITE: {0}': 'SITE: {0}',
    '» Consulta de exploração. Para a missão, use o formulário: digite FORM.': '» Exploration query. For the mission, use the form: type FORM.',

    // laboratório e procedimentos
    'Este banco não tem procedimentos.': 'This database has no procedures.',
    'PROCEDIMENTOS': 'PROCEDURES',
    'Para executar: CALL nome(valores)   (só no laboratório)': 'To run one: CALL name(values)   (lab only)',
    'Procedimentos só podem ser chamados (CALL) nas missões de laboratório.': 'Procedures can only be called (CALL) in lab missions.',
    'RESETAR só funciona nas missões de laboratório.': 'RESET only works in lab missions.',
    'Laboratório resetado: a cópia voltou a ser igual ao banco original.': 'Lab reset: the copy is back to the original database.',
    '(1 linha alterada na cópia)': '(1 row changed in the copy)',
    '({0} linhas alteradas na cópia)': '({0} rows changed in the copy)',
    '(estrutura alterada na cópia · ESTRUTURA <tabela> para conferir)': '(structure changed in the copy · STRUCTURE <table> to check)',
    '(nenhuma linha encontrada)': '(no rows found)',

    // comandos de consulta
    'Abra um caso primeiro: digite CASOS.': 'Open a case first: type CASES.',
    'tabela': 'table',
    'linhas': 'rows',
    'coluna': 'column',
    'tipo': 'type',
    'chave': 'key',
    'exemplo': 'example',
    'número decimal': 'decimal number',
    'número inteiro': 'integer',
    '(sem tipo)': '(no type)',
    'texto': 'text',
    'Use ESTRUTURA <tabela> para ver as colunas.': 'Use STRUCTURE <table> to see the columns.',
    'Uso: ESTRUTURA <tabela>   (ex.: ESTRUTURA clientes)': 'Usage: STRUCTURE <table>   (e.g. STRUCTURE clientes)',
    'A tabela "{0}" não existe. Digite TABELAS.': 'Table "{0}" does not exist. Type TABLES.',
    '(estrutura da CÓPIA do laboratório)': '(structure of the lab COPY)',
    '┌─────────────── DOSSIÊ DO CASO {0} ───────────────┐': '┌─────────────── CASE {0} FILE ────────────────────┐',
    '  (vazio: resolva missões para juntar pistas)': '  (empty: solve missions to collect clues)',
    'Modo desafio: sem dicas, agente.': 'Challenge mode: no hints, agent.',
    'Caso encerrado. Não há mais dicas.': 'Case closed. No more hints.',
    'Você já viu todas as dicas desta missão:': 'You have seen all the hints for this mission:',
    '  DICA {0}: {1}': '  HINT {0}: {1}',
    'DICA {0}/3: {1}': 'HINT {0}/3: {1}',
    '(digite DICA de novo para uma dica mais direta)': '(type HINT again for a more direct hint)',
    'Modo desafio: sem guia, agente.': 'Challenge mode: no guide, agent.',
    'GUIA RÁPIDO: {0}': 'QUICK GUIDE: {0}',
    '(sem guia para este tópico)': '(no guide for this topic)',
    'Você está no modo desafio. DESAFIO recomeça o desafio; MENU sai.': 'You are in challenge mode. CHALLENGE starts it over; MENU leaves.',
    'Isso apaga o progresso do Caso {0}. Para confirmar, digite: REINICIAR SIM': 'This erases your progress in Case {0}. To confirm, type: RESTART YES',

    // certificado
    'Uso: CERTIFICADO <caso>   (ex.: CERTIFICADO 1)': 'Usage: CERTIFICATE <case>   (e.g. CERTIFICATE 1)',
    'Resolva o Caso {0} primeiro: o certificado sai no fim do caso.': 'Solve Case {0} first: the certificate comes at the end of the case.',
    'Certificado aberto. Use o botão IMPRIMIR (dá para salvar em PDF).': 'Certificate open. Use the PRINT button (you can save it as PDF).',
    'POLÍCIA CIVIL · DIVISÃO DE REPRESSÃO A CRIMES CIBERNÉTICOS': 'CIVIL POLICE · CYBERCRIME DIVISION',
    'CERTIFICADO DE CONCLUSÃO': 'CERTIFICATE OF COMPLETION',
    'A DRCC certifica que': 'The DRCC certifies that',
    'turma': 'class',
    'resolveu o <b>Caso {0}: {1}</b> ({2}),<br>com {3} missões sobre: {4}.': 'solved <b>Case {0}: {1}</b> ({2}),<br>with {3} missions on: {4}.',
    'Pontuação: <b>{0} de {1}</b>': 'Score: <b>{0} of {1}</b>',
    'Recorde no modo desafio: {0} pts em {1}': 'Challenge mode record: {0} pts in {1}',
    'Concluído em {0}': 'Completed on {0}',
    'Código de verificação: {0}': 'Verification code: {0}',
    'DRCC-DOS · um jogo para aprender SQL · dan1lo.github.io/sqlGame': 'DRCC-DOS · a game for learning SQL · dan1lo.github.io/sqlGame',
    '[ IMPRIMIR / SALVAR PDF ]': '[ PRINT / SAVE PDF ]',
    '[ FECHAR ]': '[ CLOSE ]',

    // desafio, turma, exportar
    'Uso: DESAFIO <caso>   (ex.: DESAFIO 2)': 'Usage: CHALLENGE <case>   (e.g. CHALLENGE 2)',
    'O modo desafio libera depois que você resolve o Caso {0}.': 'Challenge mode unlocks after you solve Case {0}.',
    'Turma: {0}. Para trocar: TURMA <código>': 'Class: {0}. To change it: CLASS <code>',
    'Nenhuma turma informada. Use: TURMA <código que o professor passou>': 'No class set. Use: CLASS <code from your teacher>',
    'Turma registrada: {0}. No fim, digite EXPORTAR e envie o código ao professor.': 'Class saved: {0}. At the end, type EXPORT and send the code to your teacher.',
    'Identifique-se primeiro (MENU).': 'Identify yourself first (MENU).',
    'Dica: informe sua turma com TURMA <código> antes de exportar.': 'Tip: set your class with CLASS <code> before exporting.',
    'CÓDIGO DE PROGRESSO (copie tudo e envie ao professor):': 'PROGRESS CODE (copy all of it and send it to your teacher):',
    '(já copiado para a área de transferência)': '(already copied to the clipboard)',
    'Use IR 1 a IR {0}': 'Use GOTO 1 to GOTO {0}',
    'Resposta: {0}': 'Answer: {0}',

    // comandos diversos
    '♪ Música ligada: {0}. (F8 desliga · TRILHA troca)': '♪ Music on: {0}. (F8 turns it off · TRACK switches)',
    'Música desligada.': 'Music off.',
    '♪ Trilha: {0}.': '♪ Track: {0}.',
    ' (a música está desligada: F8 liga)': ' (music is off: F8 turns it on)',
    'Comando não reconhecido: "{0}". Digite AJUDA.': 'Unknown command: "{0}". Type HELP.',
    'Boa tentativa, agente. Use DICA.': 'Nice try, agent. Use HINT.',
    'Comando não reconhecido: "{0}". Digite AJUDA. Consultas começam com SELECT.': 'Unknown command: "{0}". Type HELP. Queries start with SELECT.',
    '⌫ apagar bloco': '⌫ delete block',
    'limpar': 'clear',
    '▶ executar': '▶ run',
    'O teclado de blocos só existe nas missões em que você escreve SQL.': 'The block keyboard only exists in missions where you write SQL.',
    'Teclado de blocos LIGADO: clique nos blocos para montar a consulta.': 'Block keyboard ON: click the blocks to build your query.',
    'Teclado de blocos desligado.': 'Block keyboard off.',

    // engine.js: bloqueios
    'Uma consulta por vez, agente. Tire o segundo comando depois do ";".': 'One query at a time, agent. Remove the second command after the ";".',
    'ACESSO NEGADO: "{0}" alteraria as provas. A perícia tem acesso SOMENTE LEITURA.\nUse SELECT para consultar.': 'ACCESS DENIED: "{0}" would tamper with the evidence. Forensics has READ-ONLY access.\nUse SELECT to query.',
    'Um comando por vez, agente. Tire o segundo comando depois do ";".': 'One command at a time, agent. Remove the second command after the ";".',
    'Esse comando não está disponível no laboratório.': 'That command is not available in the lab.',
    'O servidor recusou: o driver executa um comando por vez (o ; não abre um segundo comando aqui).': 'The server refused: the driver runs one command at a time (the ; does not start a second command here).',

    // engine.js: procedimentos
    'Formato do procedimento:\n  CREATE PROCEDURE nome(parametro TIPO, ...) BEGIN comando; comando; END': 'Procedure format:\n  CREATE PROCEDURE name(parameter TYPE, ...) BEGIN command; command; END',
    'O procedimento está vazio: coloque comandos entre BEGIN e END.': 'The procedure is empty: put commands between BEGIN and END.',
    'No jogo, procedimentos são só uma sequência de comandos SQL (sem IF, LOOP ou DECLARE).': 'In this game, procedures are just a sequence of SQL commands (no IF, LOOP or DECLARE).',
    'Formato: CALL nome_do_procedimento(valor, valor)': 'Format: CALL procedure_name(value, value)',
    'O procedimento "{0}" não existe. Digite PROCEDIMENTOS para ver os que existem.': 'Procedure "{0}" does not exist. Type PROCEDURES to see the ones that do.',
    "Não entendi os valores do CALL. Use números ou 'textos' separados por vírgula.": "Could not read the CALL values. Use numbers or 'text' separated by commas.",
    '{0} espera {1} valor(es): ({2}). Você passou {3}.': '{0} expects {1} value(s): ({2}). You passed {3}.',
    'Erro dentro do procedimento {0} (nada foi alterado): {1}': 'Error inside procedure {0} (nothing was changed): {1}',
    'Procedimento {0}({1}) criado, com {2} comando(s). Use CALL {0}(...).': 'Procedure {0}({1}) created, with {2} command(s). Use CALL {0}(...).',
    'O procedimento "{0}" não existe.': 'Procedure "{0}" does not exist.',
    'Procedimento {0} apagado.': 'Procedure {0} dropped.',
    'CALL {0}: {1} comando(s) executado(s), {2} linha(s) alterada(s).': 'CALL {0}: {1} command(s) run, {2} row(s) changed.',
    '(ADD (...) é a forma do Oracle; no padrão SQL e no SQLite: {0})': '(ADD (...) is the Oracle form; in standard SQL and SQLite: {0})',
    'Transação aberta. Nada é definitivo até o COMMIT.': 'Transaction open. Nothing is final until COMMIT.',
    'COMMIT: alterações confirmadas.': 'COMMIT: changes saved.',
    'ROLLBACK: alterações desfeitas.': 'ROLLBACK: changes undone.',

    // engine.js: correção das respostas
    'O resultado está certo, mas esta missão pede uma SUBCONSULTA: um (SELECT ...) dentro do WHERE.': 'The result is right, but this mission asks for a SUBQUERY: a (SELECT ...) inside the WHERE.',
    'Vieram {0} suspeitos. A juíza precisa de UM nome só: falta filtro.': 'You got {0} suspects. The judge needs just ONE name: add a filter.',
    'Nenhum suspeito encontrado. Algum filtro está errado (confira acentos e maiúsculas).': 'No suspect found. A filter is wrong (check accents and capital letters).',
    'A consulta não trouxe nenhuma linha. Confira os filtros (aspas, maiúsculas, acentos).': 'The query returned no rows. Check the filters (quotes, capital letters, accents).',
    'Você trouxe {0} coluna(s), mas a missão pede {1}. Releia a tarefa (comando MISSAO).': 'You returned {0} column(s), but the mission asks for {1}. Read the task again (MISSION command).',
    'Você trouxe {0} linha(s), mas a resposta tem {1}.': 'You returned {0} row(s), but the answer has {1}.',
    'As linhas estão certas, mas a ORDEM não. Confira o ORDER BY (ASC ou DESC?).': 'The rows are right, but the ORDER is not. Check the ORDER BY (ASC or DESC?).',

    // engine.js: erros do SQLite
    'A tabela "{0}" não existe. Digite TABELAS para ver as que existem.': 'Table "{0}" does not exist. Type TABLES to see the ones that do.',
    'A coluna "{0}" não existe. Digite ESTRUTURA <tabela> para ver as colunas.\nSe era um texto, lembre de colocar entre aspas SIMPLES: \'assim\'.': 'Column "{0}" does not exist. Type STRUCTURE <table> to see the columns.\nIf it was text, remember to put it in SINGLE quotes: \'like this\'.',
    'Erro de sintaxe perto de "{0}". Confira vírgulas, aspas e a ordem:\nSELECT ... FROM ... WHERE ... GROUP BY ... HAVING ... ORDER BY ... LIMIT ...': 'Syntax error near "{0}". Check commas, quotes and the order:\nSELECT ... FROM ... WHERE ... GROUP BY ... HAVING ... ORDER BY ... LIMIT ...',
    'O comando ficou incompleto. Faltou fechar aspas ou parênteses?': 'The command is incomplete. Did you forget to close a quote or a parenthesis?',
    'A coluna "{0}" existe nas duas tabelas. Diga de qual: tabela.{0} (ou apelido.{0}).': 'Column "{0}" exists in both tables. Say which one: table.{0} (or alias.{0}).',
    'Função de agregação (COUNT, SUM...) no lugar errado. No filtro de grupos use HAVING, não WHERE.': 'Aggregate function (COUNT, SUM...) in the wrong place. To filter groups use HAVING, not WHERE.',
    'Os dois lados do UNION precisam ter o MESMO número de colunas.': 'Both sides of a UNION need the SAME number of columns.',
    'A tabela "{0}" já existe. No laboratório, digite RESETAR para voltar ao banco original.': 'Table "{0}" already exists. In the lab, type RESET to go back to the original database.',
    'A coluna "{0}" já existe nessa tabela.': 'Column "{0}" already exists in that table.',
    'Já existe uma transação aberta. Termine com COMMIT (confirmar) ou ROLLBACK (desfazer).': 'A transaction is already open. Finish it with COMMIT (save) or ROLLBACK (undo).',
    'Não há transação aberta. Comece com BEGIN.': 'No transaction is open. Start with BEGIN.',
    'O banco recusou: uma restrição CHECK não foi respeitada ({0}).': 'The database refused: a CHECK constraint was not met ({0}).',
    'O banco recusou: a chave estrangeira aponta para algo que não existe.': 'The database refused: the foreign key points to something that does not exist.',
    'Não deu para remover essa coluna. Confira o nome com ESTRUTURA <tabela>.': 'Could not drop that column. Check the name with STRUCTURE <table>.',
    'Já existe uma linha com esse valor numa coluna que não pode repetir (PK ou UNIQUE): {0}': 'A row with that value already exists in a column that cannot repeat (PK or UNIQUE): {0}',
    'Uma coluna NOT NULL ficou vazia: {0}': 'A NOT NULL column was left empty: {0}',
    'Tem um caractere estranho na consulta. Aspas abertas e não fechadas?': 'There is an odd character in the query. A quote left open?',
    'Erro do banco: {0}': 'Database error: {0}',
    '{0} linha(s)': '{0} row(s)',
    ' (mostrando as primeiras {0})': ' (showing the first {0})',
  };

  // ---------- textos longos (ajuda, sobre, como jogar, professores) ----------
  var TEXTOS = {
    ajuda: 'TERMINAL COMMANDS\n' +
      '  CASES               lists the cases; CASE <n> opens one\n' +
      '  MENU                back to the home screen (F10)\n' +
      '  MISSION             shows the current mission again\n' +
      '  HINT                asks for a hint (costs points: -10, -20, -40)\n' +
      '  GUIDE               explains the concept behind this mission\n' +
      '  CLUES               opens your case file\n' +
      '  TABLES              lists the tables in the case database (or SHOW TABLES)\n' +
      '  STRUCTURE <table>   shows the columns of a table\n' +
      '  FORM                fills in the website form (lab missions)\n' +
      '  A / B / C / D       answers multiple-choice missions\n' +
      '  RESET               restores the lab copy to the original\n' +
      '  PROCEDURES          lists the database procedures (CALL only in the lab)\n' +
      '  KEYBOARD            turns the clickable SQL blocks on/off\n' +
      '  MUSIC               turns the soundtrack on/off (F8)\n' +
      '  TRACK [n]           switches the music (1 to 6)  \n' +
      '  ABOUT               who made the game\n' +
      '  CLEAR               clears the screen\n' +
      '  RESTART             erases your progress in the open case\n' +
      '  CERTIFICATE         certificate for a solved case (print or PDF)\n' +
      '  CHALLENGE           replays a solved case with no hints, against the clock\n' +
      '  CLASS <code>        sets your class code\n' +
      '  EXPORT              creates the progress code to send to your teacher\n' +
      '  LANGUAGE            switches the game to Portuguese (Português)\n' +
      '\n' +
      '  Anything that starts with SELECT is sent to the database.\n' +
      '  In the LAB you can also use CREATE, ALTER, DROP, INSERT, UPDATE, DELETE,\n' +
      '  BEGIN / COMMIT / ROLLBACK and CALL.\n' +
      '  The ↑ and ↓ arrows bring back earlier commands.\n' +
      '  The case databases are in Portuguese: table names, column names and data.\n' +
      '  The Portuguese commands (AJUDA, DICA, TABELAS...) also work.',

    sobre: 'ABOUT DRCC-DOS\n' +
      '\n' +
      '  Created by DANILO MONTEIRO\n' +
      '  PhD in Computer Science.\n' +
      '  Teaches undergraduate, master\'s and\n' +
      '  doctoral students at CESAR School,\n' +
      '  in Recife, Brazil.\n' +
      '  Researches artificial intelligence, the future\n' +
      '  of work and collaboration between people and AI.\n' +
      '\n' +
      '  LinkedIn: linkedin.com/in/prof-danilo-monteiro\n' +
      '  GitHub:   github.com/dan1lo\n' +
      '\n' +
      '  The idea was born in 2018: teaching SQL through play.\n' +
      '  In 2020 it became a PHP prototype; in 2026,\n' +
      '  this terminal, with four cases following the\n' +
      '  order of the Database courses.\n' +
      '  Rewritten with help from AI (Claude, Anthropic).\n' +
      '\n' +
      '  Code: github.com/dan1lo/sqlGame\n' +
      '  Names, companies and case data are fictional.\n' +
      '  License CC BY-NC-ND 4.0: use and share with\n' +
      '  credit; to adapt or sell it, contact me.',

    como: 'HOW TO PLAY\n' +
      '\n' +
      'Each case is an investigation. You get a terminal connected to the case\n' +
      'database and a police chief who gives you the missions.\n' +
      '\n' +
      '1. Read the mission TASK.\n' +
      '2. Answer the way it asks:\n' +
      '   - by writing an SQL query and pressing ENTER;\n' +
      '   - by typing the right letter (A, B, C or D);\n' +
      '   - in the LAB, a copy of the database where you can create and change\n' +
      '     things (RESET restores the copy).\n' +
      '3. Got it right? The mission is complete and you earn a clue.\n' +
      '\n' +
      'Feel free to explore: queries that do not answer the task just show\n' +
      'the result. Outside the lab the database is read-only.\n' +
      '\n' +
      'The story and the interface are in English, but the case databases are\n' +
      'in Portuguese: table names, column names and data (e.g. clientes = clients).\n' +
      'Use TABLES and STRUCTURE <table> to see them.\n' +
      '\n' +
      'KEYS\n' +
      '  F1 help    F2 mission   F3 hint (costs points)   F4 case file\n' +
      '  F5 tables  F6 command guide   F7 clickable blocks   F8 music\n' +
      '  F10 this menu\n' +
      '\n' +
      'Your progress is saved in this browser.',

    prof: 'FOR TEACHERS\n' +
      '\n' +
      '• Open the game with  ?professor  at the end of the address\n' +
      '  (e.g. index.html?professor) to unlock two terminal commands:\n' +
      '    GOTO <n>    jumps to mission n\n' +
      '    SOLUTION    shows an answer for the current mission\n' +
      '\n' +
      '• Case order (learning order):\n' +
      '    Case 01  ER model, DDL and normalization (DB1)\n' +
      '    Case 02  SELECT queries and INSERT/UPDATE/DELETE (DB1)\n' +
      '    Case 03  transactions, triggers, views, indexes, recursive queries,\n' +
      '             procedures, OLAP (DB2)\n' +
      '    Case 04  SQL injection and defense (wrap-up)\n' +
      '\n' +
      '• Missions are checked by the query RESULT, not by its text.\n' +
      '  Any correct SQL is accepted.\n' +
      '\n' +
      '• Class: share the link with  ?turma=CODE  (e.g. index.html?turma=DB1-2027)\n' +
      '  or ask each student to type  CLASS <code>. At the end, each one types\n' +
      '  EXPORT and sends the code. Paste the codes into  professor.html\n' +
      '  (in Portuguese) to see the class progress, where it gets stuck, and\n' +
      '  download a CSV.\n' +
      '• Certificate (CERTIFICATE) and challenge mode (CHALLENGE) unlock when\n' +
      '  a case is solved.\n' +
      '• Case databases (tables, columns, data) are in Portuguese.\n' +
      '\n' +
      '• Topics per case: docs/ASSUNTOS-POR-CASO.md (Portuguese)\n' +
      '• Script and how to create missions: docs/ROTEIRO.md (Portuguese)',
  };

  function preencher(s, args) {
    return String(s).replace(/\{(\d+)\}/g, function (m, i) { return i < args.length ? String(args[i]) : m; });
  }

  window.SQLGAME_LANG = lang;
  window.SQLGAME_L = function (pt) {
    var args = Array.prototype.slice.call(arguments, 1);
    var txt = lang === 'en' && Object.prototype.hasOwnProperty.call(EN, pt) ? EN[pt] : pt;
    return preencher(txt, args);
  };
  window.SQLGAME_TEXTOS_EN = TEXTOS;
  window.SQLGAME_I18N = { EN: EN, chave: CHAVE };
})();
