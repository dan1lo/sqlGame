// Banco de dados do Caso 01 — "Operação Borracha" (Detran do Vale do Mandacaru).
// Contém o estado ATUAL (já adulterado) e um backup de 20/09/2026 às 18h.
// A coluna veiculos.isento é criada com ALTER TABLE de propósito: assim a
// definição guardada em sqlite_master mostra a coluna "pendurada" no fim.
// Tudo fictício. Depois de mexer, rode `node tests/run-tests.mjs`.
window.SQLGAME_CASOS = window.SQLGAME_CASOS || {};
window.SQLGAME_CASOS['01'] = Object.assign(window.SQLGAME_CASOS['01'] || {}, { seed: `
CREATE TABLE pessoas (
  id INTEGER PRIMARY KEY,
  nome TEXT,
  cidade TEXT
);
INSERT INTO pessoas VALUES
 (1,'Maria das Dores Lima','Petrolina'),
 (2,'João Batista Rocha','Petrolina'),
 (3,'Fernanda Alencar','Caruaru'),
 (4,'Paulo Henrique Dias','Caruaru'),
 (5,'Ana Cláudia Ramos','Petrolina'),
 (6,'Sérgio Bezerra','Caruaru'),
 (7,'Rita de Cássia Moura','Caruaru'),
 (8,'Gustavo Lins','Garanhuns'),
 (9,'Edvaldo Cavalcanti','Petrolina'),
 (10,'Priscila Andrade','Garanhuns'),
 (11,'Tânia Brito','Caruaru'),
 (12,'José Ferreira Neto','Petrolina'),
 (13,'Leonardo Sá','Garanhuns'),
 (14,'Beatriz Monteiro','Garanhuns'),
 (15,'Cícero Galvão','Arcoverde'),
 (16,'Helena Cavalcanti','Caruaru'),
 (17,'Ivo Tenório','Caruaru'),
 (18,'Luciana Mota','Serra Talhada'),
 (19,'Mônica Freire','Garanhuns'),
 (20,'Raimundo Nonato Silva','Salgueiro'),
 (21,'Vera Lúcia Campos','Arcoverde'),
 (22,'Wagner Pires','Petrolina'),
 (23,'Yara Bezerra','Caruaru'),
 (24,'Rogério Paiva','Recife'),
 (31,'Marcos Antônio Silva','Caruaru');

CREATE TABLE veiculos (
  id INTEGER PRIMARY KEY,
  placa TEXT UNIQUE,
  modelo TEXT,
  cor TEXT,
  ano INTEGER,
  pessoa_id INTEGER REFERENCES pessoas(id)
);
INSERT INTO veiculos VALUES
 (1,'ABC1D23','Gol','branco',2015,2),
 (2,'BRA2E19','Uno','prata',2012,2),
 (3,'CDE3F45','Corolla','preto',2022,3),
 (4,'FGH4I56','Saveiro','branco',2018,9),
 (5,'JKL5M67','Hilux','prata',2020,9),
 (6,'NOP6Q78','Kwid','vermelho',2023,9),
 (7,'QRT4E21','Onix','prata',2021,31),
 (8,'STU7V89','Civic','cinza',2019,4),
 (9,'WXY8Z90','Fiesta','azul',2014,6),
 (10,'AAA1B11','Renegade','preto',2021,8),
 (11,'KLM7B33','HB20','branco',2020,15),
 (12,'MNO2P22','Argo','vermelho',2022,10),
 (13,'PQR3S33','Ka','branco',2016,11),
 (14,'PXD2C90','Strada','vermelho',2019,20),
 (15,'TUV4W44','Compass','cinza',2023,13),
 (16,'XYZ5A55','Mobi','branco',2021,17);
ALTER TABLE veiculos ADD COLUMN isento INTEGER DEFAULT 0;
UPDATE veiculos SET isento = 1 WHERE placa IN ('QRT4E21', 'KLM7B33', 'PXD2C90');

CREATE TABLE backup_veiculos (
  id INTEGER PRIMARY KEY,
  placa TEXT UNIQUE,
  modelo TEXT,
  cor TEXT,
  ano INTEGER,
  pessoa_id INTEGER REFERENCES pessoas(id)
);
INSERT INTO backup_veiculos SELECT id, placa, modelo, cor, ano, pessoa_id FROM veiculos;
UPDATE backup_veiculos SET pessoa_id = 24 WHERE id = 7;

CREATE TABLE backup_multas (
  id INTEGER PRIMARY KEY,
  veiculo_id INTEGER REFERENCES veiculos(id),
  data TEXT,
  cidade TEXT,
  infracao TEXT,
  valor REAL,
  status TEXT
);
INSERT INTO backup_multas VALUES
 (1,1,'2026-06-03','Petrolina','estacionamento irregular',195.23,'paga'),
 (2,3,'2026-06-07','Caruaru','excesso de velocidade',130.16,'paga'),
 (3,7,'2026-06-10','Petrolina','sem cinto',195.23,'paga'),
 (4,8,'2026-06-15','Caruaru','avanço de sinal',293.47,'aberta'),
 (5,7,'2026-06-22','Recife','excesso de velocidade',195.23,'aberta'),
 (6,12,'2026-06-28','Garanhuns','celular ao volante',293.47,'paga'),
 (7,4,'2026-07-02','Petrolina','excesso de velocidade',130.16,'aberta'),
 (8,9,'2026-07-05','Caruaru','estacionamento irregular',195.23,'paga'),
 (9,7,'2026-07-09','Recife','avanço de sinal',293.47,'aberta'),
 (10,15,'2026-07-14','Garanhuns','excesso de velocidade',130.16,'aberta'),
 (11,11,'2026-07-18','Recife','celular ao volante',293.47,'aberta'),
 (12,2,'2026-07-21','Petrolina','sem cinto',195.23,'paga'),
 (13,13,'2026-07-25','Caruaru','excesso de velocidade',130.16,'paga'),
 (14,7,'2026-08-01','Recife','excesso de velocidade',195.23,'aberta'),
 (15,5,'2026-08-04','Petrolina','avanço de sinal',293.47,'paga'),
 (16,10,'2026-08-08','Garanhuns','estacionamento irregular',195.23,'aberta'),
 (17,11,'2026-08-12','Recife','avanço de sinal',293.47,'aberta'),
 (18,16,'2026-08-15','Caruaru','sem cinto',195.23,'paga'),
 (19,14,'2026-08-19','Recife','excesso de velocidade',130.16,'aberta'),
 (20,7,'2026-08-23','Recife','celular ao volante',293.47,'aberta'),
 (21,6,'2026-08-27','Petrolina','excesso de velocidade',130.16,'aberta'),
 (22,3,'2026-09-02','Caruaru','estacionamento irregular',195.23,'aberta'),
 (23,11,'2026-09-05','Recife','excesso de velocidade',195.23,'aberta'),
 (24,1,'2026-09-07','Petrolina','avanço de sinal',293.47,'aberta'),
 (25,12,'2026-09-09','Garanhuns','sem cinto',195.23,'paga'),
 (26,7,'2026-09-12','Recife','avanço de sinal',293.47,'aberta'),
 (27,9,'2026-09-14','Caruaru','excesso de velocidade',130.16,'paga'),
 (28,14,'2026-09-16','Recife','celular ao volante',293.47,'aberta'),
 (29,8,'2026-09-18','Caruaru','sem cinto',195.23,'aberta'),
 (30,15,'2026-09-19','Garanhuns','excesso de velocidade',130.16,'paga');

CREATE TABLE multas (
  id INTEGER PRIMARY KEY,
  veiculo_id INTEGER REFERENCES veiculos(id),
  data TEXT,
  cidade TEXT,
  infracao TEXT,
  valor REAL,
  status TEXT
);
INSERT INTO multas SELECT * FROM backup_multas
  WHERE NOT (status = 'aberta' AND veiculo_id IN (7, 11, 14));
INSERT INTO multas VALUES
 (31,7,'2026-09-21','Recife','excesso de velocidade',195.23,'paga'),
 (32,4,'2026-09-21','Petrolina','estacionamento irregular',195.23,'aberta'),
 (33,11,'2026-09-22','Recife','avanço de sinal',293.47,'paga'),
 (34,16,'2026-09-23','Caruaru','celular ao volante',293.47,'aberta');

CREATE TABLE transferencias (
  id INTEGER PRIMARY KEY,
  veiculo_id INTEGER REFERENCES veiculos(id),
  pessoa_origem_id INTEGER REFERENCES pessoas(id),
  pessoa_destino_id INTEGER REFERENCES pessoas(id),
  data TEXT
);
INSERT INTO transferencias VALUES
 (1,7,5,12,'2023-02-10'),
 (2,3,7,3,'2022-09-09'),
 (3,7,12,18,'2024-06-01'),
 (4,10,14,8,'2024-01-20'),
 (5,12,19,10,'2025-05-05'),
 (6,11,21,15,'2025-11-30'),
 (7,7,18,24,'2026-03-15');

CREATE TABLE funcionarios (
  id INTEGER PRIMARY KEY,
  nome TEXT,
  usuario TEXT,
  cargo TEXT,
  setor TEXT
);
INSERT INTO funcionarios VALUES
 (1,'Wellington Paiva','wpaiva','Analista de Sistemas','TI'),
 (2,'Cristina Barros','cbarros','Agente de Trânsito','Fiscalização'),
 (3,'Otávio Lacerda','olacerda','Agente de Trânsito','Fiscalização'),
 (4,'Samara Queiroz','squeiroz','Atendente','Atendimento'),
 (5,'Fábio Moura','fmoura','Gerente de TI','TI');

CREATE TABLE log_comandos (
  id INTEGER PRIMARY KEY,
  data TEXT,
  hora TEXT,
  usuario TEXT,
  comando TEXT
);
INSERT INTO log_comandos VALUES
 (1,'2026-09-18','09:12','cbarros','INSERT INTO multas VALUES (29, 8, ''2026-09-18'', ''Caruaru'', ''sem cinto'', 195.23, ''aberta'')'),
 (2,'2026-09-19','10:40','olacerda','INSERT INTO multas VALUES (30, 15, ''2026-09-19'', ''Garanhuns'', ''excesso de velocidade'', 130.16, ''aberta'')'),
 (3,'2026-09-19','15:02','sistema','CALL quitar_multa(30)'),
 (4,'2026-09-20','14:25','squeiroz','UPDATE pessoas SET cidade = ''Caruaru'' WHERE id = 16'),
 (5,'2026-09-20','23:31','wpaiva','ALTER TABLE veiculos ADD COLUMN isento INTEGER DEFAULT 0'),
 (6,'2026-09-20','23:33','wpaiva','UPDATE veiculos SET isento = 1 WHERE placa IN (''QRT4E21'', ''KLM7B33'', ''PXD2C90'')'),
 (7,'2026-09-20','23:36','wpaiva','DELETE FROM multas WHERE status = ''aberta'' AND veiculo_id IN (SELECT id FROM veiculos WHERE isento = 1)'),
 (8,'2026-09-20','23:40','wpaiva','INSERT INTO pessoas VALUES (31, ''Marcos Antônio Silva'', ''Caruaru'')'),
 (9,'2026-09-20','23:41','wpaiva','UPDATE veiculos SET pessoa_id = 31 WHERE placa = ''QRT4E21'''),
 (10,'2026-09-20','23:45','wpaiva','CREATE OR REPLACE PROCEDURE quitar_multa(p_multa INTEGER) ...'),
 (11,'2026-09-21','08:05','olacerda','INSERT INTO multas VALUES (31, 7, ''2026-09-21'', ''Recife'', ''excesso de velocidade'', 195.23, ''aberta'')'),
 (12,'2026-09-21','08:06','sistema','CALL quitar_multa(31)'),
 (13,'2026-09-21','09:30','cbarros','INSERT INTO multas VALUES (32, 4, ''2026-09-21'', ''Petrolina'', ''estacionamento irregular'', 195.23, ''aberta'')'),
 (14,'2026-09-22','11:00','olacerda','INSERT INTO multas VALUES (33, 11, ''2026-09-22'', ''Recife'', ''avanço de sinal'', 293.47, ''aberta'')'),
 (15,'2026-09-22','11:01','sistema','CALL quitar_multa(33)'),
 (16,'2026-09-23','16:20','cbarros','INSERT INTO multas VALUES (34, 16, ''2026-09-23'', ''Caruaru'', ''celular ao volante'', 293.47, ''aberta'')');

CREATE TABLE planilha_antiga (
  linha INTEGER PRIMARY KEY,
  placa TEXT,
  modelo TEXT,
  dono TEXT,
  telefones_dono TEXT,
  cidade_dono TEXT,
  data_multa TEXT,
  infracao TEXT,
  valor REAL
);
INSERT INTO planilha_antiga VALUES
 (1,'ABC1D23','Gol','João Batista Rocha','87 99901-1111, 87 98802-2222','Petrolina','2024-03-02','excesso de velocidade',130.16),
 (2,'ABC1D23','Gol','João Batista Rocha','87 99901-1111, 87 98802-2222','Petrolina','2024-05-10','sem cinto',195.23),
 (3,'QRT4E21','Onix','Luciana Mota','87 99777-3333','Serra Talhada','2024-07-01','avanço de sinal',293.47),
 (4,'QRT4E21','Onix','Rogério Paiva','81 98111-4444','Recife','2024-07-20','excesso de velocidade',130.16),
 (5,'QRT-4E21','Onix','Luciana Mota','87 99777-3333','Serra Talhada','2024-09-15','estacionamento irregular',195.23),
 (6,'CDE3F45','Corolla','Fernanda Alencar','81 99555-5555','Caruaru','2024-08-08','estacionamento irregular',195.23),
 (7,'STU7V89','Civic','Paulo Henrique Dias','81 99666-6666, 81 3721-0000','Caruaru','2024-10-11','avanço de sinal',293.47),
 (8,'kLm7b33','HB20','Cícero Galvão','87 99444-7777','Arcoverde','2024-11-03','excesso de velocidade',130.16),
 (9,'STU7V89','Civic','Paulo Henrique Dias','81 99666-6666, 81 3721-0000','Caruaru','2024-12-01','sem cinto',195.23),
 (10,'CDE3F45','Corolla','Fernanda Alencar','81 99555-5555','Caruaru','2025-01-15','excesso de velocidade',130.16);
` });
