---
day: 2
title: Deposit economics: FTP, margin, betas and what a balance is worth
minutes: 180
---

# Day 2: Deposit economics: FTP, margin, betas and what a balance is worth

## Objectives

By the end of today you should be able to:

1. Build a contribution P&L for a deposit account from first principles.
2. Explain funds transfer pricing (FTP) and why it decides which products look profitable.
3. Define deposit beta, explain how it behaves in rising and falling rate cycles, and calculate the earnings impact of a beta assumption.
4. Explain why stable deposits are worth more than their spread, using liquidity and duration concepts.
5. Answer a CFO's questions about deposit value without hand-waving.

## Lesson 2.1: How a deposit makes money

A deposit earns nothing on its own. It is worth what the bank can do with the money, less what the bank pays for it and spends to keep it. The standard contribution view:

**Deposit contribution = FTP credit - interest paid - cost to serve - FDIC assessment + net fees and interchange + liquidity and stability value (often embedded in FTP)**

| Line | What drives it | Who usually owns the number |
|---|---|---|
| FTP credit | The internal rate Treasury credits a deposit for the funding it provides, based on its expected life | Treasury / Finance |
| Interest paid | The rate on the account, by tier and segment | Product recommends; rate-setting group approves |
| Cost to serve | Branch, call center, servicing, statements, cards, fraud losses, technology | Finance allocations |
| FDIC assessment | The bank's assessment rate applied to its assessment base | Finance |
| Net fees | Monthly fees net of waivers, overdraft/NSF, service fees | Product |
| Interchange | Debit card income, driven by transactions per account and whether the bank is a regulated issuer | Product / Payments |

**Worked example: a consumer checking account (illustrative numbers).** Illustrative rates; your bank's FTP curve applies.

| Item | Assumption | Annual value |
|---|---|---|
| Average balance | $6,000 | |
| FTP credit | 3.25% | $195 |
| Interest paid | 0.05% | -$3 |
| **Net interest contribution** | | **$192** |
| Debit interchange | 30 transactions a month x $0.24 | $86 |
| Net fees (monthly fee net of waivers, other fees) | | $36 |
| Cost to serve (allocated) | | -$150 |
| FDIC assessment | 5 basis points on balance | -$3 |
| **Contribution** | | **$161** |

Notice what dominates: the balance. Doubling the balance to $12,000 adds about $192 of net interest. Cutting cost to serve by 20% adds $30. This is why primacy (being the account where the paycheck lands) is the economic engine of checking.

**Interchange arithmetic.** For a bank with $10 billion or more in assets, Regulation II has capped debit interchange at 21 cents plus 0.05% of the transaction, plus a 1-cent fraud-prevention adjustment. On a $45 purchase: $0.21 + $0.0225 + $0.01 = about $0.24. Smaller banks are exempt and typically earn materially more per transaction. In October 2026 the Eighth Circuit affirmed a ruling that vacated the cap, but the vacatur does not take effect until the court issues its mandate, and the Federal Reserve may seek further review. Treat the current cap as in force and the economics as uncertain. [S1] [S2]

## Lesson 2.2: Funds transfer pricing (FTP)

FTP is the internal pricing system that moves interest rate and liquidity risk from the business lines to Treasury. Lenders are charged for the funds they use; deposit gatherers are credited for the funds they provide. Without FTP, every deposit looks free and every loan looks wildly profitable.

**How the credit is set for deposits.**
- **Term deposits (CDs).** Credited at the matched-term rate on the bank's funding curve. A 12-month CD is credited roughly at the 12-month wholesale rate.
- **Non-maturity deposits (checking, savings, MMDA).** These have no contractual maturity, so Treasury models their behavior. The model splits balances into a **core, stable portion** (credited at a longer-term rate, because it behaves like long-term funding) and a **volatile portion** (credited at a short-term rate). The modeled average life and the rate sensitivity (beta) drive the credit.
- **Liquidity premium.** Many banks add a credit for stable balances that would survive stress, and a charge for balances that would run. Large banks are expected to do this; the interagency guidance on FTP (SR 16-3) sets out the principles. [S3]

