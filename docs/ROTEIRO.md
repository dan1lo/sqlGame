# DRCC-DOS: roteiro do jogo

## 1. O que tinha no repositório de 2020

(A ideia de ensinar SQL com um jogo é de 2018; o protótipo em PHP é de 2020.)

Está tudo em `legacy/`. Resumo do que encontrei:

- **Stack:** PHP + MySQL (XAMPP), jQuery, uma tabela `questoes` com `pergunta`, `resposta` e `errada`.
- **O que funcionava:** a tela inicial com visual de CRT verde (bem bonita, aproveitei a ideia), a fase 1 com botões de palavras (`SELECT`, `*`, `FROM`, `clientes`...) que o aluno clicava para montar a consulta, e o botão de apagar o último bloco.
- **Onde travou:**
  - A resposta era comparada **como texto** (`localeCompare`). Então `select * from clientes` ou `SELECT * FROM clientes;` sem o espaço antes do `;` davam errado. Isso ensina a decorar a frase, não SQL.
  - Não existia o banco "do crime". O aluno nunca rodava a consulta nem via o resultado, então não dava para *investigar*.
  - Só uma pergunta cadastrada, o nível estava fixo em `nivel=1` no PHP, e o `nextLevel()` procurava um `id="missao"` que não existia na página.
  - A história estava só no `readme`: "descobrir quem invadiu, o que modificou, por que senha ele entrou". A ideia era boa e virou a espinha do Caso 02 (XCorp).

## 2. Decisões da versão nova

| Decisão | Por quê |
|---|---|
| **SQL de verdade no navegador** (SQLite via sql.js) | O aluno roda a consulta e vê a tabela. Pode explorar à vontade, como num terminal real. |
| **Correção pelo resultado, não pelo texto** | Qualquer consulta que traga as mesmas linhas é aceita. `OR` no lugar de `IN`, colunas em outra ordem, apelidos, minúsculas: tudo vale. |
| **Sem servidor** | São só arquivos estáticos. Abre com duplo clique no `index.html`, funciona offline, pode ir pro GitHub Pages ou num pendrive no laboratório. |
| **Somente leitura** | `DELETE`, `DROP` etc. são bloqueados "na história": a perícia não pode alterar provas. |
| **Laboratório** | Quando a missão pede para criar ou modificar, o aluno trabalha numa cópia do banco (`RESETAR` volta ao original). A missão confere a estrutura ou os dados da cópia, não o texto do comando. |
| **Modo blocos (F7)** | Homenagem ao jogo de 2020: para quem nunca digitou SQL, os blocos da resposta aparecem embaralhados com algumas iscas. |
| **Dicas em 3 níveis** | Ideia → estrutura → quase a resposta. Cada nível custa pontos, mas ninguém fica travado. |
| **Erros em português** | `no such column: Recife` vira "a coluna não existe... se era um texto, coloque entre aspas simples". São os erros que todo iniciante comete. |

## 3. Caso 01: Operação Borracha (modelo ER, DDL e normalização)

**Premissa.** Quinta-feira, 24/09/2026, primeiro dia do(a) agente na DRCC. As multas de três carros do Detran do Vale do Mandacaru sumiram e as novas aparecem como pagas. Antes de caçar o culpado, o aluno aprende como um banco é projetado (ER), construído (DDL) e organizado (normalização), e com isso enxerga o que foi mexido: uma coluna `isento` criada com `ALTER TABLE` às 23:31 de 20/09 e uma planilha antiga adulterada. O culpado é Wellington Paiva (`wpaiva`), analista de TI.

Quase não há `SELECT`: só `SELECT *` para abrir tabelas. A maior parte das missões é de múltipla escolha (modelo ER, leitura de DDL, formas normais) e de laboratório (escrever `CREATE TABLE` e `ALTER TABLE`).

