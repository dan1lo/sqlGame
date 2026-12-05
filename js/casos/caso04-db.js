// Banco de dados do Caso 04 — "Operação Aspas" (Loja Mandacaru).
// É a cópia do site da loja que a perícia levou para o laboratório.
// Tudo fictício. Depois de mexer, rode `node tests/run-tests.mjs`.
window.SQLGAME_CASOS = window.SQLGAME_CASOS || {};
window.SQLGAME_CASOS['04'] = Object.assign(window.SQLGAME_CASOS['04'] || {}, { seed: `
CREATE TABLE usuarios (
  id INTEGER PRIMARY KEY,
  login TEXT,
  senha TEXT,
  nome TEXT,
  email TEXT,
  perfil TEXT,
  cidade TEXT
);
INSERT INTO usuarios VALUES
 (1,'ana.souza','sol2024','Ana Souza','ana.souza@mail.com','cliente','Recife'),
 (2,'bruno.lima','flamengo10','Bruno Lima','bruno.lima@mail.com','cliente','Rio de Janeiro'),
 (3,'carla.dias','123456','Carla Dias','carla.dias@mail.com','cliente','Salvador'),
 (4,'teste','teste123','Usuário de Teste','teste@lojamandacaru.com.br','cliente','Recife'),
 (5,'davi.melo','davi@1990','Davi Melo','davi.melo@mail.com','cliente','Fortaleza'),
 (6,'elisa.nunes','gatinha22','Elisa Nunes','elisa.n@mail.com','cliente','Natal'),
 (7,'admin','Mand@caru2019','Administrador','admin@lojamandacaru.com.br','admin','Recife'),
 (8,'teo.dev','cafe&codigo','Téo Barreto','teo@lojamandacaru.com.br','admin','Recife'),
 (9,'gui.rocha','n3bul0s4','Guilherme Rocha','guirocha@mail.com','cliente','Caruaru'),
 (10,'fabi.alves','senha123','Fabiana Alves','fabi.alves@mail.com','cliente','João Pessoa'),
 (11,'hugo.reis','hugo2000','Hugo Reis','hugo.reis@mail.com','cliente','Maceió'),
 (12,'iris.campos','ir1s!','Íris Campos','iris.c@mail.com','cliente','Recife');

CREATE TABLE produtos (
  id INTEGER PRIMARY KEY,
  nome TEXT,
  categoria TEXT,
  preco REAL,
  estoque INTEGER
);
INSERT INTO produtos VALUES
 (1,'Fone Bluetooth Xaxado','áudio',199.90,40),
 (2,'Fone com Fio Baião','áudio',49.90,120),
 (3,'Caixa de Som Forró','áudio',299.00,25),
 (4,'Carregador Turbo Sertão','acessórios',89.90,200),
 (5,'Cabo USB-C Frevo','acessórios',29.90,500),
 (6,'Smartwatch Maracatu','vestíveis',649.00,15),
 (7,'Teclado Mecânico Cangaço','informática',389.00,30),
 (8,'Mouse Gamer Ciranda','informática',159.90,60),
 (9,'Webcam HD Coco','informática',219.00,18),
 (10,'Fone Gamer Repente','áudio',349.00,22);

CREATE TABLE requisicoes (
  id INTEGER PRIMARY KEY,
  data TEXT,
  hora TEXT,
  ip TEXT,
  pagina TEXT,
  parametro TEXT,
  valor TEXT,
  status INTEGER
);
INSERT INTO requisicoes VALUES
 (1,'2026-12-01','10:02','177.20.1.5','/login','login','ana.souza',200),
 (2,'2026-12-01','10:05','177.20.1.5','/busca','busca','fone',200),
 (3,'2026-12-01','11:30','200.98.4.12','/login','login','bruno.lima',200),
 (4,'2026-12-01','11:31','200.98.4.12','/busca','busca','smartwatch',200),
 (5,'2026-12-01','14:12','189.40.8.77','/busca','busca','teclado mecânico',200),
 (6,'2026-12-01','15:45','179.55.2.9','/login','login','davi.melo',200),
 (7,'2026-12-01','16:20','191.252.7.44','/login','login','gui.rocha',200),
 (8,'2026-12-01','16:22','191.252.7.44','/busca','busca','cabo usb',200),
 (9,'2026-12-01','19:03','201.17.3.3','/busca','busca','fone à prova d''água',500),
 (10,'2026-12-02','09:10','200.98.4.12','/busca','busca','carregador',200),
 (11,'2026-12-02','13:40','189.40.8.77','/login','login','elisa.nunes',200),
 (12,'2026-12-02','23:14','191.252.7.44','/login','login','''',500),
 (13,'2026-12-02','23:15','191.252.7.44','/login','login',''' OR ''1''=''1',200),
 (14,'2026-12-02','23:17','191.252.7.44','/login','login','admin''--',200),
 (15,'2026-12-02','23:20','191.252.7.44','/busca','busca','''',500),
 (16,'2026-12-02','23:22','191.252.7.44','/busca','busca',''' UNION SELECT 1 --',500),
 (17,'2026-12-02','23:23','191.252.7.44','/busca','busca',''' UNION SELECT 1, 2 --',200),
 (18,'2026-12-02','23:26','191.252.7.44','/busca','busca',''' UNION SELECT name, type FROM sqlite_master --',200),
 (19,'2026-12-02','23:31','191.252.7.44','/busca','busca',''' UNION SELECT login, senha FROM usuarios --',200),
 (20,'2026-12-03','08:15','177.20.1.5','/login','login','ana.souza',200);

CREATE TABLE pedidos (
  id INTEGER PRIMARY KEY,
  usuario_id INTEGER,
  produto_id INTEGER,
  data TEXT,
  ip TEXT
);
INSERT INTO pedidos VALUES
 (1,1,1,'2026-11-28','177.20.1.5'),
 (2,2,6,'2026-11-29','200.98.4.12'),
 (3,5,4,'2026-11-30','179.55.2.9'),
 (4,9,5,'2026-12-01','191.252.7.44'),
 (5,6,2,'2026-12-01','189.40.8.77'),
 (6,12,9,'2026-12-02','201.17.3.3'),
 (7,3,3,'2026-12-02','186.2.3.4');
` });