**Why a product manager cares.** FTP decides which products look profitable and which segments get investment. Two common traps:
1. **Single-rate FTP** (every deposit credited at one rate) overvalues hot money and undervalues operating balances.
2. **Stale models** built in a zero-rate era assume deposits are stickier than they proved to be in 2022 and 2023. Ask when decay and beta assumptions were last back-tested.

**The question to ask Finance in week one:** "What FTP curve and assumptions do we use for each deposit product, and when were the decay and beta assumptions last validated against actual behavior?"

## Lesson 2.3: Deposit beta

**Deposit beta** is the share of a change in market rates that a bank passes through to depositors. If the Fed raises rates 100 basis points and your money market rate rises 40 basis points, that product's beta is 40%.

- **Cumulative beta** measures pass-through over a whole cycle. In the 2022 to 2023 hiking cycle, the industry's cumulative interest-bearing deposit beta reached nearly 0.4 by the end of 2022, about the 2015 to 2019 peak but in roughly one year instead of three (Federal Reserve Bank of New York). [S4] By Q2 2024 the cumulative beta for all U.S. banks had reached 0.51 and was still rising after the last hike (Federal Reserve Bank of St. Louis). [S5]
- **Betas differ by product.** Time deposits reprice fastest, then money market, savings and checking (New York Fed). [S4]
- **Betas lag.** Deposit rates follow market rates with a delay, and the lag differs going up and coming down. Banks often reprice slowly on the way up and quickly on the way down, but competition and customer awareness have narrowed that advantage.
- **Betas differ by bank.** Banks with high loan-to-deposit ratios, more rate-sensitive customers, or more uninsured and commercial balances run higher betas.

**Worked example: a rate cut (illustrative rates).** You have $500 million in a money market product paying 3.00%. The Fed cuts 100 basis points. If you hold a 50% beta, you cut to 2.50%.
- Interest expense saved: $500 million x 0.50% = **$2.5 million a year**.
- If you hold a 30% beta instead (cut to 2.70%), you save $1.5 million, a $1.0 million difference.
- The risk: cut too far, too fast, and rate-sensitive balances leave. The product manager's job is to know which balances are rate-sensitive (and segment pricing so you don't cut loyal low-balance customers the same way as large rate shoppers).

**What a deposit leader should be able to say:** "Our through-the-cycle beta on interest-bearing deposits was X, our money market beta was Y, and we are assuming Z in the budget for the next 100 basis points. Here is what happens to NII if we are wrong by 10 points."

## Lesson 2.4: Decay, duration and why stable money is worth more

**Decay** is the rate at which balances in a cohort run off over time, both from account closures and from balance shrinkage in open accounts. A checking cohort might lose 10% to 15% of balances a year; a rate-promotion MMDA cohort can lose far more when the promotion ends.

**Effective duration of deposits.** A non-maturity deposit that is stable and pays a low rate behaves like a long-dated, low-cost bond issued by the bank. That is why stable checking and savings balances support a bank's ability to hold longer-dated assets, and why their value rises when market rates rise.

**Liquidity value.** Regulators distinguish deposits by how likely they are to leave in stress. Under the Liquidity Coverage Ratio used for large banks, stable retail deposits carry a 3% assumed 30-day outflow, other retail deposits 10%, operational deposits from wholesale customers 25% (5% if fully insured), and non-operational deposits from nonfinancial corporations 40% (20% if fully insured and not brokered). Smaller banks are not subject to the LCR, but Treasury groups use the same logic in their stress models. [S6]

**The product implication.** A dollar of insured, operational, relationship balance is worth more than a dollar of uninsured, rate-sensitive, promotional balance, even at the same rate paid. Good FTP captures this. If yours does not, say so.

## Lesson 2.5: The alternatives to deposits and the marginal cost of funds

When deposits fall short, banks fund with:
- **FHLB advances**, priced off market rates and requiring collateral.
- **Brokered CDs**, priced near wholesale rates; treated as less stable.
- **Reciprocal deposits**, which extend insurance for large depositors and are partially excepted from brokered treatment. [S7]
- **Federal Reserve discount window**, a backstop, not a funding plan.

