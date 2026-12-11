# Validation report (2026-12-09)

## Structure (automated, tools/build_course.py)
- 7 days, 64 knowledge-check questions, 23 simulation decisions. 0 errors. (Rerun Dec 9 evening after the team review fixes below.)
- Every question has exactly one correct answer and an explanation; every simulation option has feedback and every decision has one best option.
- Every [Sn] citation in the text resolves to a listed source; every listed source is cited.
- Forbidden terms: "front door" nowhere; "committee" absent from the private bank module ("Federal Open Market Committee" and "Senate Banking Committee" appear in the core as proper names).

## Math (checked by hand)
- Day 1 Q1: $14B x 2.50% = $350M; / $20B = 1.75%. Q3: $250K single + $300K joint (two owners) = $550K.
- Day 2 contribution: 6,000 x 3.25% = 195; - 3 = 192; 360 txns x $0.24 = 86; 192 + 86 + 36 - 150 - 3 = 161. Payback: 161 + 129 + 103 = 393 vs $390 CAC. Beta: $500M x 0.50% = $2.5M. Q1: $400M x 0.40% = $1.6M.
- Day 3 cannibalization: $120M x 3.50% = $4.2M; / 0.25% = $1.68B. CD: $210M x 0.90% = $1.89M; $90M x 0.40% = $0.36M. Q1: $100M x 3.50% = $3.5M.
- Day 5 payback: $390 / $13.40 = 29 months; Q4 $390 / $13 = 30.
- Day 6 ECR: $500K x 0.75% x 30/365 = $308.22; net $141.78; FTP value $500K x 3.50% x 30/365 = $1,438. Q1: $800K x 0.50% x 31/365 = $339.73.

## Facts verified against primary or authoritative sources this session
| Claim | Source checked |
|---|---|
| Q3 2026 industry NIM 3.39%, domestic deposits +0.9% QoQ | FDIC QBP release, Nov 24, 2026 |
| Fed funds 3.75%-4.00% held Oct 28, 2026 (2 dissents for a hike) | federalreserve.gov FOMC statement |
| FDIC national savings rate 0.39% (Nov 2026) | FRED series SNDR |
| Reg Q repeal effective Jul 21, 2011 | federalreserve.gov press release Jul 14, 2011 |
| Reg D six-transfer limit deleted Apr 24, 2020 | federalreserve.gov press release |
| FDIC coverage incl. joint and trust ($1.25M cap) | fdic.gov insured deposits page |
| Part 328 digital sign: effective Mar 2, 2026, compliance Apr 1, 2027 | DWT summary of the final rule; Federal Register Jan 29, 2026 |
| Overdraft rule repealed via CRA (P.L. 119-10) | CRS IN12513 |
| CFPB withdrew 67 guidance documents (May 2025) | SBA Office of Advocacy |
| FDIC rescinded re-presentment NSF guidance (FIL-32-2023) in 2026 | fdic.gov |
| Brokered deposit proposal withdrawn Mar 2025 | fdic.gov |
| Reg II cap vacated by 8th Cir. Oct 26, 2026; not effective until mandate | Venable client alert |
| Reg CC thresholds from Jul 1, 2025 ($275, $550, $6,725) | Phila. Fed Consumer Compliance Outlook |
| Reg E liability, error resolution, opt-in | eCFR Part 1005 |
| Reg DD change notice and CD maturity notice timing | eCFR 1030.5 |
| Rate cap definition and who it applies to | eCFR 337.7 |
| LCR outflow rates | eCFR 249.32 |
| Deposit betas (NY Fed 2023; St. Louis Fed 2024) | Liberty Street Economics; St. Louis Fed |
| Switching and primacy stats | J.D. Power 2026 (BusinessWire release); Curinos Mar 2025 |
| SR 16-3 FTP guidance (applies to $250B+) | federalreserve.gov |
| OCC Bulletin 2017-43 (reputation-risk references removed Mar 2025) | occ.gov |
| Bank On standards 2025-2026 | CFE standards PDF |
| 4.1% of households unbanked in 2025; 62% of banked households also use nonbank accounts; 96% positive views of banks | FDIC 2025 How America Banks release, Dec 3, 2026 |
| Mobile app 44% most-used method; 95% rate digital good or better (ABA/Morning Consult, Oct 2026) | aba.com press release |
| Zelle 2025: $1.2T, 4.2B transactions, ~100M active accounts Dec 2025 | zelle.com press release, Feb 11, 2026 |
| FedNow 1,800+ institutions live | frbservices.org, Jul 15, 2026 |
| NY AG sued Zelle operator Aug 2025 after CFPB dropped its suit Mar 2025 | ag.ny.gov; American Banker |
| Unbanked and overdraft incidence by age and income; fraud incidence and payment methods | Federal Reserve SHED 2025, Banking section |

