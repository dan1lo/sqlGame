// Guia rápido dos comandos (F6). As missões apontam para estas chaves pelo campo `conceito`.
window.SQLGAME_GUIA = {
  'Tabelas': `Um banco relacional guarda os dados em TABELAS.
    linha  = um registro (um veículo, uma pessoa, uma multa)
    coluna = um atributo (placa, cor...), com o mesmo tipo em todas as linhas

  TABELAS lista as tabelas do caso. ESTRUTURA <tabela> mostra as colunas.`,
  'Modelo ER': `Modelo Entidade-Relacionamento: o desenho do banco antes do código.
    ENTIDADE        uma "coisa" do mundo real       -> vira TABELA
    ATRIBUTO        característica da entidade      -> vira COLUNA
    RELACIONAMENTO  ligação entre entidades         -> vira CHAVE ESTRANGEIRA
                                                       (ou tabela associativa)

    ┌────────┐ 1   possui   N ┌─────────┐
    │ PESSOA │────────────────│ VEICULO │
    └────────┘                └─────────┘`,
  'Chave primária': `Chave primária (PK, PRIMARY KEY): a coluna que identifica cada linha.
  Não repete e não fica vazia. É o "CPF" da linha.

    CREATE TABLE pessoas (id INTEGER PRIMARY KEY, nome TEXT);

  PK composta: duas colunas que, JUNTAS, não repetem.
    PRIMARY KEY (pessoa_id, telefone)`,
  'Cardinalidade': `Quantas linhas de um lado se ligam a quantas do outro.
    1:1  uma pessoa, uma CNH
    1:N  uma pessoa, muitos veículos (cada veículo, um dono)
    N:N  muitos alunos, muitas disciplinas

  Pergunte nos dois sentidos: "um X tem quantos Y?" e "um Y tem quantos X?"`,
  'Chave estrangeira': `Chave estrangeira (FK): coluna que guarda a PK de OUTRA tabela.
  É assim que as tabelas se ligam.

    pessoa_id INTEGER REFERENCES pessoas(id)

  Em 1:N, a FK fica no lado N: cada veículo diz quem é o dono.`,
  'Relação N:N': `Muitos para muitos não cabe numa FK só. A solução é uma
  TABELA ASSOCIATIVA no meio, com FK para os dois lados:

    PESSOA 1───N TRANSFERENCIA N───1 VEICULO

  O N:N vira dois relacionamentos 1:N.`,
  'DDL': `DDL (Data Definition Language) mexe na ESTRUTURA do banco:
    CREATE TABLE  cria uma tabela
    ALTER TABLE   muda uma tabela que já existe
    DROP TABLE    apaga a tabela inteira (estrutura e dados)

  DML mexe nos DADOS: SELECT, INSERT, UPDATE, DELETE.
  No SQLite, o texto de cada CREATE fica em sqlite_master.`,
  'CREATE TABLE': `Cria uma tabela: nome, colunas, tipos e restrições.

    CREATE TABLE apreensoes (
      id         INTEGER PRIMARY KEY,
      veiculo_id INTEGER REFERENCES veiculos(id),
      data       TEXT NOT NULL,
      motivo     TEXT
    );

  Tipos comuns: INTEGER, REAL (decimal), TEXT.
  Restrições: PRIMARY KEY, REFERENCES (FK), UNIQUE, NOT NULL.`,
  'ALTER TABLE': `Muda uma tabela que já existe, sem perder os dados:

    ALTER TABLE veiculos ADD COLUMN isento INTEGER DEFAULT 0;
    ALTER TABLE veiculos DROP COLUMN isento;
    ALTER TABLE veiculos RENAME TO carros;

  Coluna nova vai sempre para o FIM da tabela.`,
  'Normalização': `Normalizar é tirar repetição: cada fato guardado num lugar só.
  Repetição causa ANOMALIAS:
    atualização  muda uma cópia e esquece as outras -> dados contraditórios
    inserção     não dá para cadastrar um carro sem inventar uma multa
    exclusão     apagar a última multa apaga também os dados do carro

  A cura: separar em tabelas por assunto e ligar com chaves.`,
  'Formas normais': `1FN  cada célula tem UM valor (nada de listas "a, b, c").
  2FN  1FN + toda coluna depende da chave INTEIRA (não de parte dela).
  3FN  2FN + nenhuma coluna depende de outra coluna que não é chave.

  Na prática: "cada coluna fala da chave, da chave toda e de nada
  além da chave".`,
  'DML': `DML (Data Manipulation Language) mexe nos DADOS:
    SELECT  consulta
    INSERT  acrescenta linhas
    UPDATE  muda valores de linhas que já existem
    DELETE  apaga linhas

    INSERT INTO tabela (col1, col2) VALUES ('a', 10);
    INSERT INTO tabela VALUES (...todas as colunas, na ordem...);`,
  'UPDATE e DELETE': `UPDATE muda, DELETE apaga. Os dois usam WHERE para escolher as linhas.

    UPDATE clientes SET saldo = saldo + 100 WHERE conta = '9011-5';
    DELETE FROM acessos WHERE usuario = 'tlins' AND sucesso = 0;

  CUIDADO: sem WHERE, o comando vale para a tabela INTEIRA.
  Dica de perícia: rode antes um SELECT com o mesmo WHERE.`,
  'EXCEPT e INTERSECT': `Comparam o resultado de duas consultas (mesmas colunas):
    A EXCEPT B     linhas que estão em A e não estão em B
    A INTERSECT B  linhas que estão nas duas

    SELECT id, saldo FROM backup_clientes
    EXCEPT
    SELECT id, saldo FROM clientes;   -- o que mudou desde o backup`,
  'Transações': `Transação: vários comandos que valem como UM só (tudo ou nada).

    BEGIN;
      UPDATE contas SET saldo = saldo - 200 WHERE id = 12;
      UPDATE contas SET saldo = saldo + 200 WHERE id = 13;
    COMMIT;      -- confirma tudo        (ROLLBACK desfaz tudo)

  ACID: Atomicidade (tudo ou nada), Consistência (regras respeitadas),
  Isolamento (uma não atrapalha a outra), Durabilidade (confirmou, ficou).`,
  'Concorrência': `Quando duas transações mexem nos mesmos dados ao mesmo tempo:
    atualização perdida  uma gravação apaga a outra sem saber
    leitura suja         ler o que outra transação ainda não confirmou
    leitura não repetível  ler a mesma linha duas vezes e ver valores diferentes
    leitura fantasma     repetir a consulta e aparecerem linhas novas`,
  'UPDATE atômico': `Não leia, calcule no programa e grave o número pronto.
  Deixe o banco calcular e conferir NO MESMO COMANDO:

    UPDATE contas SET saldo = saldo - 800
    WHERE id = 33 AND saldo >= 800;

  Se mudou 1 linha, pode enviar o Pix. Se mudou 0, não havia saldo.`,
  'Isolamento': `Níveis de isolamento (do mais fraco ao mais forte):
    READ UNCOMMITTED  permite leitura suja
    READ COMMITTED    só lê o confirmado (padrão do PostgreSQL)
    REPEATABLE READ   a mesma linha não muda durante a transação (padrão do MySQL)
    SERIALIZABLE      como se as transações rodassem uma de cada vez

    SET TRANSACTION ISOLATION LEVEL SERIALIZABLE;   -- PostgreSQL/MySQL`,
  'Restrições': `Regras que o PRÓPRIO BANCO garante, mesmo se o programa errar:
    PRIMARY KEY  identifica a linha (não repete, não é vazia)
    UNIQUE       não repete
    NOT NULL     não fica vazio
    CHECK (...)  condição que toda linha precisa cumprir
    REFERENCES   a chave estrangeira aponta para algo que existe

    saldo REAL NOT NULL CHECK (saldo >= 0)`,
  'Triggers': `Trigger: comandos que o banco roda sozinho quando algo acontece.

    CREATE TRIGGER nome AFTER UPDATE OF saldo ON contas
    BEGIN
      INSERT INTO auditoria_saldo (conta_id, antes, depois)
      VALUES (OLD.id, OLD.saldo, NEW.saldo);
    END;

  OLD = linha antes; NEW = linha depois. BEFORE pode barrar com
  SELECT RAISE(ABORT, 'mensagem'), geralmente com WHEN condição.`,
  'Views': `View: uma consulta guardada com nome, usada como se fosse tabela.

    CREATE VIEW vw_pix_suspeitos AS
      SELECT id, conta_origem_id, valor FROM pix WHERE canal = 'api';

    SELECT * FROM vw_pix_suspeitos;
    DROP VIEW vw_pix_suspeitos;

  Serve para esconder colunas (LGPD), simplificar consultas e dar permissão
  só ao necessário.`,
  'GRANT e REVOKE': `Permissões, em bancos com usuários (PostgreSQL, MySQL, Oracle):

    GRANT SELECT ON vw_pix_suspeitos TO juiza;
    GRANT SELECT, INSERT ON pix TO app_pagamentos;
    REVOKE INSERT ON pix FROM app_pagamentos;

  Menor privilégio: cada usuário só com o que precisa.`,
  'Índices': `Índice: estrutura auxiliar para achar linhas sem ler a tabela inteira.

    CREATE INDEX idx_pix_destino ON pix (conta_destino_id);
    EXPLAIN QUERY PLAN SELECT * FROM pix WHERE conta_destino_id = 50;
      SCAN pix                    → lê tudo
      SEARCH pix USING INDEX ...  → vai direto

  Acelera leitura, atrasa INSERT/UPDATE/DELETE e ocupa espaço.`,
  'Funções de janela': `Calculam algo olhando outras linhas, SEM juntar linhas como o GROUP BY.

    LAG(col) OVER (PARTITION BY conta ORDER BY momento)   valor da linha anterior
    LEAD(col) OVER (...)                                  da próxima
    ROW_NUMBER() / RANK() OVER (ORDER BY total DESC)      posição
    SUM(valor) OVER (ORDER BY momento)                    soma acumulada

  Para filtrar pelo resultado, use uma subconsulta ou WITH.`,
  'Consulta recursiva': `WITH RECURSIVE: uma consulta que usa o próprio resultado, passo a passo.

    WITH RECURSIVE cadeia(conta, nivel) AS (
      SELECT 50, 0                                -- começo
      UNION
      SELECT r.conta_destino_id, c.nivel + 1            -- próximo passo
      FROM repasses r JOIN cadeia c ON r.conta_origem_id = c.conta
    )
    SELECT * FROM cadeia;

  Para quando não se sabe quantos JOINs seriam precisos (hierarquias, redes).`,
  'Funções': `Função: recebe valores e devolve UM valor. Usada dentro de consultas.

    SELECT titular, mascarar_cpf(cpf) FROM contas;

  Prontas: UPPER, LENGTH, ROUND, COALESCE... Criadas pelo usuário:
    PostgreSQL: CREATE FUNCTION ... RETURNS ... AS $$ ... $$
    (neste jogo, mascarar_cpf já vem pronta)`,
  'Procedimentos': `Procedimento (stored procedure): sequência de comandos guardada no banco,
  chamada com CALL. Pode alterar dados.

    CREATE PROCEDURE bloquear_conta(p_conta INTEGER)
    BEGIN
      UPDATE contas SET status = 'bloqueada' WHERE id = p_conta;
      INSERT INTO bloqueios (conta_id, motivo) VALUES (p_conta, 'golpe');
    END;

    CALL bloquear_conta(60);

  PROCEDIMENTOS lista os existentes. (Simulado: o SQLite não tem; aqui não
  há IF nem LOOP, e a chamada é tudo-ou-nada.)`,
  'OLAP': `OLAP: olhar um número (fato) cortado por várias dimensões.

    SELECT mes, canal, SUM(valor) FROM perdas GROUP BY mes, canal;

  Tabela cruzada (pivot):
    SELECT mes,
      SUM(CASE WHEN canal = 'app' THEN valor ELSE 0 END) AS app,
      SUM(CASE WHEN canal = 'api' THEN valor ELSE 0 END) AS api
    FROM perdas GROUP BY mes;

  Em outros bancos: GROUP BY ROLLUP (...) e CUBE (...) geram subtotais.`,
  'SELECT *': `SELECT escolhe O QUE mostrar. FROM diz DE ONDE.
  O asterisco (*) significa "todas as colunas".

    SELECT * FROM nome_da_tabela;`,
  'SELECT colunas': `Em vez de *, liste as colunas separadas por vírgula.

    SELECT coluna1, coluna2 FROM tabela;

  Use ESTRUTURA <tabela> para ver os nomes das colunas.`,
  'LIMIT': `LIMIT corta o resultado depois de N linhas. Bom para espiar
  tabelas grandes sem inundar a tela.

    SELECT * FROM tabela LIMIT 10;`,
  'WHERE': `WHERE filtra as linhas. Só passam as que obedecem à condição.

    SELECT * FROM tabela WHERE coluna = 'texto';
    SELECT * FROM tabela WHERE coluna = 10;

  Texto vai entre aspas simples. Número vai sem aspas.`,
  'WHERE com número': `Comparações com números: =  <>  <  >  <=  >=

    SELECT * FROM tabela WHERE preco > 100;

  Neste banco, 1 significa SIM e 0 significa NÃO.`,
  'AND': `AND junta condições: a linha precisa obedecer a TODAS.

    SELECT * FROM tabela WHERE cidade = 'Recife' AND idade > 18;

  Horários no formato 'HH:MM' podem ser comparados como texto:
  '02:55' < '06:00' é verdadeiro.`,
  'IN': `IN testa se o valor está numa lista. É um atalho para vários OR.

    SELECT * FROM tabela WHERE cor IN ('azul', 'verde');
    -- é o mesmo que: WHERE cor = 'azul' OR cor = 'verde'`,
  'LIKE': `LIKE procura padrões em texto. O % significa "qualquer coisa".

    WHERE nome LIKE 'Ana%'    -- começa com Ana
    WHERE nome LIKE '%Silva'  -- termina com Silva
    WHERE nome LIKE '%ria%'   -- tem "ria" em qualquer lugar`,
  'IS NULL': `NULL é "vazio", "sem valor". Ele NÃO é igual a nada,
  nem a ele mesmo. Por isso  coluna = NULL  nunca funciona!

    SELECT * FROM tabela WHERE coluna IS NULL;
    SELECT * FROM tabela WHERE coluna IS NOT NULL;`,
  'ORDER BY': `ORDER BY ordena o resultado. ASC = crescente (padrão),
  DESC = decrescente. Vem depois do WHERE.

    SELECT * FROM tabela WHERE ... ORDER BY coluna DESC;`,
  'COUNT': `COUNT(*) conta quantas linhas sobraram depois do WHERE.
  O resultado é uma linha só, com um número.

    SELECT COUNT(*) FROM tabela WHERE ...;`,
  'SUM': `SUM(coluna) soma os valores de uma coluna numérica.

    SELECT SUM(preco) FROM vendas WHERE ...;

  Primos do SUM: AVG (média), MIN (menor), MAX (maior).`,
  'DISTINCT': `DISTINCT remove as linhas repetidas do resultado.

    SELECT DISTINCT cidade FROM clientes;`,
  'MAX': `MAX(coluna) devolve o maior valor; MIN(coluna), o menor.

    SELECT MAX(preco) FROM produtos;`,
  'GROUP BY': `GROUP BY junta as linhas que têm o mesmo valor numa coluna
  e deixa você calcular algo para cada grupo.

    SELECT cidade, COUNT(*) FROM clientes GROUP BY cidade;
    SELECT vendedor, SUM(valor) FROM vendas GROUP BY vendedor;`,
  'HAVING': `HAVING é o WHERE dos grupos. WHERE filtra linhas ANTES de
  agrupar; HAVING filtra os grupos DEPOIS.

    SELECT cidade, COUNT(*) FROM clientes
    GROUP BY cidade HAVING COUNT(*) >= 3;`,
  'JOIN': `JOIN cruza duas tabelas usando uma coluna em comum.

    SELECT a.coluna, b.coluna
    FROM tabela_a a
    JOIN tabela_b b ON a.chave = b.chave;

  As letras a e b são apelidos para não escrever o nome inteiro.`,
  'LEFT JOIN': `JOIN normal só mostra linhas que acharam par nas duas tabelas.
  LEFT JOIN mostra TODAS as linhas da tabela da esquerda; quando não
  há par, as colunas da direita vêm como NULL.

    SELECT a.x, b.y FROM a LEFT JOIN b ON a.chave = b.chave;`,
  'Subconsulta': `Uma subconsulta é um SELECT dentro de outro, entre parênteses.
  O de dentro roda primeiro e o resultado é usado pelo de fora.

    SELECT * FROM produtos
    WHERE preco = (SELECT MAX(preco) FROM produtos);

    SELECT * FROM clientes
    WHERE id IN (SELECT cliente_id FROM pedidos);`,
  'Tudo junto': `Junte tudo o que aprendeu. Use várias condições com AND
  e confira o DOSSIÊ (comando PISTAS) para saber o que filtrar.`,
  'Aspas dentro de texto': `Como escrever uma aspa simples DENTRO de um texto SQL?
  Repita a aspa: duas aspas seguidas ('') viram uma aspa no texto.

    SELECT * FROM produtos WHERE nome = 'Fone à prova d''água';
    SELECT * FROM tabela WHERE coluna LIKE '%''%';   -- tem uma aspa

  Guarde isso: a aspa é o caractere que "fecha" um texto. É ela que
  abre a porta para a injeção de SQL.`,
  'Formulário': `Quando você digita num formulário, o servidor COLA o que você
  digitou dentro de uma consulta SQL. No site vulnerável é assim:

    "SELECT ... WHERE login = '" + login + "' AND senha = '" + senha + "'"

  Se você digita  ana  a consulta fica:  WHERE login = 'ana' AND ...
  Se você digita uma aspa, ela FECHA o texto antes da hora.
  A partir daí, o que você digita vira CÓDIGO, não dado.

  Para preencher o formulário, digite FORM.`,
  'Injeção: OR': `Um OR verdadeiro faz o WHERE aceitar todas as linhas.

    WHERE login = '' OR '1'='1' AND senha = '...'

  '1'='1' é sempre verdadeiro. Repare que as aspas do seu texto
  "casam" com as aspas que o servidor já colocou.`,
  'Injeção: comentário': `Em SQL, -- começa um comentário: tudo depois é ignorado.

    WHERE login = 'admin'--' AND senha = 'qualquer'

  O pedaço da senha virou comentário. Sobrou só: WHERE login = 'admin'.`,
  'UNION': `UNION empilha o resultado de dois SELECTs, um embaixo do outro.
  Regra: os dois precisam ter o MESMO número de colunas.

    SELECT nome FROM produtos
    UNION
    SELECT login FROM usuarios;

  UNION remove repetidos. UNION ALL mantém tudo.`,
  'Injeção: UNION': `Se o campo de busca é vulnerável, dá para pendurar um UNION
  na consulta do site e trazer dados de OUTRA tabela:

    ' UNION SELECT 1, 2 --

  Primeiro descubra quantas colunas a consulta original tem
  (aumente 1, 2, 3... até parar de dar erro). O -- no final
  apaga o resto da consulta original.`,
  'Catálogo do banco': `Todo banco tem tabelas que descrevem as próprias tabelas.

    SQLite:            SELECT name, type FROM sqlite_master;
    MySQL/PostgreSQL:  SELECT table_name FROM information_schema.tables;

  Um invasor usa isso para descobrir o que existe para roubar.`,
  'Consulta parametrizada': `A correção de verdade: o código manda a consulta com
  lacunas (?) e os valores SEPARADOS. O banco nunca mistura os dois.

    sql = "SELECT * FROM usuarios WHERE login = ? AND senha = ?"
    banco.executar(sql, [login, senha])

  Qualquer aspa que o usuário digitar é só um caractere do texto.
  (Em Java: PreparedStatement. Em PHP: PDO com prepare.
   Em Python: cursor.execute(sql, (login, senha)).)`,
  'Segurança': `Defesa em camadas contra injeção e vazamentos:
    1. Consultas parametrizadas (sempre).
    2. Senhas guardadas com hash lento e sal (bcrypt, Argon2).
    3. O usuário do banco usado pelo site só pode o mínimo necessário.
    4. Nunca mostrar a mensagem de erro do banco para o visitante.
    5. Logs e alertas para entradas estranhas.`,
};
