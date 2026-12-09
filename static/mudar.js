/* Bairro Ideal — "Vou me mudar de cidade": o bairro de outra capital com perfil mais parecido com o seu.
   Perfil = notas de educação, saúde, saneamento, rua, lazer e comércio + renda (mesmo vetor de bairros._vetor, em static/dados/perfis.json).
   ?de=<capital>:<id>&para=<capital> abre já calculado. Tudo no navegador. */
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (v, d = 0) => v.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
  const brl = (v) => "R$ " + num(Math.round(v / 50) * 50);
  const CORES = ["#d73027", "#f46d43", "#fdae61", "#fee08b", "#d9ef8b", "#a6d96a", "#66bd63", "#1a9850"];
  const cor = (v) => CORES[Math.min(CORES.length - 1, Math.max(0, Math.floor((v / 10) * CORES.length)))];
  const TEMAS = ["educação", "saúde", "saneamento", "rua", "lazer", "comércio"];
  const NOME = Object.fromEntries(window.CAPITAIS.map((c) => [c.slug, c.nome]));
  const f = $("#f-mudar"), V = window.DADOS_V || "";
  let perfis = null;
  const carregar = () => (perfis ||= fetch(`/static/dados/perfis.json?v=${V}`).then((r) => r.json()));
  // [id, nome, slug, vetor, aluguel_m2, geral, renda]
  const dist = (a, b) => Math.sqrt(a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0));
  const mediana = (xs) => { const v = xs.filter((x) => x != null).sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : null; };
  const grau = (d) => (d < 1.5 ? "muito parecido" : d < 3.2 ? "parecido" : "o mais próximo que há");

  async function preencherBairros(cap, sel) {
    const P = await carregar();
    const s = f.de_reg;
    s.innerHTML = `<option value="">Escolha o bairro</option>` + [...(P[cap] || [])].sort((a, b) => a[1].localeCompare(b[1], "pt"))
      .map((r) => `<option value="${esc(r[0])}">${esc(r[1])}</option>`).join("");
    s.disabled = false;
    if (sel) s.value = sel;
  }
  f.de_cap.onchange = () => preencherBairros(f.de_cap.value);

  function diferencas(o, d) {
    const mais = [], menos = [];
    for (let i = 0; i < 6; i++) {
      const x = d[3][i] - o[3][i];
      if (x >= 1.5) mais.push(TEMAS[i]); else if (x <= -1.5) menos.push(TEMAS[i]);
    }
    return [mais.length ? `Melhor em ${mais.join(", ")}.` : "", menos.length ? `Pior em ${menos.join(", ")}.` : ""].filter(Boolean).join(" ") || "Muito parecido em todos os temas.";
  }

  async function responder() {
    const P = await carregar(), res = $("#mudar-res");
    const de = f.de_cap.value, para = f.para.value, o = (P[de] || []).find((r) => r[0] === f.de_reg.value);
    res.hidden = false;
    if (!o) { res.innerHTML = `<p class="aviso">Escolha o bairro onde você mora.</p>`; return; }
    if (!para) { res.innerHTML = `<p class="aviso">Escolha a capital para onde vai.</p>`; return; }
    history.replaceState(null, "", `?de=${de}:${encodeURIComponent(o[0])}&para=${para}`);
    window.biEvento?.("mudar", `${de}>${para}`);
    const top = (P[para] || []).filter((r) => !(para === de && r[0] === o[0])).map((r) => ({ r, d: dist(o[3], r[3]) })).sort((a, b) => a.d - b.d).slice(0, 6);
    const medDe = mediana((P[de] || []).map((r) => r[4])), medPara = mediana((P[para] || []).map((r) => r[4]));
    const varAl = (a, b) => (a && b ? Math.round((b / a - 1) * 100) : null);
    const vc = varAl(medDe, medPara);
    const linhaCusto = vc == null ? "" : `<p>Aluguel típico: em ${esc(NOME[para])} o m² costuma ser <b>${Math.abs(vc) < 5 ? "parecido com" : `${Math.abs(vc)}% ${vc > 0 ? "mais caro" : "mais barato"} que`}</b> em ${esc(NOME[de])}.</p>`;
    res.innerHTML = `<div class="vale-bairro"><h3>Bairros de ${esc(NOME[para])} mais parecidos com ${esc(o[1])}</h3>
      <p class="nota">${esc(o[1])} hoje: nota ${num(o[5], 1)} em ${esc(NOME[de])}${o[4] ? `, aluguel de 60 m² ≈ ${brl(o[4] * 60)}/mês` : ""}, renda típica ${brl(o[6])}.</p>${linhaCusto}
      <ol class="achar-lista">${top.map(({ r, d }) => {
        const va = varAl(o[4], r[4]);
        return `<li><div><a href="/${para}/${esc(r[2])}/"><b>${esc(r[1])}</b></a> <small class="chip fixo">${grau(d)}</small>
          <small>${diferencas(o, r)}</small>
          <small>${r[4] ? `Aluguel de 60 m² ≈ ${brl(r[4] * 60)}/mês${va != null ? ` (${va === 0 ? "igual" : `${va > 0 ? "+" : ""}${va}%`} contra ${esc(o[1])})` : ""}` : "Sem estimativa de aluguel"} · renda típica ${brl(r[6])}</small></div>
          <span class="b-nota-mini" style="--cor:${cor(r[5])}">${num(r[5], 1)}</span></li>`; }).join("")}</ol>
      <p class="cta"><a class="btn sec" href="/comparar/?l=${de}:${encodeURIComponent(o[0])},${top.slice(0, 2).map((x) => para + ":" + encodeURIComponent(x.r[0])).join(",")}">Comparar com os 2 primeiros</a>
        <a class="btn sec" href="/${para}/?morar=1">Ver o que cabe no meu orçamento em ${esc(NOME[para])}</a>
        <a class="btn sec" href="/falar-com-corretor/?capital=${para}&regioes=${top.slice(0, 3).map((x) => encodeURIComponent(x.r[0])).join(",")}">Falar com um corretor de lá</a></p></div>
      <p class="nota">A nota de cada bairro (0 a 10) compara com os outros da mesma cidade. "Parecido" mede a distância entre os perfis: notas dos 6 temas e renda mediana dos moradores (Censo 2022). Aluguel é estimativa (FipeZap ajustado pela renda), não anúncio. <a href="/metodologia/">Como calculamos</a></p>`;
    res.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  f.onsubmit = (e) => { e.preventDefault(); responder(); };
  const q = new URLSearchParams(location.search), de = (q.get("de") || "").split(":");
  if (de[0] && NOME[de[0]]) {
    f.de_cap.value = de[0];
    preencherBairros(de[0], de[1]).then(() => { if (q.get("para") && NOME[q.get("para")]) { f.para.value = q.get("para"); responder(); } else f.para.focus(); });
  }
})();