## Team review update (Dec 9 evening)
Source: reviews/synthesis.md (Product Office, from the Consumer PM, Business PM, Credit PM and Competitive Intel reviews). Items 1 to 11 changed the public course; items 12 to 18 changed only the private practice module, which stays out of this repo.
- Day 1: loan to deposit ratio read together with wholesale borrowings; new "what worth more means" example (4.00% vs 0.25%; $10M saves about $375,000); student figure corrected to 67% of new primary checking accounts, with 28% going to online banks and fintechs (J.D. Power 2026 via eMarketer and The Financial Brand). The earlier "three quarters" wording was wrong. The 58% digital share is scoped to the top 70+ markets; small business row labeled an inference.
- Day 2: worked rates labeled illustrative; your bank's FTP curve applies.
- Day 3: Lesson 3.3 example re-run at 3.75% FTP (negative 0.25% spread, so it never pays back), old $1.68B math kept as the contrast; relationship rates split into primacy vs borrower retention; simulation labeled illustrative.
- Day 5: retention rows (Curinos branch 75% vs digital 41%; J.D. Power 47% secondary, labeled secondhand and medium confidence; Rivel life events); payback with retention (about $709 per retained account, about 53 months) plus the $2 back per $1 test; primacy threshold example; new Lesson 5.10 "Winning the paycheck" (illustrative ratios 2.0, 4.1, 8.1 to 1; a $200 bonus drops the first case to 0.9 to 1) and Q12.
- Day 6: Greenwich relationship bands; ECR netting ($1,438 + $450 - $308 = $1,580; 25 bps on $500,000 = $1,250 a year); reciprocal (two way) and one way placement rows, one way confirmed on intrafi.com; requirement vs incentive (PNC, F.N.B.) with leakage and a 90/180/365 day measure; new Lesson 6.7 on why businesses move and stay; Q8, Q9 and Decision 4.
- Day 7: unreadable page rule adds "ask someone who can open it".
- Curinos hedges removed on 6.6%, 57%, 58% and 30% only; kept on 25% new money and 38% affluent until Competitive Intel grades them on Dec 14.
- New lessons and decisions were appended, so saved progress on every device stays valid. Day 5 now 270 minutes, Day 6 210.
- Connector: new get_all_qa tool exports every question and answer, grouped by day and lesson.

## Knowledge check rework (Dec 10)
Jonathan's Day 1 feedback: the right answer was usually the longest, most detailed option. Before the rework, the correct option was the single longest in 44 of 64 questions. After it, that's true in 10 of 64 and the correct option is the shortest in 7, both at or below chance (16 with four options).
- Every wrong option now matches the right one in length and detail, and is built from a common practitioner mistake (for example "product sets deposit pricing," "apply the 58% everywhere," "payback is unchanged by attrition").
- Four recall questions now test judgment: Day 1 Q4 (which balances reprice in a rate move), Day 5 Q7 (using a large-metro statistic in small-town markets), Day 5 Q8 (payback with attrition) and Day 7 Q7 (all-in vs branch-only share). The duplicate Summary of Deposits question on Day 7 is gone.
- Correct answers and explanations are unchanged except for those four.
- tools/build_course.py now fails the build if a correct option is more than 15% longer than every wrong one, or if the correct option is the longest in more than 35% of questions.

## Source validation by Competitive Intel (Dec 11)
- Day 1 [S12]: read directly on jdpower.com (2026 Millennial and Gen Z Checking Satisfaction Study, Sept 29, 2026, 23,386 adults): 67% of new primary checking accounts. Grade A; the secondhand hedge is removed for the 67%.
- Day 3 [S5]: Curinos affluent rate switching is "about a third," from an unnamed survey (Grade C). The course and quiz no longer cite 38%.
- Day 2 [S8] and Day 5: Curinos 25% new money wording is confirmed but rests on proprietary data (Grade C), so it is now presented as a planning assumption.
- Confirmed as written: J.D. Power 2026 retail figures (A); Curinos 6.6%, 57%, 58% and 30%, top 70+ markets, 2024 survey (B); SHED overdraft 15/16/5% (A); ABA trust 45% vs 9% (B).

## Open items
- Two Day 1 segment figures are secondary: the J.D. Power mobile benchmark (via eMarketer) and the Gen Z/Millennial share of new checking openings (J.D. Power, as cited in project research). Labeled in the text.
- Curinos figures marked "as cited in project research" (25% new money; 38% affluent) come from project research and should be checked against the Curinos originals before quoting externally.
- fdic.gov national rates and SOD pages, the FFIEC CDR and the 2023 third-party guidance on federalregister.gov blocked automated fetch; the URLs are the agencies' standard addresses and should be clicked once by a person.
- Reg II status can change quickly (mandate, rehearing, Sixth Circuit Linney's Pizza). Recheck before quoting.
- The December 2026 FOMC meeting may change the rate context in Day 1.
