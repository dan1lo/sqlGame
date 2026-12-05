// Painel do professor: lê os códigos de progresso (comando EXPORTAR do jogo),
// mostra a turma, onde ela trava e exporta CSV. Tudo roda neste navegador.
(function () {
  'use strict';

  const CASOS = window.SQLGAME_CASOS || {};
  const IDS = Object.keys(CASOS).sort();
  const $ = (id) => document.getElementById(id);
  let alunos = [];

  function hashCurto(txt) {
    let h = 0x811c9dc5;
    for (let i = 0; i < txt.length; i++) { h ^= txt.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(36).toUpperCase().padStart(7, '0');
  }
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function ler(texto) {
    const avisos = [];
    const porAluno = new Map();
    const codigos = texto.match(/DRCC1\.[A-Za-z0-9+/=]+\.[A-Z0-9]+/g) || [];
    for (const cod of codigos) {
      const [, b64, h] = cod.split('.');
      let json, dados;
      try { json = decodeURIComponent(escape(atob(b64))); dados = JSON.parse(json); } catch (e) { avisos.push('Código ilegível ignorado: ' + cod.slice(0, 24) + '…'); continue; }
      dados.alterado = hashCurto(json) !== h;
      if (dados.alterado) avisos.push(`Atenção: o código de ${dados.nome} (${dados.turma || 'sem turma'}) não confere; pode ter sido editado.`);
      const chave = (dados.nome || '').trim().toLowerCase() + '|' + (dados.turma || '').trim().toLowerCase();
      const ant = porAluno.get(chave);
      if (!ant || (dados.data || '') > (ant.data || '')) porAluno.set(chave, dados);
    }
    if (!codigos.length) avisos.push('Nenhum código DRCC1 encontrado no texto.');
    alunos = [...porAluno.values()].sort((a, b) => (a.turma || '').localeCompare(b.turma || '') || a.nome.localeCompare(b.nome));
    $('avisos').textContent = avisos.join('\n');
    const turmas = [...new Set(alunos.map((a) => a.turma || ''))].sort();
    $('filtro').innerHTML = '<option value="">todas</option>' + turmas.map((t) => `<option value="${esc(t)}">${esc(t || '(sem turma)')}</option>`).join('');
    $('btn-csv').disabled = !alunos.length;
    desenhar();
  }

  const filtrados = () => { const t = $('filtro').value; return t ? alunos.filter((a) => (a.turma || '') === t) : alunos; };
  const total = (a) => Object.values(a.casos || {}).reduce((s, c) => s + (c.p || 0), 0);

  function celula(a, id) {
    const c = (a.casos || {})[id];
    if (!c) return '<td class="zero">—</td>';
    const n = c.n || (CASOS[id] ? CASOS[id].missoes.length : '?');
    if (c.c) return `<td class="ok">✔ ${c.p} pts</td>`;
    return `<td>${c.m}/${n} · ${c.p} pts</td>`;
  }

  function desenhar() {
    const lista = filtrados();
    const resolvidos = (id) => lista.filter((a) => a.casos && a.casos[id] && a.casos[id].c).length;
    $('resumo').innerHTML = `<div><b>${lista.length}</b>alunos</div>` +
      IDS.map((id) => `<div><b>${resolvidos(id)}</b>resolveram o Caso ${id}</div>`).join('');
    $('tabela').innerHTML = '<tr><th>aluno</th><th>turma</th>' + IDS.map((id) => `<th>Caso ${id}</th>`).join('') +
      '<th>total</th><th>enviado em</th></tr>' +
      lista.map((a) => `<tr><td>${esc(a.nome)}${a.alterado ? ' ⚠' : ''}</td><td>${esc(a.turma)}</td>` +
        IDS.map((id) => celula(a, id)).join('') + `<td>${total(a)}</td><td>${esc((a.data || '').replace('T', ' '))}</td></tr>`).join('');

    const soma = {};
    for (const a of lista) {
      for (const [id, c] of Object.entries(a.casos || {})) {
        for (const [i, n] of Object.entries(c.t || {})) { const k = id + '|' + i; soma[k] = soma[k] || { t: 0, d: 0, alunos: 0 }; soma[k].t += n; soma[k].alunos += 1; }
        for (const [i, n] of Object.entries(c.d || {})) { const k = id + '|' + i; soma[k] = soma[k] || { t: 0, d: 0, alunos: 0 }; soma[k].d += n; }
      }
    }
    const top = Object.entries(soma).sort((x, y) => (y[1].t + 2 * y[1].d) - (x[1].t + 2 * x[1].d)).slice(0, 12);
    $('travas').innerHTML = '<tr><th>caso</th><th>missão</th><th>tentativas erradas</th><th>dicas pedidas</th><th>assunto</th></tr>' +
      (top.length ? top.map(([k, v]) => {
        const [id, i] = k.split('|');
        const m = CASOS[id] && CASOS[id].missoes[Number(i)];
        return `<tr><td>${id}</td><td>${Number(i) + 1}. ${esc(m ? m.titulo : '?')}</td><td>${v.t}</td><td>${v.d}</td><td>${esc(m ? m.conceito : '')}</td></tr>`;
      }).join('') : '<tr><td colspan="5" class="zero">sem dados ainda</td></tr>');
  }

  function csv() {
    const linhas = [['aluno', 'turma', 'caso', 'missao_atual', 'total_missoes', 'pontos', 'resolvido', 'resolvido_em', 'recorde_desafio_pts', 'recorde_desafio_seg', 'enviado_em', 'codigo_confere']];
    for (const a of filtrados()) {
      for (const id of IDS) {
        const c = (a.casos || {})[id];
        if (!c) continue;
        const r = (a.rec || {})[id] || {};
        linhas.push([a.nome, a.turma, id, c.c ? c.n : c.m, c.n, c.p, c.c ? 'sim' : 'não', c.em || '', r.pontos || '', r.tempo || '', a.data || '', a.alterado ? 'não' : 'sim']);
      }
    }
    const txt = '﻿' + linhas.map((l) => l.map((v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`).join(';')).join('\n');
    const url = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `drcc-progresso-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  $('btn-ler').onclick = () => ler($('entrada').value);
  $('filtro').onchange = desenhar;
  $('btn-csv').onclick = csv;
  $('arquivo').onchange = (ev) => {
    const f = ev.target.files[0];
    if (!f) return;
    f.text().then((t) => { $('entrada').value = t; ler(t); });
  };
  desenhar();
})();
