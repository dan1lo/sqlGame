// Quick command guide (English). Keys stay in Portuguese: missions point to them via `conceito`.
window.SQLGAME_GUIA_EN = {
  'Tabelas': `A relational database stores data in TABLES.
    row    = one record (a vehicle, a person, a fine)
    column = one attribute (plate, color...), with the same type in every row

  TABELAS lists the tables in the case. ESTRUTURA <table> shows the columns.`,
  'Modelo ER': `Entity-Relationship model: the drawing of the database before the code.
    ENTITY        a "thing" from the real world       -> becomes a TABLE
    ATTRIBUTE     a trait of the entity               -> becomes a COLUMN
    RELATIONSHIP  a link between entities             -> becomes a FOREIGN KEY
                                                         (or a junction table)

    ┌────────┐ 1   owns   N ┌─────────┐
    │ PESSOA │──────────────│ VEICULO │
    └────────┘              └─────────┘`,
  'Chave primária': `Primary key (PK, PRIMARY KEY): the column that identifies each row.
  It never repeats and is never empty. It is the row's "ID number".

    CREATE TABLE pessoas (id INTEGER PRIMARY KEY, nome TEXT);

  Composite PK: two columns that, TOGETHER, never repeat.
    PRIMARY KEY (pessoa_id, telefone)`,
  'Cardinalidade': `How many rows on one side link to how many on the other.
    1:1  one person, one driver's license
    1:N  one person, many vehicles (each vehicle, one owner)
    N:N  many students, many courses

  Ask in both directions: "how many Y does one X have?" and "how many X does one Y have?"`,
  'Chave estrangeira': `Foreign key (FK): a column that stores the PK of ANOTHER table.
  This is how tables get linked.

    pessoa_id INTEGER REFERENCES pessoas(id)

  In 1:N, the FK goes on the N side: each vehicle says who the owner is.`,
  'Relação N:N': `Many-to-many does not fit in a single FK. The fix is a
  JUNCTION TABLE in the middle, with an FK to each side:

    PESSOA 1───N TRANSFERENCIA N───1 VEICULO

  The N:N becomes two 1:N relationships.`,
  'DDL': `DDL (Data Definition Language) changes the STRUCTURE of the database:
    CREATE TABLE  creates a table
    ALTER TABLE   changes a table that already exists
    DROP TABLE    deletes the whole table (structure and data)

  DML changes the DATA: SELECT, INSERT, UPDATE, DELETE.
  In SQLite, the text of each CREATE is kept in sqlite_master.`,
  'CREATE TABLE': `Creates a table: name, columns, types and constraints.

    CREATE TABLE apreensoes (
      id         INTEGER PRIMARY KEY,
      veiculo_id INTEGER REFERENCES veiculos(id),
      data       TEXT NOT NULL,
      motivo     TEXT
    );

  Common types: INTEGER, REAL (decimal), TEXT.
  Constraints: PRIMARY KEY, REFERENCES (FK), UNIQUE, NOT NULL.`,
  'ALTER TABLE': `Changes a table that already exists, without losing data:

    ALTER TABLE veiculos ADD COLUMN isento INTEGER DEFAULT 0;
    ALTER TABLE veiculos DROP COLUMN isento;
    ALTER TABLE veiculos RENAME TO carros;

  A new column always goes at the END of the table.`,
  'Normalização': `Normalizing means removing repetition: each fact stored in one place only.
  Repetition causes ANOMALIES:
    update     you change one copy and forget the others -> contradictory data
    insert     you can't add a car without inventing a fine
    delete     deleting the last fine also deletes the car's data

  The cure: split into tables by subject and link them with keys.`,
  'Formas normais': `1NF  each cell holds ONE value (no lists like "a, b, c").
  2NF  1NF + every column depends on the WHOLE key (not just part of it).
  3NF  2NF + no column depends on another column that is not the key.

  In short: "every column tells about the key, the whole key and
  nothing but the key".`,
  'DML': `DML (Data Manipulation Language) changes the DATA:
    SELECT  queries
    INSERT  adds rows
    UPDATE  changes values in rows that already exist
    DELETE  removes rows

    INSERT INTO tabela (col1, col2) VALUES ('a', 10);
    INSERT INTO tabela VALUES (...all columns, in order...);`,
  'UPDATE e DELETE': `UPDATE changes, DELETE removes. Both use WHERE to pick the rows.

    UPDATE clientes SET saldo = saldo + 100 WHERE conta = '9011-5';
    DELETE FROM acessos WHERE usuario = 'tlins' AND sucesso = 0;

  WARNING: without WHERE, the command applies to the WHOLE table.
  Forensics tip: first run a SELECT with the same WHERE.`,
  'EXCEPT e INTERSECT': `They compare the results of two queries (same columns):
    A EXCEPT B     rows that are in A and not in B
    A INTERSECT B  rows that are in both

    SELECT id, saldo FROM backup_clientes
    EXCEPT
    SELECT id, saldo FROM clientes;   -- what changed since the backup`,
  'Transações': `Transaction: several commands that count as ONE (all or nothing).

    BEGIN;
      UPDATE contas SET saldo = saldo - 200 WHERE id = 12;
      UPDATE contas SET saldo = saldo + 200 WHERE id = 13;
    COMMIT;      -- confirms everything        (ROLLBACK undoes everything)

  ACID: Atomicity (all or nothing), Consistency (rules respected),
  Isolation (one doesn't get in the way of another), Durability (once confirmed, it stays).`,
  'Concorrência': `When two transactions touch the same data at the same time:
    lost update            one write erases the other without knowing
    dirty read             reading what another transaction hasn't confirmed yet
    non-repeatable read    reading the same row twice and seeing different values
    phantom read           repeating the query and new rows appear`,
  'UPDATE atômico': `Don't read, calculate in the program and write the finished number.
  Let the database calculate and check IN THE SAME COMMAND:

    UPDATE contas SET saldo = saldo - 800
    WHERE id = 33 AND saldo >= 800;

  If it changed 1 row, you can send the Pix. If it changed 0, there was not enough balance.`,
  'Isolamento': `Isolation levels (from weakest to strongest):
    READ UNCOMMITTED  allows dirty reads
    READ COMMITTED    reads only what is confirmed (PostgreSQL default)
    REPEATABLE READ   the same row doesn't change during the transaction (MySQL default)
    SERIALIZABLE      as if transactions ran one at a time

    SET TRANSACTION ISOLATION LEVEL SERIALIZABLE;   -- PostgreSQL/MySQL`,
  'Restrições': `Rules that the DATABASE ITSELF enforces, even if the program gets it wrong:
    PRIMARY KEY  identifies the row (never repeats, never empty)
    UNIQUE       never repeats
    NOT NULL     never empty
    CHECK (...)  a condition every row must meet
    REFERENCES   the foreign key points to something that exists

    saldo REAL NOT NULL CHECK (saldo >= 0)`,
  'Triggers': `Trigger: commands the database runs by itself when something happens.

    CREATE TRIGGER nome AFTER UPDATE OF saldo ON contas
    BEGIN
      INSERT INTO auditoria_saldo (conta_id, antes, depois)
      VALUES (OLD.id, OLD.saldo, NEW.saldo);
    END;

  OLD = row before; NEW = row after. BEFORE can block with
  SELECT RAISE(ABORT, 'message'), usually with a WHEN condition.`,
  'Views': `View: a saved query with a name, used as if it were a table.

    CREATE VIEW vw_pix_suspeitos AS
      SELECT id, conta_origem_id, valor FROM pix WHERE canal = 'api';

    SELECT * FROM vw_pix_suspeitos;
    DROP VIEW vw_pix_suspeitos;

  Used to hide columns (privacy law), simplify queries and grant access
  only to what is needed.`,
  'GRANT e REVOKE': `Permissions, in databases with users (PostgreSQL, MySQL, Oracle):

    GRANT SELECT ON vw_pix_suspeitos TO juiza;
    GRANT SELECT, INSERT ON pix TO app_pagamentos;
    REVOKE INSERT ON pix FROM app_pagamentos;

  Least privilege: each user gets only what they need.`,
  'Índices': `Index: an extra structure to find rows without reading the whole table.

    CREATE INDEX idx_pix_destino ON pix (conta_destino_id);
    EXPLAIN QUERY PLAN SELECT * FROM pix WHERE conta_destino_id = 50;
      SCAN pix                    → reads everything
      SEARCH pix USING INDEX ...  → goes straight to it

  Speeds up reads, slows down INSERT/UPDATE/DELETE and takes up space.`,
  'Funções de janela': `They calculate something by looking at other rows, WITHOUT collapsing rows like GROUP BY.

    LAG(col) OVER (PARTITION BY conta ORDER BY momento)   value from the previous row
    LEAD(col) OVER (...)                                  from the next row
    ROW_NUMBER() / RANK() OVER (ORDER BY total DESC)      position
    SUM(valor) OVER (ORDER BY momento)                    running total

  To filter by the result, use a subquery or WITH.`,
  'Consulta recursiva': `WITH RECURSIVE: a query that uses its own result, step by step.

    WITH RECURSIVE cadeia(conta, nivel) AS (
      SELECT 50, 0                                -- start
      UNION
      SELECT r.conta_destino_id, c.nivel + 1            -- next step
      FROM repasses r JOIN cadeia c ON r.conta_origem_id = c.conta
    )
    SELECT * FROM cadeia;

  For when you don't know how many JOINs you would need (hierarchies, networks).`,
  'Funções': `Function: takes values and returns ONE value. Used inside queries.

    SELECT titular, mascarar_cpf(cpf) FROM contas;

  Built-in: UPPER, LENGTH, ROUND, COALESCE... User-defined:
    PostgreSQL: CREATE FUNCTION ... RETURNS ... AS $$ ... $$
    (in this game, mascarar_cpf is already provided)`,
  'Procedimentos': `Procedure (stored procedure): a sequence of commands saved in the database,
  called with CALL. It can change data.

    CREATE PROCEDURE bloquear_conta(p_conta INTEGER)
    BEGIN
      UPDATE contas SET status = 'bloqueada' WHERE id = p_conta;
      INSERT INTO bloqueios (conta_id, motivo) VALUES (p_conta, 'golpe');
    END;

    CALL bloquear_conta(60);

  PROCEDIMENTOS lists the existing ones. (Simulated: SQLite doesn't have them; here
  there is no IF or LOOP, and the call is all-or-nothing.)`,
  'OLAP': `OLAP: looking at one number (a fact) sliced by several dimensions.

    SELECT mes, canal, SUM(valor) FROM perdas GROUP BY mes, canal;

  Cross table (pivot):
    SELECT mes,
      SUM(CASE WHEN canal = 'app' THEN valor ELSE 0 END) AS app,
      SUM(CASE WHEN canal = 'api' THEN valor ELSE 0 END) AS api
    FROM perdas GROUP BY mes;

  In other databases: GROUP BY ROLLUP (...) and CUBE (...) produce subtotals.`,
  'SELECT *': `SELECT chooses WHAT to show. FROM says WHERE FROM.
  The asterisk (*) means "all columns".

    SELECT * FROM nome_da_tabela;`,
  'SELECT colunas': `Instead of *, list the columns separated by commas.

    SELECT coluna1, coluna2 FROM tabela;

  Use ESTRUTURA <table> to see the column names.`,
  'LIMIT': `LIMIT cuts the result after N rows. Good for peeking at
  big tables without flooding the screen.

    SELECT * FROM tabela LIMIT 10;`,
  'WHERE': `WHERE filters rows. Only the ones that meet the condition get through.

    SELECT * FROM tabela WHERE coluna = 'texto';
    SELECT * FROM tabela WHERE coluna = 10;

  Text goes in single quotes. Numbers go without quotes.`,
  'WHERE com número': `Comparisons with numbers: =  <>  <  >  <=  >=

    SELECT * FROM tabela WHERE preco > 100;

  In this database, 1 means YES and 0 means NO.`,
  'AND': `AND joins conditions: the row must meet ALL of them.

    SELECT * FROM tabela WHERE cidade = 'Recife' AND idade > 18;

  Times in 'HH:MM' format can be compared as text:
  '02:55' < '06:00' is true.`,
  'IN': `IN tests whether the value is in a list. It is a shortcut for several ORs.

    SELECT * FROM tabela WHERE cor IN ('azul', 'verde');
    -- same as: WHERE cor = 'azul' OR cor = 'verde'`,
  'LIKE': `LIKE looks for patterns in text. The % means "anything".

    WHERE nome LIKE 'Ana%'    -- starts with Ana
    WHERE nome LIKE '%Silva'  -- ends with Silva
    WHERE nome LIKE '%ria%'   -- has "ria" anywhere`,
  'IS NULL': `NULL means "empty", "no value". It is NOT equal to anything,
  not even to itself. That's why  coluna = NULL  never works!

    SELECT * FROM tabela WHERE coluna IS NULL;
    SELECT * FROM tabela WHERE coluna IS NOT NULL;`,
  'ORDER BY': `ORDER BY sorts the result. ASC = ascending (default),
  DESC = descending. It comes after WHERE.

    SELECT * FROM tabela WHERE ... ORDER BY coluna DESC;`,
  'COUNT': `COUNT(*) counts how many rows are left after the WHERE.
  The result is a single row with a number.

    SELECT COUNT(*) FROM tabela WHERE ...;`,
  'SUM': `SUM(column) adds up the values of a numeric column.

    SELECT SUM(preco) FROM vendas WHERE ...;

  Its cousins: AVG (average), MIN (smallest), MAX (largest).`,
  'DISTINCT': `DISTINCT removes repeated rows from the result.

    SELECT DISTINCT cidade FROM clientes;`,
  'MAX': `MAX(column) returns the largest value; MIN(column), the smallest.

    SELECT MAX(preco) FROM produtos;`,
  'GROUP BY': `GROUP BY puts together the rows that have the same value in a column
  and lets you calculate something for each group.

    SELECT cidade, COUNT(*) FROM clientes GROUP BY cidade;
    SELECT vendedor, SUM(valor) FROM vendas GROUP BY vendedor;`,
  'HAVING': `HAVING is the WHERE of groups. WHERE filters rows BEFORE
  grouping; HAVING filters the groups AFTER.

    SELECT cidade, COUNT(*) FROM clientes
    GROUP BY cidade HAVING COUNT(*) >= 3;`,
  'JOIN': `JOIN combines two tables using a column they have in common.

    SELECT a.coluna, b.coluna
    FROM tabela_a a
    JOIN tabela_b b ON a.chave = b.chave;

  The letters a and b are aliases, so you don't write the full name.`,
  'LEFT JOIN': `A normal JOIN only shows rows that found a match in both tables.
  LEFT JOIN shows ALL the rows of the left table; when there is
  no match, the right-side columns come out as NULL.

    SELECT a.x, b.y FROM a LEFT JOIN b ON a.chave = b.chave;`,
  'Subconsulta': `A subquery is a SELECT inside another one, in parentheses.
  The inner one runs first and the outer one uses its result.

    SELECT * FROM produtos
    WHERE preco = (SELECT MAX(preco) FROM produtos);

    SELECT * FROM clientes
    WHERE id IN (SELECT cliente_id FROM pedidos);`,
  'Tudo junto': `Put together everything you've learned. Use several conditions with AND
  and check the DOSSIÊ (the PISTAS command) to see what to filter.`,
  'Aspas dentro de texto': `How do you write a single quote INSIDE an SQL text?
  Double it: two quotes in a row ('') become one quote in the text.

    SELECT * FROM produtos WHERE nome = 'Fone à prova d''água';
    SELECT * FROM tabela WHERE coluna LIKE '%''%';   -- has a quote

  Remember this: the quote is the character that "closes" a text. It is the one
  that opens the door to SQL injection.`,
  'Formulário': `When you type into a form, the server PASTES what you typed
  into an SQL query. On the vulnerable site it looks like this:

    "SELECT ... WHERE login = '" + login + "' AND senha = '" + senha + "'"

  If you type  ana  the query becomes:  WHERE login = 'ana' AND ...
  If you type a quote, it CLOSES the text too early.
  From there on, what you type becomes CODE, not data.

  To fill in the form, type FORM.`,
  'Injeção: OR': `A true OR makes the WHERE accept every row.

    WHERE login = '' OR '1'='1' AND senha = '...'

  '1'='1' is always true. Notice that the quotes in your text
  "match" the quotes the server already put there.`,
  'Injeção: comentário': `In SQL, -- starts a comment: everything after it is ignored.

    WHERE login = 'admin'--' AND senha = 'qualquer'

  The password part became a comment. All that's left: WHERE login = 'admin'.`,
  'UNION': `UNION stacks the results of two SELECTs, one under the other.
  Rule: both must have the SAME number of columns.

    SELECT nome FROM produtos
    UNION
    SELECT login FROM usuarios;

  UNION removes duplicates. UNION ALL keeps everything.`,
  'Injeção: UNION': `If the search field is vulnerable, you can hang a UNION
  on the site's query and bring back data from ANOTHER table:

    ' UNION SELECT 1, 2 --

  First find out how many columns the original query has
  (increase 1, 2, 3... until the error stops). The -- at the end
  wipes out the rest of the original query.`,
  'Catálogo do banco': `Every database has tables that describe its own tables.

    SQLite:            SELECT name, type FROM sqlite_master;
    MySQL/PostgreSQL:  SELECT table_name FROM information_schema.tables;

  An attacker uses this to find out what there is to steal.`,
  'Consulta parametrizada': `The real fix: the code sends the query with
  blanks (?) and the values SEPARATELY. The database never mixes the two.

    sql = "SELECT * FROM usuarios WHERE login = ? AND senha = ?"
    banco.executar(sql, [login, senha])

  Any quote the user types is just a character in the text.
  (In Java: PreparedStatement. In PHP: PDO with prepare.
   In Python: cursor.execute(sql, (login, senha)).)`,
  'Segurança': `Layered defense against injection and leaks:
    1. Parameterized queries (always).
    2. Passwords stored with a slow hash and salt (bcrypt, Argon2).
    3. The DB user the site uses can do only the bare minimum.
    4. Never show the database error message to the visitor.
    5. Logs and alerts for strange input.`,
};

