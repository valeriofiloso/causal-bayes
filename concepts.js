/* ==========================================================================
   Causal Bayes Knowledge Graph, Plain-English Glossary & Visual Formula Decoder
   32 core terms & formulas across 6 visual lanes + directed edges + 8-step tour
   ========================================================================== */

window.CAUSAL_CONCEPTS = (function () {
  'use strict';

  const LANES = [
    { id: 0, short: '1. Building Blocks', title: 'Counterfactual Building Blocks', colorVar: '--chart-1' },
    { id: 1, short: '2. Rules (Design)', title: 'Rules of Identification (Design Stage)', colorVar: '--chart-4' },
    { id: 2, short: '3. Estimands', title: 'What We Measure (Estimands)', colorVar: '--chart-3' },
    { id: 3, short: '4. Bayes Engine', title: 'The Bayesian Engine', colorVar: '--primary' },
    { id: 4, short: '5. Models & Traps', title: 'Models, Propensity & Traps', colorVar: '--chart-2' },
    { id: 5, short: '6. Extensions', title: 'IV, Dynamics & Sensitivity', colorVar: '--success' }
  ];

  /* 8-step guided walkthrough for a reader new to causal Bayesian inference */
  const TOUR = [
    'potential-outcomes',
    'missing-data',
    'confounder',
    'ignorability',
    'propensity-score',
    'ite-cate',
    'ric-bma',
    'bcf'
  ];

  /* 32 Nodes: row (0..5) positions each node cleanly in its lane column */
  const NODES = [
    /* ---------------- LANE 0: BUILDING BLOCKS ---------------- */
    {
      id: 'treatment-z',
      lane: 0,
      row: 0,
      label: 'Treatment',
      shortSym: 'Zᵢ',
      symbol: 'Zᵢ ∈ {0, 1}',
      title: 'Treatment / Policy Intervention (Zᵢ)',
      plain: 'The action, policy, or exposure whose causal effect we want to measure. For each unit i, Zᵢ = 1 means it received the active treatment, and Zᵢ = 0 means it stayed in the control (comparison) group.',
      parts: [
        { token: 'i', meaning: 'Index for one unit (e.g., municipality i, firm i, or citizen i)' },
        { token: 'Zᵢ = 1', meaning: 'Unit i receives the policy or treatment' },
        { token: 'Zᵢ = 0', meaning: 'Unit i does not receive the policy (control)' }
      ],
      example: 'Suppose Italy awards a digital-infrastructure grant to some municipalities (Zᵢ = 1) and not others (Zᵢ = 0). Rubin’s motto “no causation without manipulation” means a cause must at least hypothetically be an action you could switch on or off.',
      section: '§1–2 (pp. 2–3)'
    },
    {
      id: 'covariates-x',
      lane: 0,
      row: 1,
      label: 'Covariates',
      shortSym: 'Xᵢ',
      symbol: 'Xᵢ = (Xᵢ₁,…,Xᵢₚ)',
      title: 'Pre-Treatment Covariates / Baseline Traits (Xᵢ)',
      plain: 'Background characteristics of unit i measured BEFORE treatment happens. Because they are measured ahead of time, treatment cannot change them—making them safe to compare similar units.',
      parts: [
        { token: 'Xᵢ', meaning: 'List of baseline traits for unit i measured prior to treatment' },
        { token: 'p', meaning: 'How many background variables we collected (low-D if p=5, high-D if p=100+)' }
      ],
      example: 'Before municipalities apply for an EU grant, we record their population, prior GDP per capita, civic capital, and region. Those baseline numbers form Xᵢ.',
      section: '§2 (p. 3)'
    },
    {
      id: 'potential-outcomes',
      lane: 0,
      row: 2,
      label: 'Potential Outcomes',
      shortSym: 'Y(1),Y(0)',
      symbol: 'Yᵢ(1), Yᵢ(0) & μ_z(x)',
      title: 'Potential Outcomes Yᵢ(1), Yᵢ(0) & Outcome Surfaces μ₁(x), μ₀(x)',
      plain: 'Imagine two parallel universes for the exact same unit i: Yᵢ(1) is the outcome unit i WOULD experience if treated, and Yᵢ(0) is the outcome it WOULD experience if untreated. μ₁(x) and μ₀(x) are simply the average curves of Y(1) and Y(0) for units with baseline traits x.',
      parts: [
        { token: 'Yᵢ(1)', meaning: 'Outcome of unit i in the world where it gets treatment (Z=1)' },
        { token: 'Yᵢ(0)', meaning: 'Outcome of unit i in the world where it gets control (Z=0)' },
        { token: 'μ₁(x), μ₀(x)', meaning: 'Average treated and untreated outcome curves at covariate value X = x' }
      ],
      example: 'For Naples, Yᵢ(1) is its employment growth WITH the fiscal reform, and Yᵢ(0) is Naples’s employment growth over the exact same years WITHOUT the reform. The causal effect is simply the difference between those two parallel worlds.',
      section: '§2 (p. 3)'
    },
    {
      id: 'missing-data',
      lane: 0,
      row: 3,
      label: 'Missing Counterfactual',
      shortSym: 'Yᵐⁱˢ',
      symbol: 'Yᵢᵒᵇˢ vs Yᵢᵐⁱˢ',
      title: 'The Fundamental Missing-Data Problem (Yᵢᵒᵇˢ vs. Yᵢᵐⁱˢ)',
      plain: 'In reality, we only ever live in ONE universe per unit. Whichever treatment unit i actually got becomes its observed factual outcome (Yᵢᵒᵇˢ); the road not taken becomes permanently missing (Yᵢᵐⁱˢ, the counterfactual). Causal inference is filling in the missing half of the table!',
      parts: [
        { token: 'Yᵢᵒᵇˢ = Yᵢ(Zᵢ)', meaning: 'Factual outcome we actually see in our dataset' },
        { token: 'Yᵢᵐⁱˢ = Yᵢ(1 − Zᵢ)', meaning: 'Unobserved counterfactual outcome under the opposite treatment' }
      ],
      example: 'If a municipality received the grant (Zᵢ = 1), we observe Yᵢ(1) in official statistics, while its no-grant outcome Yᵢ(0) is a blank cell (“?”). Bayesian causal inference treats filling in those “?” cells as a missing-data problem.',
      section: '§2–3 (pp. 3, 5)'
    },
    {
      id: 'confounder',
      lane: 0,
      row: 4,
      label: 'Confounder',
      shortSym: 'Z←X→Y',
      symbol: 'Z ← X → Y (or U)',
      title: 'Confounder (Observed X or Unmeasured U)',
      plain: 'A “common cause” variable that influences BOTH who gets the treatment Z and how good their outcome Y turns out to be. If you don’t adjust for confounders, a simple comparison confuses pre-existing differences with a real causal effect.',
      parts: [
        { token: 'X (Measured)', meaning: 'Observed confounder in our dataset that we can adjust for' },
        { token: 'U (Unmeasured)', meaning: 'Hidden confounder missing from our dataset (requires IV or sensitivity analysis)' }
      ],
      example: 'Sicker patients are more likely to get an intensive surgery (Z=1) AND more likely to have poor post-op health (Y). Comparing surgical vs. non-surgical patients naively makes a life-saving surgery look harmful!',
      section: '§1–2, §6 (pp. 2–3, 12)'
    },

    /* ---------------- LANE 1: RULES (DESIGN STAGE) ---------------- */
    {
      id: 'sutva',
      lane: 1,
      row: 0,
      label: 'SUTVA',
      shortSym: 'No Spill',
      symbol: 'No Spillovers',
      title: 'SUTVA (Stable Unit Treatment Value Assumption)',
      plain: 'The assumption that lets us write just two clean numbers Yᵢ(1) and Yᵢ(0) for each unit. It packs two everyday rules: (1) “treatment” means the same well-defined intervention for everyone, and (2) NO INTERFERENCE—treating your neighbor does not spill over and change YOUR outcome.',
      parts: [
        { token: 'Rule 1: Consistency', meaning: 'No hidden sub-versions of Z=1 producing different effects' },
        { token: 'Rule 2: No Interference', meaning: 'Unit j’s treatment Zⱼ does not affect unit i’s outcome Yᵢ' }
      ],
      example: 'SUTVA FAILS if giving tax breaks to one municipality pulls firms out of neighboring municipalities (spatial spillover). Section 8 notes that hierarchical Bayesian spatial/network models are valuable precisely when SUTVA breaks!',
      section: '§2, §8 (pp. 3, 18)'
    },
    {
      id: 'unconfoundedness',
      lane: 1,
      row: 1,
      label: 'Unconfoundedness',
      shortSym: 'Z⊥Y | X',
      symbol: 'Zᵢ ⊥ {Y(1),Y(0)} | Xᵢ',
      title: 'Unconfoundedness (No Unmeasured Confounders)',
      plain: 'Once we compare two units with the exact same observed baseline traits Xᵢ, which one got treated and which one didn’t is completely unrelated to their potential outcomes—as if nature flipped a coin within each Xᵢ group.',
      parts: [
        { token: '⊥', meaning: '“Is statistically independent of” (unrelated to)' },
        { token: '{Yᵢ(1), Yᵢ(0)}', meaning: 'How well unit i would do under treatment or control' },
        { token: '| Xᵢ', meaning: '“Conditional on Xᵢ” — i.e., after holding observed baseline traits Xᵢ fixed' }
      ],
      example: 'Held automatically in a randomized experiment. In observational economics data, it is a bold, untestable assumption claiming we measured every important driver of selection in Xᵢ.',
      section: '§2, §6 (pp. 3, 12)'
    },
    {
      id: 'overlap',
      lane: 1,
      row: 2,
      label: 'Overlap & Balance',
      shortSym: '0<e(X)<1',
      symbol: '0 < e(Xᵢ) < 1',
      title: 'Covariate Overlap (Positivity) & Balance',
      plain: 'For every kind of unit (every value of X), you need BOTH treated examples and control examples in your data. If rich cities ALWAYS get treated and poor cities NEVER get treated, there is zero overlap—any model is just guessing blindly by extrapolation!',
      parts: [
        { token: 'e(Xᵢ)', meaning: 'Probability that a unit with traits Xᵢ gets treated' },
        { token: '0 < e(Xᵢ) < 1', meaning: 'Probability is strictly between 0% and 100% (nobody is guaranteed treatment or control)' }
      ],
      example: 'Look at the Figure 1 Sandbox on this page: in the green middle zone (X ≈ 45), treated and control dots mix (“good overlap”). At X = 25 or X = 70, only one group exists (“poor overlap”), causing BART and Linear priors to become dangerously overconfident!',
      section: '§2, §4b (pp. 3–4, 9–10)'
    },
    {
      id: 'ignorability',
      lane: 1,
      row: 3,
      label: 'Ignorability',
      shortSym: 'Rule a+b',
      symbol: 'Unconfounded + Overlap',
      title: 'Ignorable Assignment Mechanism (Strong Ignorability)',
      plain: 'Rosenbaum & Rubin’s umbrella term combining TWO requirements: (a) Unconfoundedness (no hidden confounders) AND (b) Overlap (both groups exist across X). When both hold, you can safely learn causal effects by comparing observed treated vs. control outcomes at each X.',
      parts: [
        { token: '(a) Unconfoundedness', meaning: 'No hidden confounder U lurking outside X' },
        { token: '(b) Overlap', meaning: 'Comparable treated and control units exist at every X' }
      ],
      example: 'Why is it called “ignorable”? Because once you condition on X under these two rules, the exact formula that assigned treatment drops out of the Bayesian outcome likelihood (§3b)—though ignoring overlap in practice is still perilous!',
      section: '§2–3 (pp. 3, 6)'
    },
    {
      id: 'design-stage',
      lane: 1,
      row: 4,
      label: 'Design Stage',
      shortSym: '(Z,X) 1st',
      symbol: '(Z, X) first → Y later',
      title: 'The Design Stage vs. Analysis Stage (Rubin 2007)',
      plain: 'Splitting an observational study into two strict phases: first, in the DESIGN STAGE, you hide the outcome column Y completely and check/fix covariate balance and overlap using only (Z, X) (via matching, trimming, or propensity scores). Only then do you enter the ANALYSIS STAGE to model Y.',
      parts: [
        { token: 'Design Stage (Z, X)', meaning: 'Check overlap, trim unmatched tails, estimate ê(X) WITHOUT peeking at Y' },
        { token: 'Analysis Stage (Y | Z, X)', meaning: 'Fit Bayesian outcome models on well-balanced data to estimate causal effects' }
      ],
      example: 'One of the paper’s sharpest messages: Bayesians often jump straight to fitting fancy outcome models (Analysis Stage) and skip the Design Stage. Doing the Design Stage first makes Bayesian conclusions vastly less sensitive to priors!',
      section: '§2, §5, §8 (pp. 4, 10, 18)'
    },

    /* ---------------- LANE 2: ESTIMANDS ---------------- */
    {
      id: 'ite-cate',
      lane: 2,
      row: 0,
      label: 'ITE & CATE',
      shortSym: 'τ(x)',
      symbol: 'τ(x) = μ₁(x) − μ₀(x)',
      title: 'Individual Effect (ITE, τᵢ) vs. Subgroup Effect (CATE, τ(x))',
      plain: 'Both measure “who benefits more or less” (treatment heterogeneity), and papers often confuse them! ITE (τᵢ) is one single individual’s personal gain (noisy and partly unidentifiable). CATE τ(x) is the AVERAGE causal gain across all individuals who share baseline characteristics X = x.',
      parts: [
        { token: 'τᵢ = Yᵢ(1) − Yᵢ(0)', meaning: 'ITE: exact effect for single unit i (includes idiosyncratic noise)' },
        { token: 'τ(x) = μ₁(x) − μ₀(x)', meaning: 'CATE: average causal effect for the subgroup with traits X = x' }
      ],
      example: '“How much did THIS specific municipality (#42) gain?” = ITE. “How much do Southern municipalities with low fiscal capacity gain on average?” = CATE. Flexible Bayesian models (BART / BCF) excel at estimating CATE with honest credible intervals.',
      section: '§2, §4a (pp. 3, 8)'
    },
    {
      id: 'sate',
      lane: 2,
      row: 1,
      label: 'Sample ATE (SATE)',
      shortSym: 'τˢ',
      symbol: 'τˢ = (1/N) ∑ [Yᵢ(1)−Yᵢ(0)]',
      title: 'SATE — Sample Average Treatment Effect (τˢ)',
      plain: 'The average causal effect solely across the exact N units sitting in your current sample—NOT generalizing to any wider population outside your dataset.',
      parts: [
        { token: '1/N ∑', meaning: 'Simple average over the N units in your observed dataset' },
        { token: 'Yᵢ(1) − Yᵢ(0)', meaning: 'Combines observed Yᵢᵒᵇˢ with imputed counterfactual Yᵢᵐⁱˢ for each unit' }
      ],
      example: 'If your dataset already contains ALL 20 Italian regions (N = 20), there is no larger population of Italian regions—you care about SATE! Because half of each region’s pair is imputed, SATE has the narrowest posterior uncertainty, but its width depends on unidentifiable ρ.',
      section: '§2–3 (pp. 3, 5–7)'
    },
    {
      id: 'mate',
      lane: 2,
      row: 2,
      label: 'Mixed ATE (MATE)',
      shortSym: 'τᴹ',
      symbol: 'τᴹ = (1/N) ∑ τ(Xᵢ; θ_Y)',
      title: 'MATE — Mixed Average Treatment Effect (τᴹ)',
      plain: 'A clever middle ground between SATE and PATE—and what 90% of Bayesian causal papers ACTUALLY compute! You average the smooth expected subgroup effects τ(Xᵢ) across the observed Xᵢ values in your sample, without trying to model the probability distribution of X itself.',
      parts: [
        { token: 'τ(Xᵢ; θ_Y)', meaning: 'Expected causal effect at unit i’s covariates Xᵢ (noise averaged out)' },
        { token: '(1/N) ∑', meaning: 'Averaged over the empirical Xᵢ values in the sample (no model needed for P(X))' }
      ],
      example: 'Unlike SATE, MATE does NOT depend on the unobservable correlation ρ. Unlike PATE, you don’t have to build a massive multivariate probability model for 30 covariates X! Posterior uncertainty sits neatly in the middle: Var(SATE) ≤ Var(MATE) ≤ Var(PATE).',
      section: '§3a (pp. 5–6)'
    },
    {
      id: 'pate',
      lane: 2,
      row: 3,
      label: 'Population ATE (PATE)',
      shortSym: 'τᴾ',
      symbol: 'τᴾ = E[Y(1) − Y(0)]',
      title: 'PATE — Population Average Treatment Effect (τᴾ)',
      plain: 'The average causal effect in the entire target population from which your sample of N units was randomly drawn. Standard target of Frequentist econometrics.',
      parts: [
        { token: 'E[ … ]', meaning: 'Average across the entire super-population distribution of covariates F(x; θ_X)' },
        { token: 'Widest Uncertainty', meaning: 'Accounts for both outcome uncertainty (θ_Y) AND sampling variation in X (θ_X)' }
      ],
      example: 'If you survey 1,000 Italian firms to infer the average effect across ALL 4 million Italian firms, your target is PATE. Under Bayes, getting PATE requires modeling P(X) or re-weighting X via the Bayesian bootstrap.',
      section: '§2–3 (pp. 3, 5, 7)'
    },
    {
      id: 'rho',
      lane: 2,
      row: 4,
      label: 'Counterfactual Corr.',
      shortSym: 'ρ',
      symbol: 'ρ = Corr(Yᵢ(1), Yᵢ(0))',
      title: 'Unobservable Counterfactual Correlation (ρ)',
      plain: 'Measures whether units with unusually high outcomes WITHOUT treatment (relative to their X) also tend to have unusually high outcomes WITH treatment. Because we never see both Yᵢ(1) and Yᵢ(0) for the same unit, data give ZERO information about ρ!',
      parts: [
        { token: 'ρ = 0', meaning: 'Treated and untreated residuals are independent given X (wider SATE interval)' },
        { token: 'ρ = 1', meaning: 'Perfect correlation of individual shocks (narrowest SATE interval)' }
      ],
      example: 'Try dragging the ρ slider in Tab 1 of the Explorer: notice how MATE and PATE don’t flinch at all, while SATE’s posterior curve squeezes narrower as ρ → 1! Also affects questions like “What fraction of citizens benefited, Pr(Yᵢ(1) > Yᵢ(0))?”',
      section: '§3b (pp. 6–7)'
    },

    /* ---------------- LANE 3: THE BAYESIAN ENGINE ---------------- */
    {
      id: 'bayes-posterior',
      lane: 3,
      row: 0,
      label: 'Prior → Posterior',
      shortSym: 'P(θ|Y)',
      symbol: 'P(θ|Data) ∝ P(θ)·P(Data|θ)',
      title: 'Prior, Likelihood, Posterior & 95% Credible Bands',
      plain: 'In Bayesian statistics, unknown quantities θ have probability distributions. You start with a PRIOR (structural assumptions, like smoothness or sparsity), multiply by the LIKELIHOOD (how well θ explains observed data), and get the POSTERIOR—from which you read off a 95% Credible Band directly.',
      parts: [
        { token: 'Prior P(θ)', meaning: 'Structural assumptions before seeing Y (e.g., tree depth, smoothness, shrinkage)' },
        { token: 'Likelihood', meaning: 'Information contributed by the observed data' },
        { token: '95% Credible Band', meaning: 'Range containing the true causal effect with 95% posterior probability given model + data' }
      ],
      example: 'Unlike a Frequentist confidence interval (based on hypothetical repeated sampling), a Bayesian posterior lets you directly calculate “There is an 88% probability that this reform increases investment by at least 2%” and plug it into policy decisions.',
      section: '§1, §3, §8 (pp. 2, 5, 18)'
    },
    {
      id: 'data-augmentation',
      lane: 3,
      row: 1,
      label: 'Data Augmentation',
      shortSym: 'Impute',
      symbol: 'Impute Yᵐⁱˢ ↔ Update θ',
      title: 'Data Augmentation (Iterative Counterfactual Imputation)',
      plain: 'The computational workhorse of Rubin-style Bayesian causal inference: an alternating two-step ping-pong loop (MCMC / Gibbs sampling) that turns a hard missing-data problem into two easy complete-data steps.',
      parts: [
        { token: 'Step 1 (Impute)', meaning: 'Simulate plausible values for missing counterfactuals Yᵐⁱˢ (or hidden strata Uᵢ) using current θ' },
        { token: 'Step 2 (Update)', meaning: 'Re-estimate model parameters θ from the newly “completed” table, then repeat!' }
      ],
      example: 'In Instrumental Variables (§7a), we don’t know whether an untreated control person is a Complier or a Never-Taker. Data augmentation flips a weighted coin for their hidden label Uᵢ on each cycle, automatically propagating uncertainty into the causal effect!',
      section: '§3b, §6a, §7a (pp. 6, 13, 15)'
    },
    {
      id: 'prior-independence',
      lane: 3,
      row: 2,
      label: 'Prior Independence',
      shortSym: 'θ_Z⊥θ_Y',
      symbol: 'θ_X ⊥ θ_Z ⊥ θ_Y',
      title: 'Rubin’s 3-Part Factorization & Prior Independence (Assumption 3.2)',
      plain: 'Rubin splits the world into 3 models: (1) how traits X are distributed (θ_X), (2) who gets treated Z given X (θ_Z), and (3) how outcomes Y behave given X (θ_Y). “Prior Independence” assumes knowing who gets treated tells you nothing a priori about how outcomes work.',
      parts: [
        { token: 'θ_Z (Assignment)', meaning: 'Parameters governing the propensity score e(X)' },
        { token: 'θ_Y (Outcome)', meaning: 'Parameters governing potential outcomes Y(1), Y(0)' },
        { token: 'θ_Z ⊥ θ_Y', meaning: 'Independent priors → makes propensity score drop out of the posterior!' }
      ],
      example: 'Sounds harmless, right? Yet in high dimensions (say p = 100 candidate controls), Prior Independence backfires badly: variables strongly driving Z often also affect Y, and treating θ_Z and θ_Y as unrelated causes severe confounding bias (§4b)!',
      section: '§3a–3b, §4b (pp. 5–6, 10)'
    },
    {
      id: 'identifiability',
      lane: 3,
      row: 3,
      label: 'Identifiability',
      shortSym: 'Spectrum',
      symbol: 'Identified ↔ Prior-Driven',
      title: 'Identifiability Continuum & Transparent Parameterization',
      plain: 'Frequentists treat identifiability as black-or-white (either infinite data pin a number down, or they don’t). Li, Ding & Mealli endorse Gustafson’s view: in Bayes, identifiability is a CONTINUUM depending on how flat the likelihood is. Good practice separates data-identified parameters from prior-only sensitivity parameters.',
      parts: [
        { token: 'Strongly Identified', meaning: 'Data overwhelm the prior as N grows (e.g., arm means μ₁(x), μ₀(x) inside overlap)' },
        { token: 'Weakly / Unidentified', meaning: 'Posterior stays stuck at the prior even with huge N (e.g., correlation ρ or hidden U)' }
      ],
      example: '“Transparent parameterization” rewrites your model so you clearly see which pieces come from empirical evidence and which pieces come purely from your assumptions—preventing false confidence.',
      section: '§3b, §6b (pp. 6–7, 13)'
    },
    {
      id: 'bayesian-bootstrap',
      lane: 3,
      row: 4,
      label: 'Bayesian Bootstrap',
      shortSym: 'Weights',
      symbol: 'Dirichlet Re-Weighting',
      title: 'The Bayesian Bootstrap (Rubin 1981)',
      plain: 'Instead of resampling rows with replacement (like Efron’s standard bootstrap), you draw smooth random positive weights (from a Dirichlet distribution) for your N data points on each iteration. Simulates a non-parametric posterior without assuming normal/linear distributions.',
      parts: [
        { token: 'Use 1: Modeling P(X)', meaning: 'Propagates covariate distribution uncertainty to move from MATE to PATE' },
        { token: 'Use 2: Wrapping Estimators', meaning: 'Wraps Frequentist IPW / 2SLS / DR formulas in posterior draws' }
      ],
      example: 'Notice the authors’ candid critique (§3b & §5c): simply wrapping Frequentist IPW or 2SLS in a Bayesian bootstrap can feel like “Bayesian for the sake of being Bayesian” unless it solves a genuine finite-sample problem!',
      section: '§3b, §5c (pp. 7, 12)'
    },

    /* ---------------- LANE 4: MODELS, PROPENSITY & TRAPS ---------------- */
    {
      id: 'propensity-score',
      lane: 4,
      row: 0,
      label: 'Propensity Score',
      shortSym: 'e(X)',
      symbol: 'e(x) = Pr(Zᵢ = 1 | Xᵢ = x)',
      title: 'The Propensity Score e(X) & Estimated ê(X)',
      plain: 'Collapses 20 or 50 baseline covariates Xᵢ into ONE single number between 0 and 1: the probability that a unit with traits Xᵢ receives treatment. Rosenbaum & Rubin (1983) proved a magic theorem: matching or stratifying on this single number balances ALL covariates X simultaneously!',
      parts: [
        { token: 'e(Xᵢ)', meaning: 'True probability of receiving treatment given baseline traits Xᵢ' },
        { token: 'ê(Xᵢ)', meaning: 'Propensity score estimated from data (e.g., via logistic regression or trees on Z ~ X)' }
      ],
      example: 'If two municipalities—one in Lombardy, one in Campania—both had a 35% predicted probability of winning a grant given their covariates (ê = 0.35), comparing them removes systematic confounding from those covariates.',
      section: '§2, §5 (pp. 4, 10–12)'
    },
    {
      id: 'ipw-dr',
      lane: 4,
      row: 1,
      label: 'IPW & Doubly Robust',
      shortSym: 'τ̂_dr',
      symbol: '1/ê(X) & τ̂_dr',
      title: 'Inverse Probability Weighting (IPW), Hájek & Double Robustness',
      plain: 'IPW gives rare “surprise” observations bigger weight (e.g., a treated unit whose ê(X) was only 0.20 gets weight 1/0.20 = 5) so treated and control groups look identical on X. A DOUBLY ROBUST (τ̂_dr) estimator pairs IPW with an outcome regression so you stay consistent if EITHER model is right!',
      parts: [
        { token: 'IPW / Hájek', meaning: 'Reweights units by 1/ê(X) (treated) and 1/(1−ê(X)) (control); Hájek normalizes weights to sum to 1' },
        { token: 'Doubly Robust (τ̂_dr)', meaning: 'Outcome prediction + IPW-weighted residual; consistent if e(X) OR μ(x) is right!' }
      ],
      example: 'Think of Double Robustness as wearing both a belt and suspenders: if your outcome equation misses a curve, an accurate propensity model saves you—and vice versa. Adding ê(X) into a flexible Bayesian outcome model (§5a) creates a Bayesian analogue of double robustness!',
      section: '§2, §5a–5c (pp. 4, 11–12)'
    },
    {
      id: 'bart-gp',
      lane: 4,
      row: 2,
      label: 'BART & Gaussian Proc.',
      shortSym: 'Trees/GP',
      symbol: 'Flexible μ(z, x) Priors',
      title: 'BART (Regression Trees), Gaussian Processes (GP) & S/T-Learners',
      plain: 'Instead of forcing outcomes to follow straight lines, Bayesian non-parametrics let curves bend automatically. BART adds together ~200 tiny decision trees (shrunk so none overfits); Gaussian Processes (GP) fit smooth curves based on how close points are. S-Learner fits 1 shared model μ(z,x); T-Learner fits 2 separate models μ₁(x) and μ₀(x).',
      parts: [
        { token: 'BART', meaning: 'Bayesian Additive Regression Trees—fast, great defaults, top performer inside good overlap' },
        { token: 'Gaussian Process (GP)', meaning: 'Smooth kernel prior—slower, but honestly widens error bars when overlap vanishes!' },
        { token: 'S- vs. T-Learner', meaning: 'Single model with Z as an input (S) vs. Two separate models for Z=1 and Z=0 (T)' }
      ],
      example: 'In Figure 1, BART’s tree splits flatten out like stair-steps outside the data range and keep deceptively narrow error bars, whereas a Gaussian Process fans its credible band wide open to warn you: “No data here!”',
      section: '§4a–4b (pp. 8–10)'
    },
    {
      id: 'ric-bma',
      lane: 4,
      row: 3,
      label: 'RIC & BMA Trap',
      shortSym: 'RIC / ω',
      symbol: 'Shrinkage → Bias (ω)',
      title: 'Regularization-Induced Confounding (RIC), Prior Dogmatism & Linked BMA Priors',
      plain: 'THE #1 high-dimensional trap in Causal Bayes! When you have many candidate control variables (in BMA, LASSO, or Ridge) and shrink/drop variables based ONLY on how well they predict Y, you accidentally drop variables that have a small effect on Y but a HUGE effect on treatment Z—re-introducing omitted-variable bias!',
      parts: [
        { token: 'RIC / Prior Dogmatism', meaning: 'Standard shrinkage on Y alone biases the treatment coefficient—even in large samples!' },
        { token: 'Dependent Priors (ω)', meaning: 'Solution (§5b): boost prior odds ω of keeping Xⱼ in the Y model whenever Xⱼ predicts Z!' }
      ],
      example: 'Crucial if you use Bayesian Model Averaging (BMA) in economics: standard outcome-only BMA selects good predictors of GDP, NOT all confounders of policy Z! Wang, Parmigiani & Dominici (2012) fix this by linking spike-and-slab inclusion indicators across the Z and Y equations.',
      section: '§4b, §5b (pp. 10–12)'
    },
    {
      id: 'model-feedback',
      lane: 4,
      row: 4,
      label: 'Model Feedback Trap',
      shortSym: 'Y → e(X)',
      symbol: 'Y leaks into e(X)',
      title: 'The Model Feedback Problem in Dogmatic Joint Bayes',
      plain: 'Suppose you include e(X; θ_Z) inside your outcome model μ(Z, X, e(X)) and estimate θ_Z and θ_Y TOGETHER in one unified Bayesian posterior. Sounds textbook-pure—but if your outcome equation is even slightly misspecified, errors from Y flow backward via Bayes’ rule and warp θ_Z!',
      parts: [
        { token: 'Dogmatic Joint Bayes', meaning: 'Single joint posterior updating θ_Z from both Z and Y simultaneously' },
        { token: 'Feedback Distortion', meaning: 'Outcome residuals corrupt e(X), ruining covariate balance and biasing causal estimates' }
      ],
      example: 'The propensity score is supposed to summarize ONLY how treatment was assigned (Z given X), completely blind to outcomes Y. Letting Y “vote” on the propensity score breaks the firewall between the Design Stage and Analysis Stage.',
      section: '§5a (p. 11)'
    },
    {
      id: 'bcf',
      lane: 4,
      row: 5,
      label: 'Causal Forest (BCF)',
      shortSym: 'BCF',
      symbol: 'g₁(x, ê(x)) + g₂(x)·z',
      title: 'Bayesian Causal Forest (BCF — Hahn, Murray & Carvalho 2020)',
      plain: 'The flagship modern method endorsed by Li, Ding & Mealli! It solves three problems at once: (1) estimates ê(X) in Stage 1 first (stopping Model Feedback), (2) feeds ê(X) into baseline BART trees g₁ (stopping Regularization-Induced Confounding), and (3) puts a separate, gentler BART prior on subgroup causal effect g₂(x)!',
      parts: [
        { token: 'ê(x) (Stage 1)', meaning: 'Estimated propensity score plugged in as an extra coordinate to protect against confounding' },
        { token: 'g₁(x, ê(x))', meaning: 'Flexible BART tree ensemble predicting baseline untreated outcome Y(0)' },
        { token: 'g₂(x) · z', meaning: 'Separate BART tree ensemble directly modeling heterogeneous causal effect CATE τ(x)!' }
      ],
      example: 'Why not just use a T-Learner (two separate BART models)? Because subtracting two noisy flex-curves wildly overfits heterogeneity! BCF shrinks g₂(x) directly toward homogeneous effects unless the data provide real evidence of subgroup differences.',
      section: '§4a, §5a, §8 (pp. 8, 11, 19)'
    },

    /* ---------------- LANE 5: EXTENSIONS & SENSITIVITY ---------------- */
    {
      id: 'evalue',
      lane: 5,
      row: 0,
      label: 'Sensitivity & E-Value',
      shortSym: 'E-val',
      symbol: 'RR + √[RR(RR−1)]',
      title: 'Sensitivity Analysis, Risk Ratio (RR_ZY), E-Value & Copulas',
      plain: 'Since we can never prove “no hidden confounder U exists” in observational data, sensitivity analysis asks: “HOW STRONG would a hidden confounder have to be to wipe out my result?” The E-value (co-invented by co-author Peng Ding!) gives that threshold in one formula with zero modeling assumptions.',
      parts: [
        { token: 'RR_ZY', meaning: 'Observed Risk Ratio (how many times more likely the outcome is under Z=1 vs Z=0)' },
        { token: 'E-Value', meaning: 'Minimum association U must have with BOTH Z and Y to explain away the observed effect' },
        { token: 'Latent-U / Copula Bayes', meaning: 'Bayesian alternatives that simulate hidden U or separate fit from confounding via copulas' }
      ],
      example: 'If your policy doubles the rate of firm survival (RR = 2.0), the E-value is 3.41×: a critic claiming confounding must point to an unmeasured factor that triples BOTH the chance of getting the policy AND the chance of survival!',
      section: '§6a–6b (pp. 12–14)'
    },
    {
      id: 'iv-2sls',
      lane: 5,
      row: 1,
      label: 'Instruments & 2SLS',
      shortSym: 'τ_co',
      symbol: 'ITT_Y / ITT_W = τ_co',
      title: 'Instrumental Variables (IV), 2SLS & Complier Effect (τ_co / LATE)',
      plain: 'When treatment uptake Wᵢ is hopelessly confounded by hidden factors, we look for an INSTRUMENT Zᵢ—an external random or quasi-random “nudge” that pushes some people into taking Wᵢ without directly affecting outcome Yᵢ. Dividing the nudge’s effect on Y by its effect on W (2SLS) isolates the causal effect for Compliers!',
      parts: [
        { token: 'Zᵢ → Wᵢ → Yᵢ', meaning: 'Zᵢ = exogenous instrument/assignment; Wᵢ = actual treatment taken; Yᵢ = outcome' },
        { token: 'ITT_Y / ITT_W (2SLS)', meaning: '(Effect of Z on Y) ÷ (Share induced by Z to take W) = Complier effect τ_co (LATE)' }
      ],
      example: 'In an EU funding program with an arbitrary population cutoff, being just above the cutoff (Zᵢ = 1) nudges municipalities into executing the project (Wᵢ = 1), identifying the project’s causal effect among municipalities induced by eligibility.',
      section: '§7a (pp. 14–15)'
    },
    {
      id: 'principal-strata',
      lane: 5,
      row: 2,
      label: 'Principal Strata',
      shortSym: 'Uᵢ',
      symbol: 'Uᵢ = (Wᵢ(1), Wᵢ(0))',
      title: 'Principal Stratification: Compliers, Always-Takers, Never-Takers & Defiers',
      plain: 'Frangakis & Rubin’s big generalization of IV (and Fabrizia Mealli’s specialty!). Classify every unit by how its post-treatment behavior Wᵢ WOULD respond under Z=1 vs Z=0. Because that pair Uᵢ = (Wᵢ(1), Wᵢ(0)) is fixed character trait, comparing Y(1) vs Y(0) inside one group is a pure, unconfounded causal effect!',
      parts: [
        { token: 'Compliers (1, 0)', meaning: 'Take treatment if encouraged (Z=1), skip it if not (Z=0)' },
        { token: 'Always-Takers (1, 1)', meaning: 'Take treatment either way' },
        { token: 'Never-Takers (0, 0)', meaning: 'Refuse treatment either way' },
        { token: 'Defiers (0, 1)', meaning: 'Do the exact opposite of their assignment' }
      ],
      example: 'Look at Tab 3: anyone observed with (Z=1, W=1) is a MIXTURE of Compliers and Always-Takers! Bayesians treat hidden group membership Uᵢ as missing data and disentangle the mixture via Data Augmentation—unlocking RDD, mediation, and truncation-by-death problems.',
      section: '§7a (pp. 14–16)'
    },
    {
      id: 'monotonicity-er',
      lane: 5,
      row: 3,
      label: 'Monotonicity & Excl.',
      shortSym: 'W(1)≥W(0)',
      symbol: 'Wᵢ(1) ≥ Wᵢ(0)',
      title: 'Monotonicity & Exclusion Restriction (Angrist, Imbens & Rubin 1996)',
      plain: 'Because observed (Z, W) cells mix multiple compliance groups, we need two structural rules to pin down Complier effects cleanly: MONOTONICITY rules out perverse “Defiers,” and EXCLUSION RESTRICTION says mere encouragement Z has zero effect on people whose actual behavior W didn’t change.',
      parts: [
        { token: 'Monotonicity: Wᵢ(1) ≥ Wᵢ(0)', meaning: 'Encouragement never makes anyone LESS likely to take treatment (0% Defiers)' },
        { token: 'Exclusion Restriction', meaning: 'For Always-Takers and Never-Takers (where W(1)=W(0)), Yᵢ(1) = Yᵢ(0)' }
      ],
      example: 'Notice an advantage of the Bayesian mixture formulation: if you suspect a small violation of Exclusion Restriction, you can put an informative prior around zero rather than assuming it holds with 100% rigidity!',
      section: '§7a (p. 15)'
    },
    {
      id: 'time-varying-g',
      lane: 5,
      row: 4,
      label: 'Sequential g-Formula',
      shortSym: 'L₁, Z₂',
      symbol: 'L₀ → Z₁ → L₁ → Z₂ → Y',
      title: 'Time-Varying Confounding (L₁) & Bayesian g-Computation (g-Formula)',
      plain: 'In multi-year panel data, policies happen repeatedly (Z₁ in Year 1, Z₂ in Year 2), and intermediate economic conditions L₁ (end of Year 1) are BOTH caused by Year-1 policy Z₁ AND drive Year-2 policy Z₂! Standard panel regression breaks either way; Robins’s g-Formula models each step chronologically and integrates over simulated paths of L₁.',
      parts: [
        { token: 'Control for L₁? TRAP!', meaning: 'Blocks the indirect causal effect Z₁ → L₁ → Y (post-treatment bias)' },
        { token: 'Omit L₁? TRAP!', meaning: 'Leaves Z₂ confounded because policymakers reacted to L₁' },
        { token: 'Bayesian g-Formula', meaning: 'Fits P(L₁|Z₁,L₀) and P(Y|Z₁,Z₂,L₀,L₁), then averages over posterior draws of L₁!' }
      ],
      example: 'Suppose Year-1 fiscal stimulus (Z₁) lowers unemployment (L₁), which then convinces Parliament not to pass Year-2 stimulus (Z₂). Bayesian g-computation properly evaluates “What if we stimulated in BOTH years vs. NEITHER year?”',
      section: '§7b (pp. 16–18)'
    },
    {
      id: 'g-null-paradox',
      lane: 5,
      row: 5,
      label: 'g-Null Paradox & MSM',
      shortSym: 'g-Null',
      symbol: 'Rigid Models Rule Out 0',
      title: 'The g-Null Paradox & Marginal Structural Models (MSM)',
      plain: 'A famous mathematical trap discovered by Robins & Wasserman (1997): if you plug overly simple linear regressions into the multi-period g-formula, the algebra of multiplying them together can make a zero causal effect mathematically IMPOSSIBLE—forcing your Bayesian posterior to find a fake effect even when none exists!',
      parts: [
        { token: 'g-Null Paradox', meaning: 'Rigid parametric g-computation rules out the null hypothesis of zero effect a priori' },
        { token: 'Fix 1: Flexible Priors', meaning: 'Use non-parametric Bayesian models (like BART / Dirichlet processes) inside g-formula' },
        { token: 'Fix 2: MSM', meaning: 'Marginal Structural Models generalize IPW weighting across multiple time periods' }
      ],
      example: 'Another reminder of the authors’ core theme: Bayesian priors are never “neutral” automatically—in sequential settings, flexible model specification and checking overlap across treatment histories are indispensable.',
      section: '§7b (pp. 17–18)'
    }
  ];

  /* Directed Relationship Edges between Concepts */
  const EDGES = [
    { from: 'treatment-z', to: 'potential-outcomes', verb: 'defines' },
    { from: 'potential-outcomes', to: 'missing-data', verb: 'creates' },
    { from: 'potential-outcomes', to: 'ite-cate', verb: 'contrasted in' },
    { from: 'covariates-x', to: 'confounder', verb: 'captures observed' },
    { from: 'covariates-x', to: 'propensity-score', verb: 'summarized by' },
    { from: 'confounder', to: 'unconfoundedness', verb: 'ruled out by' },
    { from: 'confounder', to: 'evalue', verb: 'stress-tested by' },
    { from: 'confounder', to: 'iv-2sls', verb: 'bypassed via' },

    { from: 'sutva', to: 'potential-outcomes', verb: 'stabilizes' },
    { from: 'unconfoundedness', to: 'ignorability', verb: 'part (a) of' },
    { from: 'overlap', to: 'ignorability', verb: 'part (b) of' },
    { from: 'overlap', to: 'design-stage', verb: 'verified in' },
    { from: 'overlap', to: 'bart-gp', verb: 'governs tail width of' },
    { from: 'design-stage', to: 'propensity-score', verb: 'estimates' },
    { from: 'design-stage', to: 'bcf', verb: 'anchors Stage 1 of' },
    { from: 'ignorability', to: 'prior-independence', verb: 'paired with' },

    { from: 'ite-cate', to: 'sate', verb: 'sample average' },
    { from: 'ite-cate', to: 'mate', verb: 'empirical-X average' },
    { from: 'ite-cate', to: 'pate', verb: 'population average' },
    { from: 'ite-cate', to: 'bcf', verb: 'targeted by g₂(x) in' },
    { from: 'missing-data', to: 'data-augmentation', verb: 'imputed via' },
    { from: 'missing-data', to: 'rho', verb: 'hides' },
    { from: 'rho', to: 'sate', verb: 'narrows posterior of' },
    { from: 'rho', to: 'identifiability', verb: 'classic example of' },
    { from: 'pate', to: 'bayesian-bootstrap', verb: 'X-uncertainty via' },

    { from: 'bayes-posterior', to: 'data-augmentation', verb: 'computed via' },
    { from: 'bayes-posterior', to: 'bart-gp', verb: 'places priors on' },
    { from: 'prior-independence', to: 'ric-bma', verb: 'causes high-D trap' },
    { from: 'identifiability', to: 'evalue', verb: 'motivates sensitivity' },

    { from: 'propensity-score', to: 'overlap', verb: 'diagnoses' },
    { from: 'propensity-score', to: 'ipw-dr', verb: 'weights units in' },
    { from: 'propensity-score', to: 'model-feedback', verb: 'corrupted in joint' },
    { from: 'propensity-score', to: 'bcf', verb: 'plugged into' },
    { from: 'ipw-dr', to: 'bcf', verb: 'Bayesian analogue in' },
    { from: 'bart-gp', to: 'bcf', verb: 'building blocks of' },
    { from: 'ric-bma', to: 'bcf', verb: 'solved by' },
    { from: 'model-feedback', to: 'bcf', verb: 'cut by two-stage' },

    { from: 'iv-2sls', to: 'principal-strata', verb: 'generalized by' },
    { from: 'monotonicity-er', to: 'iv-2sls', verb: 'identifies LATE in' },
    { from: 'monotonicity-er', to: 'principal-strata', verb: 'simplifies mixtures in' },
    { from: 'data-augmentation', to: 'principal-strata', verb: 'imputes latent Uᵢ in' },
    { from: 'time-varying-g', to: 'g-null-paradox', verb: 'parametric risk of' },
    { from: 'bart-gp', to: 'g-null-paradox', verb: 'mitigates' }
  ];

  const NODE_MAP = Object.fromEntries(NODES.map((n) => [n.id, n]));

  return { LANES, TOUR, NODES, EDGES, NODE_MAP };
})();
