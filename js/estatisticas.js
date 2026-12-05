// Estatísticas anônimas com o GoatCounter (https://www.goatcounter.com).
// Sem cookies, sem IP guardado, sem nome de jogador: só contagens.
// Para ligar, ponha em CODIGO o nome da conta criada no GoatCounter (ex.: 'drcc-dos').
// Vazio = desligado. Não conta acessos em localhost.
(function () {
  'use strict';

  const CODIGO = 'drcc-dos';

  const local = /^(localhost|127\.0\.0\.1|\[::1\]|)$/.test(location.hostname) || location.protocol === 'file:';
  const ligado = CODIGO && !local;
  const fila = [];

  if (ligado) {
    window.goatcounter = { no_onload: false };
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://gc.zgo.at/count.js';
    s.dataset.goatcounter = `https://${CODIGO}.goatcounter.com/count`;
    s.onload = () => { while (fila.length) enviar(fila.shift()); };
    document.head.appendChild(s);
  }

  function enviar(nome) {
    window.goatcounter.count({ path: 'evento/' + nome, title: nome, event: true });
  }

  // Ex.: SQLGAME_EVENTO('caso-01-aberto'). Nunca manda dado pessoal.
  window.SQLGAME_EVENTO = function (nome) {
    if (!ligado) return;
    const lang = window.SQLGAME_LANG === 'en' ? '-en' : '';
    const ev = nome + lang;
    if (window.goatcounter && window.goatcounter.count) enviar(ev);
    else fila.push(ev);
  };
})();