| Cap. | Título | Conceitos | Patente |
|---|---|---|---|
| 1 | Primeiro dia na DRCC | tabela, linha, coluna | Recruta |
| 2 | O modelo do Detran | entidade, atributo, relacionamento, PK, cardinalidade 1:N e N:N, FK, tabela associativa | Agente |
| 3 | A estrutura foi mexida | catálogo (`sqlite_master`), DDL x DML, ler `CREATE TABLE`, reconhecer um `ALTER TABLE` | Investigador(a) |
| 4 | No laboratório | `CREATE TABLE` com PK e FK, `ADD COLUMN`, `DROP COLUMN`, `DROP` x `DELETE` | Investigador(a) Sênior |
| 5 | A planilha antiga | 1FN, anomalia de atualização, 2FN/3FN, PK composta | Inspetor(a) |
| 6 | Quem mexeu? | log de comandos; gancho para DML | Delegado(a) |

24 missões, em `js/casos/caso01-missoes.js`. Os comandos de dados que o Wellington rodou depois do `ALTER` ficam no log como gancho para o Caso 02.

## 3b. Caso 02: Sexta-feira 13 no Banco XCorp (consultas e modificações)

**Premissa.** Você é agente novato(a) da DRCC, a Divisão de Repressão a Crimes Cibernéticos. Na madrugada de sexta-feira, 13/11/2026, alguém entrou no sistema do Banco XCorp e desviou R$ 116.340 em 36 minutos. Nenhum alarme disparou. A delegada **Iara Coutinho** te dá acesso somente leitura ao banco de dados e um terminal.

**O que realmente aconteceu** (o aluno descobre aos poucos):

1. **Diego Farias**, técnico de suporte do XCorp, conheceu a hacker **Lívia Torres ("Byte Fantasma")** num fórum.
2. Diego sabia que a conta do ex-funcionário **Roberto Santos** (`rsantos`) nunca foi bloqueada depois do desligamento. Na véspera, às 23:58, ele **trocou a senha** dessa conta.
3. Às 02:51, Lívia tentou contas genéricas (`admin`, `root`) por uma **VPN em Amsterdã**, falhou e entrou com `rsantos` de primeira.
4. Ela subiu o script `sangria.py` e fez 12 transferências, **todas abaixo de R$ 10 mil** (o limite do alarme) e **sem descrição**.
5. Às 03:01 a **VPN caiu** por um minuto e o IP real vazou: **Florianópolis**.
6. O dinheiro foi para três contas: a da laranja **Juliana Prado** (Florianópolis, conta aberta duas semanas antes), a **do próprio Diego** e uma conta no exterior.
7. Na manhã seguinte Diego tentou apagar os logs. Falhou. Por isso o caso existe.

**Estilo Carmen Sandiego.** Como no jogo antigo, você junta traços do suspeito num **dossiê** (`PISTAS`): cidade, sistema operacional e linguagem de programação. Na última missão você cruza esses traços com a tabela `suspeitos` para emitir o mandado. Há suspeitos-isca: quem confia na VPN prende o "Zumbi" de Amsterdã; quem esquece um traço recebe dois ou três nomes.

**Personagens**

| Personagem | Papel |
|---|---|
| Delegada Iara Coutinho | Mentora. Dá o briefing, comemora os acertos e avisa quando você cai numa armadilha. |
| Lívia Torres, "Byte Fantasma" | A hacker. Florianópolis, Linux, Python. |
| Diego Farias (`dfarias`) | O informante interno. |
| Roberto Santos (`rsantos`) | Ex-funcionário. Parece culpado no começo; é inocente. |
| Juliana Prado | Laranja recrutada pela Lívia. |
| Carla Menezes (`cmenezes`) | Analista de segurança que descobriu o ataque de manhã. |

## 4. Currículo do Caso 02: o que cada capítulo ensina

