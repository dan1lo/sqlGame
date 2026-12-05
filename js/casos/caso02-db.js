// Banco de dados do Caso 02 — "Sexta-feira 13 no Banco XCorp".
// Tudo aqui é fictício. Se mudar os dados, rode `node tests/run-tests.mjs`
// para conferir que as respostas das missões continuam batendo.
window.SQLGAME_CASOS = window.SQLGAME_CASOS || {};
window.SQLGAME_CASOS['02'] = Object.assign(window.SQLGAME_CASOS['02'] || {}, { seed: `
CREATE TABLE clientes (
  id INTEGER PRIMARY KEY,
  nome TEXT,
  cidade TEXT,
  email TEXT,
  conta TEXT,
  saldo REAL,
  cliente_desde TEXT
);
INSERT INTO clientes VALUES
 (1,'Ana Beatriz Lima','Recife','ana.lima@mail.com','1023-4',15200.50,'2019-03-12'),
 (2,'Bruno Carvalho','São Paulo','bruno.c@mail.com','1188-0',48300.00,'2018-07-01'),
 (3,'Camila Rocha','Salvador','camila.rocha@mail.com','2034-7',9100.75,'2021-01-20'),
 (4,'Daniel Souza','Curitiba','dsouza@mail.com','2290-1',120500.00,'2015-11-05'),
 (5,'Eduarda Nunes','Recife','duda.nunes@mail.com','3051-3',3400.00,'2023-06-14'),
 (6,'Fernando Alves','Belo Horizonte','f.alves@mail.com','3317-6',67800.20,'2017-02-28'),
 (7,'Gabriela Martins','Porto Alegre','gabi.m@mail.com','4002-8',22150.00,'2020-09-09'),
 (8,'Diego Farias','Recife','diegof@mail.com','4410-9',20750.00,'2022-04-03'),
 (9,'Helena Costa','Fortaleza','helena.costa@mail.com','5120-2',88900.00,'2016-08-17'),
 (10,'Igor Batista','Manaus','igor.b@mail.com','5530-5',4300.40,'2024-01-10'),
 (11,'Juliana Prado','Florianópolis','ju.prado@mail.com','7781-2',49200.00,'2026-10-29'),
 (12,'Kleber Moura','Recife','kleber.m@mail.com','6021-9',31000.00,'2019-12-01'),
 (13,'Larissa Freitas','São Paulo','lari.freitas@mail.com','6340-1',157000.00,'2014-05-22'),
 (14,'Marcos Vieira','Brasília','m.vieira@mail.com','6789-3',12600.00,'2020-03-03'),
 (15,'Natália Ramos','Natal','nat.ramos@mail.com','7012-6',54300.90,'2018-10-30'),
 (16,'Otávio Mendes','Recife','otavio.m@mail.com','8123-0',7200.00,'2022-07-07'),
 (17,'Paula Teixeira','João Pessoa','paula.t@mail.com','8456-4',99000.00,'2017-04-19'),
 (18,'Rafael Gomes','Rio de Janeiro','rafa.gomes@mail.com','8890-7',41250.00,'2021-11-11'),
 (19,'Sofia Cardoso','Recife','sofia.c@mail.com','9011-5',260000.00,'2013-01-15'),
 (20,'Tiago Barros','Goiânia','tiago.b@mail.com','9204-8',18700.00,'2023-02-02');

CREATE TABLE funcionarios (
  id INTEGER PRIMARY KEY,
  nome TEXT,
  cargo TEXT,
  setor TEXT,
  usuario TEXT,
  ativo INTEGER,
  admissao TEXT,
  desligamento TEXT
);
INSERT INTO funcionarios VALUES
 (1,'Marta Queiroz','Diretora de TI','TI','mqueiroz',1,'2012-02-01',NULL),
 (2,'Roberto Santos','Analista de Sistemas','TI','rsantos',0,'2016-05-10','2026-09-30'),
 (3,'Carla Menezes','Analista de Segurança','TI','cmenezes',1,'2019-08-12',NULL),
 (4,'Diego Farias','Técnico de Suporte','TI','dfarias',1,'2022-03-21',NULL),
 (5,'Patrícia Lopes','Gerente de Agência','Atendimento','plopes',1,'2014-01-06',NULL),
 (6,'Henrique Duarte','Caixa','Atendimento','hduarte',1,'2020-10-01',NULL),
 (7,'Vanessa Pires','Analista Financeira','Financeiro','vpires',1,'2018-06-18',NULL),
 (8,'Jorge Amaral','Contador','Financeiro','jamaral',0,'2010-03-15','2025-12-20'),
 (9,'Renata Siqueira','Advogada','Jurídico','rsiqueira',1,'2021-04-05',NULL),
 (10,'Thiago Lins','Estagiário','TI','tlins',1,'2026-08-01',NULL);

CREATE TABLE acessos (
  id INTEGER PRIMARY KEY,
  usuario TEXT,
  ip TEXT,
  data TEXT,
  hora TEXT,
  acao TEXT,
  sucesso INTEGER,
  dispositivo TEXT
);
INSERT INTO acessos VALUES
 (1,'mqueiroz','10.0.0.11','2026-11-11','08:02','LOGIN',1,'Windows / Chrome'),
 (2,'plopes','10.0.0.31','2026-11-11','08:15','LOGIN',1,'Windows / Edge'),
 (3,'hduarte','10.0.0.32','2026-11-11','08:20','LOGIN',0,'Windows / Edge'),
 (4,'hduarte','10.0.0.32','2026-11-11','08:21','LOGIN',1,'Windows / Edge'),
 (5,'cmenezes','10.0.0.12','2026-11-11','08:40','LOGIN',1,'macOS / Safari'),
 (6,'vpires','10.0.0.41','2026-11-11','09:05','LOGIN',1,'Windows / Chrome'),
 (7,'dfarias','10.0.0.23','2026-11-11','09:10','LOGIN',1,'Windows / Chrome'),
 (8,'tlins','10.0.0.24','2026-11-11','09:30','LOGIN',1,'Windows / Chrome'),
 (9,'cmenezes','10.0.0.12','2026-11-11','10:12','CONSULTA funcionarios',1,'macOS / Safari'),
 (10,'vpires','10.0.0.41','2026-11-11','11:00','RELATORIO transferencias',1,'Windows / Chrome'),
 (11,'rsiqueira','10.0.0.51','2026-11-11','13:45','LOGIN',1,'Windows / Chrome'),
 (12,'mqueiroz','10.0.0.11','2026-11-11','18:01','LOGOUT',1,'Windows / Chrome'),
 (13,'mqueiroz','10.0.0.11','2026-11-12','08:05','LOGIN',1,'Windows / Chrome'),
 (14,'plopes','10.0.0.31','2026-11-12','08:10','LOGIN',1,'Windows / Edge'),
 (15,'dfarias','10.0.0.23','2026-11-12','09:02','LOGIN',1,'Windows / Chrome'),
 (16,'tlins','10.0.0.24','2026-11-12','09:25','LOGIN',0,'Windows / Chrome'),
 (17,'tlins','10.0.0.24','2026-11-12','09:26','LOGIN',0,'Windows / Chrome'),
 (18,'tlins','10.0.0.24','2026-11-12','09:28','LOGIN',1,'Windows / Chrome'),
 (19,'cmenezes','10.0.0.12','2026-11-12','14:30','BLOQUEAR USUARIO jamaral',1,'macOS / Safari'),
 (20,'vpires','10.0.0.41','2026-11-12','16:40','RELATORIO transferencias',1,'Windows / Chrome'),
 (21,'dfarias','10.0.0.23','2026-11-12','23:58','ALTERAR SENHA rsantos',1,'Windows / Chrome'),
 (22,'dfarias','10.0.0.23','2026-11-12','23:59','LOGOUT',1,'Windows / Chrome'),
 (23,'admin','45.83.91.20','2026-11-13','02:51','LOGIN',0,'Linux / Firefox'),
 (24,'admin','45.83.91.20','2026-11-13','02:51','LOGIN',0,'Linux / Firefox'),
 (25,'root','45.83.91.20','2026-11-13','02:52','LOGIN',0,'Linux / Firefox'),
 (26,'root','45.83.91.20','2026-11-13','02:52','LOGIN',0,'Linux / Firefox'),
 (27,'mqueiroz','45.83.91.20','2026-11-13','02:53','LOGIN',0,'Linux / Firefox'),
 (28,'rsantos','45.83.91.20','2026-11-13','02:55','LOGIN',1,'Linux / Firefox'),
 (29,'rsantos','45.83.91.20','2026-11-13','02:57','CONSULTA clientes',1,'Linux / Firefox'),
 (30,'rsantos','45.83.91.20','2026-11-13','02:59','UPLOAD sangria.py',1,'Linux / Firefox'),
 (31,'rsantos','177.43.12.9','2026-11-13','03:01','EXECUTAR sangria.py',1,'Linux / Firefox'),
 (32,'rsantos','45.83.91.20','2026-11-13','03:02','CONSULTA transferencias',1,'Linux / Firefox'),
 (33,'rsantos','45.83.91.20','2026-11-13','03:41','APAGAR LOGS',0,'Linux / Firefox'),
 (34,'rsantos','45.83.91.20','2026-11-13','03:42','LOGOUT',1,'Linux / Firefox'),
 (35,'cmenezes','10.0.0.12','2026-11-13','07:58','LOGIN',1,'macOS / Safari'),
 (36,'cmenezes','10.0.0.12','2026-11-13','08:03','CONSULTA acessos',1,'macOS / Safari'),
 (37,'dfarias','10.0.0.23','2026-11-13','08:30','LOGIN',1,'Windows / Chrome'),
 (38,'dfarias','10.0.0.23','2026-11-13','08:31','APAGAR LOGS',0,'Windows / Chrome');

CREATE TABLE ips (
  ip TEXT PRIMARY KEY,
  cidade TEXT,
  pais TEXT,
  provedor TEXT,
  tipo TEXT
);
INSERT INTO ips VALUES
 ('10.0.0.11','Recife','Brasil','Rede interna XCorp','interno'),
 ('10.0.0.12','Recife','Brasil','Rede interna XCorp','interno'),
 ('10.0.0.23','Recife','Brasil','Rede interna XCorp','interno'),
 ('10.0.0.24','Recife','Brasil','Rede interna XCorp','interno'),
 ('10.0.0.31','Recife','Brasil','Rede interna XCorp','interno'),
 ('10.0.0.32','Recife','Brasil','Rede interna XCorp','interno'),
 ('10.0.0.41','Recife','Brasil','Rede interna XCorp','interno'),
 ('10.0.0.51','Recife','Brasil','Rede interna XCorp','interno'),
 ('45.83.91.20','Amsterdã','Holanda','NordShield VPN','vpn'),
 ('177.43.12.9','Florianópolis','Brasil','Ilha Net Telecom','residencial');

CREATE TABLE transferencias (
  id INTEGER PRIMARY KEY,
  conta_origem TEXT,
  conta_destino TEXT,
  valor REAL,
  data TEXT,
  hora TEXT,
  descricao TEXT
);
INSERT INTO transferencias VALUES
 (1,'1023-4','3051-3',250.00,'2026-11-10','14:02','Aluguel'),
 (2,'2290-1','6789-3',1200.00,'2026-11-10','16:30','Pagamento de serviço'),
 (3,'6340-1','1188-0',5000.00,'2026-11-11','10:15','Empréstimo'),
 (4,'3317-6','4002-8',89.90,'2026-11-11','12:00','Pizza'),
 (5,'9011-5','8456-4',3000.00,'2026-11-11','15:40','Presente'),
 (6,'5120-2','2034-7',450.00,'2026-11-12','09:20','Conta de luz'),
 (7,'8890-7','9204-8',700.00,'2026-11-12','11:11','Show'),
 (8,'4410-9','7781-2',50.00,'2026-11-12','22:10','teste'),
 (9,'9011-5','7781-2',9800.00,'2026-11-13','03:03',NULL),
 (10,'6340-1','4410-9',9500.00,'2026-11-13','03:05',NULL),
 (11,'2290-1','9932-0',9900.00,'2026-11-13','03:08',NULL),
 (12,'8456-4','7781-2',9700.00,'2026-11-13','03:11',NULL),
 (13,'5120-2','9932-0',9600.00,'2026-11-13','03:14',NULL),
 (14,'3317-6','4410-9',9400.00,'2026-11-13','03:17',NULL),
 (15,'1188-0','7781-2',9850.00,'2026-11-13','03:20',NULL),
 (16,'7012-6','9932-0',9750.00,'2026-11-13','03:24',NULL),
 (17,'6021-9','7781-2',9300.00,'2026-11-13','03:28',NULL),
 (18,'8890-7','9932-0',9650.00,'2026-11-13','03:31',NULL),
 (19,'6340-1','9932-0',9990.00,'2026-11-13','03:35',NULL),
 (20,'9011-5','7781-2',9900.00,'2026-11-13','03:38',NULL);

CREATE TABLE suspeitos (
  id INTEGER PRIMARY KEY,
  apelido TEXT,
  nome TEXT,
  cidade TEXT,
  sistema TEXT,
  linguagem TEXT,
  especialidade TEXT,
  idade INTEGER
);
INSERT INTO suspeitos VALUES
 (1,'Byte Fantasma','Lívia Torres','Florianópolis','Linux','Python','invasão bancária',27),
 (2,'Kraken','Mateus Bezerra','Florianópolis','Windows','Python','phishing',31),
 (3,'Root Rosa','Bianca Goulart','Florianópolis','Linux','Go','ransomware',24),
 (4,'Sombra','Caio Fontes','Recife','Linux','Python','invasão bancária',35),
 (5,'Dr. Pixel','Rodrigo Leal','São Paulo','macOS','JavaScript','golpes em redes sociais',29),
 (6,'Lagartixa','Pedro Henrique Sá','Porto Alegre','Linux','C','malware',41),
 (7,'Nébula','Yasmin Oliveira','Curitiba','Linux','Python','roubo de dados',22),
 (8,'Corvo','André Pacheco','Manaus','Windows','PHP','fraude em boletos',38),
 (9,'Maré Alta','Sérgio Nogueira','Florianópolis','macOS','Python','fraude em boletos',45),
 (10,'Zumbi','Lucas Rezende','Amsterdã','Linux','Python','invasão bancária',33);

-- Capítulo 7: o que o script mudou no banco.
-- backup_clientes = como os saldos estavam em 12/11/2026 às 23h (antes do ataque).
CREATE TABLE backup_clientes (
  id INTEGER PRIMARY KEY,
  nome TEXT,
  cidade TEXT,
  email TEXT,
  conta TEXT,
  saldo REAL,
  cliente_desde TEXT
);
INSERT INTO backup_clientes SELECT * FROM clientes;
UPDATE backup_clientes SET saldo = saldo + 19700 WHERE conta = '9011-5';
UPDATE backup_clientes SET saldo = saldo + 19490 WHERE conta = '6340-1';
UPDATE backup_clientes SET saldo = saldo + 9900 WHERE conta = '2290-1';
UPDATE backup_clientes SET saldo = saldo + 9700 WHERE conta = '8456-4';
UPDATE backup_clientes SET saldo = saldo + 9600 WHERE conta = '5120-2';
UPDATE backup_clientes SET saldo = saldo + 9400 WHERE conta = '3317-6';
UPDATE backup_clientes SET saldo = saldo + 9850 WHERE conta = '1188-0';
UPDATE backup_clientes SET saldo = saldo + 9750 WHERE conta = '7012-6';
UPDATE backup_clientes SET saldo = saldo + 9300 WHERE conta = '6021-9';
UPDATE backup_clientes SET saldo = saldo + 9650 WHERE conta = '8890-7';
UPDATE backup_clientes SET saldo = saldo - 48550 WHERE conta = '7781-2';
UPDATE backup_clientes SET saldo = saldo - 18900 WHERE conta = '4410-9';

-- log_sql = comandos de modificação gravados pelo banco (resultado OK ou NEGADO).
CREATE TABLE log_sql (
  id INTEGER PRIMARY KEY,
  data TEXT,
  hora TEXT,
  usuario TEXT,
  comando TEXT,
  resultado TEXT
);
INSERT INTO log_sql VALUES
 (1,'2026-11-12','23:58','dfarias','UPDATE senhas_sistema SET senha = ''********'' WHERE usuario = ''rsantos''','OK'),
 (2,'2026-11-13','03:03','rsantos','INSERT INTO transferencias VALUES (9, ''9011-5'', ''7781-2'', 9800, ''2026-11-13'', ''03:03'', NULL)','OK'),
 (3,'2026-11-13','03:03','rsantos','UPDATE clientes SET saldo = saldo - 9800 WHERE conta = ''9011-5''','OK'),
 (4,'2026-11-13','03:05','rsantos','INSERT INTO transferencias VALUES (10, ''6340-1'', ''4410-9'', 9500, ''2026-11-13'', ''03:05'', NULL)','OK'),
 (5,'2026-11-13','03:05','rsantos','UPDATE clientes SET saldo = saldo - 9500 WHERE conta = ''6340-1''','OK'),
 (6,'2026-11-13','03:08','rsantos','INSERT INTO transferencias VALUES (11, ''2290-1'', ''9932-0'', 9900, ''2026-11-13'', ''03:08'', NULL)','OK'),
 (7,'2026-11-13','03:08','rsantos','UPDATE clientes SET saldo = saldo - 9900 WHERE conta = ''2290-1''','OK'),
 (8,'2026-11-13','03:11','rsantos','INSERT INTO transferencias VALUES (12, ''8456-4'', ''7781-2'', 9700, ''2026-11-13'', ''03:11'', NULL)','OK'),
 (9,'2026-11-13','03:11','rsantos','UPDATE clientes SET saldo = saldo - 9700 WHERE conta = ''8456-4''','OK'),
 (10,'2026-11-13','03:14','rsantos','INSERT INTO transferencias VALUES (13, ''5120-2'', ''9932-0'', 9600, ''2026-11-13'', ''03:14'', NULL)','OK'),
 (11,'2026-11-13','03:14','rsantos','UPDATE clientes SET saldo = saldo - 9600 WHERE conta = ''5120-2''','OK'),
 (12,'2026-11-13','03:17','rsantos','INSERT INTO transferencias VALUES (14, ''3317-6'', ''4410-9'', 9400, ''2026-11-13'', ''03:17'', NULL)','OK'),
 (13,'2026-11-13','03:17','rsantos','UPDATE clientes SET saldo = saldo - 9400 WHERE conta = ''3317-6''','OK'),
 (14,'2026-11-13','03:20','rsantos','INSERT INTO transferencias VALUES (15, ''1188-0'', ''7781-2'', 9850, ''2026-11-13'', ''03:20'', NULL)','OK'),
 (15,'2026-11-13','03:20','rsantos','UPDATE clientes SET saldo = saldo - 9850 WHERE conta = ''1188-0''','OK'),
 (16,'2026-11-13','03:24','rsantos','INSERT INTO transferencias VALUES (16, ''7012-6'', ''9932-0'', 9750, ''2026-11-13'', ''03:24'', NULL)','OK'),
 (17,'2026-11-13','03:24','rsantos','UPDATE clientes SET saldo = saldo - 9750 WHERE conta = ''7012-6''','OK'),
 (18,'2026-11-13','03:28','rsantos','INSERT INTO transferencias VALUES (17, ''6021-9'', ''7781-2'', 9300, ''2026-11-13'', ''03:28'', NULL)','OK'),
 (19,'2026-11-13','03:28','rsantos','UPDATE clientes SET saldo = saldo - 9300 WHERE conta = ''6021-9''','OK'),
 (20,'2026-11-13','03:31','rsantos','INSERT INTO transferencias VALUES (18, ''8890-7'', ''9932-0'', 9650, ''2026-11-13'', ''03:31'', NULL)','OK'),
 (21,'2026-11-13','03:31','rsantos','UPDATE clientes SET saldo = saldo - 9650 WHERE conta = ''8890-7''','OK'),
 (22,'2026-11-13','03:35','rsantos','INSERT INTO transferencias VALUES (19, ''6340-1'', ''9932-0'', 9990, ''2026-11-13'', ''03:35'', NULL)','OK'),
 (23,'2026-11-13','03:35','rsantos','UPDATE clientes SET saldo = saldo - 9990 WHERE conta = ''6340-1''','OK'),
 (24,'2026-11-13','03:38','rsantos','INSERT INTO transferencias VALUES (20, ''9011-5'', ''7781-2'', 9900, ''2026-11-13'', ''03:38'', NULL)','OK'),
 (25,'2026-11-13','03:38','rsantos','UPDATE clientes SET saldo = saldo - 9900 WHERE conta = ''9011-5''','OK'),
 (26,'2026-11-13','03:40','rsantos','UPDATE clientes SET saldo = saldo + 48550 WHERE conta = ''7781-2''','OK'),
 (27,'2026-11-13','03:40','rsantos','UPDATE clientes SET saldo = saldo + 18900 WHERE conta = ''4410-9''','OK'),
 (28,'2026-11-13','03:41','rsantos','DELETE FROM acessos','NEGADO'),
 (29,'2026-11-13','08:31','dfarias','DELETE FROM acessos WHERE usuario IN (''rsantos'', ''dfarias'')','NEGADO');
` });
