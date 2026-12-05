// Missões do Caso 03 — "Pix em Dobro" (fintech CapivaraPay). Banco de Dados 2.
// Transações, concorrência, restrições, triggers, views e permissões, índices,
// funções de janela, consultas recursivas, funções e procedimentos, OLAP.
//
// Missões de laboratório recebem em verificar():
//   run(sql)     consulta a cópia do laboratório     orig(sql)  consulta o banco original
//   sql, res, erro  o último comando do aluno         hist       [{sql, tipo, erro}] da missão
//   emTransacao  true se há BEGIN sem COMMIT/ROLLBACK procs      procedimentos do laboratório
// Devolver { ok: false, silencioso: true } não conta como erro (ex.: transação no meio).
(function () {
  'use strict';

  const ok = { ok: true };
  const nao = (motivo) => ({ ok: false, motivo });
  const espera = (motivo) => ({ ok: false, motivo, silencioso: true });
  const um = (f, sql) => { const r = f(sql).values; return r.length ? r[0][0] : null; };
  const falha = (run, sql) => { try { run(sql); return false; } catch (e) { return true; } };
  // roda testes numa área temporária e desfaz tudo no final
  const testando = (run, fn) => {
    run('SAVEPOINT verificacao');
    try { return fn(); } finally { run('ROLLBACK TO verificacao'); run('RELEASE verificacao'); }
  };
  const saldo = (f, id) => um(f, `SELECT saldo FROM contas WHERE id = ${id}`);
  const perto = (a, b) => Math.abs(a - b) < 0.001;
  const fezCall = (hist) => hist.some((h) => h.tipo === 'CALL' && !h.erro);

  const CAPITULOS = [
    { n: 1, titulo: 'Dinheiro em dobro', patente: 'Perito(a) Trainee' },
    { n: 2, titulo: 'Tudo ou nada', patente: 'Perito(a)' },
    { n: 3, titulo: 'Dois cliques ao mesmo tempo', patente: 'Perito(a)' },
    { n: 4, titulo: 'O banco diz não', patente: 'Perito(a) Sênior' },
    { n: 5, titulo: 'O dedo-duro do banco', patente: 'Perito(a) Sênior' },
    { n: 6, titulo: 'O que a juíza pode ver', patente: 'Especialista' },
    { n: 7, titulo: 'O relatório lento', patente: 'Especialista' },
    { n: 8, titulo: 'A assinatura do golpe', patente: 'Especialista Sênior' },
    { n: 9, titulo: 'Siga o dinheiro, de novo', patente: 'Especialista Sênior' },
    { n: 10, titulo: 'Rotinas do banco', patente: 'Chefe de Perícia' },
    { n: 11, titulo: 'O cubo e o chamado', patente: 'Chefe de Perícia' },
  ];

  const LINHA_DO_TEMPO = `
   tempo  REQUISIÇÃO A (1º toque)          REQUISIÇÃO B (2º toque)
   ─────  ───────────────────────────────  ───────────────────────────────
    t1    lê o saldo da conta 33 → 800
    t2                                     lê o saldo da conta 33 → 800
    t3    800 ≥ 800? sim. Envia o Pix.
    t4                                     800 ≥ 800? sim. Envia o Pix.
    t5    grava saldo = 800 - 800 = 0
    t6                                     grava saldo = 800 - 800 = 0`;

  const MISSOES = [
    // ---------------- CAPÍTULO 1 ----------------
    {
      cap: 1, titulo: 'A reclamação', conceito: 'WHERE',
      briefing: `Agente, a CapivaraPay, uma fintech do Porto Digital, fez o fechamento parcial
de novembro e achou R$ 39.600 a menos no caixa. Ninguém invadiu nada: os logs de acesso estão limpos.
O financeiro só reparou numa coisa estranha na conta 33.`,
      tarefa: 'Mostre todos os Pix que SAÍRAM da conta 33 (coluna conta_origem_id).',
      resposta: 'SELECT * FROM pix WHERE conta_origem_id = 33',
      dicas: ['Filtro simples, como no Caso 02.', 'SELECT * FROM pix WHERE conta_origem_id = ...', 'SELECT * FROM pix WHERE conta_origem_id = 33'],
      pista: 'A conta 33 mandou dois Pix iguais no mesmo segundo (19/09) e de novo com 1 s de diferença (07/11).',
      sucesso: `Repare: em 19/09, dois Pix de R$ 800 no MESMO segundo, para a mesma conta.
E em 07/11, dois de R$ 4.000, com um segundo de diferença. Só que a conta tinha
R$ 800 em setembro. Como pagou R$ 1.600?`,
    },
    {
      cap: 1, titulo: 'Quantos pares?', conceito: 'HAVING',
      briefing: `Vamos ver se isso se repete em outras contas. Um par suspeito é: mesma conta
de origem, mesmo valor e mesmo momento.`,
      tarefa: 'Agrupe os Pix por conta_origem_id, valor e momento e mostre os grupos com mais de um Pix: conta_origem_id, valor, momento e a contagem.',
      resposta: 'SELECT conta_origem_id, valor, momento, COUNT(*) FROM pix GROUP BY conta_origem_id, valor, momento HAVING COUNT(*) > 1',
      dicas: [
        'GROUP BY com três colunas, e HAVING para filtrar os grupos.',
        'SELECT conta_origem_id, valor, momento, COUNT(*) FROM pix GROUP BY ... HAVING COUNT(*) > 1',
        'SELECT conta_origem_id, valor, momento, COUNT(*) FROM pix GROUP BY conta_origem_id, valor, momento HAVING COUNT(*) > 1',
      ],
      pista: '8 pares de Pix idênticos no mesmo segundo, todos saindo das contas 31 a 37, todos pela API.',
      sucesso: `Oito pares, todos saindo de contas abertas em agosto (31 a 37). Guarde isso: no
capítulo 8 você vai descobrir que esse GROUP BY deixou alguns pares escaparem.`,
    },
    {
      cap: 1, tipo: 'escolha', titulo: 'Onde está o erro?', conceito: 'Concorrência',
      briefing: `Fato: a conta 33 tinha R$ 800, pagou dois Pix de R$ 800 e o saldo dela hoje é
R$ 0, não R$ -800. Os logs de acesso estão limpos.`,
      tarefa: 'O que isso indica? Responda A, B, C ou D.',
      opcoes: {
        A: 'Um hacker entrou e alterou o saldo à mão.',
        B: 'O segundo Pix foi estornado depois.',
        C: 'O sistema leu o saldo duas vezes ANTES de gravar: as duas requisições viram R$ 800 e cada uma gravou "800 - 800".',
        D: 'Erro de arredondamento.',
      },
      correta: 'C',
      porque: {
        A: 'Os logs de acesso estão limpos. E um invasor não deixaria o saldo exatamente em zero.',
        B: 'Os dois Pix estão com status concluido. O dinheiro saiu.',
        C: 'Isso. Duas requisições ao mesmo tempo, cada uma achando que é a única. O problema é de CONCORRÊNCIA, não de invasão.',
        D: 'R$ 800 de diferença não é arredondamento.',
      },
      dicas: ['Se o saldo ficou 0 e não -800, o segundo débito "não viu" o primeiro.', 'As duas requisições leram o saldo antes de qualquer uma gravar.', 'Resposta: C'],
      pista: 'O golpe explora uma falha de concorrência: dois Pix simultâneos leem o mesmo saldo.',
      sucesso: `Exato. Não houve invasão: alguém descobriu que, mandando dois Pix ao mesmo tempo,
o sistema paga os dois e debita um. Para entender e consertar isso, você precisa
de transações. Capítulo 1 concluído.`,
    },

    // ---------------- CAPÍTULO 2: transações ----------------
    {
      cap: 2, tipo: 'escolha', titulo: 'ACID', conceito: 'Transações',
      briefing: `Uma TRANSAÇÃO junta vários comandos numa unidade só. Bancos garantem as
propriedades ACID: Atomicidade, Consistência, Isolamento e Durabilidade.
Situação: o servidor da CapivaraPay caiu no meio de uma transferência, depois de
tirar R$ 200 da conta 12 e antes de pôr na conta 13. O dinheiro sumiu.`,
      tarefa: 'Qual propriedade foi violada? Responda A, B, C ou D.',
      opcoes: {
        A: 'Atomicidade: a transferência tinha que acontecer inteira ou não acontecer.',
        B: 'Durabilidade: o dado gravado tinha que sobreviver à queda.',
        C: 'Isolamento: outra transação viu o meio do caminho.',
        D: 'Nenhuma: queda de servidor não é problema do banco.',
      },
      correta: 'A',
      porque: {
        A: 'Isso. Atomicidade é o "tudo ou nada": metade de uma transferência nunca pode ficar gravada.',
        B: 'Durabilidade é sobre o que foi CONFIRMADO (COMMIT) sobreviver a quedas. Aqui o problema é a metade gravada.',
        C: 'Ninguém mais leu nada. O problema é a operação ter ficado pela metade.',
        D: 'É justamente o que um banco transacional resolve.',
      },
      dicas: ['O problema é a operação ter ficado pela metade.', 'Tudo ou nada.', 'Resposta: A'],
      pista: null,
      sucesso: `Isso. Com uma transação, o débito e o crédito ficam juntos: ou os dois, ou nenhum.`,
    },
    {
      cap: 2, lab: true, titulo: 'Transferência segura', conceito: 'Transações',
      briefing: `No laboratório, refaça a transferência do jeito certo: dentro de uma transação.
Os comandos vão um por vez:
   BEGIN                 abre a transação
   UPDATE ...            (quantos precisar)
   COMMIT                confirma tudo  (ROLLBACK desfaz tudo)`,
      tarefa: 'Transfira R$ 200 da conta 12 para a conta 13 dentro de uma transação: BEGIN, os dois UPDATE e COMMIT.',
      exemplo: [
        'BEGIN',
        'UPDATE contas SET saldo = saldo - 200 WHERE id = 12',
        'UPDATE contas SET saldo = saldo + 200 WHERE id = 13',
        'COMMIT',
      ],
      verificar: ({ run, orig, hist, emTransacao }) => {
        if (emTransacao) return espera('(transação aberta: quando terminar, digite COMMIT)');
        const d12 = saldo(run, 12) - saldo(orig, 12);
        const d13 = saldo(run, 13) - saldo(orig, 13);
        if (perto(d12, -200) && perto(d13, 0)) {
          return nao('A conta 12 perdeu R$ 200 e a 13 ainda não recebeu. Se o sistema caísse AGORA, o dinheiro sumiria. Por isso existe transação: RESETAR e comece com BEGIN.');
        }
        if (!perto(d12, -200) || !perto(d13, 200)) {
          return nao(`A conta 12 mudou ${d12} e a 13 mudou ${d13}. O certo é -200 e +200. RESETAR e tente de novo.`);
        }
        const outros = 'SELECT id, saldo FROM contas WHERE id NOT IN (12, 13) ORDER BY id';
        if (JSON.stringify(run(outros).values) !== JSON.stringify(orig(outros).values)) return nao('Outras contas também mudaram. Faltou WHERE? RESETAR.');
        const tipos = hist.filter((h) => !h.erro).map((h) => h.tipo);
        const b = tipos.lastIndexOf('BEGIN');
        const c = Math.max(tipos.lastIndexOf('COMMIT'), tipos.lastIndexOf('END'));
        if (b < 0 || c < b || tipos.slice(b + 1, c).filter((t) => t === 'UPDATE').length < 2) {
          return nao('Os saldos estão certos, mas os dois UPDATE precisam ficar ENTRE o BEGIN e o COMMIT. RESETAR e refaça.');
        }
        return ok;
      },
      dicas: [
        'Primeiro comando: BEGIN. Último: COMMIT.',
        'No meio: UPDATE contas SET saldo = saldo - 200 WHERE id = 12 (e o crédito na 13).',
        'BEGIN  →  UPDATE contas SET saldo = saldo - 200 WHERE id = 12  →  UPDATE contas SET saldo = saldo + 200 WHERE id = 13  →  COMMIT',
      ],
      pista: null,
      sucesso: `Transferência atômica. Se algo falhasse entre os dois UPDATE, um ROLLBACK
(ou a própria queda) desfaria o débito.`,
    },
    {
      cap: 2, lab: true, titulo: 'Desfaça!', conceito: 'Transações',
      labSetup: 'BEGIN; UPDATE contas SET saldo = 0;',
      briefing: `Emergência no laboratório: um estagiário abriu uma transação e rodou
   UPDATE contas SET saldo = 0
sem WHERE. Todas as contas estão zeradas na cópia. Ele ainda NÃO deu COMMIT.
Confira com SELECT, se quiser, e salve o dia.`,
      tarefa: 'Desfaça o UPDATE do estagiário sem confirmar nada.',
      exemplo: 'ROLLBACK',
      verificar: ({ run, orig, emTransacao }) => {
        const todos = 'SELECT id, saldo FROM contas ORDER BY id';
        if (emTransacao) return espera('(a transação do estagiário continua aberta)');
        if (JSON.stringify(run(todos).values) === JSON.stringify(orig(todos).values)) return ok;
        if (um(run, 'SELECT COUNT(*) FROM contas WHERE saldo <> 0') === 0) {
          return nao('Você CONFIRMOU o erro (COMMIT): todas as contas ficaram zeradas. Num banco de verdade não teria volta. RESETAR e use o comando que desfaz.');
        }
        return nao('Os saldos não voltaram ao original. RESETAR e tente de novo.');
      },
      dicas: ['Enquanto não há COMMIT, dá para voltar atrás.', 'O contrário de COMMIT.', 'ROLLBACK'],
      pista: 'Transação aberta pode ser desfeita com ROLLBACK; depois do COMMIT, não.',
      sucesso: `Ufa. Todos os saldos voltaram. ROLLBACK desfaz tudo desde o BEGIN. Capítulo 2 concluído.`,
    },

    // ---------------- CAPÍTULO 3: concorrência ----------------
    {
      cap: 3, tipo: 'escolha', titulo: 'A linha do tempo', conceito: 'Concorrência',
      briefing: `Reconstituímos o que aconteceu com a conta 33 em 19/09:
${LINHA_DO_TEMPO}

Foram pagos R$ 1.600, e o saldo final é 0.`,
      tarefa: 'Qual é o nome dessa anomalia de concorrência? Responda A, B, C ou D.',
      opcoes: {
        A: 'Leitura suja (dirty read)',
        B: 'Atualização perdida (lost update)',
        C: 'Leitura fantasma (phantom read)',
        D: 'Deadlock',
      },
      correta: 'B',
      porque: {
        A: 'Leitura suja é ler algo que outra transação ainda não confirmou. Aqui as duas leram um valor confirmado.',
        B: 'Isso. A gravação de B (t6) apagou a de A (t5) sem saber dela: um débito se PERDEU.',
        C: 'Fantasma é uma consulta repetida trazer LINHAS novas. Aqui é a mesma linha.',
        D: 'Deadlock é uma transação esperando a outra para sempre. Aqui as duas terminaram, e bem até demais.',
      },
      dicas: ['Uma das duas gravações sumiu.', 'Em t6, B escreve por cima do que A escreveu em t5.', 'Resposta: B'],
      pista: 'A anomalia é a atualização perdida (lost update): ler, calcular no programa e gravar o valor calculado.',
      sucesso: `Atualização perdida. O erro do sistema: ler o saldo, fazer a conta no PROGRAMA e
gravar o número pronto. Entre a leitura e a gravação, o mundo mudou.`,
    },
    {
      cap: 3, tipo: 'escolha', titulo: 'Outra anomalia', conceito: 'Concorrência',
      briefing: `Outra situação, no relatório antifraude:

   tempo  TRANSAÇÃO A                       TRANSAÇÃO B (relatório)
    t1    BEGIN
    t2    UPDATE saldo da conta 8 → 9.000
    t3                                      lê o saldo da conta 8 → 9.000
    t4    ROLLBACK (desistiu)
    t5                                      relatório diz: conta 8 tem 9.000`,
      tarefa: 'Que anomalia é essa? Responda A, B, C ou D.',
      opcoes: {
        A: 'Atualização perdida',
        B: 'Leitura não repetível',
        C: 'Leitura suja: B leu um valor que nunca foi confirmado',
        D: 'Nenhuma: B leu o que estava gravado',
      },
      correta: 'C',
      porque: {
        A: 'Ninguém escreveu por cima de ninguém.',
        B: 'Leitura não repetível é ler duas vezes a mesma linha e ver valores diferentes, ambos confirmados.',
        C: 'Isso. O 9.000 nunca existiu de verdade: A desfez. B leu "sujeira".',
        D: 'Não estava gravado: estava dentro de uma transação que foi desfeita.',
      },
      dicas: ['O valor que B leu foi desfeito depois.', 'Ler dado não confirmado.', 'Resposta: C'],
      pista: null,
      sucesso: `Leitura suja. Os níveis de isolamento existem para impedir essas anomalias.`,
    },
    {
      cap: 3, lab: true, titulo: 'O débito à prova de dois toques', conceito: 'UPDATE atômico',
      labSetup: 'UPDATE contas SET saldo = 800 WHERE id = 33;',
      briefing: `A correção: em vez de ler o saldo e gravar um número pronto, deixe o BANCO
fazer a conta e conferir o saldo NO MESMO COMANDO:
   UPDATE ... SET saldo = saldo - valor WHERE ... AND saldo >= valor
Se dois toques chegarem juntos, o banco executa um de cada vez, e o segundo não
encontra mais saldo: altera 0 linhas. No laboratório, a conta 33 tem R$ 800.`,
      tarefa: 'Escreva UM comando UPDATE que debita R$ 800 da conta 33 só se ela tiver saldo suficiente.',
      exemplo: 'UPDATE contas SET saldo = saldo - 800 WHERE id = 33 AND saldo >= 800',
      verificar: ({ run, sql, erro }) => {
        if (erro || !/^\s*update\b/i.test(sql)) return nao('A missão pede um único UPDATE.');
        if (!perto(saldo(run, 33), 0)) return nao(`O saldo da conta 33 ficou ${saldo(run, 33)}. Com R$ 800 e um débito de R$ 800, deveria ficar 0. RESETAR e tente de novo.`);
        const depois = (ini) => { run(`UPDATE contas SET saldo = ${ini} WHERE id = 33`); run(sql); return saldo(run, 33); };
        const segundo = depois(0);
        if (!perto(segundo, 0)) {
          run('UPDATE contas SET saldo = 0 WHERE id = 33');
          return nao(`Simulei o 2º toque: o saldo foi para ${segundo}. O comando precisa CONFERIR o saldo no WHERE. RESETAR e tente de novo.`);
        }
        const r1000 = depois(1000);
        const r300 = depois(300);
        run('UPDATE contas SET saldo = 0 WHERE id = 33');
        if (!perto(r1000, 200)) return nao(`Testei com saldo de R$ 1.000: ficou ${r1000}, devia ficar 200. Use saldo = saldo - 800 (a conta feita pelo banco). RESETAR.`);
        if (!perto(r300, 300)) return nao(`Testei com saldo de R$ 300: ficou ${r300}. Sem saldo suficiente, nada deveria mudar. RESETAR.`);
        return ok;
      },
      dicas: [
        'Duas partes: o SET faz a conta (saldo - 800) e o WHERE confere se há saldo.',
        'UPDATE contas SET saldo = saldo - 800 WHERE id = 33 AND ...',
        'UPDATE contas SET saldo = saldo - 800 WHERE id = 33 AND saldo >= 800',
      ],
      pista: 'Correção: UPDATE contas SET saldo = saldo - valor WHERE id = ? AND saldo >= valor (e só enviar o Pix se 1 linha mudou).',
      sucesso: `Testei com o 2º toque, com saldo de R$ 1.000 e de R$ 300: tudo certo.
O sistema só deve enviar o Pix se o UPDATE alterou 1 linha.`,
    },
    {
      cap: 3, tipo: 'escolha', titulo: 'Níveis de isolamento', conceito: 'Isolamento',
      briefing: `O padrão SQL define quatro níveis de isolamento, do mais fraco ao mais forte:
READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ e SERIALIZABLE.
Quanto mais forte, menos anomalias e mais espera entre transações.`,
      tarefa: 'Qual é o nível MAIS FRACO que já impede a leitura suja? Responda A, B, C ou D.',
      opcoes: {
        A: 'READ UNCOMMITTED',
        B: 'READ COMMITTED',
        C: 'REPEATABLE READ',
        D: 'Só SERIALIZABLE impede',
      },
      correta: 'B',
      porque: {
        A: 'O nome já diz: lê o que não foi confirmado. Permite leitura suja.',
        B: 'Isso. READ COMMITTED só deixa ler o que já foi confirmado (mas ainda permite leitura não repetível).',
        C: 'Também impede, mas não é o mais fraco que impede.',
        D: 'SERIALIZABLE impede tudo, mas não é o único que impede a leitura suja.',
      },
      dicas: ['"Ler só o que foi confirmado" em inglês.', 'COMMITTED = confirmado.', 'Resposta: B'],
      pista: null,
      sucesso: `Isso. (Curiosidade: o SQLite que roda neste jogo é sempre SERIALIZABLE, porque só
deixa uma transação escrever por vez.) Capítulo 3 concluído.`,
    },

    // ---------------- CAPÍTULO 4: restrições ----------------
    {
      cap: 4, tipo: 'escolha', titulo: 'A rede de proteção', conceito: 'Restrições',
      briefing: `Imagine que a tabela contas tivesse a restrição  CHECK (saldo >= 0)  e que o
sistema já usasse o débito atômico  saldo = saldo - 800.`,
      tarefa: 'O que aconteceria com o 2º toque na conta 33 (que tinha R$ 800)? Responda A, B, C ou D.',
      opcoes: {
        A: 'Pagaria de novo, e o saldo ficaria 0.',
        B: 'O UPDATE deixaria o saldo em -800, o CHECK recusaria o comando, e o Pix não sairia.',
        C: 'O banco apagaria a conta.',
        D: 'Nada: CHECK só vale no INSERT.',
      },
      correta: 'B',
      porque: {
        A: 'Com saldo = saldo - 800, o 2º débito daria -800. Não tem como ficar 0.',
        B: 'Isso. Mesmo que o programa esquecesse o "AND saldo >= 800", o banco barraria o saldo negativo.',
        C: 'Restrição recusa o comando, não apaga dados.',
        D: 'CHECK vale para INSERT e para UPDATE.',
      },
      dicas: ['saldo - 800 com saldo 0 dá quanto?', 'O CHECK recusa o comando que deixaria o saldo negativo.', 'Resposta: B'],
      pista: 'Defesa em camadas: débito atômico no programa + CHECK (saldo >= 0) no banco.',
      sucesso: `Defesa em camadas: o programa confere, e o banco garante. Repare que o CHECK
sozinho NÃO teria ajudado com o código antigo: lá o saldo gravado era 0, válido.`,
    },
    {
      cap: 4, lab: true, titulo: 'Limite por canal', conceito: 'Restrições',
      briefing: `A CapivaraPay quer um limite de valor por Pix em cada canal (app, web, api).
Crie a tabela no laboratório com as restrições:
  - canal é a chave primária;
  - valor_max não pode ficar vazio (NOT NULL);
  - valor_max precisa ser maior que zero (CHECK).`,
      tarefa: 'Crie a tabela limites_pix (canal TEXT, valor_max REAL) com PRIMARY KEY em canal, NOT NULL e CHECK (valor_max > 0).',
      exemplo: 'CREATE TABLE limites_pix (canal TEXT PRIMARY KEY, valor_max REAL NOT NULL CHECK (valor_max > 0))',
      verificar: ({ run }) => {
        if (!run("PRAGMA table_info('limites_pix')").values.length) return nao('A tabela limites_pix ainda não existe.');
        const ins = (c, v) => `INSERT INTO limites_pix (canal, valor_max) VALUES ('${c}', ${v})`;
        const r = testando(run, () => ({
          vale: !falha(run, ins('teste', 1000)),
          neg: falha(run, ins('neg', -5)),
          zero: falha(run, ins('zero', 0)),
          nulo: falha(run, ins('nulo', 'NULL')),
          dup: falha(run, ins('teste', 50)),
        }));
        if (!r.vale) return nao('Não consegui inserir um limite válido (R$ 1.000). Confira os nomes das colunas.');
        if (!r.neg || !r.zero) return nao('Consegui gravar um limite negativo ou zero. Falta CHECK (valor_max > 0). RESETAR e recrie.');
        if (!r.nulo) return nao('Consegui gravar um limite vazio. Falta NOT NULL em valor_max. RESETAR e recrie.');
        if (!r.dup) return nao('Consegui gravar o mesmo canal duas vezes. canal precisa ser PRIMARY KEY. RESETAR e recrie.');
        return ok;
      },
      dicas: [
        'As restrições vão logo depois do tipo de cada coluna.',
        'valor_max REAL NOT NULL CHECK (valor_max > 0)',
        'CREATE TABLE limites_pix (canal TEXT PRIMARY KEY, valor_max REAL NOT NULL CHECK (valor_max > 0))',
      ],
      pista: null,
      sucesso: `Testei: limite negativo, zero, vazio e canal repetido foram todos recusados pelo
próprio banco. Nenhum programa com bug consegue gravar lixo nessa tabela.`,
    },
    {
      cap: 4, tipo: 'escolha', titulo: 'O mesmo pedido duas vezes', conceito: 'Restrições',
      briefing: `Cada Pix tem um id_requisicao, gerado pelo aplicativo quando a pessoa toca em
"Pagar". Se o celular reenviar o MESMO pedido (toque duplo, internet ruim), o
id_requisicao se repete.`,
      tarefa: 'Que restrição faz o banco recusar o mesmo pedido processado duas vezes? Responda A, B, C ou D.',
      opcoes: {
        A: 'NOT NULL em valor',
        B: 'UNIQUE em id_requisicao',
        C: 'CHECK (valor > 0)',
        D: 'FOREIGN KEY em conta_destino_id',
      },
      correta: 'B',
      porque: {
        A: 'Isso só impede valor vazio.',
        B: 'Isso. Com UNIQUE, o segundo INSERT com o mesmo id_requisicao é recusado. Isso se chama idempotência.',
        C: 'Impede valor negativo, não repetição.',
        D: 'Garante que a conta existe, não que o pedido é novo.',
      },
      dicas: ['Qual restrição proíbe valores repetidos?', 'É a mesma que a placa tinha no Detran.', 'Resposta: B'],
      pista: 'Idempotência: UNIQUE (id_requisicao). O golpista contornou isso gerando ids diferentes por script.',
      sucesso: `Isso: idempotência. Só que o golpista mandava cada pedido com um id_requisicao
DIFERENTE (repare nos sufixos a e b), por script. Contra isso, só o débito atômico
resolve. Capítulo 4 concluído.`,
    },

    // ---------------- CAPÍTULO 5: triggers ----------------
    {
      cap: 5, lab: true, titulo: 'Auditoria automática', conceito: 'Triggers',
      briefing: `A CapivaraPay não sabia quem mexia nos saldos. Um TRIGGER (gatilho) é um bloco
de comandos que o banco roda SOZINHO quando algo acontece numa tabela.
Dentro dele, OLD é a linha antes da mudança e NEW é a linha depois.
A tabela auditoria_saldo (conta_id, antes, depois, quando) já existe, vazia.`,
      tarefa: "Crie um trigger que, DEPOIS de cada UPDATE do saldo em contas, grave em auditoria_saldo o id da conta, o saldo antes, o saldo depois e datetime('now').",
      exemplo: "CREATE TRIGGER auditar_saldo AFTER UPDATE OF saldo ON contas BEGIN INSERT INTO auditoria_saldo (conta_id, antes, depois, quando) VALUES (OLD.id, OLD.saldo, NEW.saldo, datetime('now')); END",
      verificar: ({ run, orig }) => {
        if (!run("SELECT name FROM sqlite_master WHERE type = 'trigger' AND tbl_name = 'contas'").values.length) {
          return nao('Ainda não há trigger na tabela contas.');
        }
        const antes = saldo(orig, 1);
        const r = testando(run, () => {
          run('UPDATE contas SET saldo = saldo + 10 WHERE id = 1');
          return run('SELECT conta_id, antes, depois FROM auditoria_saldo ORDER BY id DESC LIMIT 1').values[0];
        });
        if (!r) return nao('Testei um UPDATE no saldo da conta 1 e nada apareceu em auditoria_saldo.');
        if (Number(r[0]) !== 1 || !perto(r[1], antes) || !perto(r[2], antes + 10)) {
          return nao(`Testei somando 10 na conta 1 (saldo ${antes}). A auditoria gravou conta ${r[0]}, antes ${r[1]}, depois ${r[2]}. Confira OLD e NEW. RESETAR.`);
        }
        return ok;
      },
      dicas: [
        'CREATE TRIGGER nome AFTER UPDATE OF saldo ON contas BEGIN ... ; END',
        "Dentro: INSERT INTO auditoria_saldo (conta_id, antes, depois, quando) VALUES (OLD.id, OLD.saldo, NEW.saldo, datetime('now'));",
        "CREATE TRIGGER auditar_saldo AFTER UPDATE OF saldo ON contas BEGIN INSERT INTO auditoria_saldo (conta_id, antes, depois, quando) VALUES (OLD.id, OLD.saldo, NEW.saldo, datetime('now')); END",
      ],
      pista: null,
      sucesso: `Testei um UPDATE e a auditoria registrou sozinha. Nenhum programa precisa se
lembrar de auditar: o banco faz isso por conta própria.`,
    },
    {
      cap: 5, lab: true, titulo: 'O porteiro', conceito: 'Triggers',
      briefing: `Um trigger BEFORE roda ANTES da mudança e pode barrá-la com
   SELECT RAISE(ABORT, 'mensagem');
A condição vai num WHEN, antes do BEGIN.
(No SQLite não dá para acrescentar CHECK numa tabela que já existe. Um trigger
resolve.)`,
      tarefa: "Crie um trigger que, ANTES de um UPDATE do saldo em contas, recuse o comando com RAISE(ABORT, 'saldo insuficiente') quando NEW.saldo < 0.",
      exemplo: "CREATE TRIGGER sem_saldo_negativo BEFORE UPDATE OF saldo ON contas WHEN NEW.saldo < 0 BEGIN SELECT RAISE(ABORT, 'saldo insuficiente'); END",
      verificar: ({ run }) => {
        if (!run("SELECT name FROM sqlite_master WHERE type = 'trigger' AND tbl_name = 'contas'").values.length) {
          return nao('Ainda não há trigger na tabela contas.');
        }
        const r = testando(run, () => ({
          barra: falha(run, 'UPDATE contas SET saldo = -1 WHERE id = 1'),
          deixa: !falha(run, 'UPDATE contas SET saldo = saldo + 1 WHERE id = 1'),
        }));
        if (!r.barra) return nao('Testei deixar a conta 1 com saldo -1 e o banco aceitou. RESETAR e confira o WHEN e o RAISE.');
        if (!r.deixa) return nao('O trigger está barrando até UPDATE com saldo positivo. Faltou o WHEN NEW.saldo < 0? RESETAR.');
        return ok;
      },
      dicas: [
        'CREATE TRIGGER nome BEFORE UPDATE OF saldo ON contas WHEN ... BEGIN ...; END',
        "WHEN NEW.saldo < 0 BEGIN SELECT RAISE(ABORT, 'saldo insuficiente'); END",
        "CREATE TRIGGER sem_saldo_negativo BEFORE UPDATE OF saldo ON contas WHEN NEW.saldo < 0 BEGIN SELECT RAISE(ABORT, 'saldo insuficiente'); END",
      ],
      pista: 'Triggers: AFTER para auditar, BEFORE + RAISE(ABORT) para barrar.',
      sucesso: `Testei: saldo negativo recusado, saldo positivo aceito. Capítulo 5 concluído.`,
    },

    // ---------------- CAPÍTULO 6: views e permissões ----------------
    {
      cap: 6, lab: true, titulo: 'Uma janela para a juíza', conceito: 'Views',
      briefing: `A juíza pediu acesso aos dados do golpe, mas a LGPD não permite entregar CPF e
saldo de todo mundo. Uma VIEW é uma consulta guardada com nome: quem a usa vê só
o que ela mostra, como se fosse uma tabela.`,
      tarefa: 'Crie a view vw_pix_suspeitos com id, conta_origem_id, conta_destino_id, valor e momento dos Pix feitos pela API (canal = \'api\') a partir das contas 31 a 37.',
      exemplo: "CREATE VIEW vw_pix_suspeitos AS SELECT id, conta_origem_id, conta_destino_id, valor, momento FROM pix WHERE canal = 'api' AND conta_origem_id BETWEEN 31 AND 37",
      verificar: ({ run, orig }) => {
        if (!run("SELECT name FROM sqlite_master WHERE type = 'view' AND name = 'vw_pix_suspeitos'").values.length) {
          return nao('A view vw_pix_suspeitos ainda não existe.');
        }
        const E = window.SQLGAME_ENGINE;
        const esperado = orig("SELECT id, conta_origem_id, conta_destino_id, valor, momento FROM pix WHERE canal = 'api' AND conta_origem_id BETWEEN 31 AND 37");
        const v = E.compareResults(run('SELECT * FROM vw_pix_suspeitos'), esperado, {}, '');
        return v.ok ? ok : nao('A view existe, mas não mostra o esperado. ' + (v.motivo || '') + ' DROP VIEW vw_pix_suspeitos e recrie.');
      },
      dicas: [
        'CREATE VIEW nome AS SELECT ...',
        "... FROM pix WHERE canal = 'api' AND conta_origem_id BETWEEN 31 AND 37",
        "CREATE VIEW vw_pix_suspeitos AS SELECT id, conta_origem_id, conta_destino_id, valor, momento FROM pix WHERE canal = 'api' AND conta_origem_id BETWEEN 31 AND 37",
      ],
      pista: null,
      sucesso: `Agora SELECT * FROM vw_pix_suspeitos funciona como uma tabela, só com o necessário.
E se a consulta mudar, quem usa a view nem percebe.`,
    },
    {
      cap: 6, tipo: 'escolha', titulo: 'Só a janela', conceito: 'GRANT e REVOKE',
      briefing: `Em bancos com usuários (PostgreSQL, MySQL, Oracle), permissões são dadas com
GRANT e retiradas com REVOKE. A juíza terá o usuário juiza.
(O SQLite deste jogo não tem usuários, então esta parte é de leitura.)`,
      tarefa: 'Que comando deixa a juíza consultar a view e nada mais? Responda A, B, C ou D.',
      opcoes: {
        A: 'GRANT ALL ON pix TO juiza;',
        B: 'GRANT SELECT ON vw_pix_suspeitos TO juiza;',
        C: 'GRANT SELECT, UPDATE ON vw_pix_suspeitos TO juiza;',
        D: 'REVOKE SELECT ON vw_pix_suspeitos FROM juiza;',
      },
      correta: 'B',
      porque: {
        A: 'Daria tudo (inclusive apagar) na tabela inteira, com CPF e tudo.',
        B: 'Isso. Só leitura, só na view. Menor privilégio.',
        C: 'Ela não precisa alterar nada. UPDATE sobra.',
        D: 'REVOKE TIRA a permissão.',
      },
      dicas: ['Ela só precisa LER, e só a view.', 'GRANT <o quê> ON <onde> TO <quem>.', 'Resposta: B'],
      pista: 'Juíza: GRANT SELECT ON vw_pix_suspeitos TO juiza (menor privilégio).',
      sucesso: `Menor privilégio: cada usuário com o mínimo de que precisa. Capítulo 6 concluído.`,
    },

    // ---------------- CAPÍTULO 7: índices ----------------
    {
      cap: 7, lab: true, titulo: 'Plano de execução', conceito: 'Índices',
      briefing: `O relatório "Pix recebidos por conta" está lento: a tabela pix tem mais de 4 mil
linhas (na CapivaraPay real, milhões). Rode no laboratório:
   EXPLAIN QUERY PLAN SELECT * FROM pix WHERE conta_destino_id = 50
"SCAN pix" quer dizer que o banco lê a tabela INTEIRA. Um ÍNDICE funciona como o
índice remissivo de um livro: o banco vai direto às linhas certas.`,
      tarefa: 'Crie um índice na coluna conta_destino_id da tabela pix para o plano passar a usar o índice.',
      exemplo: 'CREATE INDEX idx_pix_destino ON pix (conta_destino_id)',
      verificar: ({ run }) => {
        const plano = run('EXPLAIN QUERY PLAN SELECT * FROM pix WHERE conta_destino_id = 50').values.map((r) => r[r.length - 1]).join(' ');
        if (/USING (COVERING )?INDEX/i.test(plano)) return ok;
        return espera('(o plano ainda diz: ' + plano + ')');
      },
      dicas: [
        'CREATE INDEX nome ON tabela (coluna)',
        'CREATE INDEX idx_pix_destino ON pix (...)',
        'CREATE INDEX idx_pix_destino ON pix (conta_destino_id)',
      ],
      pista: null,
      sucesso: `Rode o EXPLAIN QUERY PLAN de novo: agora aparece "SEARCH pix USING INDEX".
O banco não lê mais a tabela inteira.`,
    },
    {
      cap: 7, tipo: 'escolha', titulo: 'Índice em tudo?', conceito: 'Índices',
      briefing: `O estagiário empolgou: "Então vamos criar índice em TODAS as colunas!"`,
      tarefa: 'Qual é o problema? Responda A, B, C ou D.',
      opcoes: {
        A: 'Nenhum, índice só traz vantagem.',
        B: 'Cada índice ocupa espaço e precisa ser atualizado em todo INSERT, UPDATE e DELETE: as escritas ficam mais lentas.',
        C: 'Índices apagam dados antigos.',
        D: 'Índices só funcionam em colunas de texto.',
      },
      correta: 'B',
      porque: {
        A: 'Índice tem custo: espaço e escrita mais lenta.',
        B: 'Isso. Índice acelera leitura e atrasa escrita. Crie para as consultas que importam (filtros, JOINs, ORDER BY frequentes).',
        C: 'Índice não apaga nada.',
        D: 'Funcionam em qualquer tipo.',
      },
      dicas: ['Toda vez que um Pix é inserido, o que acontece com cada índice?', 'Leitura mais rápida, escrita...', 'Resposta: B'],
      pista: null,
      sucesso: `Exato: índice é troca, não presente. Capítulo 7 concluído.`,
    },

    // ---------------- CAPÍTULO 8: funções de janela ----------------
    {
      cap: 8, titulo: 'O Pix anterior', conceito: 'Funções de janela',
      briefing: `Lembra que o GROUP BY achou 8 pares no mesmo segundo? Mas a conta 33 tinha um par
com 1 segundo de diferença, que o GROUP BY não pega. Para comparar uma linha com a
ANTERIOR, use uma função de janela: LAG(coluna) OVER (ORDER BY ...).
Diferente do GROUP BY, ela não junta linhas: cada linha continua lá, com um dado a mais.`,
      tarefa: 'Para os Pix que saíram da conta 33, mostre id, momento e o momento do Pix anterior (LAG), usando OVER (ORDER BY momento, id), em ordem de momento e id.',
      resposta: 'SELECT id, momento, LAG(momento) OVER (ORDER BY momento, id) AS anterior FROM pix WHERE conta_origem_id = 33 ORDER BY momento, id',
      ordem: true,
      dicas: [
        'A terceira coluna é LAG(momento) OVER (ORDER BY momento, id).',
        'SELECT id, momento, LAG(momento) OVER (ORDER BY momento, id) AS anterior FROM pix WHERE ...',
        'SELECT id, momento, LAG(momento) OVER (ORDER BY momento, id) AS anterior FROM pix WHERE conta_origem_id = 33 ORDER BY momento, id',
      ],
      pista: null,
      sucesso: `Cada Pix agora "enxerga" o anterior. 10:10:10 e 10:10:11: um segundo de diferença.`,
    },
    {
      cap: 8, titulo: 'Todos os pares', conceito: 'Funções de janela',
      briefing: `Agora para TODAS as contas. PARTITION BY reinicia a janela a cada conta:
   LAG(momento) OVER (PARTITION BY conta_origem_id ORDER BY momento)
Para filtrar pelo resultado de uma função de janela, ela precisa estar numa
subconsulta (ou CTE com WITH). A diferença em segundos sai de
   unixepoch(momento) - unixepoch(anterior)`,
      tarefa: 'Ache o SEGUNDO Pix de cada par: mesmo valor do Pix anterior da mesma conta e até 2 segundos depois dele. Mostre conta_origem_id, valor e momento.',
      resposta: 'SELECT conta_origem_id, valor, momento FROM (SELECT conta_origem_id, valor, momento, LAG(momento) OVER (PARTITION BY conta_origem_id ORDER BY momento) AS anterior, LAG(valor) OVER (PARTITION BY conta_origem_id ORDER BY momento) AS valor_anterior FROM pix) WHERE valor = valor_anterior AND unixepoch(momento) - unixepoch(anterior) <= 2',
      dicas: [
        'Na subconsulta, calcule anterior = LAG(momento) e valor_anterior = LAG(valor), as duas com OVER (PARTITION BY conta_origem_id ORDER BY momento).',
        'Por fora: SELECT conta_origem_id, valor, momento FROM ( ... ) WHERE valor = valor_anterior AND unixepoch(momento) - unixepoch(anterior) <= 2',
        'SELECT conta_origem_id, valor, momento FROM (SELECT conta_origem_id, valor, momento, LAG(momento) OVER (PARTITION BY conta_origem_id ORDER BY momento) AS anterior, LAG(valor) OVER (PARTITION BY conta_origem_id ORDER BY momento) AS valor_anterior FROM pix) WHERE valor = valor_anterior AND unixepoch(momento) - unixepoch(anterior) <= 2',
      ],
      pista: '14 pares no total (não 8): seis tinham 1 segundo de diferença. Prejuízo de R$ 39.600.',
      sucesso: `CATORZE pares, não oito. Seis escaparam do GROUP BY por um segundo, um deles
virando a meia-noite. Some os valores: R$ 39.600, a diferença exata do caixa.`,
    },
    {
      cap: 8, titulo: 'O ranking', conceito: 'Funções de janela',
      briefing: `RANK() OVER (ORDER BY ...) numera as linhas por posição, sem juntar nada.
Funciona junto com GROUP BY: a janela roda depois do agrupamento.`,
      tarefa: "Para as contas 31 a 37, mostre conta_origem_id, o total enviado pela API (SUM(valor) com canal = 'api') e a posição no ranking do maior para o menor total (RANK).",
      resposta: "SELECT conta_origem_id, SUM(valor) AS total, RANK() OVER (ORDER BY SUM(valor) DESC) AS posicao FROM pix WHERE canal = 'api' AND conta_origem_id BETWEEN 31 AND 37 GROUP BY conta_origem_id",
      dicas: [
        'GROUP BY conta_origem_id, e a terceira coluna é RANK() OVER (ORDER BY SUM(valor) DESC).',
        "SELECT conta_origem_id, SUM(valor) AS total, RANK() OVER (ORDER BY SUM(valor) DESC) AS posicao FROM pix WHERE ... GROUP BY conta_origem_id",
        "SELECT conta_origem_id, SUM(valor) AS total, RANK() OVER (ORDER BY SUM(valor) DESC) AS posicao FROM pix WHERE canal = 'api' AND conta_origem_id BETWEEN 31 AND 37 GROUP BY conta_origem_id",
      ],
      pista: null,
      sucesso: `A conta 37 lidera. E os valores crescem mês a mês: o golpista foi ganhando
confiança. Capítulo 8 concluído. Agora, para onde foi o dinheiro?`,
    },

    // ---------------- CAPÍTULO 9: consultas recursivas ----------------
    {
      cap: 9, titulo: 'A cadeia', conceito: 'Consulta recursiva',
      briefing: `Os Pix do golpe caíram nas contas 50, 51 e 52, que repassaram o dinheiro para
outras contas (tabela repasses: conta_origem_id → conta_destino_id), que repassaram de novo...
Não dá para saber quantos JOINs seriam precisos. Uma consulta RECURSIVA resolve:

   WITH RECURSIVE cadeia(conta, nivel) AS (
     SELECT 50, 0                              -- ponto de partida
     UNION
     SELECT r.conta_destino_id, c.nivel + 1          -- um passo a mais
     FROM repasses r JOIN cadeia c ON r.conta_origem_id = c.conta
   )
   SELECT * FROM cadeia;`,
      tarefa: 'Siga os repasses a partir da conta 50: mostre conta e nivel (a própria conta 50 entra com nível 0).',
      resposta: 'WITH RECURSIVE cadeia(conta, nivel) AS (SELECT 50, 0 UNION SELECT r.conta_destino_id, c.nivel + 1 FROM repasses r JOIN cadeia c ON r.conta_origem_id = c.conta) SELECT * FROM cadeia',
      armadilhas: [{ contem: 'UNION ALL', msg: 'Com UNION ALL, cada repasse repetido gera linhas repetidas. Use UNION, que tira as duplicatas.' }],
      dicas: [
        'Copie a estrutura do briefing: ela já é a resposta, se você entender cada parte.',
        'A parte de cima é o começo (50, 0); a de baixo dá um passo a partir de quem já está na cadeia.',
        'WITH RECURSIVE cadeia(conta, nivel) AS (SELECT 50, 0 UNION SELECT r.conta_destino_id, c.nivel + 1 FROM repasses r JOIN cadeia c ON r.conta_origem_id = c.conta) SELECT * FROM cadeia',
      ],
      pista: 'Caminho do dinheiro: 50 → 55 → 58 → 60.',
      sucesso: `50 → 55 → 58 → 60. Três saltos, e a conta 60 não repassa para ninguém: é ali que
o dinheiro para.`,
    },
    {
      cap: 9, titulo: 'Os donos da cadeia', conceito: 'Consulta recursiva',
      briefing: `A conta 52 também recebeu Pix do golpe. Vamos ver por onde o dinheiro dela passou,
agora com o nome dos titulares.`,
      tarefa: 'Siga os repasses a partir da conta 52 e mostre nivel e titular (JOIN com contas), em ordem de nível.',
      resposta: 'WITH RECURSIVE cadeia(conta, nivel) AS (SELECT 52, 0 UNION SELECT r.conta_destino_id, c.nivel + 1 FROM repasses r JOIN cadeia c ON r.conta_origem_id = c.conta) SELECT cadeia.nivel, contas.titular FROM cadeia JOIN contas ON contas.id = cadeia.conta ORDER BY cadeia.nivel',
      ordem: true,
      dicas: [
        'A mesma CTE da missão anterior, começando em 52.',
        'No SELECT final: FROM cadeia JOIN contas ON contas.id = cadeia.conta ORDER BY nivel',
        'WITH RECURSIVE cadeia(conta, nivel) AS (SELECT 52, 0 UNION SELECT r.conta_destino_id, c.nivel + 1 FROM repasses r JOIN cadeia c ON r.conta_origem_id = c.conta) SELECT cadeia.nivel, contas.titular FROM cadeia JOIN contas ON contas.id = cadeia.conta ORDER BY cadeia.nivel',
      ],
      pista: 'O dinheiro termina na conta 60: HV Consultoria em Sistemas.',
      sucesso: `Todos os caminhos terminam em HV CONSULTORIA EM SISTEMAS. Quem é HV? Capítulo 9 concluído.`,
    },

    // ---------------- CAPÍTULO 10: funções e procedimentos ----------------
    {
      cap: 10, titulo: 'Uma função para a LGPD', conceito: 'Funções',
      briefing: `O relatório para a juíza precisa dos titulares das contas 31 a 37, mas sem
mostrar o CPF inteiro. A CapivaraPay tem uma FUNÇÃO no banco para isso:
   mascarar_cpf('071.385.904-62')  →  '***.385.904-**'
Uma função recebe valores e DEVOLVE um valor. Dá para usá-la dentro do SELECT,
como COUNT ou SUM.`,
      tarefa: 'Mostre titular e o CPF mascarado (mascarar_cpf(cpf)) das contas 31 a 37.',
      resposta: 'SELECT titular, mascarar_cpf(cpf) FROM contas WHERE id BETWEEN 31 AND 37',
      dicas: [
        'Use a função como se fosse uma coluna: mascarar_cpf(cpf).',
        'SELECT titular, mascarar_cpf(cpf) FROM contas WHERE ...',
        'SELECT titular, mascarar_cpf(cpf) FROM contas WHERE id BETWEEN 31 AND 37',
      ],
      pista: null,
      sucesso: `Funções deixam a regra (como mascarar) num lugar só, e todo relatório usa igual.`,
    },
    {
      cap: 10, tipo: 'escolha', titulo: 'Função ou procedimento?', conceito: 'Procedimentos',
      briefing: `Digite PROCEDIMENTOS: o banco da CapivaraPay tem um PROCEDIMENTO (stored
procedure) chamado estornar_pix. Ele não aparece num SELECT: é chamado com
   CALL estornar_pix(5003)`,
      tarefa: 'Qual é a diferença entre função e procedimento? Responda A, B, C ou D.',
      opcoes: {
        A: 'Nenhuma.',
        B: 'Função devolve um valor e é usada dentro de consultas; procedimento executa uma sequência de comandos (pode alterar dados) e é chamado com CALL.',
        C: 'Procedimento só pode ter SELECT.',
        D: 'Função é mais lenta.',
      },
      correta: 'B',
      porque: {
        A: 'Têm papéis diferentes.',
        B: 'Isso. mascarar_cpf calcula e devolve; estornar_pix FAZ coisas: mexe em duas contas e no status do Pix.',
        C: 'Ao contrário: procedimentos costumam ter INSERT, UPDATE, DELETE.',
        D: 'Velocidade não é a diferença.',
      },
      dicas: ['Digite PROCEDIMENTOS e veja o que estornar_pix faz.', 'Uma devolve valor; o outro executa ações.', 'Resposta: B'],
      pista: null,
      sucesso: `Isso. (No SQLite deste jogo, procedimentos são simulados: uma sequência de comandos
rodada tudo-ou-nada, sem IF ou LOOP.)`,
    },
    {
      cap: 10, lab: true, titulo: 'O primeiro estorno', conceito: 'Procedimentos',
      briefing: `A juíza autorizou o estorno do segundo Pix do primeiro par: o Pix 5003, de
R$ 800, da conta 31 para a conta 50. Digite PROCEDIMENTOS para ler o que
estornar_pix faz, e chame no laboratório.`,
      tarefa: 'Use o procedimento estornar_pix para estornar o Pix 5003.',
      exemplo: 'CALL estornar_pix(5003)',
      verificar: ({ run, orig, hist }) => {
        if (um(run, 'SELECT status FROM pix WHERE id = 5003') !== 'estornado') return espera(null);
        if (!fezCall(hist)) return nao('O Pix foi marcado como estornado, mas a missão é usar o procedimento (CALL). RESETAR e use CALL.');
        if (!perto(saldo(run, 50), saldo(orig, 50) - 800) || !perto(saldo(run, 31), saldo(orig, 31) + 800)) {
          return nao('Os saldos não bateram com um estorno de R$ 800. Você chamou mais de uma vez? RESETAR.');
        }
        return ok;
      },
      dicas: ['CALL nome(valor)', 'CALL estornar_pix(...)', 'CALL estornar_pix(5003)'],
      pista: null,
      sucesso: `Três comandos numa chamada só: tira da conta 50, devolve à 31, marca o Pix.
Se qualquer um falhasse, nenhum ficaria valendo.`,
    },
    {
      cap: 10, lab: true, titulo: 'Seu procedimento', conceito: 'Procedimentos',
      briefing: `Agora escreva o seu. A delegada quer um procedimento para bloquear contas do
golpe. Formato (tudo num comando só):
   CREATE PROCEDURE nome(parametro TIPO)
   BEGIN comando; comando; END
Dentro do corpo, use o nome do parâmetro onde entraria o valor.
A tabela bloqueios (conta_id, motivo, quando) já existe.`,
      tarefa: "Crie bloquear_conta(p_conta INTEGER) que muda o status da conta para 'bloqueada' e insere uma linha em bloqueios (conta_id, motivo). Depois chame para a conta 60.",
      exemplo: [
        "CREATE PROCEDURE bloquear_conta(p_conta INTEGER) BEGIN UPDATE contas SET status = 'bloqueada' WHERE id = p_conta; INSERT INTO bloqueios (conta_id, motivo) VALUES (p_conta, 'Operação Pix em Dobro'); END",
        'CALL bloquear_conta(60)',
      ],
      verificar: ({ run, procs, hist }) => {
        const p = procs.bloquear_conta;
        if (!p) return espera(null);
        if (p.params.length !== 1) return nao('bloquear_conta deve ter um parâmetro só (p_conta). Use DROP PROCEDURE bloquear_conta e recrie.');
        if (!fezCall(hist)) return espera('(procedimento criado; agora chame: CALL bloquear_conta(60))');
        if (um(run, 'SELECT status FROM contas WHERE id = 60') !== 'bloqueada') return nao("A conta 60 não ficou com status 'bloqueada'. Confira o UPDATE do procedimento. RESETAR.");
        if (!um(run, 'SELECT COUNT(*) FROM bloqueios WHERE conta_id = 60')) return nao('Não apareceu linha da conta 60 em bloqueios. Confira o INSERT do procedimento. RESETAR.');
        if (um(run, "SELECT COUNT(*) FROM contas WHERE status = 'bloqueada'") !== 1) return nao('Mais de uma conta foi bloqueada. Faltou WHERE id = p_conta? RESETAR.');
        return ok;
      },
      dicas: [
        'Dois comandos no corpo: um UPDATE em contas e um INSERT em bloqueios, os dois usando p_conta.',
        "CREATE PROCEDURE bloquear_conta(p_conta INTEGER) BEGIN UPDATE contas SET status = 'bloqueada' WHERE id = p_conta; INSERT INTO bloqueios (conta_id, motivo) VALUES (p_conta, '...'); END",
        "CREATE PROCEDURE bloquear_conta(p_conta INTEGER) BEGIN UPDATE contas SET status = 'bloqueada' WHERE id = p_conta; INSERT INTO bloqueios (conta_id, motivo) VALUES (p_conta, 'Operação Pix em Dobro'); END   e depois   CALL bloquear_conta(60)",
      ],
      pista: 'Conta 60 (HV Consultoria) bloqueada com o seu procedimento.',
      sucesso: `Conta 60 bloqueada. Agora basta CALL bloquear_conta(50), (51)... para as outras.
Capítulo 10 concluído.`,
    },

    // ---------------- CAPÍTULO 11: OLAP e desfecho ----------------
    {
      cap: 11, titulo: 'Fatiando o prejuízo', conceito: 'OLAP',
      briefing: `O financeiro registrou todas as perdas de setembro a novembro na tabela perdas:
mês, canal, cidade e valor. Misturadas: fraudes comuns e o golpe.
OLAP (análise multidimensional) é olhar um número (o valor) cortado por várias
DIMENSÕES (mês, canal, cidade) para achar o padrão.`,
      tarefa: 'Mostre mes, canal e a soma do valor, agrupando por mês e canal.',
      resposta: 'SELECT mes, canal, SUM(valor) FROM perdas GROUP BY mes, canal',
      dicas: ['GROUP BY com duas dimensões.', 'SELECT mes, canal, SUM(valor) FROM perdas GROUP BY ...', 'SELECT mes, canal, SUM(valor) FROM perdas GROUP BY mes, canal'],
      pista: 'Perdas por API: R$ 4.300 (set) → R$ 12.800 (out) → R$ 22.500 (nov). App e web ficam estáveis.',
      sucesso: `App e web ficam em torno de R$ 1.000 por mês: fraude comum. A API vai de R$ 4.300
para R$ 22.500. O golpe está todo num canal só.`,
    },
    {
      cap: 11, titulo: 'A tabela cruzada', conceito: 'OLAP',
      briefing: `Relatórios OLAP costumam virar uma tabela cruzada (pivot): uma dimensão nas
linhas, outra nas colunas. Em SQL puro, cada coluna é uma soma com CASE:
   SUM(CASE WHEN canal = 'app' THEN valor ELSE 0 END) AS app`,
      tarefa: 'Mostre uma linha por mês com quatro colunas: mes, app, web e api (a soma do valor de cada canal).',
      resposta: "SELECT mes, SUM(CASE WHEN canal = 'app' THEN valor ELSE 0 END) AS app, SUM(CASE WHEN canal = 'web' THEN valor ELSE 0 END) AS web, SUM(CASE WHEN canal = 'api' THEN valor ELSE 0 END) AS api FROM perdas GROUP BY mes",
      dicas: [
        'Agrupe só por mes. Cada canal vira uma coluna com SUM(CASE ...).',
        "SELECT mes, SUM(CASE WHEN canal = 'app' THEN valor ELSE 0 END) AS app, ... FROM perdas GROUP BY mes",
        "SELECT mes, SUM(CASE WHEN canal = 'app' THEN valor ELSE 0 END) AS app, SUM(CASE WHEN canal = 'web' THEN valor ELSE 0 END) AS web, SUM(CASE WHEN canal = 'api' THEN valor ELSE 0 END) AS api FROM perdas GROUP BY mes",
      ],
      pista: null,
      sucesso: `Esse é o formato que o diretor entende de primeira: a coluna api explode.`,
    },
    {
      cap: 11, tipo: 'escolha', titulo: 'Subtotais', conceito: 'OLAP',
      briefing: `PostgreSQL, Oracle e SQL Server têm extensões OLAP do GROUP BY:
   GROUP BY ROLLUP (mes, canal)
   GROUP BY CUBE (mes, canal)
(O SQLite não tem, por isso o jogo só pergunta.)`,
      tarefa: 'O que GROUP BY ROLLUP (mes, canal) devolve? Responda A, B, C ou D.',
      opcoes: {
        A: 'Só o total geral.',
        B: 'As somas por mês e canal, mais um subtotal de cada mês e o total geral.',
        C: 'As somas por mês e canal, mais subtotais de cada mês, de cada canal e o total geral.',
        D: 'O mesmo que GROUP BY mes, canal.',
      },
      correta: 'B',
      porque: {
        A: 'Traz bem mais que isso.',
        B: 'Isso. ROLLUP sobe na hierarquia da esquerda para a direita: (mes, canal), (mes), ().',
        C: 'Essa é a descrição do CUBE: todas as combinações de dimensões.',
        D: 'O ROLLUP acrescenta as linhas de subtotal.',
      },
      dicas: ['ROLLUP vai "enrolando" as dimensões da direita para a esquerda.', '(mes, canal) → (mes) → total.', 'Resposta: B'],
      pista: null,
      sucesso: `Isso. ROLLUP para hierarquias (ano > mês > dia); CUBE para cruzar tudo com tudo.`,
    },
    {
      cap: 11, titulo: 'O chamado esquecido', conceito: 'JOIN',
      briefing: `Uma falha de concorrência tão grave passou meses sem conserto? Veja os chamados
internos da CapivaraPay e quem os fechou.`,
      tarefa: "Mostre id, titulo e o nome de quem fechou (JOIN chamados.fechado_por = funcionarios.usuario) dos chamados com 'Pix' no título.",
      resposta: "SELECT c.id, c.titulo, f.nome FROM chamados c JOIN funcionarios f ON c.fechado_por = f.usuario WHERE c.titulo LIKE '%Pix%'",
      dicas: [
        'JOIN entre chamados e funcionarios, e LIKE no título.',
        "SELECT c.id, c.titulo, f.nome FROM chamados c JOIN funcionarios f ON c.fechado_por = f.usuario WHERE ...",
        "SELECT c.id, c.titulo, f.nome FROM chamados c JOIN funcionarios f ON c.fechado_por = f.usuario WHERE c.titulo LIKE '%Pix%'",
      ],
      pista: 'Chamados 4471 (Bruna Lins descreveu o bug em agosto) e 4630 (antifraude) fechados por Heitor Vasconcelos, Tech Lead de Pagamentos.',
      sucesso: `Em 11/08, a estagiária Bruna Lins descreveu o bug com todas as letras. Três dias
depois, Heitor Vasconcelos fechou: "Não reproduzível". Em outubro, o antifraude
avisou de novo. Heitor fechou de novo. Os golpes começaram em 05/09.`,
    },
    {
      cap: 11, titulo: 'HV', conceito: 'JOIN',
      briefing: `Última peça: quem está por trás da conta 60, a HV Consultoria em Sistemas? A
conta tem um CPF: é uma empresa MEI, aberta no CPF do dono (as outras "empresas"
da cadeia também). Os funcionários também têm CPF cadastrado.`,
      tarefa: 'Descubra o funcionário cujo cpf é igual ao da conta 60. Mostre o nome dele (só uma linha).',
      resposta: 'SELECT f.nome FROM funcionarios f JOIN contas c ON f.cpf = c.cpf WHERE c.id = 60',
      checar: { umaLinhaCom: ['Heitor Vasconcelos'] },
      dicas: [
        'JOIN entre funcionarios e contas pelo cpf.',
        'SELECT f.nome FROM funcionarios f JOIN contas c ON f.cpf = c.cpf WHERE ...',
        'SELECT f.nome FROM funcionarios f JOIN contas c ON f.cpf = c.cpf WHERE c.id = 60',
      ],
      pista: 'HV Consultoria em Sistemas = Heitor Vasconcelos, o Tech Lead que fechou o chamado do bug.',
      sucesso: `HEITOR VASCONCELOS. Ele leu o chamado da estagiária, entendeu a falha, fechou
como "não reproduzível" e montou o golpe: sete contas laranja, Pix em pares
pela API e o dinheiro subindo pela cadeia até a própria empresa dele.`,
    },
  ];

  const EPILOGO = `
=================== RELATÓRIO FINAL - CASO 03 ===================

 Mandado expedido:

  * HEITOR VASCONCELOS (hvasconcelos), Tech Lead de Pagamentos da
    CapivaraPay. Fechou duas vezes o chamado que descrevia a falha
    e a explorou com 7 contas laranja: 14 pares de Pix pela API,
    R$ 39.600, repassados até a HV Consultoria em Sistemas.

 Recomendações da DRCC à CapivaraPay:
   1. Débito atômico: UPDATE ... SET saldo = saldo - x
      WHERE id = ? AND saldo >= x, numa transação.
   2. CHECK / trigger contra saldo negativo e UNIQUE no
      id_requisicao (idempotência).
   3. Trigger de auditoria em toda alteração de saldo.
   4. View + GRANT SELECT para acessos externos (LGPD).
   5. Índices nas colunas usadas pelo antifraude.
   6. Chamado de segurança não pode ser fechado por quem
      é responsável pelo código.

 E a estagiária Bruna Lins foi efetivada.

=================================================================
`;

  const INTRO = `Segunda-feira, 23 de novembro de 2026. Dez dias depois do XCorp.
A CapivaraPay, fintech do Porto Digital, fez o fechamento parcial de
novembro: R$ 39.600 faltando no caixa. Os logs de acesso estão limpos, nenhuma senha vazou,
nenhum servidor foi invadido. Clientes estão gastando o mesmo saldo duas vezes.

Desta vez o problema está DENTRO do banco de dados. Você vai precisar
entender o que acontece quando muitas coisas rodam ao mesmo tempo.`;

  const PROCEDIMENTOS = [
    `CREATE PROCEDURE estornar_pix(p_pix INTEGER) BEGIN
      UPDATE contas SET saldo = saldo - (SELECT valor FROM pix WHERE id = p_pix) WHERE id = (SELECT conta_destino_id FROM pix WHERE id = p_pix);
      UPDATE contas SET saldo = saldo + (SELECT valor FROM pix WHERE id = p_pix) WHERE id = (SELECT conta_origem_id FROM pix WHERE id = p_pix);
      UPDATE pix SET status = 'estornado' WHERE id = p_pix;
    END`,
  ];

  const FUNCOES = {
    mascarar_cpf: (cpf) => (cpf == null ? null : '***' + String(cpf).slice(3, 11) + '-**'),
  };

  window.SQLGAME_CASOS = window.SQLGAME_CASOS || {};
  window.SQLGAME_CASOS['03'] = Object.assign(window.SQLGAME_CASOS['03'] || {}, {
    id: '03',
    titulo: 'Pix em Dobro',
    curto: 'CAPIVARAPAY',
    nivel: 'Banco de Dados 2: o que acontece dentro do banco',
    disciplina: 'BD2',
    dificuldade: 3,
    sinopse: 'Clientes da fintech CapivaraPay estão gastando o mesmo saldo duas vezes. Não houve invasão: a falha está no próprio sistema. Ache, prove, conserte e descubra quem sabia dela.',
    assuntos: ['Transações', 'Concorrência', 'Isolamento', 'Restrições', 'Triggers', 'Views', 'GRANT / REVOKE', 'Índices', 'Funções de janela', 'Consultas recursivas', 'Funções e procedimentos', 'OLAP'],
    manchete: 'CAPIVARAPAY: CLIENTES SACAM O MESMO SALDO DUAS VEZES',
    chefe: 'DELEGADA IARA',
    intro: INTRO,
    capitulos: CAPITULOS,
    missoes: MISSOES,
    epilogo: EPILOGO,
    perfil: null,
    procedimentos: PROCEDIMENTOS,
    funcoes: FUNCOES,
  });
})();
