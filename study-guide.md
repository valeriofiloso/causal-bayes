# Li, Ding & Mealli (2023) — Rapid Visual Study & Session Guide

**Reference:** Fan Li, Peng Ding & Fabrizia Mealli (2023). *Bayesian causal inference: a critical review*. *Philosophical Transactions of the Royal Society A*, 381: 20220153. https://doi.org/10.1098/rsta.2022.0153  
**Interactive Companion Website:** https://valeriofiloso.github.io/causal-bayes/

> [!IMPORTANT]
> **The Authors' Core Stance in One Sentence:** Causal inference is fundamentally a *missing-data problem* where Bayesian outcome modeling excels at heterogeneous effects and complex/partially identified structures—**but only if anchored by a Frequentist-style Design Stage (covariate overlap and propensity scores)**; pragmatic "quasi-Bayes" beats dogmatic Bayesian purity (*"being Bayesian should be a tool, not a goal"*, p. 19).

---

## 1. Bird's-Eye Architecture of the Article

```mermaid
flowchart LR
    PO["§1-2: Potential Outcomes\nY_i(1), Y_i(0) & Ignorability"] --> MD["§3: Bayes = Missing Data\nFactorization & Estimands\n(SATE vs MATE vs PATE)"]
    MD --> OM["§4: Outcome Priors\nBART, BCF, GP &\nHigh-D Confounding (RIC)"]
    MD --> PS["§5: Propensity Paradox\nDrops out in theory,\nessential in practice"]
    OM --> SA["§6: Sensitivity Analysis\nLatent-U / Copula\nvs Model-Free E-Value"]
    PS --> SA
    SA --> CX["§7: Complex Designs\n7a. IV -> Principal Strata\n7b. Dynamic g-Formula"]
    CX --> VD["§8: Pragmatic Verdict\nTool, Not Dogma"]
```

---

## 2. The 25-Minute "Skin-First" Reading Protocol

Do **not** read pages 1–19 linearly on a first pass. Read roughly **6.5 targeted pages** in four quick blocks, and defer the Gibbs sampling derivations to your technical deep-dive:

| Time | Read First (Exact PDF Pages) | Core Takeaway | Defer Until Deep-Dive |
| :--- | :--- | :--- | :--- |
| **Min 0–6** | **§1 Intro** (pp. 1–2) + **§8 Discussion** (pp. 18–19) | Why Frequentists dominated causal inference, the 4 big advantages of Causal Bayes, and why the authors reject "dogmatic Bayes." | Historical citations & software notes. |
| **Min 6–14** | **§3a–3b** (pp. 5–7, *skip Example 3.1 algebra*) | Rubin's 3-part factorization, why most Bayesians actually estimate **MATE** ($\tau^M$), and why correlation $\rho$ between $Y_i(1)$ and $Y_i(0)$ is unidentifiable. | Conjugate Normal-Inverse-$\chi^2$ imputation formulas on p. 7; Bayesian bootstrap details. |
| **Min 14–21** | **§4a–4b & Figure 1** (pp. 8–10) + **§5 intro & §5a** (pp. 10–11) | **The heart of the paper:** BART & Bayesian Causal Forests (BCF), why poor overlap breaks priors (Fig. 1), *Regularization-Induced Confounding*, and *Model Feedback*. | Spike-and-slab odds parameter $\omega$ (§5b) and Hajek variance trick (p. 12). |
| **Min 21–25** | **§7a intro** (pp. 14–15, up to eq. 7.1) & **§7b intro** (pp. 16–17) | How Econometric **IV** becomes Bayesian **Principal Stratification** (latent mixture imputation), and why dynamic policies need **g-computation**. | Beta-Binomial Gibbs steps in Examples 7.1 & 7.3; §6 sensitivity equations. |

---

## 3. Six Whiteboard Concepts

1. **Design Stage vs. Analysis Stage (§2, §4b, §8):** Before fitting *any* Bayesian outcome surface, check covariate overlap and balance using only $(Z, X)$ (without looking at $Y$). No Bayesian prior rescues severe lack of overlap (Figure 1).
2. **SATE vs. MATE vs. PATE (§3a):** Frequentists usually target PATE; most Bayesian regressions condition on observed $X$ and actually estimate **MATE** ($\tau^M = N^{-1}\sum_i \tau(X_i; \theta_Y)$). Posterior uncertainty ranks $\text{SATE} \le \text{MATE} \le \text{PATE}$.
3. **Identifiability as a Continuum (§3b):** Unlike Frequentist all-or-nothing identifiability—or Lindley's claim that proper priors make everything identifiable—causal parameters sit on a spectrum (Gustafson). Separate data-identified parameters from prior-driven sensitivity parameters (*transparent parameterization*).
4. **Regularization-Induced Confounding / "Prior Dogmatism" (§4b):** With many controls (high-$p$ regression, LASSO, or naive BMA on $Y$ alone), standard independent shrinkage drops covariates that weakly predict $Y$ even when they *strongly predict treatment $Z$*, locking in selection bias.
5. **The Propensity Paradox & Model Feedback (§5a):** Under textbook prior independence, $e(X)$ drops out of the posterior. Putting $e(X)$ back inside the outcome model fixes confounding, *unless* you estimate $(Z, Y)$ jointly—which lets a misspecified $Y$ equation corrupt $e(X)$ (*model feedback*). Hence the authors prefer **two-stage pragmatic quasi-Bayes** like **Bayesian Causal Forests (BCF)**.
6. **IV as Principal Stratification (§7a):** Instead of 2SLS moment ratios, Bayesian IV treats compliance type $U_i = (W_i(1), W_i(0))$ (Complier, Always-Taker, Never-Taker) as missing latent class labels and imputes them via mixture modeling (extending naturally to RDD, mediation, and post-treatment selection).

---

## 4. Decision Tree: Does Our Research Question Need Causal Bayes?

```mermaid
flowchart TD
    Q["Candidate Empirical Research Question"] --> D1{"Clean RCT / Quasi-Experiment\nseeking only a single average ATE?"}
    D1 -- "Yes" --> F1["Frequentist Design Wins\n(Matching / IPW / 2SLS / DiD)\nSimpler, transparent, no prior sensitivity"]
    D1 -- "No" --> D2{"What makes the causal question hard?"}
    D2 -- "Rich Treatment Heterogeneity\n(Who benefits? Institutional CATE)" --> B1["Pragmatic Quasi-Bayes:\nBayesian Causal Forest (BCF)\nTwo-stage e-hat(X) + BART priors"]
    D2 -- "Many Candidate Controls\n(Variable Selection / BMA)" --> B2["Linked / Dependent Priors (§5b)\nCouple propensity & outcome inclusion\nto prevent Regularization Confounding"]
    D2 -- "Imperfect Compliance, Thresholds,\nor Post-Treatment Selection" --> B3["Bayesian Principal Stratification (§7a)\nImpute latent strata U_i via\ndata augmentation mixture model"]
    D2 -- "Spatial Spillovers (SUTVA fails),\nSmall Cells, or Sequential Policy" --> B4["Hierarchical Bayes / g-Formula (§7b-8)\nWatch for overlap & spatial confounding!"]
```
