(function () {
  const L = window.LCH, P = L.produits, PRINT = !!window.LCH_PRINT;
  const C = { encre: '#221F20', ivoire: '#F7F4EE', or: '#A8875A', rose: '#A8475B', sauge: '#7C8A6B', gris: '#8C847A', filet: '#E7E0D4' };
  const COL_CAN = [C.encre, C.or, C.rose, C.sauge];
  const COL_FAM = [C.rose, C.or, '#B9A48A', C.encre];
  const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const MOISL = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const D0 = new Date(L.debut + 'T12:00:00Z');
  const jour = j => new Date(D0.getTime() + j * 864e5);
  // colonnes : j p c z q v m t
  const R = L.lignes.map(r => ({ j: r[0], p: r[1], c: r[2], z: r[3], q: r[4], m: r[6], t: r[7], f: P[r[1]].f, mo: jour(r[0]).getUTCMonth(), w: Math.floor((r[0] + 3) / 7) }));
  const NW = Math.max(...R.map(r => r.w)) + 1;
  const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
  const eur = v => nf.format(Math.round(v)) + ' €';
  const keur = v => Math.abs(v) >= 1e6 ? (v / 1e6).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' M€' : nf.format(Math.round(v / 1e3)) + ' k€';
  const pct = v => (v * 100).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' %';
  const $ = id => document.getElementById(id);
  const F = { de: 0, a: 11, c: -1, f: -1, z: -1 };

  const okDim = (r, sansPeriode) => (F.c < 0 || r.c === F.c) && (F.f < 0 || r.f === F.f) && (F.z < 0 || r.z === F.z) && (sansPeriode || (r.mo >= F.de && r.mo <= F.a));

  Chart.defaults.font.family = "'Jost', system-ui, sans-serif";
  Chart.defaults.font.size = PRINT ? 9 : 12;
  Chart.defaults.color = '#5E574F';
  Chart.defaults.animation = PRINT ? false : { duration: 350 };
  Chart.defaults.plugins.legend.display = false;
  Chart.defaults.plugins.tooltip.backgroundColor = C.encre;
  Chart.defaults.plugins.tooltip.titleFont = { family: "'Jost'", weight: '500' };
  Chart.defaults.maintainAspectRatio = false;
  const grid = { color: 'rgba(34,31,32,.07)', drawTicks: false };
  // étiquettes de valeur au bout des barres
  const etiquettes = {
    id: 'etiquettes',
    afterDatasetsDraw(ch, a, o) {
      if (!o || !o.fmt) return;
      const { ctx } = ch; ctx.save();
      ctx.font = `500 ${PRINT ? 9 : 12}px Jost`; ctx.fillStyle = C.encre;
      const meta = ch.getDatasetMeta(o.ds || 0), data = ch.data.datasets[o.ds || 0].data;
      meta.data.forEach((el, i) => {
        if (data[i] == null) return;
        const s = o.fmt(data[i], i);
        if (ch.options.indexAxis === 'y') { ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(s, el.x + 6, el.y); }
        else { ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(s, el.x, el.y - 4); }
      });
      ctx.restore();
    }
  };
  Chart.register(etiquettes);
  const CH = {};
  function chart(id, cfg) { const el = $(id); if (!el) return null; if (CH[id]) { CH[id].destroy(); } CH[id] = new Chart(el, cfg); return CH[id]; }

  // temps forts (jours de l'année 2026)
  const TF = [
    { id: 'sv', nom: 'Saint-Valentin', quand: 'du 9 au 14 février', a: 39, b: 44 },
    { id: 'fm', nom: 'Fête des mères', quand: 'du 25 au 31 mai', a: 144, b: 150 },
    { id: 'no', nom: 'Noël', quand: 'du 1er au 24 décembre', a: 334, b: 357 }
  ];

  function rendre() {
    const S = R.filter(r => okDim(r));
    const A = R.filter(r => okDim(r, true));
    const ca = S.reduce((s, r) => s + r.m, 0), n = S.length, pcs = S.reduce((s, r) => s + r.q, 0);
    const caA = A.reduce((s, r) => s + r.m, 0);
    const liv = S.filter(r => r.t >= 0), ok = liv.filter(r => r.t === 1).length;
    const nbm = F.a - F.de + 1;
    let jours = 0; for (let j = 0; j <= 362; j++) { const mo = jour(j).getUTCMonth(); if (mo >= F.de && mo <= F.a) jours++; }
    const crea = new Set(S.map(r => r.p)).size;
    const set = (id, v) => { const e = $(id); if (e) e.textContent = v; };
    set('kCA', n ? keur(ca) : '—');
    set('kCAs', n ? (nbm === 12 ? 'moyenne ' + keur(ca / 12) + ' par mois' : pct(caA ? ca / caA : 0) + ' du chiffre annuel') : 'aucune vente dans la sélection');
    set('kN', nf.format(n));
    set('kNs', (n / jours).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' par jour en moyenne');
    set('kP', n ? eur(ca / n) : '—');
    set('kPs', n ? (pcs / n).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + (pcs / n >= 2 ? ' pièces' : ' pièce') + ' par commande' : '');
    set('kL', liv.length ? pct(ok / liv.length) : 'sans objet');
    set('kLs', liv.length ? nf.format(liv.length - ok) + ' en retard sur ' + nf.format(liv.length) + ' livraisons' : 'retraits en boutique, hors livraison');
    const kl = $('kLcard'); if (kl) kl.classList.toggle('alerte', liv.length > 0 && ok / liv.length < .95);
    set('kQ', nf.format(pcs));
    set('kQs', crea + ' créations différentes sur 36');
    const per = F.de === 0 && F.a === 11 ? 'janvier – décembre 2026' : (F.de === F.a ? MOISL[F.de] + ' 2026' : MOISL[F.de] + ' – ' + MOISL[F.a] + ' 2026');
    const parts = [per]; if (F.c >= 0) parts.push(L.canaux[F.c]); if (F.f >= 0) parts.push(L.familles[F.f]); if (F.z >= 0) parts.push(L.zones[F.z]);
    set('selection', parts.join(' · '));

    // 1. mensuel par canal (12 mois, période en surbrillance)
    const M = L.canaux.map((_, c) => MOIS.map((_, mo) => A.filter(r => r.c === c && r.mo === mo).reduce((s, r) => s + r.m, 0)));
    chart('gMois', {
      type: 'bar',
      data: { labels: MOIS, datasets: L.canaux.map((nom, c) => ({ label: nom, data: M[c], backgroundColor: MOIS.map((_, mo) => mo >= F.de && mo <= F.a ? COL_CAN[c] : COL_CAN[c] + '33'), borderRadius: 2, maxBarThickness: 46 })) },
      options: { scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, grid, border: { display: false }, ticks: { callback: v => keur(v), maxTicksLimit: 5 } } }, plugins: { tooltip: { callbacks: { label: x => x.dataset.label + ' : ' + eur(x.raw) } } } }
    });
    const lg = $('legMois'); if (lg) lg.innerHTML = L.canaux.map((nom, c) => `<span><i style="background:${COL_CAN[c]}"></i>${nom}</span>`).join('');

    // 2. rythme hebdomadaire + temps forts
    const Wk = Array.from({ length: NW }, () => 0); A.forEach(r => Wk[r.w] += r.m);
    const lab = Array.from({ length: NW }, (_, w) => { const d = jour(Math.max(0, w * 7 - 3)); return d.getUTCDate() + ' ' + MOIS[d.getUTCMonth()]; });
    const moy = caA / (363 / 7);
    const pk = TF.map(t => { const ws = Math.floor((t.b + 3) / 7); return ws; });
    chart('gSem', {
      type: 'line',
      data: { labels: lab, datasets: [{ data: Wk, borderColor: C.encre, borderWidth: 1.6, pointRadius: Wk.map((_, w) => pk.includes(w) ? 4 : 0), pointBackgroundColor: C.rose, pointBorderColor: C.rose, tension: .3, fill: { target: 'origin', above: 'rgba(168,135,90,.10)' }, segment: { borderColor: s => { const mo = jour(s.p1DataIndex * 7 - 3).getUTCMonth(); return mo >= F.de && mo <= F.a ? C.encre : 'rgba(34,31,32,.25)'; } } }, { data: Wk.map(() => moy), borderColor: C.or, borderDash: [4, 4], borderWidth: 1, pointRadius: 0 }] },
      options: { scales: { x: { grid: { display: false }, ticks: { maxTicksLimit: PRINT ? 6 : 8, maxRotation: 0 } }, y: { grid, border: { display: false }, beginAtZero: true, ticks: { callback: v => keur(v), maxTicksLimit: 5 } } }, plugins: { tooltip: { callbacks: { title: x => 'Semaine du ' + x[0].label, label: x => x.datasetIndex ? 'Semaine moyenne : ' + eur(x.raw) : eur(x.raw) } } } }
    });
    const tf = $('tempsForts');
    if (tf) tf.innerHTML = TF.map(t => {
      const v = A.filter(r => r.j >= t.a && r.j <= t.b).reduce((s, r) => s + r.m, 0);
      const nbj = t.b - t.a + 1, x = moy ? v / (moy * nbj / 7) : 0;
      return `<div class="tf"><div class="tfn">${t.nom}</div><div class="tfq">${t.quand}</div><div class="tfv">${keur(v)}</div><div class="tfx">${x ? x.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' fois le rythme ordinaire' : '—'}</div></div>`;
    }).join('');

    // 3. canal
    const parC = L.canaux.map((_, c) => S.filter(r => r.c === c));
    const caC = parC.map(a => a.reduce((s, r) => s + r.m, 0));
    chart('gCanal', {
      type: 'doughnut',
      data: { labels: L.canaux, datasets: [{ data: caC, backgroundColor: COL_CAN, borderColor: '#FFFDF9', borderWidth: 2 }] },
      options: { cutout: '68%', plugins: { tooltip: { callbacks: { label: x => x.label + ' : ' + eur(x.raw) } } } }
    });
    const lc = $('legCanal'); if (lc) lc.innerHTML = L.canaux.map((nom, c) => `<div class="li"><i style="background:${COL_CAN[c]}"></i><span class="ln">${nom}</span><span class="lv">${keur(caC[c])}</span><span class="lp">${ca ? pct(caC[c] / ca) : '—'}</span></div>`).join('');
    set('centreCanal', keur(ca));

    // 4. famille
    const caF = L.familles.map((_, f) => S.filter(r => r.f === f).reduce((s, r) => s + r.m, 0));
    chart('gFam', {
      type: 'bar',
      data: { labels: L.familles, datasets: [{ data: caF, backgroundColor: COL_FAM, borderRadius: 2, maxBarThickness: 26 }] },
      options: { indexAxis: 'y', layout: { padding: { right: PRINT ? 70 : 96 } }, scales: { x: { display: false, beginAtZero: true }, y: { grid: { display: false }, border: { display: false } } }, plugins: { etiquettes: { fmt: v => keur(v) + (ca ? '  ·  ' + pct(v / ca) : '') }, tooltip: { callbacks: { label: x => eur(x.raw) } } } }
    });

    // 5. panier moyen par canal
    const pm = parC.map((a, c) => a.length ? caC[c] / a.length : null);
    chart('gPanier', {
      type: 'bar',
      data: { labels: L.canaux, datasets: [{ data: pm, backgroundColor: COL_CAN, borderRadius: 2, maxBarThickness: 26 }] },
      options: { indexAxis: 'y', layout: { padding: { right: PRINT ? 50 : 70 } }, scales: { x: { display: false, beginAtZero: true, type: 'logarithmic', min: 50 }, y: { grid: { display: false }, border: { display: false } } }, plugins: { etiquettes: { fmt: v => eur(v) }, tooltip: { callbacks: { label: x => 'Panier moyen : ' + eur(x.raw) + ' (' + nf.format(parC[x.dataIndex].length) + ' commandes)' } } } }
    });

    // 6. livraisons à l'heure par zone
    const zs = [1, 2, 3, 4, 5];
    const tz = zs.map(z => { const a = S.filter(r => r.z === z && r.t >= 0); return a.length ? a.filter(r => r.t === 1).length / a.length : null; });
    const nz = zs.map(z => S.filter(r => r.z === z && r.t >= 0).length);
    chart('gLiv', {
      type: 'bar',
      data: { labels: zs.map(z => L.zones[z]), datasets: [{ data: tz.map(v => v == null ? null : v * 100), backgroundColor: tz.map(v => v != null && v < .95 ? C.rose : C.sauge), borderRadius: 2, maxBarThickness: 22 }] },
      options: { indexAxis: 'y', layout: { padding: { right: PRINT ? 44 : 60 } }, scales: { x: { min: 70, max: 100, grid, border: { display: false }, ticks: { callback: v => v + ' %', maxTicksLimit: 4 } }, y: { grid: { display: false }, border: { display: false } } }, plugins: { etiquettes: { fmt: v => v.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' %' }, tooltip: { callbacks: { label: x => pct(x.raw / 100) + ' à l\'heure sur ' + nf.format(nz[x.dataIndex]) + ' livraisons' } } } }
    });

    // 7. top 10
    const agg = P.map((p, i) => ({ i, p, ca: 0, q: 0 }));
    S.forEach(r => { agg[r.p].ca += r.m; agg[r.p].q += r.q; });
    const top = agg.filter(a => a.ca > 0).sort((a, b) => b.ca - a.ca).slice(0, 10);
    const mx = top.length ? top[0].ca : 1;
    const tb = $('top');
    if (tb) tb.innerHTML = top.length ? top.map((a, k) => `<tr><td class="rg">${k + 1}</td><td class="cr">${PRINT ? '' : `<img src="assets/img/${a.p.h}.jpg" alt="">`}<div><div class="crn">${a.p.n}</div><div class="crf">${L.familles[a.p.f]} · dès ${eur(a.p.px)}</div></div></td><td class="nb">${nf.format(a.q)}</td><td class="nb ca">${keur(a.ca)}<div class="barre"><span style="width:${(a.ca / mx * 100).toFixed(1)}%"></span></div></td><td class="nb pc">${ca ? pct(a.ca / ca) : ''}</td></tr>`).join('') : '<tr><td colspan="5" class="vide">Aucune vente pour cette sélection.</td></tr>';
    document.body.dataset.rendu = String(Date.now());
  }

  // filtres
  function initFiltres() {
    const opt = (id, labels, tous) => { const s = $(id); if (!s) return; s.innerHTML = (tous ? `<option value="-1">${tous}</option>` : '') + labels.map((l, i) => `<option value="${i}">${l}</option>`).join(''); };
    opt('fDe', MOISL); opt('fA', MOISL); opt('fCanal', L.canaux, 'Tous les canaux'); opt('fFam', L.familles, 'Toutes les familles'); opt('fZone', L.zones, 'Toutes les zones');
    if (!$('fDe')) return;
    const sync = () => { $('fDe').value = F.de; $('fA').value = F.a; $('fCanal').value = F.c; $('fFam').value = F.f; $('fZone').value = F.z; document.querySelectorAll('#chips button').forEach(b => b.classList.toggle('on', +b.dataset.de === F.de && +b.dataset.a === F.a)); };
    $('fDe').onchange = e => { F.de = +e.target.value; if (F.a < F.de) F.a = F.de; sync(); rendre(); };
    $('fA').onchange = e => { F.a = +e.target.value; if (F.de > F.a) F.de = F.a; sync(); rendre(); };
    $('fCanal').onchange = e => { F.c = +e.target.value; rendre(); };
    $('fFam').onchange = e => { F.f = +e.target.value; rendre(); };
    $('fZone').onchange = e => { F.z = +e.target.value; rendre(); };
    document.querySelectorAll('#chips button').forEach(b => b.onclick = () => { F.de = +b.dataset.de; F.a = +b.dataset.a; sync(); rendre(); });
    $('raz').onclick = () => { Object.assign(F, { de: 0, a: 11, c: -1, f: -1, z: -1 }); sync(); rendre(); };
    sync();
  }
  window.LCH_F = F; window.LCH_rendre = rendre;
  document.fonts.ready.then(() => { initFiltres(); rendre(); });
})();
