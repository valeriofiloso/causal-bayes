/* ==========================================================================
   Bayesian Causal Inference — Interactive Study Companion (app.js)
   Li, Ding & Mealli (2023), Phil. Trans. R. Soc. A 381: 20220153
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     1. TWO-STATE SYSTEM-AWARE COLOR-SCHEME TOGGLE (Modern Web Guidance)
     ------------------------------------------------------------------------ */
  const metaScheme = document.querySelector('meta[name="color-scheme"]');
  const themeBtn = document.getElementById('theme-toggle');

  function getStoredScheme() {
    try {
      return localStorage.getItem('color-scheme');
    } catch (_) {
      return null;
    }
  }

  function getSystemScheme() {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function getRenderedScheme() {
    const stored = getStoredScheme();
    if (stored === 'light' || stored === 'dark') return stored;
    const currentMeta = metaScheme ? metaScheme.content : 'light dark';
    if (currentMeta === 'light' || currentMeta === 'dark') return currentMeta;
    return getSystemScheme();
  }

  if (themeBtn && metaScheme) {
    themeBtn.addEventListener('click', () => {
      const currentRendered = getRenderedScheme();
      const target = currentRendered === 'dark' ? 'light' : 'dark';
      const sys = getSystemScheme();

      if (target === sys) {
        try {
          localStorage.removeItem('color-scheme');
        } catch (_) { /* ignore */ }
        metaScheme.content = 'light dark';
      } else {
        try {
          localStorage.setItem('color-scheme', target);
        } catch (_) { /* ignore */ }
        metaScheme.content = target;
      }
    });

    window.addEventListener('storage', (e) => {
      if (e.key === 'color-scheme') {
        metaScheme.content = e.newValue ?? 'light dark';
      }
    });
  }

  /* Range slider progress helper for @supports not (accent-color: auto) */
  function syncRangeProgress(el) {
    const min = Number(el.min || 0);
    const max = Number(el.max || 100);
    const val = Number(el.value);
    const pct = ((val - min) / (max - min)) * 100;
    el.style.setProperty('--progress', `${pct.toFixed(1)}%`);
  }

  document.querySelectorAll('input[type="range"]').forEach((el) => {
    syncRangeProgress(el);
    el.addEventListener('input', () => syncRangeProgress(el));
  });

  /* ------------------------------------------------------------------------
     2. FIGURE 1 SANDBOX: COVARIATE OVERLAP VS. BAYESIAN PRIORS (EXAMPLE 4.1)
     ------------------------------------------------------------------------ */
  let currentModel = 'bart';
  let overlapPct = 15;

  function mulberry32(a) {
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const rand = mulberry32(20230153);
  function randn() {
    let u = 0, v = 0;
    while (u === 0) u = rand();
    while (v === 0) v = rand();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  }

  const baseTreated = Array.from({ length: 38 }, () => ({ zx: randn(), eps: randn() * 1.1 }));
  const baseControl = Array.from({ length: 38 }, () => ({ zx: randn(), eps: randn() * 1.1 }));

  function normPdf(x, mu, sd) {
    const z = (x - mu) / sd;
    return Math.exp(-0.5 * z * z);
  }

  function renderFigure1() {
    const svgOut = document.getElementById('svg-outcomes');
    const svgCate = document.getElementById('svg-cate');
    if (!svgOut || !svgCate) return;

    const W = 360, H = 195;
    const pad = { l: 36, r: 14, t: 16, b: 28 };
    const plotW = W - pad.l - pad.r;
    const plotH = H - pad.t - pad.b;

    const sx = (x) => pad.l + ((x - 15) / (80 - 15)) * plotW;
    const syOut = (y) => pad.t + ((14 - y) / (14 - -16)) * plotH;
    const syCate = (y) => pad.t + ((16 - y) / (16 - -8)) * plotH;

    const t = overlapPct / 100;
    const mu1 = 34 + t * 13.0;
    const mu0 = 61 - t * 13.0;
    const sd = 7.8;

    const xs = [];
    for (let x = 17; x <= 78; x += 1.5) xs.push(x);

    const curve = xs.map((x) => {
      const trueY1 = 15 - 0.3 * x;
      const trueY0 = 10 - 0.3 * x;
      const d1 = normPdf(x, mu1, sd);
      const d0 = normPdf(x, mu0, sd);

      let m1 = trueY1, m0 = trueY0, sd1 = 0.6, sd0 = 0.6;

      if (currentModel === 'linear') {
        m1 = trueY1;
        m0 = trueY0;
        sd1 = 0.35 + 0.015 * Math.abs(x - mu1);
        sd0 = 0.35 + 0.015 * Math.abs(x - mu0);
      } else if (currentModel === 'bart') {
        const maxT = mu1 + 1.55 * sd, minT = mu1 - 1.65 * sd;
        const maxC = mu0 + 1.65 * sd, minC = mu0 - 1.55 * sd;
        const effX1 = Math.max(minT, Math.min(maxT, x));
        const effX0 = Math.max(minC, Math.min(maxC, x));
        const step1 = Math.round(effX1 / 3.2) * 3.2;
        const step0 = Math.round(effX0 / 3.2) * 3.2;
        m1 = 15 - 0.3 * (0.72 * effX1 + 0.28 * step1);
        m0 = 10 - 0.3 * (0.72 * effX0 + 0.28 * step0);
        sd1 = 0.95 + 0.35 * (1 - d1);
        sd0 = 0.95 + 0.35 * (1 - d0);
      } else {
        const blend1 = d1 > 0.18 ? 1 : 0.45 + 0.55 * (d1 / 0.18);
        const blend0 = d0 > 0.18 ? 1 : 0.45 + 0.55 * (d0 / 0.18);
        m1 = trueY1 * blend1;
        m0 = trueY0 * blend0;
        sd1 = 0.55 + 4.4 * Math.pow(1 - Math.min(1, d1 * 1.35), 2.1);
        sd0 = 0.55 + 4.4 * Math.pow(1 - Math.min(1, d0 * 1.35), 2.1);
      }

      const cateMean = m1 - m0;
      const cateHalfWidth = 1.96 * Math.sqrt(sd1 * sd1 + sd0 * sd0) * 0.72;
      return {
        x, m1, m0, sd1, sd0,
        cateMean,
        cateLo: cateMean - cateHalfWidth,
        cateHi: cateMean + cateHalfWidth
      };
    });

    const pts1 = baseTreated
      .map((p) => ({ x: mu1 + p.zx * sd, y: 15 - 0.3 * (mu1 + p.zx * sd) + p.eps }))
      .filter((p) => p.x >= 17 && p.x <= 78);

    const pts0 = baseControl
      .map((p) => ({ x: mu0 + p.zx * sd, y: 10 - 0.3 * (mu0 + p.zx * sd) + p.eps }))
      .filter((p) => p.x >= 17 && p.x <= 78);

    const buildBand = (arr, loFn, hiFn) => {
      const up = arr.map((d, i) => `${i === 0 ? 'M' : 'L'}${sx(d.x).toFixed(1)},${hiFn(d).toFixed(1)}`).join(' ');
      const dn = arr.slice().reverse().map((d) => `L${sx(d.x).toFixed(1)},${loFn(d).toFixed(1)}`).join(' ');
      return `${up} ${dn} Z`;
    };
    const buildLine = (arr, yFn) =>
      arr.map((d, i) => `${i === 0 ? 'M' : 'L'}${sx(d.x).toFixed(1)},${yFn(d).toFixed(1)}`).join(' ');

    const overlapLeft = sx(Math.max(17, 47.5 - (6 + t * 18)));
    const overlapRight = sx(Math.min(78, 47.5 + (6 + t * 18)));

    svgOut.innerHTML = `
      <rect x="${overlapLeft.toFixed(1)}" y="${pad.t}" width="${Math.max(4, overlapRight - overlapLeft).toFixed(1)}" height="${plotH}" fill="var(--success)" fill-opacity="0.1" />
      ${[-10, 0, 10].map((yv) => `
        <line x1="${pad.l}" y1="${syOut(yv).toFixed(1)}" x2="${W - pad.r}" y2="${syOut(yv).toFixed(1)}" stroke="var(--card-border)" stroke-dasharray="2,2" />
        <text x="${pad.l - 6}" y="${(syOut(yv) + 4).toFixed(1)}" text-anchor="end" font-size="12" fill="var(--muted-foreground)">${yv}</text>
      `).join('')}
      ${[25, 50, 75].map((xv) => `
        <text x="${sx(xv).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">X=${xv}</text>
      `).join('')}
      <path d="${buildBand(curve, (d) => syOut(d.m1 - 1.4 * d.sd1), (d) => syOut(d.m1 + 1.4 * d.sd1))}" fill="var(--chart-1)" fill-opacity="0.18" />
      <path d="${buildBand(curve, (d) => syOut(d.m0 - 1.4 * d.sd0), (d) => syOut(d.m0 + 1.4 * d.sd0))}" fill="var(--chart-2)" fill-opacity="0.18" />
      <path d="${buildLine(curve, (d) => syOut(d.m1))}" fill="none" stroke="var(--chart-1)" stroke-width="2.1" />
      <path d="${buildLine(curve, (d) => syOut(d.m0))}" fill="none" stroke="var(--chart-2)" stroke-width="2.1" />
      ${pts1.map((p) => `<circle cx="${sx(p.x).toFixed(1)}" cy="${syOut(p.y).toFixed(1)}" r="2.5" fill="var(--chart-1)" fill-opacity="0.88" />`).join('')}
      ${pts0.map((p) => `<circle cx="${sx(p.x).toFixed(1)}" cy="${syOut(p.y).toFixed(1)}" r="2.5" fill="none" stroke="var(--chart-2)" stroke-width="1.4" />`).join('')}
      <line x1="${pad.l}" y1="${pad.t + plotH}" x2="${W - pad.r}" y2="${pad.t + plotH}" stroke="var(--border)" />
      <line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${pad.t + plotH}" stroke="var(--border)" />
    `;

    svgCate.innerHTML = `
      <rect x="${overlapLeft.toFixed(1)}" y="${pad.t}" width="${Math.max(4, overlapRight - overlapLeft).toFixed(1)}" height="${plotH}" fill="var(--success)" fill-opacity="0.1" />
      ${[-5, 0, 5, 10, 15].map((yv) => `
        <line x1="${pad.l}" y1="${syCate(yv).toFixed(1)}" x2="${W - pad.r}" y2="${syCate(yv).toFixed(1)}" stroke="var(--card-border)" stroke-dasharray="${yv === 5 ? '0' : '2,2'}" />
        <text x="${pad.l - 6}" y="${(syCate(yv) + 4).toFixed(1)}" text-anchor="end" font-size="12" fill="var(--muted-foreground)">${yv}</text>
      `).join('')}
      <line x1="${pad.l}" y1="${syCate(5).toFixed(1)}" x2="${W - pad.r}" y2="${syCate(5).toFixed(1)}" stroke="var(--muted-foreground)" stroke-dasharray="4,3" stroke-width="1.3" />
      ${[25, 50, 75].map((xv) => `
        <text x="${sx(xv).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">X=${xv}</text>
      `).join('')}
      <path d="${buildBand(curve, (d) => syCate(Math.max(-8, d.cateLo)), (d) => syCate(Math.min(16, d.cateHi)))}" fill="var(--chart-3)" fill-opacity="0.22" />
      <path d="${buildLine(curve, (d) => syCate(Math.max(-8, Math.min(16, d.cateMean))))}" fill="none" stroke="var(--chart-3)" stroke-width="2.3" />
      <line x1="${pad.l}" y1="${pad.t + plotH}" x2="${W - pad.r}" y2="${pad.t + plotH}" stroke="var(--border)" />
      <line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${pad.t + plotH}" stroke="var(--border)" />
    `;

    const badge = document.getElementById('overlap-badge');
    if (badge) {
      if (overlapPct < 30) badge.textContent = 'Poor (Paper Fig. 1)';
      else if (overlapPct < 70) badge.textContent = 'Moderate';
      else badge.textContent = 'High (Near-RCT)';
    }

    const insight = document.getElementById('fig1-insight');
    if (insight) {
      if (overlapPct >= 70) {
        insight.innerHTML =
          '<strong>Design stage wins:</strong> With strong covariate overlap (green zone), Linear, BART, and Gaussian Process priors converge to the true CATE (5.0) and sensitivity to prior specification disappears.';
      } else if (currentModel === 'linear') {
        insight.innerHTML =
          '<strong>Linear prior warning (§4b):</strong> Extrapolates straight lines into non-overlapping tails with razor-thin credible bands—deceptively overconfident if the true outcome surface bends.';
      } else if (currentModel === 'bart') {
        insight.innerHTML =
          '<strong>BART warning (Example 4.1, p. 9):</strong> Tree step-functions flatten outside each arm’s support, yielding biased tail CATE with <em>nearly constant-width</em> error bars—underestimating uncertainty where overlap fails.';
      } else {
        insight.innerHTML =
          '<strong>Gaussian Process (§4b):</strong> Smooth kernel trades tail reversion for <em>adaptively widening</em> 95% credible intervals wherever one treatment group runs out of observations—honestly flagging lack of overlap.';
      }
    }
  }

  document.querySelectorAll('.model-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentModel = btn.dataset.model;
      document.querySelectorAll('.model-btn').forEach((b) =>
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false')
      );
      renderFigure1();
    });
  });

  const overlapSlider = document.getElementById('overlap-slider');
  if (overlapSlider) {
    overlapSlider.addEventListener('input', (e) => {
      overlapPct = Number(e.target.value);
      renderFigure1();
    });
  }

  /* ------------------------------------------------------------------------
     3. ACCESSIBLE 5-TAB EXPLORER + FIND-IN-PAGE SYNC + EDGE FADE FALLBACK
     ------------------------------------------------------------------------ */
  const tablist = document.getElementById('main-tablist');
  if (tablist) {
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    const panels = tabs.map((tab) => document.querySelector(`[role="tabpanel"][aria-labelledby="${tab.id}"]`));

    function selectTab(nextTab, moveFocus) {
      tabs.forEach((tab, idx) => {
        const isSelected = tab === nextTab;
        tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
        tab.setAttribute('tabindex', isSelected ? '0' : '-1');
        const panel = panels[idx];
        if (!panel) return;
        if (isSelected) {
          panel.removeAttribute('hidden');
        } else {
          panel.setAttribute('hidden', 'until-found');
        }
      });
      if (moveFocus) nextTab.focus();
      try {
        nextTab.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' });
      } catch (_) {
        nextTab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => selectTab(tab, false));
      tab.addEventListener('keydown', (e) => {
        let nextIdx = null;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = tabs.length - 1;
        if (nextIdx !== null) {
          e.preventDefault();
          selectTab(tabs[nextIdx], true);
        }
      });
    });

    const tabsRoot = document.getElementById('tabs-root');
    if (tabsRoot) {
      tabsRoot.addEventListener('beforematch', (e) => {
        const matchedPanel = e.target.closest('[role="tabpanel"]');
        if (!matchedPanel) return;
        const idx = panels.indexOf(matchedPanel);
        if (idx !== -1) selectTab(tabs[idx], false);
      });
    }

    if (!CSS.supports('animation-timeline', 'scroll()') && tabs.length > 1) {
      const first = tabs[0], last = tabs[tabs.length - 1];
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach(({ target, intersectionRatio }) => {
            tablist.classList.toggle(target === first ? 'more-start' : 'more-end', intersectionRatio < 1);
          });
        },
        { root: tablist, threshold: 1, rootMargin: '1px' }
      );
      io.observe(first);
      io.observe(last);
    }
  }

  /* ------------------------------------------------------------------------
     4. TAB 1: POTENTIAL OUTCOMES SCIENCE TABLE, ESTIMANDS & CORRELATION RHO
     ------------------------------------------------------------------------ */
  let activeEstimand = 'SATE';
  let rhoVal = 0;

  const units = [
    { id: 1, x: 'Low', z: 1, y1: 8.2, y0: null, imp0: 4.8 },
    { id: 2, x: 'Low', z: 0, y1: null, y0: 4.5, imp1: 8.0 },
    { id: 3, x: 'Mid', z: 1, y1: 9.4, y0: null, imp0: 5.2 },
    { id: 4, x: 'Mid', z: 0, y1: null, y0: 5.0, imp1: 9.1 },
    { id: 5, x: 'High', z: 1, y1: 11.5, y0: null, imp0: 6.1 },
    { id: 6, x: 'High', z: 0, y1: null, y0: 6.3, imp1: 11.4 }
  ];

  const estInfo = {
    SATE: {
      title: 'SATE — Sample Average Treatment Effect (τˢ)',
      body: 'Average of individual effects (1/N)∑[Yᵢ(1) − Yᵢ(0)] in <em>this finite sample</em>. Requires imputing Yᵢᵐⁱˢ via Data Augmentation—so its posterior uncertainty <strong>shrinks as ρ increases</strong>!'
    },
    MATE: {
      title: 'MATE — Mixed Average Treatment Effect (τᴹ)',
      body: 'Average of expected CATE over observed sample covariates: (1/N)∑ τ(Xᵢ; θ_Y). <strong>What most Bayesian causal papers actually compute!</strong> Avoids modeling P(X) and is invariant to unidentifiable ρ.'
    },
    PATE: {
      title: 'PATE — Population Average Treatment Effect (τᴾ)',
      body: 'Super-population effect ∫ τ(x; θ_Y) dF(x; θ_X). Has the <strong>widest posterior uncertainty</strong> because uncertainty in P(X) must also be propagated (e.g., via Bayesian bootstrap).'
    },
    CATE: {
      title: 'CATE — Conditional Average Treatment Effect τ(x)',
      body: 'Subgroup causal effect E[Y(1) − Y(0) | X = x] = μ₁(x) − μ₀(x). Distinct from noisy individual ITE τᵢ! Outcome modeling (BART / BCF) makes CATE natural under Bayes.'
    }
  };

  function renderTab1() {
    const tbody = document.getElementById('science-tbody');
    if (!tbody) return;

    tbody.innerHTML = units
      .map((u) => {
        const adjShift = rhoVal * 0.35 * (u.id % 2 === 0 ? -1 : 1);
        const y1Disp = u.y1 !== null
          ? `<strong>${u.y1.toFixed(1)}</strong>`
          : `<span class="imputed-chip" title="Posterior predictive imputation">? ${(u.imp1 + adjShift).toFixed(1)}</span>`;
        const y0Disp = u.y0 !== null
          ? `<strong>${u.y0.toFixed(1)}</strong>`
          : `<span class="imputed-chip" title="Posterior predictive imputation">? ${(u.imp0 + adjShift).toFixed(1)}</span>`;
        const eff = (u.y1 !== null ? u.y1 - (u.imp0 + adjShift) : (u.imp1 + adjShift) - u.y0).toFixed(1);
        const rowStyle = activeEstimand === 'CATE' && u.x === 'High' ? 'style="background: var(--secondary)"' : '';
        return `
          <tr ${rowStyle}>
            <td class="mono">i=${u.id}</td>
            <td>${u.x}</td>
            <td class="mono">${u.z}</td>
            <td class="mono">${y1Disp}</td>
            <td class="mono">${y0Disp}</td>
            <td class="mono muted">+${eff}</td>
          </tr>
        `;
      })
      .join('');

    const info = estInfo[activeEstimand];
    const estBox = document.getElementById('estimand-box');
    if (estBox) {
      estBox.innerHTML = `<div style="font-weight:600; margin-bottom:0.25rem">${info.title}</div><p class="muted" style="font-size:0.82rem">${info.body}</p>`;
    }

    const svg = document.getElementById('svg-posteriors');
    if (!svg) return;

    const sdSate = Math.max(0.16, 0.42 * Math.sqrt(Math.max(0.08, 1 - 0.82 * rhoVal)));
    const sdMate = 0.48;
    const sdPate = 0.66;
    const mean = 4.2;

    const W = 380, H = 190;
    const padL = 24, padR = 16, padT = 24, padB = 28;
    const pw = W - padL - padR, ph = H - padT - padB;
    const xMin = 1.8, xMax = 6.6;
    const sx = (v) => padL + ((v - xMin) / (xMax - xMin)) * pw;
    const maxPdf = 1 / (0.16 * Math.sqrt(2 * Math.PI));
    const sy = (d) => padT + ph - (d / maxPdf) * (ph * 0.9);

    function curvePath(mu, sd) {
      const pts = [];
      for (let v = xMin; v <= xMax; v += 0.05) {
        const z = (v - mu) / sd;
        const dens = (1 / (sd * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * z * z);
        pts.push(`${pts.length === 0 ? 'M' : 'L'}${sx(v).toFixed(1)},${sy(dens).toFixed(1)}`);
      }
      return pts.join(' ');
    }

    const swSate = activeEstimand === 'SATE' ? 2.8 : 1.6;
    const swMate = activeEstimand === 'MATE' || activeEstimand === 'CATE' ? 2.8 : 1.6;
    const swPate = activeEstimand === 'PATE' ? 2.8 : 1.6;

    svg.innerHTML = `
      <text x="${padL}" y="16" font-size="12" fill="var(--muted-foreground)">Posterior Density (Uncertainty: SATE ≤ MATE ≤ PATE)</text>
      ${[2.5, 3.5, 4.2, 5.0, 6.0].map((xv) => `
        <line x1="${sx(xv).toFixed(1)}" y1="${padT}" x2="${sx(xv).toFixed(1)}" y2="${padT + ph}" stroke="var(--card-border)" stroke-dasharray="2,2" />
        <text x="${sx(xv).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">${xv.toFixed(1)}</text>
      `).join('')}
      <path d="${curvePath(mean, sdPate)}" fill="none" stroke="var(--chart-2)" stroke-width="${swPate}" stroke-dasharray="4,2" />
      <path d="${curvePath(mean, sdMate)}" fill="none" stroke="var(--chart-1)" stroke-width="${swMate}" />
      <path d="${curvePath(mean, sdSate)}" fill="var(--chart-3)" fill-opacity="0.14" stroke="var(--chart-3)" stroke-width="${swSate}" />
      <line x1="${padL}" y1="${padT + ph}" x2="${W - padR}" y2="${padT + ph}" stroke="var(--border)" />
      <g transform="translate(${W - 135}, ${padT + 8})">
        <line x1="0" y1="6" x2="16" y2="6" stroke="var(--chart-3)" stroke-width="2.4" />
        <text x="22" y="10" font-size="12" fill="var(--foreground)">SATE (ρ-sensitive)</text>
        <line x1="0" y1="24" x2="16" y2="24" stroke="var(--chart-1)" stroke-width="2.2" />
        <text x="22" y="28" font-size="12" fill="var(--foreground)">MATE (fixed X)</text>
        <line x1="0" y1="42" x2="16" y2="42" stroke="var(--chart-2)" stroke-width="2" stroke-dasharray="4,2" />
        <text x="22" y="46" font-size="12" fill="var(--foreground)">PATE (widest)</text>
      </g>
    `;
  }

  document.querySelectorAll('.est-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeEstimand = btn.dataset.estimand;
      document.querySelectorAll('.est-btn').forEach((b) =>
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false')
      );
      renderTab1();
    });
  });

  const rhoSlider = document.getElementById('rho-slider');
  if (rhoSlider) {
    rhoSlider.addEventListener('input', (e) => {
      rhoVal = Number(e.target.value);
      const ro = document.getElementById('rho-readout');
      if (ro) ro.textContent = `ρ = ${rhoVal.toFixed(2)}`;
      renderTab1();
    });
  }

  /* ------------------------------------------------------------------------
     5. TAB 2: THE PROPENSITY SCORE PARADOX (4 REGIMES)
     ------------------------------------------------------------------------ */
  let activeRegime = 'orthodox';
  let dimP = 80;

  const regimeContent = {
    orthodox: {
      badge: 'Textbook Bayes (§3b)',
      badgeColor: 'var(--chart-1)',
      title: 'Propensity Score Drops Out Completely',
      points: [
        'Under Ignorability + Prior Independence (<code>θ_Z ⊥ θ_Y</code>), <code>Pr(Z | X; θ_Z)</code> separates from <code>Pr(Y | Z, X; θ_Y)</code>.',
        '<strong>When it works:</strong> Low-dimensional covariates with strong overlap and a flexible, well-specified outcome model.',
        '<strong>Hidden risk:</strong> Under poor overlap or slight misspecification, pure outcome modeling extrapolates silently.'
      ]
    },
    ric: {
      badge: 'High-D / BMA Trap (§4b)',
      badgeColor: 'var(--error)',
      title: 'Regularization-Induced Confounding (“Prior Dogmatism”)',
      points: [
        'With many candidate controls <code>p</code> (BMA, LASSO, spike-and-slab on <code>Y</code> alone), independent priors shrink weak predictors of <code>Y</code>—even if they <em>strongly predict treatment Z</em>!',
        'Linero (2021) showed Prior Independence acts as a dogmatic prior forcing selection bias toward zero as <code>p</code> grows.',
        '<strong>Remedy:</strong> Include <code>ê(X)</code> or couple variable-selection priors across <code>Z</code> and <code>Y</code> (§5b).'
      ]
    },
    feedback: {
      badge: 'Dogmatic Joint-Bayes Trap (§5a)',
      badgeColor: 'var(--warning)',
      title: 'The “Model Feedback” Problem (Zigler et al. 2013)',
      points: [
        'Putting <code>e(X; θ_Z)</code> inside the outcome model and estimating <code>(θ_Z, θ_Y)</code> <em>jointly</em> via full Bayes backfires when <code>Y</code> is misspecified.',
        'Outcome residuals leak backward into the posterior of <code>θ_Z</code>, distorting propensity-score balance and biasing causal effects!'
      ]
    },
    bcf: {
      badge: 'Authors’ Pragmatic Endorsement (§4a, §5a, §8)',
      badgeColor: 'var(--success)',
      title: 'Two-Stage Quasi-Bayes & Bayesian Causal Forests (BCF)',
      points: [
        'Stage 1 estimates <code>ê(X)</code> using only design data <code>(Z, X)</code> (cutting feedback from <code>Y</code>); Stage 2 plugs <code>ê(X)</code> into the Bayesian outcome model.',
        '<strong>BCF (Hahn, Murray & Carvalho 2020):</strong> <code>μ(z, x) = g₁(x, ê(x)) + g₂(x)·z</code> with separate BART priors on prognostic baseline <code>g₁</code> and heterogeneous effect <code>g₂</code>.',
        'Delivers a Bayesian analogue of <strong>double robustness</strong> and benchmark-winning CATE intervals.'
      ]
    }
  };

  function renderTab2() {
    const ricCtrl = document.getElementById('ric-control');
    if (ricCtrl) ricCtrl.classList.toggle('hidden', activeRegime !== 'ric');

    const detail = document.getElementById('regime-detail');
    const info = regimeContent[activeRegime];
    const ricBias = Math.min(95, Math.round((dimP / 150) * 90));

    if (detail && info) {
      detail.innerHTML = `
        <span class="badge" style="border-color:${info.badgeColor}; color:${info.badgeColor}; background:transparent">${info.badge}</span>
        <h3 style="margin-top:0.5rem">${info.title}</h3>
        <ul class="muted" style="padding-left:1.15rem; margin:0.5rem 0; font-size:0.84rem; display:grid; gap:0.45rem">
          ${info.points.map((pt) => `<li>${pt}</li>`).join('')}
        </ul>
        ${
          activeRegime === 'ric'
            ? `<div class="subcard" style="margin-top:0.6rem; font-size:0.8rem">
                 <div style="display:flex; justify-content:space-between; margin-bottom:0.35rem">
                   <span>Induced Confounding Bias Risk (p=${dimP}):</span>
                   <strong style="color:var(--error)">${ricBias}%</strong>
                 </div>
                 <div class="progress-track"><div class="progress-fill" style="inline-size:${ricBias}%; background:var(--error)"></div></div>
               </div>`
            : ''
        }
      `;
    }

    const svg = document.getElementById('svg-factorization');
    if (!svg) return;

    const zOpacity = activeRegime === 'orthodox' ? '0.38' : '1';
    const zStroke = activeRegime === 'orthodox' ? 'var(--border)' : 'var(--chart-2)';

    let arrowBlock = '';
    if (activeRegime === 'orthodox') {
      arrowBlock = `
        <text x="230" y="104" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">✕ Drops out under θ_Z ⊥ θ_Y</text>
        <line x1="184" y1="115" x2="276" y2="115" stroke="var(--border)" stroke-dasharray="4,4" stroke-width="1.6" />
      `;
    } else if (activeRegime === 'ric') {
      arrowBlock = `
        <text x="230" y="100" text-anchor="middle" font-size="12" fill="var(--error)">⚠ Shrinkage drops confounders!</text>
        <line x1="184" y1="115" x2="276" y2="115" stroke="var(--error)" stroke-dasharray="3,3" stroke-width="2" />
      `;
    } else if (activeRegime === 'feedback') {
      arrowBlock = `
        <line x1="184" y1="106" x2="272" y2="106" stroke="var(--chart-2)" stroke-width="2" />
        <polygon points="276,106 268,101 268,111" fill="var(--chart-2)" />
        <line x1="276" y1="126" x2="188" y2="126" stroke="var(--warning)" stroke-width="2.2" />
        <polygon points="184,126 192,121 192,131" fill="var(--warning)" />
        <text x="230" y="95" text-anchor="middle" font-size="12" fill="var(--chart-2)">e(X; θ_Z) enters Y</text>
        <text x="230" y="146" text-anchor="middle" font-size="12" fill="var(--warning)">⚠ Y misspecification corrupts e(X)</text>
      `;
    } else {
      arrowBlock = `
        <line x1="184" y1="114" x2="270" y2="114" stroke="var(--success)" stroke-width="2.5" />
        <polygon points="276,114 267,109 267,119" fill="var(--success)" />
        <line x1="230" y1="98" x2="230" y2="130" stroke="var(--foreground)" stroke-dasharray="3,2" stroke-width="1.6" />
        <text x="230" y="90" text-anchor="middle" font-size="12" fill="var(--success)">Stage 1 → Stage 2 (Cut Feedback)</text>
        <text x="230" y="146" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">ê(X) balances X cleanly</text>
      `;
    }

    svg.innerHTML = `
      <text x="14" y="22" font-size="12" font-weight="600" fill="var(--foreground)">Rubin Factorization: Pr(X; θ_X) · Pr(Z | X; θ_Z) · Pr(Y(1), Y(0) | X; θ_Y)</text>
      <g opacity="${zOpacity}">
        <rect x="14" y="68" width="168" height="90" rx="8" fill="var(--card)" stroke="${zStroke}" stroke-width="1.8" />
        <text x="98" y="93" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Design / Assignment</text>
        <text x="98" y="113" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">Pr(Z = 1 | X; θ_Z)</text>
        <text x="98" y="133" text-anchor="middle" font-size="12" fill="var(--chart-2)">Propensity e(X)</text>
      </g>
      ${arrowBlock}
      <g>
        <rect x="278" y="68" width="168" height="90" rx="8" fill="var(--card)" stroke="var(--chart-1)" stroke-width="1.8" />
        <text x="362" y="93" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Analysis / Outcome</text>
        <text x="362" y="113" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">${
          activeRegime === 'bcf' ? 'g₁(X, ê(X)) + g₂(X)·Z' : 'Pr(Y(1), Y(0) | X; θ_Y)'
        }</text>
        <text x="362" y="133" text-anchor="middle" font-size="12" fill="var(--chart-1)">Posterior of τ</text>
      </g>
      <text x="14" y="188" font-size="12" fill="var(--muted-foreground)">Conditioning on empirical X̂ omits Pr(X; θ_X) → yields MATE (τᴹ).</text>
    `;
  }

  document.querySelectorAll('.regime-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeRegime = btn.dataset.regime;
      document.querySelectorAll('.regime-btn').forEach((b) =>
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false')
      );
      renderTab2();
    });
  });

  const dimSlider = document.getElementById('dim-slider');
  if (dimSlider) {
    dimSlider.addEventListener('input', (e) => {
      dimP = Number(e.target.value);
      const ro = document.getElementById('dim-readout');
      if (ro) ro.textContent = `p = ${dimP}`;
      renderTab2();
    });
  }

  /* ------------------------------------------------------------------------
     6. TAB 3: IV / PRINCIPAL STRATIFICATION & TIME-VARYING TREATMENTS (§7)
     ------------------------------------------------------------------------ */
  document.querySelectorAll('.complex-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.complex;
      document.querySelectorAll('.complex-btn').forEach((b) =>
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false')
      );
      const ivEl = document.getElementById('subview-iv');
      const tmEl = document.getElementById('subview-time');
      if (ivEl) ivEl.classList.toggle('hidden', mode !== 'iv');
      if (tmEl) tmEl.classList.toggle('hidden', mode !== 'time');
    });
  });

  function renderIV() {
    const coInput = document.getElementById('iv-co');
    const atInput = document.getElementById('iv-at');
    const monoInput = document.getElementById('iv-mono');
    if (!coInput || !atInput || !monoInput) return;

    let co = Number(coInput.value);
    let at = Number(atInput.value);
    const mono = monoInput.checked;
    const df = mono ? 0 : 10;
    if (co + at + df > 95) {
      at = Math.max(5, 95 - co - df);
      atInput.value = at;
      syncRangeProgress(atInput);
    }
    const nt = 100 - co - at - df;

    document.getElementById('iv-co-val').textContent = `${co}%`;
    document.getElementById('iv-at-val').textContent = `${at}%`;

    const strata = [
      { label: 'Compliers U=(1,0)', pct: co, color: 'var(--chart-1)' },
      { label: 'Always-Takers U=(1,1)', pct: at, color: 'var(--chart-2)' },
      { label: 'Never-Takers U=(0,0)', pct: nt, color: 'var(--chart-4)' },
      { label: 'Defiers U=(0,1)', pct: df, color: 'var(--error)' }
    ];

    document.getElementById('iv-bars').innerHTML = strata
      .map(
        (s) => `
        <div style="font-size:0.8rem; margin-bottom:0.45rem">
          <div style="display:flex; justify-content:space-between; margin-bottom:0.2rem">
            <span>${s.label}</span><span class="mono">${s.pct}%</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="inline-size:${s.pct}%; background:${s.color}"></div></div>
        </div>
      `
      )
      .join('');

    const cells = [
      {
        head: 'Z = 1, W = 1 (Assigned & Took)',
        mix: `Mixture: <strong>Compliers (${co}%)</strong> + <strong>Always-Takers (${at}%)</strong>`,
        note: 'Bayes imputes latent Uᵢ to disentangle Compliers!'
      },
      {
        head: 'Z = 1, W = 0 (Assigned, Refused)',
        mix: mono ? `Pure: <strong>Never-Takers (${nt}%)</strong>` : `Mixture: Never-Takers (${nt}%) + Defiers (${df}%)`,
        note: mono ? 'Known stratum under Monotonicity.' : 'Ambiguous without Monotonicity.'
      },
      {
        head: 'Z = 0, W = 1 (Control, Took Anyway)',
        mix: mono ? `Pure: <strong>Always-Takers (${at}%)</strong>` : `Mixture: Always-Takers (${at}%) + Defiers (${df}%)`,
        note: mono ? 'Known stratum under Monotonicity.' : 'Ambiguous without Monotonicity.'
      },
      {
        head: 'Z = 0, W = 0 (Control & Untreated)',
        mix: `Mixture: <strong>Compliers (${co}%)</strong> + <strong>Never-Takers (${nt}%)</strong>`,
        note: 'Data augmentation imputes latent Uᵢ (Example 7.1).'
      }
    ];

    document.getElementById('iv-grid').innerHTML = cells
      .map(
        (c) => `
        <div class="subcard" style="font-size:0.8rem">
          <div style="font-weight:600; margin-bottom:0.2rem">${c.head}</div>
          <div style="color:var(--primary); margin-bottom:0.2rem">${c.mix}</div>
          <div class="muted">${c.note}</div>
        </div>
      `
      )
      .join('');
  }

  ['iv-co', 'iv-at', 'iv-mono'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', renderIV);
      el.addEventListener('change', renderIV);
    }
  });

  let activeTMode = 'naive';
  function renderTime() {
    const svg = document.getElementById('svg-time');
    const explain = document.getElementById('time-explain');
    if (!svg || !explain) return;

    const l1Border = activeTMode === 'naive' ? 'var(--error)' : activeTMode === 'omit' ? 'var(--warning)' : 'var(--success)';
    const z1ToL1 = activeTMode === 'naive' ? 'var(--error)' : 'var(--chart-1)';

    svg.innerHTML = `
      <g font-size="12" text-anchor="middle">
        <rect x="15" y="52" width="68" height="40" rx="6" fill="var(--card)" stroke="var(--border)" />
        <text x="49" y="76" fill="var(--foreground)">L₀ (Base)</text>

        <rect x="115" y="52" width="74" height="40" rx="6" fill="var(--card)" stroke="var(--chart-1)" stroke-width="1.8" />
        <text x="152" y="76" font-weight="600" fill="var(--foreground)">Z₁ (Pol 1)</text>

        <rect x="222" y="52" width="80" height="40" rx="6" fill="var(--card)" stroke="${l1Border}" stroke-width="2.2" />
        <text x="262" y="76" font-weight="600" fill="var(--foreground)">L₁ (Interm)</text>

        <rect x="335" y="52" width="74" height="40" rx="6" fill="var(--card)" stroke="var(--chart-1)" stroke-width="1.8" />
        <text x="372" y="76" font-weight="600" fill="var(--foreground)">Z₂ (Pol 2)</text>

        <rect x="436" y="52" width="50" height="40" rx="6" fill="var(--card)" stroke="var(--chart-3)" stroke-width="1.8" />
        <text x="461" y="76" font-weight="600" fill="var(--foreground)">Y</text>
      </g>
      <line x1="83" y1="72" x2="113" y2="72" stroke="var(--muted-foreground)" stroke-width="1.5" />
      <line x1="189" y1="72" x2="220" y2="72" stroke="${z1ToL1}" stroke-width="2" />
      <line x1="302" y1="72" x2="333" y2="72" stroke="var(--muted-foreground)" stroke-width="1.8" />
      <line x1="409" y1="72" x2="434" y2="72" stroke="var(--chart-1)" stroke-width="2" />
      <path d="M 152 52 Q 305 8 458 50" fill="none" stroke="var(--chart-1)" stroke-width="1.6" stroke-dasharray="4,2" />
      <path d="M 262 92 Q 360 132 458 94" fill="none" stroke="${l1Border}" stroke-width="1.8" />
      <text x="305" y="21" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">Direct path Z₁ → Y</text>
      <text x="360" y="136" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">Confounding + Mediated path L₁ → Y</text>
    `;

    if (activeTMode === 'naive') {
      explain.innerHTML =
        '<strong style="color:var(--error)">Why Naive Panel Regression Fails:</strong> Conditioning on post-treatment state <code>L₁</code> blocks the indirect causal pathway <code>Z₁ → L₁ → Y</code> (post-treatment bias).';
    } else if (activeTMode === 'omit') {
      explain.innerHTML =
        '<strong style="color:var(--warning)">Why Dropping L₁ Also Fails:</strong> Omitting <code>L₁</code> leaves period-2 treatment <code>Z₂</code> confounded because <code>L₁</code> drives both <code>Z₂</code> and <code>Y</code>.';
    } else {
      explain.innerHTML =
        '<strong style="color:var(--success)">Bayesian g-Computation (§7b):</strong> Models <code>Pr(Y | Z₁, Z₂, L₀, L₁)</code> and <code>Pr(L₁ | Z₁, L₀)</code> separately and integrates out <code>L₁</code> across posterior draws via Robins’s g-formula (Eq. 7.2)—using flexible priors to avoid the <strong>g-null paradox</strong>.';
    }
  }

  document.querySelectorAll('.tmode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTMode = btn.dataset.tmode;
      document.querySelectorAll('.tmode-btn').forEach((b) =>
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false')
      );
      renderTime();
    });
  });

  /* ------------------------------------------------------------------------
     7. TAB 4: SENSITIVITY E-VALUE CALCULATOR (§6)
     ------------------------------------------------------------------------ */
  function renderEValue() {
    const slider = document.getElementById('rr-slider');
    if (!slider) return;
    const rr = Number(slider.value);
    document.getElementById('rr-val').textContent = `${rr.toFixed(1)}×`;
    const ev = rr + Math.sqrt(rr * (rr - 1));
    document.getElementById('evalue-out').textContent = `${ev.toFixed(2)}×`;
    document.getElementById('evalue-desc').innerHTML =
      `An unmeasured confounder <code>U</code> would have to multiply <em>both</em> treatment odds and outcome risk by at least <strong>${ev.toFixed(2)}×</strong> (beyond observed <code>X</code>) to explain away a <strong>${rr.toFixed(1)}×</strong> observed association.`;
  }

  const rrSlider = document.getElementById('rr-slider');
  if (rrSlider) rrSlider.addEventListener('input', renderEValue);

  /* ------------------------------------------------------------------------
     8. TAB 5: PERSISTENT CHECKLIST FOR DISCUSSION WITH ERASMO
     ------------------------------------------------------------------------ */
  const checkInputs = document.querySelectorAll('.session-check');
  checkInputs.forEach((chk) => {
    const key = `causal-bayes-chk-${chk.dataset.key}`;
    try {
      if (localStorage.getItem(key) === '1') chk.checked = true;
    } catch (_) { /* ignore */ }
    chk.addEventListener('change', () => {
      try {
        if (chk.checked) localStorage.setItem(key, '1');
        else localStorage.removeItem(key);
      } catch (_) { /* ignore */ }
    });
  });

  const resetBtn = document.getElementById('reset-checks');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      checkInputs.forEach((chk) => {
        chk.checked = false;
        try {
          localStorage.removeItem(`causal-bayes-chk-${chk.dataset.key}`);
        } catch (_) { /* ignore */ }
      });
    });
  }

  /* ------------------------------------------------------------------------
     9. INTERACTIVE RESEARCH-DESIGN DECISION FILTER
     ------------------------------------------------------------------------ */
  const decisionAnswers = {
    ate: {
      verdict: 'Stick to Frequentist Design-Based Econometrics (§2, §8)',
      color: 'var(--warning)',
      detail: 'When a clean RCT, DiD, or quasi-experiment targets a single average effect with good overlap, matching / IPW / 2SLS / randomization inference is transparent, avoids prior specification debates, and needs no “Bayes for the sake of being Bayesian.”'
    },
    cate: {
      verdict: 'Use Pragmatic Quasi-Bayes: Bayesian Causal Forests (§4a, §5a)',
      color: 'var(--success)',
      detail: 'Specify μ(z, x) = g₁(x, ê(x)) + g₂(x)·z with Stage-1 estimated propensity score ê(X) and separate BART priors on g₁ and g₂. Gives finite-sample credible intervals for subgroup CATE while cutting model feedback.'
    },
    bma: {
      verdict: 'Use Propensity-Linked / Dependent Variable-Selection Priors (§4b, §5b)',
      color: 'var(--primary)',
      detail: 'Never run naive outcome-only BMA or LASSO for causal effects—it drops variables weak in Y that strongly drive Z (Regularization-Induced Confounding). Couple inclusion odds across the propensity and outcome models (Wang, Parmigiani & Dominici 2012).'
    },
    iv: {
      verdict: 'Use Bayesian Principal Stratification (§7a)',
      color: 'var(--chart-3)',
      detail: 'Model compliance or post-treatment regime Uᵢ = (Wᵢ(1), Wᵢ(0)) as a latent mixture label imputed via data augmentation (Imbens & Rubin 1997; Frangakis & Rubin 2002). Ideal for imperfect policy enforcement, fuzzy thresholds, or truncation by exit/death.'
    },
    spatial: {
      verdict: 'Use Hierarchical Causal Bayes + Explicit Overlap & Confounding Checks (§7b, §8)',
      color: 'var(--chart-4)',
      detail: 'Hierarchical Bayes shines under network/spatial spillovers (SUTVA violations), sparse municipal cells, or sequential policies (Bayesian g-formula). Caution: verify overlap first, and adjust for spatial confounding so spatial random effects do not bias the treatment slope.'
    }
  };

  function renderDecision(key) {
    const info = decisionAnswers[key];
    const box = document.getElementById('decision-result');
    if (!box || !info) return;
    box.innerHTML = `
      <div style="font-weight:700; color:${info.color}; margin-bottom:0.35rem">${info.verdict}</div>
      <p class="muted" style="font-size:0.86rem">${info.detail}</p>
    `;
  }

  document.querySelectorAll('.decision-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.decision-btn').forEach((b) =>
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false')
      );
      renderDecision(btn.dataset.decision);
    });
  });

  /* Initial render */
  renderFigure1();
  renderTab1();
  renderTab2();
  renderIV();
  renderTime();
  renderEValue();
  renderDecision('cate');
})();
