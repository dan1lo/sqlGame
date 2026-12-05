// Missões do Caso 04 — "Operação Aspas" (SQL Injection).
// Último caso da trilha (depois dos Casos 01 a 03). Mistura três tipos de missão:
//   tipo 'sql'     (padrão) o aluno escreve um SELECT, igual ao Caso 01
//   tipo 'form'    o aluno preenche um formulário do site vulnerável (comando FORM)
//                  e o jogo mostra a consulta que o servidor montou
//   tipo 'escolha' múltipla escolha sobre defesa (responde com A, B, C ou D)
//
// Missões 'form' usam `aceitar({ res, erro, entradas })` -> { ok, motivo }
// e `exemplo` (uma entrada que funciona; usada no GABARITO e nos testes).
// Missões 'escolha' usam `opcoes` (letra -> texto), `correta` e `porque` (letra -> explicação).
(function () {
  'use strict';

  const LOGIN = {
    url: 'lojamandacaru.com.br/login',
    campos: ['login', 'senha'],
    template: "SELECT id, login, perfil FROM usuarios WHERE login = '{login}' AND senha = '{senha}'",
    tela: (res) => res.values.length
      ? `ACESSO LIBERADO. Olá, ${res.values[0][1]} (perfil: ${res.values[0][2]}).`
      : 'Usuário ou senha inválidos.',
  };
  const LOGIN_CORRIGIDO = Object.assign({}, LOGIN, {
    url: 'lojamandacaru.com.br/login  (VERSÃO CORRIGIDA)',
    template: 'SELECT id, login, perfil FROM usuarios WHERE login = ? AND senha = ?',
    parametrizado: true,
  });
  const BUSCA = {
    url: 'lojamandacaru.com.br/busca',
    campos: ['busca'],
    template: "SELECT nome, preco FROM produtos WHERE nome LIKE '%{busca}%'",
    tela: (res) => `${res.values.length} resultado(s) na busca.`,
  };

  const temAspa = (e) => Object.values(e).some((v) => v.includes("'"));
  const valores = (res) => res.values.flat().map(String);
  const nao = (motivo) => ({ ok: false, motivo });
  const sim = { ok: true };

  const CAPITULOS = [
    { n: 1, titulo: 'O vazamento', patente: 'Perito(a) Júnior' },
    { n: 2, titulo: 'Laboratório: a porta dos fundos', patente: 'Perito(a)' },
    { n: 3, titulo: 'Laboratório: o vazamento por UNION', patente: 'Pentester' },
    { n: 4, titulo: 'Fechando a porta', patente: 'Especialista em Segurança' },
    { n: 5, titulo: 'Quem é Apóstrofo?', patente: 'Chefe de Resposta a Incidentes' },
  ];

  const MISSOES = [
    // ---------------- CAPÍTULO 1: perícia nos logs ----------------
    {
      cap: 1, titulo: 'Erros no servidor', conceito: 'WHERE',
      briefing: `Novo chamado, agora de uma loja virtual. A Loja Mandacaru,
de eletrônicos, achou os dados dos clientes à venda num fórum. Logins e SENHAS.
O vendedor assina como "Apóstrofo". Temos a cópia do banco do site e o log
de tudo que os visitantes digitaram nos formulários (tabela requisicoes).
Comece pelo óbvio: quando o servidor quebra, ele grava status 500.`,
      tarefa: 'Mostre as requisições com status igual a 500.',
      resposta: 'SELECT * FROM requisicoes WHERE status = 500',
      dicas: [
        'Filtro simples por número, como no Caso 02.',
        'Estrutura: SELECT * FROM requisicoes WHERE status = ...',
        'SELECT * FROM requisicoes WHERE status = 500',
      ],
      pista: 'Os erros 500 acontecem quando alguém digita uma aspa simples (\') nos campos.',
      sucesso: `Olhe a coluna valor: todos os erros têm uma aspa simples (').
Até um cliente comum que buscou "fone à prova d'água" derrubou a página.
Isso não é normal. Um site bem feito aceita aspas sem quebrar.`,
    },
    {
      cap: 1, titulo: 'Caçando aspas', conceito: 'Aspas dentro de texto',
      briefing: `Quero todas as requisições que têm uma aspa no valor.
Problema: a aspa é justamente o que FECHA um texto em SQL. Como procurar por ela?`,
      tarefa: "Mostre as requisições cujo valor contém uma aspa simples (').",
      resposta: "SELECT * FROM requisicoes WHERE valor LIKE '%''%'",
      dicas: [
        'Use LIKE com %. O truque é escrever a aspa DENTRO do texto do LIKE.',
        "Dentro de um texto SQL, uma aspa se escreve com DUAS aspas seguidas: ''",
        "SELECT * FROM requisicoes WHERE valor LIKE '%''%'",
      ],
      pista: "Para escrever uma aspa dentro de um texto SQL, repete-se a aspa: ''",
      sucesso: `Nove requisições. Repare em coisas como ' OR '1'='1 e UNION SELECT.
Isso tem nome: INJEÇÃO DE SQL. Alguém estava digitando CÓDIGO nos formulários.`,
    },
    {
      cap: 1, titulo: 'De onde veio?', conceito: 'HAVING',
      briefing: `Uma aspa sozinha pode ser um cliente distraído. Muitas aspas do mesmo IP, não.`,
      tarefa: 'Mostre o ip e a QUANTIDADE de requisições com aspa no valor, só dos IPs com mais de 1.',
      resposta: "SELECT ip, COUNT(*) FROM requisicoes WHERE valor LIKE '%''%' GROUP BY ip HAVING COUNT(*) > 1",
      dicas: [
        'Mesmo filtro da missão anterior, mais GROUP BY ip e HAVING.',
        "Estrutura: SELECT ip, COUNT(*) FROM requisicoes WHERE valor LIKE '%''%' GROUP BY ip HAVING ...",
        "SELECT ip, COUNT(*) FROM requisicoes WHERE valor LIKE '%''%' GROUP BY ip HAVING COUNT(*) > 1",
      ],
      pista: 'O IP 191.252.7.44 fez 8 tentativas de injeção.',
      sucesso: `191.252.7.44: oito tentativas. Esse é o nosso Apóstrofo.`,
    },
    {
      cap: 1, titulo: 'A linha do tempo', conceito: 'ORDER BY',
      briefing: `Quero ver o ataque na ordem em que aconteceu, para entender o passo a passo.`,
      tarefa: "Mostre hora, pagina e valor das requisições do ip '191.252.7.44' no dia '2026-12-02', em ordem de hora.",
      resposta: "SELECT hora, pagina, valor FROM requisicoes WHERE ip = '191.252.7.44' AND data = '2026-12-02' ORDER BY hora",
      ordem: true,
      dicas: [
        'Duas condições com AND e depois ORDER BY.',
        "Estrutura: SELECT hora, pagina, valor FROM requisicoes WHERE ip = '...' AND data = '...' ORDER BY hora",
        "SELECT hora, pagina, valor FROM requisicoes WHERE ip = '191.252.7.44' AND data = '2026-12-02' ORDER BY hora",
      ],
      pista: 'Roteiro do ataque: primeiro o /login (23:14 a 23:17), depois a /busca (23:20 a 23:31).',
      sucesso: `Está tudo aí, em 17 minutos: primeiro ele testou o login, depois a busca.
Para entender (e provar no relatório), vamos repetir o ataque no laboratório,
numa cópia isolada do site. Ninguém real é afetado.
Capítulo 1 concluído.`,
    },

    // ---------------- CAPÍTULO 2: login vulnerável ----------------
    {
      cap: 2, tipo: 'form', form: LOGIN, titulo: 'Como o login funciona', conceito: 'Formulário',
      briefing: `Este é o formulário de login da loja, rodando no laboratório.
Quando você digita, o servidor COLA o seu texto dentro de uma consulta SQL.
Eu vou te mostrar a consulta montada a cada envio. Primeiro, um login normal.`,
      tarefa: 'Digite FORM e entre com login  teste  e senha  teste123 .',
      exemplo: { login: 'teste', senha: 'teste123' },
      aceitar: ({ res }) => (res.values[0] && res.values[0][1] === 'teste' ? sim
        : nao('Use exatamente login teste e senha teste123.')),
      dicas: [
        'Digite FORM e aperte ENTER. O jogo vai pedir o login e depois a senha.',
        'login: teste   senha: teste123',
        'FORM → teste → teste123',
      ],
      pista: null,
      sucesso: `Viu a consulta? O que você digitou entrou no lugar das lacunas, entre aspas.
Agora pense: e se você digitar uma ASPA?`,
    },
    {
      cap: 2, tipo: 'form', form: LOGIN, titulo: 'Quebrando a consulta', conceito: 'Formulário',
      briefing: `O primeiro teste de todo invasor (e de todo auditor) é digitar uma aspa
e ver se o site quebra. Foi o que o Apóstrofo fez às 23:14.`,
      tarefa: "Digite FORM e coloque apenas uma aspa simples (') no login. A senha pode ser qualquer coisa.",
      exemplo: { login: "'", senha: 'x' },
      aceitar: ({ erro }) => (erro ? sim : nao('O site não quebrou. Tente só uma aspa no campo login.')),
      dicas: [
        'O objetivo agora é provocar um ERRO de propósito.',
        "No campo login, digite só:  '",
        "FORM → ' → qualquer",
      ],
      pista: 'O login quebra com uma aspa: o texto digitado vira parte do código SQL.',
      sucesso: `Erro de sintaxe! Sua aspa fechou o texto antes da hora e sobrou uma aspa solta.
Isso prova que o que o usuário digita vira CÓDIGO. O site é vulnerável.`,
    },
    {
      cap: 2, tipo: 'form', form: LOGIN, titulo: 'Entrando sem senha', conceito: 'Injeção: OR',
      briefing: `Se dá para escrever código, dá para escrever uma condição que é sempre verdadeira.
O sistema deixa entrar quando a consulta devolve pelo menos uma linha.`,
      tarefa: 'Entre no sistema SEM saber nenhuma senha, fazendo o WHERE ser sempre verdadeiro.',
      exemplo: { login: "' OR '1'='1", senha: "' OR '1'='1" },
      aceitar: ({ res, erro, entradas }) => {
        if (erro) return nao('A consulta quebrou. Confira se as aspas "casam" com as do servidor.');
        if (!temAspa(entradas)) return nao('Sem aspa você não sai do texto. A injeção começa com uma aspa.');
        return res.values.length ? sim : nao('Nenhuma linha voltou. Olhe a consulta montada: o AND é calculado ANTES do OR, então a parte da senha ainda está barrando. O que fazer com o campo senha?');
      },
      dicas: [
        "Feche o texto com uma aspa e acrescente  OR  com algo sempre verdadeiro, como '1'='1",
        "Só no login não basta, porque o AND vem antes do OR. Coloque  ' OR '1'='1  no login E na senha (a última aspa fica faltando: o servidor completa).",
        "FORM → ' OR '1'='1 → ' OR '1'='1",
      ],
      pista: "Login burlado com ' OR '1'='1: o sistema entra como o primeiro usuário da tabela.",
      traco: { login: 'VULNERÁVEL (OR sempre verdadeiro)' },
      sucesso: `Entrou! Como o primeiro usuário da tabela, sem senha nenhuma.
Repare na consulta: o AND é calculado antes do OR (como multiplicação antes
de soma). Por isso o truque só no login não bastava: a senha ainda barrava.
Com OR '1'='1' no final, toda linha passa. Agora mire mais alto.`,
    },
    {
      cap: 2, tipo: 'form', form: LOGIN, titulo: 'Virando administrador', conceito: 'Injeção: comentário',
      briefing: `O Apóstrofo não queria entrar como cliente. Às 23:17 ele entrou como "admin".
Para isso ele apagou a parte da senha da consulta. Em SQL, -- transforma o resto da linha em comentário.`,
      tarefa: "Entre como o usuário admin, sem saber a senha dele.",
      exemplo: { login: "admin'--", senha: 'x' },
      aceitar: ({ res, erro }) => {
        if (erro) return nao('A consulta quebrou. Lembre: feche a aspa e comente o resto com --');
        if (!res.values.length) return nao('Ninguém entrou.');
        return res.values[0][1] === 'admin' ? sim : nao(`Você entrou como ${res.values[0][1]}, não como admin.`);
      },
      dicas: [
        'Escreva o login admin, feche o texto com uma aspa e comente o resto com --',
        "Login:  admin'--",
        "FORM → admin'-- → qualquer",
      ],
      pista: "admin'-- entra como administrador: o -- comenta a verificação da senha.",
      sucesso: `Administrador. Olhe a consulta montada: depois do --, a parte da senha
virou comentário. Sobrou só WHERE login = 'admin'.
Capítulo 2 concluído. O pior ainda vem: como ele levou as senhas de TODOS?`,
    },

    // ---------------- CAPÍTULO 3: busca e UNION ----------------
    {
      cap: 3, tipo: 'form', form: BUSCA, titulo: 'A busca de produtos', conceito: 'Formulário',
      briefing: `Agora o campo de busca. Ele mostra nome e preço dos produtos.`,
      tarefa: 'Digite FORM e busque por  fone .',
      exemplo: { busca: 'fone' },
      aceitar: ({ res, entradas }) => (/fone/i.test(entradas.busca) && !temAspa(entradas) && res.values.length
        ? sim : nao('Busque só pela palavra fone.')),
      dicas: ['Digite FORM e depois a palavra fone.', 'busca: fone', 'FORM → fone'],
      pista: null,
      sucesso: `Três fones. Repare na consulta: o texto fica entre '% e %'.
A tela do site mostra DUAS colunas. Guarde esse número.`,
    },
    {
      cap: 3, titulo: 'Aprendendo UNION', conceito: 'UNION',
      briefing: `Antes de repetir o ataque, você precisa conhecer o comando que ele usou: UNION.
Ele empilha o resultado de dois SELECTs. Teste aqui no terminal, direto no banco.`,
      tarefa: 'Mostre numa coluna só os nomes dos produtos E os logins dos usuários, usando UNION.',
      resposta: 'SELECT nome FROM produtos UNION SELECT login FROM usuarios',
      dicas: [
        'Faça um SELECT de produtos, escreva UNION e faça outro SELECT de usuarios.',
        'Estrutura: SELECT nome FROM produtos UNION SELECT login FROM usuarios',
        'SELECT nome FROM produtos UNION SELECT login FROM usuarios',
      ],
      pista: 'UNION junta dois SELECTs, desde que tenham o mesmo número de colunas.',
      sucesso: `Produtos e logins na mesma lista. Agora imagine fazer isso pela caixa de busca...`,
    },
    {
      cap: 3, tipo: 'form', form: BUSCA, titulo: 'Contando colunas', conceito: 'Injeção: UNION',
      briefing: `Um UNION só funciona com o mesmo número de colunas dos dois lados.
O Apóstrofo tentou com 1 coluna às 23:22 e deu erro. Com quantas funciona?`,
      tarefa: 'Pela busca, injete um UNION SELECT que faça aparecer os números 1 e 2 na lista de produtos.',
      exemplo: { busca: "' UNION SELECT 1, 2 --" },
      aceitar: ({ res, erro }) => {
        if (erro) return nao('Deu erro. Confira o número de colunas e se terminou com -- para apagar o resto.');
        return res.values.some((r) => String(r[0]) === '1' && String(r[1]) === '2') ? sim
          : nao('Os números 1 e 2 não apareceram. Use UNION SELECT 1, 2');
      },
      dicas: [
        'Feche o texto com aspa, escreva UNION SELECT com números, e apague o resto com --',
        "busca:  ' UNION SELECT 1 --  dá erro. Tente com mais colunas.",
        "FORM → ' UNION SELECT 1, 2 --",
      ],
      pista: 'A consulta da busca tem 2 colunas: UNION SELECT 1, 2 funciona.',
      sucesso: `A linha "1 | 2" apareceu no meio dos produtos. Duas colunas confirmadas.
Agora é só trocar 1 e 2 por colunas de verdade.`,
    },
    {
      cap: 3, tipo: 'form', form: BUSCA, titulo: 'O mapa do banco', conceito: 'Catálogo do banco',
      briefing: `O invasor não sabia o nome das tabelas. Às 23:26 ele perguntou ao próprio banco.
No SQLite, a tabela sqlite_master lista tudo o que existe (colunas name e type).`,
      tarefa: 'Pela busca, injete um UNION que mostre name e type da tabela sqlite_master.',
      exemplo: { busca: "' UNION SELECT name, type FROM sqlite_master --" },
      aceitar: ({ res, erro }) => {
        if (erro) return nao('Deu erro. São 2 colunas: name e type. E não esqueça o -- no final.');
        return valores(res).includes('usuarios') ? sim : nao('A tabela usuarios ainda não apareceu na lista.');
      },
      dicas: [
        'Mesma ideia da missão anterior, trocando 1, 2 por name, type FROM sqlite_master.',
        "busca:  ' UNION SELECT name, type FROM ... --",
        "FORM → ' UNION SELECT name, type FROM sqlite_master --",
      ],
      pista: 'O catálogo (sqlite_master) entregou ao invasor o nome da tabela usuarios.',
      sucesso: `Lá está: uma tabela chamada usuarios. Num MySQL ou PostgreSQL ele teria usado
information_schema. Você já sabe o próximo passo.`,
    },
    {
      cap: 3, tipo: 'form', form: BUSCA, titulo: 'As senhas', conceito: 'Injeção: UNION',
      briefing: `23:31. A última requisição do ataque. Reproduza.`,
      tarefa: 'Pela busca, faça aparecer o login e a senha de todos os usuários.',
      exemplo: { busca: "' UNION SELECT login, senha FROM usuarios --" },
      aceitar: ({ res, erro }) => {
        if (erro) return nao('Deu erro. Duas colunas: login e senha, da tabela usuarios.');
        return valores(res).includes('Mand@caru2019') ? sim : nao('A senha do admin ainda não apareceu.');
      },
      dicas: [
        'Troque name, type FROM sqlite_master por duas colunas da tabela usuarios.',
        "busca:  ' UNION SELECT login, ... FROM usuarios --",
        "FORM → ' UNION SELECT login, senha FROM usuarios --",
      ],
      pista: 'As senhas estavam em TEXTO PURO no banco. Vazaram todas, inclusive a do admin.',
      traco: { busca: 'VULNERÁVEL (UNION)', senhas: 'TEXTO PURO' },
      sucesso: `Todas as senhas, legíveis, incluindo a do admin. Foi isso que foi parar no fórum.
Dois erros juntos: a busca aceita código E as senhas não tinham hash.
Capítulo 3 concluído. Agora a parte mais importante: consertar.`,
    },

    // ---------------- CAPÍTULO 4: defesa ----------------
    {
      cap: 4, tipo: 'form', form: LOGIN_CORRIGIDO, titulo: 'O login corrigido', conceito: 'Consulta parametrizada',
      briefing: `O Téo, programador da loja, reescreveu o login com CONSULTA PARAMETRIZADA:
a consulta vai com lacunas (?) e os valores vão separados. Tente invadir de novo.`,
      tarefa: "Tente a mesma injeção de antes (' OR '1'='1 ou admin'--) no login corrigido e veja o que acontece.",
      exemplo: { login: "' OR '1'='1", senha: 'x' },
      aceitar: ({ res, erro, entradas }) => {
        if (!temAspa(entradas)) return nao('Tente uma injeção de verdade, com aspa.');
        if (erro) return nao('Inesperado: deu erro.');
        return res.values.length === 0 ? sim : nao('Ué, entrou? Avise o professor: isso não deveria acontecer.');
      },
      dicas: [
        'Use exatamente a mesma entrada que funcionou no capítulo 2.',
        "login:  ' OR '1'='1",
        "FORM → ' OR '1'='1 → x",
      ],
      pista: 'Com consulta parametrizada, a injeção vira só um texto esquisito: login negado.',
      sucesso: `"Usuário ou senha inválidos." O banco procurou um usuário cujo login é
literalmente  ' OR '1'='1 . Não existe. Sua aspa virou só um caractere.
Não teve erro, não teve brecha. É assim que se corrige.`,
    },
    {
      cap: 4, tipo: 'escolha', titulo: 'Qual código é seguro?', conceito: 'Consulta parametrizada',
      briefing: `A diretoria da loja recebeu quatro propostas de correção. Só uma resolve de verdade.`,
      tarefa: 'Qual é a correção certa para a injeção de SQL? Responda A, B, C ou D.',
      opcoes: {
        A: 'Trocar toda aspa digitada por nada antes de montar a consulta.',
        B: 'Bloquear entradas que contenham as palavras OR, UNION e SELECT.',
        C: 'Usar consulta parametrizada (prepared statement): SQL com ? e valores enviados separados.',
        D: 'Validar os campos com JavaScript no navegador antes de enviar.',
      },
      correta: 'C',
      porque: {
        A: 'Remendo frágil: quebra nomes como "d\'água" e há bancos em que outros caracteres também escapam. Não separa código de dado.',
        B: 'Lista negra sempre falha: dá para escrever "oR", usar outros operadores, codificar caracteres... e ainda bloqueia clientes reais.',
        C: 'Isso. O banco recebe o código e os dados separados e nunca executa o que o usuário digitou.',
        D: 'O invasor não precisa usar o seu navegador: ele manda a requisição direto ao servidor e pula o JavaScript.',
      },
      dicas: [
        'Desconfie de qualquer solução que tente "adivinhar" o que é perigoso.',
        'A solução certa separa o CÓDIGO SQL dos DADOS digitados.',
        'Resposta: C',
      ],
      pista: 'Correção 1: consulta parametrizada em TODO lugar que recebe dado do usuário.',
      sucesso: `Exato. Lista negra e "limpar aspas" são remendos. Separar código e dado é a cura.`,
    },
    {
      cap: 4, tipo: 'escolha', titulo: 'Guardando senhas', conceito: 'Segurança',
      briefing: `Mesmo com a injeção corrigida, a loja não pode guardar senha em texto puro.
Se um dia vazar de novo, o estrago tem que ser pequeno.`,
      tarefa: 'Como as senhas deveriam estar guardadas no banco? Responda A, B, C ou D.',
      opcoes: {
        A: 'Em texto puro, mas numa tabela com outro nome, para o invasor não achar.',
        B: 'Criptografadas com uma chave que fica no servidor, para poder recuperar se o cliente esquecer.',
        C: 'Como hash MD5, que é rápido.',
        D: 'Como hash lento com sal (bcrypt ou Argon2), conferindo o hash no login.',
      },
      correta: 'D',
      porque: {
        A: 'Você acabou de ver que o catálogo do banco entrega o nome de todas as tabelas.',
        B: 'Se o invasor entra no servidor, leva a chave junto e abre todas. Senha não precisa ser recuperável: se esqueceu, troca.',
        C: 'MD5 é rápido demais: um computador comum testa bilhões por segundo. Rápido é ruim para senha.',
        D: 'Isso. Hash não volta para a senha, o sal impede tabelas prontas e a lentidão atrapalha quem tenta adivinhar.',
      },
      dicas: [
        'A senha não precisa ser lida de volta, só conferida.',
        'Procure a opção que é lenta de propósito e usa sal.',
        'Resposta: D',
      ],
      pista: 'Correção 2: senhas com hash lento e sal (bcrypt/Argon2).',
      sucesso: `Isso. E todos os clientes da loja vão receber um aviso para trocar a senha.`,
    },
    {
      cap: 4, tipo: 'escolha', titulo: 'Menor privilégio', conceito: 'Segurança',
      briefing: `Última pergunta do relatório técnico. O site se conecta ao banco com um usuário.
Hoje esse usuário é o dono do banco: pode tudo, até apagar tabelas.`,
      tarefa: 'O que fazer com o usuário que o site usa para acessar o banco? Responda A, B, C ou D.',
      opcoes: {
        A: 'Nada. Se a injeção foi corrigida, permissão não importa.',
        B: 'Criar um usuário só com as permissões que o site precisa (GRANT SELECT, INSERT nas tabelas certas).',
        C: 'Trocar a senha do usuário do banco toda semana.',
        D: 'Mostrar a mensagem de erro do banco na tela para facilitar o suporte.',
      },
      correta: 'B',
      porque: {
        A: 'Segurança é em camadas. Se aparecer outra falha amanhã, o estrago depende do que esse usuário pode fazer.',
        B: 'Isso: princípio do menor privilégio. Com GRANT/REVOKE, uma falha futura não vira catástrofe.',
        C: 'Não atrapalha o invasor: a injeção usa a conexão que o próprio site já abriu.',
        D: 'O contrário! As mensagens de erro ajudaram o Apóstrofo a descobrir o número de colunas.',
      },
      dicas: [
        'Pense: e se aparecer OUTRA falha no futuro?',
        'O site precisa poder apagar tabelas?',
        'Resposta: B',
      ],
      pista: 'Correção 3: o site usa um usuário do banco com o mínimo de permissões.',
      sucesso: `Perfeito. Relatório técnico pronto.
Capítulo 4 concluído. Agora, vamos pegar o Apóstrofo.`,
    },

    // ---------------- CAPÍTULO 5: o culpado ----------------
    {
      cap: 5, titulo: 'O descuido', conceito: 'Subconsulta',
      briefing: `Invasores erram. Será que alguém já comprou na loja usando o mesmo IP do ataque?
Sem digitar o IP: descubra-o com uma subconsulta nas requisições que usaram UNION.`,
      tarefa: "Mostre nome, login e cidade do usuário que fez pedidos a partir do IP que mandou requisições com 'UNION' no valor. Use JOIN de pedidos com usuarios e uma subconsulta.",
      resposta: "SELECT u.nome, u.login, u.cidade FROM pedidos p JOIN usuarios u ON p.usuario_id = u.id WHERE p.ip IN (SELECT ip FROM requisicoes WHERE valor LIKE '%UNION%')",
      exigeSubconsulta: true,
      checar: { umaLinhaCom: ['Guilherme Rocha', 'gui.rocha'] },
      dicas: [
        "O SELECT de dentro acha o IP (requisicoes com valor LIKE '%UNION%'). O de fora junta pedidos e usuarios.",
        "Estrutura: SELECT u.nome, u.login, u.cidade FROM pedidos p JOIN usuarios u ON p.usuario_id = u.id WHERE p.ip IN (SELECT ip FROM ...)",
        "SELECT u.nome, u.login, u.cidade FROM pedidos p JOIN usuarios u ON p.usuario_id = u.id WHERE p.ip IN (SELECT ip FROM requisicoes WHERE valor LIKE '%UNION%')",
      ],
      pista: 'APÓSTROFO IDENTIFICADO: Guilherme Rocha (gui.rocha), de Caruaru.',
      sucesso: `Guilherme Rocha. No dia anterior ao ataque ele entrou com a própria conta
e comprou um cabo USB... do mesmo IP. Um dia depois, voltou como Apóstrofo.`,
    },
  ];

  const EPILOGO = `
=================== RELATÓRIO FINAL - CASO 04 ===================

  * GUILHERME ROCHA ("Apóstrofo") - preso em Caruaru.
    No computador dele: a lista de senhas da Loja Mandacaru e
    anotações sobre outras três lojas com o mesmo erro.

  * LOJA MANDACARU - corrigiu o site:
      1. consultas parametrizadas em todos os formulários;
      2. senhas com hash Argon2 (clientes avisados para trocar);
      3. usuário do banco com permissões mínimas;
      4. mensagens de erro genéricas para o visitante.

  * TÉO, o programador: fez um curso de segurança e agora
    revisa o código dos colegas. "Eu achava que aspa era só aspa."

 Lição: nunca cole o que o usuário digitou dentro do seu SQL.
 Separe código e dado. Sempre.

 AVISO: o que você praticou aqui só pode ser feito em sistemas
 seus ou com autorização por escrito. Fora disso, é crime
 (Lei 12.737/2012, art. 154-A do Código Penal).

=================================================================
`;

  const INTRO = `Quinta-feira, 3 de dezembro de 2026. 09h10.
Uma lista com 12 logins e senhas de clientes da Loja Mandacaru apareceu à venda
num fórum, assinada por "Apóstrofo". A loja jura que ninguém invadiu os servidores.
Você vai provar que invadiram, mostrar COMO, e ajudar a fechar a porta.

Neste caso você também vai usar o laboratório: uma cópia isolada do site,
onde você pode repetir o ataque sem prejudicar ninguém.`;

  window.SQLGAME_CASOS = window.SQLGAME_CASOS || {};
  window.SQLGAME_CASOS['04'] = Object.assign(window.SQLGAME_CASOS['04'] || {}, {
    id: '04',
    titulo: 'Operação Aspas',
    curto: 'ASPAS',
    nivel: 'Injeção de SQL e defesa',
    disciplina: 'Segurança',
    dificuldade: 4,
    sinopse: 'Logins e senhas dos clientes da Loja Mandacaru estão à venda num fórum. A loja jura que não foi invadida. Prove que foi, repita o ataque num laboratório isolado e ajude a fechar a porta.',
    assuntos: ['Aspas em texto', 'Injeção de SQL', 'OR / comentário', 'UNION', 'Catálogo do banco', 'Consulta parametrizada', 'Hash de senha', 'Menor privilégio'],
    manchete: 'LOJA MANDACARU: SENHAS DE CLIENTES À VENDA EM FÓRUM; "APÓSTROFO" ASSINA',
    chefe: 'DELEGADA IARA',
    intro: INTRO,
    capitulos: CAPITULOS,
    missoes: MISSOES,
    epilogo: EPILOGO,
    perfil: {
      titulo: 'FALHAS ENCONTRADAS NO SITE',
      campos: [['login', 'formulário de login'], ['busca', 'campo de busca'], ['senhas', 'armazenamento de senhas']],
    },
  });
})();