window.SQLGAME_CONCEITOS_EN = {
  'Tabelas': 'Tables',
  'Modelo ER': 'ER model',
  'Chave primária': 'Primary key',
  'Cardinalidade': 'Cardinality',
  'Chave estrangeira': 'Foreign key',
  'Relação N:N': 'N:N relationship',
  'DDL': 'DDL',
  'CREATE TABLE': 'CREATE TABLE',
  'ALTER TABLE': 'ALTER TABLE',
  'Normalização': 'Normalization',
  'Formas normais': 'Normal forms',
  'DML': 'DML',
  'UPDATE e DELETE': 'UPDATE and DELETE',
  'EXCEPT e INTERSECT': 'EXCEPT and INTERSECT',
  'Transações': 'Transactions',
  'Concorrência': 'Concurrency',
  'UPDATE atômico': 'Atomic UPDATE',
  'Isolamento': 'Isolation',
  'Restrições': 'Constraints',
  'Triggers': 'Triggers',
  'Views': 'Views',
  'GRANT e REVOKE': 'GRANT and REVOKE',
  'Índices': 'Indexes',
  'Funções de janela': 'Window functions',
  'Consulta recursiva': 'Recursive query',
  'Funções': 'Functions',
  'Procedimentos': 'Procedures',
  'OLAP': 'OLAP',
  'SELECT *': 'SELECT *',
  'SELECT colunas': 'SELECT columns',
  'LIMIT': 'LIMIT',
  'WHERE': 'WHERE',
  'WHERE com número': 'WHERE with numbers',
  'AND': 'AND',
  'IN': 'IN',
  'LIKE': 'LIKE',
  'IS NULL': 'IS NULL',
  'ORDER BY': 'ORDER BY',
  'COUNT': 'COUNT',
  'SUM': 'SUM',
  'DISTINCT': 'DISTINCT',
  'MAX': 'MAX',
  'GROUP BY': 'GROUP BY',
  'HAVING': 'HAVING',
  'JOIN': 'JOIN',
  'LEFT JOIN': 'LEFT JOIN',
  'Subconsulta': 'Subquery',
  'Tudo junto': 'Putting it together',
  'Aspas dentro de texto': 'Quotes inside text',
  'Formulário': 'Form',
  'Injeção: OR': 'Injection: OR',
  'Injeção: comentário': 'Injection: comment',
  'UNION': 'UNION',
  'Injeção: UNION': 'Injection: UNION',
  'Catálogo do banco': 'Database catalog',
  'Consulta parametrizada': 'Parameterized query',
  'Segurança': 'Security',
  // labels used in the case chips (assuntos) that are not guide keys
  'SELECT': 'SELECT',
  'COUNT / SUM': 'COUNT / SUM',
  'Subconsultas': 'Subqueries',
  'EXCEPT / INTERSECT': 'EXCEPT / INTERSECT',
  'INSERT / UPDATE / DELETE': 'INSERT / UPDATE / DELETE',
  'DROP': 'DROP',
  'Normalização (1FN, 2FN, 3FN)': 'Normalization (1NF, 2NF, 3NF)',
  'GRANT / REVOKE': 'GRANT / REVOKE',
  'Consultas recursivas': 'Recursive queries',
  'Funções e procedimentos': 'Functions and procedures',
  'Aspas em texto': 'Quotes in text',
  'Injeção de SQL': 'SQL injection',
  'OR / comentário': 'OR / comment',
  'Hash de senha': 'Password hashing',
  'Menor privilégio': 'Least privilege',
};