| Cap. | Título | Conceitos SQL | Patente ao final |
|---|---|---|---|
| 1 | Primeiro dia na DRCC | `SELECT *`, escolher colunas, `LIMIT` | Recruta → Agente |
| 2 | A madrugada de sexta-feira 13 | `WHERE` (texto, número), `AND`, `IN`, `LIKE` | Agente → Investigador(a) |
| 3 | Siga o dinheiro | `IS NULL`, `ORDER BY`, `COUNT`, `SUM`, `DISTINCT` | → Investigador(a) Sênior |
| 4 | A rede de laranjas | `GROUP BY`, `HAVING` | → Inspetor(a) |
| 5 | Rastreando o fantasma | `JOIN`, `LEFT JOIN`, junção por coluna não-chave | → Delegado(a) |
| 6 | O mandado | subconsulta escalar, `IN (SELECT ...)`, tudo junto | → Delegado(a) |
| 7 | O que o script mudou | reconhecer `INSERT`/`UPDATE`/`DELETE` num log, `EXCEPT` e `INTERSECT` contra o backup; laboratório com `INSERT`, `UPDATE ... WHERE`, `DELETE ... WHERE` | Perito(a) de Dados |

São 36 missões. A lista completa, com as respostas, está em `js/casos/caso02-missoes.js`. Meu chute, ainda sem teste com turma: umas 2 aulas de 90 min para os capítulos 1–3, mais 2 para os 4–6 e uma para o 7.

## 5. Como escrever missões novas

Cada missão é um objeto em `js/casos/casoNN-missoes.js`; o banco de cada caso fica em `js/casos/casoNN-db.js`. O mínimo:

```js
{
  cap: 3, titulo: 'Nome curto', conceito: 'COUNT',   // conceito liga ao GUIA (js/guia.js)
  briefing: 'Fala da delegada antes da tarefa.',
  tarefa: 'O que o aluno precisa trazer, bem objetivo.',
  resposta: 'SELECT COUNT(*) FROM ...',                // o jogo roda isso para gerar o gabarito
  dicas: ['ideia', 'estrutura', 'quase a resposta'],
  pista: 'Texto que entra no dossiê (ou null).',
  sucesso: 'Fala da delegada depois do acerto.',
}
```

Opcionais: `ordem: true` (missões de `ORDER BY`), `exigeSubconsulta: true`, `traco: { cidade: '...' }` (preenche o perfil do hacker), `armadilhas: [{ contem, msg }]` e `checar: { umaLinhaCom: [...] }`.

Regras que aprendi escrevendo estas:

- **A tarefa precisa dizer quais colunas trazer** quando não for `*`. Senão o aluno acerta a ideia e erra a missão por ter trazido uma coluna a mais.
- **Uma missão, um conceito novo.** O resto ele já sabe.
- **Toda missão revela alguma coisa da história.** Se a consulta não muda nada no caso, ela é exercício, não missão.
- Depois de mexer, rode `node tests/run-tests.mjs`. Ele confere que cada gabarito volta linhas e que o dossiê leva a um único suspeito.

## 6. Plano para o jogo "sair"

**Versão 1.0 (agora)** ✅ Casos 01, 02 e 04 jogáveis, terminal, dossiê, dicas, blocos, progresso salvo no navegador, modo professor (`index.html?professor`: comandos `IR <n>` e `GABARITO`).

**Versão 1.1: piloto em sala**
- Testar com uma turma real e anotar em que missão travam mais (hoje o jogo conta as tentativas só da missão atual; guardar o histórico e exportar é tarefa desta versão).
- Ajustar os textos das tarefas onde a turma travar.
- Publicar no GitHub Pages (é só ligar nas configurações do repositório).

**Versão 1.2: para o professor**
- Código de turma + exportar progresso (CSV) para o professor ver quem está onde.
- Tela de "certificado" no final, com nome, pontuação e data, para imprimir.

**Ordem dos casos (ordem de aprendizado, decidida em 05/12/2026):** 01 modelo ER, DDL e normalização → 02 `SELECT` e reconhecimento de `INSERT`/`UPDATE`/`DELETE` → 03 BD2 (transações, triggers, views, índices, recursivas, procedimentos, OLAP) → 04 injeção de SQL como fechamento. Saves antigos são migrados sozinhos (o XCorp era o Caso 01).