**The marginal cost of funds** is the rate on the next dollar the bank would raise. It sets the ceiling on what a promotional rate can sensibly pay and the value of keeping a balance from leaving. A practical rule: a new or retained core deposit is worth roughly the marginal cost of funds minus its all-in cost (rate plus cost to serve plus acquisition cost amortized over its life).

## Lesson 2.6: Acquisition economics in one page

**Customer acquisition cost (CAC)** for a checking account includes the bonus, marketing, banker incentive, onboarding and account-opening costs, and fraud losses on new accounts.

**Payback example (illustrative).** A $300 bonus plus $50 marketing plus $40 onboarding and incentive = **$390 CAC**. The account contributes $161 a year (Lesson 2.1). If 80% of the value carries into each following year (balance and account attrition combined):

| Year | Contribution | Cumulative |
|---|---|---|
| 1 | $161 | $161 |
| 2 | $129 | $290 |
| 3 | $103 | $393 |

Payback lands at about the end of year three. Two levers change the answer most: the **balance** the account brings (driven by direct deposit and primacy) and the **retention** after the bonus is paid. A bonus that attracts bonus-chasers who leave at month seven never pays back.

**Promotional balances: the new-money test.** A common industry planning assumption is that promotions bring in only about 25% new money, with the rest being the bank's own balances repriced (Curinos, March 2026, based on its proprietary data; no period or sample is published, so treat it as a planning assumption rather than a measured fact). [S8] Always require new-money rules or measure net new balances, not gross promotional balances. Curinos repeated the same 25% figure in its July 2026 white paper (75% shifted from lower-rate accounts in the existing book). [S9]

**Cost per account vs cost per deposit dollar.** Curinos reports the cost to acquire a checking customer doubled from 2018 to 2025, to $559. Only about 6% of people switch checking providers each year and about 15% of those bring more than $10,000, so roughly 1% of prospects carry meaningful deposits. [S9] [S12] Cost per account rewards opening accounts; cost per retained deposit dollar rewards funding them. In one vendor-reported case, an unnamed West Coast bank that changed its campaign measure from cost per acquisition to cost of a deposit dollar got 130% more deposit volume for the same spend (Curinos, Nov 2026). [S10] A single vendor case is direction, not a benchmark; the habit to take from it is to set the measure before the campaign.

**Retention is worth more than acquisition, dollar for dollar.** Curinos reports banks lose an average of $8,600 in checking balances when a customer leaves, against $6,300 on a newly acquired checking account, and estimates every $1 billion of lost deposits adds about $11 million of replacement cost (Jan 2026; the industry data behind the balance figures is not named). [S11] Its July 2026 white paper puts the cost of replacing a lost customer at up to 4 times the cost of keeping one. [S9]

## Questions a deposit leader must answer

1. **What is a dollar of checking balance worth to us, by product and segment?** What good looks like: you can state the FTP credit, the rate paid, and the contribution per account, and you know which assumptions drive it.
2. **What betas are we assuming in the budget, and what happens if we are wrong?** What good looks like: product-level betas, the NII sensitivity to a 10-point beta miss, and a plan for each direction of rate moves.
3. **How do we value stable vs volatile balances?** What good looks like: FTP that credits stability and charges volatility, or a documented gap and a plan to fix it.
4. **What is our marginal cost of funds today?** What good looks like: you know the FHLB and brokered rates for relevant terms and how they compare with your top promotional rates.
5. **What is the payback on our acquisition spend?** What good looks like: CAC by channel, contribution by cohort, and actual retention curves, not assumed ones.

## Knowledge check

### Q1
A money market account has $400 million in balances and pays 3.20%. Market rates fall 100 basis points and you apply a 40% beta. What is the annual interest expense saved?
- [ ] $4.0 million
- [x] $1.6 million
- [ ] $2.4 million
- [ ] $0.4 million
> **Why:** 40% of 100 basis points is 40 basis points. $400 million x 0.40% = $1.6 million.

### Q2
Why do non-maturity deposits need a behavioral model for FTP?
- [ ] Their FTP rate is set by regulators, so the model must match the published curve.
- [x] No contractual maturity, so expected life and rate sensitivity must be estimated.
- [ ] They reprice daily, so the model only needs the overnight rate to credit them.
- [ ] Most are uninsured, so the model must charge for run risk on every balance.
> **Why:** Checking, savings and MMDA balances can leave any day but often stay for years. The model estimates how long they stay and how their rates move.

