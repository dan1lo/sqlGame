# DRCC-DOS: assuntos por caso

Guia rápido para professores. O jogo tem 4 casos, pensados para serem jogados
nesta ordem, que segue a ordem de aprendizado: primeiro como um banco é
projetado e construído, depois como consultar e modificar os dados, depois os
recursos de BD2 e, por fim, segurança.

**Endereço do jogo:** https://dan1lo.github.io/sqlGame/
(modo professor: https://dan1lo.github.io/sqlGame/?professor)

Roda no navegador, sem instalação e sem servidor (SQLite dentro da página).
As respostas em SQL são corrigidas pelo **resultado** da consulta, não pelo
texto, então qualquer forma correta de escrever é aceita.

| Caso | Nome | Disciplina | Foco | Missões | Situação |
|------|------|-----------|------|---------|----------|
| 01 | Operação Borracha (Detran) | BD1 | Modelo ER, DDL e normalização | 24 | pronto |
| 02 | Sexta-feira 13 no Banco XCorp | BD1 | SELECT e reconhecimento de INSERT/UPDATE/DELETE | 36 | pronto |
| 03 | Pix em Dobro (CapivaraPay) | BD2 | transações, triggers, views, recursivas, procedimentos, OLAP | 33 | pronto |
| 04 | Operação Aspas (Loja Mandacaru) | Segurança | injeção de SQL e defesa | 18 | pronto |

Sugestão de uso: Casos 01 e 02 ao longo de BD1 (01 no começo, junto com
modelagem; 02 quando entrar SQL), Caso 03 em BD2 e Caso 04 no fim de BD1 ou
BD2, ou numa disciplina de segurança/desenvolvimento web. O Caso 03 supõe que
a turma já sabe `SELECT` com `JOIN`, `GROUP BY` e subconsulta.

Tipos de missão:

- **SQL:** o aluno escreve uma consulta. O banco do caso é só leitura.
- **Múltipla escolha (A–D):** para conceitos e para *reconhecer* comandos sem executá-los. Errar custa pontos, e o jogo explica por que cada alternativa está certa ou errada.
- **Laboratório:** o aluno trabalha numa cópia do banco, onde pode criar, alterar e modificar (no Caso 03, também abrir transações com `BEGIN`/`COMMIT`/`ROLLBACK`, criar triggers, views, índices e procedimentos). `RESETAR` volta a cópia ao original. O jogo confere o **estado** da cópia (e, em alguns casos, testa o que o aluno criou), não o texto do comando.
- **Formulário (só no Caso 04):** o aluno digita num formulário de login ou busca e vê o SQL que o sistema monta com o que ele digitou.

---

## Caso 01: Operação Borracha (BD1: Modelo ER, DDL e normalização)

**História.** As multas de três carros sumiram do Detran. Alguém
mexeu na estrutura do banco. O aluno aprende como um banco é projetado e
construído e, com isso, descobre o que foi alterado e por quem.

Quase não há SELECT: só `SELECT *` para abrir uma tabela. Consultas ficam para o Caso 02.

| Cap. | Título | O que o aluno faz | Assuntos |
|------|--------|-------------------|----------|
| 1 | Primeiro dia na DRCC | abre uma tabela; linhas x colunas | tabela, registro, atributo |
| 2 | O modelo do Detran | lê um diagrama ER e modela um relacionamento novo | entidade, atributo, relacionamento, chave primária, cardinalidade 1:N e N:N, chave estrangeira, tabela associativa |
| 3 | A estrutura foi mexida | lê o catálogo (`sqlite_master`), compara a tabela atual com o backup e lê um `CREATE TABLE` | DDL x DML, `CREATE TABLE`, `PRIMARY KEY`, `UNIQUE`, `REFERENCES`, `ALTER TABLE` |
| 4 | No laboratório | escreve DDL numa cópia do banco | `CREATE TABLE` com PK e FK, `ALTER TABLE ADD COLUMN`, `ALTER TABLE DROP COLUMN`, `DROP TABLE` x `DELETE` |
| 5 | A planilha antiga | analisa uma planilha importada sem normalização e conserta a 1FN | 1FN (valores atômicos), anomalia de atualização, 2FN/3FN (dependência da chave), PK composta, `NOT NULL` |
| 6 | Quem mexeu? | lê o log de comandos e cruza com os funcionários | fechamento do caso; gancho para DML |

## Caso 02: Sexta-feira 13 no Banco XCorp (BD1: consultas e modificações)

**História.** Na madrugada de sexta-feira 13, alguém entrou no sistema do banco
XCorp e espalhou dinheiro por contas de laranjas. O aluno segue o rastro só com
consultas e, no fim, lê o que o script do invasor mudou nos dados.

| Cap. | Título | Assuntos |
|------|--------|----------|
| 1 | Um caso de verdade | `SELECT *`, escolher colunas, `LIMIT` |
| 2 | A madrugada de sexta-feira 13 | `WHERE` com texto e número, `AND`, `IN`, `LIKE` com `%` |
| 3 | Siga o dinheiro | `IS NULL`, `ORDER BY ... DESC`, `COUNT`, `SUM`, `DISTINCT` |
| 4 | A rede de laranjas | `GROUP BY`, `HAVING` |
| 5 | Rastreando o fantasma | `JOIN` com apelidos de tabela, `LEFT JOIN` (achar o que não tem par) |
| 6 | O mandado | subconsulta com `=` e com `IN`; consulta final juntando tudo |
| 7 | O que o script mudou | **reconhecer** `INSERT`, `UPDATE` e `DELETE` num log; `EXCEPT` e `INTERSECT` para comparar backup e tabela atual; laboratório com `INSERT`, `UPDATE ... WHERE` e `DELETE ... WHERE` |

No capítulo 7 o foco é o aluno entender o que cada comando de modificação fez.
Escrever modificações acontece só nas três missões de laboratório.

## Caso 03: Pix em Dobro (BD2: o que acontece dentro do banco)

**História.** A fintech CapivaraPay fechou novembro com R$ 39.600 a menos.
Não houve invasão: dois Pix disparados no mesmo segundo leem o mesmo saldo e
os dois são pagos (atualização perdida). O aluno acha a falha, prova, conserta
e descobre que um tech lead sabia do bug e o explorou.

O banco deixa de ser só leitura: boa parte das missões é de laboratório
(escrever transações, triggers, views, índices e procedimentos numa cópia).

| Cap. | Título | Assuntos |
|------|--------|----------|
| 1 | Dinheiro em dobro | revisão (`WHERE`, `GROUP BY`/`HAVING`); reconhecer um problema de concorrência |
| 2 | Tudo ou nada | ACID; `BEGIN`/`COMMIT` numa transferência; `ROLLBACK` de um `UPDATE` sem `WHERE` |
| 3 | Dois cliques ao mesmo tempo | atualização perdida, leitura suja (linhas do tempo); débito atômico `UPDATE ... WHERE saldo >= x`; níveis de isolamento |
| 4 | O banco diz não | `CHECK`, `NOT NULL`, `PRIMARY KEY`, `UNIQUE` e idempotência |
| 5 | O dedo-duro do banco | trigger `AFTER` de auditoria (`OLD`/`NEW`); trigger `BEFORE` com `RAISE(ABORT)` |
| 6 | O que a juíza pode ver | `CREATE VIEW`; `GRANT`/`REVOKE` e menor privilégio (leitura) |
| 7 | O relatório lento | `EXPLAIN QUERY PLAN`, `CREATE INDEX`, custo dos índices |
| 8 | A assinatura do golpe | funções de janela: `LAG`, `PARTITION BY`, `RANK` |
| 9 | Siga o dinheiro, de novo | `WITH RECURSIVE` seguindo uma cadeia de repasses |
| 10 | Rotinas do banco | função no `SELECT` (máscara de CPF/LGPD); procedimentos: ler, chamar (`CALL`) e escrever (`CREATE PROCEDURE`) |
| 11 | O cubo e o chamado | OLAP: agrupar por duas dimensões, tabela cruzada com `CASE`, `ROLLUP`/`CUBE` (leitura); `JOIN` final |

Limitações do SQLite que viraram leitura ou simulação: usuários e `GRANT`,
níveis de isolamento configuráveis, `ROLLUP`/`CUBE` e stored procedures
(simuladas: sequência de comandos sem `IF`/`LOOP`, executada tudo-ou-nada).
Fica de fora, de propósito: álgebra relacional, teoria formal e JDBC/ODBC.

## Caso 04: Operação Aspas (Segurança: injeção de SQL)

**História.** Os dados de clientes da Loja Mandacaru vazaram. O aluno acha o
ataque nos logs, reproduz num laboratório e corrige o código. É o último caso
porque usa tudo dos anteriores (`WHERE`, `HAVING`, `JOIN`, subconsulta, `UNION`).

| Cap. | Título | Assuntos |
|------|--------|----------|
| 1 | O vazamento | achar o ataque nos logs: `WHERE`, aspas dentro de texto (`''`), `GROUP BY`/`HAVING`, `ORDER BY` |
| 2 | Laboratório: a porta dos fundos | como o login monta o SQL concatenando texto; quebrar a consulta com uma aspa; `' OR '1'='1` (e por que `AND` tem precedência sobre `OR`); comentário `--` |
| 3 | Laboratório: o vazamento por UNION | `UNION`; descobrir o número de colunas; ler o catálogo do banco; extrair as senhas |
| 4 | Fechando a porta | consulta parametrizada (o mesmo ataque falha); reconhecer código seguro; hash de senha; princípio do menor privilégio |
| 5 | Quem é Apóstrofo? | `JOIN` + subconsulta para identificar o atacante |

Os ataques acontecem só num formulário simulado, dentro do jogo. O epílogo
lembra que invadir sistema alheio é crime (Lei 12.737/2012).

---

## Uso em sala

- Os Casos 01, 02 e 04 levam de 1h30 a 3h cada, dependendo da turma; o Caso 03 é o mais longo (de 3h a 5h, dá para dividir por capítulos). O progresso fica salvo no navegador de cada aluno.
- Comandos úteis: `DICA` (até 3 por missão, cada uma custa pontos), `GUIA` (explicação do comando da missão), `TABELAS` (ou `SHOW TABLES`), `ESTRUTURA <tabela>` (ou `DESCRIBE <tabela>`; mostra PK, FK, UNIQUE) e, no Caso 03, `PROCEDIMENTOS`. No laboratório, `ALTER TABLE t ADD (col tipo)` (forma do Oracle) também é aceito, com um aviso mostrando a forma padrão `ADD COLUMN`.
- **Modo professor:** abra o jogo com `?professor` no fim do endereço. Aparecem `GABARITO` (mostra a resposta) e `IR <n>` (pula para a missão n), úteis para demonstrar em aula.

## Acompanhar a turma

1. Passe o link com o código da turma: `https://dan1lo.github.io/sqlGame/?turma=BD1-2027` (ou peça para cada estudante digitar `TURMA BD1-2027` no jogo).
2. Quando quiser ver o andamento, cada estudante digita `EXPORTAR` e envia o código que aparece (já vai copiado). Dá para recolher por formulário, e-mail ou chat.
3. Abra o **painel do professor**: https://dan1lo.github.io/sqlGame/professor.html. Cole os códigos (pode colar a planilha inteira de respostas de um formulário; o painel acha os códigos no meio do texto) ou abra um arquivo `.txt`/`.csv`.
4. O painel mostra, por aluno e por caso, missão atual, pontos e se resolveu; mostra **onde a turma trava** (missões com mais erros e dicas) e baixa um **CSV** para a planilha de notas. Nada sai do navegador do professor.

O código tem um verificador simples que acusa edição acidental (aparece ⚠), mas não é proteção contra fraude.

## Certificado e modo desafio

- Ao resolver um caso, `CERTIFICADO` abre um certificado com nome, turma, assuntos, pontuação e um código de verificação; dá para imprimir ou salvar em PDF.
- `DESAFIO` rejoga um caso já resolvido sem `DICA` nem `GUIA`, contra o relógio; cada erro custa 10 pontos. O recorde fica salvo e vai junto no código de progresso. Bom para revisão antes de prova.

## Versão em inglês

O jogo tem versão em inglês (botão `[ English ]` na tela inicial, ou `?lang=en` no endereço). Os nomes de tabelas, colunas e os dados dos bancos continuam em português.