**Caso 03, Pix em Dobro (BD2)** ✅ pronto, ver seção 8. **Caso 04, Operação Aspas (SQL Injection)** ✅ pronto, ver seção 7. Assuntos por caso para os professores: `docs/ASSUNTOS-POR-CASO.md`.

**Ideias soltas**
- Caso 03 com `CASE`, funções de data e `WINDOW` para turmas avançadas.
- Trilha sonora 8-bit e som de teclado (desligável).
- Versão em inglês (os textos já estão todos nos arquivos de missões).

## 7. Caso 04: Operação Aspas (injeção de SQL)

**Para quem:** quem terminou os Casos 01 e 02 ou já sabe `WHERE`, `GROUP BY`, `JOIN` e subconsulta. Serve para BD1 no fim do semestre, segurança da informação ou desenvolvimento web.

**Premissa.** Três semanas depois do XCorp, 12 logins e senhas de clientes da **Loja Mandacaru** (eletrônicos) aparecem à venda num fórum, assinados por **"Apóstrofo"**. A loja diz que não foi invadida. O aluno prova que foi, reproduz o ataque num **laboratório isolado**, ajuda a corrigir e identifica o invasor.

**O que é novo na mecânica**

- **Missões de formulário** (comando `FORM`): o aluno preenche login/senha ou a busca do site, e o jogo mostra a consulta que o servidor montou com o texto dele **em destaque**. É o momento em que a ficha cai: "o que eu digitei virou código".
- **Missões de múltipla escolha** sobre defesa, com explicação para cada alternativa errada (e cada erro custa 20 pontos).
- **Login corrigido com consulta parametrizada** de verdade (o `?` do sql.js): o mesmo ataque que funcionou antes vira só um texto esquisito.
- O laboratório executa **um comando por vez**, como a maioria dos drivers web, então `'; DELETE ...` é recusado e o banco nunca é alterado.

**Capítulos (18 missões)**

| Cap. | Título | O que se aprende |
|---|---|---|
| 1 | O vazamento | Perícia nos logs com SQL: status 500, **aspa dentro de texto** (`''`), `GROUP BY` por IP, linha do tempo |
| 2 | Laboratório: a porta dos fundos | Como o formulário vira SQL; quebrar com uma aspa; `' OR '1'='1` (e por que **AND vem antes do OR**); `admin'--` |
| 3 | Laboratório: o vazamento por UNION | `UNION` no terminal; contar colunas; catálogo do banco (`sqlite_master` / `information_schema`); extrair as senhas |
| 4 | Fechando a porta | Consulta parametrizada na prática; por que lista negra e "limpar aspas" falham; hash lento com sal; menor privilégio (`GRANT`) |
| 5 | Quem é Apóstrofo? | `JOIN` + subconsulta cruzando o IP do ataque com um pedido legítimo feito na véspera |

**Cuidado ético.** O epílogo avisa que isso só pode ser feito em sistemas próprios ou com autorização por escrito (Lei 12.737/2012). Vale reforçar em aula. O ataque só existe no laboratório do jogo: nada sai do navegador.

## 8. Caso 03: Pix em Dobro (Banco de Dados 2)

**Feito (05/12/2026):** 33 missões em 11 capítulos. O que mudou em relação à proposta abaixo:
- o golpe é uma **atualização perdida** (dois Pix pela API no mesmo segundo leem o mesmo saldo), descoberta com `GROUP BY` (8 pares) e depois com `LAG` (14 pares, porque 6 tinham 1 segundo de diferença);
- o dinheiro sobe por uma cadeia de repasses (`WITH RECURSIVE`) até a HV Consultoria, do tech lead Heitor Vasconcelos, que fechou como "não reproduzível" o chamado da estagiária que descrevia o bug;
- o motor ganhou: transações reais no laboratório (o `verificar` recebe o histórico e se há transação aberta), triggers e procedimentos com `;` no corpo, procedimentos simulados (`CREATE PROCEDURE ... BEGIN ... END`, `CALL`, comando `PROCEDIMENTOS`), funções do caso (`mascarar_cpf` via `create_function`) e testes que rodam dentro de um `SAVEPOINT` desfeito no final;
- concorrência ficou em múltipla escolha com linha do tempo, mais um laboratório que testa o `UPDATE` do aluno simulando o segundo toque.

