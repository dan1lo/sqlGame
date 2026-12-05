// Banco do Caso 03 — "Pix em Dobro" (fintech CapivaraPay, Recife).
// Gerado de forma determinística. Os Pix comuns (ids 1 a 4000) são ruído gerado
// por uma CTE recursiva; os ids 5001+ são o golpe (depósito + dois Pix em até 1 s).
window.SQLGAME_CASOS = window.SQLGAME_CASOS || {};
window.SQLGAME_CASOS['03'] = Object.assign(window.SQLGAME_CASOS['03'] || {}, {
  seed: `
CREATE TABLE contas (
  id INTEGER PRIMARY KEY,
  titular TEXT NOT NULL,
  cpf TEXT,
  cidade TEXT,
  saldo REAL,
  status TEXT,
  aberta_em TEXT
);
INSERT INTO contas VALUES
 (1,'Adriana Costa','919.729.709-31','Olinda',7481.25,'ativa','2020-02-02'),
 (2,'Bruno Albuquerque','838.458.418-62','Jaboatão',5812.5,'ativa','2021-03-03'),
 (3,'Camila Veras','757.187.127-93','Caruaru',4143.75,'ativa','2022-04-04'),
 (4,'Daniel Moraes','676.916.836-24','Petrolina',2474.0,'ativa','2023-05-05'),
 (5,'Elisa Barreto','595.645.545-55','Paulista',805.25,'ativa','2024-06-06'),
 (6,'Felipe Arruda','514.374.254-86','Garanhuns',8136.5,'ativa','2019-07-07'),
 (7,'Gabriela Sá','433.103.963-17','Recife',6467.75,'ativa','2020-08-08'),
 (8,'Henrique Lopes','352.832.672-48','Olinda',4798.0,'ativa','2021-09-09'),
 (9,'Isabela Cunha','271.561.381-79','Jaboatão',3129.25,'ativa','2022-10-10'),
 (10,'Jorge Amorim','190.290.090-10','Caruaru',1460.5,'ativa','2023-11-11'),
 (11,'Karina Peixoto','109.019.799-41','Petrolina',8791.75,'ativa','2024-12-12'),
 (12,'Leonardo Brito','028.748.508-72','Paulista',7122.0,'ativa','2019-01-13'),
 (13,'Mariana Falcão','947.477.217-03','Garanhuns',5453.25,'ativa','2020-02-14'),
 (14,'Nelson Pimentel','866.206.926-34','Recife',3784.5,'ativa','2021-03-15'),
 (15,'Olívia Rangel','785.935.635-65','Olinda',2115.75,'ativa','2022-04-16'),
 (16,'Pedro Holanda','704.664.344-96','Jaboatão',446.0,'ativa','2023-05-17'),
 (17,'Quitéria Souto','623.393.053-27','Caruaru',7777.25,'ativa','2024-06-18'),
 (18,'Rafael Magalhães','542.122.762-58','Petrolina',6108.5,'ativa','2019-07-19'),
 (19,'Sílvia Andrade','461.851.471-89','Paulista',4439.75,'ativa','2020-08-20'),
 (20,'Tiago Carneiro','380.580.180-20','Garanhuns',2770.0,'ativa','2021-09-21'),
 (21,'Úrsula Melo','299.309.889-51','Recife',1101.25,'ativa','2022-10-22'),
 (22,'Vinícius Leão','218.038.598-82','Olinda',8432.5,'ativa','2023-11-23'),
 (23,'Wanda Rocha','137.767.307-13','Jaboatão',6763.75,'ativa','2024-12-24'),
 (24,'Xavier Nunes','056.496.016-44','Caruaru',5094.0,'ativa','2019-01-25'),
 (25,'Yasmin Teles','975.225.725-75','Petrolina',3425.25,'ativa','2020-02-26'),
 (26,'Zeca Fonseca','894.954.434-06','Paulista',1756.5,'ativa','2021-03-27'),
 (27,'Alice Guerra','813.683.143-37','Garanhuns',9087.75,'ativa','2022-04-01'),
 (28,'Breno Cavalcanti','732.412.852-68','Recife',7418.0,'ativa','2023-05-02'),
 (29,'Clara Medeiros','651.141.561-99','Olinda',5749.25,'ativa','2024-06-03'),
 (30,'Davi Montenegro','570.870.270-30','Jaboatão',4080.5,'ativa','2019-07-04'),
 (31,'Josué Ferraz','489.599.979-61','Jaboatão',0,'ativa','2026-08-18'),
 (32,'Taís Nogueira','408.328.688-92','Recife',0,'ativa','2026-08-19'),
 (33,'Valdir Antunes','327.057.397-23','Olinda',0,'ativa','2026-08-20'),
 (34,'Regina Prates','246.786.106-54','Paulista',0,'ativa','2026-08-21'),
 (35,'Caio Lustosa','165.515.815-85','Recife',0,'ativa','2026-08-22'),
 (36,'Débora Quintas','084.244.524-16','Caruaru',0,'ativa','2026-08-23'),
 (37,'Marcos Teodoro','003.973.233-47','Jaboatão',0,'ativa','2026-08-24'),
 (50,'Lúcio Brandão','950.450.450-50','Recife',800.0,'ativa','2026-08-16'),
 (51,'Simone Freitas','869.179.159-81','Olinda',1200.0,'ativa','2026-08-16'),
 (52,'Ronaldo Esteves','788.908.868-12','Recife',0.0,'ativa','2026-08-17'),
 (55,'Pagfácil Intermediações','545.095.995-05','Recife',1000.0,'ativa','2026-08-15'),
 (58,'Norte Sul Serviços Digitais','302.282.122-98','Recife',1210.0,'ativa','2026-08-15'),
 (60,'HV Consultoria em Sistemas','071.385.904-62','Recife',86400.0,'ativa','2026-07-07');

CREATE TABLE pix (
  id INTEGER PRIMARY KEY,
  id_requisicao TEXT,
  conta_origem_id INTEGER REFERENCES contas(id),
  conta_destino_id INTEGER REFERENCES contas(id),
  valor REAL,
  momento TEXT,
  canal TEXT,
  status TEXT
);
INSERT INTO pix
WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 4000)
SELECT i,
  printf('%s-%06d', CASE WHEN i % 10 = 0 THEN 'api' WHEN i % 10 <= 6 THEN 'app' ELSE 'web' END, i),
  (i * 13) % 30 + 1,
  (((i * 13) % 30) + 1 + (i % 28)) % 30 + 1,
  ((i * 37) % 900) + 10 + (i % 2) * 0.5,
  datetime('2026-09-01', '+' || (i % 82) || ' days', '+' || ((i * 97) % 86400) || ' seconds'),
  CASE WHEN i % 10 = 0 THEN 'api' WHEN i % 10 <= 6 THEN 'app' ELSE 'web' END,
  'concluido'
FROM n;
INSERT INTO pix VALUES
 (5001,'app-001d',58,31,800,'2026-09-05 09:27:51','app','concluido'),
 (5002,'api-001a',31,50,800,'2026-09-05 10:15:03','api','concluido'),
 (5003,'api-001b',31,50,800,'2026-09-05 10:15:03','api','concluido'),
 (5004,'app-002d',58,32,1200,'2026-09-12 13:15:29','app','concluido'),
 (5005,'api-002a',32,51,1200,'2026-09-12 14:02:41','api','concluido'),
 (5006,'api-002b',32,51,1200,'2026-09-12 14:02:42','api','concluido'),
 (5007,'app-003d',58,33,800,'2026-09-19 09:00:58','app','concluido'),
 (5008,'api-003a',33,50,800,'2026-09-19 09:48:10','api','concluido'),
 (5009,'api-003b',33,50,800,'2026-09-19 09:48:10','api','concluido'),
 (5010,'app-004d',58,34,1500,'2026-09-26 20:43:43','app','concluido'),
 (5011,'api-004a',34,52,1500,'2026-09-26 21:30:55','api','concluido'),
 (5012,'api-004b',34,52,1500,'2026-09-26 21:30:55','api','concluido'),
 (5013,'app-005d',58,35,2000,'2026-10-03 10:23:59','app','concluido'),
 (5014,'api-005a',35,51,2000,'2026-10-03 11:11:11','api','concluido'),
 (5015,'api-005b',35,51,2000,'2026-10-03 11:11:12','api','concluido'),
 (5016,'app-006d',58,36,1800,'2026-10-10 15:58:08','app','concluido'),
 (5017,'api-006a',36,50,1800,'2026-10-10 16:45:20','api','concluido'),
 (5018,'api-006b',36,50,1800,'2026-10-10 16:45:20','api','concluido'),
 (5019,'app-007d',58,37,2500,'2026-10-17 07:18:47','app','concluido'),
 (5020,'api-007a',37,52,2500,'2026-10-17 08:05:59','api','concluido'),
 (5021,'api-007b',37,52,2500,'2026-10-17 08:06:00','api','concluido'),
 (5022,'app-008d',58,31,3000,'2026-10-24 18:33:18','app','concluido'),
 (5023,'api-008a',31,51,3000,'2026-10-24 19:20:30','api','concluido'),
 (5024,'api-008b',31,51,3000,'2026-10-24 19:20:30','api','concluido'),
 (5025,'app-009d',58,32,3500,'2026-10-31 11:12:48','app','concluido'),
 (5026,'api-009a',32,50,3500,'2026-10-31 12:00:00','api','concluido'),
 (5027,'api-009b',32,50,3500,'2026-10-31 12:00:00','api','concluido'),
 (5028,'app-010d',58,33,4000,'2026-11-07 09:22:58','app','concluido'),
 (5029,'api-010a',33,52,4000,'2026-11-07 10:10:10','api','concluido'),
 (5030,'api-010b',33,52,4000,'2026-11-07 10:10:11','api','concluido'),
 (5031,'app-011d',58,34,4200,'2026-11-14 14:46:21','app','concluido'),
 (5032,'api-011a',34,51,4200,'2026-11-14 15:33:33','api','concluido'),
 (5033,'api-011b',34,51,4200,'2026-11-14 15:33:33','api','concluido'),
 (5034,'app-012d',58,35,4500,'2026-11-18 19:33:08','app','concluido'),
 (5035,'api-012a',35,50,4500,'2026-11-18 20:20:20','api','concluido'),
 (5036,'api-012b',35,50,4500,'2026-11-18 20:20:20','api','concluido'),
 (5037,'app-013d',58,36,4800,'2026-11-20 08:21:57','app','concluido'),
 (5038,'api-013a',36,52,4800,'2026-11-20 09:09:09','api','concluido'),
 (5039,'api-013b',36,52,4800,'2026-11-20 09:09:10','api','concluido'),
 (5040,'app-014d',58,37,5000,'2026-11-21 23:12:47','app','concluido'),
 (5041,'api-014a',37,51,5000,'2026-11-21 23:59:59','api','concluido'),
 (5042,'api-014b',37,51,5000,'2026-11-22 00:00:00','api','concluido');

CREATE TABLE repasses (
  id INTEGER PRIMARY KEY,
  conta_origem_id INTEGER REFERENCES contas(id),
  conta_destino_id INTEGER REFERENCES contas(id),
  valor REAL,
  momento TEXT
);
INSERT INTO repasses VALUES
 (1,50,55,2400,'2026-09-20 08:00:00'),
 (2,51,55,1200,'2026-09-13 08:00:00'),
 (3,52,58,3000,'2026-09-27 08:00:00'),
 (4,55,58,3600,'2026-09-21 09:30:00'),
 (5,58,60,6000,'2026-09-28 10:00:00'),
 (6,50,55,10600,'2026-11-01 08:00:00'),
 (7,51,55,10000,'2026-10-25 08:00:00'),
 (8,52,58,5000,'2026-10-18 08:00:00'),
 (9,55,58,20000,'2026-11-02 09:30:00'),
 (10,58,60,30000,'2026-11-03 10:00:00'),
 (11,50,55,9000,'2026-11-19 08:00:00'),
 (12,51,55,18400,'2026-11-22 08:00:00'),
 (13,52,58,17600,'2026-11-21 08:00:00'),
 (14,55,58,27000,'2026-11-22 09:30:00'),
 (15,58,60,50400,'2026-11-22 10:00:00'),
 (16,3,9,500,'2026-09-14 12:00:00'),
 (17,9,3,500,'2026-10-14 12:00:00'),
 (18,12,20,1500,'2026-10-01 15:00:00'),
 (19,20,27,700,'2026-10-02 16:00:00'),
 (20,5,6,2200,'2026-11-05 11:00:00'),
 (21,6,14,900,'2026-11-06 11:30:00');

CREATE TABLE perdas (
  id INTEGER PRIMARY KEY,
  mes TEXT,
  canal TEXT,
  cidade TEXT,
  valor REAL
);
INSERT INTO perdas VALUES
 (1,'2026-09','api','Jaboatão',800),
 (2,'2026-09','api','Olinda',800),
 (3,'2026-09','api','Paulista',1500),
 (4,'2026-09','api','Recife',1200),
 (5,'2026-09','app','Olinda',385),
 (6,'2026-09','app','Recife',640),
 (7,'2026-09','web','Caruaru',410),
 (8,'2026-09','web','Recife',520),
 (9,'2026-10','api','Caruaru',1800),
 (10,'2026-10','api','Jaboatão',2500),
 (11,'2026-10','api','Jaboatão',3000),
 (12,'2026-10','api','Recife',2000),
 (13,'2026-10','api','Recife',3500),
 (14,'2026-10','app','Petrolina',700),
 (15,'2026-10','app','Recife',390),
 (16,'2026-10','web','Garanhuns',610),
 (17,'2026-10','web','Recife',455),
 (18,'2026-11','api','Caruaru',4800),
 (19,'2026-11','api','Jaboatão',5000),
 (20,'2026-11','api','Olinda',4000),
 (21,'2026-11','api','Paulista',4200),
 (22,'2026-11','api','Recife',4500),
 (23,'2026-11','app','Caruaru',430),
 (24,'2026-11','app','Jaboatão',580),
 (25,'2026-11','web','Olinda',560),
 (26,'2026-11','web','Recife',495);

CREATE TABLE funcionarios (
  id INTEGER PRIMARY KEY,
  nome TEXT,
  usuario TEXT,
  cpf TEXT,
  cargo TEXT,
  equipe TEXT
);
INSERT INTO funcionarios VALUES
 (1,'Marcelo Tavares','mtavares','819.629.609-31','CTO','Diretoria'),
 (2,'Heitor Vasconcelos','hvasconcelos','071.385.904-62','Tech Lead','Pagamentos'),
 (3,'Igor Bezerra','ibezerra','657.087.027-93','Desenvolvedor Back-end','Pagamentos'),
 (4,'Bruna Lins','blins','576.816.736-24','Estagiária de QA','Qualidade'),
 (5,'Patrícia Nóbrega','pnobrega','495.545.445-55','Analista Antifraude','Risco'),
 (6,'Paula Arcoverde','parcoverde','414.274.154-86','Desenvolvedora Mobile','App');

CREATE TABLE chamados (
  id INTEGER PRIMARY KEY,
  aberto_em TEXT,
  aberto_por TEXT,
  titulo TEXT,
  status TEXT,
  fechado_por TEXT,
  fechado_em TEXT,
  comentario TEXT
);
INSERT INTO chamados VALUES
 (4402,'2026-07-28','parcoverde','Ícone do Pix desalinhado no Android 15','fechado','parcoverde','2026-07-29','Corrigido na versão 3.8.1.'),
 (4438,'2026-08-03','ibezerra','Timeout na consulta de chaves Pix','fechado','ibezerra','2026-08-06','Aumentado o pool de conexões.'),
 (4471,'2026-08-11','blins','Dois toques rápidos em Pagar enviam o Pix duas vezes e o saldo só cai uma','fechado','hvasconcelos','2026-08-14','Não reproduzível. Fechando.'),
 (4502,'2026-08-25','pnobrega','Revisar limite noturno de Pix','fechado','mtavares','2026-09-02','Limite noturno ajustado para R$ 10.000.'),
 (4630,'2026-10-02','pnobrega','Contas novas zerando o saldo com Pix em pares pela API','fechado','hvasconcelos','2026-10-03','Comportamento esperado do cliente.'),
 (4688,'2026-10-20','parcoverde','Modo escuro na tela de comprovante','aberto',NULL,NULL,NULL),
 (4731,'2026-11-23','mtavares','URGENTE: diferença de caixa de R$ 39.600 no fechamento','aberto',NULL,NULL,NULL);

CREATE TABLE bloqueios (
  id INTEGER PRIMARY KEY,
  conta_id INTEGER REFERENCES contas(id),
  motivo TEXT,
  quando TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE auditoria_saldo (
  id INTEGER PRIMARY KEY,
  conta_id INTEGER,
  antes REAL,
  depois REAL,
  quando TEXT
);
`,
});
