/* ==========================================================================
   Bayesian Causal Inference — Interactive Study Companion (app.js)
   Li, Ding & Mealli (2023), Phil. Trans. R. Soc. A 381: 20220153
   ========================================================================== */

(function () {
  'use strict';

  /* Helper to generate inline clickable term buttons inside dynamic JS strings */
  function T(id, label, isCode) {
    return `<button type="button" class="term-btn${isCode ? ' term-code' : ''}" data-term="${id}">${label}</button>`;
  }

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
        try { localStorage.removeItem('color-scheme'); } catch (_) {}
        metaScheme.content = 'light dark';
      } else {
        try { localStorage.setItem('color-scheme', target); } catch (_) {}
        metaScheme.content = target;
      }
    });

    window.addEventListener('storage', (e) => {
      if (e.key === 'color-scheme') {
        metaScheme.content = e.newValue ?? 'light dark';
      }
    });
  }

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
     2. INTERACTIVE VISUAL CONCEPT MAP & NON-BLOCKING POPOVER DRAWER
     ------------------------------------------------------------------------ */
  const CG = window.CAUSAL_CONCEPTS;
  let activeConceptId = 'potential-outcomes';
  let searchQuery = '';
  let lastTriggerEl = null;

  const drawer = document.getElementById('concept-drawer');
  const hasNativePopover = Object.hasOwn(HTMLElement.prototype, 'popover');

  if (!hasNativePopover) {
    import('https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js').catch(() => {
      /* Offline fallback handled gracefully via .fallback-open class below */
    });
  }

  function getNeighbors(nodeId) {
    const incoming = CG.EDGES.filter((e) => e.to === nodeId).map((e) => ({
      node: CG.NODE_MAP[e.from],
      verb: e.verb
    }));
    const outgoing = CG.EDGES.filter((e) => e.from === nodeId).map((e) => ({
      node: CG.NODE_MAP[e.to],
      verb: e.verb
    }));
    return { incoming, outgoing };
  }

  function buildConceptCardHTML(nodeId, forDrawer) {
    const node = CG.NODE_MAP[nodeId];
    if (!node) return '';
    const lane = CG.LANES[node.lane];
    const { incoming, outgoing } = getNeighbors(nodeId);
    const tourIdx = CG.TOUR.indexOf(nodeId);

    const partsHTML = node.parts
      .map(
        (p) => `
        <div class="decoder-row">
          <span class="decoder-token">${p.token}</span>
          <span>${p.meaning}</span>
        </div>
      `
      )
      .join('');

    const inChips = incoming.length
      ? incoming
          .map(
            (rel) => `
          <button type="button" class="rel-chip" data-select-concept="${rel.node.id}" data-keep-drawer="${forDrawer ? '1' : '0'}">
            <span>← ${rel.node.label}</span>
            <span class="rel-verb">(${rel.verb})</span>
          </button>
        `
          )
          .join('')
      : '<span class="muted" style="font-size:0.78rem">Foundational starting point</span>';

    const outChips = outgoing.length
      ? outgoing
          .map(
            (rel) => `
          <button type="button" class="rel-chip" data-select-concept="${rel.node.id}" data-keep-drawer="${forDrawer ? '1' : '0'}">
            <span class="rel-verb">(${rel.verb})</span>
            <span>${rel.node.label} →</span>
          </button>
        `
          )
          .join('')
      : '<span class="muted" style="font-size:0.78rem">Synthesis / endpoint concept</span>';

    if (forDrawer) {
      return `
        <div class="drawer-shell">
          <div class="drawer-header">
            <div>
              <div style="display:flex; flex-wrap:wrap; gap:0.35rem; align-items:center; margin-bottom:0.35rem">
                <span class="badge" style="border-color:var(${lane.colorVar}); color:var(${lane.colorVar}); background:transparent">${lane.short}</span>
                <span class="badge mono">${node.section}</span>
                ${tourIdx !== -1 ? `<span class="badge">Beginner Step ${tourIdx + 1}/8</span>` : ''}
              </div>
              <h2 id="drawer-title" style="font-size:1.08rem; margin:0">${node.title}</h2>
              <div class="formula-banner" style="margin-top:0.45rem">${node.symbol}</div>
            </div>
            <button type="button" id="drawer-close-btn" class="drawer-close" aria-label="Close definition panel">✕ Close</button>
          </div>

          <div class="subcard">
            <p class="eyebrow">Plain-English Meaning</p>
            <p style="font-size:0.87rem">${node.plain}</p>
          </div>

          <div>
            <p class="eyebrow">Visual Formula / Symbol Decoder</p>
            <div class="decoder-list">${partsHTML}</div>
          </div>

          <div class="subcard">
            <p class="eyebrow">Concrete Economics / Policy Example</p>
            <p class="muted" style="font-size:0.84rem">${node.example}</p>
          </div>

          <div style="display:grid; gap:0.65rem">
            <div>
              <p class="eyebrow" style="margin:0">Builds On (Prerequisites)</p>
              <div class="rel-chip-group">${inChips}</div>
            </div>
            <div>
              <p class="eyebrow" style="margin:0">Connects To (What It Unlocks / Traps / Fixes)</p>
              <div class="rel-chip-group">${outChips}</div>
            </div>
          </div>

          <button type="button" id="jump-to-map-btn" class="pill-btn" style="text-align:center; font-weight:600; border-color:var(--primary); color:var(--primary)">
            Locate “${node.label}” in Full Concept Atlas ↑
          </button>
        </div>
      `;
    }

    /* 3-Column Focused Relationship Flow Stage (Zero crossing lines) */
    const leftCards = incoming.length
      ? incoming
          .map(
            (rel) => `
          <button type="button" class="flow-link-card" data-select-concept="${rel.node.id}" data-keep-drawer="0">
            <span class="flow-link-verb" style="color:var(--chart-1)">← ${rel.verb}</span>
            <span class="flow-link-title">${rel.node.label}</span>
            <span class="mono muted" style="font-size:0.74rem">${rel.node.shortSym || rel.node.symbol}</span>
          </button>
        `
          )
          .join('')
      : '<div class="subcard muted" style="font-size:0.8rem">Foundational starting block—no prior concept required.</div>';

    const rightCards = outgoing.length
      ? outgoing
          .map(
            (rel) => `
          <button type="button" class="flow-link-card" data-select-concept="${rel.node.id}" data-keep-drawer="0">
            <span class="flow-link-verb" style="color:var(--success)">${rel.verb} →</span>
            <span class="flow-link-title">${rel.node.label}</span>
            <span class="mono muted" style="font-size:0.74rem">${rel.node.shortSym || rel.node.symbol}</span>
          </button>
        `
          )
          .join('')
      : '<div class="subcard muted" style="font-size:0.8rem">Synthesis / endpoint concept—applies the upstream ideas.</div>';

    return `
      <div class="flow-side-col">
        <p class="eyebrow" style="margin:0; color:var(--chart-1)">← Builds On (${incoming.length})</p>
        ${leftCards}
      </div>

      <div class="flow-spotlight">
        <div>
          <div style="display:flex; flex-wrap:wrap; gap:0.4rem; align-items:center; margin-bottom:0.4rem">
            <span class="badge" style="border-color:var(${lane.colorVar}); color:var(${lane.colorVar}); background:transparent">${lane.title}</span>
            <span class="badge mono">${node.section}</span>
            ${tourIdx !== -1 ? `<span class="badge">Beginner Tour Step ${tourIdx + 1} of 8</span>` : ''}
          </div>
          <h3 style="font-size:1.12rem; margin-bottom:0.35rem">${node.title}</h3>
          <div class="formula-banner">${node.symbol}</div>
        </div>

        <div class="subcard">
          <p class="eyebrow">In Plain English (Zero Jargon)</p>
          <p style="font-size:0.88rem">${node.plain}</p>
        </div>

        <div>
          <p class="eyebrow">Symbol-by-Symbol Visual Breakdown</p>
          <div class="decoder-list">${partsHTML}</div>
        </div>

        <div class="subcard">
          <p class="eyebrow">Concrete Economics / Policy Example</p>
          <p class="muted" style="font-size:0.84rem">${node.example}</p>
        </div>
      </div>

      <div class="flow-side-col">
        <p class="eyebrow" style="margin:0; color:var(--success)">Leads To / Fixes / Traps → (${outgoing.length})</p>
        ${rightCards}
      </div>
    `;
  }

  function renderConceptMap() {
    const atlas = document.getElementById('atlas-grid');
    const inspector = document.getElementById('map-inspector');
    if (!atlas || !inspector || !CG) return;

    const { incoming, outgoing } = getNeighbors(activeConceptId);
    const inMap = new Map(incoming.map((r) => [r.node.id, r.verb]));
    const outMap = new Map(outgoing.map((r) => [r.node.id, r.verb]));

    const q = searchQuery.trim().toLowerCase();
    const matchesSearch = (n) =>
      !q ||
      n.label.toLowerCase().includes(q) ||
      (n.shortSym && n.shortSym.toLowerCase().includes(q)) ||
      n.symbol.toLowerCase().includes(q) ||
      n.title.toLowerCase().includes(q) ||
      n.plain.toLowerCase().includes(q);

    atlas.innerHTML = CG.LANES.map((lane) => {
      const laneNodes = CG.NODES.filter((n) => n.lane === lane.id).sort((a, b) => a.row - b.row);
      const tilesHTML = laneNodes
        .map((n) => {
          const isSelected = n.id === activeConceptId;
          const isIn = inMap.has(n.id);
          const isOut = outMap.has(n.id);
          const hit = matchesSearch(n);

          const classes = ['atlas-tile'];
          if (isSelected) classes.push('is-selected');
          else if (isIn) classes.push('is-prereq');
          else if (isOut) classes.push('is-next');

          if (q && !hit) classes.push('is-dimmed');
          else if (!q && !isSelected && !isIn && !isOut) classes.push('is-dimmed');

          let relTag = '';
          if (isSelected) relTag = '<span class="atlas-tile-rel">● Active</span>';
          else if (isIn) relTag = `<span class="atlas-tile-rel">← ${inMap.get(n.id)}</span>`;
          else if (isOut) relTag = `<span class="atlas-tile-rel">→ ${outMap.get(n.id)}</span>`;

          return `
            <button type="button" class="${classes.join(' ')}" data-map-node="${n.id}" aria-pressed="${isSelected ? 'true' : 'false'}">
              <span class="atlas-tile-top">
                <span class="atlas-tile-label">${n.label}</span>
                <span class="atlas-tile-sym">${n.shortSym || ''}</span>
              </span>
              ${relTag}
            </button>
          `;
        })
        .join('');

      return `
        <div class="atlas-lane" style="--lane-color: var(${lane.colorVar})">
          <div class="atlas-lane-header">${lane.short}</div>
          ${tilesHTML}
        </div>
      `;
    }).join('');

    inspector.innerHTML = buildConceptCardHTML(activeConceptId, false);

    /* Sync Beginner 8-Step Tour number circles */
    const tourIdx = CG.TOUR.indexOf(activeConceptId);
    document.querySelectorAll('.tour-dot-btn').forEach((btn, idx) => {
      if (idx === tourIdx) btn.setAttribute('aria-current', 'step');
      else btn.removeAttribute('aria-current');
    });
  }

  function openConceptDrawer(termId, triggerEl) {
    if (!CG || !CG.NODE_MAP[termId]) return;
    activeConceptId = termId;
    if (triggerEl) lastTriggerEl = triggerEl;
    renderConceptMap();

    if (!drawer) return;
    drawer.innerHTML = buildConceptCardHTML(termId, true);

    if (typeof drawer.showPopover === 'function') {
      if (!drawer.matches(':popover-open')) {
        drawer.showPopover();
      }
    } else {
      drawer.classList.add('fallback-open');
    }

    const closeBtn = document.getElementById('drawer-close-btn');
    if (closeBtn) {
      closeBtn.focus();
      closeBtn.addEventListener('click', closeConceptDrawer);
    }

    const jumpBtn = document.getElementById('jump-to-map-btn');
    if (jumpBtn) {
      jumpBtn.addEventListener('click', () => {
        closeConceptDrawer();
        const mapSec = document.getElementById('concept-map');
        if (mapSec) mapSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }

  function closeConceptDrawer() {
    if (!drawer) return;
    if (typeof drawer.hidePopover === 'function' && drawer.matches(':popover-open')) {
      drawer.hidePopover();
    }
    drawer.classList.remove('fallback-open');
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus();
    }
  }

  /* Global event delegation for all clickable terms, map nodes, and relationship chips */
  document.addEventListener('click', (e) => {
    const termTrigger = e.target.closest('[data-term]');
    if (termTrigger) {
      e.preventDefault();
      openConceptDrawer(termTrigger.dataset.term, termTrigger);
      return;
    }

    const mapNode = e.target.closest('[data-map-node]');
    if (mapNode) {
      activeConceptId = mapNode.dataset.mapNode;
      renderConceptMap();
      return;
    }

    const relChip = e.target.closest('[data-select-concept]');
    if (relChip) {
      const nextId = relChip.dataset.selectConcept;
      const keepDrawer = relChip.dataset.keepDrawer === '1';
      if (keepDrawer) {
        openConceptDrawer(nextId, lastTriggerEl);
      } else {
        activeConceptId = nextId;
        renderConceptMap();
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      const mapNode = e.target.closest('[data-map-node]');
      if (mapNode) {
        e.preventDefault();
        activeConceptId = mapNode.dataset.mapNode;
        renderConceptMap();
      }
    } else if (e.key === 'Escape' && drawer && drawer.classList.contains('fallback-open')) {
      closeConceptDrawer();
    }
  });

  /* Tour controls & Search input */
  const tourContainer = document.getElementById('tour-steps');
  if (tourContainer && CG) {
    tourContainer.innerHTML = CG.TOUR.map((id, idx) => {
      const n = CG.NODE_MAP[id];
      return `<button type="button" class="tour-dot-btn" data-tour-idx="${idx}" title="Step ${idx + 1}: ${n.title}" aria-label="Step ${idx + 1}: ${n.label}">${idx + 1}</button>`;
    }).join('');

    tourContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tour-idx]');
      if (!btn) return;
      activeConceptId = CG.TOUR[Number(btn.dataset.tourIdx)];
      searchQuery = '';
      const sInput = document.getElementById('concept-search');
      if (sInput) sInput.value = '';
      renderConceptMap();
    });
  }

  const prevTour = document.getElementById('tour-prev');
  const nextTour = document.getElementById('tour-next');
  if (prevTour && nextTour && CG) {
    prevTour.addEventListener('click', () => {
      const idx = CG.TOUR.indexOf(activeConceptId);
      const nextIdx = idx <= 0 ? CG.TOUR.length - 1 : idx - 1;
      activeConceptId = CG.TOUR[nextIdx];
      renderConceptMap();
    });
    nextTour.addEventListener('click', () => {
      const idx = CG.TOUR.indexOf(activeConceptId);
      const nextIdx = idx === -1 || idx >= CG.TOUR.length - 1 ? 0 : idx + 1;
      activeConceptId = CG.TOUR[nextIdx];
      renderConceptMap();
    });
  }

  const searchInput = document.getElementById('concept-search');
  if (searchInput && CG) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const firstHit = CG.NODES.find(
          (n) =>
            n.label.toLowerCase().includes(q) ||
            n.symbol.toLowerCase().includes(q) ||
            n.title.toLowerCase().includes(q)
        );
        if (firstHit) activeConceptId = firstHit.id;
      }
      renderConceptMap();
    });
  }

  /* ------------------------------------------------------------------------
     3. FIGURE 1 SANDBOX: COVARIATE OVERLAP VS. BAYESIAN PRIORS (EXAMPLE 4.1)
        Persistent SVG DOM + requestAnimationFrame (zero innerHTML blink,
        fixed-width badge so slider never shifts under cursor!)
     ------------------------------------------------------------------------ */
  let currentModel = 'bart';
  let overlapPct = 15;
  let fig1RafId = 0;
  let lastInsightKey = '';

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

  const fig1Refs = (function initFigure1SVGs() {
    const svgOut = document.getElementById('svg-outcomes');
    const svgCate = document.getElementById('svg-cate');
    if (!svgOut || !svgCate) return null;

    const W = 360, H = 195;
    const pad = { l: 36, r: 14, t: 16, b: 28 };
    const plotW = W - pad.l - pad.r;
    const plotH = H - pad.t - pad.b;
    const sx = (x) => pad.l + ((x - 15) / (80 - 15)) * plotW;
    const syOut = (y) => pad.t + ((14 - y) / (14 - -16)) * plotH;
    const syCate = (y) => pad.t + ((16 - y) / (16 - -8)) * plotH;

    /* Build static + persistent dynamic SVG nodes ONCE */
    svgOut.innerHTML = `
      <rect id="out-overlap-zone" x="${pad.l}" y="${pad.t}" width="20" height="${plotH}" fill="var(--success)" fill-opacity="0.1" />
      ${[-10, 0, 10].map((yv) => `
        <line x1="${pad.l}" y1="${syOut(yv).toFixed(1)}" x2="${W - pad.r}" y2="${syOut(yv).toFixed(1)}" stroke="var(--card-border)" stroke-dasharray="2,2" />
        <text x="${pad.l - 6}" y="${(syOut(yv) + 4).toFixed(1)}" text-anchor="end" font-size="12" fill="var(--muted-foreground)">${yv}</text>
      `).join('')}
      ${[25, 50, 75].map((xv) => `
        <text x="${sx(xv).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">X=${xv}</text>
      `).join('')}
      <path id="out-band-1" fill="var(--chart-1)" fill-opacity="0.18" />
      <path id="out-band-0" fill="var(--chart-2)" fill-opacity="0.18" />
      <path id="out-line-1" fill="none" stroke="var(--chart-1)" stroke-width="2.1" />
      <path id="out-line-0" fill="none" stroke="var(--chart-2)" stroke-width="2.1" />
      <g id="out-pts-1">${baseTreated.map(() => `<circle r="2.5" fill="var(--chart-1)" fill-opacity="0.88" />`).join('')}</g>
      <g id="out-pts-0">${baseControl.map(() => `<circle r="2.5" fill="none" stroke="var(--chart-2)" stroke-width="1.4" />`).join('')}</g>
      <line x1="${pad.l}" y1="${pad.t + plotH}" x2="${W - pad.r}" y2="${pad.t + plotH}" stroke="var(--border)" />
      <line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${pad.t + plotH}" stroke="var(--border)" />
    `;

    svgCate.innerHTML = `
      <rect id="cate-overlap-zone" x="${pad.l}" y="${pad.t}" width="20" height="${plotH}" fill="var(--success)" fill-opacity="0.1" />
      ${[-5, 0, 5, 10, 15].map((yv) => `
        <line x1="${pad.l}" y1="${syCate(yv).toFixed(1)}" x2="${W - pad.r}" y2="${syCate(yv).toFixed(1)}" stroke="var(--card-border)" stroke-dasharray="${yv === 5 ? '0' : '2,2'}" />
        <text x="${pad.l - 6}" y="${(syCate(yv) + 4).toFixed(1)}" text-anchor="end" font-size="12" fill="var(--muted-foreground)">${yv}</text>
      `).join('')}
      <line x1="${pad.l}" y1="${syCate(5).toFixed(1)}" x2="${W - pad.r}" y2="${syCate(5).toFixed(1)}" stroke="var(--muted-foreground)" stroke-dasharray="4,3" stroke-width="1.3" />
      ${[25, 50, 75].map((xv) => `
        <text x="${sx(xv).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">X=${xv}</text>
      `).join('')}
      <path id="cate-band" fill="var(--chart-3)" fill-opacity="0.22" />
      <path id="cate-line" fill="none" stroke="var(--chart-3)" stroke-width="2.3" />
      <line x1="${pad.l}" y1="${pad.t + plotH}" x2="${W - pad.r}" y2="${pad.t + plotH}" stroke="var(--border)" />
      <line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${pad.t + plotH}" stroke="var(--border)" />
    `;

    return {
      sx, syOut, syCate,
      outZone: document.getElementById('out-overlap-zone'),
      outBand1: document.getElementById('out-band-1'),
      outBand0: document.getElementById('out-band-0'),
      outLine1: document.getElementById('out-line-1'),
      outLine0: document.getElementById('out-line-0'),
      circles1: Array.from(document.querySelectorAll('#out-pts-1 circle')),
      circles0: Array.from(document.querySelectorAll('#out-pts-0 circle')),
      cateZone: document.getElementById('cate-overlap-zone'),
      cateBand: document.getElementById('cate-band'),
      cateLine: document.getElementById('cate-line')
    };
  })();

  const fig1Xs = [];
  for (let x = 17; x <= 78; x += 1.5) fig1Xs.push(x);

  function renderFigure1() {
    if (!fig1Refs) return;
    const { sx, syOut, syCate } = fig1Refs;

    const t = overlapPct / 100;
    const mu1 = 34 + t * 13.0;
    const mu0 = 61 - t * 13.0;
    const sd = 7.8;

    const curve = fig1Xs.map((x) => {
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

    const buildBand = (arr, loFn, hiFn) => {
      const up = arr.map((d, i) => `${i === 0 ? 'M' : 'L'}${sx(d.x).toFixed(1)},${hiFn(d).toFixed(1)}`).join(' ');
      const dn = arr.slice().reverse().map((d) => `L${sx(d.x).toFixed(1)},${loFn(d).toFixed(1)}`).join(' ');
      return `${up} ${dn} Z`;
    };
    const buildLine = (arr, yFn) =>
      arr.map((d, i) => `${i === 0 ? 'M' : 'L'}${sx(d.x).toFixed(1)},${yFn(d).toFixed(1)}`).join(' ');

    const overlapLeft = sx(Math.max(17, 47.5 - (6 + t * 18)));
    const overlapRight = sx(Math.min(78, 47.5 + (6 + t * 18)));
    const zoneX = overlapLeft.toFixed(1);
    const zoneW = Math.max(4, overlapRight - overlapLeft).toFixed(1);

    /* Update attributes in-place — zero DOM node destruction or re-parse */
    fig1Refs.outZone.setAttribute('x', zoneX);
    fig1Refs.outZone.setAttribute('width', zoneW);
    fig1Refs.outBand1.setAttribute('d', buildBand(curve, (d) => syOut(d.m1 - 1.4 * d.sd1), (d) => syOut(d.m1 + 1.4 * d.sd1)));
    fig1Refs.outBand0.setAttribute('d', buildBand(curve, (d) => syOut(d.m0 - 1.4 * d.sd0), (d) => syOut(d.m0 + 1.4 * d.sd0)));
    fig1Refs.outLine1.setAttribute('d', buildLine(curve, (d) => syOut(d.m1)));
    fig1Refs.outLine0.setAttribute('d', buildLine(curve, (d) => syOut(d.m0)));

    baseTreated.forEach((p, idx) => {
      const c = fig1Refs.circles1[idx];
      const xv = mu1 + p.zx * sd;
      if (xv >= 17 && xv <= 78) {
        c.setAttribute('cx', sx(xv).toFixed(1));
        c.setAttribute('cy', syOut(15 - 0.3 * xv + p.eps).toFixed(1));
        c.removeAttribute('visibility');
      } else {
        c.setAttribute('visibility', 'hidden');
      }
    });

    baseControl.forEach((p, idx) => {
      const c = fig1Refs.circles0[idx];
      const xv = mu0 + p.zx * sd;
      if (xv >= 17 && xv <= 78) {
        c.setAttribute('cx', sx(xv).toFixed(1));
        c.setAttribute('cy', syOut(10 - 0.3 * xv + p.eps).toFixed(1));
        c.removeAttribute('visibility');
      } else {
        c.setAttribute('visibility', 'hidden');
      }
    });

    fig1Refs.cateZone.setAttribute('x', zoneX);
    fig1Refs.cateZone.setAttribute('width', zoneW);
    fig1Refs.cateBand.setAttribute('d', buildBand(curve, (d) => syCate(Math.max(-8, d.cateLo)), (d) => syCate(Math.min(16, d.cateHi))));
    fig1Refs.cateLine.setAttribute('d', buildLine(curve, (d) => syCate(Math.max(-8, Math.min(16, d.cateMean)))));

    const badge = document.getElementById('overlap-badge');
    if (badge) {
      if (overlapPct < 30) badge.textContent = 'Poor (Paper Fig. 1)';
      else if (overlapPct < 70) badge.textContent = 'Moderate';
      else badge.textContent = 'High (Near-RCT)';
    }

    const nextInsightKey = `${currentModel}:${overlapPct >= 70 ? 'high' : 'low'}`;
    if (nextInsightKey !== lastInsightKey) {
      lastInsightKey = nextInsightKey;
      const insight = document.getElementById('fig1-insight');
      if (insight) {
        if (overlapPct >= 70) {
          insight.innerHTML =
            `<strong>${T('design-stage', 'Design stage')} wins:</strong> With strong ${T('overlap', 'covariate overlap')} (green zone), Linear, ${T('bart-gp', 'BART')}, and ${T('bart-gp', 'Gaussian Process')} ${T('bayes-posterior', 'priors')} converge to the true ${T('ite-cate', 'CATE')} (5.0) and sensitivity to prior choice disappears.`;
        } else if (currentModel === 'linear') {
          insight.innerHTML =
            `<strong>Linear prior warning (§4b):</strong> Extrapolates straight lines into non-overlapping tails with razor-thin ${T('bayes-posterior', '95% credible bands')}—deceptively overconfident if the true outcome surface bends.`;
        } else if (currentModel === 'bart') {
          insight.innerHTML =
            `<strong>${T('bart-gp', 'BART')} warning (Example 4.1, p. 9):</strong> Tree step-functions flatten outside each arm’s support, yielding biased tail ${T('ite-cate', 'CATE')} with <em>nearly constant-width</em> ${T('bayes-posterior', 'credible bands')}—underestimating uncertainty where ${T('overlap', 'overlap')} fails.`;
        } else {
          insight.innerHTML =
            `<strong>${T('bart-gp', 'Gaussian Process')} (§4b):</strong> Smooth kernel trades tail reversion for <em>adaptively widening</em> ${T('bayes-posterior', '95% credible bands')} wherever one treatment group runs out of observations—honestly flagging lack of ${T('overlap', 'overlap')}.`;
        }
      }
    }
  }

  function scheduleFigure1() {
    if (fig1RafId) return;
    fig1RafId = window.requestAnimationFrame(() => {
      fig1RafId = 0;
      renderFigure1();
    });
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
      scheduleFigure1();
    });
  }

  /* ------------------------------------------------------------------------
     4. ACCESSIBLE 5-TAB EXPLORER + FIND-IN-PAGE SYNC + EDGE FADE FALLBACK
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
     5. TAB 1: POTENTIAL OUTCOMES SCIENCE TABLE, ESTIMANDS & CORRELATION RHO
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

  function getEstInfo(key) {
    const map = {
      SATE: {
        title: `${T('sate', 'SATE — Sample Average Treatment Effect (τˢ)')}`,
        body: `Average of individual effects ${T('sate', '(1/N)∑[Yᵢ(1) − Yᵢ(0)]', true)} in <em>this exact sample</em>. Requires imputing missing ${T('missing-data', 'Yᵢᵐⁱˢ', true)} via ${T('data-augmentation', 'Data Augmentation')}—so its posterior uncertainty <strong>shrinks as ${T('rho', 'ρ', true)} increases</strong>!`
      },
      MATE: {
        title: `${T('mate', 'MATE — Mixed Average Treatment Effect (τᴹ)')}`,
        body: `Average of expected ${T('ite-cate', 'CATE')} over observed sample covariates: ${T('mate', '(1/N)∑ τ(Xᵢ; θ_Y)', true)}. <strong>What most Bayesian causal papers actually compute!</strong> Avoids modeling P(X) and does not depend on unidentifiable ${T('rho', 'ρ', true)}.`
      },
      PATE: {
        title: `${T('pate', 'PATE — Population Average Treatment Effect (τᴾ)')}`,
        body: `Super-population effect ${T('pate', 'E[Y(1) − Y(0)]', true)}. Has the <strong>widest ${T('bayes-posterior', 'posterior')} uncertainty</strong> because variation in covariates ${T('covariates-x', 'X')} must also be propagated (e.g., via the ${T('bayesian-bootstrap', 'Bayesian bootstrap')}).`
      },
      CATE: {
        title: `${T('ite-cate', 'CATE — Conditional Average Treatment Effect τ(x)')}`,
        body: `Subgroup causal effect ${T('ite-cate', 'μ₁(x) − μ₀(x)', true)} for units sharing traits X = x. Distinct from noisy individual ${T('ite-cate', 'ITE (τᵢ)')}! Flexible priors (${T('bart-gp', 'BART')} / ${T('bcf', 'BCF')}) make CATE natural under Bayes.`
      }
    };
    return map[key];
  }

    const tab1Refs = (function initTab1SVG() {
      const svg = document.getElementById('svg-posteriors');
      if (!svg) return null;
      const W = 380, H = 190;
      const padL = 24, padR = 16, padT = 24, padB = 28;
      const pw = W - padL - padR, ph = H - padT - padB;
      const xMin = 1.8, xMax = 6.6;
      const sx = (v) => padL + ((v - xMin) / (xMax - xMin)) * pw;
      const maxPdf = 1 / (0.16 * Math.sqrt(2 * Math.PI));
      const sy = (d) => padT + ph - (d / maxPdf) * (ph * 0.9);

      svg.innerHTML = `
        <text x="${padL}" y="16" font-size="12" fill="var(--muted-foreground)">Posterior Density (Uncertainty: SATE ≤ MATE ≤ PATE)</text>
        ${[2.5, 3.5, 4.2, 5.0, 6.0].map((xv) => `
          <line x1="${sx(xv).toFixed(1)}" y1="${padT}" x2="${sx(xv).toFixed(1)}" y2="${padT + ph}" stroke="var(--card-border)" stroke-dasharray="2,2" />
          <text x="${sx(xv).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">${xv.toFixed(1)}</text>
        `).join('')}
        <path id="post-pate" fill="none" stroke="var(--chart-2)" stroke-dasharray="4,2" />
        <path id="post-mate" fill="none" stroke="var(--chart-1)" />
        <path id="post-sate" fill="var(--chart-3)" fill-opacity="0.14" stroke="var(--chart-3)" />
        <line x1="${padL}" y1="${padT + ph}" x2="${W - padR}" y2="${padT + ph}" stroke="var(--border)" />
        <g transform="translate(${W - 148}, ${padT + 8})">
          <line x1="0" y1="6" x2="16" y2="6" stroke="var(--chart-3)" stroke-width="2.4" />
          <text x="22" y="10" font-size="12" fill="var(--foreground)">SATE (ρ-sensitive)</text>
          <line x1="0" y1="24" x2="16" y2="24" stroke="var(--chart-1)" stroke-width="2.2" />
          <text x="22" y="28" font-size="12" fill="var(--foreground)">MATE (fixed X)</text>
          <line x1="0" y1="42" x2="16" y2="42" stroke="var(--chart-2)" stroke-width="2" stroke-dasharray="4,2" />
          <text x="22" y="46" font-size="12" fill="var(--foreground)">PATE (widest)</text>
        </g>
      `;
      return {
        xMin, xMax, sx, sy,
        pPate: document.getElementById('post-pate'),
        pMate: document.getElementById('post-mate'),
        pSate: document.getElementById('post-sate')
      };
    })();

  let lastTab1Estimand = '';
  function renderTab1() {
    const tbody = document.getElementById('science-tbody');
    if (!tbody) return;

    tbody.innerHTML = units
      .map((u) => {
        const adjShift = rhoVal * 0.35 * (u.id % 2 === 0 ? -1 : 1);
        const y1Disp = u.y1 !== null
          ? `<strong>${u.y1.toFixed(1)}</strong>`
          : `<button type="button" class="term-btn imputed-chip" data-term="missing-data" title="Click to understand missing counterfactual imputation">? ${(u.imp1 + adjShift).toFixed(1)}</button>`;
        const y0Disp = u.y0 !== null
          ? `<strong>${u.y0.toFixed(1)}</strong>`
          : `<button type="button" class="term-btn imputed-chip" data-term="missing-data" title="Click to understand missing counterfactual imputation">? ${(u.imp0 + adjShift).toFixed(1)}</button>`;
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

    if (activeEstimand !== lastTab1Estimand) {
      lastTab1Estimand = activeEstimand;
      const info = getEstInfo(activeEstimand);
      const estBox = document.getElementById('estimand-box');
      if (estBox && info) {
        estBox.innerHTML = `<div style="font-weight:600; margin-bottom:0.25rem">${info.title}</div><p class="muted" style="font-size:0.82rem">${info.body}</p>`;
      }
    }

    if (!tab1Refs) return;
    const { xMin, xMax, sx, sy, pPate, pMate, pSate } = tab1Refs;

    const sdSate = Math.max(0.16, 0.42 * Math.sqrt(Math.max(0.08, 1 - 0.82 * rhoVal)));
    const sdMate = 0.48;
    const sdPate = 0.66;
    const mean = 4.2;

    function curvePath(mu, sd) {
      const pts = [];
      for (let v = xMin; v <= xMax; v += 0.05) {
        const z = (v - mu) / sd;
        const dens = (1 / (sd * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * z * z);
        pts.push(`${pts.length === 0 ? 'M' : 'L'}${sx(v).toFixed(1)},${sy(dens).toFixed(1)}`);
      }
      return pts.join(' ');
    }

    pPate.setAttribute('d', curvePath(mean, sdPate));
    pPate.setAttribute('stroke-width', activeEstimand === 'PATE' ? '2.8' : '1.6');
    pMate.setAttribute('d', curvePath(mean, sdMate));
    pMate.setAttribute('stroke-width', activeEstimand === 'MATE' || activeEstimand === 'CATE' ? '2.8' : '1.6');
    pSate.setAttribute('d', curvePath(mean, sdSate));
    pSate.setAttribute('stroke-width', activeEstimand === 'SATE' ? '2.8' : '1.6');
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
     6. TAB 2: THE PROPENSITY SCORE PARADOX (4 REGIMES)
     ------------------------------------------------------------------------ */
  let activeRegime = 'orthodox';
  let dimP = 80;

  function getRegimeContent(key) {
    const map = {
      orthodox: {
        badge: 'Textbook Bayes (§3b)',
        badgeColor: 'var(--chart-1)',
        title: 'Propensity Score Drops Out Completely',
        points: [
          `Under ${T('ignorability', 'Ignorability')} + ${T('prior-independence', 'Prior Independence')} (${T('prior-independence', 'θ_Z ⊥ θ_Y', true)}), the assignment term separates cleanly from the outcome ${T('bayes-posterior', 'likelihood')}.`,
          `<strong>When it works:</strong> Low-dimensional ${T('covariates-x', 'covariates X')} with strong ${T('overlap', 'overlap')} and a flexible outcome surface.`,
          `<strong>Hidden risk:</strong> Under poor ${T('overlap', 'overlap')} or slight misspecification, pure outcome modeling extrapolates silently.`
        ]
      },
      ric: {
        badge: 'High-D / BMA Trap (§4b)',
        badgeColor: 'var(--error)',
        title: 'Regularization-Induced Confounding (“Prior Dogmatism”)',
        points: [
          `With many candidate controls <code>p</code> (in ${T('ric-bma', 'BMA')}, LASSO, or spike-and-slab on Y alone), independent ${T('bayes-posterior', 'priors')} shrink weak predictors of Y—even if they <em>strongly predict ${T('treatment-z', 'treatment Z')}</em>!`,
          `Linero (2021) proved ${T('prior-independence', 'Prior Independence')} acts as ${T('ric-bma', 'prior dogmatism')} forcing selection bias toward zero as <code>p</code> grows.`,
          `<strong>Remedy:</strong> Plug in ${T('propensity-score', 'ê(X)', true)} or use ${T('ric-bma', 'dependent priors (ω)')} linking Z and Y inclusion (§5b).`
        ]
      },
      feedback: {
        badge: 'Dogmatic Joint-Bayes Trap (§5a)',
        badgeColor: 'var(--warning)',
        title: 'The “Model Feedback” Problem (Zigler et al. 2013)',
        points: [
          `Putting ${T('propensity-score', 'e(X; θ_Z)', true)} inside the outcome equation and estimating <code>(θ_Z, θ_Y)</code> <em>jointly</em> via full Bayes backfires when Y is misspecified.`,
          `${T('model-feedback', 'Model Feedback')}: outcome residuals leak backward into θ_Z, distorting ${T('propensity-score', 'propensity-score')} balance and biasing causal effects!`
        ]
      },
      bcf: {
        badge: 'Authors’ Pragmatic Endorsement (§4a, §5a, §8)',
        badgeColor: 'var(--success)',
        title: 'Two-Stage Quasi-Bayes & Bayesian Causal Forests (BCF)',
        points: [
          `Stage 1 estimates ${T('propensity-score', 'ê(X)', true)} using only ${T('design-stage', 'Design Stage')} data (Z, X) (cutting ${T('model-feedback', 'feedback')}); Stage 2 plugs ê(X) into the Bayesian outcome model.`,
          `<strong>${T('bcf', 'Bayesian Causal Forest')}:</strong> ${T('bcf', 'μ(z, x) = g₁(x, ê(x)) + g₂(x)·z', true)} with separate ${T('bart-gp', 'BART')} priors on baseline g₁ and heterogeneous ${T('ite-cate', 'CATE')} g₂.`,
          `Delivers a Bayesian analogue of ${T('ipw-dr', 'double robustness')} and benchmark-winning ${T('ite-cate', 'CATE')} intervals.`
        ]
      }
    };
    return map[key];
  }

  function renderTab2() {
    const ricCtrl = document.getElementById('ric-control');
    if (ricCtrl) ricCtrl.classList.toggle('hidden', activeRegime !== 'ric');

    const detail = document.getElementById('regime-detail');
    const info = getRegimeContent(activeRegime);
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
                   <span>${T('ric-bma', 'Induced Confounding Bias')} Risk (p=${dimP}):</span>
                   <strong style="color:var(--error)">${ricBias}%</strong>
                 </div>
                 <div class="progress-track"><div class="progress-fill" style="inline-size:${ricBias}%; background:var(--error)"></div></div>
               </div>`
            : ''
        }
      `;
    }

    const fbox = document.getElementById('factorization-visual');
    if (!fbox) return;

    const zOpacity = activeRegime === 'orthodox' ? '0.45' : '1';
    const zBorder = activeRegime === 'orthodox' ? 'var(--border)' : 'var(--chart-2)';

    let bridgeHTML = '';
    if (activeRegime === 'orthodox') {
      bridgeHTML = `<div class="fact-bridge muted"><strong>✕ Ignored</strong><br/>Drops out under ${T('prior-independence', 'θ_Z ⊥ θ_Y', true)}</div>`;
    } else if (activeRegime === 'ric') {
      bridgeHTML = `<div class="fact-bridge" style="border-color:var(--error); color:var(--error)"><strong>⚠ ${T('ric-bma', 'RIC Trap')}</strong><br/>Shrinkage drops confounders strong in Z!</div>`;
    } else if (activeRegime === 'feedback') {
      bridgeHTML = `<div class="fact-bridge" style="border-color:var(--warning); color:var(--warning)"><strong>⇄ ${T('model-feedback', 'Feedback Trap')}</strong><br/>e(X) enters Y, but misspecified Y warps e(X)!</div>`;
    } else {
      bridgeHTML = `<div class="fact-bridge" style="border-color:var(--success); color:var(--success)"><strong>Stage 1 → Stage 2</strong><br/>${T('propensity-score', 'ê(X)', true)} balances X; feedback cut!</div>`;
    }

    fbox.innerHTML = `
      <div class="mono" style="font-size:0.78rem; font-weight:600; margin-bottom:0.65rem">
        ${T('prior-independence', 'Rubin Factorization')}: Pr(X; θ_X) · Pr(Z | X; θ_Z) · Pr(Y(1), Y(0) | X; θ_Y)
      </div>
      <div class="fact-flow">
        <div class="fact-box" style="opacity:${zOpacity}; border-color:${zBorder}">
          <strong>${T('design-stage', 'Design / Assignment')}</strong>
          <span class="mono muted">Pr(Z = 1 | X; θ_Z)</span>
          <span style="color:var(--chart-2); font-weight:600">${T('propensity-score', 'Propensity e(X)')}</span>
        </div>
        ${bridgeHTML}
        <div class="fact-box" style="border-color:var(--chart-1)">
          <strong>Analysis / Outcome</strong>
          <span class="mono muted">${
            activeRegime === 'bcf' ? T('bcf', 'g₁(X, ê(X)) + g₂(X)·Z', true) : 'Pr(Y(1), Y(0) | X; θ_Y)'
          }</span>
          <span style="color:var(--chart-1); font-weight:600">${T('bayes-posterior', 'Posterior of τ')}</span>
        </div>
      </div>
      <div class="muted" style="font-size:0.78rem; margin-top:0.65rem">
        Conditioning on observed sample X omits Pr(X; θ_X) → estimates ${T('mate', 'MATE (τᴹ)')}.
      </div>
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
     7. TAB 3: IV / PRINCIPAL STRATIFICATION & TIME-VARYING TREATMENTS (§7)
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
      { label: `${T('principal-strata', 'Compliers U=(1,0)')}`, pct: co, color: 'var(--chart-1)' },
      { label: `${T('principal-strata', 'Always-Takers U=(1,1)')}`, pct: at, color: 'var(--chart-2)' },
      { label: `${T('principal-strata', 'Never-Takers U=(0,0)')}`, pct: nt, color: 'var(--chart-4)' },
      { label: `${T('principal-strata', 'Defiers U=(0,1)')}`, pct: df, color: 'var(--error)' }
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
        note: `Bayes imputes latent ${T('principal-strata', 'Uᵢ', true)} to disentangle Compliers!`
      },
      {
        head: 'Z = 1, W = 0 (Assigned, Refused)',
        mix: mono ? `Pure: <strong>Never-Takers (${nt}%)</strong>` : `Mixture: Never-Takers (${nt}%) + Defiers (${df}%)`,
        note: mono ? `Known stratum under ${T('monotonicity-er', 'Monotonicity')}.` : `Ambiguous without ${T('monotonicity-er', 'Monotonicity')}.`
      },
      {
        head: 'Z = 0, W = 1 (Control, Took Anyway)',
        mix: mono ? `Pure: <strong>Always-Takers (${at}%)</strong>` : `Mixture: Always-Takers (${at}%) + Defiers (${df}%)`,
        note: mono ? `Known stratum under ${T('monotonicity-er', 'Monotonicity')}.` : `Ambiguous without ${T('monotonicity-er', 'Monotonicity')}.`
      },
      {
        head: 'Z = 0, W = 0 (Control & Untreated)',
        mix: `Mixture: <strong>Compliers (${co}%)</strong> + <strong>Never-Takers (${nt}%)</strong>`,
        note: `${T('data-augmentation', 'Data augmentation')} imputes latent ${T('principal-strata', 'Uᵢ', true)} (Example 7.1).`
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
        <rect x="14" y="54" width="84" height="42" rx="6" fill="var(--card)" stroke="var(--border)" />
        <text x="56" y="79" fill="var(--foreground)">L₀ (Base)</text>

        <rect x="130" y="54" width="90" height="42" rx="6" fill="var(--card)" stroke="var(--chart-1)" stroke-width="1.8" />
        <text x="175" y="79" font-weight="600" fill="var(--foreground)">Z₁ (Pol 1)</text>

        <rect x="252" y="54" width="98" height="42" rx="6" fill="var(--card)" stroke="${l1Border}" stroke-width="2.2" />
        <text x="301" y="79" font-weight="600" fill="var(--foreground)">L₁ (Interm)</text>

        <rect x="382" y="54" width="90" height="42" rx="6" fill="var(--card)" stroke="var(--chart-1)" stroke-width="1.8" />
        <text x="427" y="79" font-weight="600" fill="var(--foreground)">Z₂ (Pol 2)</text>

        <rect x="504" y="54" width="60" height="42" rx="6" fill="var(--card)" stroke="var(--chart-3)" stroke-width="1.8" />
        <text x="534" y="79" font-weight="600" fill="var(--foreground)">Y</text>
      </g>
      <line x1="98" y1="75" x2="128" y2="75" stroke="var(--muted-foreground)" stroke-width="1.5" />
      <line x1="220" y1="75" x2="250" y2="75" stroke="${z1ToL1}" stroke-width="2" />
      <line x1="350" y1="75" x2="380" y2="75" stroke="var(--muted-foreground)" stroke-width="1.8" />
      <line x1="472" y1="75" x2="502" y2="75" stroke="var(--chart-1)" stroke-width="2" />
      <path d="M 175 54 Q 354 8 532 52" fill="none" stroke="var(--chart-1)" stroke-width="1.6" stroke-dasharray="4,2" />
      <path d="M 301 96 Q 418 138 532 98" fill="none" stroke="${l1Border}" stroke-width="1.8" />
      <text x="354" y="21" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">Direct path Z₁ → Y</text>
      <text x="418" y="142" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">Confounding + Mediated path L₁ → Y</text>
    `;

    if (activeTMode === 'naive') {
      explain.innerHTML =
        `<strong style="color:var(--error)">Why Naive Panel Regression Fails:</strong> Conditioning on intermediate ${T('time-varying-g', 'time-varying confounder L₁')} blocks the indirect causal pathway <code>Z₁ → L₁ → Y</code> (post-treatment bias).`;
    } else if (activeTMode === 'omit') {
      explain.innerHTML =
        `<strong style="color:var(--warning)">Why Dropping L₁ Also Fails:</strong> Omitting ${T('time-varying-g', 'L₁', true)} leaves period-2 policy <code>Z₂</code> confounded because L₁ drives both Z₂ and Y.`;
    } else {
      explain.innerHTML =
        `<strong style="color:var(--success)">${T('time-varying-g', 'Bayesian g-Computation')} (§7b):</strong> Models <code>Pr(Y | Z₁, Z₂, L₀, L₁)</code> and <code>Pr(L₁ | Z₁, L₀)</code> separately and averages over posterior draws of L₁ via Robins’s ${T('time-varying-g', 'g-formula')}—using flexible priors to avoid the ${T('g-null-paradox', 'g-null paradox')}.`;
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
     8. TAB 4: SENSITIVITY E-VALUE CALCULATOR (§6)
     ------------------------------------------------------------------------ */
  function renderEValue() {
    const slider = document.getElementById('rr-slider');
    if (!slider) return;
    const rr = Number(slider.value);
    document.getElementById('rr-val').textContent = `${rr.toFixed(1)}×`;
    const ev = rr + Math.sqrt(rr * (rr - 1));
    document.getElementById('evalue-out').textContent = `${ev.toFixed(2)}×`;
    document.getElementById('evalue-desc').innerHTML =
      `An unmeasured ${T('confounder', 'confounder U')} would have to multiply <em>both</em> ${T('treatment-z', 'treatment')} odds and outcome risk by at least <strong>${ev.toFixed(2)}×</strong> (beyond observed ${T('covariates-x', 'X')}) to explain away a <strong>${rr.toFixed(1)}×</strong> observed ${T('evalue', 'Risk Ratio')}.`;
  }

  const rrSlider = document.getElementById('rr-slider');
  if (rrSlider) rrSlider.addEventListener('input', renderEValue);

  /* ------------------------------------------------------------------------
     9. TAB 5: PERSISTENT CHECKLIST FOR DISCUSSION WITH ERASMO
     ------------------------------------------------------------------------ */
  const checkInputs = document.querySelectorAll('.session-check');
  checkInputs.forEach((chk) => {
    const key = `causal-bayes-chk-${chk.dataset.key}`;
    try {
      if (localStorage.getItem(key) === '1') chk.checked = true;
    } catch (_) {}
    chk.addEventListener('change', () => {
      try {
        if (chk.checked) localStorage.setItem(key, '1');
        else localStorage.removeItem(key);
      } catch (_) {}
    });
  });

  const resetBtn = document.getElementById('reset-checks');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      checkInputs.forEach((chk) => {
        chk.checked = false;
        try { localStorage.removeItem(`causal-bayes-chk-${chk.dataset.key}`); } catch (_) {}
      });
    });
  }

  /* ------------------------------------------------------------------------
     10. INTERACTIVE RESEARCH-DESIGN DECISION FILTER
     ------------------------------------------------------------------------ */
  function renderDecision(key) {
    const map = {
      ate: {
        verdict: 'Stick to Frequentist Design-Based Econometrics (§2, §8)',
        color: 'var(--warning)',
        detail: `When a clean RCT, DiD, or quasi-experiment targets a single average ${T('pate', 'PATE')} with good ${T('overlap', 'overlap')}, matching / ${T('ipw-dr', 'IPW')} / ${T('iv-2sls', '2SLS')} is transparent, avoids prior debates, and needs no “Bayes for the sake of being Bayesian.”`
      },
      cate: {
        verdict: 'Use Pragmatic Quasi-Bayes: Bayesian Causal Forests (§4a, §5a)',
        color: 'var(--success)',
        detail: `Specify ${T('bcf', 'μ(z, x) = g₁(x, ê(x)) + g₂(x)·z', true)} with Stage-1 estimated ${T('propensity-score', 'propensity score ê(X)')} and separate ${T('bart-gp', 'BART')} priors on g₁ and g₂. Gives finite-sample ${T('bayes-posterior', 'credible bands')} for subgroup ${T('ite-cate', 'CATE')} while cutting ${T('model-feedback', 'model feedback')}.`
      },
      bma: {
        verdict: 'Use Propensity-Linked / Dependent Variable-Selection Priors (§4b, §5b)',
        color: 'var(--primary)',
        detail: `Never run naive outcome-only ${T('ric-bma', 'BMA')} or LASSO for causal effects—it drops variables weak in Y that strongly drive Z (${T('ric-bma', 'Regularization-Induced Confounding')}). Couple inclusion odds across the propensity and outcome equations.`
      },
      iv: {
        verdict: 'Use Bayesian Principal Stratification (§7a)',
        color: 'var(--chart-3)',
        detail: `Model compliance or post-treatment regime ${T('principal-strata', 'Uᵢ = (Wᵢ(1), Wᵢ(0))', true)} as a latent mixture label imputed via ${T('data-augmentation', 'Data Augmentation')}. Ideal for imperfect policy enforcement, fuzzy thresholds, or truncation by exit/death.`
      },
      spatial: {
        verdict: 'Use Hierarchical Causal Bayes + Explicit Overlap & Confounding Checks (§7b, §8)',
        color: 'var(--chart-4)',
        detail: `Hierarchical Bayes shines under network/spatial spillovers (${T('sutva', 'SUTVA')} violations), sparse municipal cells, or sequential policies (${T('time-varying-g', 'Bayesian g-formula')}). Verify ${T('overlap', 'overlap')} first and adjust for spatial confounding.`
      }
    };
    const info = map[key];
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
  renderConceptMap();
  renderFigure1();
  renderTab1();
  renderTab2();
  renderIV();
  renderTime();
  renderEValue();
  renderDecision('cate');
})();