### Proposta original

(Também entram aqui consultas recursivas, funções/procedimentos e OLAP. `INSERT`/`UPDATE`/`DELETE` básicos já ficaram no capítulo 7 do Caso 02, então o capítulo 1 abaixo vira revisão rápida.)

Minha sugestão é um caso sobre **o que acontece dentro do banco quando várias coisas rodam ao mesmo tempo**, porque é o núcleo de BD2 e o que mais se beneficia de "ver acontecer".

**Caso 03: "Golpe do Pix em dobro"** (título provisório). Uma fintech, a **CapivaraPay**, perde dinheiro porque clientes conseguem sacar duas vezes o mesmo saldo. Não tem hacker de verdade: o culpado é o próprio sistema. O aluno é chamado como perito para achar a falha, provar e consertar. O banco **deixa de ser somente leitura**.

| Cap. | Conteúdo de BD2 | Missão-gancho |
|---|---|---|
| 1 | `INSERT`, `UPDATE`, `DELETE` com `WHERE` | Bloquear as contas do golpe. Um `UPDATE` sem `WHERE` "bloqueia o banco inteiro" e a delegada manda desfazer |
| 2 | Transações: `BEGIN`, `COMMIT`, `ROLLBACK`, ACID | Uma transferência que cai no meio deixa dinheiro "no ar". O aluno refaz dentro de transação |
| 3 | Concorrência e isolamento | O jogo simula dois caixas executando passo a passo (linha do tempo lado a lado): **leitura suja, atualização perdida, leitura não repetível**. O aluno escolhe onde pôr o bloqueio / o nível de isolamento |
| 4 | Restrições e integridade | `CHECK (saldo >= 0)`, `FOREIGN KEY`, `UNIQUE`: o banco recusa sozinho o saque em dobro |
| 5 | Gatilhos e auditoria | `CREATE TRIGGER` que grava toda alteração de saldo numa tabela de auditoria |
| 6 | Visões e permissões | `CREATE VIEW` para a juíza ver só o necessário; `GRANT/REVOKE` em múltipla escolha (o SQLite não tem usuários) |
| 7 | Índices e plano de execução | Relatório lento com 200 mil linhas; `EXPLAIN QUERY PLAN` antes e depois do `CREATE INDEX`, com cronômetro |
| 8 | Funções de janela e CTE | Ranking das contas suspeitas com `ROW_NUMBER() OVER (...)` e `WITH` |
| 9 | Consultas recursivas | `WITH RECURSIVE` para seguir a cadeia de transferências de conta em conta |
| 10 | Funções e procedimentos | O SQLite não tem stored procedures: funções via `create_function` do sql.js; procedimentos simulados (`CALL x(...)` roda uma sequência de comandos definida no caso; o aluno lê e escreve `CREATE PROCEDURE ... BEGIN ... END` sem `IF`/`LOOP`) |
| 11 | OLAP | Agregação por várias dimensões (mês × tipo × cidade), subtotais com `UNION ALL`/`GROUP BY` e cubo em múltipla escolha |

**O que mudaria no motor (proposta):** missões que validam o **estado do banco** depois do comando (ex.: "a conta 7781-2 está bloqueada e nenhuma outra mudou"), reset do banco a cada tentativa, e um tipo de missão "linha do tempo" para concorrência. O SQLite no navegador dá conta de transações, gatilhos, visões, índices, `EXPLAIN QUERY PLAN` e funções de janela; usuários/`GRANT` e níveis de isolamento de verdade não existem nele, então essas partes viram simulação guiada ou múltipla escolha.

**Alternativa** caso a disciplina tenha outro foco: um caso de **NoSQL** comparando a mesma investigação em documento/chave-valor. (Modelagem e normalização viraram o Caso 01.)
