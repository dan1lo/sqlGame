// Missões do Caso 02. Cada missão é validada pelo RESULTADO da consulta,
// não pelo texto: qualquer SQL que traga as mesmas linhas é aceito.
//
// Campos:
//   cap        capítulo (ver CAPITULOS)
//   titulo     nome curto da missão
//   briefing   fala da delegada antes da tarefa (história)
//   tarefa     o que o aluno precisa trazer
//   conceito   tópico de SQL (aparece no GUIA)
//   resposta   uma resposta correta (usada para gerar o gabarito)
//   ordem      true = a ordem das linhas importa (missões de ORDER BY)
//   checar     opcional: {umaLinhaCom: [...]} aceita qualquer coluna, desde que
//              volte UMA linha contendo um desses valores
//   armadilhas opcional: [{contem, msg}] dicas quando o aluno cai num engano previsto
//   dicas      3 níveis: ideia -> estrutura -> quase a resposta
//   pista      o que entra no dossiê quando acerta
//   sucesso    fala da delegada depois do acerto

(function () {
'use strict';
const CAPITULOS = [
  { n: 1, titulo: 'Um caso de verdade', patente: 'Recruta' },
  { n: 2, titulo: 'A madrugada de sexta-feira 13', patente: 'Agente' },
  { n: 3, titulo: 'Siga o dinheiro', patente: 'Investigador(a)' },
  { n: 4, titulo: 'A rede de laranjas', patente: 'Investigador(a) Sênior' },
  { n: 5, titulo: 'Rastreando o fantasma', patente: 'Inspetor(a)' },
  { n: 6, titulo: 'O mandado', patente: 'Delegado(a)' },
  { n: 7, titulo: 'O que o script mudou', patente: 'Perito(a) de Dados' },
];


const MISSOES = [
  // ---------------- CAPÍTULO 1 ----------------
  {
    cap: 1, titulo: 'Conhecendo o banco', conceito: 'SELECT *',
    briefing: `Agente, no Detran você conheceu as tabelas por dentro. Agora vai aprender
a fazer PERGUNTAS a elas. Na madrugada de sexta-feira 13 de novembro,
o Banco XCorp foi invadido e alguém desviou dinheiro de vários clientes.
O banco nos deu acesso SOMENTE LEITURA à base de dados deles.
Você vai investigar com SQL. Comece pelo básico: conheça os clientes.`,
    tarefa: 'Mostre TODAS as colunas de TODOS os clientes (tabela clientes).',
    resposta: 'SELECT * FROM clientes',
    dicas: [
      'Para ver tudo de uma tabela, use SELECT com asterisco.',
      'Estrutura: SELECT * FROM <tabela>',
      'SELECT * FROM clientes',
    ],
    pista: 'O banco tem 20 clientes. Contas no formato 0000-0.',
    sucesso: `Ótimo. Isso é uma consulta: você pede, o banco responde.
Dica de agente: digite TABELAS para ver o que mais existe aqui.`,
  },
  {
    cap: 1, titulo: 'Só o que interessa', conceito: 'SELECT colunas',
    briefing: `Tela cheia demais, né? Na investigação a gente só puxa o que precisa.`,
    tarefa: 'Mostre apenas o NOME e a CONTA de todos os clientes.',
    resposta: 'SELECT nome, conta FROM clientes',
    dicas: [
      'Troque o * pelos nomes das colunas que você quer.',
      'Estrutura: SELECT coluna1, coluna2 FROM clientes',
      'SELECT nome, conta FROM clientes',
    ],
    pista: null,
    sucesso: `Bem melhor. Escolher colunas deixa a evidência legível.`,
  },
  {
    cap: 1, titulo: 'Espiando os registros', conceito: 'LIMIT',
    briefing: `A tabela acessos guarda cada login e cada ação feita no sistema do banco.
É ali que o invasor deixou rastros. Mas antes, só dê uma espiada.`,
    tarefa: 'Mostre as 5 primeiras linhas da tabela acessos.',
    resposta: 'SELECT * FROM acessos LIMIT 5',
    dicas: [
      'Existe uma palavra que limita quantas linhas voltam.',
      'Estrutura: SELECT * FROM acessos LIMIT <número>',
      'SELECT * FROM acessos LIMIT 5',
    ],
    pista: 'A tabela acessos registra usuário, IP, data, hora, ação, sucesso (1/0) e dispositivo.',
    sucesso: `Perfeito. Agora você sabe ler o que tem em cada coluna.
Capítulo 1 concluído. Hora de ir para a cena do crime.`,
  },

  // ---------------- CAPÍTULO 2 ----------------
  {
    cap: 2, titulo: 'A noite do ataque', conceito: 'WHERE',
    briefing: `O ataque aconteceu no dia 13 de novembro de 2026.
As datas aqui estão no formato 'AAAA-MM-DD', entre aspas simples.`,
    tarefa: "Mostre todos os acessos do dia '2026-11-13'.",
    resposta: "SELECT * FROM acessos WHERE data = '2026-11-13'",
    dicas: [
      'Você precisa FILTRAR as linhas pela coluna data.',
      "Estrutura: SELECT * FROM acessos WHERE data = '...'",
      "SELECT * FROM acessos WHERE data = '2026-11-13'",
    ],
    pista: null,
    sucesso: `Repare nos horários: alguém estava no sistema às 3 da manhã.
E repare na coluna dispositivo. Ninguém do banco usa aquilo.`,
  },
  {
    cap: 2, titulo: 'Tentativas frustradas', conceito: 'WHERE com número',
    briefing: `Quando alguém erra a senha, o sistema grava sucesso = 0.
Invasores costumam errar muito antes de acertar.`,
    tarefa: 'Mostre todos os acessos que FALHARAM (sucesso igual a 0).',
    resposta: 'SELECT * FROM acessos WHERE sucesso = 0',
    dicas: [
      'Filtre pela coluna sucesso. Número não leva aspas.',
      'Estrutura: SELECT * FROM acessos WHERE sucesso = <número>',
      'SELECT * FROM acessos WHERE sucesso = 0',
    ],
    pista: "Às 02:51 alguém tentou entrar como 'admin', 'root' e 'mqueiroz' e falhou.",
    sucesso: `Clássico: chutaram contas genéricas como admin e root.
Mas alguém CONSEGUIU entrar. Precisamos saber quem.`,
  },
  {
    cap: 2, titulo: 'Quem conseguiu entrar?', conceito: 'AND',
    briefing: `Junte as pistas: dia 13, antes das 6 da manhã, e com sucesso.`,
    tarefa: "Mostre os acessos do dia '2026-11-13', antes das '06:00', que tiveram sucesso = 1.",
    resposta: "SELECT * FROM acessos WHERE data = '2026-11-13' AND hora < '06:00' AND sucesso = 1",
    dicas: [
      'Você precisa de TRÊS condições ao mesmo tempo. Junte com AND.',
      "Estrutura: WHERE data = '...' AND hora < '...' AND sucesso = ...",
      "SELECT * FROM acessos WHERE data = '2026-11-13' AND hora < '06:00' AND sucesso = 1",
    ],
    pista: "O invasor entrou com o usuário 'rsantos'. Dispositivo: Linux. (SUSPEITO USA LINUX)",
    traco: { sistema: 'Linux' },
    sucesso: `Usuário rsantos. E o computador era Linux, com Firefox.
Anote isso: o nosso hacker usa LINUX. Quem é rsantos?`,
  },
  {
    cap: 2, titulo: 'Quem é rsantos?', conceito: 'WHERE',
    briefing: `A tabela funcionarios tem o usuário de cada pessoa do banco.`,
    tarefa: "Encontre na tabela funcionarios quem tem o usuario 'rsantos'.",
    resposta: "SELECT * FROM funcionarios WHERE usuario = 'rsantos'",
    dicas: [
      'Mesma ideia de antes, mas na tabela funcionarios.',
      "Estrutura: SELECT * FROM funcionarios WHERE usuario = '...'",
      "SELECT * FROM funcionarios WHERE usuario = 'rsantos'",
    ],
    pista: 'rsantos = Roberto Santos, DESLIGADO em 30/09/2026. A conta dele ainda funcionava!',
    sucesso: `Roberto Santos foi desligado em setembro (ativo = 0).
Mesmo assim, a senha dele funcionou de primeira na madrugada. Estranho...
Ele é o culpado? Ou alguém usou a conta dele?`,
  },
  {
    cap: 2, titulo: 'Chutando senhas', conceito: 'IN',
    briefing: `Quero ver só as tentativas com as contas genéricas que o invasor chutou.`,
    tarefa: "Mostre os acessos cujo usuario é 'admin' ou 'root'.",
    resposta: "SELECT * FROM acessos WHERE usuario IN ('admin', 'root')",
    dicas: [
      'Dá para usar OR, mas existe um atalho para listas: IN.',
      "Estrutura: WHERE usuario IN ('...', '...')",
      "SELECT * FROM acessos WHERE usuario IN ('admin', 'root')",
    ],
    pista: 'Todas as tentativas vieram do IP 45.83.91.20.',
    sucesso: `Todas do mesmo IP: 45.83.91.20. Guarde esse número.`,
  },
  {
    cap: 2, titulo: 'Apagando rastros', conceito: 'LIKE',
    briefing: `Hackers tentam apagar os logs depois do serviço. Se falharam, ficou registrado.
Não sei o texto exato da ação, só que tem a palavra APAGAR.`,
    tarefa: "Mostre os acessos cuja acao contém a palavra 'APAGAR'.",
    resposta: "SELECT * FROM acessos WHERE acao LIKE '%APAGAR%'",
    dicas: [
      'Para buscar um pedaço de texto, use LIKE com %.',
      "Estrutura: WHERE acao LIKE '%...%'",
      "SELECT * FROM acessos WHERE acao LIKE '%APAGAR%'",
    ],
    pista: "Às 08:31, de DENTRO do banco, o funcionário 'dfarias' também tentou APAGAR LOGS.",
    sucesso: `Duas tentativas! Uma do invasor às 03:41...
e outra às 08:31, de um IP interno, pelo usuário dfarias. Por que um
funcionário apagaria logs na manhã seguinte ao ataque?`,
  },
  {
    cap: 2, titulo: 'Arquivos suspeitos', conceito: 'LIKE',
    briefing: `O invasor enviou algum arquivo para o servidor. Ações de envio começam com UPLOAD.`,
    tarefa: "Mostre os acessos cuja acao COMEÇA com 'UPLOAD'.",
    resposta: "SELECT * FROM acessos WHERE acao LIKE 'UPLOAD%'",
    dicas: [
      'O % pode ir só no final: aí o texto precisa COMEÇAR com o que vem antes.',
      "Estrutura: WHERE acao LIKE '...%'",
      "SELECT * FROM acessos WHERE acao LIKE 'UPLOAD%'",
    ],
    pista: 'Arquivo sangria.py: o invasor programa em PYTHON. (SUSPEITO USA PYTHON)',
    traco: { linguagem: 'Python' },
    sucesso: `sangria.py: um script em Python. Mais um traço do perfil:
o nosso hacker programa em PYTHON.`,
  },
  {
    cap: 2, titulo: 'Quem mexeu na conta?', conceito: 'LIKE',
    briefing: `Se a senha do Roberto funcionou de primeira, talvez alguém tenha mexido nela antes.
Procure ações que mencionem 'rsantos' no texto.`,
    tarefa: "Mostre os acessos cuja acao contém 'rsantos'.",
    resposta: "SELECT * FROM acessos WHERE acao LIKE '%rsantos%'",
    dicas: [
      'É busca de pedaço de texto de novo, agora na coluna acao.',
      "Estrutura: WHERE acao LIKE '%...%'",
      "SELECT * FROM acessos WHERE acao LIKE '%rsantos%'",
    ],
    pista: 'Na véspera, às 23:58, dfarias ALTEROU A SENHA de rsantos. Há alguém de dentro!',
    sucesso: `Na véspera, às 23:58, dfarias trocou a senha da conta do Roberto.
Três horas depois, o invasor entrou com essa conta. Temos alguém de DENTRO.
(E se já tinha a senha, por que tentou admin e root antes? Guarde a pergunta.)
Capítulo 2 concluído. Agora vamos atrás do dinheiro.`,
  },

  // ---------------- CAPÍTULO 3 ----------------
  {
    cap: 3, titulo: 'Transferências sem explicação', conceito: 'IS NULL',
    briefing: `Toda transferência normal tem uma descrição: "Aluguel", "Pizza"...
O script do invasor não preencheu esse campo. Ficou vazio: NULL.`,
    tarefa: 'Mostre as transferências cuja descricao está vazia (NULL).',
    resposta: 'SELECT * FROM transferencias WHERE descricao IS NULL',
    armadilhas: [{ contem: '= NULL', msg: 'Cuidado: "= NULL" nunca dá certo, porque NULL não é igual a nada. Use IS NULL.' }],
    dicas: [
      'NULL é especial: não se compara com =.',
      'Estrutura: WHERE coluna IS NULL',
      'SELECT * FROM transferencias WHERE descricao IS NULL',
    ],
    pista: 'As transferências fraudulentas têm descricao NULL, todas na madrugada do dia 13.',
    sucesso: `Achamos as transferências do golpe. De 03:03 a 03:38, uma atrás da outra.`,
  },
  {
    cap: 3, titulo: 'Do maior para o menor', conceito: 'ORDER BY',
    briefing: `Quero ver essas transferências do golpe ordenadas pelo valor, da maior para a menor.`,
    tarefa: 'Mostre as transferências com descricao NULL, ordenadas por valor do MAIOR para o MENOR.',
    resposta: 'SELECT * FROM transferencias WHERE descricao IS NULL ORDER BY valor DESC',
    ordem: true,
    dicas: [
      'Use o mesmo filtro da missão anterior e acrescente uma ordenação.',
      'Estrutura: ... WHERE descricao IS NULL ORDER BY valor DESC',
      'SELECT * FROM transferencias WHERE descricao IS NULL ORDER BY valor DESC',
    ],
    pista: 'Nenhuma transferência passou de R$ 10.000: o alarme do banco dispara a partir desse valor.',
    sucesso: `Viu? A maior é R$ 9.990. Nenhuma chega a R$ 10.000, que é quando o
alarme do banco dispara. Quem fez isso conhecia as regras internas.`,
  },
  {
    cap: 3, titulo: 'Quantas foram?', conceito: 'COUNT',
    briefing: `O juiz vai perguntar: quantas transferências fraudulentas foram feitas?
Não quero que você conte na tela. Quero que o banco conte.`,
    tarefa: 'CONTE quantas transferências têm descricao NULL.',
    resposta: 'SELECT COUNT(*) FROM transferencias WHERE descricao IS NULL',
    dicas: [
      'Existe uma função que conta linhas.',
      'Estrutura: SELECT COUNT(*) FROM ... WHERE ...',
      'SELECT COUNT(*) FROM transferencias WHERE descricao IS NULL',
    ],
    pista: 'Foram 12 transferências fraudulentas.',
    sucesso: `12 transferências. Anotado no relatório.`,
  },
  {
    cap: 3, titulo: 'O tamanho do rombo', conceito: 'SUM',
    briefing: `E quanto dinheiro saiu, no total?`,
    tarefa: 'SOME o valor de todas as transferências com descricao NULL.',
    resposta: 'SELECT SUM(valor) FROM transferencias WHERE descricao IS NULL',
    dicas: [
      'COUNT conta linhas. Para somar valores, a função é outra.',
      'Estrutura: SELECT SUM(coluna) FROM ... WHERE ...',
      'SELECT SUM(valor) FROM transferencias WHERE descricao IS NULL',
    ],
    pista: 'Total desviado: R$ 116.340,00.',
    sucesso: `R$ 116.340,00 em pouco mais de meia hora. Para onde foi esse dinheiro?`,
  },
  {
    cap: 3, titulo: 'Para onde foi?', conceito: 'DISTINCT',
    briefing: `O dinheiro foi para algumas contas de destino, mas elas se repetem.
Quero a lista SEM repetição.`,
    tarefa: 'Mostre as contas de destino (conta_destino) das transferências com descricao NULL, sem repetir.',
    resposta: 'SELECT DISTINCT conta_destino FROM transferencias WHERE descricao IS NULL',
    dicas: [
      'Existe uma palavra que remove linhas repetidas. Ela vem logo depois do SELECT.',
      'Estrutura: SELECT DISTINCT coluna FROM ... WHERE ...',
      'SELECT DISTINCT conta_destino FROM transferencias WHERE descricao IS NULL',
    ],
    pista: 'O dinheiro foi para 3 contas: 7781-2, 4410-9 e 9932-0.',
    sucesso: `Só três contas receberam tudo. Em gíria policial, são as contas "laranja".
Capítulo 3 concluído.`,
  },

  // ---------------- CAPÍTULO 4 ----------------
  {
    cap: 4, titulo: 'Quanto cada laranja recebeu', conceito: 'GROUP BY',
    briefing: `Para cada conta de destino, quero saber o total que ela recebeu no golpe.`,
    tarefa: 'Mostre conta_destino e a SOMA do valor, agrupando por conta_destino (só transferências com descricao NULL).',
    resposta: 'SELECT conta_destino, SUM(valor) FROM transferencias WHERE descricao IS NULL GROUP BY conta_destino',
    dicas: [
      'Você quer um total POR conta. Isso é agrupar.',
      'Estrutura: SELECT conta_destino, SUM(valor) FROM ... WHERE ... GROUP BY conta_destino',
      'SELECT conta_destino, SUM(valor) FROM transferencias WHERE descricao IS NULL GROUP BY conta_destino',
    ],
    pista: null,
    sucesso: `Duas contas receberam quase R$ 49 mil cada. A 4410-9 recebeu menos,
mas não esqueça dela.`,
  },
  {
    cap: 4, titulo: 'As contas principais', conceito: 'HAVING',
    briefing: `Quero só as contas que receberam 3 ou mais transferências do golpe.`,
    tarefa: 'Mostre conta_destino e a QUANTIDADE de transferências (descricao NULL), só das contas com 3 ou mais.',
    resposta: 'SELECT conta_destino, COUNT(*) FROM transferencias WHERE descricao IS NULL GROUP BY conta_destino HAVING COUNT(*) >= 3',
    dicas: [
      'Agrupe por conta e conte. Depois filtre os GRUPOS (não as linhas).',
      'Estrutura: ... GROUP BY conta_destino HAVING COUNT(*) >= 3',
      'SELECT conta_destino, COUNT(*) FROM transferencias WHERE descricao IS NULL GROUP BY conta_destino HAVING COUNT(*) >= 3',
    ],
    pista: 'Contas 7781-2 e 9932-0 receberam 5 transferências cada.',
    sucesso: `7781-2 e 9932-0, cinco transferências cada. São as contas principais.`,
  },
  {
    cap: 4, titulo: 'Força bruta', conceito: 'HAVING',
    briefing: `Vamos confirmar de onde veio o ataque. Agrupe as tentativas que falharam por IP.`,
    tarefa: 'Mostre o ip e a quantidade de acessos que falharam (sucesso = 0), só dos IPs com 3 ou mais falhas.',
    resposta: 'SELECT ip, COUNT(*) FROM acessos WHERE sucesso = 0 GROUP BY ip HAVING COUNT(*) >= 3',
    dicas: [
      'Primeiro WHERE (só falhas), depois GROUP BY ip, depois HAVING.',
      'Estrutura: SELECT ip, COUNT(*) FROM acessos WHERE ... GROUP BY ip HAVING ...',
      'SELECT ip, COUNT(*) FROM acessos WHERE sucesso = 0 GROUP BY ip HAVING COUNT(*) >= 3',
    ],
    pista: 'O IP 45.83.91.20 falhou 6 vezes: 5 logins errados e uma tentativa de apagar os logs.',
    sucesso: `Seis falhas do mesmo IP: cinco logins errados em sequência (força bruta)
e uma tentativa de apagar os logs.
Capítulo 4 concluído. Hora de descobrir ONDE está esse IP.`,
  },

  // ---------------- CAPÍTULO 5 ----------------
  {
    cap: 5, titulo: 'Onde fica esse IP?', conceito: 'WHERE',
    briefing: `A tabela ips diz em que cidade fica cada endereço.`,
    tarefa: "Mostre os dados do ip '45.83.91.20' na tabela ips.",
    resposta: "SELECT * FROM ips WHERE ip = '45.83.91.20'",
    dicas: [
      'É um WHERE simples, na tabela ips.',
      "Estrutura: SELECT * FROM ips WHERE ip = '...'",
      "SELECT * FROM ips WHERE ip = '45.83.91.20'",
    ],
    pista: 'O IP 45.83.91.20 é uma VPN em Amsterdã. A cidade verdadeira continua escondida.',
    sucesso: `Amsterdã... mas o tipo é "vpn". Uma VPN esconde a localização real.
O hacker NÃO está necessariamente em Amsterdã. Precisamos de um descuido.`,
  },
  {
    cap: 5, titulo: 'A VPN caiu', conceito: 'JOIN',
    briefing: `Cruze os acessos do rsantos no dia 13 com a tabela ips, para ver a cidade de cada ação.
As duas tabelas têm a coluna ip em comum.`,
    tarefa: "Mostre hora, acao, ip e cidade dos acessos do usuario 'rsantos' no dia '2026-11-13' (JOIN de acessos com ips).",
    resposta: "SELECT a.hora, a.acao, a.ip, i.cidade FROM acessos a JOIN ips i ON a.ip = i.ip WHERE a.usuario = 'rsantos' AND a.data = '2026-11-13'",
    dicas: [
      'Junte acessos e ips pela coluna ip. Use apelidos (a e i) para não confundir.',
      'Estrutura: SELECT a.hora, a.acao, a.ip, i.cidade FROM acessos a JOIN ips i ON a.ip = i.ip WHERE ...',
      "SELECT a.hora, a.acao, a.ip, i.cidade FROM acessos a JOIN ips i ON a.ip = i.ip WHERE a.usuario = 'rsantos' AND a.data = '2026-11-13'",
    ],
    pista: 'Às 03:01 a VPN caiu e o IP real apareceu: FLORIANÓPOLIS. (SUSPEITO MORA EM FLORIANÓPOLIS)',
    traco: { cidade: 'Florianópolis' },
    sucesso: `ACHAMOS! Às 03:01 a VPN caiu por um minuto e o IP real vazou: Florianópolis.
O nosso hacker mora em FLORIANÓPOLIS.`,
  },
  {
    cap: 5, titulo: 'Os donos das contas', conceito: 'JOIN',
    briefing: `Quem são os donos das contas que receberam o dinheiro?
A conta_destino da transferência é a conta de um cliente.`,
    tarefa: 'Mostre, sem repetir, conta_destino, nome e cidade dos clientes que receberam transferências com descricao NULL.',
    resposta: 'SELECT DISTINCT t.conta_destino, c.nome, c.cidade FROM transferencias t JOIN clientes c ON t.conta_destino = c.conta WHERE t.descricao IS NULL',
    dicas: [
      'Junte transferencias com clientes: conta_destino de um = conta do outro.',
      'Estrutura: SELECT DISTINCT t.conta_destino, c.nome, c.cidade FROM transferencias t JOIN clientes c ON ... WHERE ...',
      'SELECT DISTINCT t.conta_destino, c.nome, c.cidade FROM transferencias t JOIN clientes c ON t.conta_destino = c.conta WHERE t.descricao IS NULL',
    ],
    pista: 'Contas laranja: Juliana Prado (Florianópolis, cliente desde 29/10) e DIEGO FARIAS (Recife).',
    sucesso: `Juliana Prado, de Florianópolis, abriu a conta duas semanas antes do golpe.
O IP que vazou também é de Florianópolis, mas não é dela: a operadora diz que é de
outro endereço, e ela não está no cadastro de hackers.
E Diego Farias... esse nome não é estranho. Mas espere: eram TRÊS contas.
Por que só apareceram duas?`,
  },
  {
    cap: 5, titulo: 'A conta que sumiu', conceito: 'LEFT JOIN',
    briefing: `O JOIN normal esconde quem não tem par. Quero ver as três contas,
mesmo a que não é de nenhum cliente do banco.`,
    tarefa: 'Mostre, sem repetir, conta_destino e nome do cliente para as transferências com descricao NULL, incluindo contas SEM dono no banco.',
    resposta: 'SELECT DISTINCT t.conta_destino, c.nome FROM transferencias t LEFT JOIN clientes c ON t.conta_destino = c.conta WHERE t.descricao IS NULL',
    dicas: [
      'Troque o JOIN por um tipo de junção que mantém todas as linhas da esquerda.',
      'Estrutura: ... FROM transferencias t LEFT JOIN clientes c ON t.conta_destino = c.conta WHERE ...',
      'SELECT DISTINCT t.conta_destino, c.nome FROM transferencias t LEFT JOIN clientes c ON t.conta_destino = c.conta WHERE t.descricao IS NULL',
    ],
    pista: 'A conta 9932-0 não é do XCorp (nome NULL): é de um banco no exterior. Pedido de cooperação enviado.',
    sucesso: `A 9932-0 veio com nome NULL: não é conta do XCorp. É de um banco no exterior.
Já mandei o pedido de cooperação internacional. Voltemos ao Diego.`,
  },
  {
    cap: 5, titulo: 'Funcionário e cliente', conceito: 'JOIN',
    briefing: `Tenho um palpite. Cruze funcionarios com clientes pelo nome.`,
    tarefa: 'Mostre nome e usuario do funcionário e a conta de cliente, para quem é ao mesmo tempo funcionário e cliente (JOIN pelo nome).',
    resposta: 'SELECT f.nome, f.usuario, c.conta FROM funcionarios f JOIN clientes c ON f.nome = c.nome',
    dicas: [
      'Junte funcionarios e clientes usando a coluna nome das duas.',
      'Estrutura: SELECT f.nome, f.usuario, c.conta FROM funcionarios f JOIN clientes c ON f.nome = c.nome',
      'SELECT f.nome, f.usuario, c.conta FROM funcionarios f JOIN clientes c ON f.nome = c.nome',
    ],
    pista: 'Diego Farias (usuário dfarias, técnico de TI) é dono da conta 4410-9, que recebeu R$ 18.900.',
    sucesso: `Diego Farias: técnico de suporte, usuário dfarias, dono da conta 4410-9.
Ele trocou a senha do Roberto, recebeu parte do dinheiro e tentou apagar os logs.
Capítulo 5 concluído. Falta o hacker.`,
  },

  // ---------------- CAPÍTULO 6 ----------------
  {
    cap: 6, titulo: 'Suspeitos na cidade', conceito: 'Subconsulta',
    briefing: `A tabela suspeitos é o nosso cadastro de hackers conhecidos.
Quero os suspeitos que moram na cidade do IP residencial que vazou,
mas SEM digitar o nome da cidade: deixe uma subconsulta buscar na tabela ips.`,
    tarefa: "Mostre os suspeitos cuja cidade é igual à cidade do IP de tipo 'residencial' (use uma subconsulta).",
    resposta: "SELECT * FROM suspeitos WHERE cidade = (SELECT cidade FROM ips WHERE tipo = 'residencial')",
    exigeSubconsulta: true,
    dicas: [
      'O SELECT de dentro descobre a cidade; o de fora usa essa cidade no WHERE.',
      "Estrutura: SELECT * FROM suspeitos WHERE cidade = (SELECT cidade FROM ips WHERE tipo = '...')",
      "SELECT * FROM suspeitos WHERE cidade = (SELECT cidade FROM ips WHERE tipo = 'residencial')",
    ],
    pista: null,
    sucesso: `Quatro suspeitos em Florianópolis. Precisamos afunilar.`,
  },
  {
    cap: 6, titulo: 'Os laranjas, de novo', conceito: 'Subconsulta',
    briefing: `Para o relatório: liste os nomes dos clientes cujas contas receberam dinheiro do golpe,
usando IN com uma subconsulta.`,
    tarefa: 'Mostre o nome dos clientes cuja conta está na lista de conta_destino das transferências com descricao NULL.',
    resposta: 'SELECT nome FROM clientes WHERE conta IN (SELECT conta_destino FROM transferencias WHERE descricao IS NULL)',
    exigeSubconsulta: true,
    dicas: [
      'A subconsulta devolve uma lista de contas. Use IN para testar se a conta do cliente está nela.',
      'Estrutura: SELECT nome FROM clientes WHERE conta IN (SELECT conta_destino FROM ... WHERE ...)',
      'SELECT nome FROM clientes WHERE conta IN (SELECT conta_destino FROM transferencias WHERE descricao IS NULL)',
    ],
    pista: 'Relatório: Diego Farias e Juliana Prado receberam dinheiro do golpe.',
    sucesso: `Relatório pronto. Agora, o grande final.`,
  },
  {
    cap: 6, titulo: 'O mandado de prisão', conceito: 'Tudo junto',
    briefing: `Abra o seu dossiê (comando PISTAS). Você juntou três traços do hacker.
Use todos eles para encontrar UMA pessoa na tabela suspeitos.
Se vier mais de uma, falta filtro. Se vier a pessoa errada, a juíza não assina.`,
    tarefa: 'Encontre na tabela suspeitos o ÚNICO suspeito que bate com todas as pistas do dossiê.',
    resposta: "SELECT * FROM suspeitos WHERE cidade = 'Florianópolis' AND sistema = 'Linux' AND linguagem = 'Python'",
    checar: { umaLinhaCom: ['Lívia Torres', 'Byte Fantasma'] },
    armadilhas: [
      { contem: 'Zumbi', msg: 'Zumbi mora em Amsterdã... mas Amsterdã era só a VPN! Lembre onde o IP real vazou.' },
      { contem: 'Sombra', msg: 'Sombra mora em Recife. O ataque não veio de Recife: confira a cidade no dossiê.' },
      { contem: 'Nébula', msg: 'Nébula mora em Curitiba. Falta filtrar pela cidade.' },
    ],
    dicas: [
      'Digite PISTAS e veja os três traços: cidade, sistema e linguagem.',
      "Estrutura: SELECT * FROM suspeitos WHERE cidade = '...' AND sistema = '...' AND linguagem = '...'",
      "SELECT * FROM suspeitos WHERE cidade = 'Florianópolis' AND sistema = 'Linux' AND linguagem = 'Python'",
    ],
    pista: 'HACKER IDENTIFICADA: Lívia Torres, a "Byte Fantasma".',
    sucesso: `É ela. Lívia Torres, conhecida como "Byte Fantasma".
Florianópolis, Linux, Python, especialista em invasão bancária.`,
  },

  // ---------------- CAPÍTULO 7: modificações (DML) ----------------
  {
    cap: 7, titulo: 'O log de comandos', conceito: 'DML',
    briefing: `Antes de fechar o relatório, o banco pede uma coisa: saber EXATAMENTE o que o
script sangria.py mudou nos dados. O banco grava todo comando de modificação
na tabela log_sql: quem, quando, o texto do comando e se deu certo.`,
    tarefa: "Mostre todos os comandos do log_sql executados pelo usuario 'rsantos'.",
    resposta: "SELECT * FROM log_sql WHERE usuario = 'rsantos'",
    dicas: [
      'É um WHERE simples, na tabela log_sql.',
      "Estrutura: SELECT * FROM log_sql WHERE usuario = '...'",
      "SELECT * FROM log_sql WHERE usuario = 'rsantos'",
    ],
    pista: 'O script executou INSERT em transferencias e UPDATE em clientes, aos pares.',
    sucesso: `Olhe a coluna comando. Não são SELECTs: são comandos que MUDAM dados.
INSERT, UPDATE e DELETE são a parte da DML que modifica. Vamos entender cada um.`,
  },
  {
    cap: 7, tipo: 'escolha', titulo: 'Lendo um UPDATE', conceito: 'UPDATE e DELETE',
    briefing: `Um dos comandos do script foi este:

    UPDATE clientes SET saldo = saldo - 9800 WHERE conta = '9011-5';`,
    tarefa: 'O que esse comando fez? Responda A, B, C ou D.',
    opcoes: {
      A: 'Criou uma conta nova com saldo de R$ 9.800.',
      B: 'Tirou R$ 9.800 do saldo da conta 9011-5, e só dela.',
      C: 'Tirou R$ 9.800 do saldo de todos os clientes.',
      D: 'Mostrou o saldo da conta 9011-5 menos 9.800, sem alterar nada.',
    },
    correta: 'B',
    porque: {
      A: 'Criar linha nova é INSERT. UPDATE muda linhas que já existem.',
      B: 'Isso. SET diz o que muda (saldo vira saldo - 9800); WHERE diz em quais linhas.',
      C: 'Seria assim se NÃO tivesse WHERE. O WHERE limita à conta 9011-5.',
      D: 'Isso seria um SELECT saldo - 9800 ... O UPDATE grava a mudança de verdade.',
    },
    dicas: ['Repare no WHERE.', 'SET muda, WHERE escolhe as linhas.', 'Resposta: B'],
    pista: 'UPDATE ... SET ... WHERE: muda colunas das linhas que passam no WHERE.',
    sucesso: `Exato. E o script fez isso logo depois de cada transferência falsa.`,
  },
  {
    cap: 7, tipo: 'escolha', titulo: 'Lendo um INSERT', conceito: 'DML',
    briefing: `E este outro, sempre antes do UPDATE:

    INSERT INTO transferencias
    VALUES (9, '9011-5', '7781-2', 9800, '2026-11-13', '03:03', NULL);`,
    tarefa: 'O que esse comando fez? Responda A, B, C ou D.',
    opcoes: {
      A: 'Acrescentou uma linha nova na tabela transferencias, com descrição vazia.',
      B: 'Alterou a transferência de número 9 que já existia.',
      C: 'Criou a tabela transferencias.',
      D: 'Transferiu o dinheiro sozinho, sem precisar de mais nada.',
    },
    correta: 'A',
    porque: {
      A: 'Isso. INSERT acrescenta linhas. Os valores vão na ordem das colunas, e o NULL ficou na descricao.',
      B: 'Mudar uma linha existente é UPDATE. INSERT sempre cria linha nova.',
      C: 'Criar tabela é CREATE TABLE, um comando DDL, como no Detran.',
      D: 'O INSERT só registrou a transferência. Quem mexeu nos saldos foram os UPDATEs depois dele.',
    },
    dicas: ['INSERT = inserir.', 'Lembre por que as transferências do golpe tinham descricao NULL.', 'Resposta: A'],
    pista: 'INSERT INTO tabela VALUES (...): cria uma linha nova.',
    sucesso: `Por isso as transferências do golpe tinham descrição NULL: o script mandou NULL.`,
  },
  {
    cap: 7, titulo: 'Antes e depois', conceito: 'EXCEPT e INTERSECT',
    briefing: `O banco guardou uma cópia dos clientes de antes do ataque: backup_clientes.
Compare o antes com o depois. EXCEPT devolve as linhas do primeiro SELECT
que NÃO aparecem no segundo.`,
    tarefa: 'Mostre id, nome e saldo dos clientes do backup que NÃO estão iguais na tabela clientes atual (use EXCEPT).',
    resposta: 'SELECT id, nome, saldo FROM backup_clientes EXCEPT SELECT id, nome, saldo FROM clientes',
    dicas: [
      'Dois SELECTs com as mesmas colunas, ligados por EXCEPT.',
      'Estrutura: SELECT id, nome, saldo FROM backup_clientes EXCEPT SELECT ... FROM clientes',
      'SELECT id, nome, saldo FROM backup_clientes EXCEPT SELECT id, nome, saldo FROM clientes',
    ],
    pista: '12 clientes tiveram o saldo alterado: 10 perderam dinheiro, 2 (Juliana e Diego) ganharam.',
    sucesso: `Doze saldos mudaram. Dez contas perderam dinheiro e duas ganharam:
a da Juliana e a do Diego. Os números batem com o log.`,
  },
  {
    cap: 7, titulo: 'O que não mudou', conceito: 'EXCEPT e INTERSECT',
    briefing: `Agora o contrário: quais clientes estão IGUAIS antes e depois?
INTERSECT devolve só as linhas que aparecem nos dois SELECTs.`,
    tarefa: 'Mostre id, nome e saldo dos clientes que estão idênticos em clientes e backup_clientes (use INTERSECT).',
    resposta: 'SELECT id, nome, saldo FROM clientes INTERSECT SELECT id, nome, saldo FROM backup_clientes',
    dicas: [
      'Mesma ideia, trocando EXCEPT por INTERSECT.',
      'Estrutura: SELECT id, nome, saldo FROM clientes INTERSECT SELECT ... FROM backup_clientes',
      'SELECT id, nome, saldo FROM clientes INTERSECT SELECT id, nome, saldo FROM backup_clientes',
    ],
    pista: '8 clientes não foram afetados.',
    sucesso: `Oito clientes intactos. 12 + 8 = 20: todo mundo contado.`,
  },
  {
    cap: 7, tipo: 'escolha', titulo: 'O DELETE que falhou', conceito: 'UPDATE e DELETE',
    briefing: `No fim, o script tentou isto, e o banco NEGOU por falta de permissão:

    DELETE FROM acessos;`,
    tarefa: 'Se tivesse funcionado, o que aconteceria? Responda A, B, C ou D.',
    opcoes: {
      A: 'A tabela acessos deixaria de existir.',
      B: 'Só as linhas do usuário rsantos seriam apagadas.',
      C: 'TODAS as linhas de acessos seriam apagadas, e a tabela ficaria vazia.',
      D: 'Nada, porque DELETE precisa de WHERE para funcionar.',
    },
    correta: 'C',
    porque: {
      A: 'Fazer a tabela sumir é DROP TABLE (DDL). DELETE apaga linhas e deixa a tabela, vazia.',
      B: "Para isso precisaria de WHERE usuario = 'rsantos'. Sem WHERE, vale para todas as linhas.",
      C: 'Isso. DELETE sem WHERE apaga tudo. Por isso a regra de ouro: escreva o WHERE antes.',
      D: 'O WHERE é opcional, e esse é o perigo: sem ele, o comando vale para a tabela inteira.',
    },
    dicas: ['Sem WHERE, quais linhas são atingidas?', 'DELETE apaga linhas, DROP apaga a tabela.', 'Resposta: C'],
    pista: 'DELETE sem WHERE apaga todas as linhas. Só a falta de permissão salvou as provas.',
    sucesso: `Exato. Quem salvou as provas foi a permissão do banco, não o hacker.`,
  },
  {
    cap: 7, lab: true, titulo: 'Registrando o estorno', conceito: 'DML',
    briefing: `A juíza mandou devolver o dinheiro da cliente Sofia Cardoso (conta 9011-5), que perdeu
R$ 19.700, a partir da conta da Juliana (7781-2). Primeiro, registre o estorno.
Você está no LABORATÓRIO: uma cópia do banco onde é permitido modificar.
Errou? Digite RESETAR para voltar a cópia ao original.`,
    tarefa: "Insira em transferencias a linha: id 21, origem '7781-2', destino '9011-5', valor 19700, data '2026-11-14', hora '10:00', descricao 'Estorno judicial'.",
    exemplo: "INSERT INTO transferencias VALUES (21, '7781-2', '9011-5', 19700, '2026-11-14', '10:00', 'Estorno judicial')",
    verificar: ({ run }) => {
      const r = run('SELECT conta_origem, conta_destino, valor, descricao FROM transferencias WHERE id = 21').values[0];
      if (!r) return { ok: false, motivo: 'Ainda não existe transferência com id 21.' };
      if (r[0] !== '7781-2' || r[1] !== '9011-5') return { ok: false, motivo: 'Confira origem e destino: sai da 7781-2 e vai para a 9011-5.' };
      if (Number(r[2]) !== 19700) return { ok: false, motivo: 'O valor deve ser 19700.' };
      if (!/estorno/i.test(r[3] || '')) return { ok: false, motivo: "A descrição deve ser 'Estorno judicial'." };
      return { ok: true };
    },
    dicas: [
      'INSERT INTO tabela VALUES (...), com os valores na ordem das colunas (ESTRUTURA transferencias).',
      "Texto entre aspas simples, números sem aspas: (21, '7781-2', '9011-5', 19700, ...)",
      "INSERT INTO transferencias VALUES (21, '7781-2', '9011-5', 19700, '2026-11-14', '10:00', 'Estorno judicial')",
    ],
    pista: 'Estorno registrado no laboratório (transferência 21).',
    sucesso: `Registrado. Agora o saldo.`,
  },
  {
    cap: 7, lab: true, titulo: 'Devolvendo o saldo', conceito: 'UPDATE e DELETE',
    briefing: `Agora devolva os R$ 19.700 ao saldo da conta 9011-5. SÓ dessa conta.
(Laboratório: RESETAR volta ao original.)`,
    tarefa: "Aumente em 19700 o saldo da conta '9011-5' na tabela clientes, sem mexer em nenhuma outra conta.",
    exemplo: "UPDATE clientes SET saldo = saldo + 19700 WHERE conta = '9011-5'",
    verificar: ({ run, orig }) => {
      const sofia = run("SELECT saldo FROM clientes WHERE conta = '9011-5'").values[0][0];
      const outros = "SELECT id, saldo FROM clientes WHERE conta <> '9011-5' ORDER BY id";
      if (JSON.stringify(run(outros).values) !== JSON.stringify(orig(outros).values)) {
        return { ok: false, motivo: 'Outras contas mudaram! Faltou o WHERE? Digite RESETAR e tente de novo.' };
      }
      if (Math.abs(sofia - 279700) > 0.001) return { ok: false, motivo: `O saldo da 9011-5 está em ${sofia}. Deveria ficar em 279700 (260000 + 19700).` };
      return { ok: true };
    },
    dicas: [
      'UPDATE ... SET saldo = saldo + ... WHERE ...',
      "Não esqueça o WHERE conta = '9011-5', senão todo mundo ganha dinheiro.",
      "UPDATE clientes SET saldo = saldo + 19700 WHERE conta = '9011-5'",
    ],
    pista: 'Saldo da Sofia restaurado no laboratório: R$ 279.700.',
    sucesso: `Saldo de volta ao que era antes do ataque. O banco vai repetir isso para as outras contas.
Num banco de verdade, o débito na conta da Juliana entra junto, na MESMA transação:
ou as duas coisas acontecem, ou nenhuma. Isso é assunto do Caso 03.`,
  },
  {
    cap: 7, lab: true, titulo: 'Limpando o ruído', conceito: 'UPDATE e DELETE',
    briefing: `Última tarefa. Para o relatório, a perícia quer tirar da cópia de análise as duas
tentativas de login que falharam do estagiário tlins (erros de digitação, sem
relação com o caso). Só essas duas linhas.
(Laboratório: RESETAR volta ao original.)`,
    tarefa: "Apague da tabela acessos as linhas do usuario 'tlins' com sucesso = 0.",
    exemplo: "DELETE FROM acessos WHERE usuario = 'tlins' AND sucesso = 0",
    verificar: ({ run }) => {
      const total = run('SELECT COUNT(*) FROM acessos').values[0][0];
      const falhas = run("SELECT COUNT(*) FROM acessos WHERE usuario = 'tlins' AND sucesso = 0").values[0][0];
      if (total < 36) return { ok: false, motivo: `Sobraram só ${total} linhas: apagou demais! Digite RESETAR. Use as duas condições no WHERE.` };
      if (falhas > 0) return { ok: false, motivo: 'As falhas do tlins ainda estão lá.' };
      return total === 36 ? { ok: true } : { ok: false, motivo: 'Algo diferente aconteceu. Digite RESETAR e tente de novo.' };
    },
    dicas: [
      'DELETE FROM tabela WHERE condição. Aqui são DUAS condições.',
      "WHERE usuario = 'tlins' AND sucesso = 0",
      "DELETE FROM acessos WHERE usuario = 'tlins' AND sucesso = 0",
    ],
    pista: 'Ruído removido da cópia de análise.',
    sucesso: `Duas linhas, nem uma a mais. Agora você sabe ler E escrever modificações.
Caso encerrado.`,
  },
];

const EPILOGO = `
=================== RELATÓRIO FINAL - CASO 02 ===================

 Mandados expedidos pela juíza da 4ª Vara Criminal:

  * LÍVIA TORRES ("Byte Fantasma") - presa em Florianópolis.
    No notebook dela: o arquivo sangria.py.

  * DIEGO FARIAS (dfarias) - preso em Recife.
    Trocou a senha de um ex-funcionário, recebeu R$ 18.900 e tentou
    apagar os logs. Conheceu a Lívia num fórum de hackers.
    As tentativas com admin e root foram cortina de fumaça, para
    o ataque parecer coisa de fora.

  * JULIANA PRADO - abriu a conta 7781-2 a pedido da Lívia,
    em troca de R$ 2.000. Vai responder como laranja.

  * ROBERTO SANTOS - inocente. A conta dele deveria ter sido
    bloqueada em setembro e não foi. O banco foi notificado.

 * ESTORNOS - o banco usou o seu relatório de modificações para
    devolver o dinheiro das 10 contas atingidas.

 Lição para o XCorp: bloquear contas de quem sai da empresa.
 Lição para você: SQL é uma lupa. Quem sabe perguntar, encontra.

=================================================================
`;

const INTRO = `Sexta-feira, 13 de novembro de 2026. 08h40.
O telefone da DRCC toca: o Banco XCorp acordou com R$ 116 mil a menos.
Nenhum alarme disparou. Ninguém viu nada. Mas bancos guardam registro de tudo,
e tudo está num banco de dados.

O caso agora é seu. Sua arma é o SQL.`;

window.SQLGAME_CASOS = window.SQLGAME_CASOS || {};
window.SQLGAME_CASOS['02'] = Object.assign(window.SQLGAME_CASOS['02'] || {}, {
  id: '02',
  titulo: 'Sexta-feira 13 no Banco XCorp',
  curto: 'XCORP',
  nivel: 'DML: consultas (SELECT até JOIN e subconsultas) e modificações',
  disciplina: 'BD1',
  dificuldade: 2,
  sinopse: 'Na madrugada de sexta-feira 13, alguém entrou no sistema do Banco XCorp e desviou R$ 116 mil sem disparar nenhum alarme. Os registros do banco guardam tudo. Você só precisa saber perguntar.',
  assuntos: ['SELECT', 'WHERE', 'LIKE', 'IN', 'IS NULL', 'ORDER BY', 'COUNT / SUM', 'DISTINCT', 'GROUP BY', 'HAVING', 'JOIN', 'LEFT JOIN', 'Subconsultas', 'EXCEPT / INTERSECT', 'INSERT / UPDATE / DELETE'],
  manchete: 'BANCO XCORP: R$ 116 MIL DESVIADOS NA MADRUGADA DE SEXTA-FEIRA 13',
  chefe: 'DELEGADA IARA',
  intro: INTRO,
  capitulos: CAPITULOS,
  missoes: MISSOES,
  epilogo: EPILOGO,
  perfil: {
    titulo: 'PERFIL DO HACKER',
    campos: [['cidade', 'cidade'], ['sistema', 'sistema'], ['linguagem', 'linguagem']],
  },
});
})();
