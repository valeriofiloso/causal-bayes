# Bayesian Causal Inference — Interactive Study Companion (`causal-bayes`)

**Live Website:** [https://valeriofiloso.github.io/causal-bayes/](https://valeriofiloso.github.io/causal-bayes/)

An interactive graphical companion, zero-jargon visual concept map, and rapid "skin-first" study guide for:

> **Fan Li, Peng Ding & Fabrizia Mealli (2023).** *Bayesian causal inference: a critical review*. *Philosophical Transactions of the Royal Society A*, 381: 20220153. [https://doi.org/10.1098/rsta.2022.0153](https://doi.org/10.1098/rsta.2022.0153)

## What's Inside

- **Clickable Inline Terms & Formula Pills (`concepts.js` + `index.html`)** — Click any dotted-underlined technical term or dashed formula pill anywhere on the site to open a non-blocking **Concept Inspector Drawer** with a zero-jargon plain-English definition, a visual symbol-by-symbol formula breakdown (no raw LaTeX pop-ups), a concrete economics/policy analogy, and clickable links to prerequisite and follow-on concepts.
- **Complete 6-Lane Visual Concept Map (`#concept-map`)** — Interactive network of all **32 core concepts & formulas** across 6 color-coded lanes (*Building Blocks*, *Design Rules*, *Estimands*, *Bayesian Engine*, *Models & Traps*, *Extensions & Sensitivity*), complete with directed relationship highlighting, live search, and an **8-Step Beginner Guided Path**.
- **Interactive Figure 1 Sandbox (`#fig1-sandbox`)** — Explore Example 4.1 (p. 9): see how **Linear**, **BART**, and **Gaussian Process** priors quantify CATE uncertainty as covariate overlap shifts from poor to near-RCT.
- **5-Module Big-Picture Explorer (`#explorer`)**:
  1. *Missing Data & Estimands (§2–3)* — Potential outcomes "Science Table", `SATE / MATE / PATE / CATE` comparison, and live posterior slider for unidentifiable correlation $\rho = \text{Corr}(Y(1), Y(0))$.
  2. *The Propensity Score Paradox (§4–5)* — Orthodox outcome-only Bayes, high-dimensional/BMA *Regularization-Induced Confounding*, Joint-Bayes *Model Feedback*, and two-stage *Bayesian Causal Forests (BCF)*.
  3. *IV & Dynamic Treatments (§7)* — Instrumental Variables as Bayesian *Principal Stratification* (latent compliance mixtures) and sequential treatments via *Bayesian g-computation*.
  4. *Sensitivity & Pragmatic Verdict (§6, §8)* — Interactive VanderWeele–Ding *E-value* calculator vs. Bayesian latent-$U$ sensitivity, plus a Bayes-vs-Frequentist scorecard.
  5. *Research Brainstorming Checklist* — Persistent browser checklist for evaluating empirical research questions.
- **25-Minute Reading Roadmap & Decision Filter (`#roadmap`, `#decision-tree` & [`study-guide.md`](study-guide.md))** — Visual architecture map of Sections 1–8, targeted first-pass reading schedule, 6 whiteboard concepts, and a research-design decision tree.

## Running Locally

Zero build step or external dependencies—open `index.html` directly in any modern browser.