### Q3
Which deposit generally has the lowest assumed 30-day outflow under the LCR framework?
- [x] Stable, insured retail deposits
- [ ] Non-operational corporate deposits
- [ ] Brokered deposits
- [ ] Operational deposits from wholesale customers
> **Why:** Stable retail deposits carry a 3% outflow; operational wholesale 25% (5% if fully insured); non-operational corporate 40% (20% if fully insured).

### Q4
In the hiking cycle that began in 2022, how did the speed of deposit beta compare with 2015 to 2019?
- [ ] Betas stayed below the prior cycle's levels for the entire period.
- [x] Betas hit the prior cycle's peak in about one year instead of three.
- [ ] Betas moved at the same speed, but peaked at a much higher level.
- [ ] Betas lagged more than before because deposits were so plentiful.
> **Why:** The New York Fed found the cumulative interest-bearing beta reached almost 0.4 by end-2022, matching the 2015 to 2019 peak in about a third of the time.

### Q5
A $10 billion-plus bank's customer makes a $45 debit purchase. Under the current Regulation II cap, about how much interchange does the bank earn?
- [ ] $0.90
- [ ] $0.45
- [x] $0.24
- [ ] $0.05
> **Why:** 21 cents + 0.05% of $45 (2.25 cents) + 1 cent fraud adjustment = about 24 cents.

### Q6
A promotional savings rate pulls in $200 million, but analysis shows $150 million came from the bank's existing accounts. What was the new money share?
- [ ] 75%
- [x] 25%
- [ ] 50%
- [ ] 100%
> **Why:** $50 million of $200 million is new money, 25%. The other $150 million is existing balances now earning a higher rate, which raises cost without adding funding.

### Q7
Which change would most improve the contribution of a typical consumer checking account?
- [ ] Cutting statement printing costs in half across the book
- [x] Making it primary, so the average balance doubles
- [ ] Raising the fee $1 on accounts that already waive it
- [ ] Adding a new debit card design to lift activation
> **Why:** Net interest on the balance dominates checking economics. Primacy drives balances.

### Q8
What is the single most useful question to ask Finance about FTP in your first week?
- [ ] Who built the FTP model, and which team in Finance maintains it today?
- [x] Which curve and decay assumptions apply to each product, and when tested?
- [ ] Can product set its own FTP rates for promotions and for new launches?
- [ ] What FTP rate will each product be measured against in next year's plan?
> **Why:** It surfaces whether the value signals you will manage to are current, and invites a working relationship with Treasury instead of a turf fight.

### Q9
Two campaigns report $250 and $450 per account opened. Before backing the cheaper one, what should you ask for?
- [ ] The response rate for each campaign, broken out by channel and market
- [x] Deposit balances still on the books at 12 months per dollar spent
- [ ] Accounts each campaign opened against the target set in the plan
- [ ] The bonus paid per account and the share of accounts that earned it
> **Why:** Cost per account rewards opening accounts, and Curinos estimates only about 1% of prospects bring meaningful deposits. Retained deposit dollars per dollar spent is the measure that ties marketing spend to funding value.

## Simulation: The CFO wants a beta answer

**Situation.** It is two weeks before budget lock. Market consensus expects two 25-basis-point cuts next year. Finance has assumed a 45% beta on all interest-bearing deposits. Your money market and CD books are 60% of interest-bearing balances; checking and savings are 40%. You know CD betas run high and checking betas run low.

### Decision 1
What do you recommend on the beta assumption?
- [ ] Accept 45% across the board; it is Finance's call.
  > It is Finance's number, but a single beta hides where the money is. You add value by splitting it.
- [x] Propose product-level betas (for example, CDs and MMDA higher, checking and savings lower), with the evidence from the last cycle, and show the NII difference.
  > This is what a product leader brings: behavior by product, grounded in history, translated into dollars.
- [ ] Recommend a 0% beta to protect volume.
  > Holding rates while the market falls overpays rate-sensitive customers and burns margin.

