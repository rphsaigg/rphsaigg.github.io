/* Bairro Ideal — aluguel informado pelos moradores (Worker GET /bi/relatos?capital=). Na página do bairro mostra a mediana
   (com ≥ 10 relatos) ou quantos faltam. window.BIRelatos.da(capital) também serve ao "Esse aluguel vale?". */
(function () {
  "use strict";
  const W = (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && (() => { try { return localStorage.getItem("bi_api"); } catch (_) { return null; } })()) || "https://saigg-app.montacamisa.workers.dev";
  const cache = {};
  const da = (capital) => (cache[capital] ||= fetch(`${W}/bi/relatos?capital=${encodeURIComponent(capital)}`).then((r) => (r.ok ? r.json() : null)).catch(() => null));
  const brl = (v) => "R$ " + Math.round(v).toLocaleString("pt-BR"), brl10 = (v) => "R$ " + (Math.round(v / 10) * 10).toLocaleString("pt-BR");
  window.BIRelatos = { W, da, limpar: (capital) => delete cache[capital] };

  const box = document.getElementById("relatos");
  if (!box) return;
  da(box.dataset.capital).then((d) => {
    if (!d) return;   // Worker fora: a seção continua escondida
    const r = d.regioes?.[box.dataset.regiao] || { n: 0 }, est = Number(box.dataset.est), corpo = document.getElementById("relatos-corpo");
    if (r.m2) {
      const dif = Math.round((r.m2 / est - 1) * 100);
      corpo.innerHTML = `<p><b>${brl(r.m2)}/m²</b> é a mediana de <b>${r.n}</b> relatos: um apartamento de 60 m² sai por cerca de <b>${brl10(r.m2 * 60)}/mês</b>
        (metade paga entre ${brl10(r.p25 * 60)} e ${brl10(r.p75 * 60)}). ${Math.abs(dif) < 5 ? "Bate com a nossa estimativa." : `Isso é ${Math.abs(dif)}% ${dif > 0 ? "acima" : "abaixo"} da nossa estimativa (${brl(est)}/m²).`}</p>`;
    } else {
      corpo.innerHTML = `<p>${r.n ? `Já temos <b>${r.n}</b> ${r.n === 1 ? "relato" : "relatos"}.` : "Ainda não há relatos neste bairro."} Com <b>${d.min}</b>, mostramos aqui o aluguel que os moradores realmente pagam, ao lado da estimativa (${brl(est)}/m²).</p>`;
    }
    box.hidden = false;
  });
})();
