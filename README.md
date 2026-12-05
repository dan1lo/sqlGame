# DRCC-DOS: um jogo para aprender SQL

Você é agente da Divisão de Repressão a Crimes Cibernéticos, e sua ferramenta é um terminal ligado ao banco de dados do caso. Cada missão se resolve com SQL (ou reconhecendo o que um comando SQL fez), e cada resposta revela uma pista, até você descobrir quem foi.

Casos, na ordem de aprendizado (o jogo abre num menu para escolher):

- **Caso 01: Operação Borracha** (24 missões). As multas de três carros somem do Detran. Modelo ER, chaves, `CREATE TABLE`/`ALTER TABLE` num laboratório e normalização.
- **Caso 02: Sexta-feira 13 no Banco XCorp** (36 missões). Do `SELECT *` até `JOIN`, subconsultas e `EXCEPT`; no fim, reconhecer o que `INSERT`, `UPDATE` e `DELETE` mudaram.
- **Caso 03: Pix em Dobro** (33 missões, BD2). Uma fintech paga o mesmo saldo duas vezes. Transações, concorrência e isolamento, restrições, triggers, views e `GRANT`, índices, funções de janela, consultas recursivas, funções e procedimentos, OLAP.
- **Caso 04: Operação Aspas** (18 missões), o fechamento. Injeção de SQL: perícia nos logs, o ataque reproduzido num laboratório isolado e a defesa (consulta parametrizada, hash de senha, menor privilégio).

## Como jogar

Abra o `index.html` no navegador. Não precisa instalar nada nem ter internet.

Se preferir servir por HTTP:

```bash
python3 -m http.server 8000
```

e acesse http://localhost:8000.

No menu, escolha um caso com as setas e ENTER. No terminal, leia a **TAREFA** e responda: com SQL, com a letra (A–D) nas missões de múltipla escolha ou, nas missões de **laboratório**, com comandos numa cópia do banco (`RESETAR` volta ao original). No Caso 04, `FORM` abre o formulário do site. F1 a F7 abrem ajuda, missão, dica, dossiê, tabelas, guia e teclado de blocos; F8 liga a música; F10 volta ao menu.

## Para professores

- `index.html?professor` libera `IR <n>` (pular para uma missão) e `GABARITO`.
- O progresso fica salvo no navegador de cada aluno (localStorage).
- `index.html?turma=CODIGO` marca a turma; o aluno digita `EXPORTAR` e envia o código de progresso. Cole os códigos em [professor.html](professor.html) para ver a turma, onde ela trava, e baixar CSV.
- `CERTIFICADO` (certificado imprimível) e `DESAFIO` (rejogar sem dicas, contra o relógio) liberam ao resolver um caso.
- Versão em inglês: `index.html?lang=en` ou o botão na tela inicial.
- Assuntos de cada caso, para passar aos colegas: [docs/ASSUNTOS-POR-CASO.md](docs/ASSUNTOS-POR-CASO.md).
- O roteiro, o currículo, como criar missões e a proposta do Caso 03 (BD2) estão em [docs/ROTEIRO.md](docs/ROTEIRO.md).

## Estrutura

```
index.html          tela do jogo
css/terminal.css    visual de terminal CRT
js/i18n.js          idioma (pt/en) e dicionário da interface em inglês
js/guia.js          guia rápido de cada conceito (F6); guia-en.js, a versão em inglês
js/casos/           por caso: casoNN-db.js (banco), casoNN-missoes.js e casoNN-missoes-en.js;
                    em-breve.js lista os casos que ainda não têm missões
js/engine.js        correção das consultas, erros em português, tabelas em texto
js/terminal.js      menu inicial, terminal, comandos e progresso
js/musica.js        trilha 8-bit gerada no navegador (Web Audio), duas músicas
professor.html      painel do professor (lê os códigos do comando EXPORTAR)
vendor/sql-asm.js   SQLite compilado para JavaScript (sql.js, licença MIT)
tests/run-tests.mjs confere as missões:  node tests/run-tests.mjs  (e --en para o inglês)
legacy/             versão original de 2020 (PHP + MySQL)
```

Todos os nomes, empresas e dados do jogo são fictícios.

## Licença

© 2018–2026 Danilo Monteiro. Licenciado sob [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/deed.pt-br): pode usar e compartilhar, inclusive em aulas, dando o crédito; não pode modificar nem usar comercialmente. Para adaptar ou para uso comercial, fale com o autor pelo [LinkedIn](https://www.linkedin.com/in/prof-danilo-monteiro). Detalhes e exceções (sql.js, MIT) em [LICENSE](LICENSE).