### Decision 2
The CFO asks: "What is your biggest risk if we cut deposit rates quickly?"
- [x] Rate-sensitive balances in the high tiers move to competitors or money market funds, so we should segment cuts by tier and relationship, and watch flows weekly.
  > Correct. Name the risk, the segment it sits in and the monitoring plan.
- [ ] Customers will complain on social media.
  > A reputational risk, but not the economic one.
- [ ] None; customers do not notice rate changes.
  > Rate shopping is easier than ever, especially among affluent customers.

### Decision 3
How will you know whether your betas were right?
- [ ] Wait for the year-end NII result.
  > Too late to act.
- [x] Track monthly balance flows and rates paid by product and tier against the budget assumption, and report the variance with the actions you are taking.
  > This turns a budget assumption into a managed metric.

### Debrief
Deposit leaders earn credibility with Finance by bringing behavior-level evidence and a monitoring plan, not by arguing for higher or lower rates in the abstract.

## Sources

- [S1] 12 CFR Part 235 (Regulation II), Debit Card Interchange Fees and Routing, Section 235.3 and 235.4. https://www.ecfr.gov/current/title-12/chapter-II/subchapter-A/part-235
- [S2] Venable LLP, "Eighth Circuit Vacates Federal Reserve's Debit Card Interchange Fee Cap," Nov 2026 (ruling of Oct 26, 2026; vacatur effective on issuance of the mandate). https://www.venable.com/insights/publications/2026/11/eighth-circuit-vacates-federal-reserves-debit-card
- [S3] Federal Reserve SR 16-3, "Interagency Guidance on Funds Transfer Pricing Related to Funding and Contingent Liquidity Risks," Mar 1, 2016. https://www.federalreserve.gov/supervisionreg/srletters/sr1603.htm
- [S4] Federal Reserve Bank of New York, Liberty Street Economics, "Deposit Betas: Up, Up, and Away?" Apr 2023. https://libertystreeteconomics.newyorkfed.org/2023/04/deposit-betas-up-up-and-away/
- [S5] Federal Reserve Bank of St. Louis, "Higher Deposit Costs Continue to Challenge Banks," Sept 2024. https://www.stlouisfed.org/on-the-economy/2024/sep/higher-deposit-costs-continue-challenge-banks
- [S6] 12 CFR 249.32, Liquidity Coverage Ratio outflow amounts (Federal Reserve). https://www.ecfr.gov/current/title-12/chapter-II/subchapter-A/part-249/subpart-D/section-249.32
- [S7] 12 CFR 337.6, brokered deposits and reciprocal deposit exception. https://www.ecfr.gov/current/title-12/chapter-III/subchapter-B/part-337/section-337.6
- [S8] Curinos, "The End of Deposit Inertia?" (Brian Buckingham, Mar 22, 2026). Wording confirmed against the original ("promotions typically capture just 25% in new money"); based on proprietary data with no period or sample published. https://curinos.com/our-insights/
- [S9] Curinos, "Meeting the Growth Challenge Requires Precision Over Volume" (Curinos Perspectives white paper), Jul 15, 2026. Curinos data; case studies are vendor-reported. https://www.curinos.com/insights/curinos-perspective-meeting-growth-challenge-requires-precision-over-volume
- [S10] Curinos, "Acquiring Deposits, Not Just Accounts: A 130% Increase in Deposit Volume for the Same Spend" (Olly Downs), Nov 19, 2026. One unnamed institution; vendor-reported. https://www.curinos.com/insights/curinos-perspective-acquiring-deposits-not-just-accounts-increase-deposit-volume-same-spend
- [S11] Curinos, "With Deposit Growth Flat, Retention is Your Hidden Profit Center" (Peter Serene), Jan 21, 2026. https://www.curinos.com/insights/according-to-the-data-deposit-growth-flat-retention-hidden-profit-center
- [S12] Curinos, "Who Wins the Next Deposit Dollar? 7 Takeaways" (Curinos Perspectives summary of the December 9, 2026 year-end webinar hosted by CEO Sid Singh), Dec 10, 2026. Curinos data unless noted; vendor research, so treat its case results as direction, not benchmarks. https://www.curinos.com/insights/curinos-perspective-who-wins-next-deposit-dollar-7-takeaways
