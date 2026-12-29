# NBR eReturn full field audit — evidence ledger

**Audit date:** 24 December 2026 (Asia/Dhaka)  
**Scope:** Individual regular return and the separate corporate audited-accounts/auditor-report journey.  
**Purpose:** preserve the existing labels, tax concepts, calculations and dependencies for the planned UI recreation.

## Audit verdict

**100% behavior audit is not complete yet.** I can now account for all 168 records in the preserved individual-return registry and cross-reference the supplied screenshot set, and I inspected several current staging sections without saving. That is a complete registry baseline, not proof of every current field, dropdown option, checkbox effect, calculation, validation, or persisted state.

The reason is specific: the current staging session allowed the Assessment, Additional Information, Employment and House Property editors to be inspected, but the **Add Another Type/Category controls were disabled** on Financial Assets, Agriculture, Business, Capital Gain and Other Sources. The screenshots show those editors, but they do not prove that every 2026–27 branch behaves that way today. I did not save, submit, or make payment.

The existing ER6 dependency registry itself records 168 rows and 64 distinct source-backed links, but its five boundary records explicitly reserve exact current dropdown lists, requiredness, validation copy, hidden conditions and post-save edit/delete/reset behavior as unverified. The current audit adds recent screenshots and live observations without changing the original registry conclusions.

## Evidence checked

| Source | Coverage | Use in this audit |
| --- | ---: | --- |
| `Ereturn all SS.pdf` | 261 pages | Individual regular-return screens from assessment through return view |
| `Audited accounts full ss.pdf` | 129 pages | Corporate audited accounts, schedules, notes and report views |
| `ledger all ss.pdf` | 30 pages | Separate current source-tax/AIT ledger screens and row fields |
| `salary ledger.pdf` | 41 pages | Employment-type and salary component screens |
| `Edge Cases — Audited Accounts (1) (1).pdf` | 14 pages | Corporate notes/calculation edge-case screens |
| Preserved ER6 field dependency registry | 168 rows, 22 groups | Exact historical field/control IDs, status and dependency evidence |
| Live staging | Current 2026–27 session | Read-only inspection of assessment, additional information, employment and house-property controls; selected unsaved branches only |
| Corporate project spec and acceptance register | Rev01 / 23 Dec 2026 checkpoint | Corporate workflow, statement and acceptance scope |

The duplicated `(1)` copies of the four primary PDFs have matching SHA-256 values and were counted once. The ER6 CSV materialized from Library has SHA-256 `c648f638e4fa77ccd42d8eb74f17e7aa16db81eb2d3c9871db574553922aefd8`, matching the registry digest recorded in the master. The original ER5 ZIP was not available to rematerialize, so I verified the preserved ER6 derivative, not the original ZIP bytes.

**Re-audit source verification (24 Dec 2026):** The exact Library copy of `Ereturn all SS.pdf` (Library file `libfile_4b974c85773081918d53bc279364795f`, backing file `file_0000000094009211b29efe5811e7c066`) was materialized and inspected with PDF metadata. It is 128,595,936 bytes, 261 pages, SHA-256 `98bd6c2c9e8a1cf4c3513a1a7a05797e4e5757b798ffaa8a0e080662b8ac181c`. A Library page-reader response reported 150 pages for the same copy; this was a reader count error, and the physical PDF metadata confirms the 261-page ranges listed above. Pages 151–185 were visually rechecked as the capital-gain section. This resolves the page-count discrepancy without changing any field or behavior status.

The other source PDF copies were also materialized and checked with PDF metadata: `Audited accounts full ss.pdf` is 129 pages, SHA-256 `d4101909573695215226bf3496d260629dbd3c3b297fc521a0fc48c868221fd8`; `ledger all ss.pdf` is 30 pages, SHA-256 `2cf90c09485ba42ecd234c6fe5f468e9049247628baa388e959a705c783bb578`; `salary ledger.pdf` is 41 pages, SHA-256 `e941affca1973f31832dd14786d3e021d8c4f3b458eb75e3e02746884cce1f42`; and `Edge Cases — Audited Accounts (1) (1).pdf` is 14 pages, SHA-256 `529c694937db40e946ea1a0249dd2480b6254a14d33a2782716362208c921d1a`.

**Crosswalk status recheck:** the 168-row registry currently classifies 43 records as system-specific/version-gated, 42 as historical observed/version-gated, 38 as current-public guidance, 38 as legal-form/version-gated, 5 as fail-closed public-evidence boundaries, and 2 as preserved legal-form conflicts. Only 44 rows are marked currently reconfirmed from public 2026 evidence; 124 are not. These evidence classes do not certify current private runtime behavior. In the row-level columns, all 168 rows still mark show/hide, enable/disable, conditional requiredness and conditional validation as `NOT_PROVEN_CURRENT_2026_27`; 118 repeatable-cardinality rows have the same unproven status. These are the concrete field-level gaps preventing a 100% behavior audit.

The detailed 168-row crosswalk is in [eReturn_Full_Field_Audit_2026-12-24.csv](./eReturn_Full_Field_Audit_2026-12-24.csv). It retains every ER5 ID and original evidence status and adds the supplied-PDF page range, current live evidence status and audit note. It contains labels and evidence only, not taxpayer sample values.

## Individual regular-return route and field inventory

The main screenshot file runs through the following sequence. Each row below lists the preserved registry group and its screenshot pages; fields visible in screenshots are expanded below the table.

| Journey section | ER5 IDs | Screenshot pages | Audit state |
| --- | --- | ---: | --- |
| Assessment | F001–F006 | 1–3 | Current staging controls inspected; only selected transitions exercised |
| Income heads | F007–F013 | 1–3 | Seven heads and supplementary-source checkboxes observed live |
| Additional information and IT-10B | F014–F017 | 1–3 | Current prompts/options observed; conditions not exhaustively toggled |
| Employment | F018–F023 | 4–23 | Current type selector and non-cash branches exercised; no save |
| Financial assets | F024–F032 | 24–31 | Screenshot inventory; live editor unavailable in this session |
| Rent | F033–F041 | 32–54 | House-property editor and shared-ownership branch inspected live |
| Agriculture | F042–F051 | 55–76 | Screenshot inventory; live editor unavailable in this session |
| Business/profession | F052–F064 | 77–150 | Business and TDS screenshot inventory; live editor unavailable in this session |
| Capital gains | F065–F071 | 151–185 | Screenshot and prior live review inventory; current route editor unavailable in this session |
| Other sources | F072–F080 | 186–198 | Screenshot inventory; live editor unavailable in this session |
| Firm / AoP | F081–F085 | 199–204 | Screenshot inventory |
| Foreign / spouse / minor | F086–F090 | 205–208 | Screenshot inventory |
| Tax-exempted income | F091–F101 | 209–230 | Screenshot inventory |
| Voluntary disclosure | No separate ER5 ID | 231–233 | Screenshot inventory; not separately represented in the original 168-entry baseline |
| Rebate/investment | F102–F110 | 234–239 | Screenshot inventory |
| Expenditure | F111–F115 | 240–241 | Screenshot inventory |
| Assets and liabilities | F116–F135 | 242–253 | Screenshot inventory |
| Tax, payment and return view | F136–F158 | 254–261 | Summary and payment stages visible; calculation and payment effects not independently exercised |
| Cross-cutting controls and runtime boundaries | F159–F168 | across journey | Save/draft/navigation controls visible; exact current persistence and boundary behavior remains open |

### Assessment and additional information

Observed live controls:

- Return Scheme; Assessment Year; Income Year From and To; Resident Status (Resident / Non Resident).
- Fully exempt income Yes/No and taxable-income-in-year Yes/No.
- Seven income-head checkboxes: Employment, Rent, Agriculture, Business or Profession, Capital Gains, Financial Assets and Other Sources.
- Four supplementary-source checkboxes: Partner of a Firm; Member of an AoP; Income Earned outside Bangladesh; Income Earned by Spouse or Minor Children (Not Assessed Separately).
- Voluntary Disclosure of Income under 1st Schedule.
- Main source location dropdown: Dhaka North City Corporation, Dhaka South City Corporation, Chattogram City Corporation, Other City Corporation, Any Other Area.
- War-wounded Gazetted Freedom Fighter/Wounded Gazetted July Fighter; Person with Disability/Third Gender; Claim Benefit as Parent/Legal Guardian of a Person with Disability.
- Investment-rebate Yes/No; donation under 6th Schedule Part-2 Yes/No.
- IT-10B prompts: gross wealth over 50,00,000; own motor car; own offshore property; shareholder/director of a company; have any house property.

Observed sequence: Continue from assessment opens Additional Information; Continue then opens the Income stage with seven income heads and the additional routes. The non-resident-to-country and outside-Bangladesh dependency was observed in an earlier live pass, but it was not retested during this pass. The current checks did not exercise all yes/no permutations, clearing behavior, errors, draft persistence or dependent-field reset rules.

### Employment

The live Employment Type dropdown exposes four choices: Government Pay Scale (Payment through iBAS++), Government Pay Scale (Payment not through iBAS++), Private/Other than Government Pay Scale, and Salary Subject to Reduced Tax Rate.

The iBAS++ branch shows Name of the Office, Designation and salary particulars. The Private/Other branch shows Name of the Employer, Designation, Shareholder Director checkbox and base particulars: Basic Salary, House Rent Allowance, Medical Allowance, Conveyance Allowance and Festival Bonus. Its Add More dropdown contains the following selectable particulars:

Allowance for Support Staff; Appointment Pay; Arrear Pay; Batsman Allowance; Charge Allowance; Chawki Allowance; Compensatory Allowance; Conveyance Allowance; Cook Allowance; Daily Allowance; Defence Services Allowance; Deputation Allowance; Disturbance Allowance; Education Allowance; Flying Pay; Foreign Allowance; Good Conduct Pay; GPF Interest; Gratuity; Haircut Allowance; Hazardous Job Allowance; Hill Allowance; Honorarium; Judicial Allowance; Lumpgrant / Leave encashment; Medal Allowance; Mobile/cellphone Allowance; Other Retirement Benefits; Overtime Allowance; Personal Pay; Ration Allowance; Refreshment Allowance; Residential Telephone Encashment Allowance; Rest and Recreation Allowance; Retainer Allowance; Security Allowance; Special Benefit/Dearness Allowance; Special Pay; SSG Pay; Subsidy to Interest on House Building Loan; TA/DA/Conveyance (not expended); Tiffin Allowance; Training Allowance; Transport Maintenance Allowance; Travel Allowance; Uniform Allowance; Washing Allowance; Worthiness Pay; Any other allowance mentioned in pay scale; Other, If Any (Give Detail).

The employment summary screenshot has 57 income particulars and columns for Amount, Tax Exempted and Taxable Income; it presents Total Regular Income and Total SRO Income. The 57 rows are Basic Pay; House Rent Allowance; Medical Allowance; Conveyance Allowance; Festival Allowance; Special Benefit/Dearness Allowance; Lumpgrant / Leave encashment; Honorarium; Cook Allowance; Medal Allowance; SSG PAY; Chawki Allowance; Transport Maintenance Allowance; Personal Pay; Judicial Allowance; Uniform Allowance; Training Allowance; Daily Allowance; Washing Allowance; Refreshment Allowance; Compensatory Allowance; Residential Telephone Encashment Allowance; Disturbance Allowance; Rest and Recreation Allowance; Allowance for Support Staff; Defence Services Allowance; Gratuity; Overtime Allowance; Bangla New Year Allowance; Special Pay; Mobile/Cellphone Allowance; Subsidy to Interest on House Building Loan; Ration Allowance; Retainer Allowance; GPF Interest; Flying Pay; Foreign Allowance; Deputation Allowance; Tiffin Allowance; Hazardous Job Allowance; Charge Allowance; Good Conduct Pay; Appointment Pay; Education Allowance; Haircut Allowance; Worthiness Pay; TA/DA etc. not Expended; Travel Allowance; Batsman Allowance; Hill Allowance; Security Allowance; Other Retirement Benefits; Arrear Pay; Deemed Income for Rent Free Accommodation; Deemed Income for Free/Concessional Accommodation; Deemed Income for Transport Facility; Deemed Income for Other Non-Cash Benefit.

Checkbox branches exercised live, without saving:

- Rent Free Accommodation → Value of Accommodation.
- Accommodation at Concessional Rate → Value of Accommodation and Rent Paid by the Taxpayer.
- Vehicle Facility Provided → vehicle capacity dropdown (Upto 1500 CC; 1500 CC to 2000 CC; 2000 CC to 2500 CC; Exceeding 2500 CC) and Month.
- Other Non-Cash Benefit → Particular and Value.

### Financial assets

The screenshots contain these eight branch families and row-field sets:

1. **Interest from Sanchayapatra:** Scheme Name, Registration No., Issue Date, Value, Gross Interest, TDS, Encashed. Screenshot options include Poribar Sanchayapatra; Tin Mash Antar Munafa Vittik 3 Year Sanchayapatra; 5-Year Bangladesh Sanchayapatra; Pensioner Sanchayapatra.
2. **Interest/Profit (Bank/FI):** Bank/FI Name, Account Type, Branch Name, Account No., Gross Interest/Profit, Related Fees/Charges, TDS, Year End Balance. Account Type options shown: DPS, FDR/Term Deposit, Savings/SND/Others.
3. **Post Office Savings Bank / Fixed Deposit:** instrument/account name, registration/account number, issue date, value, gross interest, TDS and encashed status; options include Post Office Savings Bank FD Account and Post Office Savings Bank SB Account.
4. **Treasury Bill/Bond/SUKUK/Other Securities with TDS:** institution, account type, branch/company name where applicable, account/instrument/ISIN/BOID, gross interest/profit, related fees/charges, TDS and year-end balance. Account type includes Treasury Bill/Bond/Other.
5. **Dividend:** Name of Company, Gross Dividend Amount, Related Expenses and TDS.
6. **Interest from Any Other Securities/Financial Assets:** Particulars, Payment Authority, Date, Gross Amount Received, Related Expense and TDS; summary shows Net Income and Total TDS.
7. **Securities Subject to Reduced Tax Rate:** Name of Bond/Security, Issue No., Issue Date, Issuing Office, Date of Maturity, Gross Interest, Related Expenses, Interest Income, SRO No./Reference, Year, Particular, Tax Exempted Income, Taxable Income and Tax Applicable.
8. **Income Subject to Reduced Tax Rate:** Particulars, Payment Authority, Reference No., Date, Gross Amount Received, Related Expenses, Net Income, SRO No., Year, Particular of the SRO, Income Exempted from Tax, Taxable Income and Applicable Tax as per SRO.

### Rent / property

The live House Property form exposes Address of the Property; Is it in any city corporation? Yes/No; Area Occupied for Personal Use/Dwelling; Total Area; and a Residential/Commercial table with Area Rented Out, Rental Period (Months), Annual Rent, Rent Received, Any Charge Paid by Tenant, Vacancy Allowance, Total Rent and Net Total Rent. It asks Service Charge paid by tenant? Yes/No and Are you the only owner? Yes/No. Selecting No for sole ownership reveals Share of Your Ownership (%) plus Name, TIN/NID of Other Owner(s) and Add Owner.

The deduction fields are Insurance Premium; Interest paid on Loan/Mortgage/Capital Charge; Municipal, Local Tax or Land Revenue; Repair, Collections, etc.; Pre-rental interest paid on Loan/Mortgage/Capital; Other (if any); Total; Allowable deduction. Special Rental Income fields are Unadjustable and non-refundable Advance/Selami/Premium; Refundable or Adjustable deposit/security deposit/advance (label states 10% of year-end balance); Unspent Repair/Collections; Total. A displayed amount is labelled “100% of (Net Total Rent - Deductions)”; this label is observed, but full computation and shared-owner allocation were not re-calculated in this pass.

Property Type choices are House Property and Other Property. The Other Property screenshots show Land; Factory/Building with Plant & Machineries; Business Premises; Furniture fixtures and fittings; Machineries; Personal vehicle; Any other capital assets. For land/factory/business entries, area fields are used; the other types show Property Description. The current live test did not open each Other Property branch.

### Agriculture

Five visible type families: Cultivation; Income from Farming; Production of Tea or Rubber; Other Agricultural Income; Special Agricultural Income.

- Cultivation / Other Agricultural Income: total cultivation area and unit (Decimal/Acre), particulars of produces, Maintain Books Yes/No, Sales Proceed, Cost of Production, Other Allowable Deduction and Net Income.
- Farming dropdown options shown: Aquaculture & Hydroponics; Aviculture; Dairy Farming; Fish Farming; Floriculture & Apiculture; Fruit Production; Horticulture; Livestock Farming; Natural Uses of Land; Nursery; Poultry Farming; Reptile Farming; Seed Production; Wood, Grass & Shrub Production. The record includes Maintain Books and Sales/Cost/Other Allowable Deduction/Net Income.
- Tea/Rubber: area and unit, produce choice Production of Tea/Rubber/Tea & Rubber, Sales Proceed, Cost, Other Allowable Deduction, Net Income, Agricultural Income, Business Income and Maintain Books. A books-maintained screenshot includes a balance-sheet summary: cash in hand/bank, inventories, fixed assets, other assets, total assets, opening capital, net profit, withdrawals, closing capital, liabilities and total capital/liabilities.
- Special Agricultural Income branches shown: Sale of Capital Asset; Insurance/Salvage/Compensation Receipt; Failure of deduction, collection or Payment of Source Tax [U/S 41(6)]. Sale/receipt rows include proceeds/receipt, cost of acquisition, written-down value and agricultural income. U/S 41(6) table includes Head of Expenses, Amount, TDS Applicable Amount, 50% of TDS, Total Payable and Action. A screenshot/live wording discrepancy about whether a special branch also exposes a capital-gain field remains unresolved.

### Business and profession

Screenshots show Business Category and category chips for regular Business or Professional Income; Business Exempted from Turnover Tax; Business Subject to Minimum Tax; Manufacturing of Tobacco Products; Manufacturing of Carbonated/Sweetened Beverage; Production of Tea or Rubber; Certain Sources of Agro-Business Income; Business Income from Royalty/Intangibles; Special Business Income; Income Subject to Reduced Tax Rate; and source-tax categories. Source-tax/category chips include Contract/Supply of Goods U/S 89; Profession/Consultancy/Other Services U/S 90; Advertisement U/S 92; Commission/Discount Fee U/S 94; Travel Agent Commission U/S 95; Conventional Hall/Conference Center Services U/S 110; Agency of Foreign Buyer U/S 116; Import U/S 120; Export of Manpower U/S 121; Commercial Motor Vehicle U/S 130; and Inland Shipping U/S 139 (labels reproduced from screenshots; verify exact statutory wording before reusing).

The business form family includes Business Name and address, income and Balance Sheet Summary. Screenshot labels include Sales/Turnover/Receipts; Sales proceeds and business-considered amount; Cost of Production/Cost of Goods Sold; Gross Profit; Expenses; administrative/selling/other expenses; financial expense; depreciation; amortization; business capital; contribution to Workers’ Welfare Fund; withdrawals during the income year; closing capital; assets; liabilities; tax deducted/collected at source; and income/net profit. Separate business-income tables show Income Type, Payment Authority, Date of Payment, Gross Amount, Related Expenses, TDS, Net Income and Total TDS. The exact interdependence across all business chips, each TDS code, and minimum/turnover branches has not been tested live.

### Capital gains

The existing live-review notes and screenshots identify 13 categories: transfer of land only; house/apartment; value of flat/apartment/floor space or other non-cash benefit; signing money/other developer benefits; compensation against property acquisition; listed-company shares (individual); listed shares (director/sponsor/placement shareholder); not-listed/private-limited shares; business/undertaking; personal effects (gold/silver/gems/diamond/coin/metal/ornament); valuable assets (painting/antiques/club membership); other capital gain; and gain subject to reduced tax.

Observed field families include asset/property description and location; location class; area and unit; acquisition and transfer dates; buyer/name/TIN/NID; deed/reference and transfer numbers; sale proceeds/fair-market value; acquisition cost/WDV; related expenses; TDS; computed gain; SRO number/year/particulars; exempt and taxable income; applicable tax. Developer-benefit records include agreement and received-property values and a Yes/No “allocate tax in 3 years?” radio. That radio’s effect on current totals and payment schedule remains **unverified**. The Figma code package has a different category list and does not include the same developer-benefit branch; it cannot be treated as the current business-rule source.

### Other sources, Firm, AoP, foreign and spouse/minor

The Other Sources screenshot dropdown shows: Royalty; Payment from WPPF; License Fee; Fees for Technical Services; Income From Intangible Assets; Cash Subsidy; Lottery, Puzzle, Card Game/Online Game, or Similar; Meeting Fee/Honorarium etc. (with TDS); Joint Venture/Profit Share; Any Other Income; Income Subject to Reduced Tax Rate. Tables shown use type-specific identity fields and common Date, Gross Amount, Related Expenses, Net Income and TDS. Royalty shows client, agreement number, date, gross amount, expenses, net income and source tax. License Fee shows license name/details, license type, date, gross received, expenses, net income and TDS.

Firm/AoP screens show entity/source identity, total income or tax paid by the entity, taxpayer share and share-of-income fields. Foreign income shows country of earning, source of income and gross foreign income. Spouse/Minor records distinguish spouse/minor income not assessed separately and show source/head and person details. Tax-exempt screens include government welfare allowance, foreign remittance, income from prize/pension, Universal Pension Scheme, SRO/6th Schedule exemptions and rewards from Government. The screenshots also show `Tax Exempted Income Type` and amount/date information in branch entries. Each source-to-total and each exemption checkbox effect still needs a current live run.

### Rebate and expenditure

Rebate screenshots show category checkboxes and repeatable rows for:

- Life Insurance Premium: policy number, insurance company, policy value, premium paid, allowable amount.
- Deposit Pension Scheme (DPS): Bank/FI, account number, deposit amount, allowable amount.
- Approved Sanchayapatra and Other Government Securities: instrument name, registration/instrument number, issue date, investment amount and allowable amount; Import from NSD and Add.
- Unit Certificate/Mutual Fund/ETF/Joint Investment Scheme: name, account number, issue date, investment amount and allowable amount.
- Listed Stocks or Shares: BO account number, brokerage house name and investment during the year.
- General Provident Fund (GPF): account number and contribution. Recognized Provident Fund (RPF): employer, self contribution and employer contribution. Approved Superannuation Fund: fund name, date and contribution.
- Approved Benevolent Fund & Group Insurance Premium: contribution and premium amounts. Zakat Fund: fund/institute, date and contribution amount. Universal Pension Scheme: scheme (visible options Probash, Progoti, Surakkha, Samata), pension ID and investment during the income year.
- Others: Investment under 6th Schedule Part 3 (paragraph number, description, amount) and Investment under SRO (SRO no., year, description, amount).

The screenshots also show actual and allowable investment totals and allowable investment for rebate. Exact cap and formula behavior must remain tied to the approved assessment-year rules and was not rederived from the example values.

Expenditure rows include Food/Clothing/Other Essentials; Accommodation; Auto and Transportation (Driver’s Salary, Fuel and Maintenance; Other Transportation); Household and Utility (Electricity; Gas, Water, Sewer and Garbage; Phone, Internet, TV channels and Subscription; Home-Support Stuff and Other Expenses); Education; Festival and Other Special Expenses. Each row has Amount and Comment, with grouped subtotal and total. The full lifecycle of edits and downstream tax impact was not exercised.

### Assets, liabilities, tax and payment

Assets & Liabilities includes Import and Autofill from previous assessment year; Business Capital; Director Shareholdings in Limited Companies; Business Capital Other Than Director Shareholdings; Capital of Partnership Firm; Non-Agricultural Property; Agricultural Property; shares/debentures; Sanchayapatra; FDR; DPS; motor vehicle; gold/diamond/gems; household goods; cash; other financial assets; liabilities outside business; other outflows; and Sources of Fund.

Fields visible in screenshots include company/business/partnership name; acquisition type (Purchase, Inheritance, Gift; construction/purchase variant for property); share count/value; total business assets, business liabilities and business capital; partnership TIN/capital; property type, description/location, area and unit, floor area, acquisition cost at beginning/end of income year; financial institution/account/instrument; asset value; liability amount; source of funds from taxable income, exempt income, gift/other receipts; net wealth previous income year; and assets/liabilities summary/difference. “Import and Autofill” is visible; its merge/overwrite/undo behavior was not tested.

Tax & Payment screens expose tax on regular income, income under section 163/Seventh Schedule, SRO income, gross tax before rebate, investment/firm-AoP/foreign/other rebate, minimum-tax interaction, surcharge/environmental surcharge, total amount payable, source tax, AIT, tax paid with return, refund adjustment, total payment, refundable/final payable, Pay Now amount and Internet Banking/Card/Mobile Banking methods. Summary pages show amounts, but the screenshots alone do not prove exact tax rounding, caps, sequencing, minimum-tax overrides, credits, payment status or final payable logic.

## Source-tax ledger and the same-page rule

The 30-page ledger and 41-page salary-ledger screenshots show a separate ledger with Salary (iBAS++), Salary (Others), Bank/FI Interest/Profit, Dividend, Service Payment, Sanchayapatra, Import, Commercial Vehicle, Others, Claim AIT, Tax Paid with Return (u/s 173), Environmental Surcharge, Adjustment of Tax Refund and Adjustment of carry-forward tax u/s 163.

The ledger row patterns include depositing authority; payment document type; challan/certificate reference and date/amount; claimed amount; bank/account type/branch/account number/interest amount/TDS; company/certificate reference/payment amount; and instrument/scheme/registration/issue date/value/interest/TDS. These are separate evidence of source-tax credits and payment records. **Approved UX direction:** let a citizen declare income and its source-tax deduction/credit in the same source page and same journey, rather than sending them to a separate ledger page. Preserve the existing legal calculation and reconciliation behavior; do not infer that an entered TDS amount is verified payment.

## Corporate audited accounts and auditor report

This is a different journey from the individual return. The supplied corporate screenshots show assessment/business setup; audited statement selection; statement-of-financial-position schedules; Income Statement; Cash Flow Statement; Changes in Equity; computation; Notes; Appendix 10 and final auditor report view.

Fields and controls visible across the screenshots/spec include company/business and assessment period; statement basis/consolidated or separate; financial-statement rows for current and comparative periods; asset/equity/liability classifications; bank name, branch and account number; note particulars and search; note description; current/comparative note amounts; calculation switch/editor; second- and third-level note parentage; signed breakdown rows; Add Notes and Breakdowns; Add Custom Field; search/Manage Fields; statement row and column actions; audit opinion sections, signatory/professional details; source report upload/adoption; print; computation adjustments; Appendix 10 and revised-return reference/reason.

The planned company accounting journey is calculation → note → second-level note → third-level note, with links back to the financial statement and final auditor report. The accepted design contract preserves calculations and financial-report logic while improving the UI. Cycle prevention for three-level notes is present in the latest prototype checkpoint; this does not certify every note, schedule, calculation, failure mode or responsive path.

The current corporate acceptance register Rev01 v9 has 58 cases: 9 have narrow browser coverage (`B`), 1 is marked pass (`PASS`), 1 documents the missing README (`D`), and 47 remain unverified (`U`). Earlier 76/76 unit-test results cover pure rules/helpers, not every UI editor or full end-to-end acceptance. Therefore corporate field and behavior audit is not 100% either.

## Re-audit checkpoint — 24 Dec 2026

- GitHub `main` was refreshed at `804f642f82249cbc91336bb3709a7aa5e9f9a293`; the repository had no open pull requests at the time checked. This confirms source identity only; it does not certify all runtime journeys.
- The supplied Figma Make capital-gain concept was inspected. Its type picker exposes 10 categories while the official screenshot set shows 13. Missing from the concept are value of flat/apartment/floor space/other non-cash benefits, personal effects, and valuable assets. The visible concept fields differ by type, but it does not establish the official calculation, validation or checkbox/radio effects. See the current corporate project specification and acceptance register for the field-by-field comparison.
- The user is signing into staging for another read-only pass. No new staging behavior was inspected or marked pass during this checkpoint; the previously recorded blocked branches and unverified effects remain open until a ready signal and isolated test context are available.

## What is learned now, and what must be verified before prototyping

**Learned from evidence:** the full route map; the 168 original field/control IDs and 22 group names; screenshot page ranges for every individual-return stage; the explicit current Assessment and Additional Information fields; all employment type choices and Add More options; four employment checkbox dependencies; the house-rental form and shared-ownership reveal; major financial-asset, agriculture, business, capital-gain, other-income, rebate, expenditure, assets/liabilities and tax/payment field families; current ledger categories; corporate audited statement and three-level note structure.

**Still not learned to a 100% behavior standard:** exact current options for every conditional dropdown; every checkbox/radio dependency and reset; required versus optional status and validation copy; every formula, tax cap, source-tax/TDS applicability, date boundary and assessment-year branch; calculation precision/rounding and displayed-to-return propagation; create/edit/delete limits and ordering; Save Draft/resume/refresh/error recovery; source-tax ledger reconciliation; corporate note-to-statement and computation propagation; EN/BN labels and responsive/keyboard behavior across all routes; and final return/payment states.

### Next executable audit pass

1. Re-open the current staging return in an isolated audit context and determine why `Add Another Type/Category` is disabled for the five income routes named above. Use a fresh, non-production test return if available; do not mutate the taxpayer’s actual draft.
2. For every branch in the expanded screenshots, record one control matrix row per dropdown, checkbox/radio, dependent field, formula output, validation, save/edit/delete, and downstream destination. Exercise the branch in staging with synthetic values and no real payment/submission.
3. Compare observed calculation outputs and SRO/minimum-tax/TDS effects to the approved assessment-year business rules. Reconcile the separate ledger records to the same-page source entries the user approved.
4. Complete the Corporate Audited Accounts matrix independently across all 52 ERT cases, then crosswalk the three-level note calculations into final auditor report and Appendix 10.
5. Update the same canonical project master with new evidence and mark PASS only for steps actually executed. A screenshot or route presence alone remains `UNVERIFIED` for conditional behavior.

## Completion statement

I now have a structured and checkable field-level baseline, including a checksum-verified 168-row crosswalk and the current staging observations above. **I do not have a truthful basis to say the complete eReturn system has reached 100% field, option, dependency and calculation learning yet.** The remaining gap is not a generic “audit pending” label: it is the specific set of current runtime branches and calculation/persistence behaviors listed above, with the five disabled Add Another Type/Category routes as the immediate staging blocker.

## Re-audit and system workbook — 25 Dec 2026

### Current staging result

The connected staging tab is currently at `https://staging.etaxnbr.gov.bd/#/auth/sign-in`. The user indicated that the session was ready, but the connected tab resolved to the sign-in screen. This pass confirmed only the sign-in state. No login, field value, selection, saved return, filing, or payment was attempted. Current official runtime coverage therefore remains UNVERIFIED.

### Consolidated evidence workbook

Created `Corporate_eReturn_Full_System_Audit.xlsx` with 12 sheets:

- Overview and evidence status.
- Individual and corporate end-to-end journeys.
- Calculation and dependency logic, including the approved same-page inline source-tax/TDS direction.
- All 168 individual field/control registry records.
- All 559 expanded Rev08 income-schema field instances.
- 12 assessment controls, 74 subtype choices, and 315 dropdown options.
- 54 rebate records and 10 donation records/controls.
- Corporate field/control map for assessment, statements, notes, report, computation and Appendix 10.
- Capital-gain source field map, all 13 source categories, and the 10-group Figma parity questions.
- All 58 corporate acceptance cases and current statuses.
- Evidence-backed closure matrix and source register.

Workbook field rows remain explicitly labeled as source-prototype, historical/observed, legal-form/version-gated, current-public semantic evidence, or UNVERIFIED where applicable. The workbook does not treat a field label or prototype formula as proof of current official behavior. The acceptance count is 47 U, 9 B, 1 PASS and 1 D. Current-publicly-reconfirmed records are 44 of 168; public guidance does not certify private runtime behavior. No taxpayer identity, saved values or financial amounts from the connected account were copied.

### What this establishes and what remains

This consolidates the available full-system field inventory and the known corporate journey/logic into a usable, filterable workbook. It does **not** establish 100% operational knowledge: current staging authentication was unavailable, individual current-session branches were not exercised, official tax calculations and selection effects remain unverified, and corporate arithmetic/report/note recovery cases remain open. Use the `Open Gaps` sheet as the row-by-row closure criteria and do not upgrade a case without the stated evidence.

### Resume from here

1. Reopen a signed-in staging tab and verify the exact official individual and corporate contexts. Record only field/control labels and state, not taxpayer values.
2. Complete the dependency matrix for every dropdown, checkbox/radio and conditional field using both branches. Record the actual validation and downstream behavior.
3. Execute controlled calculation cases for individual tax/TDS/rebate/donation and corporate statements/notes/computation. Compare expected and observed values, rounding and propagation.
4. Complete corporate note levels 1–3, report editing/signatories, save/reopen/recovery and print-output acceptance.
5. Update this same audit master and workbook only after new evidence is captured; preserve all earlier decisions and mark PASS only when the full acceptance case passes.

## Authenticated staging read-only follow-up — 25 Dec 2026

The user signed in after the initial sign-in-screen observation. The connected tab then exposed the current staging home and routes for Regular e-Return, Audited Accounts and Income Computation. This supersedes the earlier same-day signed-out state. The current company context contains pre-existing records; no checked states, selected values, return amounts, organization identifiers, note/report contents or professional details were read into the audit. No assessment choices were changed, and no draft, save, filing, print or payment action was triggered. The Business Type Edit panel was opened and canceled without a change.

### Read-only fields and controls observed

- **Regular e-Return assessment:** Return Scheme Self/Normal; Assessment Year options 2024–2025, 2025–2026 and 2026–2027; income-period controls January–December, July–June and Custom; From/To inputs; Resident/Non Resident; Country of Residence selector; main-income location choices Dhaka North City Corporation, Dhaka South City Corporation, Chattogram City Corporation, Other City Corporation and Any Other Area. The form also exposed yes/no groups for CSR rebate, Sixth Schedule Part 2 donation, fully exempt income and taxable income; six income-head checkboxes; flags for outside-Bangladesh income and Voluntary Disclosure under the First Schedule; Business Type/Edit; minimum 10% IPO-share and bank-transfer condition questions; Local/Export/Both nature of business; DVC Number; and BIN/Add BIN. Save Draft, Save & Continue and Continue were visible but not activated.
- **Audited Accounts navigation:** Manage Business, Auditor’s report, Balance sheet, Income statement, Cashflow, Changes in equity, Notes and Auditor’s report view. The observed grids exposed one assessment-year selector plus 50 visible text controls in Balance Sheet, 26 in Income Statement, 12 in Cashflow and 36 in Changes in Equity. These counts describe visible controls only; no current input values or row totals were read.
- **Notes and report view:** Notes exposed a search field labelled “Search by number or title” and an assessment-year selector. The auditor-report view exposed Print and the year selector; report narrative, signatory data and financial values were not read, and Print was not activated.
- **Income Computation:** one assessment-year selector and 24 visible text controls; Designation and Member/Registration No. labels were present; Save Draft and Save actions were visible but not activated. No professional or amount values were read.

In the four statement grids, visible input controls exposed no direct `label[for]`, `aria-label`, `aria-labelledby`, placeholder or title in the inspected DOM. This is an accessibility/field-association finding for follow-up; visual row context and keyboard behavior were not tested, so the observation does not establish the complete accessible-name result.

### Workbook update and remaining evidence

`Corporate_eReturn_Full_System_Audit.xlsx` now includes a sanitized Live Capture sheet documenting the current assessment fields, workspace tabs, aggregate grid-control counts, interactions performed and unverified areas. No taxpayer or organization-specific values are included. The broader coverage remains 168 individual registry records, 559 Rev08 schema instances, 315 source option rows, 13 capital-gain categories, 276 capital-gain field instances and 58 corporate acceptance cases (47 U, 9 B, 1 PASS, 1 D). These counts do not equal full behavior acceptance.

### Resume from here

1. Use a new isolated test context before toggling assessment choices or entering synthetic values; preserve this populated company context unchanged.
2. Capture complete current official fields and option lists for every income subtype, rebate, donation and tax/payment screen, then exercise both sides of each dependency with controlled values.
3. Validate actual current official tax/TDS, rebate/donation and corporate statement/computation calculations, precision and downstream propagation against independent expected results.
4. Complete corporate note levels 1–3 and full report authoring, signatory, save/reopen/recovery and print cases; do not promote narrow render checks to PASS.
5. Add only evidenced status changes to the acceptance register and this canonical master; do not claim 100% until all in-scope controls, effects and calculations have complete evidence.

## Official 2026–27 workflow cross-check — 25 Dec 2026

This pass adds the latest official NBR individual-return guidance and distinguishes that documented flow from both the current staging observation and the Rev08 prototype source.

### Confirmed official journey structure

NBR’s *Income Tax Nirdeshika 2026–27* (published 24 Sep 2026) documents a seven-stage individual eReturn journey:

1. Assessment
2. Income
3. Rebate
4. Expenditure
5. Asset & liabilities
6. Tax & payment
7. Return view

The NBR e-Return FAQ (2025, questions 13–15) repeats this sequence and describes saving/reviewing/submitting the return, followed by downloadable/printable return records. This confirms the public documented flow, not every current live field or dependency.

### Rev08 prototype gap confirmed

The Rev08 field inventory and prototype navigation contain six steps: Assessment → Income → Rebate → Donation (6th Schedule) → Tax & Payment → Return View. There is no explicit Expenditure or Assets & Liabilities step in that navigation. The earlier screenshot corpus separately contains expenditure and asset/liability screens and fields, so the absence is a prototype journey/route-coverage gap; it is not grounds to remove those existing field families. The individual prototype cannot be called a complete seven-step recreation until those existing families are mapped into explicit stages and the route/field behavior is verified.

### Official tax-payment path and approved UX direction

NBR’s current guide and FAQ document a Tax & Payment → “Update Tax Payment Status” → e-Return Ledger flow. The public materials identify Claim source tax, Claim AIT, tax paid with return and adjustment of prior excess/refund; the guide also shows selected “Sync from Income” examples. This is the current documented UI architecture baseline.

The user-approved UX direction is to place source-related tax deduction entry with its income declaration so the filer stays on that source page. This is a presentation/navigation change. It must preserve existing tax terms, calculation and credit/payment semantics, relevant supporting reference details, and the final tax summary/reconciliation. An amount declared as income-source tax is not by itself proof of an accepted or verified payment credit. The exact field-by-field mapping from source declaration to existing claim records, validation, joint-holder portion, and downstream totals remains unverified; it requires a synthetic isolated test context before acceptance.

### Scope distinction for corporate audit

NBR’s *Income Tax Return Audit Guideline 2026* is an official tax-return audit selection/processing guideline. It is not the same workflow as the corporate financial statement/audited-accounts journey or the independent auditor’s report-writing view in the Corporate-eReturn project. It is recorded as a separate legal/context source and was not used to infer those report-editor fields.

The NBR Income Tax Acts index lists the Authentic English Text of the Income Tax Act, 2023 (20 Nov 2025) and 2025 amendment ordinances; the official Income Tax Paripatra index lists 2026–27. The tax-rate, tax-base, rebate/credit, surcharge, rounding and final tax computations have not been crosswalked to the current Act/Paripatra in this update. No tax calculation has been upgraded to PASS.

### Workbook changes and evidence status

The same full-system workbook now includes the official seven-step baseline, the Rev08 six-step gap, the documented ledger path, the approved inline source-tax UX rule, current official NBR source links, and a specific closure row for preserving credit reconciliation under the new UI. The workbook keeps official guidance, current staging field presence, source prototype logic and unverified behavior as separate evidence classes.

The authenticated company staging session remains read-only for this audit. The 34-control Assessment census and corporate screen counts remain presence-only evidence. The current public guide does not close the current-runtime checkbox/dropdown effects, validation, calculations or save/recovery branches. Corporate acceptance remains 47 U, 9 B, 1 PASS, 1 D.

**Status:** the documented public flow and the Rev08 structural mismatch are now confirmed. Full field/option/effect/calculation learning and the intended complete interactive prototype are still in progress; 100% is not claimed.

### Resume from this cross-check

1. Use an isolated synthetic staging return before changing assessment choices or declaration amounts in any journey.
2. Crosswalk all existing expenditure and assets/liabilities fields into the seven-step individual flow, then capture current controls, exact options, both dependency branches, validation, calculations and saved/reopened state.
3. Map each source TDS declaration to existing source-tax claim fields and evidence, and separately map AIT, prior-year excess/refund adjustment and tax-paid-with-return entries to Tax & Payment. Validate the same totals and reconciliation under the proposed inline UI.
4. Crosswalk exact AY 2026–27 tax calculations to the official Act, 2026–27 Paripatra and current NBR results; record every formula, threshold, cap, rate, credit, rounding rule and result propagation with evidence.
5. Continue the separate corporate audit flow through assessment, statements, notes levels 1–3, auditor report, computation and final report view; finish current-runtime calculations and save/reopen/print acceptance.

## Main source and current Assessment capture — 25 Dec 2026

### Exact Main source cross-check

The GitHub default branch was refreshed at `804f642f82249cbc91336bb3709a7aa5e9f9a293` (24 Dec 2026 17:47 UTC, “Link regular return dropdown labels”). The commit changed `public/corporate-full-flow-prototype-rev08.html` (blob `4d28dbe27bf1d07a0642c9b58d123404f6ea14ca`). The Angular app shell/routes and the standalone Rev08 return are separate source layers. Angular routes include audited accounts, income computation, entry/service selection, and a handoff into the Rev08 regular-return HTML. The standalone HTML has its own six-step regular flow; the Angular route by itself is not evidence of an official individual return implementation.

The following rules were confirmed from Main source. They are implementation facts, not official NBR parity proof:

| Area | Source-defined behavior | Remaining boundary |
| --- | --- | --- |
| Corporate assessment | Three assessment steps validate ISO income-period dates and date order; assessee status, location and business type; then taxable/exempt/CSR answers and, if taxable, at least one income head or source flag. Business type drives income-statement terminology. | Current official field vocabulary, all answer branches, requiredness and persisted effects are not accepted. The code snapshot carries a public-company flag and CSR description that the step validator does not require. |
| Balance sheet | Parent totals use signed child breakdowns; PPE, bank/loan and shares have specialized rollups. Assets reconcile against equity + liabilities independently for current and prior periods; tolerance is less than 0.005. | Source conflict remains: the PPE comment omits accumulated depreciation from the base, while the executable formula subtracts it. Do not silently choose between them. |
| Income statement | Cumulative order is revenue/cost of sales → gross profit → operating profit → profit before WPPF → profit before tax → profit after tax. Revenue/cost labels vary by selected business type. | Row-level signs, rounding and live result parity remain unaccepted. |
| Cash flow | A + B + C = D net change; G closing cash = D + E opening cash + F exchange effect. | Live arithmetic and balance-sheet cash reconciliation remain unaccepted. |
| Changes in equity | Row and column totals sum configured current-period values; prior-year summary is separate. | Relationship to balance-sheet equity and remove-column preservation remain unaccepted. |
| Notes | A recursively linked `parentId` tree is sorted by dotted note number, cycle checks are applied and matching descendant search preserves parent chains. Notes linked to statements share number/title/description metadata back to their source. | No explicit three-level depth limit appears in source. The requested 1st/2nd/3rd-level journey and lifecycle have not been accepted end-to-end. |
| Auditor report | Opinion introduction, opinion conclusion and Basis for Opinion are required. Final preview requires at least one signatory; each has a configured designation, identifier/TIN (minimum four characters) and name. Formatting commands cover emphasis, lists, headings and tables. | The directory lookup is simulated and local, not a government or ICAB registry. Full report composition, source adoption, save/reopen, signatory and print cases remain unaccepted. |
| Income computation | Net profit before tax − separate income + separate expenses + inadmissible expenses − admissible expenses − allowable entertainment = income from business. Professional name, designation and member/registration number are required. | No known-input calculation through Appendix 10 has been accepted against the current official service. |
| Persistence | Rev08 and Angular feature state services use browser-local storage, keyed by business and assessment year, with mock data. Rev08 stores its own context. | Local prototype storage is not official server persistence; no official NBR API integration is present in this project source. |

Rev08 does place source tax/TDS beside income declarations and presents a read-only TDS aggregate in Tax & Payment. This meets the approved page-placement direction in the prototype. It does not implement the official Ledger claim flow or prove that a declaration is eligible/accepted as a payment credit.

### Current individual Assessment field census

The authenticated 2026–27 staging Assessment route was captured again read-only. It exposed 34 visible controls on the page: eight checkboxes (six income heads, outside-Bangladesh income, and First Schedule voluntary disclosure), 16 radio inputs, four visible selects, and six text inputs. The Assessment Year selector is in the header, outside the form. A Country of Residence select is inside the form but hidden in the current view; its option count is 245 countries plus a placeholder. Assessment Year options are 2024–2025, 2025–2026 and 2026–2027. Other visible select lists are Return Scheme (Self, Normal), Location of Main Source of Income (Dhaka North City Corporation, Dhaka South City Corporation, Chattogram City Corporation, Other City Corporation, Any Other Area), and Nature of Business (Local, Export, Both). No selected option, checked state or input value was read.

Visible field labels include Return Scheme; Assessment Year; Income Year; From; To; Resident Status; Location of Main Source of Income; CSR rebate; Sixth Schedule Part-2 donation; fully exempt income; taxable income; six income heads; outside-Bangladesh income; First Schedule voluntary disclosure; Business Type; minimum 10% IPO-share condition; bank-transfer condition; Nature of Business; DVC Number; and BIN. The 16 radio count is not yet mapped to each exact prompt because input-to-label association could not be proven. This route did not expose a period preset select, while an earlier session note recorded January–December / July–June / Custom controls. Resolve that discrepancy in an isolated test context rather than assuming the older or current view is exhaustive.

### Remaining acceptance work

The current field census and source review close more inventory questions, but do not close the runtime behavior audit. The complete audit remains **not 100%** because current official checkbox/dropdown effects, requiredness, validation, calculation outputs and saved/reopened states are not evidenced for every branch. No percentages are inferred from field counts.

**Tax-law source boundary:** NBR’s [English 2026–27 Budget Speech](https://nbr.gov.bd/uploads/budget/Budget_Speech_English.pdf) reports a prospective general threshold of BDT 375,000 and slabs of nil on the first BDT 375,000, then 10%, 15%, 20%, 25% and 30% over successive bands. The [NBR Paripatra index](https://nbr.gov.bd/taxtypes/income-tax/income-tax-paripatra/eng/eservices/taxefiling/eservices/taxefiling/e-services/vatcalculator/eng) lists a 2026–27 circular, but its exact current provisions were not independently read in this pass. The Budget Speech values therefore remain source context only: they have not been inserted into the prototype rule matrix or marked as the final current computation. The applicable Act, amendments and current Paripatra must be crosswalked together before any tax result is recreated.

1. Obtain an isolated synthetic staging workspace or dedicated test account. Do not mutate the populated staging context used for read-only observations.
2. Map every control in the current Assessment form (including each of the 16 radio inputs) to its question, both options, error state, dependent controls and downstream step effects.
3. Capture the current Income, Rebate, Expenditure, Assets & Liabilities, Tax & Payment and Return View screens with exact labels and options, and exercise both branches with controlled synthetic values.
4. Crosswalk Rev08’s inline source-TDS fields to official source-tax claim semantics, proof/identifier requirements, joint-holder share and final tax/payment reconciliation. Keep AIT, prior excess/refund adjustment and tax paid with return separately traceable.
5. Validate official AY-specific income tax computations against the applicable Act, amendments and Paripatra with known inputs, including rates, caps, minimum tax, credits, surcharge, rounding and final payment allocation.
6. Exercise the corporate three-step assessment and every audited-account rule using known synthetic inputs; reconcile statement totals, row/column management, note levels 1–3, report signatories, final report view, Appendix 10, save/reopen and print.
7. Preserve all evidence and update this same master/workbook. Mark each case PASS only after its complete expected/actual journey is observed.


## Full journey prototype Rev09 — 25 December 2026

### Delivered source change

Created a separate downloadable standalone prototype at `Corporate_eReturn_Full_Interactive_Prototype_Rev09.html`. It is based on the current Rev08 prototype source immediately before Main `804f642f82249cbc91336bb3709a7aa5e9f9a293`; its select-label association matches that latest Main change. SHA-256: `04de84659c3bfbea1f09a8fe1d56c017350afe9c0881bc4faa749a36eeae1ade`. It has not been merged or deployed.

The regular-return route now follows the documented seven-stage order: Assessment → Income → Rebate → Expenditure → Asset & liabilities → Tax & payment → Return view. Donation under Sixth Schedule Part 2 sits inside the Rebate stage. Expenditure exposes the screenshot-defined six groups and Amount/Comment rows, with displayed group and total sums. Assets & liabilities exposes the screenshot-defined categories as repeatable local draft records, plus previous-year net wealth.

The existing corporate audited-accounts journey and its calculation, notes, auditor-report, computation and report-view sources remain unchanged. The new individual pages do not add or change tax rates, eligibility rules, TDS credit rules, payment flows or asset/net-wealth calculations. The local artifact adds 18 assets/liabilities sections from the screenshot field inventory; prior-year import behavior remains unimplemented because no isolated previous-year test context is available.

### Evidence status and remaining work

This closes the Rev08 **source structure** gap. It does not close official-runtime parity or interaction acceptance. The current interactive prototype source has not been visually exercised in a browser in this turn. The connected Chrome browser currently has no NBR staging tab; only the GitHub Main commit page was accessible. The last read-only staging census and source screenshots remain as the evidence in this master. No live return data was read or changed in this turn.

The overall field/calculation audit is still not 100% evidenced. The workbook retains 168 individual registry rows, 559 Rev08 field instances, 315 dropdown-option rows, 58 corporate acceptance cases (47 U, 9 B, 1 PASS, 1 D), source-boundary notes and a `Prototype Rev09` sheet. Outstanding closure still requires isolated official synthetic journeys for every current checkbox/radio/dropdown effect, validation branch, tax computation, source-tax/AIT/reconciliation, asset import, note depth, corporate statement totals, report save/reopen and final view/print.

Next evidence run: connect a clean synthetic staging return, map each control and dependent section, enter controlled inputs, record outputs, save and reopen, then update this same master and workbook without changing tax/business rules.

## Latest read-only staging capture and audit reconciliation — 25 December 2026

### Capture boundary

The connected staging tab was available and signed in. The prior Rev09 note saying that no NBR staging tab was accessible describes an earlier browser snapshot and is superseded for **field-presence** evidence by this read-only capture. It remains true that the local Rev09 prototype has not been exercised in the browser. I captured labels, static choices, section headings and table-row names only; I did not record selected/checked states, entered values, identifiers or monetary amounts, and did not save, submit, print or pay.

### Newly captured corporate structures

The audited-accounts navigation exposes Auditor’s report, Balance sheet, Income statement, Cashflow, Changes in equity, Notes and Auditor’s report view. The report view renders the Statement of Financial Position, Statement of Profit or Loss and Other Comprehensive Income, Statement of Cash Flows, Statement of Changes in Equity and Notes to the Financial Statements.

Current report-view row labels include the following structures:

- **Financial position:** assets, non-current assets, property/plant/equipment, right-of-use assets, investment in subsidiaries, intangible assets, current assets, cash and cash equivalents, current tax assets, equity, issued and paid-up share capital, retained earnings and liability groups including payables, overdraft, supplier financing, deferred tax, employee benefits, leases and long-term loan.
- **Income statement:** revenue including VAT; VAT on revenue; cost of goods/services; gross profit; other income; administrative, selling/distribution and other operating expenses; operating profit; financial income/expenses; other expenses; share of profit of equity-accounted investees; WPPF contribution; profit before tax; income tax expense; profit after tax.
- **Cash flow:** operating, investing and financing activity sections; finance cost; cash generated; PPE acquisition; dividend paid; net increase/decrease; opening cash; exchange-rate effect; closing cash.
- **Equity matrix:** dividend equalisation reserve, foreign-currency translation reserve, paid-up capital, start-up fund reserve, securities reserve and total; adjustment, opening balance, addition and total rows.
- **Visible note schedules:** PPE value/addition/accumulated depreciation/disposal/rate/charge/WDV headings; rented apartment and rent fee; cash in hand, cash at bank, short-term deposit, trade-payable movement, dividend account, depreciation/impairment and external customer.

The Notes workspace presents Add Note, search by number/title, Edit Note and Delete Note. The observed static note groups include PPE, right-of-use assets, rented apartment, cash and cash equivalents, and revenue. This confirms visible controls and report labels only. It does not prove that the live editable grids use the same row set, or that calculations, note links, three-level note behavior, save/reopen or print output work.

The Income Computation Sheet shows required professional-name, designation and member/registration fields; turnover and profit-before-tax labels; separate-income, separate-expense, inadmissible-expense, admissible-expense and allowable-entertainment groups; Appendix 10 Certificate, Manage Fields, Save Draft and Save actions. The company return view exposes English, Bangla and Print controls plus identification/declaration, income, tax/payment, tax-benefit/SRO, other-particular and financial-statement-summary sections.

The company return view visibly states these line relationships: Total income = aggregate of serials 1–7; tax payable after rebate = 9–10; tax payable = higher of serials 11, 12 and 13; total tax payable = 14+15; tax paid = aggregate of serials 17–20; and excess payment where applicable. These are transcribed display labels only. The staging calculation outputs and the tax service’s formula, rate, cap, rounding and credit-allocation behavior remain unverified.

### Current official rate discrepancy

The official NBR Budget Speech 2026–27 states, for the relevant corporate categories, a 22.5% rate for publicly traded companies meeting the stated IPO/listing condition, reduced to 20% when all income transactions meet the bank-transfer condition; companies defined under Income Tax Act 2023 section 2(31) are shown at 27.5%, or 25% under that bank-transfer condition. It also lists separate rates for banks/insurance/finance, tobacco manufacturers and mobile operators. The older Paripatra forward-year table in the existing source set differs for some ordinary-company categories. Because the current 2026–27 Paripatra and Finance Act text were not reliably extractable in this pass, these Budget Speech figures are recorded as official source context, not as the final current rule. No rate was added to the prototype.

### Prototype and workbook update

Fixed the regular-return Assessment badge from “Step 1 of 6” to “Step 1 of 7,” matching the seven-stage navigation already present. No business or tax logic was changed. The updated HTML SHA-256 is `2039b01ee42cb6fce100ba5672831d80ea8b4849bee5e22e0e94b36572eebee2`.

Rebuilt the same 15-sheet audit workbook with the new sanitized report/computation/return-view evidence, the visible company-return formula labels and the official-rate discrepancy. Its individual registry, 559 Rev08 schema rows, 315 option rows, 13 capital-gain categories / 276 capital-gain field rows, and 58 corporate acceptance cases are retained. Corporate acceptance remains 47 Unverified, 9 Bounded, 1 Pass and 1 Deferred; none was promoted based on labels alone.

### Exact remaining work

The full-system learning target remains **not 100% evidenced**. The workbook now contains more current screen structure but still cannot close behavior without an isolated synthetic staging context. The remaining work is to map all assessment radio prompts and both answer branches; exercise the current Income, Rebate, Expenditure, Assets & Liabilities and Tax & Payment fields; validate all option-dependent display/required/error effects; prove source-TDS, AIT, prior excess/refund and payment reconciliation; crosswalk the enacted AY 2026–27 tax rules; and test corporate editable statements, field management, formulas/reconciliation, note levels 1–3, report authoring/signatories, Appendix 10, persistence and final report print. The populated staging context was kept intact. No acceptance percentage is inferred from the added label inventory.

### Resume point

Use a dedicated blank synthetic staging company/return or a disposable isolated test workspace. Keep the current populated context untouched. First map the 16 assessment radio inputs to exact prompts and branch effects; then continue the remaining screens and corporate cases with controlled test values, recording expected/actual results before changing any acceptance status.

## Final prototype release verification — 25 December 2026

This entry supersedes earlier notes in this document saying Rev09 was local-only or had not been exercised in a browser. Those statements described the prior checkpoint.

- **Repository:** `shihabTech05/Corporate-eReturn`, `main` at `2a1a5818d5dcc8749183635ff74557d3ec197340`.
- **PR #12:** Rev09 interactive prototype and desktop/mobile journey acceptance merged as `b2757a151986cc4050abcf22fbb6a1bf91526418`. Browser acceptance workflow `51730676506` passed.
- **PR #13:** corrected the HTML document title from Rev08 to Rev09; merged as the current Main SHA above. Its browser acceptance workflow `51731587619` passed.
- **Pages release:** workflow `51731755403` completed with both build and deploy jobs successful.
- **Live route:** https://shihabtech05.github.io/Corporate-eReturn/corporate-full-flow-prototype-rev09.html#/regular
- **Live verification:** the browser showed the Rev09 tab title and seven regular-return navigation stages. I opened Income, Rebate, Expenditure, Assets & Liabilities, Tax & Payment, and Return View and confirmed each stage rendered. The existing browser draft resumed at Return View initially; its saved state was not cleared. The live desktop/mobile CI check passed. A cache-busted read of `release.json` returned `2a1a5818d5dcc8749183635ff74557d3ec197340`, matching Main. A non-cache-busted manifest read briefly returned the preceding SHA, so deployment verification used the cache-busted response and the visible Rev09 page.
- **Local prototype SHA-256:** `7faad61a3b1a0f775a553c1882f77e3aa4ebf10daae69e3984d75881bb4c172c`.
- **Pre-release backup:** Drive archive `Corporate-eReturn-main-804f642f-source-backup.tar.gz`, ID `1DtWeWfzCpGVlA7xGHDjrDVkNtIcpYeYs`, SHA-256 `89f4684ee9b0d0b5c2c67eca29acd78280926b35be6f6a35a019db9d38cfe82b`. The archive hash matched Drive metadata and the restore check verified 221 source-file hashes.

The release closes the **prototype distribution and seven-step navigation check**. It does not close the full eReturn behavior audit or certify official tax calculations. The 58 corporate acceptance cases remain 47 Unverified, 9 Bounded, 1 Pass and 1 Deferred. Source inventories and visible fields remain distinct from proven runtime behavior.

### Remaining full-system closure evidence

- Obtain a blank synthetic staging company/return. Do not use the populated taxpayer context for input experiments.
- Exercise each assessment radio, checkbox, dropdown and dependent field in both relevant states, then verify requiredness, errors, hidden fields, save, reopen and edit behavior.
- Test income-source TDS, AIT, prior excess/refund, rebate and payment allocation with controlled values against expected official results. Confirm where source deductions appear and whether/when they become accepted credits.
- Reconcile enacted AY 2026–27 law, current NBR guidance and live calculation behavior before encoding any tax rate, cap, rounding or calculation formula.
- Exercise all capital-gain categories and conditional fields. Reconcile the current live selection list with the 13-category Rev08 source and the 10-category Figma concept.
- Test corporate statement calculations, three-level notes, field management, Appendix 10, report authoring/signatories, save/reopen, report preview and print. Record exact expected-versus-actual outputs.

Until those independent runtime checks are evidenced, the full individual and corporate system audit remains **not 100% complete**. No completion percentage is inferred from the number of inventoried fields.

## Additional live branch and editor capture — 25 December 2026

### Capture boundary

The connected staging session was signed in and available. I inspected the live Assessment, Audited Accounts, Notes, Income Computation, and Company Return View. Radio choices and modal opening were exercised only in the unsaved browser state. After each experiment, the page was reloaded. No values or selected answers were recorded, and no Save, Save & Continue, destructive confirmation, Print, or payment action was activated. This adds immediate UI branch evidence; it does not prove server persistence or tax computation parity.

### Assessment branch observations

| Prompt | Observed immediate behavior | State |
| --- | --- | --- |
| Resident / Non Resident | Non Resident exposed Country of Residence (245 country options plus Select) and hid the outside-Bangladesh checkbox. Resident showed the income-location selector and outside-Bangladesh checkbox. | In-memory toggles; date, requiredness, validation, and downstream effects remain open. |
| CSR rebate | Yes opened an eligibility dialog with six Read confirmations: regular salaries, working waste-treatment plant, taxes/dues and loan repayments current, approved CSR institution, labor-law compliance, and CSR not claimed as a business expense. The dialog also described NBR approval and supporting documents to the DCT. | Confirm was not clicked; eligibility and rebate amount are unverified. |
| Sixth Schedule Part 2 donation | No opened a warning that all donation data would be removed, with Remove and Cancel. | Neither action was clicked; no data was removed. |
| SIT declaration | Yes/No produced no immediate change to visible assessment controls. | Part I/II dependency and calculation remain open. |
| Tax-exempt income | No opened a warning that exempt-income data would be removed. | Neither action was clicked. |
| Taxable income | No opened a warning that income sections would be disabled and donation data deleted. Income-head/source controls were disabled in the pre-confirmation state. | No warning choice was accepted; reload restored the saved view. |
| Minimum 10% IPO share / bank-transfer condition | Yes/No toggles did not change visible assessment controls immediately. | Downstream corporate category/rate and final-tax effects remain open. |

This is not full radio acceptance: the complete field validation, every checkbox dependency, branch-specific values, downstream income/credit effects, and save/reopen recovery remain unverified.

### Corporate screen fields and structure

- **Auditor’s report view:** the live report view displayed the Balance Sheet (39 rows), Income Statement (18 rows), Cash Flow (18 rows), Changes in Equity (10 rows), note schedules, and two visible Print controls. Print was not activated. The Company Return View exposed English, Bangla, and Print controls plus 13 income-summary and 12 asset/liability-summary line items; no amounts or identifiers were captured.
- **Balance Sheet editor:** 50 text-input nodes were present in the DOM plus the assessment-year selector; account sections were collapsed in the initial view. Expanding Non Current Asset exposed eight text inputs, four disabled. Manage Fields exposed 19 non-current-asset choices plus Add Custom Field. Input-to-row mapping, totals, sign rules, and reconciliation have not been accepted.
- **Income Statement editor:** 26 current/prior text inputs represented 13 statement rows with plus/minus row controls. The live rows included revenue including VAT, VAT on revenue, cost of goods/service, other income, administrative, selling/distribution, other operating, financial income/expense, other expenses, equity-accounted investee share, WPPF, and income tax expense. The inspected inputs had no programmatic labels. No values were changed.
- **Cash Flow editor:** 12 text-input nodes across A–G; the interface labels A operating, B investing, C financing, D net change, E opening cash, F exchange-rate effect, and G closing cash. The Manage Fields dialog exposed 31 row choices. Formula labels are visible, but row-level arithmetic and Balance Sheet reconciliation remain untested.
- **Changes in Equity editor:** 36 text-input nodes were present in the DOM. Manage Fields and Manage Columns were available; Manage Columns exposed 29 choices. No column or value was changed.
- **Notes:** Add Note showed searchable templates and Add Custom Field. Edit Note showed Note Number, Note Name, and Note Description with a 20,000-character limit. The PPE Add Property form exposed a property type, description, value, opening WDV, addition, accumulated depreciation, disposal, total, rate, depreciation charged, and closing WDV; the type selector showed 39 property types plus Select property. Starred fields did not have native `required` set in the inspected DOM; custom validation may still exist and was not exercised. No note was saved.
- **Income Computation:** 24 text-input nodes, professional name/designation/member-number labels, four adjustment sections, Save Draft and Save actions were present. Most amount controls lacked programmatic labels. No amounts were read, edited, or saved.

The workbook’s `Live Capture`, `Corporate Field Map`, and `Open Gaps` sheets carry the sanitized route evidence and counts. The calculations remain source-level logic until checked against controlled live expected/actual results.

### Calculation source boundary

The current Angular project source defines these calculation sequences: Income Statement gross profit from revenue/COGS, operating profit from gross profit and operating rows, profit before WPPF from operating/financial rows, PBT from WPPF, and PAT from tax; Cash Flow `D=A+B+C`, `G=D+E+F`; and business income computation starts with PBT, subtracts separate income, adds separate expenses and inadmissible expenses, subtracts admissible expenses, then subtracts allowable entertainment. These are **project source rules**, not evidence that every official NBR calculation, legal rate, cap, rounding rule, or payment credit behaves identically in staging.

### Completion status

Corporate acceptance remains 58 cases: 47 Unverified, 9 Bounded, 1 Pass, and 1 Deferred. The single Pass is the Rev09 prototype release and navigation check. The additional staging observations do not promote any tax/business case to Pass. Full individual and corporate field/calculation knowledge is still **not 100% evidenced**.

### Resume point

Continue with an isolated synthetic staging company and return. First test controlled values for one complete tax computation and one complete corporate statement-to-computation-to-Appendix-10 journey; then expand to the remaining radio/checkbox/dropdown branches, source-tax and payment reconciliation, capital-gain categories, note levels 1–3, report signatories, save/reopen, and print. Do not use the populated context for saved arithmetic experiments.

## Bounded live Income Statement roll-up trial — 25 December 2026

In the signed-in staging Income Statement editor, the Revenue including VAT current/prior controls were disabled. I used the enabled current-period Other Income input for a single controlled, in-memory trial and set it to a synthetic 1,000,000. Gross Profit remained unchanged; Operating Profit, Profit Before Tax, and Profit After Tax each moved by the exact input delta. I reloaded the page without saving, which discarded the synthetic edit. Original amounts were not recorded in this report.

This directly verifies one narrow live subtotal propagation path. It does not verify the complete ERT-028 example, the prior period, every income statement row/sign, rounding, add/remove behavior, computation linking, official tax results, or save/reopen. ERT-028 is now **B (bounded)**, not PASS. Corporate acceptance is now 58 cases: 46 Unverified, 10 Bounded, 1 Pass, and 1 Deferred. The only Pass remains the Rev09 prototype release/navigation check.


## Income Statement row-by-period delta audit — 25 December 2026

### Evidence and boundary

The signed staging Income Statement page was inspected using unsaved synthetic edits only. For each of the 12 enabled statement rows, I changed the current-period input by a controlled synthetic delta and checked the relevant downstream subtotal chain; the prior period stayed unchanged. I repeated the same isolated delta check for each row in the prior period; the current period stayed unchanged. All 24 row-period trials produced the expected subtotal propagation. Reloading after the trials restored the pre-trial values and subtotals. No Save or Save & Continue action was activated, and taxpayer amounts or identifiers were not recorded.

The four enabled sign controls—Administrative Expenses and Share of profit of equity-accounted investees in both periods—were each toggled from plus to minus. All four updated the expected subtotal chain after the UI refresh.

### What this closes and what remains open

This provides broader live evidence for row-to-subtotal propagation and sign behavior than the earlier single Other Income trial. It does **not** prove the full ERT-028 expected scenario: Revenue including VAT was disabled in the inspected record, so the specified revenue value could not be entered. The full scenario, rounding, row management/add-remove behavior, Cash Flow arithmetic, Balance Sheet/equity reconciliation, Income Computation linkage, official tax parity, and save/reopen remain open. ERT-028 remains **B (bounded)**. Corporate acceptance remains 58 cases: 46 Unverified, 10 Bounded, 1 Pass, 1 Deferred.

Cash Flow A–G headings and 12 current/prior input nodes were captured, including D = A + B + C and G = D + E + F. A controlled D/G attempt was stopped when the required row inputs were not simultaneously visible in the expanded groups. Any temporary unsaved values were discarded by reload; no save action was taken. The subsequent session expiration prevented a clean retry. Cash Flow arithmetic remains **Unverified**.

### Current staging state and resume point

The connected staging tab now shows the sign-in page because its session expired. Resume with a fresh sign-in, then use an isolated synthetic company/return. First repeat the Cash Flow arithmetic case with rows expanded and verify D, G, signs, and Balance Sheet cash reconciliation. Then continue the blocked corporate calculations and save/reopen checks. Preserve ERT-028 as B until the complete expected scenario and cross-links pass.

The companion workbook `Corporate_eReturn_Full_System_Audit.xlsx` has been updated on its existing 15 sheets with the row-period checks, sign toggles, Cash Flow boundary, session state, and closure criteria. It retains 58 acceptance cases with 46 U, 10 B, 1 PASS, and 1 D. Formula validation reported no declared Active Selection ranges, and the XLSX archive passed integrity validation.

### Full-system status

The requested full-system learning target is **not 100% evidenced yet**. The verified change in this milestone is specifically the live Income Statement row and sign audit. Individual assessment branches, official tax/TDS/rebate/payment calculations, Capital Gain parity, full corporate statements, note levels 1–3, auditor-report authoring/signatories, Appendix 10, persistence, and print acceptance remain open as recorded in the workbook. No completion percentage is inferred from field inventory or bounded trials.


## Corporate edge-case source clarification — 26 December 2026

The text of the supplied 14-page **Edge Cases — Audited Accounts (1) (1).pdf** was rechecked against this ledger. These statements are project requirements or questions from that document; they are not evidence that the live service implements them.

| Source item | Stated requirement or question | Audit status / evidence needed |
| --- | --- | --- |
| Duplicate note mapping | A note should not be assigned to more than one account head or referenced in multiple locations. | Unverified: attempt duplicate assignment in an isolated test workspace; record the message and whether the original mapping is preserved. |
| Parent from children | A parent receiving child values should be calculated and non-editable; signed child values should net into a signed parent automatically. | Unverified: enter positive and negative child values, verify parent sign, editing state and statement/report propagation. |
| Balance Sheet | Total Assets should equal Total Equity plus Total Liabilities, with a mismatch message. | Unverified: test matching and mismatching values for both periods, including exact tolerance and save behavior. |
| Calculation switch on a note | Calculation ON by default requires a saved calculation before saving the note; OFF permits saving without it; switching back ON makes the calculation mandatory. | Unverified: check default, toggles, validation, save/reopen and three-level note interactions. |
| PPE type and depreciation | Source asks whether an unmatched type can be entered as Other, and whether accumulated depreciation may exceed WDV. It states that depreciation rate should be constrained to 0–100%. | Other and WDV treatment are open questions, not established rules. Test rate boundary, messages and persistence; resolve WDV behavior from the official system or authoritative requirement. |
| Signatory lookup | Source says managing/signing director information is to be retrieved from RJSC using TIN, while the Chartered Accountant lookup key (TIN or DVC number) is explicitly unresolved. | Unverified: establish actual provider, key, results, failures and fallback; do not treat a CA lookup key as settled. |
| Company terminology | Revenue and Cost of Goods Sold wording may vary by company type and nature of business. | Unverified: compare business-type selections and resulting statement/report labels. |

The same source illustrates nested notes, cash at hand/bank, issued and paid-up capital, dividend paid, long-term loans, and changes in equity. Its screenshots show examples, not complete current field effects or calculation proof. The staging tab was checked today and still displays the sign-in form; no new live calculation or persistence result was obtained. The existing acceptance statuses remain unchanged.

## Controlled staging calculation checks — 26 December 2026

The user signed in again. The following examples used temporary synthetic inputs, without activating Save, Save Draft, Save & Continue, Print, filing or payment. Reload restored the initial displayed values. The observations are limited to the specified inputs and do not establish every row, edge case, legal tax rule or saved-state behavior.

| Area | Controlled inputs / action | Observed result | Scope |
| --- | --- | --- | --- |
| Cash Flow | For the first visible rows of A/B/C/E/F, entered 100/200/300/400/500 in the current period and 10/20/30/40/50 in the comparative period. | D showed 600 and 60 (A+B+C); G showed 1,500 and 150 (D+E+F). | Bounded arithmetic evidence for one row in each group and both periods. Cash generated from operating activities remained zero. |
| Cash Flow sign | Changed the current-period A finance cost from +100 to −100 with the sign control. | A showed (100), D changed from 600 to 400, and G changed from 1,500 to 1,300; comparative D/G stayed 60/150. | One enabled sign toggle only. Balance Sheet cash reconciliation and save/reopen remain open. |
| Income Computation | PBT 1,000; separate income 100+50; separate expense 40; inadmissible expense 30; admissible expense 20; allowable entertainment 10. | Intermediate amounts were 850, 890, 920 and 900; final income showed 890. An alert appeared because entertainment expense itself was zero. | Shows the arithmetic sequence for these representative rows. An invalid input still changed the displayed result; save behavior was not tested. |
| Entertainment limit | With income before entertainment 1,000 and entertainment expense 100, enter 41 then 40. With income before entertainment 910 and expense 10, enter 11 then 10. | Alert stated maximum 40 in the first case and 10 in the second; it disappeared at each boundary. The first result still displayed 959 while 41 was flagged. | Observed UI message says lower of 4% of income before entertainment and entertainment expenses. Legal and other edge-case validation remain open. |
| Appendix 10 | Unsaved PBT 1,000 and separate income 100, then select Appendix 10. | The certificate showed business income 900; the attached sheet showed PBT 1,000 and separate income 100. The certificate's separately displayed total income was 0. | In-memory propagation only; total-income source, save/reopen, EN/BN parity and print remain unverified. |
| Balance Sheet | Changed current-tax-assets inputs by +100 and +200 in the two periods, then toggled the current-period sign. | Each period's Current Asset and Total Assets moved by the corresponding delta. Current sign inversion propagated as a negative amount; comparative total did not change. | One row and one sign control; other rows, mismatch validation, linked notes and reconciliation remain open. |
| Assessment income year | AY 2026–27: select July–June, then Custom, then restore January–December. | July–June populated 01-07-2025 to 30-06-2026 with disabled date inputs. Custom retained those dates and enabled both inputs. January–December showed 01-01-2025 to 31-12-2025. | Immediate control behavior only; custom validation and persistence remain open. |
| Business type selector | Open Edit and expand the available category tree; cancel. | Cigarette/Bidi/Chewing tobacco is a leaf; Bank/Insurance/Finance, Mobile phone operator, and Others each expose Publicly Traded and Non Publicly Traded. | Options observed; resulting rate, downstream behavior and persistence remain open. |

The notes index showed an existing parent/child numbered 2 and 2.1, with a child row rendered in the parent table. Add Note opened a searchable template list and a custom-field action; it was cancelled. This is presence evidence, not an acceptance test of creating or linking three levels. No user account or financial values are included in these examples beyond deliberately entered synthetic values.

The earlier Cash Flow statement that arithmetic was unverified is superseded only for the bounded D/G cases above. ERT-030 remains unverified as a full case because its specified sample, cross-statement reconciliation, row management and persistence were not completed. ERT-035/036/038 also remain unverified as complete cases; the trials do not prove their full acceptance criteria. The workbook version 10 predates this entry; use this ledger for the latest live observations until its register is updated.

## Capital Gain and Financial Assets live branch audit — 26 December 2026

The signed-in corporate staging return was used. In both sections, choosing a type creates a tab and exposes a small green check control beside the selector; activating that control opens the detailed form. The previous assumption that the disabled Add Another control prevented opening every branch is superseded for this session. All entries below were unsaved synthetic examples; reloading returned the selector to its initial state. Save, filing and payment were not activated. Field presence is distinct from validation, legal tax treatment and persistence acceptance.

### All 13 Capital Gain category forms opened

| Category | Observed fields / controls |
| --- | --- |
| Transfer of property (Land Only) | Description; location (City Corporation, Pouroshova, Cant. Board, Other); area (Decimal/Acre); acquisition date; buyer TIN; deed number/date; sub registrar; sale deed value; excess value; bank/branch/account when excess is entered; acquisition cost; TDS; deed gain, excess gain, total gain. |
| Transfer of property (House/Apartment) | Land form plus separate flat/building area (Square Feet/Square Meter). |
| Flat/apartment/floor space or other non-cash benefits | Property description, developer name/TIN, contract number/date, value received, cost of handed-over property, gain, and Yes/No three-year tax allocation. |
| Signing money/other developer benefits | Property description, acquisition date, area/unit, developer name, agreement number/date, benefit receipt date, gross amount, TDS. |
| Compensation against property acquisition | Property description, purchase date/cost, area/unit, acquiring authority, order number/date, compensation amount, net amount, TDS. |
| Listed company share — Individual | BO ID, brokerage house, portfolio reference/date, gross realized gain/loss, related expenses, net realized gain. |
| Listed company share — Director/Sponsor/Placement Shareholder | Company, transfer number, acquisition/sale dates, share count, sale value, cost value, related expenses, realized gain, TDS. |
| Not-listed/private company shares | Same visible fields as the director/sponsor share form. |
| Business or undertaking | Business description, buyer name, TIN/NID, invoice, acquisition/sale dates, sales/fair-market value, acquisition cost, transfer expenses, capital gain. |
| Personal effects | Asset description, buyer name, TIN/NID, invoice, acquisition/sale dates, sales/fair-market value, acquisition cost, transfer expenses, capital gain. |
| Valuable assets | Same visible fields as personal effects. |
| Other capital gain | Same visible fields as personal effects. |
| Gain subject to reduced tax rate | Same asset-transfer fields plus SRO number, year, particulars, exempt income, taxable income, and applicable tax under SRO. |

### Controlled calculation observations

| Example | Observed output | Boundary |
| --- | --- | --- |
| Land: deed value 1,000, cost 400, excess 250, TDS 60 | Deed gain 600, excess gain 250, total gain 850. Entering nonzero excess exposed bank selection and editable branch/account. | TDS reconciliation and saved state not tested. |
| Listed shares, individual: realized gain 1,000; related expenses 150 | Net realized gain 850. | One positive case. |
| Listed shares, director/sponsor: sale 1,000; cost 400; expenses 150 | Realized gain 450. | One positive case; unlisted formula not separately exercised. |
| Acquisition compensation 1,000; purchase cost 400 | Net amount 600. | One positive case. |
| Developer non-cash value 1,000; cost 400 | Gain 600. Selecting three-year allocation Yes did not change the displayed gain or expose additional fields immediately. | Allocation's downstream tax and persistence not tested. |
| Reduced-rate gain: sale 1,000, cost 400, expenses 150, exempt income 100, applicable tax input 25 | Gain 450; taxable income 350; tax field retained 25. Exemption 450 produced taxable income 0; an attempted 500 was reset to 0 and taxable income returned to 450. | One boundary observation; save and the meaning/units of applicable tax require verification. |

The application recalculated these forms on normal keyboard input. Automation that only replaced an input value without key events initially left outputs blank; using typed keystrokes produced the results above. This is an interaction observation, not a claimed defect or proof of behavior under every input method. Losses, rounding, required fields, multiple entries, source-tax credit propagation, three-year allocation, save/reopen and law parity remain open.

### Financial Assets: eight observed types

All eight selectors were opened via the green confirmation control. Sanchayapatra and Post Office savings expose scheme, registration, issue date, value, gross interest, TDS and encashed, Add and NSD import. Sanchayapatra offers Poribar, Tin Mash Antar Munafa Vittik 3 Year, 5-Year Bangladesh and Pensioner; Post Office offers FD and SB accounts. Bank/FI interest exposes bank, account type (DPS, FDR/Term Deposit, Savings/SND/Others), branch, account number, gross interest, fees, TDS and year-end balance plus previous-year import. Treasury/Bond/SUKUK has bank/FI/company, account type, branch/company, account/instrument/ISIN/BOID, gross, fees, TDS and balance. Dividend has company, gross dividend, related expenses and TDS. Other securities has particulars, authority, date, gross, expenses and TDS. The two reduced-rate forms expose gross, expenses, net income, SRO reference/year/particulars, exempt income, taxable income and applicable tax; the securities form also has bond name, issue number/date, issuing office and maturity.

Controlled cases: a Sanchayapatra row with value 1,000, gross 100, TDS 10 displayed those same three totals. Add on that incomplete row displayed required errors for scheme, registration number and issue date and did not add a row. Bank/FI gross 1,000, fees 150, TDS 100 displayed net income 850 and total TDS 100. Reduced-rate income gross 1,000, expenses 150, exempt 100, tax input 25 displayed income 850 and taxable income 750. These are narrow UI calculations; multi-row summation, validation completeness, imports, deductions-to-ledger/Tax & Payment mapping and persistence remain open. Workbook v10 predates this entry.

## Agriculture, business and source-tax handoff — 26 December 2026

The following were temporary staging inputs. Reload discarded the examples; no Save, Sync From Income, payment, filing, or destructive action was activated. Results are limited to the examples stated.

### Agriculture

The current selector exposed Cultivation, Income from Farming, Production of Tea or Rubber, Other Agricultural Income, and Special Agricultural Income. Cultivation/Other Agricultural Income showed area and unit, produce, books-of-accounts Yes/No, sales, production cost, other allowable deduction and net income. Farming additionally exposed Aquaculture & Hydroponics, Aviculture, Dairy, Fish, Floriculture & Apiculture, Fruit Production, Horticulture, Livestock, Natural Uses of Land, Nursery, Poultry, Reptile, Seed Production and Wood/Grass/Shrub Production.

- Cultivation, books No: sales 1,000 and cost 400 produced net 600; Other Allowable Deduction was read-only. Changing books to Yes made that input editable; entering 100 produced net 500. No saved-state or cross-head result was tested.
- Tea/Rubber: with sales 1,000 and cost 400, net 600 displayed agricultural income 360 and business income 240. Selecting Tea, Rubber, and Tea & Rubber each retained those displayed values in this example. The screen instructs users to adjust regular business income; actual cross-head adjustment remains unverified.
- Special Agricultural Income offers Sale of Capital Asset; Insurance, Salvage or Compensation Receipt; and failure of deduction, collection or payment of source tax u/s 41(6). For the Sale choice, proceeds 1,000, original cost 600 and WDV 400 displayed agricultural income 200 and capital gain 400, plus an instruction to adjust capital gain. This is one case, not proof of every boundary.
- The u/s 41(6) choice exposed a repeatable table with expense head, amount, applicable TDS, 50% of TDS and total payable. Amount 1,000 and TDS 100 produced 50 and 150 respectively; the table totals matched. Save and transfer to Tax & Payment remain unverified.

### Business and Other Sources

Business category menu included ordinary business/professional income; 15 TDS business subtypes; final-tax commercial motor vehicle and inland shipping; turnover-tax exempt, tobacco, tea/rubber, carbonated/sweetened beverage, agro-business, royalty/intangibles, special business and reduced-rate income. The TDS list included contract/supply u/s 89; profession/consultancy u/s 90; advertisement u/s 92; commission u/s 94; travel-agent commission u/s 95; convention hall u/s 110; foreign buyer agency u/s 116; import u/s 120; manpower export u/s 121; C&F u/s 122; export u/s 123; foreign-income agent u/s 124; real estate/land development u/s 126; shipping u/s 132; and any other TDS business/service/profession. Category-specific rate, eligibility and credit effects remain open.

Ordinary business form showed business type (Manufacturing/Trading/Service/Others), name/address, district, sales, cost, gross profit, repeatable expense type/amount, expense total and net profit. Sales 1,000 less cost 400 showed gross 600; depreciation 150 plus amortization 50 showed expense total 200 and net profit 400. The Contract/Supply u/s 89 form also exposed a TDS input. With sales 1,000, cost 400 and TDS 75, gross and net profit remained 600 while TDS displayed 75; ledger verification and payment credit propagation were not tested. In Other Sources, an added unsaved Royalty row with gross 1,000, related expense 150 and TDS 100 displayed net and total net 850. Existing saved JV data was not changed.

### Tax & Payment and ledger handoff

Tax & Payment displayed income by head, tax before rebate, rebates, minimum payable tax, net tax, surcharges, source-tax failure, other amount, first-schedule penalty and total payable; then payment/adjustment lines and final payable. The **Update Tax Payment Status** control navigated to the separate staging eReturn Ledger. Its home guidance describes selecting a source category, entering a TDS claim, saving, reviewing verified amounts in Tax Payment Status, then returning to eReturn. This confirms a navigation and the application's own guidance, not automatic credit equivalence.

Bank/FI source-tax claim showed the declaration-derived table columns bank, account type, branch, account number, interest and TDS; the inspected account had no rows. Service Payment [section 90] exposed Sync From Income and Add. Add opened an unsaved row with depositing authority, document type (Challan/Certificate), reference, date, document amount and claimed amount. During an incomplete unsaved row, entering document amount 100 and claimed amount 150 showed no immediate inline error; no Save was attempted, so save-time validation remains unverified. Adding a row disabled Sync From Income; reload removed the unsaved row and restored Sync. No claim was created. The proposed integrated UI must preserve verification, sync, source/claim identity, and payment reconciliation semantics; they are not yet fully verified.

## Additional ledger status and adjustment observations — 26 December 2026

Tax Payment Status has expandable Source Tax categories iBass, Salary, Bank, Saving Certificate, Import, Commercial Vehicle and Others; its AIT breakdown contains AIT on Car, AIT under section 154 and AIT Import (120). The top-level status additionally lists Tax Paid With Return, Environmental Surcharge, tax-refund adjustment and carry-forward u/s 163, with a total and Go to eReturn. The current account displayed zero in these categories; zero alone does not prove the inclusion or exclusion rules for every claim type.

- AIT u/s 154 and regular tax u/s 173 each use a Challan No. input, Reset and Save; the resulting table has challan number/date/amount, payment mode, bank, branch, zone, circle and action. No challan was entered or saved.
- AIT on Car accepts a transaction number (Unique Key), Reset and Search; the results table has registration number, unique key, chassis number and TDS claim. No search was performed.
- Refund adjustment Add creates a row with assessment year, return reference, submission date, filing zone and circle, refund amount and adjustment claim. The current assessment context defaulted the previous year. Choosing Taxes Zone, Barishal populated its circle choices. With refund 100 and claim 150, the form cleared the claim and displayed an alert that it must not exceed the available amount; claim 100 remained entered. No save was attempted and reload removed the unsaved row.
- Carry-forward u/s 163 displayed Pending and Claim, with a no-data message; Claim was not activated. Environmental Surcharge displayed a message that no surcharge was payable and directed the user to set it in Tax Payment.
- Dividend [section 117] exposed Sync From Income and claim table fields for depositing party, document type, reference/date, document amount and claimed amount. Sanchayapatra showed scheme, registration, issue date, value, TDS Claim and status. Import u/s 120 showed BIN, office code, bill of entry/date, receipt/date, invoice/assessable values, total duties and TDS claimed. Their inspected tables had no rows; no sync, search or save was performed.
- Other TDS Add exposed a purpose selector covering many statutory sections, depositing authority, Challan/Certificate, reference/date, document amount and claimed amount. This is a separate ledger claim flow; the claim and sync lifecycle and mapping to individual source forms still need controlled saved examples. The unsaved row was discarded by reload.

These are route, field and limited validation observations. They do not close verification status, source-to-claim mapping, duplication checks, payment allocation, integrations, or persisted credit calculations. The full-system audit remains open.

## Nested-note editor and isolated-workspace attempt — 26 December 2026

Manage Business showed the existing test Trading business. An attempt to add a separately named synthetic Trading business left the Add Business dialog open; after cancelling and reopening Manage Business, only the existing business was listed. No success or new isolated workspace was confirmed; the cause was not established and the create action was not repeated. This is a staging observation, not a diagnosis of why creation failed.

In the existing Notes view, opening the Right of Use Assets note showed a Rented Apartment row linked to note 2.1. Its parent values were disabled. Opening 2.1 showed breadcrumb navigation, a prefixed note number, and a Rent Fee row with current/comparative inputs. Opening that row's calculation control displayed a further note editor with breadcrumb Right of Use Assets > Rented Apartment > Rent Fee, a 2.1. number prefix, note name, description, calculation toggle, and Save & Close / Save Draft. Turning the calculation toggle on exposed an initially empty current/comparative breakdown table and Add control; Add opened a searchable Select Particulars dialog with Add Custom Field. Both dialogs were closed without creating a field or saving. This demonstrates navigation to a further nested editor and its immediate controls; it does not demonstrate a saved third-level note, mandatory validation, roll-up, deletion safety or reopen behavior.

## Rent declaration branch and calculation observations — 26 December 2026

On the corporate staging return, Property Type offered House Property and Other Property; selecting one then activating the check button opened its form. All values below were synthetic, unsaved and discarded by reload.

The House form has property address, city-corporation Yes/No, personal-use area, residential/commercial areas, rental periods, annual rent, rent received, tenant charges, vacancy allowance, total rent, service-charge and ownership choices, deductions, special rental income and property income. A trial used personal/residential/commercial areas 50/100/200, rental periods 10/10 months, annual rent 1,200/2,400, received 1,000/2,000 and charges 100/200. The screen showed total area 350; vacancy 200/400; total rent 1,100/2,200; net total 3,300; repair/collection deduction 935; and property income 2,365 with other deduction fields blank. Adding insurance 100 and interest 200 gave total deductions 1,235, allowable deduction 1,149 and property income 2,151. The reason for the difference between total and allowable deduction was not isolated; do not infer the formula from this single example.

With only-owner set to No, the form exposed an ownership percentage and Add Owner, which added a text input. At 50% ownership, the same net rent and allowable deduction showed property income 1,076 (the displayed rounded half of 2,151); the special rental income field remained separately displayed as 150. Service Charge Yes did not expose a new field in the immediately observed form. The complete shared-ownership, rounding, deduction cap and tax effects remain open.

Other Property offered Land, Factory/Building with Plant & Machineries, Business Premises, Furniture fixtures and fittings, Machineries, Personal vehicle, and Any other capital assets. The first three exposed total/rented area in square feet; the latter four exposed Property Description. The form also included rent, special rental income, ownership and deductions. For a 10-month synthetic case with annual rent 1,200, rent received 1,000, tenant charges 100 and insurance 100, it displayed vacancy 200, total rent 1,100, total deduction 100, allowable deduction 83 and property income 1,017. This is one example; allocation, validation and exact rounding need additional trials. None of these observations proves saved state or source-tax credit propagation.

## Saved three-level note and report propagation — 26 December 2026

The user authorized staging saves. In the existing staging test business, I created a clearly labeled synthetic note **90 Audit Synthetic Note**, with description “Synthetic audit record,” and confirmed it remained after reload. The separate synthetic business attempt described earlier was not confirmed, so this test used the existing test business. The synthetic note and custom particulars remain there for review.

1. With calculation enabled, I added a Basis of measurement row with synthetic current/comparative values 100/200, saved and reloaded. The note rendered 100/200 after reload.
2. From that row's calculation control, I created note **90.1 Audit Synthetic Child** with a custom **Audit Synthetic Detail** row at 30/40. Save & Close replaced the parent row's 100/200 with the child totals 30/40 and linked it to 90.1. Reload preserved the parent and child values and note reference.
3. From the child's row calculation control, I created **90.1.1 Audit Synthetic Level 3**, with a custom **Audit Synthetic Leaf** at 7/9. Save & Close propagated 7/9 through the child and parent. Reload preserved all three notes, references and totals.
4. The Auditor's report view contained all three synthetic note titles and the leaf label. This is evidence of presence in the report view; detailed print output was not tested.

The parent row that receives a child calculation was disabled in the previously observed note editor. This controlled case confirms one three-level create/save/reload and positive-value roll-up path. Negative values, multiple rows, duplicate mapping, unlink/delete/recovery, edits after creation, statement-to-note ownership, report totals and print remain open. The synthetic business and note findings supersede only the earlier statement that no saved third-level note had been tested; they do not establish full notes acceptance.

### Saved nested edit and sign propagation

I reopened the synthetic 90 → 90.1 → 90.1.1 chain, changed the leaf's current amount from 7 to 17 and toggled the comparative 9 to negative, then saved the third-level editor. After reload, all three note levels displayed current 17 and comparative (9), and the Auditor's report view showed the leaf row with the same signed values. Both intermediate linked-row amount inputs were disabled in the editor. This adds one persisted edit and negative-value propagation case; multiple child rows, unlink/delete, duplicate mappings, and financial-statement linkage remain open. The synthetic note chain and custom particulars remain in the staging test business.

## Additional business-category observations — 26 December 2026

Commercial Motor Vehicle (TDS u/s 138) exposed the common business identity/district and turnover, cost, gross profit, repeatable expenses, net profit and TDS fields. Business Exempted from Turnover Tax exposed Commission, Delivery Order, Money Exchange, consolidated Commission/DO/Money Exchange, and gold/silver/jewelry sale/purchase business types, plus the common income/expense form. Manufacturing of Tobacco Products and Carbonated/Sweetened Beverage exposed that common form. Certain Sources of Agro-Business offered Dairy Food Production, Frog Production, pelleted poultry feed, pelleted shrimp/fish feed, poultry/shrimp/fish hatchery, seed marketing and sericulture.

Production of Tea or Rubber offered Tea, Rubber, or both and an Import from Agriculture action, with total sale proceeds, sale proceeds considered for business and business income. Import was not activated. Business Income from Royalty/Intangibles had rows for income type (Royalty, License Fee, Fees for Technical Services, Intangible Assets, Cash Subsidy), payment authority/date, gross amount, related expenses and TDS, plus net income and total TDS. Reduced-rate business income added SRO reference/year/particulars, exempt income, taxable income and tax applicable to the common form. Special Business Income exposed Sale of Capital Asset, Insurance/Salvage/Compensation, Other Income/Adjustment u/s 46, and source-tax failure u/s 56. These are visible field/type observations only; individual subtype calculations, import, validation, tax effects and persistence remain open.

**User clarification:** Both journeys are available within the same staging account: Regular eReturn is the individual return, and Audited Accounts is the corporate return. Continue both from their respective entry points; do not assume a separate account is required. The current observed assessment and available screens may still be conditional on the account or selections, which should be recorded where encountered.

## Donation flow observations — 26 December 2026

In Regular eReturn, Donation (6th Schedule) displayed a repeatable table with category, fund/foundation/institute, assessee bank and account, receipt number/date, receiver bank and account, donation amount, and total. In this corporate staging assessment, the category picker listed Fund under PMEAT Act 2012, Girls' school/college, Technical and vocational training institute, As-Sunnah Foundation and national-level institute engaged in R&D. The bank choices included listed banks and bKash, Rocket, Nagad and Upay.

On an empty row, Add showed Required for all nine category, institution, bank/account, receipt and amount cells. Selecting As-Sunnah Foundation populated the institution name and made that field read-only. Selecting Girls' school/college cleared the field and made it editable. Six-digit synthetic bank-account values produced “Invalid account number”; 13-digit synthetic values accepted in the example sufficiently to add another row. This does not establish the complete accepted account-number format.

With a first completed synthetic row of 100 and an incomplete second row of 200, the displayed total was 300. Add created a second row after the first row's fields were completed; the empty second row showed required messages. No donation was saved. Reload discarded both synthetic rows. Eligibility, tax rebate/deduction effect, caps, category-dependent legal rules, complete bank validation, save/reopen and downstream return propagation remain open.

## Company return preview, other sources and exemptions — 26 December 2026

### Return preview reconciliation and language

From Tax & Payment, Return View opened `#/user-panel/post-sub-return-view`, a company IT-11GHA (2023) preview. It presented English and Bangla controls, Print and Back. Switching to Bangla changed the visible return form to Bengali, including section labels and numerals; a complete translation comparison and printed output were not tested. Back returned to Tax & Payment. The preview included company identification and assessment information, income and tax computation, payment particulars, tax-benefit tables, bank/director/associated-concern sections, financial-statement summary, document list and verification text. This is a preview observation; no return was submitted.

**Reconciliation finding:** On the existing saved staging data, the seven income rows in the English preview displayed zero for the first five heads, plus separate Other Sources and Foreign Income amounts. Their visible sum was lower than the preview's Total income. In Tax & Payment, a separate saved Voluntary Disclosure of Income amount exactly explained the difference: Other Sources + Foreign Income + Voluntary Disclosure matched Net Total Income. The preview did not display a separate voluntary-disclosure row among those seven income lines. This is a reproducible presentation/reconciliation discrepancy in the observed saved state, not evidence that the tax calculation is incorrect or that a legal form should be changed without further validation. Check whether an approved schedule or other presentation is intended and how each disclosure head should be mapped into the form. The preview's visible labels state tax after rebate = 9 − 10; payable is the higher of tax after rebate, minimum tax and turnover tax; total payable = payable + delay/penalty/other amount; paid = aggregate source tax, advance tax, refund adjustment and tax paid with return. These are form labels, not independent proof that every system calculation follows them.

### Other Sources category fields

The current Income Type list offered Royalty, Payment from WPPF, License Fee, Fees for Technical Services, Income From Intangible Assets, Cash Subsidy, Lottery/Puzzle/Card Game/Online Game or Similar, Meeting Fee/Honorarium etc. (with TDS), Joint Venture (JV) Profit Share, Any Other Income and Income Subject to Reduced Tax Rate. Each was opened on screen; only the prior synthetic Royalty example establishes a limited calculation. Switching categories and adding a test row was unsaved and discarded by reload; existing saved data was preserved.

| Type | Fields visible in the opened branch |
| --- | --- |
| Royalty | Client name, agreement number, date, gross payment, related expenses, net income and tax deducted/collected at source. |
| Payment from WPPF | Company name, payment date, reference number, gross amount and tax deducted/collected at source. |
| License Fee | License name/details and type, date, gross received, related expense, net income and TDS. |
| Fees for Technical Services | Particulars, payment authority, date, gross received, related expense, net income and TDS. |
| Intangible Assets / Cash Subsidy / Meeting Fee | Particulars or amount details, payment authority, date, gross received, related expense, net income and tax deducted/collected at source. |
| Lottery etc. | Type of winning, payment authority, reference number, gross winning and tax deducted/collected at source. |
| JV Profit Share | JV name and TIN, total JV profit after tax, allocation date, profit-share amount and total. Existing staging data was viewed without modification. |
| Any Other Income | Particulars, payment authority, date, gross received, related expense and net income. |
| Reduced-rate income | Particulars, payment authority, reference, date, gross received, related expenses, net income, SRO number/year/particulars, exempt income, taxable income and applicable tax. |

During category switching, the reduced-rate form displayed a nonzero net-income value while its gross and expense fields were blank; this followed viewing existing saved JV data. This observation is limited to that in-memory transition, and the source, persistence and reproducibility of the displayed value have not been isolated. Treat as a potential stale-value issue for controlled retesting, not a confirmed saved-data defect. Validation, multi-row totals, saved category independence and ledger credit remain unverified for these branches.

### Foreign income and voluntary disclosure

Foreign Income displayed Add More F.I., gross foreign income, source of income, country of origin, employer/company, foreign tax paid and foreign income. The country picker included a long list; observing the options does not establish a country-specific tax treaty or relief calculation. The existing staging entry was only viewed. The amount of foreign tax relief and the rules linking foreign tax paid to the Tax & Payment rebate remain unverified.

Voluntary Disclosure displayed repeatable income head, particulars, assessment year of earning and net income, plus Total Net Income and a declaration checkbox about lawful sources and specified proceedings. The available head choices were Employment, Financial Assets, Rent, Agriculture, Business or Profession, Capital Gain and Other Sources. The existing entry and checked declaration were viewed without modification. Save validation, declaration-checkbox gating, multiple-row sum and downstream classification remain open. The preview reconciliation above uses the existing saved data, not a new submitted return.

### Tax-exempt income: visible branch inventory

The top-level selector offered Foreign Remittance; Software and IT Business; Income from Tax Exempted Bond or Securities; Welfare Allowance from Government/Muktijhoddha Kallyan Trust; Rewards from Government; Income from Old Home; Income from Prize; Income from Pension; Universal Pension Scheme; Other Exemption under 6th Schedule Part 1; and Exemption by SRO. Each branch was selected and visually inspected; switching selections was not saved and reload discarded the temporary state.

| Branch | Visible fields and conditional choices |
| --- | --- |
| Foreign Remittance | Total remitted amount, country of earning, source, employer, mode (Banking Channel or Foreign Currency Declaration at Customs Point), exempt income. |
| Software and IT Business | Business type, name/address, sales/turnover/receipts, gross profit, expenses, net profit, maintain-books Yes/No, balance sheet summary: cash/bank, inventories, fixed and other assets, total assets, opening capital, net profit, withdrawals, closing capital, liabilities, total capital and liabilities. The visible business-type list includes AI, blockchain, call centre, content, cybersecurity, animation, data, digital graphics, document conversion, e-books/e-learning, freelancing, GIS, IT maintenance, mobile apps, robotic outsourcing, SaaS, software development/customization/testing and web services. |
| Exempt Bond/Securities | Add and Import From NSD; scheme, registration, issue date, value, gross interest, encashed and totals. Schemes shown: US Doller Investment Bond, US Doller Premium Bond, Wage Earner Development Bond (labels as displayed). Import was not run. |
| Welfare / government reward | Particulars, organization, reference number/date and amount; the reward variant labels these as reward reference/amount. |
| Old Home | Particulars, receipt reference/date, income, related expense and tax-exempt income. |
| Prize | Prize name, reference/date, net income; visible options Nobel, Ramon Magsaysay, Booker, Pulitzer, Simon Bolivar, Academy, Grammy, Emmy, Golden Globe and Cannes Film Festival awards. |
| Pension | Employer, employee ID if any, total received. |
| Universal Pension | Scheme Probash, Progoti, Surakkha or Samata; pension ID, gross interest, related expense and net income. |
| Exemption by SRO | SRO number, year, description, receipt reference/date, income, related expense and exempt income. |

Other Exemption under 6th Schedule Part 1 offered paragraphs 1, 2, 3, 6, 7, 8, 15, 16, 19, 33 and Any Other. Paragraphs 1 and 2 exposed organization name, reference/date, income, expense and exempt income; 15 exposed firm name/TIN, date and the same amounts; 16 exposed HUF name/TIN, date and amounts. Paragraphs 3, 6, 7, 8, 19 and 33 exposed particulars, receipt reference/date, income, expense and exempt income; paragraph 7 additionally warned against duplicate input if already included under Salaries. Any Other added an Income field to that common set. Exact validation, deduction equations, eligibility, aggregation, save/reopen and interactions with declaration heads remain to be tested.

### Status after this checkpoint

The individual Regular eReturn and corporate Audited Accounts are both in the same staging account, per the user's clarification. The observed company assessment shows company-specific return output; the full space of account/assessment-dependent individual screens is not established by that observation alone. The audit is **not complete**: untested conditions, categories and calculation boundaries remain, including individual-specific screens as available through this account; saved source-to-ledger reconciliation and credits; tax rates and legal cross-checks; return submission/recovery; corporate statement-to-notes links and complete report outcomes. The three labeled synthetic notes and custom particulars documented above remain saved in the existing staging test business. No final filing or payment was performed. The separate workbook predates this checkpoint; this document is the updated authoritative audit record.

## Assessment change warnings and income-year controls — 26 December 2026

In the existing company assessment, the six regular income-head checkboxes and the foreign-income and voluntary-disclosure checkboxes were initially selected. These observations describe immediate UI behavior on the current account; no destructive confirmation was accepted and the assessment was reloaded to restore the saved state.

- Changing “Any taxable income in the income year?” from Yes to No opened a warning stating that all income sections would be disabled and donation data permanently deleted. While the warning was open, the previously selected head checkboxes appeared checked but disabled, and the location, CSR rebate and donation questions were not shown. Selecting **No** in the warning, then reloading, restored the saved Yes selection, all eight checked/enabled income choices, location/CSR/donation questions and saved business type. Do not infer what a confirmed change deletes or how recovery works; it was deliberately not confirmed.
- Unchecking Capital Gains opened a warning that all CapitalGain income data would be removed, with Remove and Cancel actions. Cancel followed by reload restored the checked selection. No removal was confirmed. Other income-head removal warnings and saved-data recovery were not tested in this checkpoint.
- January–December displayed 01-01-2025 to 31-12-2025 in the 2026–2027 assessment. Choosing July–June displayed 01-07-2025 to 30-06-2026 with disabled date inputs. Choosing Custom made the date inputs editable and initially retained the July–June dates in this in-memory trial. Reload restored the saved January–December dates. No alternate period was saved, so period validation and effects on calculations are unverified.
- The Business Type edit control exposed a selector whose top branches included Cigarette/Bidi/Chewing tobacco, Bank/Insurance/Finance, Mobile phone operator and Others. The saved Publicly traded Bank/Bima/Finance choice was verified again after reload. Branch-specific rates, selection persistence and interactions with IPO/bank-transfer conditions require controlled testing.

These warnings are a significant UX and data-preservation requirement for the redesign. The redesign must preserve the underlying confirmed behavior and clearly explain the consequences; this observation does not authorize deletion of existing staging data.

## International transactions statement — 26 December 2026

The Statement of International Transactions entry opened a separate statement with required preparer, designation, place and date; Instructions, Fill Demo Data, Print and Save; and PART-I / PART-II. The on-screen heading references section 107EE of the Income Tax Ordinance, 1984 and rule 75A of the Income Tax Rules, 1984. This records the interface text only; its current legal applicability has not been verified.

PART-I divides transactions into tangible property; rent/royalties/intangible property; services; financial transactions; and other international revenue transactions. Each visible table has expense and revenue amount (in thousand taka), transfer-pricing method code and percentage, plus a PART-I total. The tangible section includes stock/raw materials and an other row. Rent/intangibles includes rent, royalties, license/franchise fees and intangible property or rights. Services include treasury, management/administrative, sales/marketing, R&D, software/ICT, technical/engineering, commissions, logistics, asset management and other services. Financial transactions include interest, sale of financial assets, lease payments, securities lending, insurance/reinsurance, guarantees and other financial services. Add/remove controls are present for applicable custom rows. The statement's method legend lists comparable uncontrolled price (1), cost plus (2), resale price (3), profit split (4), transactional net margin method (5) and other (6). Selection behavior, percentage semantics, validation, totals and save were not tested.

PART-II presents opening balance, increase, decrease and closing balance for interest-bearing and interest-free loans/advances/investments and current accounts. A synthetic unsaved **Amounts owed by the assessee** example in the interest-bearing section used opening 1,000, increase 200 and decrease 50; the read-only closing field displayed 1,150. This supports opening + increase − decrease for that single case only. Reload cleared the example, verified by reopening PART-II; no Save or Print was performed. Other rows, negative/boundary cases, saved state, declaration validation, return attachment and downstream tax effects remain unverified.

## Saved source-tax reconciliation trials — 26 December 2026

These controlled trials used **synthetic staging data**, with the user's prior authorization to save in staging. They establish the observed examples below, not external payment verification, legal eligibility, or all ledger categories. No Pay Now or final return action was performed. The two clearly labeled test entries described here **remain saved in staging and affect the displayed return totals**; see cleanup note below.

### Bank/FI declaration → ledger → return

1. In the previously empty Bank/FI financial-assets branch, a synthetic row was saved with bank AB Bank PLC, account type Savings/SND/Others, branch `AUDIT TEST`, synthetic account `9999999999999`, gross interest 1,000, charges 150, TDS 100 and year-end balance 5,000. Save Draft and reload preserved the row. The declaration displayed net income 850 and total TDS 100.
2. Tax & Payment displayed financial-asset income 850 and added 850 to the existing net income. Gross tax on regular income increased by 255 compared with the previously captured state, consistent with a 30% incremental amount in this specific staging case; this single delta does not establish the applicable legal rate or general tax algorithm. Source Tax, Total Payment & Adjustments and the reduction of Net Payable each showed the synthetic 100. Tax payable also changed due to the income and the first-schedule penalty; do not attribute the entire payable delta to TDS alone.
3. Update Tax Payment Status opened the ledger. Bank/FI Interest/Profit displayed the saved bank/branch/account, gross 1,000 and TDS 100 without a separate visible claim action. Tax Payment Status displayed Bank 100, Source Tax 100 and Total 100. This confirms displayed propagation in the test state; no bank or withholding-agent verification evidence was inspected.
4. Back in the declaration, TDS was changed to 60, saved and confirmed after reload. Net income remained 850. Tax & Payment showed Source Tax and Total Payment & Adjustments 60, with Net Payable increasing by 40 relative to the 100-credit state. Ledger Tax Payment Status also showed Source Tax/Total 60. This verifies one persisted edit and cross-screen update, not all possible categories or synchronization failures.

### Section 90 service claim → ledger → return

1. In Service Payment, Add exposed a synthetic row: depositing authority `AUDIT SYNTHETIC TEST`, Certificate, reference `AUDIT-TEST-ONLY`, date 01-12-2025 and document amount 100. With a claim of 150, clicking the row's Save action returned the alert “TDS claim cannot be greater than challan/certificate amount!” and left the row editable. This closes the earlier save-time limit question for this one path; immediate input had not rejected the value.
2. Changing the claim to 80 and saving returned “Tds claimed successfully.” Reload preserved the row. Ledger Tax Payment Status showed Bank 60 + Others 80 = Source Tax 140 and Total 140. Returning to eReturn showed Source Tax and Total Payment & Adjustments 140; Net Payable was 80 less than the bank-only 60-credit state. A deliberately synthetic certificate reference was accepted by this staging flow. The displayed success and status amount do **not** establish validation against a real certificate or withholding-agent system.
3. Editing that claim from 80 to 40, saving and reloading preserved 40. Ledger showed Bank 60 + Others 40 = Source Tax and Total 100. Returning to eReturn showed Source Tax and Total Payment & Adjustments 100, and Net Payable increased by 40 relative to the prior 140-credit state. While a new or edited service row was open, Sync From Income was disabled; it was enabled after saving. Sync itself was not activated in this trial, and no duplicate claim or source-to-service sync behavior was tested.

**Staging state for follow-up:** The synthetic Bank/FI row remains at TDS 60 and the labeled Section 90 synthetic certificate remains at claim 40, so the visible source-tax credit is 100 from these two test entries in the current staged return. These are test claims, not real tax payments. The earlier synthetic 90 → 90.1 → 90.1.1 note chain and custom particulars also remain in the existing test business. Do not use this staged return as a real filing or assume the synthetic entries represent verified tax. Confirm safe cleanup/recovery behavior before removing persisted data; no deletion has been performed in this checkpoint.

**Still open:** other source categories and AIT/refund reconciliation, duplicate prevention, service Sync From Income, external verification statuses and failure/retry, changes across assessment years, saved credit removal/recovery, precise tax-rate/penalty rules, and full individual/corporate journey acceptance. The trial does not make the full audit complete.

## Sync and corporate note-to-statement follow-up — 26 December 2026

### Service Sync From Income with an existing test claim

With the saved Section 90 synthetic claim at 40 and the bank test TDS at 60, clicking Sync From Income opened a Service Payment dialog showing the existing `AUDIT SYNTHETIC TEST` certificate row preselected, with document/reference/date and editable document amount. Saving the selected row displayed “Tds list claimed successfully.” Reload showed one service row at 40, and Tax Payment Status remained 100 (bank 60 + service/Other 40). This confirms that **this one sync/save did not visibly duplicate the existing selected row or alter the total**. It does not establish where the dialog sourced that row, whether a fresh declaration-only service row is imported, behavior with multiple/unselected rows, or duplicate protection across all identifiers and retries. This supersedes the earlier statement that sync was not activated for this test; the broader sync behavior remains open.

### Multiple detail rows through three note levels

The existing synthetic 90 → 90.1 → 90.1.1 note chain was edited in the existing staging test business. In the third-level note, the existing leaf had current 17 and comparative (9); a new custom particular `Audit Synthetic Leaf Two` was added with current 23 and comparative 14. The editor showed total 40 and 5. Save & Close and reload preserved the leaf rows and propagated 40 / 5 to the 90.1 child and 90 parent. The auditor's report view showed both detail lines and 40 / 5 total. This is a signed two-line example in both periods; other row counts, edits, nested links and removal/recovery remain open.

### Saved balance-sheet row → note → report linkage

The staging test business's existing **Intangible assets** balance-sheet row had zero values and no note before this trial. Its calculation control opened Add Notes and breakdowns. I created and saved a synthetic linked note **91 Audit Synthetic Statement Link**, with custom particular **Audit Synthetic Statement Basis** and values 31 current / 12 comparative. The Intangible assets row then showed note 91, disabled linked amount inputs and 31 / 12; Non Current Asset and Total Assets reflected those additions. Reload preserved the link and numbers even without a separate balance-sheet Save Draft in this trial.

Editing note 91's detail from current 31 to 45 and toggling comparative 12 to negative, then saving/reloading, displayed Intangible assets 45 / (12), updated the relevant balance-sheet totals, and the auditor's report view showed both `Intangible assets 91 45 (12)` and `Audit Synthetic Statement Basis 45 (12)`. This confirms one direct row-to-note, signed edit, saved reload and report-view path. It does not establish linking to an already existing independent note, unlink/delete behavior, every statement row, mapping to the income-tax return or the correctness of financial reporting rules.

**Current staging state:** the new synthetic note 91 and its custom basis remain linked to the test business's previously zero Intangible assets row, which now shows 45 / (12). The synthetic 90 note hierarchy includes the additional `Audit Synthetic Leaf Two` row; its totals are 40 / 5. The synthetic bank declaration and Section 90 claim described in the immediately preceding checkpoint also remain, and together produce source-tax credit 100 in the staged return. These are test entries and affect staged return/report totals; they are not real financial data or verified payments. No deletion, final filing, payment, print, or release was performed.

## Meeting-fee source-to-ledger attempt — 26 December 2026

To test a declaration-origin service deduction without replacing the saved JV category, I used Add Another Category under Income from Other Sources and selected Meeting Fee, Honorarium etc. (with TDS). The synthetic row `AUDIT SYNTHETIC MEETING` / `AUDIT SYNTHETIC AUTHORITY`, gross 1,000, expense 200, TDS 75 displayed net income 800 and total TDS 75. I attempted Save Draft with a typed 01-12-2025 date and reloaded: the additional Meeting Fee category did not appear, while the existing JV category remained. A second attempt with the same values and a date selected in the calendar (01-06-2026) also did not leave the Meeting Fee category visible after Save Draft and reload. One Save & Continue attempt encountered a temporary browser permission-review timeout; on retry the screen remained on the same form without visible confirmation, and reload again showed only the existing JV category. The Tax & Payment screen afterward still showed the existing Other Sources value and Source Tax 100 (the bank 60 and manual service claim 40 described above), with no increase corresponding to the unsaved meeting-fee row.

This is a **bounded staging persistence observation**, not yet a diagnosed defect: there was no visible required-field error in the captured form and the cause, timing, possible hidden validation or server behavior are unknown. The date-picker trial's date is not evidence of legal eligibility for the selected income year. Because no meeting-fee row was confirmed saved, declaration-origin Service Payment Sync and its mapping to the ledger could not be verified. The synthetic meeting-fee values are not shown after the final reload; the already saved synthetic bank/service claims and corporate notes described in prior checkpoints remain.

## Changes in equity: controlled unsaved arithmetic — 26 December 2026

In the staging test business, Changes in Equity showed five selected columns: Dividend equalisation reserve, Foreign currency translation reserve, Paid up capital, Reserve for start up fund and Reserve of securities, plus Total Equity. Each of the current and previous financial years contained Opening balance, Adjustment during the year and Addition during the year, with per-cell sign buttons, a read-only row total and calculated column/grand totals. Manage Fields and Manage Columns were present; selection/reordering behavior was not tested here.

In an unsaved current-year example, opening balances 100 and 200 across the first two columns produced row total 300. Adjustment values (10) and 20 produced row total 10; additions 5 and 30 produced 35. The corresponding column totals were 95 and 250 and the grand total was 345. In the separate previous-year section, opening 40 and addition 20 produced first-column and grand totals 60. In this immediate in-memory trial the current-year opening value stayed 100 after the previous-year total became 60; no automatic roll-forward was observed. That is not proof of a defect or of saved-year behavior. Reload restored the prior zero current-year values, confirming this example was not saved. Cross-statement reconciliation, saved persistence, other cells, changes in column/row selection and opening/closing roll-forward remain unverified.

## House-rent allocation: additional controlled examples — 26 December 2026

These examples were entered in an unsaved House Property form and discarded by reload. They extend the earlier rent observations; they are UI behavior, not a legal determination. In all examples except where changed, annual residential/commercial rents were 1,200 / 2,400, received rents 1,000 / 2,000, tenant-paid charges 100 / 200, rented areas 100 / 200, personal area 50, and insurance / interest 100 / 200.

| Trial | Observed result |
| --- | --- |
| Both rental periods 10 months, personal area 50 | Total area 350; total rent 3,300; repair 935; total deduction 1,235; allowable deduction 1,149; property income 2,151. |
| Change only personal area to 0 | Total area 300; repair remains 935; total deduction 1,235; allowable deduction 1,185; property income 2,115. |
| Personal area 0 and both periods 12 months | Vacancy 0 / 0; total rent 3,900; repair 1,105; total and allowable deduction 1,405; property income 2,495. |
| Personal area 50, residential 10 months and commercial 12 months | Vacancy 200 / 0; total rent 1,100 / 2,600 = 3,700; repair 1,055; total deduction 1,355; allowable deduction 1,298; property income 2,402. Changing city-corporation Yes to No made no immediate difference to these displayed values in this case. |
| Residential 10 months, commercial 6 months, areas 100 / 200, personal 50 | With commercial rent received 2,000, vacancy displayed 400 and commercial total rent 2,200; repair 935, allowable deduction 1,092 and property income 2,208. |
| Same 10 / 6-month case plus municipal 120, pre-rental interest 120 and other deduction 120 | Total deduction 1,595; allowable deduction 1,281; property income 2,019. |
| Same case but residential area 200 (commercial 200, personal 50) | Total area 450, repair 935, total deduction 1,595, allowable deduction 1,326, property income 1,974. |
| Same final areas and months, commercial rent received reduced to 500 | Commercial vacancy 1,200 and total rent 1,400; total rent 2,500, repair 695, allowable deduction 1,086 and property income 1,414. |

**Candidate explanation consistent with these examples, requiring further tests:** displayed repair allowance equals 25% of residential total rent plus 30% of commercial total rent. Non-repair deduction inputs in these examples appear prorated by `(residential area × residential months + commercial area × commercial months) / (total property area × 12)`, then added to the repair allowance, with whole-taka output rounding. This reproduces the tested 1,149; 1,185; 1,298; 1,092; 1,281; and 1,326 values. For the observed 6-month commercial examples, vacancy was 400 when annual minus received was 400, and 1,200 when annual minus received exceeded the six-month proportion of annual rent. A candidate is the lesser of unpaid annual rent and the annual-rent fraction for vacant months, but negative inputs, zero area, rounding, other branches and the exact implementation have not been established. Do not encode these as universally verified rules or legal advice without boundary and source validation.

## Other-income comparison and additional ledger behavior — 26 December 2026

### Additional-category persistence comparison

With the existing saved JV Profit Share still present, I repeated Add Another Category → Meeting Fee, Honorarium etc. (with TDS), using the labeled synthetic particulars and authority, a calendar-selected date, gross 1,000, expense 200 and TDS 75. The screen showed net 800 and TDS 75. Add created an empty second row, indicating the first row passed that immediate action; the empty unsaved second row was removed. Save Draft followed by reload again showed only the original JV category. No visible field validation message or success confirmation was observed. A console error was present but did not expose a useful diagnosis. Existing JV remained visible after reload.

For comparison, I added a second category Royalty with synthetic client and agreement labels, calendar-selected date, gross 1,000, expense 200 and TDS 75. Save Draft followed by reload likewise showed only the existing JV category. Thus the observed loss may concern adding a second Other Sources category rather than only the meeting-fee branch, but it is **not yet diagnosed**: first-category behavior, backend response, save timing and other account states have not been isolated. Neither synthetic second category remained visible after reload. No staging application source or backend fix was made. The source-to-service-ledger sync from a newly saved income declaration remains unverified.

### Commercial vehicle and salary ledger

Commercial Vehicle requires a Unique Key (Transaction No.) to enable Search initially and has Reset; TDS Details columns are registration number, unique key, chassis number and TDS claim. A synthetic nonexistent key `AUDIT-TEST-ONLY` enabled Search and returned “No BRTA Payment Information Found.” Reset cleared the key, but Search remained enabled; clicking Search with the empty key left a loading overlay during subsequent observation, preventing navigation until reload. Reload restored the initial empty input and disabled Search. This is a bounded staging recovery/validation observation; timeout length, backend cause and valid-key/claim behavior are not established. No vehicle claim was saved.

The Salary (iBAS++) TDS page returned “No TDS data found” and “No data found in iBAS++” for the current staging account. This confirms only the empty-data state, not a positive-data claim or reconciliation.

### Other TDS purpose and validation

The Other TDS Add row shows Purpose, Depositing Authority, payment-document type (Challan or Certificate), reference, date, document amount and claimed amount. Add was disabled while the new row was open. Switching from Challan to Certificate changed the reference input placeholder from “Enter Challan No.” to “Enter Reference No.” The purpose selector exposed Acquisition of Property 111; Actor/Producer 93; Advertising 92; Bangladesh Bank Bill 107; Brick Manufacturing 130; C&F Agent 122; Cellular Phone Revenue 98; Cigarette Manufacture 129 and AIT 152; Commission/Discount/Fee 94; Contractor 89; Convention Hall 110; Excess Life Insurance Premium 99; Export Cash Subsidy 112; Export Certain Items 123; Foreign Agency Commission 116; Freight Forward Commission 113; General Insurance Surveyor 101; House Property 109; ICX/IGW 108; Inland Ship 139; Insurance Commission 100; Interest of Resident 104; LC Commission 96; Local LC 97; Lottery 118; Manpower Export 121; Stock Exchange Member 137; MP Remuneration 87; Non-resident Income 119; Profit on Securities 106; Property Lease 128; Public Auction 133; Real Estate 126; Rental Power 114; Royalties 91; Service to Foreign Person 124; Unlisted Share Transfer 134; Shipping 132; Signing Money 115; Sponsor Share Transfer 135; Stamp/Court Fee Commission 127; Stock Exchange Share 136; Trade License Renewal 131; Property Transfer 125; Travel Agent 95; and WPPF 88. These are displayed options, not a statutory or eligibility cross-check.

For a synthetic Royalty/Certificate row with document amount 100 and claim 150, Save returned “TDS claim cannot be greater than challan/certificate amount!” Reload discarded the unsaved row and showed No Data Found / count 0 in Other TDS. No positive Other TDS claim was saved; previously saved test bank and Section 90 claims remain as documented above.

## Challan validation and supplied meeting-fee screenshot — 26 December 2026

### AIT / tax-paid negative validation

In AIT under section 154, clicking Save with a blank Challan No. displayed “Challan No. is required!” Entering the deliberately synthetic `AUDIT-TEST-ONLY` and clicking Save returned “Invalid Challan No!”; the table remained No Data Found. Regular Tax under section 173 showed the same required message for blank input and “Invalid Challan No!” for the same synthetic value, with no displayed entry. These are negative checks only. Valid challan lookup, ownership, verification, duplicate prevention, saved edit/delete and downstream credit are not established.

### Supplied screenshots: other-income sequence

Rechecked the supplied `Ereturn all SS.pdf` pages 186–198 visually, with a detailed view of page 193. Page 193 depicts an individual-return Other Sources page with multiple category chips present simultaneously and the Meeting Fee/Honorarium category selected. It shows two editable rows with Particulars, Payment Authority, Date, Gross Amount Received, Related Expense, calculated Net Income and Tax Deducted/Collected at Source, followed by net-income and TDS totals, Add, Save Draft and Save & Continue. One displayed sample row has gross 500, expense 500, net income 0 and TDS 500. This corroborates visible field structure and that zero net income can coexist with a displayed source deduction in that screenshot; it does not prove the screenshot row was saved, accepted for credit, or externally verified. Pages 186–198 show the wider Other Sources selector and category screens. They provide historical screen evidence to compare against staging, including multiple category chips; they cannot establish whether the current second-category draft persists. The screenshot's individual-return navigation also includes Employment, Firm, AoP, Spouse/Minor, Rebate, Expenditure and Assets & Liabilities, whereas the current company staging assessment exposes a different subset. This is a difference in observed views, not proof of the underlying reason or a claim that the user's account arrangement requires a separate login.

### Staging access at this checkpoint

An attempted navigation to the refund-adjustment page was rejected by automatic browser approval review with the stated reason that the workspace was out of credits. The action was not executed; no refund row was added. Independent screenshot comparison and this document update proceeded. Further live checks requiring the rejected browser access remain open and must not be treated as passed. The earlier labeled synthetic bank/service claims and synthetic corporate notes remain in staging as documented above.

## Correction and refund reconciliation checkpoint — 26 December 2026

### Correction: previously saved Royalty category

The earlier statement that neither synthetic second category remained visible after reload is **partly incorrect and is superseded for Royalty**. On returning to Other Sources in the current staging session, the existing JV category and a second category labeled **Royalties** were present; the Royalty selector option is singular. The synthetic `AUDIT SYNTHETIC ROYALTY` / `AUDIT-R1` row from the prior comparison was present with gross 1,000, expense 200, net 800 and TDS 75. The earlier automated check looked for a button named exactly `Royalty`, which failed to match the saved `Royalties` label; immediate rehydration timing may also have influenced the earlier observation, but was not independently established. This was an audit-check error, not proof of a Royalty persistence defect. The synthetic Royalty row **remains saved**. In Tax & Payment, Other Sources included the synthetic 800 in addition to the existing JV amount, while Source Tax remained 100 from the separately recorded bank and service test claims. This does not by itself prove how Royalty TDS is verified or whether a ledger sync is required.

### Meeting-fee retest

Added a separate Meeting Fee/Honorarium category with labeled synthetic particulars and authority, gross 1,000, expense 200, net 800 and TDS 75. One case used calendar date 01-06-2026; after Save Draft I explicitly waited until the disabled Save Draft control became enabled, then reloaded and allowed the categories to load. JV and Royalties were present, but no meeting-fee category button or its 800 addition to Other Sources appeared. A further case selected 01-12-2025 in the calendar, inside the displayed January–December income year, and Save Draft followed by reload again showed JV and Royalties without a meeting-fee category. No meaningful save error or success message was observed; console entries exposed only a generic error object, not a diagnosis. This is a repeatable bounded observation in this account; the cause and any server-side fix remain unverified. No application source was modified. Do not infer that all second categories fail.

### Refund adjustment: saved synthetic example

Staging access was available again for this part of the trial. A deliberately synthetic refund row was saved with prior assessment year 2025–2026, reference `AUDIT-REFUND-ONLY`, submission date 01-12-2025, Taxes Zone Barishal, Circle-01(Companies), refund amount 100 and adjustment claim 40. The page displayed “Tax Refund Saved Successfully,” and reload preserved the row with disabled display fields and edit/delete controls. Tax Payment Status showed Source Tax 100, Adjustment of Tax Refund 40 and Total 140. This demonstrates save/reload and ledger aggregation in this test only; the synthetic reference is not evidence of an actual refund or external verification. The refund row **remains saved** in staging and changes the ledger total. Navigation back to eReturn was attempted, but the browser connection timed out repeatedly before the return summary could be read; therefore the return-side refund adjustment and Net Payable update are **unverified**.

### Additional diagnostic and current staging caution

A browser diagnostic log for the earlier empty Commercial Vehicle search recorded a TypeError reading `trim` from null in `findCarPayment`. This is consistent with, but does not independently establish the full root cause of, the observed post-Reset empty search/loading behavior. Do not mark the issue fixed.

The last confirmed staging state includes the labeled synthetic bank declaration (TDS 60), synthetic Section 90 service claim (40), synthetic Royalty income (net 800 / TDS 75), and synthetic refund adjustment (claim 40), as well as the previously recorded synthetic 90-series corporate notes and note 91 linked to the test business's Intangible assets row. The confirmed ledger status before the connection timeout was 140 total (100 source tax + 40 refund). These values are test data, not real tax payments/refunds. No final filing, payment, deletion or live-system code change was performed. Full audit and meeting-fee resolution remain open.

## Refund return reconciliation and date-edit defect — 26 December 2026

The connected staging ledger was available again. At the start of this controlled continuation, Tax Payment Status showed the previously saved synthetic Source Tax 100 and refund adjustment 40, total 140. Go to eReturn displayed Source Tax 100, Adjustment of Tax Refund 40 and Total Payment & Adjustments 140; Net Payable reflected the 140 credit. This closes the earlier missing return-side read for this one synthetic refund example; it does not establish a real refund's eligibility or external verification.

The synthetic `AUDIT-REFUND-ONLY` row was edited from adjustment 40 to 20 with refund amount 100. Save reported success, and reload preserved claim 20. Ledger status displayed Source Tax 100 + Adjustment of Tax Refund 20 = Total 120. Returning to eReturn displayed the same Source Tax 100, refund 20 and Total Payment & Adjustments 120; Net Payable was 20 higher than with the 40 adjustment in the otherwise observed same return state. This is a bounded persisted edit and cross-screen arithmetic check.

**Refund date defect:** The synthetic row was originally entered as `01-12-2025`. After editing the claim and saving/reloading, the date displayed `12-01-2025`. I then opened Edit with the latter value and saved without changing the date; reload displayed `01-12-2025`. A later controlled Edit opened with `01-12-2025`; Save returned “Tax Refund Saved Successfully,” and reload displayed `12-01-2025`. The day and month swapped in these observations. This is a reproducible data-integrity risk in the tested staging path, not a diagnosed root cause or confirmed correction. No non-test row was edited. The synthetic refund remains saved at adjustment 20 with the last displayed date `12-01-2025`. The synthetic bank/source claim total remains 100, so the last verified ledger and return payment/adjustment total is 120. Existing synthetic Royalty and audited-account note records remain as recorded above. No final filing or payment was made.

## Royalty ledger claim and meeting-fee continuation — 26 December 2026

### Meeting-fee Save & Continue

On the existing staging return with JV and the synthetic Royalties category present, a separate synthetic Meeting Fee/Honorarium row was entered with calendar-selected 01-12-2025, gross 1,000, related expense 200, net 800 and TDS 75. Clicking Save & Continue left the screen on the same form with no visible validation or success message. A DOM inspection showed the three rendered forms as valid and no `.ng-invalid` elements; a generic console error object was logged without an actionable response. Reload showed only the existing JV and Royalties category buttons, and not Meeting Fee. This reinforces the bounded meeting-fee persistence/continuation issue; it does not identify the backend cause. No staging code was fixed and no meeting-fee-to-ledger mapping can be claimed from this run.

### Royalty source to manual Other TDS claim

The saved synthetic Royalty income row had net 800 and TDS 75. Before a separate claim, Other Sources included the 800 but the return Source Tax was 100, attributable to the prior synthetic bank 60 and service 40 cases. In ledger Other TDS Entry, I created a clearly labeled synthetic Certificate claim: purpose Royalties [Section-91], depositing authority `AUDIT SYNTHETIC ROYALTY`, reference `AUDIT-ROYALTY-CERT`, date 01-12-2025, document amount 75 and claimed amount 75. Save displayed “Tds claimed successfully”; reload preserved one row, total claimed 75 and count 1.

Tax Payment Status then displayed Bank 60 + Others 115 (existing service 40 + new Other TDS 75) = Source Tax 175; with the synthetic refund adjustment 20, Total was 195. Go to eReturn displayed Source Tax 175, refund adjustment 20 and Total Payment & Adjustments 195; Net Payable was 75 lower than the otherwise observed 120-credit state. This establishes a manual claim and cross-screen aggregation for this one synthetic example; it does **not** prove external certificate verification, automatic source identity mapping, all duplicate scenarios, or legal eligibility. The Other TDS page did not show a Sync From Income control in this observed path; do not infer absence from other paths or future versions.

**Staging state:** The synthetic royalty certificate claim 75 remains saved in addition to the earlier synthetic bank TDS 60, service claim 40 and refund adjustment 20; last verified Source Tax is 175 and Total Payment & Adjustments is 195. The synthetic royalty income and corporate notes also remain. These test records are not real verified payments or refunds. No return was filed and no payment was made.

## Certificate duplicate checks — 26 December 2026

In Other TDS, attempting to add an exact duplicate of the saved synthetic Royalty certificate — same purpose, authority, certificate reference, date, document amount and claim — produced the message “Certificate already claimed!” After reloading, the page showed the original single row and claimed total 75. This verifies rejection of that one identical duplicate, not all combinations or matching rules.

A further attempt used the same synthetic certificate reference, authority, date and amounts but changed the purpose to Contractor Payment [Section-89]. The attempted row remained editable and was not counted; its validation response was not captured. After navigating away and reopening Other TDS, only the original Royalty row appeared (count 1, total 75). The ledger status remained Source Tax 175 plus refund adjustment 20, total 195. **Cross-purpose duplicate validation remains unverified:** the outcome does not establish why that attempted row was not saved or the complete matching rules.

### Current open items and resume point

- Meeting Fee/Honorarium draft and Save & Continue persistence failure remains reproducible in this test account, with no identified cause or fix. Verify the actual request/response and authorized staging source if made available; repeat the declaration-to-ledger sync only after the income entry is reliably saved.
- Refund adjustment date swaps day/month after the controlled edit/save/reload sequence. Root cause and fix remain unverified. The synthetic refund remains 20, last date displayed 12-01-2025.
- Commercial Vehicle Reset/empty search displayed a loader; a browser diagnostic recorded a null `trim` error. Determine the root cause and retest with permitted staging access and an authorized valid example.
- Positive valid external data paths (including iBAS++, BRTA, real challan/refund validation, carry-forward tax and externally verified certificate identity), remaining branches, boundary cases and all business rules are not fully verified. Screenshots establish visible states; they do not establish every hidden decision or calculation.
- Synthetic bank/source tax 60, service claim 40, royalty claim 75, refund adjustment 20, royalty income and corporate notes/statement test data remain saved in staging. The test amounts are not evidence of real credits. No final return submission or payment was made.

**Overall status: IN PROGRESS.** The recorded observations and screenshot inventory are substantial but do not demonstrate 100% field, dependency, formula or full-journey coverage. Maintain PASS/FAIL/UNVERIFIED distinctions and use this checkpoint rather than restarting completed tests.

### Carry-forward state recheck — 26 December 2026

The staging ledger's Adjustment of carry forward tax u/s 163 page displayed Pending, a Claim button, and the message “No claim has been made yet. Click Claim to fetch and save your carry forward tax refund.” On entry an alert displayed “no data found.” Claim was not clicked: the UI describes it as fetching and saving a carry-forward refund, rather than a read-only lookup. This confirms only the currently observed pending/no-data state. Positive-data claim, eligibility, calculation, save/reload and reconciliation remain unverified.

## Targeted meeting-fee and refund diagnostics — 26 December 2026

### Refund date: unambiguous-date edit test

On the existing synthetic `AUDIT-REFUND-ONLY` row (refund 100, adjustment 20), Edit and the calendar were used to select **13 December 2025**. The field displayed `13-12-2025`; Save reported “Tax Refund Saved Successfully,” and reload preserved `13-12-2025`. The ledger and return continued to show the previously recorded 175 source tax plus 20 refund = 195 total payment and adjustments. This supersedes the preceding checkpoint's last-displayed synthetic refund date; it does not correct the application.

On reopening Edit and pressing Save without modifying the date, the row stayed editable and the screen subsequently showed a loading overlay. Browser diagnostics recorded `NG02100`, with a stack through `transform`, `saveAdjustment` and `saveRow`. Reload recovered the form and the persisted date was still `13-12-2025`. In a second attempt, reopening Edit and reselecting the already-selected 13 December in the calendar before Save likewise produced `NG02100`; reload recovered. The saved test row remains `13-12-2025`, adjustment 20. An unchanged save fails in this case, while the earlier ambiguous 01/12 case showed day-month swaps. The diagnostic points to a date transformation in the save path, but its exact input type, parser, server representation and underlying source-code root cause have not been inspected. Calendar reselection of the same date is **not** a verified workaround. No application code was changed.

### Meeting Fee/Honorarium: total and save state

In the same staging account, with saved JV and synthetic Royalties categories intact, added a synthetic meeting-fee category and entered labeled particulars and authority, date `13-12-2025`, gross 1,000, related expense 200, row net 800 and TDS 75. An initial Save Draft left the row on screen and the read-only total net-income control blank and marked `ng-invalid` / `is-invalid`. After adding and removing a newly-created empty unsaved row, the total displayed 800 and TDS 75; at one subsequent inspection the displayed read-only net total 800 still had `ng-invalid`. A normal gross edit to 1,100 recalculated the visible row and total to 900, with the read-only total still marked invalid at that instant. Following another Save Draft, a later inspection showed no invalid input; a generic `zt$2` console error was recorded. Reload restored the JV and Royalties category buttons but not Meeting Fee. No synthetic meeting-fee entry was confirmed persisted, and no source-ledger sync can be verified from it.

The transient invalid state on a calculated read-only total is a concrete diagnostic observation, but timing and causality are not established: it cannot be asserted as the sole cause of the failed save, particularly since no invalid input was visible at the later inspection. Check the form-control value/validation lifecycle, save request and error response in authorized application source or developer tooling, and verify the backend response before implementing a correction. Required acceptance: first and subsequent Other Sources categories save and reload; totals validate and match rows; Save & Continue navigates; declaration TDS handling and ledger reconciliation are evidenced; existing JV and Royalty records remain intact.

**Current status:** These defects are investigated further but **not fixed**, and full system coverage remains unverified. Synthetic bank, service, royalty, refund and audited-account test records described in prior sections remain. No final return or payment was submitted.

### Source access check — 26 December 2026

The connected GitHub repository search for `ereturn` returned `shihabTech05/Corporate-eReturn` and `shihab-tech04/eReturn-V2` in their respective connected accounts. Targeted default-branch searches for `saveAdjustment` and `anyOtherIncomeArray` returned no matches in those repositories. The supplied Corporate-eReturn material is the redesign/prototype project; these searches do not identify the deployed staging source or prove that such source does not exist elsewhere. Fixing and verifying the two staging defects requires locating the authoritative staging application/backend source and its authorized deployment route; separately, positive-data cases require appropriate staging fixtures. Do not mark a prototype-only change as a fix to the government staging application.

## Additional rent boundaries and prototype checkpoint — 26 December 2026

In staging, opened a new House Property form without saving it. Used residential annual rent and rent received 1,200, residential rental period 12 months, commercial figures 0, personal area 0 and insurance premium 120. When residential rented area was 0 (total area 0), the screen displayed total rent 1,200, repair 300, total deduction 420, allowable deduction 0 and property income 1,200. Changing only residential rented area to 100 made total area 100; it displayed allowable deduction 420 and property income 780. These are unsaved form observations, not proof that a zero-area declaration would pass validation or that a full legal formula has been established. The zero-area result is an exception to the prior candidate explanation and should be explicitly tested rather than dividing by zero or treating the candidate as a universal rule.

With the same 100-area case, changing insurance from 120 to 2,400 displayed total and allowable deduction 2,700 and property income **−1,500**, before validation/save. This confirms that the screen can display a negative amount in this bounded example; downstream treatment, filing validation and broader tax treatment remain unverified. The form's service-charge choice was switched from No to Yes but no resulting calculation was established. No Save was clicked during these rent trials. A subsequent reload attempt timed out, so the final visible page state was not confirmed.

The connected GitHub project main was observed at `2a1a5818d5dcc8749183635ff74557d3ec197340`, with `public/corporate-full-flow-prototype-rev09.html` present. This is an existing interactive prototype, not proof of complete field or calculation parity with staging. No source changes or production release were made in this checkpoint. The meeting-fee save and refund-date failures documented above remain unresolved; the authoritative staging application source has not been identified. Full-system 100% verification remains open.

## Prototype income-summary correction — 26 December 2026

The existing Rev09 prototype's `rEntryGross` subtracted related expenses even when a net amount had already been entered for Financial Assets or Other Sources. For the observed Royalty example gross 1,000 / expenses 200 / net 800, that produced 600 instead of 800 in the prototype summary. A targeted candidate change preserves an explicitly entered net amount, including zero, and retains the existing gross-minus-expense fallback when net is absent. This is a prototype correction only: it does not change or fix either staging application, and does not establish the tax computation or the treatment of unverified TDS claims.

Candidate PR: https://github.com/shihabTech05/Corporate-eReturn/pull/14, head `0843df7198f8cad49222953628d82b3c068c3633`, base Main `2a1a5818d5dcc8749183635ff74557d3ec197340`. Targeted local JavaScript assertions passed for entered net 800, explicit zero, negative net and gross/expense fallback for both affected categories, with an unrelated rent case; JavaScript syntax checks passed. Browser regression coverage was added to the existing acceptance workflow. PR CI, merge and production deployment are pending at this checkpoint; do not describe this candidate as live.

Before the candidate, reconstructed the current Main source from the prior verified source backup and the two changes in GitHub's comparison. The resulting Git tree `b9b9f492f8aac174f9cda538e504eff7278da655` matched the current Main tree. The pre-change source archive was uploaded to Drive as `Corporate-eReturn-main-2a1a5818-source-backup.tar.gz` (Drive ID `1owN528esJaUG7HJ3JtcumHm49xdVnV4g`); SHA-256 `5b6dc4562ad103ac695329bac14fbfa8d91c30bb9da1f7d83fa770d54fab7def` matched Drive metadata. A local restore reproduced the same Git tree. This is a source-tree backup; it is not described as a complete Git-history backup.

**Resume:** obtain exact-head PR checks, fix and retest any failures, then follow release gates only if all applicable tests pass; verify production URL and SHA. Continue staging field/calculation audit separately. Meeting-fee persistence, refund date, externally verified credits and full 1:1 parity remain open.

### Prototype correction released — 26 December 2026

This entry supersedes the prior prototype-candidate status. PR #14 was merged by the authorized repository workflow as Main `74753da087f76948acdf94f78e184b1fd22cd8bc`. The first PR browser test failed because the newly added navigation selector matched both a journey tab and an Edit button; the selector was scoped to the journey tabs and rerun. The final PR head `2e96e769680af3ffc740c5b9b237c7cd215b0ad0` passed type check, regression tests, production build and browser acceptance in workflow run `51942170463`.

Main workflow run `51942310040` passed the build, browser acceptance and Pages deploy jobs. A cache-busted public `release.json` returned `74753da087f76948acdf94f78e184b1fd22cd8bc`. The live Rev09 page rendered its seven-step regular-return journey; navigation to Income showed the selected income sections and inline source-tax wording. The served HTML contained the updated net-income selection logic. The automated browser test exercised the 1,000 / 200 / 800 and explicit-zero cases on the built application. The published prototype is at https://shihabtech05.github.io/Corporate-eReturn/corporate-full-flow-prototype-rev09.html#/regular. Current Main was reported unprotected by GitHub; no branch protection was changed.

This release corrects the one prototype summary calculation described above. It is not a fix to the staging Meeting Fee or refund-date defects and does not certify full system coverage, all dropdown dependencies, all computations, actual source-tax verification, or 1:1 parity. Earlier synthetic test records remain in staging as documented; the unsaved rent test's final page state was not confirmed after a browser timeout. No final tax return or payment was submitted.

## Regular eReturn entry-point correction — 26 December 2026

Source review found that the main application's Regular eReturn action still linked to `corporate-full-flow-prototype-rev08.html`, although Rev09 contains the seven-step journey and the most recent net-income correction. This meant users entering from the application did not reach the latest prototype. Candidate PR https://github.com/shihabTech05/Corporate-eReturn/pull/15 updates the target to Rev09, the URL unit tests, and the browser acceptance handoff expectations for selected business and assessment year. Candidate head `59c25044eb0adbba3476c9257d5b6d368f6dbdef` is based on Main `74753da087f76948acdf94f78e184b1fd22cd8bc`. Syntax check passed; the PR build and browser acceptance must pass before merge. Not yet released at this checkpoint.

A source backup of the pre-change Main was independently uploaded to Drive as `Corporate-eReturn-main-74753da-source-backup.tar.gz` (ID `1-0AjszYPUaT6VezCiBKLuaOYX03byEHo`). SHA-256 `9803a778e6640490dae136c19f1614e708afabe25f76bdb2f3f92672d907a6b4` matched Drive metadata. Local restore yielded Git tree `33ebd55f8d11a6335ad8b497a719d83557721e81`, matching Main. This is an exact source-tree backup, not a full Git history archive.

**Resume:** inspect PR #15 exact-head tests, correct failures, merge and verify Pages deployment only after applicable gates pass. This addresses navigation only. It does not establish 1:1 field or calculation parity or resolve the staging defects documented above.

### Entry-point release and live verification — 26 December 2026

This entry supersedes the candidate status above. PR #15 merged to Main as `8f7937de255a420d7941b49b08df067f1c6f7a59`. The first PR acceptance run failed because its direct-page HTTP assertion navigated to the same URL already opened by the new handoff; a distinct query string made it an actual document request. Final PR head `f5c52e201ff6fc67683a553bc3cb0e0456570896` passed type check, regression tests, production build and browser acceptance in run `51944513591`. Main run `51944642073` passed build, browser acceptance and Pages deploy. Public `release.json` returned the merged SHA.

Live: on the main dashboard, selecting Regular eReturn opened `corporate-full-flow-prototype-rev09.html#/regular` with the selected test business and assessment year; the seven-stage journey and inline source-tax text were visible. Browser acceptance also covered the selected-business/year handoff and draft isolation. The existing audited-accounts draft's Continue action opened its income computation sheet, and Audited accounts opened the auditor's report view with report, statements and notes navigation. These are bounded entry/resume checks, not complete end-to-end or 1:1 parity certification. Main was unprotected when inspected; no branch protection was changed.

### Staging rent: ownership dependency — 26 December 2026

Resumed the previously unsaved House Property experiment: residential rent 1,200, area 100, 12 months, insurance 2,400, repair 300, allowable deduction 2,700 and displayed property income −1,500. Switching “Are you the only owner?” to No exposed Share of Your Ownership (%) and an Add Owner control. Entering share 50 and leaving the field did **not** immediately change the displayed income, which remained −1,500. Clicking Add Owner exposed an empty owner textbox and delete control. Changing insurance to 2,401 triggered recalculation: total and allowable deduction 2,701, displayed income −750, while the explanatory label still said “100% of (Net Total Rent - Deductions).”

Changing the share from 50 to 25 again left displayed income at −750 until a separate insurance edit back to 2,400, after which it displayed −375. The tested calculation values are consistent with applying the entered share at that later trigger; precise rounding, valid co-owner records, validation, persistence and downstream reporting remain unverified. In this bounded unsaved test the share field failed to trigger an immediate refresh and the explanatory label remained 100%. No Save was pressed. The stage tab was left displaying the test form with a blank newly added owner field, share 25, and insurance 2,400; the state is not claimed to be persisted.

**Open:** Full 1:1 audit and prototype completion remain unverified. The observed staging meeting-fee persistence and refund-date failures remain unresolved. No actual final return or payment was submitted.

## Meeting-fee prototype calculation candidate — 26 December 2026

PR https://github.com/shihabTech05/Corporate-eReturn/pull/16 proposes calculating the Meeting Fee/Honorarium prototype's read-only net income as gross amount received less related expenses, updating the visible entry and declared-income subtotal on input. It retains an existing entered-net fallback for saved entries with no gross or expense input. The observed staging case 1,000 − 200 = 800 supports this bounded arithmetic; the change does not claim all eligibility, negative-value, tax or ledger rules. It does not fix the separate staging application’s save issue.

Candidate head `7e40ad9940afe42ff3dd05ba21e359675f8bdf59`, based on Main `8f7937de255a420d7941b49b08df067f1c6f7a59`. Local JavaScript syntax and bounded calculation assertions passed, including zero and existing fallback. New browser acceptance covers 1,000 less 200, entered TDS and draft reload. PR CI and release are pending; do not mark this candidate live yet.

Pre-change source archive `Corporate-eReturn-main-8f7937de-source-backup.tar.gz` was uploaded to Drive (ID `1WhnqMxJIIHRnKL8z4c_Y6z83LiegWQ06`). SHA-256 `b3417c407ddab941bafc34d95a12e53764157ec388e994666524868e13eed2a6` matched Drive metadata; local restore reproduced Main's source tree `b03e05f70720ef1bb9f48903a34b17ed710a23ab`. This is a source-tree backup, not a full Git-history backup.

**Resume:** verify PR #16 exact-head CI, resolve any failures, merge and verify Pages only if all gates pass. Continue the 1:1 audit across both journeys; remaining calculations, validation and staging save/date defects are unverified.

### Meeting-fee prototype calculation released — 26 December 2026

This entry supersedes the preceding candidate status. PR #16 merged to Main as `39e25c49ebb1925e22bc9c9725dd58ece46e1ee6`. Exact-head PR run `51945510847` passed type check, regression tests, production build and browser acceptance. Main run `51945632337` passed the same build/browser checks and Pages deploy. Browser acceptance entered gross 1,000, related expense 200 and TDS 75, checked read-only net 800 and the updated subtotal, then saved and reopened the prototype draft with net 800 and TDS 75 intact. Cache-busted public `release.json` returned the merged SHA; the public Rev09 page rendered the seven-step journey and contained the updated meeting-net field logic.

This is a **prototype-only** calculation and draft-persistence improvement. It does not fix the official staging meeting-fee Save Draft/Save & Continue issue or the staging refund-date issue. Those remain open, along with full tax/ledger behavior and 1:1 field and calculation verification. See earlier observations for bounded staging evidence and the synthetic data remaining there. No final tax return or payment was submitted.

## Land-transfer loss and excess-value test — 26 December 2026

In the signed-in staging return, opened Capital Gain → Transfer of property (Land Only) with an unsaved synthetic example. With sale-deed value 1,000, acquisition cost 1,200 and excess amount 0, the screen displayed deed gain −200 and total gain −200. Bank Name, Bank Branch and Bank A/C Number appeared as read-only fields with excess 0. Entering excess 250 made Bank Name a selector and Bank Branch and Bank A/C Number editable; the displayed deed gain was −200, excess gain 250 and total gain 50. Returning excess to 0 restored the read-only bank fields and total gain −200. No declaration was saved and no payment or return was submitted. These observations establish only the tested screen behavior; validation, dates, requiredness, bank selection/persistence, rounding, tax and source-credit treatment remain open.

The prior unsaved rent ownership test was left when navigating to the capital-gain section; its values were not saved by this audit. The land form was left open with the unsaved 1,000 / 1,200 / 0 test values.

## Land-transfer prototype candidate — 26 December 2026

PR https://github.com/shihabTech05/Corporate-eReturn/pull/17 adds a category-specific Land Only capital-gain form using the staged labels for description, location, area/unit, acquisition and deed details, bank fields, acquisition cost and source tax. It calculates deed gain, excess gain and total gain inline, and makes bank details editable when excess is positive. Existing stored common field keys remain in use; the other capital-gain types retain their existing generic form. This is a targeted implementation of the observed branch, not full capital-gain or return parity.

Candidate head `93dba9bde7db6339f7b8585ff657e5bb1ffbb5b5` is based on Main `39e25c49ebb1925e22bc9c9725dd58ece46e1ee6`. Local syntax and bounded arithmetic checks passed for the 1,000 / 1,200 / 250 case, zero excess and the existing gain fallback. Browser acceptance was extended to exercise loss, excess, bank fields and draft reload. CI, merge and deployment are pending; do not call this change live until verified.

Pre-change source archive `Corporate-eReturn-main-39e25c49-source-backup.tar.gz` was uploaded to Drive (ID `1jo4mYTKbvbARQ1BuP6d6oDPri1Sn8rCr`). SHA-256 `6e03cf4bd230cf22e8378f20e00bad4e9fa3de2518738b6d8819218fd0a456a9` matched Drive metadata. Local restore reproduced Main's source tree `7e2cad4e0d9232118ed06ee6beb74f59dacde193`. This is a source backup, not a full Git-history archive.

**Resume:** verify PR #17 exact-head browser acceptance, fix any failure, then merge and verify Pages only if applicable gates pass. Continue remaining branch-specific fields, validation and calculation audit across both journeys. The staging meeting-fee and refund-date defects remain open.

### Land-transfer prototype release — 26 December 2026

This entry supersedes the candidate status above. PR #17 merged to Main as `6158ff93a95d6ee83a752a3d9bb346fbf13fe6c1`. Exact-head PR run `51948038412` passed type check, regression tests, production build and browser acceptance. Main run `51948184222` passed build, browser acceptance and Pages deploy. The acceptance test exercised a deed value 1,000, acquisition cost 1,200 and excess 250; verified deed gain −200, excess gain 250 and total gain 50; checked bank-field editing for positive excess and read-only state for zero; entered source tax; and saved/reopened the prototype draft. Public `release.json` returned the merged SHA. The live Rev09 page rendered seven stages, contained the land-field logic and opened the Capital Gains section.

This is a **bounded land-only prototype improvement**. It does not establish validation, rounding, actual bank verification, ledger credit or all other capital-gain types, and it does not fix staging's meeting-fee or refund-date defects. The stage tab was left with the unsaved synthetic land test as recorded above. Full individual/corporate 1:1 verification remains open; no final tax return or payment was submitted.

## Corporate note hierarchy: targeted source comparison — 26 December 2026

In the current project source used for the latest release, `note-editor-modal.component.ts` builds its parent selector from `standaloneParentCandidates` and filters invalid cycles. `NotesStateService` stores each standalone note's parent ID and its own current/prior amounts. `notes-view.component.html` renders immediate-child amounts and a display total. In the reviewed `AuditedAccountsNoteRegistryService` mapping, statement-linked notes are constructed as roots (`parentId: null`) and the note editor's linked-statement save path updates note metadata. The reviewed standalone editor save payload retains existing `generalRows`; it does not itself expose the staged calculation-control/third-level breakdown workflow.

These source observations identify a material parity gap against the staging example documented above, where a calculation row linked to a nested note and two third-level detail rows rolled 40 / 5 through both parents and into the report. The reviewed code paths alone do not prove every possible statement-editor interaction or report behavior, and a generic sum of all child notes must not be assumed equivalent to the staging row-to-note links. Acceptance remains open for an explicit row-to-note link, signed two-period roll-up across three levels, persistence/reopen and statement/report reconciliation. No corporate source code was changed in this comparison.

## House/apartment transfer staging check — 26 December 2026

In the staging Capital Gain form, added an unsaved House/Apartment category alongside the previously unsaved Land Only test. It showed Description of the Property; Location (City Corporation Area, Pouroshova Area, Cant. Board Area, Other Area); Land Area with Decimal/Acre; Flat/Building Area with Square Feet/Square Meter; acquisition date; buyer TIN; sale deed number/date; Sub Register Office; deed value; excess; bank name/branch/account; acquisition cost; TDS; deed, excess and total gain. With excess 0, bank fields appeared read-only; positive excess opened bank selection and made branch/account editable.

Using keyboard entry, deed 1,000, cost 400 and excess 250 displayed deed gain 600 and total gain 850. Changing only cost to 1,200 displayed deed gain −200 and total gain 50. This supports those bounded calculations and the immediate bank-field state, not all validation, persistence, rounding, legal tax treatment or credit rules. No Save Draft, filing or payment was performed. The stage tab was left with the two unsaved synthetic capital-gain categories, the active house case 1,000 / 1,200 / 250.

## House/apartment prototype candidate — 26 December 2026

PR https://github.com/shihabTech05/Corporate-eReturn/pull/18 applies the observed deed/excess calculation and conditional bank details to House/Apartment transfers, with separate land and flat/building area inputs and their observed default units. It reuses stored common declaration keys and retains the previously implemented Land Only branch. Candidate head `53d4a04306abfe7c3893a7cbf3d0e7a6e7ef28f6` is based on Main `6158ff93a95d6ee83a752a3d9bb346fbf13fe6c1`. Local syntax and bounded arithmetic assertions passed for the 1,000 / 400 / 250 and 1,000 / 1,200 / 250 examples. Browser acceptance was extended for both area fields, units, bank details, source tax, save/reopen and the existing land declaration. CI, merge and deployment are pending at this checkpoint.

Pre-change source backup `Corporate-eReturn-main-6158ff93-source-backup.tar.gz` was uploaded to Drive (ID `1swQZ5MKWEUeU4C-hwoKJ4YZLcmpnc-oQ`). SHA-256 `5370195508edf5a715da5e879779ea6ec82899049c6c1fd0c9528260ee538c71` matched Drive metadata; local restore reproduced Main's source tree `e8faa009237d8d89ccd91e7e6253185c9282ab75`. This is a source-tree backup, not full Git history.

**Resume:** verify PR #18 exact-head CI, correct failures, then merge and verify deployment only after gates pass. This is a bounded category change; other capital-gain types, corporate nested-note links and the full field/calculation audit remain open.

### House/apartment prototype released — 26 December 2026

This entry supersedes the candidate status above. PR #18 merged as Main `d588331d98c40e11b6f40a9e33d1c2e158383147`. Exact-head PR workflow `51951288884` passed its build and browser acceptance. Main workflow `51951512505` passed build, browser acceptance and Pages deployment. Browser acceptance covered the house/apartment area fields and default units, bank fields, TDS, persistence, deed 1,000 / cost 400 / excess 250 = 850, cost 1,200 = total 50, and preserved the land declaration. Cache-busted public `release.json` reported the merged SHA, and the public Rev09 page rendered the seven-step journey, inline source-tax language and the house/flat field logic. Public prototype: https://shihabtech05.github.io/Corporate-eReturn/corporate-full-flow-prototype-rev09.html#/regular.

This is a bounded prototype improvement; validation, exact bank list, all tax calculations and ledger reconciliation remain unverified. It does not repair staging meeting-fee persistence or refund-date handling. No return was filed and no payment made.

## Developer non-cash property gain — 26 December 2026

In staging, added an unsaved `Value of Flat/Apartment/Floor Space/Any other non-cash benefits etc.` capital-gain category. The screen contained Description of property handed over to developer, Name of developer, TIN of developer (input maxlength 12), Contract/ Agreement No., Agreement Date, Value of flat/building/floor space received from developer, Cost of acquisition of the property handed over to developer, read-only Capital gain on account of specific contract, and Yes/No for “Do you want to allocate tax in 3 years?” (No initially selected). Entering value 1,000 and cost 400 initially left 0 after programmatic fill and blur, then a keyboard edit recalculated the gain to 600. Selecting Yes and then No changed the selection but did not reveal further fields in this view. The effect on downstream tax, allocation years, save/reopen, validation and credit reconciliation remains unverified; do not infer a one-third tax calculation from the radio label.

The stage tab was left with three unsaved synthetic capital-gain categories (land, house/apartment and developer non-cash gain); the active developer example is 1,000 / 400 / 600 with No selected. None of these category examples was saved. Earlier saved synthetic staging records remain as previously recorded.

**Resume from here:** continue the field-by-field and cross-page audit of remaining capital-gain categories and all other individual and corporate branches, particularly the three-year allocation effect and the corporate linked row → nested note → report roll-up. Resolve or document the staging meeting-fee, refund-date and rent refresh defects against the authoritative staging source when available. Continue 1:1 prototype implementation and release independently tested slices; do not mark complete until all controls, dependencies, calculations and both journeys have evidence.

## Additional capital-gain category fields — 26 December 2026

The following are observed visible field sets in the signed-in 2026–2027 staging account, not proof of validation, persistence, all dropdowns or downstream tax and ledger effects. Categories were added without saving.

| Category | Observed fields |
|---|---|
| Signing Money/Other benefits from the Developer | Description of the Property; Date of Acquisition / Purchase; Total Area with Decimal (default) or Acre; Name of Real Estate Developer; Agreement No; Agreement Date; Signing Money/Other benefits Receive Date; Gross Amount; Tax Deducted/Collected at Source. |
| Compensation against property acquisition | Description of the Property; Date of Purchase; Purchase Cost; Total Area with Decimal (default) or Acre; Acquisition Authority; Acquisition Order No; Acquisition Order Date; Compensation Amount; read-only Net Amount; Tax Deducted/Collected at Source. Synthetic purchase cost 400 and compensation 1,000 produced net 600 after keyboard input. |
| Transfer of share of listed Company (Individual) | BO ID No.; Brokerage House Name; Portfolio Statement Reference No.; Reference Date; Gross Realized Gain/Loss; Related Expenses; Net Realized Gain. |
| Transfer of share of listed Company (Director/Sponsor/Placement Shareholder); Transfer of share of not-listed Company/Private Limited Company | Name of the Company; Transfer No; Date of Acquisition / Purchase; Date of Alienation / Sale; No. of Share Transferred; Sale Value of Share; Cost Value of Share; Related Expenses; Realized Gain; Tax Deducted/Collected at Source. These two screens displayed the same field labels in this observation. |
| Transfer of business or undertaking | Description of Business; Name of Buyer; TIN/NID; Invoice No; Date of Acquisition / Purchase; Date of Alienation / Sale; Sales Value/Fair Market Value; Cost of Acquisition; Transfer Related Expenses; Capital Gain. |
| Transfer of personal effects; Transfer of valuable assets; Other capital gain | Description of the Asset; Name of Buyer; TIN/NID; Invoice No; Date of Acquisition / Purchase; Date of Alienation / Sale; Sales Value/Fair Market Value; Cost of Acquisition; Transfer Related Expenses; Capital Gain. |
| Gain subject to reduced tax rate | Same visible asset-transfer fields plus SRO No, Year, Particular of the SRO, Income Exempted from Tax, read-only Taxable Income, and editable Applicable Tax as per SRO. Capital Gain is read-only. |

Reduced-rate example: keyboard edits with sale 1,000, acquisition cost 400 and expenses 100 displayed Capital Gain 500. Attempting to enter exempt income 100 with the tested fill/key sequence resulted in the input showing 0 and taxable income 500. This observation is not enough to establish the exemption rule or diagnose the cause. Applicable tax was not tested. The other above formulas, sign handling, bounds, field requiredness, dates, submit behavior and downstream impacts remain open.

The staging page was left with 13 unsaved capital-gain categories, including the earlier land, house and developer examples; the active reduced-rate test displays sale 1,000, cost 400, expenses 100, gain 500 and exemption 0. No draft save, filing or payment was performed in these category inspections. Earlier saved synthetic staging records remain as documented.

### Compensation loss check — 26 December 2026

Resumed the same unsaved staging example in Compensation against property acquisition. With Compensation Amount 1,000, changing Purchase Cost from 400 to 1,200 using keyboard input changed the read-only Net Amount from 600 to −200. This establishes the tested signed-loss case on that screen only; persistence, validation, downstream treatment and complete tax effects remain unverified. No save, return submission or payment was performed. The staging page remains on that unsaved example with the prior unsaved categories as documented.

### Compensation prototype candidate — 26 December 2026

PR https://github.com/shihabTech05/Corporate-eReturn/pull/19, head `cfda5e385e6539a8dc5d38929b4760cf07cd642f`, base Main `d588331d98c40e11b6f40a9e33d1c2e158383147`, replaces the generic compensation form with the observed category fields and a signed net calculation. It keeps source tax inline and reuses existing stored acquisition and sale values. Browser acceptance was extended for the observed positive and negative cases and draft reload, while retaining previous land/house coverage. JavaScript syntax checks passed locally. Exact-head CI, merge and Pages deployment are pending; this candidate is not yet live.

Before the candidate, source backup `Corporate-eReturn-main-d588331-source-backup.tar.gz` was uploaded to Drive ID `1jYICGrsm-GNeIpF1jFtpuCox_Ds3aMCe`. SHA-256 `7cbedbade2ab35a55b715e28e5bb3d5bd3a042aa0a24cc8968205c3caae44231` matched Drive metadata; local restore reproduced tree `b04bf29cd5f17cd0447f8bf22792ac5a36846ccc`. This is a source-tree backup, not full Git history.

**Resume:** obtain exact-head tests, resolve failures, merge only after checks, verify Pages deployment and public SHA. This bounded change does not establish complete validation, downstream tax/ledger effects, or full-system parity.

### Compensation prototype released — 26 December 2026

This entry supersedes the candidate status. PR #19 merged to Main as `61d38f131066c1cee7f8874eace151fd426be1b5`. Exact-head PR run `51954885206` passed build and browser acceptance. Main workflow `51955035585` passed build, browser acceptance and Pages deploy. Browser acceptance exercised compensation 1,000 / purchase cost 400 = 600 and cost 1,200 = −200, category area default, acquisition authority, inline TDS and draft reload, alongside existing land and house coverage. Public cache-busted `release.json` returned the merged SHA; the live Rev09 page rendered the regular-return assessment and contained the compensation calculation code. Public prototype: https://shihabtech05.github.io/Corporate-eReturn/corporate-full-flow-prototype-rev09.html#/regular.

Scope is limited to the observed category fields and tested arithmetic. It does not establish all validation, rounding, downstream tax/ledger treatment or full individual and corporate parity, nor resolve official staging's meeting-fee or refund-date defects. No staging draft, final return or payment was submitted in the compensation loss check.

**Resume:** continue remaining field, calculation and cross-page verification for both journeys; implement and test the corporate linked calculation-row → nested note → report reconciliation and remaining category-specific forms. Resolve staging defects against its authoritative source when identified.

## eLedger service and dividend synchronization — 26 December 2026

From the regular return's Tax & Payment screen, Update Tax Payment Status opened staging eLedger for assessment year 2026–2027. Before the dividend test, the return displayed source tax 175 and refund adjustment 20, total adjustments 195.

On Service Payment [Section-90], Sync From Income opened a review dialog containing the previously saved synthetic service claim: selected row with depositing authority, payment document type, reference, date, document amount and claimed amount; a header checkbox, Save and Close. Saving that already-selected unchanged row displayed “Tds list claimed successfully.” After reload, the same single service row remained at claimed amount 40, and Tax Payment Status remained source tax 175 and total 195. This one repeated-save observation does not establish duplicate prevention for other records or prove the original declaration-to-service mapping.

In Regular eReturn → Income from Financial Assets → Dividend (Any kind), created and saved a labeled synthetic dividend, company `AUDIT SYNTHETIC DIVIDEND`, gross 1,000, related expenses 100 and TDS 50. The declaration showed net income 900 and total TDS 50, and reload preserved it. Before a dividend claim, return Source Tax remained 175 and Total Payment & Adjustments 195; the dividend ledger list was empty. Dividend → Sync From Income then showed a new unchecked row with company from the declaration, prefilled document amount 50 and claimed amount 50. Selecting the row exposed required document type, reference and reference date. With synthetic Certificate, reference `AUDIT-DIVIDEND-CERT`, date 01-12-2025 and amount 50, Save reported “Tds list claimed successfully” and listed the row. Ledger Tax Payment Status then showed source tax 225 plus refund adjustment 20, total 245. Returning to eReturn showed source tax 225, total adjustments 245 and Net Payable 50 lower than immediately before the claim (other visible computation unchanged). This is a bounded source-to-ledger-to-return synchronization example; it is not proof of external certificate verification, broader legal eligibility, duplicate handling across distinct claims or all tax rules.

**Staging state:** the synthetic dividend income and dividend certificate claim remain saved, in addition to the previously documented synthetic bank, service, royalty, refund and corporate-note records. The last verified source tax is 225 and total adjustment 245. These synthetic amounts are not real tax payments. No Pay Now, final filing or removal was performed. The prior unsaved capital-gain category experiments were left when navigating away.

## Capital-gain reference design review — 26 December 2026

The supplied https://gadget-tempo-87396679.figma.site design uses Add Capital Gain Entry → searchable gain-type picker → Add Entry; groups entries by gain type and permits multiple entries; organizes land fields into expandable Property Information, Acquisition & Cost, Sale Details and Tax & Bank Information; shows an Entry Summary with status and links to missing fields. Its observed list had ten gain types, while staging displayed thirteen. Its land area-unit list included options beyond staging's Decimal/Acre, and its location control used free-text search whereas staging showed four location classes. These design examples must not be treated as evidence to remove staging categories or alter its options/requiredness. Adopt its interaction approach while preserving verified staging business fields, labels, available options, calculations and inline tax-claim semantics. The design's required-field indicators are not proof of staging validation.

**Resume:** complete all remaining regular-return and audited-account field/dependency/ledger audit before asserting full parity. Apply the capital-gain UX in the existing prototype, preserve source fields and existing draft data, test grouped entries and declaration-to-credit states, then release only after all applicable gates. Staging source is still needed for the meeting-fee save and refund-date issues; both remain unresolved.

## Technical-service source and dividend edit reconciliation — 26 December 2026

In Regular eReturn → Income from Other Sources → Fees for Technical Services, saved a synthetic entry `AUDIT SYNTHETIC TECHNICAL SERVICE` / `AUDIT TECHNICAL AUTHORITY`, dated 01-12-2025, gross 1,000, related expense 200 and TDS 70. The screen showed net income 800 and total TDS 70; after reload its category and row were visible. Tax & Payment showed Source Tax 225 and Total Payment & Adjustments 245 before any claim for this entry. In eLedger Service Payment [Section-90], the existing synthetic claim remained 40 and Sync From Income showed that existing selected claim only; the new technical-service entry was not shown in the observed dialog. This does not establish which ledger category is legally correct, all possible mapping behavior, or whether another action/account condition is needed. No service claim for the 70 was saved. The new synthetic income entry remains saved and affects return income/tax totals.

For the previously saved synthetic dividend claim 50, changed only the corresponding eReturn dividend TDS from 50 to 30, saved and reloaded; the source displayed 30. The return still showed Source Tax 225 and Total Payment & Adjustments 245. In eLedger, the previously saved certificate claim remained 50. Sync From Income displayed two rows for the synthetic company: a new unchecked candidate 30 with blank document details, and the existing checked Certificate claim 50. The new candidate was not saved. This is a bounded stale/duplicate-candidate risk: it does not establish that a duplicate can be successfully saved or that the application is legally wrong. Restored the source TDS to 50, saved and confirmed after reload; the existing ledger claim was not altered.

**Staging state:** synthetic dividend declaration and claim 50, synthetic technical-service income net 800 / TDS 70, bank TDS 60, manual service 40, royalty claim 75, refund 20, and earlier synthetic corporate notes remain as recorded. Last observed source tax was 225, payment/adjustments 245. The technical-service 70 was not claimed. These are synthetic test records, not actual tax payments; no filing or payment was performed.

## Sanchayapatra source to ledger — 26 December 2026

Added a synthetic Financial Assets → Interest From Sanchayapatra entry: 5-Year Bangladesh Sanchayapatra, registration `AUDIT-SANCHAY-ONLY`, value 1,000, gross interest 100 and TDS 10, encashed unchecked. After Save Draft and reload the category and row remained. The issue date input was filled with `01-12-2025`, but the row displayed `30-06-2019` before saving and again after reload. The cause, valid date bounds and datepicker behavior are unverified; do not treat that date as a real certificate or infer a diagnosed defect from this one attempt.

After saving, Tax & Payment displayed Source Tax 235 versus 225 before this entry and Total Payment & Adjustments 255 versus 245, without a separate claim action in this trial. In eLedger → Sanchayapatra the row showed the selected scheme, synthetic registration, displayed issue date, value 1,000, TDS Claim 10 and status `Declared by assessee`. Ledger Tax Payment Status also showed Source Tax 235 plus refund adjustment 20 = Total 255. This establishes the visible propagation for this one declaration; the displayed status is not evidence of NSD/external verification or valid legal eligibility. Other tax computations also changed when interest was added; no attribution beyond the observed 10 source-tax delta is assumed.

**Staging state:** synthetic certificate declaration TDS 10, dividend income/claim 50, technical-service income 800/TDS 70, bank declaration TDS 60, service claim 40, royalty claim 75, refund adjustment 20 and prior synthetic audited-account notes remain. Last observed Source Tax 235 and Total Payment & Adjustments 255. These are synthetic test amounts, not actual tax payments. No Pay Now, filing, deletion or NSD import was performed.

## Corporate equity controls and note propagation — 26 December 2026

In Changes in Equity, Manage Columns showed five selected columns (Dividend equalisation reserve, Foreign currency translation reserve, Paid up capital, Reserve for start up fund and Reserve of securities) and all unselected options disabled in that state. Attempting to unselect Dividend equalisation reserve opened Confirm Unselect with a warning that all data associated with the column will be deleted. The confirmation and management dialog were cancelled; no column was removed. This observes a five-selected state and warning, but does not independently establish the universal maximum or the effects of proceeding.

Manage Fields showed Opening balance, Addition during the year and Adjustment during the year selected. Selecting the previously unselected Profit/(Loss) made during the year enabled Save & Add Field. Expanding Add Custom Field displayed an empty custom name entry and disabled Create; Save & Add Field was disabled while that custom-entry section was open. The dialog was cancelled without saving; field addition and custom-field persistence remain unverified in this trial.

For synthetic note hierarchy 90 → 90.1 → 90.1.1, changed the second level-three leaf from current/prior 23/14 to 25/10 while the first remained 17/(9). The third-level total became 42/1; Save & Close displayed 42/1 in both parent notes 90.1 and 90 and in all three corresponding Auditor's report view note tables. Restored the leaf to 23/14 and Save & Close, then reloaded; the notes again displayed 40/5 through all levels. This verifies these two-period signed values for one linked hierarchy, not all formulas, note types, transitions or links.

For the separately statement-linked synthetic note 91, changed its current-period basis from 45 to 55 while prior remained (12), and saved. Balance sheet → Non Current Asset → Intangible assets (note 91) showed disabled values 55/(12); Non Current Asset total changed from 16/(51) to 26/(51), and Total Assets from 70/3 to 80/3. Auditor's report view likewise showed Intangible assets 91 = 55/(12) and Non Current Asset total 26/(51). Restored the current-period basis to 45 and reloaded; note 91 again showed 45/(12). These are controlled synthetic tests, not a complete statement-to-note or report acceptance. No return filing or payment occurred. Earlier synthetic eLedger and corporate records remain, as recorded in preceding entries.

## Developer non-cash gain allocation save trial — 26 December 2026

On Capital Gain → Value of Flat/Apartment/Floor Space/Any other non-cash benefits etc., a synthetic example with value 1,000, acquisition cost 400 and Yes for allocating tax in three years showed capital gain 600. The first Save Draft attempt did not persist; later testing found that the initial all-repeated-digit synthetic developer TIN was marked invalid despite having 12 digits. The message said “Invalid TIN (must be 12 digit)!” A different synthetic 12-digit value cleared the visible invalid input; this is not evidence of the complete TIN validation rule or a real TIN lookup.

The agreement-date picker, in the observed 2026–2027 account state, opened on June 2025 with next-month navigation disabled; 15 June was selectable. With that calendar-selected date, the synthetically labeled developer, contract, value, cost and Yes choice, and the alternate TIN with no visible invalid input, Save Draft followed by reload again returned to the empty gain-type selector. A generic error was recorded, but its cause was not identified. Capital Gains in Tax & Payment remained 0 after the first attempt. This does not prove a server defect, successful persistence, the three-year allocation formula, or the effect of choosing No. It leaves those items unverified. No final return or payment was made; the attempted allocation test was not confirmed saved. Previously documented synthetic ledger and corporate records remain.

## Advance and carry-forward claim validation — 26 December 2026

In eLedger → AIT under Section 154, Save with no Challan No. displayed field error `Challan No. is required!` and alert `Please fill all the required fields`. With synthetic reference `AUDIT-FAKE-ONLY`, Save displayed `Invalid Challan No!`; no row appeared. In Regular Tax under Section 173, the same synthetic reference and a 20-zero synthetic reference each displayed `Invalid Challan No!` and the list remained empty. Reset was used; Tax Payment Status remained Source Tax 235, AIT 0, Tax Paid With Return 0, refund adjustment 20, total 255. These are negative input tests only and do not establish valid challan format, external verification or positive claim-to-return behavior.

In Adjustment of carry forward tax u/s 163, the page showed Pending and `no data found`. Claim opened a Confirm Claim dialog with `No data found for claim.` and disabled Save; Cancel closed it. No claim was saved. A positive carry-forward case and its eligibility, calculation, persistence and return reconciliation require appropriate staging fixture data and remain unverified. No payment or final filing was made. Previously documented synthetic staging entries remain.

### Available staging challan history — 26 December 2026

To look for an existing positive test case without making a payment, opened the account's Tax Record → Challan history. The table (challan number/date, section, zone, circle, bank, amount and view) displayed `No Data Found!` in the observed assessment/account state. This does not prove no data exists in other years, accounts or underlying verification systems. There was no existing challan reference in this view to use for a positive AIT or tax-paid-with-return reconciliation test. The unsuccessful-payment claim link was not activated.

## Sanchayapatra encashed toggle — 26 December 2026

In the saved synthetic Sanchayapatra declaration `AUDIT-SANCHAY-ONLY`, selected Encashed and saved. Reload retained the checked state. With value 1,000, gross interest 100 and TDS 10 unchanged, the declaration totals remained 1,000 / 100 / 10, and Tax & Payment displayed Financial Assets income 1,850, Source Tax 235, Total Payment & Adjustments 255 and Net Payable 36,75,763, matching the recorded immediately preceding state. The checkbox was then unchecked, saved, and confirmed unchecked after reload. These observations are limited to the tested account and displayed totals; asset schedules, prior-year behavior, other downstream effects and legal eligibility were not established. No payment or final filing was made. Synthetic records remain as previously documented.

## Capital-gain category arithmetic and SRO exemption — 26 December 2026

In unsaved staging forms, using keyboard input, Transfer of share of listed Company (Individual) displayed Net Realized Gain 900 for Gross Realized Gain/Loss 1,000 and Related Expenses 100; increasing expenses to 1,200 displayed −200. For listed-company Director/Sponsor/Placement Shareholder, Sale Value 1,000, Cost Value 400 and Related Expenses 100 displayed Realized Gain 500; changing cost to 1,200 displayed −300. For not-listed/private company shares the first 1,000/400/100 case displayed 500.

Transfer of business or undertaking displayed Capital Gain 500 for sales 1,000, acquisition cost 400 and transfer expenses 100; changing acquisition cost to 1,200 displayed −300. Personal effects, valuable assets and Other capital gain each displayed 500 for the same 1,000/400/100 case. These are bounded screen calculations, not proof of all categories' negative handling, taxation, requiredness, persistence or downstream reporting.

In Gain subject to reduced tax rate, sales 1,000, cost 400 and transfer expenses 100 displayed gain 500. Entering exemption 100 by keyboard displayed taxable income 400; entering 500 displayed taxable income 0. Attempting exemption 600 caused the field to display 0 and taxable income 500 in this sequence. Applicable Tax as per SRO accepted an unsaved input of 25; its calculation or downstream application was not tested. The earlier observation that exemption could not be entered is superseded for these keyboard examples; it resulted from a different fill/key sequence. Validation on save, rounding, negative values, tax rules and ledger effects remain unverified.

The seven new capital-gain categories and reduced-rate inputs were left unsaved in the active staging page; no gain declaration, final return or payment was submitted. Existing synthetic ledger and audit records remain as previously documented.

## Vehicle AIT search and import state — 26 December 2026

Ledger Import (120) displayed total TDS claimed 0, count 0 and `No Data Found!` in the observed account; no positive import reconciliation is established. Ledger AIT on Car initially had an empty Unique Key and disabled Search. Entering synthetic `AUDIT-FAKE-ONLY` enabled Search and returned `No BRTA Payment Information Found.` Reset cleared the input but left Search enabled. Clicking Search empty raised a browser diagnostic `TypeError: Cannot read properties of null (reading 'trim')`, with a stack through `findCarPayment` and `search`. Reload restored an empty input and disabled Search. This is a bounded staging diagnostic, not a fix or proof of positive-transaction behavior. No vehicle claim or payment was made. Previously recorded synthetic staging entries remain.

## Prototype source-tax and tax-computation parity review — 26 December 2026

Reviewed `public/corporate-full-flow-prototype-rev09.html` from Main `61d38f131066c1cee7f8874eace151fd426be1b5` (source blob `f8fcd3c2088107f71b2d429c83b0b457a283a650`). `rEntryTds` reads the declaration's TDS/source-tax field and `rSummary` sums those values across the selected income heads. The income page labels this `Source tax / TDS entered with sources`; the Tax & Payment page displays the same sum as declared TDS, while its tax, rebates, adjustments, total and final payable fields are entered manually. These reviewed code paths do not implement a distinct persisted claim with evidence, status, identity, external verification and reconciliation; they are not evidence of a calculated final tax or accepted credit.

This matters against the bounded dividend trial above: a source TDS amount appeared in eLedger as a candidate and only affected the return credit after a claim was saved; changing the source later did not automatically replace the prior claim. The prototype must retain source/claim distinction, the documented category-specific trigger and reconciliation semantics while presenting the claim inline. Exact behavior for untested categories must remain unverified; do not infer that all declared TDS is accepted or externally verified. No prototype code or production deployment was changed in this review.

## Agricultural source-tax liability propagation and capital-gain entry interaction — 26 December 2026

In the 2026–2027 staging return, the starting Tax & Payment displayed failure of deduction/collection/payment of source tax [u/s 41(6) & u/s 56] 0, total amount payable 36,76,018, Source Tax 235, total payment and adjustments 255 and Net Payable 36,75,763. Added a synthetic Special Agricultural Income → Failure of deduction, collection or Payment of Source Tax [U/S 41(6)] row named `AUDIT SECTION 41 TEST`, amount 1,000 and applicable TDS 100. Normal keyboard input displayed 50% of TDS 50 and Total Payable 150. Saved the draft, navigated to Tax & Payment and observed the failure-of-deduction row 150, total amount payable 36,76,168 and Net Payable 36,75,913. Source Tax remained 235 and total payment and adjustments remained 255. Navigating away and reopening Agriculture displayed the saved test row and amounts. This establishes this one tested liability handoff and distinguishes it from a source-tax credit; it does not establish all source-tax liability rules, rounding, other heads, legal eligibility or final return behavior.

Attempted to delete that synthetic row and save an empty table, but reopening showed the row and its original 150, so deletion was not established. Changed the same labeled row's amount and TDS to 0, triggered recalculation and saved. Tax & Payment returned to failure-of-deduction 0, total amount payable 36,76,018 and Net Payable 36,75,763, and reopening the agricultural section showed the labeled synthetic row saved with all numeric values 0. **The zero-valued synthetic row and Special Agricultural Income category remain in staging.** Other synthetic data remain as recorded earlier. No payment or return was submitted.

In the supplied capital-gain reference design, clicking Add entry within Transfer of Property (Land Only) changed the category count to 2 and exposed separate Entry 1 / Entry 2 selectors; the newly added Entry 2 displayed its own empty fields and incomplete Entry Summary. This is UX evidence only: preserve the staging category list, fields, options, validated requiredness and tax behavior rather than adopting unmatched reference examples.

**Resume from here:** Full audit and 1:1 prototype remain incomplete. Positive challan, carry-forward, iBAS and vehicle/import data paths, the three-year allocation and the complete tax/validation and audited-account branches remain unverified. The staging meeting-fee save and refund-date defects need their authoritative application source and diagnosis. Implement the reference design and inline source-tax claims only with the verified behavior and explicit handling of unverified cases; reconcile row-linked corporate notes through the auditor report. No new prototype deployment occurred in this entry.

## Agricultural liability rounding and capital-gain grouped-entry candidate — 27 December 2026

In the 2026–2027 staging return's Special Agricultural Income → failure of deduction [u/s 41(6)] form, tested temporary unsaved values. Applicable TDS 101 displayed 50% of TDS 51 and total payable 152; a second row with TDS 3 displayed 2 and payable 5. With the two rows showing amounts 1,000 and 200, the totals displayed 1,200 / 104 / 53 / 157 for amount / TDS / 50% / payable. This supports only those displayed rounding and summation examples. On clicking Add after editing the existing saved zero-valued row, that unsaved edit reverted to the saved zero values while the new row appeared; the reason and reproducibility beyond this sequence remain unverified. Reload removed the unsaved second row and restored the original synthetic row `AUDIT SECTION 41 TEST` to zero. Other synthetic data remain as previously documented; no payment or return was submitted.

Draft PR https://github.com/shihabTech05/Corporate-eReturn/pull/20 proposes grouping capital-gain declarations by type and switching between their entries, with a searchable type picker and Add Entry. It retains the existing declaration storage and field rendering. Candidate `6673c44d2ad79302980427c67322eb39fa8cc21a` is based on Main `61d38f131066c1cee7f8874eace151fd426be1b5`. Inline JavaScript and the updated browser acceptance script passed syntax checks; focused local state/render checks passed for grouping, type selection, adding entries, invalid type rejection and preservation of an existing value. These checks do not establish interactive browser, mobile, full regression, legal or tax parity. Exact-head workflow run `51987978820` was queued when first checked. The PR is draft and has not been merged or released. More fields, category-specific rules, grouped form sections, accepted source-tax claims and the report hierarchy remain incomplete.

A direct attempt to create a Git mirror for the required independent pre-release backup failed with `SSL certificate problem: self-signed certificate in certificate chain`; certificate verification was not bypassed. Prior Drive backups in this document were source archives, not evidence of a full current Git-history backup. Before any release, establish a verified backup under the user's standing release policy, pass the exact-head browser/CI checks, reconcile latest Main, and verify deployment. Full audit and both end-to-end journeys remain unverified; meeting-fee and refund-date staging fixes still require the authoritative staging application source, and positive external claim cases need appropriate synthetic fixtures.

### Candidate test and pre-release source backup update — 27 December 2026

The preceding queued status is superseded for the first candidate head `6673c44d2ad79302980427c67322eb39fa8cc21a`: workflow `51987978820` completed successfully, including type check, regression tests, Angular build and browser acceptance. Deployment was skipped because it was a pull-request run. Added a browser test for adding and switching between two entries of the same gain type and save/reopen persistence, creating new PR #20 head `40e37f8b691e8907af4892723fe11b5c73475cd7`; exact-head workflow `51988264167` is pending. Prior-head success does not establish the new head's result.

Recovered the prior `d588331` source archive from Drive and verified SHA-256 `7cbedbade2ab35a55b715e28e5bb3d5bd3a042aa0a24cc8968205c3caae44231`. Replaced its two changed files with the previously verified Main blobs and reconstructed source tree `bae843bcb24e21f4cd6e6dfff0bee36461e148c8`, matching Main `61d38f131066c1cee7f8874eace151fd426be1b5`. A new pre-release source archive was created and restored; its restored tree matched that same tree. Uploaded `Corporate-eReturn-main-61d38f13-source-backup.tar.gz` to Drive file `1fBvmV7hPM_k5ucbg8A-RnP0gDw50DwFC`; SHA-256 `85ccaad3eb43560ab1f62f5665bd3d59dd645c371b4e4d818ccd2ca908918dfb` matched Drive metadata. This is an independently stored and restore-tested **source-tree** backup, not a complete Git-history mirror. The earlier direct Git mirror failure remains as recorded.

## Grouped capital-gain entry release and foreign-income check — 27 December 2026

PR #20's exact final head `40e37f8b691e8907af4892723fe11b5c73475cd7` passed workflow `51988264167`, including type check, regression tests, production build and browser acceptance. The browser test covered grouping, adding a second land entry, switching entries, preserving the original calculation, and saving/reopening the second entry. The PR was merged to Main as `8013fb05a775fa9217ab22d2220bb88ebf1589c5`. Main workflow `51988398128` passed build, browser acceptance and Pages deploy. Public `release.json` returned `8013fb05a775fa9217ab22d2220bb88ebf1589c5`. On the public Rev09 page the Capital Gains section showed the searchable type selector; adding two temporary Land Only entries displayed a type count of two and Entry 1 / Entry 2 controls, and the gain type selector contained the thirteen recorded types. Removed both temporary prototype entries afterward, restoring the prior zero capital-gain count. Public page: https://shihabtech05.github.io/Corporate-eReturn/corporate-full-flow-prototype-rev09.html#/regular.

This is a **bounded UX release**, not completion of the Figma design or 1:1 system parity: it does not yet provide all Figma accordion and summary behavior, complete category-specific fields, verified tax/claim semantics, or complete audited-account note roll-up. The prior record of a source backup remains valid for the pre-merge Main. It is not a Git-history backup.

In staging Foreign Income, an additional temporary unsaved test entry used synthetic source and company labels, country United Kingdom, foreign tax paid 100 and Gross Foreign Income 1,000. Its Foreign Income field was read-only and displayed 1,000. Changing foreign tax paid to 200 left the displayed Foreign Income at 1,000. Reload discarded the test entry; the previously existing foreign-income record remained visible. This limited observation does not establish foreign tax relief, saved behavior, country/treaty treatment or downstream tax computation. No staging payment or return submission was made.

**Resume from here:** Continue targeted audit of unverified cases in both journeys and eLedger; obtain positive synthetic challan/carry-forward and other external fixtures and the authoritative staging application source where needed. Implement and test remaining 1:1 fields, category-specific calculations, the full reference-design interaction, inline claim/reconciliation semantics, and corporate calculation-row → nested notes → report reconciliation. Reconcile latest Main and create an independent pre-release backup for each subsequent release. The prototype and full audit remain IN PROGRESS; do not mark 100% verified.

## Individual listed-share prototype candidate — 27 December 2026

Draft PR https://github.com/shihabTech05/Corporate-eReturn/pull/21 proposes the staging-observed individual listed-company share fields: BO ID No., Brokerage House Name, Portfolio Statement Reference No., Reference Date, Gross Realized Gain/Loss, Related Expenses and read-only Net Realized Gain. For the tested examples, it calculates 1,000 − 100 = 900 and 1,000 − 1,200 = −200. It keeps values entered in former generic fields available in a Previously entered details section when present. This is prototype work only, not proof of applicable tax, legal eligibility, ledger credit or all capital-gain branches. Initial head `12655b799a47829207b40d13303ddfbd96aca313` passed workflow `51989030270`; that result does not verify the later compatibility change. Latest head `20914d269b7fba32ae40ddad38417fa6824b9b4f` adds the compatibility section and browser checks, and its exact-head CI is pending. The PR is not merged or live.

Before this candidate's possible release, reconstructed Main `8013fb05a775fa9217ab22d2220bb88ebf1589c5` source tree `5d28a5940b8a47699f9b91cc4c9e58b4a0fcc8d5`, archived it, and verified a restored tree against that SHA. The archive `Corporate-eReturn-main-8013fb05-source-backup.tar.gz` is in Drive as file `1GMrv28Nd5Bh8zyfTfo20x2Oi-hlOXI6t`; SHA-256 `127e5fe1b001ed03d7c268cff5cebf35e03cf916475876b4dfd415d34ff883e2` matched Drive metadata. This is a source-tree backup, not a complete Git-history mirror.

**Resume:** Wait for and inspect exact-head CI for `20914d269b7fba32ae40ddad38417fa6824b9b4f`, fix any failure, recheck Main and merge/release only if relevant checks and recovery requirements pass; verify live SHA and behavior. Continue full audit, remaining capital-gain design and category forms, inline ledger reconciliation and corporate notes/report flow. Both full journeys and complete audit are still unverified.

### Individual listed-share candidate merged — 27 December 2026

Exact-head PR workflow `51989258961` passed type check, regression tests, production build and browser acceptance on `20914d269b7fba32ae40ddad38417fa6824b9b4f`. The acceptance covered the positive and negative listed-share calculations, save/reopen, and accessibility of previously entered generic details. PR #21 was squash-merged as `707a168b555ffcb686e4674bed551212f60d7bfb`. Main build, Pages deployment and public SHA/behavior verification are pending; the change is not yet confirmed live. The verified pre-merge source backup is recorded immediately above.

### Individual listed-share prototype live and rental charge test — 27 December 2026

The preceding pending deployment status is superseded. Main workflow `51989387366` completed successfully for `707a168b555ffcb686e4674bed551212f60d7bfb`, including type check, regression tests, build, browser acceptance and Pages deployment. Public `release.json` returned that exact SHA. In the public prototype, adding an individual listed-company share entry showed BO ID, brokerage house, portfolio reference, reference date, gross realized gain/loss, related expenses and read-only net realized gain. Gross 1,000 and expense 1,200 displayed net −200; the temporary prototype entry was removed afterward. The browser acceptance also covered 1,000 − 100 = 900, draft persistence and visibility of previously entered generic values. This is a bounded prototype improvement, not proof of all tax or ledger rules.

In staging Income from Rent → House Property, used an unsaved residential example: area 100 sq ft, 12 months, annual rent 1,200 and rent received 1,200. With Service Charge paid by tenant Yes, displayed total rent was 1,200, repair/collection deduction 300, total deduction 300 and income 900. Changing the choice to No showed the same amounts in that example, including after re-triggering rent input. With No selected, entering `Any Charge Paid by Tenant` 200 changed total rent to 1,400, repair/collection deduction to 350 and income to 1,050. Selecting Yes again left those displayed values unchanged. Reload discarded the entire unsaved example and returned the property selector to Select. This is limited to the observed values and controls; it does not prove that the service choice has no effect in other scenarios, saved state, other rent fields, or legal treatment. No staging payment or return submission was made.

**Resume from here:** Full audit and 1:1 prototype remain incomplete. Continue all remaining individual and corporate branches, category-specific calculations and validation; reconcile source-tax declaration/claim/payment behavior and corporate calculation → notes → nested notes → auditor's report; implement the remainder of the Figma capital-gain interaction. Obtain valid synthetic external fixtures and the authoritative staging source for the currently untestable positive claim paths and unresolved meeting-fee/refund-date defects. Reuse the verified evidence and avoid claiming 100% until every applicable case is demonstrated.

## Share-transfer forms and starting point — 27 December 2026

Verified the existing public Rev09 `#/home` dashboard provides a Regular eReturn entry and an Audited Accounts start/continue path. In the inspected browser context the latter resumed the auditor's report view; it is not a fresh-account end-to-end acceptance.

In staging, an unsaved Transfer of share of not-listed Company/Private Limited Company example with sale 1,000, cost 1,200 and related expenses 100 displayed Realized Gain −300. Reload discarded the unsaved example and returned to the empty type selector. This supplements the earlier positive 500 example and does not establish tax, save validation or ledger effects.

PR #22 implements category-specific company, transfer, share-count, sale, cost, expense, realized gain and source-tax fields for director/sponsor listed shares and unlisted/private shares. It preserves previously entered generic details. Exact-head workflow `51994539233` passed type check, regression tests, production build and browser acceptance on `654f66f25e1fb4777c260929436a4d7b172d6d53`; the browser test covered gain/loss, source-tax input and draft recovery. PR #22 merged to Main as `412c1c42f055c52b1f25453f8858bed0edd2db5d`. Main deploy and public verification are pending; do not yet mark live.

Pre-release Main `707a168b555ffcb686e4674bed551212f60d7bfb` source tree `6b300b6bccad146ccfd82f2813edebc666518064` was archived, restored and its tree rechecked. Drive backup `195Bdo-iwGnMsP9jL3UInaqoJxFM7shDD`, `Corporate-eReturn-main-707a168b-source-backup.tar.gz`, has SHA-256 `da15574706b5515c47a5226c19f0d2e65e4fd3872dd760769850b3e1aa4ad16e`, matching Drive metadata. It is a source-tree backup, not full Git history.

**Resume:** Verify Main workflow and deployed SHA/behavior. Remaining full-system audit, seven other capital-gain category forms, Figma sections/summary, tax computation, inline ledger reconciliation and corporate nested-note/report parity are not complete; do not claim 100% verified. Continue from existing evidence, and retain the user-requested dashboard starting point.

### Share-transfer release and asset-transfer candidate — 27 December 2026

The preceding deployment-pending status is superseded. Main workflow `51994808580` passed for `412c1c42f055c52b1f25453f8858bed0edd2db5d`; public `release.json` reported that exact SHA. On the public prototype, the unlisted/private company form displayed its company, transfer, share and tax fields, and sale 1,000 less cost 1,200 and expenses 100 displayed realized gain −300. The temporary prototype declaration was removed. The dashboard link remains https://shihabtech05.github.io/Corporate-eReturn/corporate-full-flow-prototype-rev09.html#/home.

Draft PR #23 proposes category-specific business, personal-effects, valuable-assets and other-gain fields with the previously observed 1,000 − 400 − 100 = 500 calculation and preserved legacy values. Candidate head `66b0334cb799036ef1ae1d6d4f0060df6a4116ad` has passed local JavaScript syntax checks. Exact-head CI and browser acceptance are pending; it is not merged or live. For recovery, Main `412c1c42f055c52b1f25453f8858bed0edd2db5d` source tree `e33f196272682e5b16859741bd2a4a72dcf551ef` was independently archived to Drive file `18yDwrEc4v_34oWSGbzE5ZjLzW9N8rNPy`, with checksum `ce4f49d3bd18bce2bf339cf156bd5789f19379f73168d83a0aaa68d82d46c69c` matched to Drive and the extracted tree verified. This is a source backup, not a complete Git-history mirror.

**Resume:** Inspect PR #23 exact-head browser checks, fix failures, recheck Main and release only after gates pass; verify public SHA and behavior. Full audit, the remaining category-specific gain forms and Figma interaction, tax calculation and ledger reconciliation, and corporate nested-note-to-report parity remain incomplete.

## Asset-transfer release and reduced-rate gain candidate — 27 December 2026

The prior candidate status is superseded: PR #23 exact-head workflow `51995209799` passed build, regression and browser acceptance, and was merged as `e557d21fc4153dd6bb846274f9b5c24408beb3ba`. Main workflow `52033269126` passed deployment and public `release.json` returned that SHA. In the public business-transfer form, sale 1,000, cost 400 and expense 100 displayed gain 500; the temporary declaration was removed. Personal-effects, valuable-assets and other-gain forms were also covered in browser acceptance. This is bounded prototype evidence, not full tax or ledger parity.

PR #24 adds a reduced-rate gain form with the observed transfer/SRO fields, computed gain and taxable income, and the tested positive-gain exemption boundary. Exact-head workflow `52033510532` passed type check, regression tests, production build and browser acceptance for `b4fba36905a29ddd6a3d525c72a894cfbc3128ad`. Examples include gain 500, exemption 100 → taxable 400, exemption 500 → 0, and attempted exemption 600 resetting to 0. Applicable tax remains user-entered; downstream tax and negative-gain boundary behavior are unverified. PR #24 merged as `196adfea6dfc6e05cc9b3eecd0e7fada6a8b7a8c`; Main deploy and public verification are pending.

Pre-release Main `e557d21fc4153dd6bb846274f9b5c24408beb3ba` source tree `0c2afd2cbbb8a0db67315d4a9cd9913699af2071` was archived and restored with matching tree. Drive file `16dYn2l9ClBUhgp7fkIxMlXa37VtslsqB` has SHA-256 `c3f67ff2f17e87a743f96555e80ac5bb344842fd0bba2b053029a2e480ce2168`, matching Drive metadata. It is a source-tree backup, not full Git history.

**Resume:** Verify Main deployment and public SHA/behavior for PR #24; continue the developer non-cash and signing-money forms, full Figma interaction, source-claim reconciliation, return tax calculation and corporate linked notes/report. The full audit and both journeys remain incomplete.

### Reduced-rate release and non-cash developer candidate — 27 December 2026

The prior deployment-pending status is superseded. Main workflow `52033676380` passed and public `release.json` returned `196adfea6dfc6e05cc9b3eecd0e7fada6a8b7a8c`. On the public reduced-rate form, sale 1,000, cost 400, expense 100 and exemption 100 displayed gain 500 and taxable income 400. The temporary prototype declaration was removed. The observed positive-gain exemption boundary and prior draft test are documented above; downstream tax remains unverified.

During a staging Signing Money trial, a labeled synthetic example with gross 1,000 and TDS 75 was entered, but Save Draft returned `Please login again!` and the login screen. Successful persistence and return/ledger effects were not confirmed. The receive-date picker opened on June 2025 with both month navigation controls disabled and tested days disabled; typed date entry was attempted, but no valid saved state was established. The user was asked to sign in again. Do not infer the signing-money calculation from this failed trial.

PR #25 was narrowed to the developer non-cash benefit form, preserving the signing-money form pending reconciliation. Latest head `75b778cfaed6c4c1e19202302dc56853ee329a6d` is a draft; exact-head checks and deployment are pending. The proposed non-cash form shows the observed fields, 1,000 − 400 = 600 gain and the three-year allocation choice. The effect of that choice on downstream tax remains unverified. Before possible release, Main `196adfea6dfc6e05cc9b3eecd0e7fada6a8b7a8c` source tree `fc0d8e67e623620b5605d595481731e2791c287b` was archived and restored with matching tree. Drive backup `1azunvbPR-kbIcByjOHA9D8w7M6jBFCcs` SHA-256 `3ab00712117a463bef316533095f83a575a996cee822b36e0a0be536affc7275` matched Drive metadata. This is a source-tree backup, not full Git history.

**Resume:** Inspect PR #25 exact-head checks and only release if passed. Reconnect staging to establish signing-money save/return/ledger behavior, and continue the 1:1 audit and implementation of both journeys, inline ledger claims, tax computation, full capital-gain UX and corporate note/report reconciliation. These remain incomplete.

### Developer non-cash release and property layout candidate — 27 December 2026

PR #25 was narrowed to the non-cash developer benefit form; its exact-head workflow `52034494534` passed on `75b778cfaed6c4c1e19202302dc56853ee329a6d`. It merged as `a4326f7a47a6d07706f04db66a3c2191147092ee`; Main workflow `52034657015` passed and the public release metadata returned that SHA. In the public form, value 1,000 and acquisition cost 400 displayed gain 600, with the three-year allocation choice initially No. The temporary prototype entry was removed. The allocation's downstream tax effect is not established.

Draft PR #26 groups the existing land and apartment fields into expandable Property Information, Acquisition & Cost, Sale Details, and Tax & Bank Information sections, following the supplied capital-gain interaction. Candidate head `072b5242103b307ee79fec70261c1aa0c0716143` passed local JavaScript syntax checks; exact-head CI is pending. It does not establish field requiredness or implement the complete Figma entry summary. Pre-release Main `a4326f7a47a6d07706f04db66a3c2191147092ee` source tree `aae0694172339c2ebaae360897b0d62b68e019be` was independently archived and restored with the same tree. Drive file `102uDVCfVK6nK2Z3a8JG4rDuAakHf0EL4` has SHA-256 `25e20fa9af6dbcfb787648784f20a16687b058902724923398c21c7e3e732278`, matching Drive metadata. This is a source-tree backup, not full Git history.

**Resume:** Check PR #26 exact-head CI and release only on passing checks; verify live SHA and interaction. The signing-money form and its tax/ledger effects, claim reconciliation, full tax computation, corporate nested-note/report links and complete audit remain open. Staging session expired during the signing-money save trial; no successful save was confirmed.

### Property gain sections merged — 27 December 2026

PR #26 exact-head workflow `52034897696` passed type check, regression, build and browser acceptance on `072b5242103b307ee79fec70261c1aa0c0716143`, including expanding/collapsing Sale Details and the existing property calculations. It merged as Main `2174a8af8a0294e7893b64a37870f8b0dc7baf74`. Main workflow `52035072059` and public deployment verification are pending; do not call the section change live until checked. The prior source-tree backup is recorded above.

### Property gain sections live — 27 December 2026

The prior pending status is superseded. Main workflow `52035072059` passed type check, regression tests, build, browser acceptance and Pages deploy. Public `release.json` returned `2174a8af8a0294e7893b64a37870f8b0dc7baf74`. On the public Land Only form, all four property, acquisition, sale and tax/bank sections appeared; collapsing Sale Details hid the sale-deed field and reopening restored it. The temporary prototype declaration was removed. The dashboard remains the starting point: https://shihabtech05.github.io/Corporate-eReturn/corporate-full-flow-prototype-rev09.html#/home.

This is a limited UX release. Full capital-gain summary, signing-money behavior, source-claim reconciliation, complete tax calculations and audited-account nested-note/report parity remain unverified. Staging sign-in expired during the last signing-money save attempt; no saved result was confirmed. Resume from this entry and preserve the earlier tested evidence.

## Property gain entry-summary candidate — 27 December 2026

Draft PR #27 proposes an Entry Summary for land and apartment gains: it shows whether each of four reference-design review fields has a value, and selecting a field opens its section and focuses the input. The labels deliberately say entered/not entered and do not assert staging-requiredness. Candidate head `73cda2b1d73070eed39ffc3c629536d4fa71f6df` passed local JavaScript syntax checks; exact-head build and browser tests are pending. It is not merged or live.

Pre-release Main `2174a8af8a0294e7893b64a37870f8b0dc7baf74` source tree `ba96d4a54b286f0e631a85299148212e2bd46c28` was archived, independently uploaded to Drive file `1vAIuFuOvPT94zciKtY8dyf5OpgIHbEvd`, and restored to the same tree. SHA-256 `65db2c72dababe8d61d2087ca3c7977d4d4fb5d45b105dbe455cdeb742924f19` matched Drive metadata. It is a source-tree backup, not full Git history. Staging remains at its sign-in page; the interrupted signing-money example was not confirmed saved.

**Resume:** Check PR #27 exact-head CI and live verification, then continue remaining regular-return, eLedger and corporate work from existing evidence. Neither the full audit nor both 1:1 journeys are complete.

### Property summary mobile test correction — 27 December 2026

PR #27 head `4e56e145503bd18310ffb69224be760a50c9e9f8` failed browser acceptance in run `52035693000`: the test attempted to click a return-step tab hidden at the mobile viewport. The candidate was not released. The test was changed to use the visible Continue control, creating head `ad0d6b010725890b5ac9c0ea98fd1beff0432cc7`; exact-head CI is pending. Desktop-only earlier head `73cda2b1d73070eed39ffc3c629536d4fa71f6df` passed, but that does not validate the newer mobile case. The source backup remains as documented above.

### Property summary merged — 27 December 2026

The corrected mobile navigation test passed on PR #27 exact head `ad0d6b010725890b5ac9c0ea98fd1beff0432cc7` in workflow `52035873539`, along with desktop browser acceptance, type check, regression and production build. The mobile test used the visible Continue control, checked summary width and navigated to a field. PR #27 merged as `d6b945de4b26ca045b6842b48cc13da6afae242a`. Main deployment and public verification are pending; do not yet mark this summary live. The independent pre-release source-tree backup is recorded above.

### Property entry summary live — 27 December 2026

The prior pending status is superseded. Main workflow `52035986757` passed type check, regression, production build, desktop/mobile browser acceptance and Pages deployment. Public `release.json` returned `d6b945de4b26ca045b6842b48cc13da6afae242a`. On the public Land Only form, the Entry Summary displayed 0 / 4 review fields entered; selecting Sale Deed Value reopened its collapsed section and entering 1,000 changed the summary to 1 / 4. The temporary prototype entry was removed. These indicators report entered values and do not assert legal requiredness. The dashboard remains the starting point: https://shihabtech05.github.io/Corporate-eReturn/corporate-full-flow-prototype-rev09.html#/home.

Full system audit and 1:1 delivery remain incomplete: the signing-money source-to-tax behavior needs the staging session; dividend and other inline claim/reconciliation, complete tax computation, and corporate calculation-row → nested notes → report reconciliation need implementation and verification. Positive external claim fixtures and authoritative staging source remain needed for certain checks and staging defect diagnosis. The user was asked to sign in after the staging session expired.

## Continuation — 27 December 2026: signed-in staging and corporate-note implementation

### Observed in this continuation
- PASS: staging session opened on assessment year 2026–2027. Tax & Payment showed source tax 235, refund adjustment 20, total payment and adjustments 255, total payable 3,676,018 and net payable 3,675,763. These are staging observations, not general tax rules.
- PASS: Update Tax Payment Status opened eLedger. The interface lists Salary (iBAS++), Bank/FI Interest/Profit, Dividend, Service Payment, Sanchayapatra, Import, Commercial Vehicle and Others, plus AIT, tax paid with return, environmental surcharge, refund and carry-forward adjustments. Its instructions distinguish a TDS claim from source-tax verification.
- UNVERIFIED: the interrupted synthetic signing-money draft did not appear as a saved populated entry after the previous session expired. Selecting its category in this session did not expose populated input fields; no new signing-money save or downstream credit was verified. Attempts to open Dividend from the ledger home did not yield the Dividend form during this continuation. Prior separate Dividend test evidence remains as previously recorded; do not infer a new claim or changed balance here.
- No payment or return submission performed.

### Corporate notes candidate (NOT RELEASED)
- Local working candidate: `/workspace/scratch/5f0bfc9cdc90/candidate-note/corporate-full-flow-prototype-rev09.html`, based on previously released prototype. It adds an explicit calculation-row link to a descendant note, recursively totals signed current/prior leaf amounts, retains manually entered unlinked calculation values, and prevents some linked-note deletion/move operations. Selection and dependency safeguards, note editing, report rendering, persistence and migration need full browser and regression testing before release.
- PASS only for isolated local JavaScript check: current-year 17 + 23 = 40; comparative -9 + 14 = 5; an additional manual calculation row correctly changes these totals to 45 and 3. Syntax check passed. This is not a complete UI or integration test.
- UNVERIFIED: full calculation → notes → second-level → third-level → statement and auditor-report round trip; saved legacy data compatibility; link/reparent/delete edge cases; mobile and desktop; full source-tax, refund-date and payment calculations. Candidate is not merged or deployed. Main independently observed at `d6b945de4b26ca045b6842b48cc13da6afae242a` during this continuation. No new release verified.

### Resume from here
1. Review the local candidate against all existing note data and prevent accidental changes to previously saved parent note disclosures; complete browser tests including explicit row-to-note linking, duplicate/overlapping links, reparent/delete/unlink, both periods, reload, statements and report. Fix any defects before considering release.
2. Reopen staging signing-money inputs and test synthetic save plus ledger effect; inspect Dividend document options and claim reconciliation without modifying existing unrelated claims. Close remaining audited fields, meeting-fee and refund-date gaps using observed evidence.
3. Implement inline claims and remaining tax calculations only from confirmed rules; test both complete journeys, perform the required independent pre-release backup, protected merge and production verification. Do not mark full parity or live completion until evidenced.

## Continuation — 27 December 2026: signing money and inline claims

### Staging evidence
- PASS: after selecting Signing Money/Other benefits from the Developer and activating the green confirmation control, the form exposed property description, acquisition date, area and Decimal/Acre, developer name, agreement number and date, receive date, gross amount, and source tax. Synthetic `AUDIT SIGNING TEST` with gross 1,000 and TDS 75 was saved and remained after reload.
- PASS, this specific case: after declaration, Tax & Payment showed capital gain 1,000, source-tax credit still 235 and net payable 3,675,902. No conclusion about general rates or penalty formulas is drawn from the total change.
- PASS: Other TDS → Add offered `Signing Money [ Section-115]`, with authority, document type Challan/Certificate, reference, date, document amount and claimed amount. Saving a synthetic 75 Certificate claim returned `Tds claimed successfully`; Other TDS total rose from 75 to 150. Return source tax rose 235 → 310, total payment/adjustments 255 → 330, and net payable fell 3,675,902 → 3,675,827, with total payable unchanged at 3,676,157. The synthetic signing entry and synthetic claim remain in staging. No payment or return submission was made.
- PASS: Dividend → Sync From Income exposed document-type choices Select One, Challan and Certificate. Existing synthetic certificate claim remained 50; it was inspected, not altered.

### Implementation and release
- PR #28 changes the prototype signing-money form to the staging-observed fields, uses entered gross amount as capital gain in the tested scenario, retains previously entered generic details, and adds browser regression for data entry, type switching and draft reload. Exact head `90cfe605936b40a16a2831f5feffc2cd7196a826` passed GitHub Actions run 52038952609 (type check, regression tests, build, browser acceptance). The first run found an outdated generic-label selector; it was updated while preserving the cross-type value assertions.
- PR #28 merged into Main as `1f15f16e980216c91d3bf6bf1ef9702fd7f567c4`. Production workflow 52039082196 is pending at this entry; do not label the new version LIVE until the workflow, public release SHA, and actual journey are verified.
- Before merge, Main `d6b945de4b26ca045b6842b48cc13da6afae242a` source was archived outside GitHub at Drive file `1W9SHSq09hQsJgHuvo0JRN6kXthXcHItk`; SHA-256 `4f4080f8c49e4bec72e36d25c9c2b40d919ba75c53bfc36d7dedfa396294df86` matched Drive metadata, and extracted Git tree `12220d27de9ed2f70673b1c34a9d21cc746a7939` matched Main. This is a source archive, not complete Git history.
- Draft PR #29, head `2b4289a2cb256d40d1dbc5ee00c29092fb9d2304`, prepares inline dividend/signing-money claim details and preserves a claim snapshot when source TDS changes. This is not a complete ledger/payment reconciliation and is not released; exact-head CI and end-to-end verification are required. Corporate notes candidate remains local and unreleased.

### Resume from here
Verify PR #28 production deployment and served SHA/journey. Resolve and test PR #29 without presenting partial claim totals as a fully reconciled tax payment. Complete remaining source-tax categories, refund-date and meeting-fee issues, verified tax calculations, and corporate note calculation → nested notes → statements → auditor-report flow. Check legacy data, prevent double counting, test both complete journeys and release only passing compatible changes after the required fresh backup. Update this same document.

### Production verification and saved work — 27 December 2026
- LIVE, signing-money slice only: production push workflow 52039082196 passed. Public `release.json` returned `1f15f16e980216c91d3bf6bf1ef9702fd7f567c4`. Public prototype rendered the staging-matched signing-money fields; entering gross 1,000 showed entry and income subtotal 1,000. The browser test entry was subsequently labeled `AUDIT TEST ENTRY` and its gross reset to 0; it remains in that browser's prototype draft. The dashboard starting point was reopened.
- PR #29 exact head `2b4289a2cb256d40d1dbc5ee00c29092fb9d2304` passed GitHub Actions run 52039045290, including the tested saved claim remaining 75 after declared TDS changes to 30 and reload. It remains a draft because the displayed partial claim amount is not yet reconciled with every ledger category and payment total; do not claim full eLedger parity.
- Corporate note work was additionally preserved on branch `codex/nested-notes-work-in-progress`, commit `e93947e5f5d46ea0baba7676a8e81db85933f343`, based on the released Main. It restricts derived note display to explicitly linked branches to preserve unrelated legacy parent disclosure values. The isolated signed rollup and syntax checks passed; full UI, report and persistence verification remain required. It is not released.
- Remaining: full corporate notes and audited-account round trip; complete inline claim and eLedger reconciliation for all applicable categories; signing-money edge cases and tax logic beyond the documented example; remaining fields, meeting-fee and refund-date issues; complete regular and audited journeys and their calculation rules. Do not describe this work as 100% complete.

## Continuation — 27 December 2026: staging field map and exact-head blocker

### Read-only staging inspection

This pass used the signed-in stage only to inspect controls and navigate between sections. It did not change an assessment answer, edit a note, alter a statement, save an audit report, print, continue, or submit a return.

- The corporate Regular e-Return assessment showed Return Scheme (Self/Normal), Assessment Year, Income Year presets (January–December, July–June, Custom), From/To, Resident Status, Location of Main Source of Income, CSR-rebate and 6th Schedule Part-2 donation questions, exempt-income and taxable-income questions, six taxable-income heads, outside-Bangladesh income and voluntary-disclosure flags, Business Type, IPO share threshold, bank-transfer condition, Nature of Business, DVC Number and BIN. The location options observed were Dhaka North, Dhaka South, Chattogram, Other City Corporation and Any Other Area. Nature of Business offered Local, Export and Both.
- The Country of Residence control existed in the assessment form markup. Its visibility trigger was not exercised. Custom-period date behavior and the other conditional field effects were also not toggled, so none of those conditions are newly certified.
- The corporate audited-account journey exposed seven tabs: Auditor’s report, Balance sheet, Income statement, Cashflow, Changes in equity, Notes and Auditor’s report view. The report editor has three steps: Detail Audit Report, Add Signatories and Final Preview. The observed signatory roles are Managing Director, Signing Director and Chartered Accountant, with TIN and name fields. The rich-text editor exposes block/font formatting, emphasis, lists, alignment and table insertion. Save Audit Report was not activated.
- Cashflow rows are grouped as operating (A), investing (B), financing (C), net change (D = A+B+C), opening cash (E), exchange-rate effect (F) and closing cash (G = D+E+F). Twelve amount inputs were enabled in the observed screen. No amount was changed.
- Changes in equity uses a current/prior-period matrix with Manage Fields and Manage Columns. The field manager presented 30 checkbox choices and the column manager presented 29. Some saved custom field labels belong to the existing stage record; they are intentionally not copied into this audit. Neither manager was saved.
- Notes has search by number or title and Add Note. Add Note opens Manage Notes with Add Custom Field, Cancel and Proceed to Add Note. Existing notes expose Edit and Delete controls. No note was changed or deleted.
- Auditor’s report view showed the statement of financial position, profit or loss and other comprehensive income, cash flows, changes in equity and notes. Nested note content rendered through three levels. Print was not activated.

These observations extend the structure map but do not prove complete field behavior, calculations, validation, persistence, recovery or statement/report reconciliation.

### Current repository evidence

- GitHub Main remains 1f15f16e980216c91d3bf6bf1ef9702fd7f567c4; the preceding production entry records its release verification. No new production change was made in this pass.
- Draft PR #29 is not releasable at the observed exact head 81b93d395de4af024da71572d925cf640eeff0ce. GitHub Actions workflow 52052393701 failed TypeScript checking: src/app/features/notes/notes-view/notes-view.component.ts:200 references getEffectiveNoteAmounts without importing it. The PR patch exports that helper from notes.rules.ts, so the immediate failure is an unresolved component import. No fix, rerun, merge or deployment was performed here.

### Knowledge status and resume

- Registry completeness remains 168/168 individual-return rows accounted for. The existing evidence crosswalk still marks 44/168 as reconfirmed from current public 2026 evidence; this staging pass did not retag rows because it did not exercise their conditional behavior. All 168 rows remain NOT_PROVEN_CURRENT_2026_27 for conditional show/hide, enable/disable, requiredness and validation in the preserved registry. This is not a 100% behavior audit.
- Corporate stage structure has expanded evidence, but the full regular assessment-to-computation path and audited-statements-to-final-report round trip remain incomplete. No single overall percentage is defensible until the field/transition denominator and evidence rules are reconciled across the individual registry and the separate corporate specification.
- Resume by resolving PR #29’s missing import and rerunning exact-head gates; then continue the field/branch crosswalk against the supplied screenshot set and current stage using an isolated test context for any actions that could save taxpayer or statement data. Verify calculations, save/resume, nested-note rollups and the report round trip before claiming 1:1 capability or completion.


## PR #29 acceptance and latest-Main reconciliation status — 27 December 2026

- Refreshed `main`: `1f15f16e980216c91d3bf6bf1ef9702fd7f567c4`. PR #29 head: `9f34791d166d0b6ee6faf2b71b1143af7cfbafb3`, branch `codex/inline-signing-dividend-claims`; GitHub still marks it open and draft. Compare against current Main reports 46 commits ahead and 2 behind, with merge base `d30886efb8a887f9320d1be712ad62e1021fb034`. The diff contains seven files. `mergeable: true` is not release approval and does not remove the need to reconcile the two missing Main commits.
- Exact-head PR workflow `52070017471` completed successfully: TypeScript check, regression suite, Angular Pages build, browser acceptance and entry verification passed. Pages artifact upload and deploy were skipped for this pull-request event. No production deployment occurred.
- The former `1,300` versus `800` mismatch was an acceptance expectation error: the aggregate included the existing 500 dividend and the new 800 meeting-fee net. The acceptance now checks the 500 baseline and the 800 increase, normalizing display commas.
- The next acceptance failure expected a separate payment field named “Saved dividend and signing-money claims,” which the current approved prototype does not expose. The source declaration already shows its saved claim, and Tax & Payment presents the combined `Source tax credit included in this draft`. The acceptance now checks that this existing total increases by the saved signing-money claim. No application behavior changed in that last correction.
- Staging inspection resumed read-only, but the existing session redirected to the sign-in screen. No form values were entered and no stage form was saved. Further live-stage observation is waiting for sign-in.

**Resume:** reconcile PR #29 against latest Main without losing its note roll-up, inline claim or accepted prototype changes, then rerun exact-head gates. Continue the current-stage field and conditional-behavior crosswalk after the staging session is signed in. The 168 individual registry rows remain catalogued, with 44/168 reconfirmed from current public 2026 evidence; all 168 conditional runtime behaviors remain unverified. Corporate audited-account structure is mapped, but full journey parity and current-stage validation are not complete. Do not mark overall knowledge or 1:1 parity complete.

## Superseding continuation — PR #29 merged; production run pending — 27 December 2026

### Completed this continuation

- Reconciled PR #29 branch `codex/inline-signing-dividend-claims` with latest Main `1f15f16e980216c91d3bf6bf1ef9702fd7f567c4` by preserving both histories in merge commit `48edab8c1d1a6ff7b71e0cbb0c137ed4c951c5bb`. The resulting PR comparison was 47 commits ahead and 0 behind, with the same seven-file change set.
- Exact reconciled PR head `48edab8c1d1a6ff7b71e0cbb0c137ed4c951c5bb` passed GitHub Actions run `52070809523`: build job PASS, including browser acceptance on desktop and mobile and Pages artifact verification. The PR-event deployment job was skipped as expected.
- PR #29 was marked ready after acceptance and reconciliation, then merged through GitHub's standard merge endpoint. No protection override was used. Main advanced to signed merge commit `28122ea9c416ca8b9cfa99fea515bd18d1a3b2e5`, tree `24a0c9588a81fc641b7df178ed49ede3766bc39e`.
- The repository branch endpoint reports `protected: false` and protection disabled. The branch-protection detail endpoint returned 403 to the connected integration; the branch endpoint itself is the available protection-state evidence.
- Main push triggered Pages workflow `52071077068` for exact SHA `28122ea9c416ca8b9cfa99fea515bd18d1a3b2e5`. At the time of this entry its build job was still in progress; public release SHA and served journey have not yet been checked. This change is MERGED, but not yet VERIFIED LIVE.

### Knowledge progress remains separate from release progress

- Individual return registry: 168/168 rows catalogued (100% row inventory); 44/168 rows reconfirmed against current public 2026 evidence (26.2%). This percentage measures only current-public-source reconfirmation, not complete system knowledge.
- Conditional behavior evidence: 0/168 row behaviors newly certified for show/hide, enable/disable, requiredness and validation in this continuation. Do not infer behavior completion from row inventory.
- Corporate audited-account structure remains mapped, while field-level dependencies, calculations, save/resume recovery and full statement-to-final-auditor-report round trip remain incomplete.
- No defensible single overall eReturn knowledge percentage exists yet. The remaining denominator spans separate individual and corporate field/transition inventories and needs current evidence per behavior.

### Resume from here

1. Poll Pages workflow `52071077068` on Main SHA `28122ea9c416ca8b9cfa99fea515bd18d1a3b2e5`; if it passes, fetch the deployed release marker and inspect the public regular and audited-account journeys before reporting this slice LIVE.
2. Continue the evidence crosswalk for the 168 individual rows and corporate flows from the latest requirements, screenshots and current staging session. Mark each field and conditional transition PASS, FAIL or UNVERIFIED; do not convert catalogued rows to verified behavior without exercising or authoritative evidence.
3. Finish corporate calculation → nested notes → statement totals → final auditor report reconciliation, plus remaining source-tax, refund-date and meeting-fee behavior. Preserve accepted UI and avoid claiming 1:1 until both complete journeys and recovery are verified.
4. Update this same Library file after the production check and each meaningful milestone. No broad percentage should be reported without a stated denominator and evidence basis.

## Superseding continuation — PR #29 production verification — 27 December 2026

### Verified live

- Main push workflow `52071077068` completed with build PASS and deploy PASS for `28122ea9c416ca8b9cfa99fea515bd18d1a3b2e5`.
- Public app URL `https://shihabtech05.github.io/Corporate-eReturn/` returned HTTP 200. Public `https://shihabtech05.github.io/Corporate-eReturn/release.json` returned HTTP 200 and `{"commit":"28122ea9c416ca8b9cfa99fea515bd18d1a3b2e5"}`.
- Main tree `24a0c9588a81fc641b7df178ed49ede3766bc39e` is the exact tree tested on reconciled PR head `48edab8c1d1a6ff7b71e0cbb0c137ed4c951c5bb`. Exact-head workflow `52070809523` passed its build and browser acceptance on desktop and mobile; the production workflow then built and deployed the merge SHA.
- Therefore PR #29's inline dividend/signing-money claim behavior and corporate nested-note rollup slice are merged, deployed and verified live for this release. This is not full eReturn system parity or 100% knowledge completion.

### Updated release and knowledge status

- **Release slice:** PASS — merged PR #29; deployed SHA and public release marker match; exact tested tree is deployed.
- **Individual inventory:** 168/168 rows catalogued. 44/168 reconfirmed against current public 2026 evidence (26.2% of rows only). This does not measure overall knowledge.
- **Individual conditional behavior:** all 168 rows remain unverified for complete current show/hide, enable/disable, requiredness and validation behavior.
- **Corporate parity:** structure is mapped, and one nested-note/inline-claim slice is now live, but full regular assessment and audited-account final-report journeys, calculations, recovery and field dependencies remain incomplete.
- **Overall knowledge percentage:** not defensible yet because complete individual and corporate behavior denominators have not been unified and the remaining conditional runtime behavior is not evidenced.

### Resume from here

Continue the 100% knowledge-gathering objective with a field-by-field evidence ledger covering individual and corporate fields, dependencies, calculations, validation, persistence and report transitions. Use current 2026–27 official sources plus the signed-in stage and supplied screenshots. Record PASS/FAIL/UNVERIFIED with source and capture date, and keep row-inventory coverage separate from behavior coverage. Finish and verify the full regular assessment and audited-account-to-final-auditor-report journeys. Preserve live SHA `28122ea9c416ca8b9cfa99fea515bd18d1a3b2e5` and existing accepted flows.

## Official 2026 e-Return FAQ reconciliation — 27 December 2026

**Source checked:** NBR, *FAQ — e-Return*, 2026, 12-page PDF: https://nbr.gov.bd/uploads/news-scroller/FAQ_e-Return_-_2026.pdf. The NBR home page currently links to this 2026 FAQ and the 2026–2027 income-tax instruction guide. This is current public guidance; it does not prove the private stage's current runtime behavior.

### Publicly confirmed journey and rules

- The NBR FAQ describes seven return steps: Assessment; Income; Rebate; Expenditure; Assets & liabilities; Tax & payment; Return view. Return view is the final review/save/submit step; the FAQ says information can be entered over time and saved before later submission. After filing, it describes downloadable/printable acknowledgement, return, certificate and challan.
- The FAQ distinguishes source tax, advance income tax (AIT), tax paid with return and prior-year tax adjustment. Other source-tax claims use a source/purpose and proof fields; it describes depositing authority, challan number/date, bank/branch or certificate reference/date, full challan/certificate amount and taxpayer-claimed amount. For a shared certificate the total and the taxpayer's own claim differ.
- Salary source-tax claims are split between Salary (iBAS++) search and Salary (others) proof-entry flows. Bank/FI and Sanchaypatra source-tax claims use Sync From Income after the corresponding income details have been entered. Joint savings-certificate claims must use the taxpayer's own portion. AIT on car uses the transaction number. The FAQ says a prior-year refund adjustment is subject to later officer review.
- For meeting fee, training fee and honorarium, the FAQ assigns income with TDS to Other source (with TDS), and income without TDS to Any other income. The current prototype/acceptance uses a more specific “Meeting Fee/Honorarium etc. (with TDS)” entry label. Preserve the live label and record this as a terminology crosswalk to validate in stage; do not silently change the tax-category rule.
- The FAQ says bank TDS mismatches can arise when Income and Tax & Payment values differ and describes Sync From Income as a way to bring the entered income details forward. It says current-year vehicle AIT matching depends on the bank-slip transaction identifier and the 2025-07-01 to 2026-06-30 payment window for the 2026–2027 return.
- For 2026–2027, the FAQ says online filing is mandatory for ordinary individual taxpayers, with listed exceptions for people aged 65 or older, taxpayers with disabilities/special needs, Bangladeshis residing abroad, and a legal representative of a deceased taxpayer. It describes prior-year asset autofill/edit/delete/add/update and says a return prepared but not submitted online was not retained as submitted return data.
- The FAQ describes post-submission assessment and acknowledgement, plus Tax Record access to return/certificate documents. It also notes some features are unavailable on mobile and recommends desktop/laptop use.

### Crosswalk effect

This source strengthens official evidence for the step order, tax-payment concepts, proof fields, source-tax sync behavior, prior-year asset handling, return save/review and post-submission documents. It does not certify exact 2026–2027 UI field visibility, option lists, conditional requiredness, validation copy or persisted behavior in the stage. The row-level ER6 CSV is not in the current workspace, so no individual row status or the 44/168 public-reconfirmation count was changed from this prose source alone. Reconcile the FAQ against ER6 row IDs before changing that count.

### Targeted stage checks to resume

1. Confirm source-tax proof fields and full-amount-versus-claimed-amount behavior for individual and shared documents.
2. Confirm salary iBAS++ versus Salary (others), bank/FI and Sanchaypatra Sync From Income, prior-year tax adjustment, AIT on car and payment-date handling.
3. Resolve the official FAQ wording versus the prototype’s meeting-fee TDS category label without changing calculation or approved copy until stage evidence is captured.
4. Confirm the seven-step navigation, draft save/reopen, Return View review, submission result and Tax Record artifacts without submitting a real return or making payment.



## Superseding continuation — signed-in corporate stage and repo crosswalk — 27 December 2026

### Current corporate stage evidence

The signed-in staging session was available for a read-only review. It showed a company-context regular assessment and the audited-accounts workspace for assessment year 2026–2027. I navigated between screens and did not change an answer, edit a statement or note, save, continue the assessment, print, submit a return or make payment. Existing statement amounts, account identifiers, profile names and saved custom note/row labels were intentionally excluded from this evidence ledger.

**Regular assessment screen:**

- The current company-context screen shows Return Scheme (Self/Normal), Assessment Year, Income Year (January–December, July–June, Custom), From/To dates, Resident Status and Country of Residence. The date controls were disabled in the displayed preset; the Custom transition was not exercised. Country of Residence was present with a broad list; individual options and selected values were not recorded.
- It also shows Location of Main Source of Income (Dhaka North City Corporation, Dhaka South City Corporation, Chattogram City Corporation, Other City Corporation, Any Other Area); CSR rebate; donation under 6th Schedule Part-2; SIT declaration; tax-exempt income and taxable-income prompts; and six income-head checkboxes: Rent, Agriculture, Business or Profession, Capital Gains, Financial Assets and Other Sources.
- Additional flags visible in this context were Income Earned outside Bangladesh and Voluntary Disclosure under 1st Schedule. Business information includes a read-only Business Type with Edit, an IPO share-threshold question, a bank-transfer condition, Nature of Business (Local/Export/Both), DVC Number and BIN with Add BIN.
- Employment was not listed among the six heads in this company-context screen. This does not override the separate individual-return inventory, which has seven heads including Employment. Reconcile field coverage by taxpayer/entity context rather than treating the two screens as one universal form.
- No Yes/No branch was toggled. Conditional visibility, clearing, requiredness, error copy, save/resume and downstream calculation effects remain UNVERIFIED in stage.

**Audited accounts:**

- The live workspace shows seven tabs: Auditor’s report, Balance sheet, Income statement, Cashflow, Changes in equity, Notes and Auditor’s report view.
- The previously inspected statement controls are counted without retaining values or custom row names: Balance sheet has 25 detail rows and 50 amount controls (8 disabled); Income statement has 26 controls (2 disabled); Cashflow has 12 enabled amount controls; Changes in equity has 36 controls (6 disabled), with Manage Fields and Manage Columns. Notes exposes search by number/title and Add Note. These are screen counts, not a completeness claim for every nested schedule or dropdown.
- Auditor’s report overview exposes Edit and signatory information. The Edit control was opened once to inspect the boundary; no value was entered or saved and no field-label inventory surfaced from that view. Editor fields and validation remain unverified.
- Auditor’s report view assembles the statement of financial position, profit or loss and other comprehensive income, cash flows, changes in equity and notes. The report renders nested notes through three levels. A Print action is present and was not activated. Report-to-source reconciliation, totals, print output and recovery were not tested.

### Current repository crosswalk (separate from NBR staging)

- GitHub Main is still `28122ea9c416ca8b9cfa99fea515bd18d1a3b2e5`, tree `24a0c9588a81fc641b7df178ed49ede3766bc39e`. The deployed release marker remains this SHA. The repository is the Angular corporate UI prototype; its source is not the private NBR stage implementation.
- `src/app/features/entry/assessment-panel/assessment-panel.component.ts` and `assessment-flow.rules.ts` define a three-step drawer: assessment information; status of assessee; heads of income. The prototype defines ten assessee statuses, three locations (City Corporation/EPZ/Others), six income heads, three additional source flags, and five business types. The panel makes the return scheme and assessment year read-only; the custom period makes From/To editable; setting taxable income to No clears income heads and source flags; choosing No for the exempt-income or CSR prompts clears the associated description. The source-defined required fields and date ordering checks are design evidence for the prototype only.
- Crosswalk differences requiring reconciliation before 1:1 implementation: the stage has Self/Normal scheme options while the prototype hard-codes Corporate Tax; stage location options are specific city/area choices while the prototype uses three broader radio choices; the stage includes SIT, IPO, bank-transfer, DVC and BIN controls absent from the prototype assessment panel. The screen/route contexts may differ, so treat each as a parity question to resolve against the approved corporate screenshots and current business rules, not as authorization to silently replace either source.

### Updated coverage and next work

- Individual registry inventory remains 168/168 rows catalogued (100% of that row inventory). Current-public 2026 reconfirmation remains 44/168 (26.2% of those rows); this pass did not reclassify rows from static prototype code or a company-context stage screen.
- Current corporate staging tab inventory is 7/7 tab labels confirmed. Five statement/notes input sections have control-count evidence; Auditor’s report editor field behavior and report reconciliation are still incomplete. This is structural coverage only, not functional completeness.
- All 168 individual registry rows remain `NOT_PROVEN_CURRENT_2026_27` for complete conditional show/hide, enable/disable, requiredness and validation. The company-context conditions above are also unverified. No defensible combined overall knowledge percentage exists until individual and corporate field/transition inventories have a reconciled denominator and current evidence.
- Continue by mapping the regular assessment’s conditional branches against current screenshots and an isolated synthetic company context, then crosswalk the corporate income-computation sheet, auditor editor fields, statement-to-note links, totals, draft recovery and final-report output. Keep stage and prototype evidence separate; protect the existing live SHA and do not save changes to an account with existing data.


## Repository source inventory and evidence boundary — 27 December 2026

At Main SHA `28122ea9c416ca8b9cfa99fea515bd18d1a3b2e5`, the complete Git tree reports 221 tracked files (not truncated). The Angular feature tree has 11 areas and 125 files: entry (15), business (11), audited accounts (11), balance sheet (14), income statement (8), cash flow (8), changes in equity (11), notes (14), auditor report (15), income computation (14) and design system (4). The repository has 16 `*.test.*` files; this is a source inventory only, not a statement that those tests were run or passed in this continuation.

The tracked tree has no SQL files or API/backend/server/Supabase/migration directory. `src/app/core/state/storage.service.ts` reads and writes the prototype’s slices through browser `localStorage`, with a schema version and write-error handling. Therefore its saved-draft behavior is local prototype behavior. It is not evidence of NBR stage persistence, a production tax backend or cross-device recovery.

Use the source modules to map the intended prototype and its current design rules, then reconcile each one against the approved corporate screenshots, current NBR stage and applicable official guidance. Do not use a matching component name or mock record as proof that a private-stage field, calculation or state transition is implemented 1:1.


## Staging continuation — income computation screen — 27 December 2026

The existing signed-in company-context route `#/user-panel/income-computation-sheet` was opened read-only. Its visible heading is “Computation of Income From Business and Tax Liability.” The screen has 24 enabled inputs: three professional-detail inputs (registered professional name, designation and member/registration number) plus 21 signed-amount inputs. No entered values were copied. The visible actions include Appendix 10 Certificate, Select Designation, Manage Fields controls, add/remove controls, Save Draft and Save. None of these controls was activated except one read-only attempt to open Appendix 10; the page remained on the computation screen and no dialog appeared, so its destination/behavior is UNVERIFIED. No computation values were edited or saved.

At the 960 CSS-pixel viewport, the sidebar was collapsed: its Income Computation Sheet link existed in the DOM but was outside the visible horizontal area. Opening the navbar menu made it visible and the link navigated correctly. The navigation is therefore confirmed when the responsive menu is open; the earlier off-canvas semantic click was not evidence of a broken route.

This adds one current-stage corporate surface to the structure map. It does not verify the computation-line labels and dependencies, business-type terminology, calculations, Appendix 10 output, save/resume recovery, or the relationship between this sheet and audited statement totals. Continue those checks from source screenshots and an isolated synthetic company context without saving to the existing stage account.


## Income computation crosswalk — prototype source versus NBR stage — 27 December 2026

**Correction to the preceding stage entry:** the 24 live input elements were initially split as three professional inputs plus 21 amount inputs. The DOM metadata shows the first two inputs are Name and Member/Registration No.; the Designation control is associated with a Select Designation action, not an input/select element. The remaining 22 controls are signed amount inputs. The exact designation-selection interaction was not opened. Use this corrected count and ignore the earlier inferred split.

The current Angular prototype source at the recorded Main SHA defines:

- Two linked, read-only starting values from the income statement: Business Sell/Receipt (Turnover) and Net Profit Before Tax As Per Statement Of Comprehensive Income.
- Four collapsible adjustment groups: Less — Income For Separate Consideration; Add — Expenses For Separate Consideration; Add — In-Admissible Expenses; Less — Admissible Expenses. Their default mock setup contains 19 editable line items total (2, 6, 5 and 6). The catalogs contain additional selectable lines through Manage Fields.
- A final editable Less: Allowable Entertainment Expenses amount and the computed Income From Business total.
- The prototype calculation order is net profit before tax, subtract separate income, add separate expenses, add inadmissible expenses, subtract admissible expenses, then subtract allowable entertainment. This is code-defined prototype behavior; its legal/current-stage correctness remains unverified.
- Required registered-professional details: name, one of Chartered Accountant / Cost and Management Accountant / Income Tax Lawyer, and member/registration number. The prototype uses a native designation select; the live stage showed a Select Designation action.
- The prototype’s Appendix 10 component includes Print and Edit Computation and an English certificate layout. Its source explicitly marks the Bangla statutory template as not supplied. The live-stage Appendix 10 button did not open a dialog in the observed attempt, so the stage action remains UNVERIFIED.

**Parity question:** the live stage has 22 signed amount inputs while the prototype defaults to 20 editable amount inputs plus its two read-only linked values. The stage may include account-specific Manage Fields rows, so this count alone does not prove a defect. Reconcile each line label, source link, sign, editable state, subtotal and calculation against the approved corporate screenshots and current stage before claiming 1:1.


## Auditor report source map — prototype behavior, not stage certification — 27 December 2026

Reviewed the `auditor-report` model, rules and editor source at Main SHA `28122ea9c416ca8b9cfa99fea515bd18d1a3b2e5`.

- The prototype editor is a three-step right-side panel: Detail audit report, Add signatories, Final preview. Step 1 has five text sections: Opinion — Introduction; Opinion — Conclusion; Basis for Opinion; Key Audit Matters; Report on Other Legal and Regulatory Requirements.
- Step 1 validation requires non-empty Opinion — Introduction, Opinion — Conclusion and Basis for Opinion. Key Audit Matters and Other Legal and Regulatory Requirements are present but not required by the current source rules.
- The formatting toolbar supports paragraph style (normal/H2/H3), five font sizes, text color and highlight, bold, italic, underline, strikethrough, bullet and numbered lists, four alignments, subscript, superscript and table insertion. Text is parsed to typed blocks before preview rendering.
- Signatory designations are Chartered Accountant, Managing Director and Signing Director. Each row has designation, TIN/identifier and name. The source requires at least one signatory; designation and name are required; the identifier must be present and at least four characters. The source model itself flags the CA lookup identifier as unresolved between TIN and DVC Number.
- The prototype imports from a simulated signatory directory. This is not evidence of a current NBR lookup service. A PDF attachment stores filename metadata only, not PDF bytes; TXT import requests confirmation before importing text into Opinion — Introduction.
- Final preview is generated from the current text sections and signatory rows. Stage evidence confirms a report overview and a report-view screen exist, but not these specific editor fields, validation messages, lookup behavior, attachment handling, print output or save/reopen state.

The report editor has one rules test file in the repository; this pass inspected source only and did not run tests. Do not mark its stage parity or statutory correctness PASS from prototype code.


## Staging continuation — authentication boundary and company return route — 27 December 2026

The Company Return View path exposed by the stage navigation was opened by its observed route. The page initially rendered no main content, headings, controls or loading indicator. A later stage navigation attempt found the existing tab redirected to the sign-in route; the authentication session had expired. This does not establish that Company Return View is broken or empty. Mark that route UNVERIFIED until it can be revisited after sign-in. No company values were read, and no data was changed.

The Appendix 10 Certificate action on the income computation screen also remains UNVERIFIED: its read-only interaction did not open a dialog, and the page remained on the same route. Do not infer whether the intended result is a modal, separate route, file preview or download.

**Resume condition for live-stage work:** the NBR stage tab is currently at sign-in. Continue independent repository and public-source mapping; before further stage inspection, the account owner must sign in to the existing staging session. Do not enter credentials or attempt to bypass the session boundary.


## Corporate statement dependency map — prototype source — 27 December 2026

Reviewed the current `balance-sheet`, `income-statement`, `cash-flow`, `changes-in-equity` and `notes` rule modules at Main SHA `28122ea9c416ca8b9cfa99fea515bd18d1a3b2e5`. These rules describe the UI prototype and are not proof of NBR calculation behavior.

- **Income statement → income computation:** the prototype computes current and prior periods in five blocks: revenue/COGS, operating, financial, WPPF and tax. Its documented cumulative steps are gross profit, operating profit, profit before contribution to WPPF, profit before tax and profit after tax. Turnover is read from the effective revenue row; computation also reads a linked net-profit-before-tax value.
- **Balance sheet:** the prototype calculates both reporting dates across non-current assets, current assets, equity, non-current liabilities and current liabilities, then compares total assets with total equity and liabilities. Specialized source rules cover PPE schedules, bank loans, share capital and effective child-row amounts.
- **Cash flow:** operating (A), investing (B) and financing (C) totals feed net change (D=A+B+C); opening cash (E) and exchange effect (F) feed closing cash (G=D+E+F), for current and prior periods.
- **Changes in equity:** row totals, column totals and current/prior grand totals are derived across active equity columns and movement rows.
- **Notes → statement/report:** note-number hierarchy supports nested parents and children. A leaf uses its own disclosed amounts; a parent with children derives the effective amount from descendant values. Summary totals roll those effective values upward. The source also has cycle detection, tree filtering, note assignment and validation functions.

These calculations form the prototype’s internal dependency map: statement entries and specialized breakdowns → statement totals → income computation → note rollups → final auditor report. The accepted live nested-note rollup slice does not certify every statement formula, account configuration, report value or stage persistence. Next comparison needs the exact label/control and current/prior-period crosswalk for each module, followed by non-destructive reconciliation against staging or approved examples.


## Business-context source map — prototype behavior — 27 December 2026

The current prototype’s Manage Business form defines Business Name, one or more business categories, Financial Year End and Statement Basis (Consolidated/Separate). Its five categories are Trading, Service, Bank And Finance, Manufacturing And Trading and Insurance. Source validation requires a non-blank name of at least two characters, a unique case-insensitive name, at least one valid category and a date in `YYYY-MM-DD` form. The business form’s own copy states that entries are saved in browser memory for UI review only, with no server or database write.

This differs from the signed-in NBR assessment screen, which presents Business Type as read-only with Edit and separately exposes Nature of Business (Local/Export/Both), IPO share threshold, bank-transfer condition, DVC Number and BIN. Treat the prototype’s five business categories and local validation as its own current design contract; reconcile their mapping and requiredness against the corporate screenshots and stage before carrying them into 1:1 implementation.

## Capital gain reusable workspace — implementation candidate — 27 December 2026

Reviewed all 11 pages of the supplied `interface.pdf` and the attached React/Figma Make source. The target is the public Corporate-eReturn prototype at `https://shihabtech05.github.io/Corporate-eReturn/corporate-full-flow-prototype-rev09.html#/regular`; its declaration source is `public/corporate-full-flow-prototype-rev09.html`. The Figma reference provides a grouped gain-type list, active-entry tabs, focused form, and live Entry Summary. The old prototype used a type search field and stacked declaration forms.

**Implemented in Main candidate:** PR #30 merged as `9203bbba6653f8dfdee1585b5aa6d8d8f7712c44`. Added the three-part declaration workspace and the searchable Add Capital Gain Entry dialog. Reused the same responsive workspace for Rent, Agriculture, Business/Profession, Capital Gains, Financial Assets and Other Sources; category/type group navigation is shared. The capital-gain fields, inline claim controls, calculations, source-tax handling, browser storage and routes were retained. The local source JavaScript syntax check passed. A verified pre-change source copy is in Drive (`Corporate-eReturn-public-rev09-prechange-28122ea.html`, ID `1k7a4jiVkZ2VFnyH8Z5btVUzgF-iTCGe0`); SHA-256 `8c168d2de107020b5155c1eda1c48c4dbe72ba6dcd5fd3b0177dec2c3c298d48`; Drive readback matched the exact original bytes.

**Acceptance correction:** Main Pages run `52077130285` (run 132) stopped before deploy because the existing browser acceptance still searched for the removed inline picker. PR #31, `fix/capital-gain-acceptance-and-group-routing`, updates the existing acceptance to use the modal and new summary, checks mobile fit and shared layouts, and preserves the original field/calculation assertions. It also preserves gain-type group identifiers and fixes selection of a group before adding another entry. Earlier run 133 failed on an unscoped duplicate summary button; run 135 failed on a stale stacked-form assumption for an inline dividend claim. The acceptance now selects the current group explicitly. Latest PR head: `4072b5cf4c67226300e709c51c1f0cc7991636bb`; run 136 is in progress at this checkpoint.

**State:** UNVERIFIED for production deployment and live UI. No Pages artifact deployed from run 132. The production URL and exact served SHA must be checked after the latest PR acceptance passes and the protected Main deployment completes. Do not mark the broad 1:1 individual/corporate field audit complete; existing field, calculation and staging boundaries in this ledger remain open.

**Resume:** inspect run 136's exact-head checks. Fix any remaining test or behavior failure without weakening assertions. Merge PR #31 only after applicable acceptance passes; verify Main Pages build/deploy and the live URL/release SHA; inspect the deployed mobile and desktop capital-gain screens and shared income sections; then replace this checkpoint with the live evidence and remaining-work status.


## Capital gain reusable workspace — live verification — 27 December 2026

**Release:** PR #31 passed its exact-head acceptance at `6296e4f3dcc791a74e72abc0872685d2e16c518e` and merged to Main as `f1619f65620df4b8b89d5e138610bd59032a52e9`. Main Pages workflow run `52079143159` (run 139) passed Type check, all 84 regression tests, Angular Pages build, browser acceptance, release manifest verification, artifact upload and deployment.

**Production evidence:** `https://shihabtech05.github.io/Corporate-eReturn/corporate-full-flow-prototype-rev09.html#/regular` loaded the updated workspace. The served `https://shihabtech05.github.io/Corporate-eReturn/release.json` reports commit `f1619f65620df4b8b89d5e138610bd59032a52e9`, matching Main and the deployed workflow run.

**Live UI check:** all six income sections (Rent, Agriculture, Business/Profession, Capital Gains, Financial Assets and Other Sources) rendered the shared group/form/Entry Summary workspace. Capital Gains opened the new type-selection dialog with its searchable input; Escape/Cancel closed it. The browser was returned to the original Rent section without creating a declaration. The automated acceptance additionally checked responsive/mobile fit, group and entry-tab behavior, summary focus, existing calculation journeys and source-tax persistence.

**Data and recovery:** the existing capital-gain schemas, fields, calculations, inline claims, source-tax reconciliation, draft storage and routes remain in place. The verified exact-byte pre-change backup remains in Drive: `Corporate-eReturn-public-rev09-prechange-28122ea.html`, SHA-256 `8c168d2de107020b5155c1eda1c48c4dbe72ba6dcd5fd3b0177dec2c3c298d48` (Drive ID `1k7a4jiVkZ2VFnyH8Z5btVUzgF-iTCGe0`).

**Status:** the capital-gain UI and shared income-workspace milestone is COMPLETE and LIVE with the evidence above. The wider 1:1 corporate eReturn field, calculation and staging parity audit remains open and is not certified by this UI release.

**Resume from here:** continue the existing full-system field and journey audit from the unresolved entries in this ledger. Preserve the now-live shared income workspace and its Main SHA `f1619f65620df4b8b89d5e138610bd59032a52e9` as the current baseline.



## Assessment interface correction and Angular reuse audit — 27 December 2026

**Prototype release:** the Rev10 assessment prototype is live at https://shihabtech05.github.io/Corporate-eReturn/corporate-ereturn-interactive-prototype-rev10.html. PR #32 introduced the three-step corporate assessment dialog based on the supplied assessment screenshots. PR #33 fixed the remaining full-width issue and merged as Main ecb03ddc3268c471bbe3f8701fd258cf93ba361d. The deployed release.json reports that same SHA. Main deployment run 52088434150 passed locked install, type check, regression suite, Angular Pages build, browser acceptance, artifact upload and Pages deployment.

**Layout root cause and fix:** Rev10 had removed the maximum width from the assessment content but retained a later .work-body { width: min(1140px, 100%); margin: 0 auto; } rule. The regular assessment parent therefore remained 1140px wide. PR #33 removes that cap for the regular-return workspace and applies the shared responsive --layout-gutter to its main content. At a 1363 × 936 browser viewport, the live regular-return workspace and main pane both measured 1363px, the page gutter measured 28.623px on each side, and the document had no horizontal overflow. The seven-stage assessment journey, all visible assessment fields and the existing values remained present. The corporate assessment flow remains the three screenshot-aligned steps: assessment information/financial year, status of assessee, and heads of income/declarations. The CSS-only PR #33 did not change those fields or flow.

**Recovery:** exact pre-release Main source public/corporate-ereturn-interactive-prototype-rev10.html was backed up to Drive as Corporate-eReturn-main-e7a2327-pre-full-width-fix.html (Drive ID 1YWal5IcQevoLKv5LdzPkMvNAl8xJpO2j). Its size is 300,181 bytes and SHA-256 is 2f34258049d9de3ddb1f84188f6cfbdd06f47154fda50dac002894ee5a6ff9b5; Drive metadata returned the same size and digest. The updated prototype source has Git blob SHA 4bb909adf4bd7e0ce1e9a6ee57386a7f3e5b2152 and local SHA-256 2d295e9ed3b8d83703e2df5175551b144949fc18444db300ce97311dc9fc10d4. Inline JavaScript syntax passed node --check. PR #33 exact-head workflow run 52088123773 passed its type, regression, build and browser-acceptance steps.

**Current Angular source map:** Main ecb03ddc3268c471bbe3f8701fd258cf93ba361d contains 292 tracked files, 229 src/app files and 11 feature roots. The existing Angular app is already partly componentized. Shared controls include AppButtonComponent, DetailDrawerComponent, FormFieldComponent, PageHeaderComponent, StatusBadgeComponent, DataTableComponent, EmptyStateComponent, TabNavComponent and related shell/feedback components.

**Assessment reuse finding:** AssessmentPanelComponent (980 lines) is the active assessment form imported by service-context-view.component.ts (1,120 lines). AssessmentWizardComponent (883 lines) contains a second three-step form plus a review step; current default-branch code search finds its declaration but no live component reference. Both source files repeat period, assessee, location and income questions with some different labels and step behavior. assessment-flow.rules.ts already holds shared options, validation and draft mapping. DetailDrawerComponent supports panel, drawer and modal presentation; ShellStateService keeps assessment drafts scoped by businessId::assessmentYear and reports storage-write outcomes. Preserve these persistence and validation contracts while consolidating assessment presentation. Do not treat the unused wizard as a live route or delete it until its intended flow and tests are reconciled.

**AI Studio source location:** the Main tree has 36 files under public/assets/aistudio/, including two identical-content V13 HTML copies and design/audit reference files. angular.json excludes this directory from the Angular build; those exports are not the current production application. The built app comes from src/. Keep the Gemini/AI Studio exports as source references while mapping any changes into the active Angular components and existing route/state model.

**Framework versions:** the lockfile currently resolves Angular core and related packages to 19.2.25; package.json requests ^19.2.0, and TypeScript is ~5.8.2. Bootstrap is already locked to 5.3.9 (the current stable v5 release); its declared range is ^5.3.5. Angular 22.3.4 is the latest stable release found on the official Angular release page. Angular 22 requires Node ^22.22.3 or ^24.15.0 or ^26.0.0, TypeScript >=6.0.0 <6.1.0, and supported RxJS 6.5.3 or 7.4+. Angular 22.4 prereleases are not stable. No Angular version or lockfile migration has been applied yet. Move Angular one major at a time, update TypeScript/CLI/build/compiler in sync, preserve the Bun lock, and run the full Main workflow before release.

**Status:** prototype assessment correction COMPLETE and LIVE. Current Angular assessment component consolidation and Angular 19 → 22 migration remain UNVERIFIED / not implemented. Existing production application and its localStorage draft model remain the authoritative starting point.

**Resume from here:** next inspect the assessment panel/wizard route coverage and tests, then implement one shared assessment presentation layer that preserves the active panel’s fields, validations, save/resume behavior and design tokens. Separately migrate Angular through supported majors to 22.3.4; Bootstrap is already at stable 5.3.9 in the lock. Run CI at each compatible slice, reconcile into protected Main, deploy, and verify the published release.json SHA and both assessment journeys before marking the Angular work complete.



## Shared assessment step navigation — 27 December 2026

**Implementation:** PR #34, “Extract shared assessment step navigation,” was merged into Main. The shared standalone `AssessmentStepNavComponent` lives at `src/app/shared/components/assessment-step-nav/assessment-step-nav.component.ts`. It renders the active corporate panel’s three pill steps and the legacy four-step wizard’s dots/review marker. Both existing forms now supply their own step items and keep their existing `jumpToStep` validation and navigation behavior. Assessment fields, initial values, validation rules, draft persistence and business rules were not changed.

**Verification:** exact PR head `9ac104624a6eb60df858c2d548c550ccee483d91`; PR #34 squash Main SHA `380d2600e920547fbd71ac88bed4c727a9c209c5`. The first exact-head run exposed the panel’s narrower step union; its handler was guarded and rechecked. PR workflow run `52090406122` then passed locked dependency install, strict type check, regression suite, Angular Pages build, browser acceptance and built-entry verification. Main Pages deployment run `52090690070` passed. The public production `release.json` returned `{"commit":"380d2600e920547fbd71ac88bed4c727a9c209c5"}`. The live Rev10 prototype remains at https://shihabtech05.github.io/Corporate-eReturn/corporate-ereturn-interactive-prototype-rev10.html.

**Framework check:** official Angular release/version information currently identifies Angular core 22.3.4 as the latest stable and gives Angular 22 support for Node `^22.22.3 || ^24.15.0 || ^26.0.0`, TypeScript `>=6.0.0 <6.1.0`, and RxJS `^6.5.3 || ^7.4.0`. Package registry metadata resolves Angular CLI and `@angular/build` to 22.3.2, compatible with 22.3.4 core packages. TypeScript 6.0.3 is the latest stable 6.0 patch. Bootstrap 5.3.9 is the latest stable v5 release and is already resolved by the production lockfile; its manifest range is now recorded as `^5.3.9` in the staged upgrade manifest. No Angular upgrade has been merged or released yet.

**Resume from here:** migrate the active Angular project from 19.2.x to the verified Angular 22 stable package set, update the Bun lockfile with Bun 1.5.0, and let the repository’s exact-head type, regression, build and browser checks expose any remaining incompatibilities. Preserve the already live Rev10 prototype and the current design/assessment contracts. Merge/deploy only after all applicable checks pass; verify the public release SHA again. Then continue consolidating active reusable form/card/navigation patterns, and distinguish the archived AI Studio HTML exports from the `src/` production app before implementing any further UI changes.



## Assessment layout release and Gemini source map — 27 December 2026

### Assessment UI fixes

**PR #39 — assessment panel sizing and choices.** Fixed the corporate panel’s cramped title/options at the normal browser width: widened the right-side panel track responsively, named the header grid rows, and let period choices adapt to available width. Exact PR head `e8341341473ed186159e78fcbd340be11314e6ac`; PR workflow run `52099324944` passed type check, regressions, Angular Pages build, browser acceptance, and release-record verification. Merged Main `e9c3bb8568a9000179056f17aec5fab7f0abf02d`; Main Pages run `52099441545` passed.

The initial live review found one remaining header issue: an overriding `grid-column:auto` made Save draft and Close occupy the back-button column. **PR #40** removed that reset while retaining the full-width second header row. Exact PR head `c13c388a3bdcefa7c3e160edb8b97ee26070b0cc`; PR run `52099754023` passed locked dependency install, type check, regression tests, Angular Pages build, browser acceptance, and built-entry verification. Merged squash to Main `bd063238404e45147fac8646945862c1ce253611`. Main Pages workflow run `52099966145` passed the build, browser acceptance, release record, artifact upload, and deploy. The cache-busted live `release.json` returned the exact Main SHA `bd063238404e45147fac8646945862c1ce253611`.

**Live screen check:** The regular return page renders full-width at the inspected 1365 × 936 browser size, with consistent approximately 29 px side gutters, seven journey tabs, original assessment fields and values, and the fixed footer actions. The corporate tax assessment opens its 3-step setup; Step 1 presents Corporate Tax, assessment year and the three financial-year choices. Save draft and Close now span the panel header’s second row and align at the right, rather than being misplaced beside the back arrow. Only navigation/opening was used; no draft was saved or return submitted. Mobile is covered by the existing browser acceptance; this live visual review was desktop only.

**Recovery copies:** Before PR #39, the full affected Rev10 HTML file was copied to Drive as `Corporate-eReturn-Rev10-pre-assessment-layout-fix-794d3200.html`, ID `1llpXNVope0Krwm4mb1SAF43oagTudZsr`, 301,143 bytes, SHA-256 `bc86ec18ea735bcc7c6193baf0acc97f69fb8bca470ccde33e1c811c008da88e`; Drive metadata matched. Before PR #40, the PR #39 version was copied as `Corporate-eReturn-Rev10-before-action-grid-fix-e9c3bb85.html`, ID `16SGFVMpD_1BwrhYE1hlN681-ni_sUbqT`, 301,502 bytes, SHA-256 `1228c0a80bb186fad013784c85cc6698a766f9ec045be5abd9b1b4d0f8efe5b5`; Drive metadata matched. These are exact affected-file recovery copies.

### Current Angular and Gemini/AI Studio architecture

This section supersedes earlier framework-version statements in the assessment audit above. Current Main `bd063238404e45147fac8646945862c1ce253611` declares Angular core packages `^22.3.4`, CLI/build `^22.3.2`, TypeScript `~6.0.3`, and Bootstrap `^5.3.9`. The official Angular release page reports Angular 22 active and documents the current v22 release schedule; its rendered documentation identifies build `22.3.4`. Bootstrap’s official release history identifies 5.3.9 as the latest 5.3 patch; Bootstrap 6 is still alpha, so 5.3.9 is the stable Bootstrap line used by this project. References: https://angular.dev/reference/releases and https://blog.getbootstrap.com/2026/11/11/bootstrap-5-3-9/.

The source architecture and AI Studio export folder were checked against the current Main candidate. The active application is under `src/`; 11 feature roots exist and shared standalone components already cover navigation, buttons, fields, tables, drawers, shells, empty states, status, and feedback. `AssessmentPanelComponent` is the active assessment form in service selection. `AssessmentWizardComponent` is a separate legacy declaration with no current route or component reference found. The assessment rules module already owns the active panel’s shared option lists, draft mapping and validation. Keep each flow’s visual structure and field order where they differ; share option data and smaller controls only when the definitions match exactly.

At `public/assets/aistudio/`, Main contains 36 items: 26 PNG reference screens, 6 Gemini prompt/audit text files, one PDF, one extensionless export, and two V13 HTML files. Both V13 files have the same Git blob `a84b7f9e2e3234f83da279930990278f63448908` and size 190,623 bytes. The HTML export is a self-contained static prototype (inline scripts/styles; no Angular or Bootstrap imports, external script sources, or fetch/XHR). It includes a small browser-storage path and JS-rendered screen templates. `angular.json` excludes `assets/aistudio/**` from production assets. Treat these files and supplied screenshots as Gemini design/behavior references; do not treat them as the deployed Angular runtime or edit both duplicate exports as if they were separate applications.

### Small shared assessment data slice in progress

PR #41, “Share assessment option definitions,” imports the identical assessee-status, location, and supplementary income-source lists into the wizard from `assessment-flow.rules.ts`, the same source used by the active panel. It deliberately keeps the wizard’s different taxable-income-head order. This avoids an accidental UI order change while creating one source of truth for the exact matching lists. Pre-change wizard source is backed up in Drive as `Corporate-eReturn-assessment-wizard-before-shared-options-bd063238.ts`, ID `1AJUgBdYuUoIY29FzTCS28CmP55NYZCzY`, 32,381 bytes; Drive SHA-256 `9a3fec2d21841eb90f18063ace46ea7da08b7411201ab977fee76560ef1a679c` matches the local copy. PR #41 exact head `13c64225cf3f4da871ae8fdfe5bfd9f3505408c8`; CI run `52100751714` had passed install, type check, regression tests, build, browser acceptance and release-record checks at the last observation, while workflow cleanup was still in progress. Do not claim this source change merged or live until the final PR and Main deploy checks are confirmed.

**Resume from here:** finish PR #41’s exact-head run and protected Main release, then verify its deployed SHA and update this same ledger. Continue the Gemini-to-Angular mapping from the live Angular source, keep reference exports out of runtime, and implement the next narrowly scoped reusable UI layer against the supplied screens. Prioritize the active corporate assessment path and preserve its fields, validation, draft keys, routing, and existing app-level shared components. Continue the broader field, calculation, and staging parity audit as a separate open scope; this prototype/UI work does not certify 1:1 tax-system behavior.




## Shared assessment option source merged — 27 December 2026

PR #41 passed the exact-head workflow run `52100751714`: locked dependency install, type check, regression tests, Angular Pages build, browser acceptance, and built-entry/release-record verification all passed. It merged by squash to Main as `62fb124dcad8db3e3d927a9ebf3fe2b68bc9cd8e`. The only source file changed is `assessment-wizard.component.ts`: identical assessee-status, location, and supplementary income-source options now import from the rules module used by the active panel. The wizard’s distinct taxable-income-head ordering remains local and unchanged. The pre-change file backup and matching Drive checksum are recorded above.

Main Pages workflow run `52101026857` (run 160) has started. At this checkpoint install, type check, and regression tests have passed; the Angular Pages build is running. Production verification is pending.

**Resume:** inspect run 160 through browser acceptance and deployment. Verify the public `release.json` returns Main `62fb124dcad8db3e3d927a9ebf3fe2b68bc9cd8e`, then append the live result to this same ledger. Keep continuing the component audit from active `src/` code; no fields, validation, draft data, route, or tax behavior changed in PR #41.



## Shared assessment option source release — 27 December 2026

**Release evidence:** PR #41 passed its exact-head workflow and merged to Main as `62fb124dcad8db3e3d927a9ebf3fe2b68bc9cd8e`. Main Pages workflow run `52101026857` (run 160) completed successfully, including Angular build, browser acceptance, release record, artifact upload and deployment. The cache-busted public `release.json` returned `{"commit":"62fb124dcad8db3e3d927a9ebf3fe2b68bc9cd8e"}`, matching Main.

**Live assessment check:** the public Rev10 prototype opened at the assessment journey. The corporate flow shows its assessment start screen and opens Step 1 of 3 with Corporate Tax, assessment year 2026–2027 and July–June, January–December, and Custom range choices. No draft was saved and no return was submitted. The regular return remains full-width with the shared layout gutter; this latest PR did not change either prototype screen.

**Reusable source change:** PR #41 only changes `assessment-wizard.component.ts`, importing the exact matching assessee-status, location, and supplementary income-source options from `assessment-flow.rules.ts`. The wizard’s distinct taxable-income ordering remains unchanged. This is a small shared-data extraction, not completion of a single unified assessment UI component.

**Status:** latest stable project versions are Angular core `22.3.4`, Angular CLI/build `22.3.2`, TypeScript `6.0.3`, and Bootstrap `5.3.9` (from the current Main package manifest/lock and official release sources). The two assessment layouts retain separate structures where their screenshot-supported flows differ. Active Angular assessment component consolidation and the broader Gemini-to-Angular reusable component system remain IN PROGRESS; no tax fields, validation, persistence keys, route or calculation behavior changed in this slice.

**Resume from here:** use the current deployed Main SHA above as the baseline. Continue from active `AssessmentPanelComponent` and the assessment design references: identify exact shared presentation primitives that preserve both forms’ field order, validation and draft behavior; implement the next narrow component extraction in `src/`; run exact-head CI, merge/deploy only after all required gates pass, and verify the deployed SHA. Then continue the remaining full-system field/journey parity audit. Keep the AI Studio exports as reference material, not production runtime.


## Shared assessment fieldset and release — 27 December 2026

**Implementation:** PR #42 added standalone `AssessmentFieldsetComponent` and adopted it for the business-location group in both the active assessment panel and the separate assessment wizard. It owns fieldset/legend semantics, required indication, and accessible validation-message association. The active panel keeps its native radio-card controls; the wizard keeps its choice-button controls. Each retains its original label, responsive presentation, option order, parent state updates and validation logic. No draft, route, calculation, tax-rule or persistence behavior changed.

**Verification and release:** PR #42 head `5a7c2851dc77f8a3681ac66b7361323398e74295` passed install, type check, regression tests, Angular Pages build, browser acceptance and built-entry/release-record verification in workflow run `52102176961`. It merged to Main as `f35d0ab28cb03114d26b5e3a7f5f28124c3e5563`. Main Pages run `52102332841` passed all build/browser/release-record steps and the deploy job. The public production `release.json` returned exactly `{"commit":"f35d0ab28cb03114d26b5e3a7f5f28124c3e5563"}`. Rev10 assessment still loads on the same deployment.

**Current state:** the project already has shared navigation, buttons, field, table, drawer, shell, and feedback components. Assessment step navigation and matching option definitions are shared, and the location fieldset is the first shared assessment form wrapper. This establishes a reusable approach without collapsing the two distinct assessment flows. It does not complete the full component system or full 1:1 field/journey audit.

**Resume from here:** keep Main `f35d0ab28cb03114d26b5e3a7f5f28124c3e5563` as baseline. Continue mapping the active Angular app in `src/` against the Gemini V13 reference exports and supplied screenshots, then extract the next exact common assessment primitive only where fields and interaction semantics match. Preserve the active panel and legacy wizard differences, the live Rev10 prototype’s full-width gutters, and Angular `22.3.4` / Bootstrap `5.3.9`. Run protected PR acceptance, deploy and verify after each release. Full field, calculation, staging and journey parity remains open.


## Assessment declaration groups reuse release — 27 December 2026

PR #43 reused the shared `AssessmentFieldsetComponent` for the taxable-income, tax-exemption, and CSR groups in both assessment forms. The active panel retains its radio cards; the wizard retains its choice buttons; all existing labels, option order, conditional income controls, handlers and validation rules remain in the parent forms.

PR #43 head `a394461b0d42bccc04acca4b58c0577fab36e954` passed locked install, type checking, regression tests, Angular Pages build, browser acceptance, and built-entry/release-record verification in run `52102878550`. It merged to Main as `5bab06e6d48f4d9040c349efc30783fbb5807672`. Main Pages run `52103032742` passed the same checks and completed its deploy job. The public release marker returned exactly `{"commit":"5bab06e6d48f4d9040c349efc30783fbb5807672"}`; the Rev10 assessment route loaded from that deployment.

**Resume from here:** Main `5bab06e6d48f4d9040c349efc30783fbb5807672` is the current production baseline. The fieldset shell now serves the business-location and three declaration groups in both forms. Continue the Gemini V13-to-active-Angular mapping and the broader full-field/journey parity work with exact-match primitives; preserve the visually distinct corporate panel and legacy wizard. The static Rev10 prototype remains live and full-width with unified gutters. Angular `22.3.4`, CLI/build `22.3.2`, TypeScript `6.0.3`, and Bootstrap `5.3.9` are the current stable project baseline. Do not call the full reusable UI system or full tax behavior audit complete yet.

## Uploaded source and journey-boundary audit — 29 December 2026

### Source and release snapshot

- Project: shihabTech05/Corporate-eReturn.
- Current Main at audit time: 35b2bd1275c867eff2588f52abf211fc016f6c52, including merged PR #48 login parity work.
- Main push workflow: run 52359923262, completed successfully. The configured workflow includes frozen Bun install, type check, regression tests, GitHub Pages build, browser acceptance, release record and deploy.
- PR #47 remains open, unmerged and non-mergeable; head 8f7b6a7386c502a5bbb09daa225cd63095c0e276, recorded base b87d6351e7b05e7985817270c804906fc0df4972. Preserve as a separate paused candidate; no PR #47 mutation or merge was made.
- Latest user-provided archive SHA-256: d1ff998467d476eb8948176b12f7ebdeb3c8ae963ea6283592459e29aa457679. Exact Git blob comparison: all 348 tracked files present in the archive match Main; eight files in Main are absent from the archive: .env.example, bun.lock, and src/assets/taxpayer-services/service-{ereturn,etds,etin,psr,support,trms}-hover.svg. The archive includes 480 total files including generated/reference media. Use complete Main for any work.
- The current public release marker was not independently fetched in this audit. Do not claim the current deployed SHA from the workflow result alone.

### Audit findings and status

| Area | Status | Evidence and remaining work |
|---|---|---|
| Source snapshot | PASS, bounded | 348/348 archive-present tracked blobs match current Main; eight Main files are absent from the archive. |
| Existing CI | PASS, bounded | Main workflow run 52359923262 passed. This covers configured tests/build/browser acceptance, not every tax field, legal rule or whole journey. |
| Individual return boundary | FAIL | The Angular dashboard says “Manage your corporate return”; /regular-return uses an active business and corporate assessment context. The standalone Rev10 page also keys the regular flow to the selected business. This is not yet a distinct individual taxpayer journey. |
| Individual income heads | FAIL | Rev10's regularHeadMap and initial state include six heads; Employment is missing even though Employment is present in the current individual field audit and is one of the seven required individual heads. |
| Seven-stage navigation | PARTIAL / FAIL | Seven stage tabs exist. The regular flow's Continue handler validates Assessment only; later stages can be opened directly. Required later-stage validation and end-to-end recovery are not certified. |
| Individual completion | FAIL | Return View is a draft summary with Save draft and Print return view. Its own text places finalisation outside the prototype. No complete source-supported individual final confirmation path is present. |
| Revised return scope | FAIL | /revised-return, its editor and storage require a corporate business, use corporate wording and store by business/year. Rev10 also exposes a revision draft inside the corporate shell. Current content captures only original reference and reason; it is not an individual revision journey. |
| Corporate audited accounts | PARTIAL | Assessment, statements, notes, computation, auditor report, supplied-report view and print screens exist and have browser-acceptance coverage. Full source-to-runtime calculation and save/reopen parity remains unverified. |
| Corporate notes/report links | UNVERIFIED | Prior evidence records parent-note storage and tests for nested note persistence. Explicit calculation-row → note → second-level → third-level signed roll-up and reconciliation through statement totals, computation and final report remain open. |
| Tax and payment logic | UNVERIFIED | The UI is browser-state only. Current legal calculation crosswalk is incomplete; no local payment, NBR filing, tax-credit acceptance or server persistence is implemented. Preserve evidence types and do not infer legal outcomes. |
| Requirements coverage | IN PROGRESS | The individual registry has 168 entries. Conditional visibility/enabled/required/validation is not proven for the rows; repeatable cardinality is unproven for 118 rows. No combined atomic denominator for all three journeys is certified. |

### What is done

- Reconciled the user-provided source archive against latest Main and refreshed current GitHub/PR/workflow status.
- Inspected active Angular routes and service context, the Rev10 standalone regular flow, revision state/storage contracts, package/workflow definitions and browser acceptance coverage.
- Identified root causes for the individual/company context collision, missing Employment income head, company-only revision route/state, incomplete stage validation and missing final individual completion path.
- Confirmed existing corporate report formatting tests cover save/reload/preview/print for a custom 12 px report; do not repeat or misreport that previously uncovered check as still missing.
- Prepared Corporate_eReturn_Gemini_Master_Prompt_Rev15_2026-12-29.txt as the complete implementation prompt. It makes revised return individual-only, preserves the corporate audited-account scope, and orders implementation, verification, protected release and ledger updates.

### Resume from here

1. Start from the newest Main and verify PR #47, workflow and the live release marker; keep PR #47 paused and separate.
2. Use the full Main source and lockfile. Preserve current auth/design work and current passing regression coverage.
3. Implement source-backed separation of individual and corporate journeys; add the missing Employment path; gate all individual stages; finish the individual return review/completion flow; move revision access and state to individual-only; repair the source-backed corporate nested-note/report roll-up.
4. Keep unsupported tax/legal behavior UNVERIFIED until current official sources and runtime acceptance prove it.
5. Pass the complete atomic matrix and relevant browser, responsive, bilingual, keyboard and persistence regressions. Merge/deploy safe passing slices through the normal protected workflow and verify exact production URL/SHA.
6. Update this same canonical ledger after each meaningful milestone. Do not claim 100% or LIVE without complete evidence.


## Uploaded ZIP reconciliation and Rev15 implementation check — 29 December 2026

### Authoritative source and release

- Latest Main: `f72fd440e1a9b87954f2ecb5997ad5c1917845de` in `shihabTech05/Corporate-eReturn`.
- Uploaded `corporate-ereturn (12).zip` SHA-256: `0e89f15c20d30a693ef5506129cebf2a46dfdff48f848d5a19760f46c30b3fe1`.
- Exact Git blob comparison against that Main: all 369 non-`.aistudio` files present in the ZIP match; eight Main files are absent: `.env.example`, `bun.lock`, and the six `src/assets/taxpayer-services/service-*-hover.svg` files. No extra or mismatched project files were found. Use complete Main for any further work; treat generated `.aistudio` logs/media as references only.
- Main workflow run `52433645064` completed successfully: locked install, type check, regression tests, Angular Pages build, browser acceptance, release-record verification, artifact upload and deploy all passed.
- The public `release.json` was opened in Chrome and returned `{"commit":"f72fd440e1a9b87954f2ecb5997ad5c1917845de"}`, matching Main. This verifies the release marker, not completion of every user-flow requirement.
- PR #47 remains open and unmerged, head `8f7b6a7386c502a5bbb09daa225cd63095c0e276`, base `b87d6351e7b05e7985817270c804906fc0df4972`, mergeability currently unavailable (`null`). Preserve it paused and do not modify or merge it.

### Rev15 implementation evidence

- The dashboard now presents a distinct Individual eReturn entry. Its action opens the standalone Rev10 regular-return prototype with `context=individual`; that context includes the Employment income head and uses the separate `individual|assessmentYear` storage context.
- `/revised-return` now loads the standalone `IndividualRevisedReturnComponent`, outside the corporate shell. Individual revision draft keys use `individual::TIN::assessmentYear`; helpers filter corporate legacy keys and do not rewrite the corporate draft store. Unit tests cover isolation, seven heads, validation, diffing and save/load/delete behavior.
- The Rev10 return review now exposes a local review confirmation and the individual revised-return route. This remains browser-local prototype behavior, not NBR filing/payment.
- Third-level signed note amounts are recursively rolled into parent/child note summaries and the auditor full-view amounts. Unit tests cover third-level signed roll-up.

### Remaining work and status

- **Individual regular return — PARTIAL.** The seven stages and Employment are present. `r-next` validates Assessment only; later stages can still be entered without stage-specific validation. `r-confirm-local` checks Assessment only, so it can mark the review confirmed before validating all required return content. Draft/reload and all seven stages need an end-to-end browser journey with exact field-audit conditions.
- **Revised individual return — PARTIAL.** The route, separate local storage and revision rules exist. The current component can load a local individual draft or accept original return identity/values manually; it has no authoritative submitted-return lookup. Revision unit tests exist, but no dedicated `/revised-return` browser acceptance case was found. Verify create/edit/review/save/resume/cancel/discard/delete and isolation through browser acceptance. Keep the original record immutable and label any confirmation as local review.
- **Corporate audit — PARTIAL.** Recursive note roll-up now reaches Notes and the auditor full view. End-to-end linkage from statement calculation row through first/second/third-level notes into statement totals, computation and final report is still not proven. Test signed current/prior amounts, save/reopen and avoid double counting.
- **Field and tax evidence — UNVERIFIED.** The 168-row registry still has 124 rows not reconfirmed from current 2026 evidence. Conditional show/hide, enable/disable, conditional requiredness and conditional validation remain unproven across all 168 rows. Do not treat successful CI or the release marker as full tax/field parity.
- **Live user journey — UNVERIFIED beyond entry boundary.** The production release marker matches Main and the deployed workflow’s browser acceptance passed. A read-only browser inspection reached sign-in but did not enter an account; no authenticated end-to-end flow was independently observed in this audit.

### Resume from here

1. Start from complete Main `f72fd440e1a9b87954f2ecb5997ad5c1917845de`; preserve its lockfile and all eight files absent from the ZIP. Keep PR #47 separate and paused.
2. Fix and test stage-specific individual validation, direct-stage navigation, full Return View review and local confirmation semantics across all seven stages.
3. Add dedicated browser acceptance for the individual revision journey and all local draft recovery/isolation transitions. Do not invent submitted-return API behavior.
4. Prove the corporate statement → three-level note → computation → report chain with signed values and persisted reload.
5. Continue current-source field/condition verification and maintain an atomic denominator; mark unknown tax/legal behavior UNVERIFIED.
6. Run the existing checks plus focused new browser tests, release only safe passing slices through the current workflow, and verify each deployed SHA.
7. Update this same ledger after the next milestone; use one complete Rev16 Gemini prompt targeted at the outstanding items above rather than rerunning completed work.

## Uploaded ZIP 14 and current Main reconciliation — 29 December 2026

### Authoritative source and release state

- Uploaded ZIP SHA-256: `d686258adae25edfba4edad35a2ba905c9e439c42923169490cd66ae39911740`.
- Latest repository Main inspected: `c166422e0c710e95b3adec990d41a23c6ca63e26` (`feat(balance-sheet): update balance sheet amount calculations and readiness UI`).
- Compared 372 non-`.aistudio` ZIP files against that Main. 370 are exact Git-blob matches; two differ: `public/corporate-ereturn-interactive-prototype-rev10.html` and `src/app/features/individual-return/individual-revised-return.component.html`. Eight Main files are absent from the ZIP: `.env.example`, `bun.lock`, and six `src/assets/taxpayer-services/service-*-hover.svg` files. No extra source paths were found. The revised-return HTML mismatch includes Main's `er-ind-rev-table` class; the Rev10 prototype also needs exact-head reconciliation. The ZIP is not a 1:1 copy of Main.
- Main workflow run `52444475624` failed. Locked install, type check, 128/128 regression tests, and Angular Pages build passed. Browser acceptance failed at `scripts/browser-acceptance.mjs:1370` because the captured app errors included `http://127.0.0.1:35687/Corporate-eReturn/favicon.svg (net::ERR_ABORTED)`; deployment was skipped. The later individual journey case did not run in this attempt.
- Public production `release.json` was opened in Chrome and returned `{"commit":"f72fd440e1a9b87954f2ecb5997ad5c1917845de"}`. Production's marker remains at f72, behind Main c166; do not claim the c166 changes are live.
- PR #47 remains open and unmerged, head `8f7b6a7386c502a5bbb09daa225cd63095c0e276`, base `b87d6351e7b05e7985817270c804906fc0df4972`, mergeable false. Keep it separate while reconciling against current Main.

### Progress present in ZIP 14 / Main c166

- **Individual regular return — PARTIAL, meaningful progress.** The Rev10 flow now has a readiness panel, checks Assessment, Income, Rebate, Expenditure, Assets, and Payment before local review confirmation, and disables confirmation while those sections fail. Browser acceptance case 14 covers the seven income heads, six-stage validation, readiness, local confirmation, and invalidation. It is in source, but the current workflow failure prevented that browser case from being certified.
- **Corporate audit — PARTIAL, meaningful logic progress.** Recursive signed third-level note totals now feed Balance Sheet, Income Statement, Cash Flow, computation and report display. A 384-line `note-linkage.integration.test.ts` covers signed current/prior totals and double-count prevention. Main's regression suite passed 128/128; the browser journey for the chain remains unverified because acceptance stopped earlier.
- **Individual revised return — PARTIAL.** The individual-only route and local isolation remain present. Main adds the responsive table class; the ZIP's revised-return template differs from Main, so reconcile this small markup change before treating the ZIP as exact.
- **Fields/tax requirements — UNVERIFIED beyond prior ledger.** The current embedded audit still carries the earlier 168-row registry status (124 rows not reconfirmed). This upload does not provide new official-source evidence or complete conditional-behavior acceptance.

### Remaining work and resume order

1. Reconcile the two differing files against current Main and restore the eight omitted Main files/lockfile before using the ZIP as a source. Keep approved UI and existing feature behavior.
2. Diagnose the favicon `ERR_ABORTED` browser-acceptance failure. Preserve the assertion unless evidence proves the abort is an expected harness navigation; then run the exact-head browser workflow until the full suite, including the new individual journey, passes.
3. Prove individual entry → all six data sections → review → local confirmation, with draft/reload and invalidation recovery. Keep local prototype confirmation distinct from an authoritative NBR filing.
4. Prove the corporate statement → Level 1/2/3 note → computation → auditor report chain in browser acceptance with signed current/prior values and persistence/reopen, without double counting.
5. Finish the individual-only revised-return lifecycle and isolation checks. Keep original-return lookup and legal/tax rules UNVERIFIED where no authorized backing service or current source exists.
6. Complete the remaining 124/168 field-row confirmations with current source evidence and an atomic acceptance denominator.
7. Release only after required checks pass; verify the exact production URL and deployed SHA, then update this same ledger again. Do not merge PR #47 blindly.

## Uploaded ZIP 15, current Main, and successful release — 29 December 2026

### Authoritative source, exact comparison, and release

- Uploaded ZIP SHA-256: `73ccccac9a5cfce51af696e9ab7c592ad7b6b742955ada61f059b866bdc703bf`.
- Current `main` is `f2f698e525e6f562c84ced74245385eaabb1ded5`, parent `65c860c11ace80aa0ae1451d4fa4e56250f59586`. GitHub's branch endpoint reports `main` as `protected:false`; do not describe a protected review gate as active.
- Exact Git-blob comparison: all 375 non-root-`.aistudio` project files included in ZIP 15 match Main; no mismatched or extra source files were found. Eight Main files remain absent: `.env.example`, `bun.lock`, and six `src/assets/taxpayer-services/service-*-hover.svg` files. ZIP 15 corrects ZIP 14's two file mismatches and adds three `public/assets/aistudio/` reference snapshots. Start from refreshed Main and retain the eight omitted files; do not treat AI Studio reference documents as runtime code.
- Main workflow run `52452678655` passed. Job steps show locked dependency install, type check, regression suite, Angular Pages build, browser acceptance, release record, artifact upload, and Pages deployment all PASS. Regression output: 129 tests, 26 suites, 0 failures. Browser acceptance reports: `Browser acceptance passed for desktop and mobile.`
- Public production `release.json` was opened in Chrome and returned `{"commit":"f2f698e525e6f562c84ced74245385eaabb1ded5"}`, matching current Main. The deployed marker is verified. The workflow's browser acceptance passed against the built candidate; this audit did not manually repeat every public-site journey.
- PR #47 remains open and unmerged, head `8f7b6a7386c502a5bbb09daa225cd63095c0e276`, base `b87d6351e7b05e7985817270c804906fc0df4972`, mergeable false. It is stale and separate from current Main; keep it untouched.

### Progress present in ZIP 15 / Main f2

- **Source parity — PASS for included files.** Compared with ZIP 14, the two mismatched HTML files now match current Main. Eight omitted Main assets/config files remain absent from the archive.
- **Individual regular return — browser acceptance PASS.** Case 14 checks the individual route/context, Employment among seven heads, corporate-field exclusion, Assessment and Income gating including an invalid vehicle-month count, Payment validation, six-section readiness, local confirmation across reload, confirmation invalidation after edits, storage separation and mobile overflow at 390px. This is end-to-end prototype coverage for the exercised path; it does not certify all 168 field-registry rows.
- **Corporate nested-note chain — browser acceptance PASS for exercised path.** Case 15 verifies a signed Level 1 → Level 2 → Level 3 Income Statement note after reload, prevents a stale parent scalar from double-counting, checks the Income Statement and auditor report note summary, and checks income-computation turnover. Unit coverage also tests signed totals across Balance Sheet, Income Statement, Cash Flow, computation and report tree. These are local simulation fixtures, not official-tax validation.
- **Individual revised return — local prototype lifecycle acceptance PASS.** Case 16 checks invalid original fields and negative income, manual original-record entry, separate revision draft, reason validation, signed before/after changes, save/reload/resume, cancel/discard, local confirmation persistence across reload, view/delete, Bengali toggle, corporate-storage isolation, and 390px/320px overflow. No authoritative submitted-return lookup or NBR revision submission exists; the original return in this browser case is manually entered test data.
- **Revision mapping — meaningful implementation progress.** Main f2 adds mappings for local Rev10 iBAS++, employment allowances/non-cash items, rent, agriculture, business, other-source net amounts and TDS aliases, with a dedicated unit test. That test verifies the fixture mapping; it does not certify the tax/legal treatment of every input. Crosswalk these mappings with current official sources before marking tax rules PASS.
- **Current field evidence — UNVERIFIED.** The canonical 168-row registry still has 124 rows not reconfirmed from current evidence. Passing CI and the exercised browser journeys do not close those rows or establish an overall project percentage.

### Remaining work and resume order

1. Continue from current Main `f2f698e525e6f562c84ced74245385eaabb1ded5`. Preserve all passing implementation and tests; restore the eight Main files omitted from ZIP 15 if using the archive as a working source.
2. Reconcile all newly added revised-return mapping aliases with current Bangladesh tax/NBR sources and the actual Rev10 field schema. Keep unsupported legal interpretations UNVERIFIED; do not infer tax treatment from a fixture test.
3. Complete the remaining 124/168 field-registry evidence checks, including conditional visibility, enablement, requiredness, validation, repeatable entries and dependency effects, with a deduplicated atomic denominator.
4. Retain the passing browser cases 14–16 and 129/129 suite. Add focused acceptance only for specific unmet requirements, including any revised-return original-record selection contract that is supported by the prototype; do not invent an API or real submission.
5. If claiming LIVE user-flow verification, exercise the deployed public URL for the relevant browser journey in addition to matching `release.json`; distinguish that from CI browser acceptance.
6. Keep PR #47 untouched while stale/non-mergeable. Record the observed `main protected:false` state accurately; do not claim a protection or approval that is not enforced.
7. Update this same canonical ledger on the next milestone and preserve the current production SHA and passing evidence.


## Uploaded ZIP 16 reconciliation and current release — 29 December 2026

### Source parity and deployed state

- Latest uploaded archive SHA-256: `722ee7ead180ab08f0054d927372cd47a6ee3dec1997d3d9cd74962accea9e5d` (90,290,681 bytes). Latest Main is `7fc9cafdb04bde65bf612b1c27064f37c35879ee` in `shihabTech05/Corporate-eReturn`; the commit adds accessible labels and associations in the balance-sheet notes breakdown modal.
- Exact Git blob comparison: all 378 project files included in the archive match Main; 0 mismatches and 0 extra paths. Eight Main files are absent from the archive: `.env.example`, `bun.lock`, and `src/assets/taxpayer-services/service-{ereturn,etds,etin,psr,support,trms}-hover.svg`. The upload is exact for included files but is not a complete repository snapshot. Use current Main and retain these eight files for any implementation.
- Compared with the prior upload, 367 existing files are unchanged, 8 files changed, and 3 `public/assets/aistudio/` reference files were added. Changed files: `public/corporate-ereturn-interactive-prototype-rev10.html`; `scripts/browser-acceptance.mjs`; `src/app/features/audited-accounts/shared/statement-breakdown-modal/statement-breakdown-modal.component.html`; `src/app/features/balance-sheet/notes-breakdown-modal/notes-breakdown-modal.component.html`; and the revised-return component HTML/TS, rules and rules test. The added AI Studio documents are project references, not runtime code.
- Main workflow run `52461896692` passed frozen dependency install, type check, 130 regression tests across 26 suites with 0 failures, Angular Pages build, desktop/mobile browser acceptance, release record, Pages artifact upload and deploy. The log says `Browser acceptance passed for desktop and mobile.` The build still reports non-blocking budget warnings: initial bundle 1.84 MB versus a 1.50 MB budget, and portal-entry component styles 42.88 kB versus a 24.00 kB budget.
- Public production `release.json` was opened in Chrome and returned exactly `{"commit":"7fc9cafdb04bde65bf612b1c27064f37c35879ee"}`, matching Main. This verifies the deployed marker. The audit did not manually repeat every public end-to-end journey; CI browser cases ran against the built candidate.
- PR #47 remains open, unmerged and non-mergeable (`mergeable:false`), targeting `main`. Preserve it untouched; do not merge it as part of this audit. GitHub's Main branch endpoint reports `protected:false` and required status-check enforcement off. Do not claim an active protection gate or change branch settings.
- Case 14 remains the individual regular-return browser journey; ZIP 16 extends it with resident/non-resident conditional visibility and stale-value resets, optional TIN validation, Partner of a Firm share percentage validation, and Return View TIN/IT-10B reflection. Case 15 continues the signed corporate Level 1→2→3 note chain and report/computation checks. Case 16 now verifies local individual draft prefill, exclusion of a corporate local draft, local-only/NBR disclaimer, capital gain and rebate/expenditure totals, editing a confirmed revision back to draft, and a dirty-edit discard path back home. These exercised paths are not all-field or full legal-parity certification.
- ZIP 16 removes the corporate-context revised-return draft entry in the standalone Rev10 prototype and points users to the individual-only revision route. The Angular revision screen remains local browser state: no NBR submitted-return lookup or real revision filing exists. The new local-draft summary reads taxpayer name/TIN, all seven income heads, TDS, rebate base and expenditure totals. Its Capital Gain summarizer covers 13 Rev10 categories in fixture tests; this proves implementation mapping against local draft shapes, not statutory tax treatment.
- The current canonical audit ledger is version 117 before this append. Its 168-row individual field registry still has 124 rows not reconfirmed from current evidence. This is 73.8% of that registry unconfirmed, not a project-wide completion percentage. No deduplicated whole-project denominator across every field, condition, calculation and journey is certified.
- The project remains a browser-local simulation without real NBR, API/SQL, payment, OTP delivery, authoritative submitted-return retrieval or server persistence. Do not call a local review confirmation an actual filing.

### ZIP 16 progress

- **Source match — PASS for files present.** All 378 included project files match Main. Retain the eight Main files omitted from the archive.
- **Individual regular return — PARTIAL, expanded evidence.** Existing case 14 still checks individual context, seven income heads, six-section readiness, local confirmation/reload and mobile overflow. ZIP 16 extends acceptance with residency/country dependencies and reset behavior, optional TIN format, IT-10B selection, Partner-of-Firm share validation and Return View reflection. The full 168-row registry remains open.
- **Corporate audited accounts — PARTIAL.** Existing case 15 still covers one signed three-level Income Statement note chain after reload and checks its report/computation summary. ZIP 16 adds associated ARIA labels to statement amount fields and notes modal bank-loan/shareholder controls. Full source-backed corporate field and calculation parity remains unverified.
- **Individual revised return — PARTIAL, expanded evidence.** Unit coverage reconciles local individual data for all 13 Capital Gain category shapes and pre-fills name, TIN, income heads, TDS, rebate base and expenditure while excluding a corporate context. Browser case 16 exercises individual-only listing and load, reason/before-after review, persistence, edit/discard/delete, Bengali, corporate storage isolation and mobile overflow. Source values remain local/manual, not verified NBR records.
- **Tax/legal behavior — UNVERIFIED where not tied to current authoritative sources.** Passing fixture tests establish code behavior for fixtures. They do not establish the legal amount, taxability or treatment. Cross-check the 13 capital-gain branches and remaining tax rules with current official Bangladesh sources.
- **Overall completion — NOT CERTIFIED.** CI and deployment are green, but selected cases and a matched release marker do not prove complete individual, corporate and revised-return user flows. There is no defensible project-wide percentage without a complete deduplicated requirement matrix.

### What is done

- Refreshed the exact latest Main tree and compared every archive-included project file to it.
- Confirmed current Main's build/test/browser acceptance/deploy workflow and verified the public release marker against the exact Main SHA.
- Reconciled ZIP 16 progress against ZIP 15 and identified source changes and missing Main files.
- Updated the canonical Gemini execution prompt to Rev18 with this evidence and the next work order.
- No application code was changed during this audit.

### Resume from here

1. Start from current Main `7fc9cafdb04bde65bf612b1c27064f37c35879ee`; retain `.env.example`, `bun.lock`, and all six hover SVG files absent from the archive. Do not replace Main with the ZIP as a full working tree.
2. Preserve the passing 130-test workflow and browser cases 14–16. Keep PR #47 paused and untouched; do not invent branch protection.
3. Use current official Bangladesh tax sources to confirm the 13 Capital Gain mappings and any remaining calculation/legal rules. Mark unsupported items UNVERIFIED; fixture arithmetic is not legal evidence.
4. Reconcile the 168-row individual registry, with 124 rows still not reconfirmed, and define a deduplicated cross-journey atomic denominator for individual return, corporate audited accounts and individual-only revised return.
5. Close demonstrated journey gaps with focused acceptance for source-backed field dependencies, save/resume/reload, review/confirmation, signed nested-note propagation and revision recovery. Do not add real backend/NBR behavior absent an authorized contract.
6. After each safe implementation slice, preserve existing UI/contracts, pass applicable exact-head checks, release through the actual workflow and verify public URL, SHA and affected flows. No code release is needed for this audit because no application code changed.
7. Continue this same ledger at its next version after the next implementation milestone. Use the complete Rev18 prompt, not the older embedded Rev17 snapshot.


## ZIP 19 reconciliation and expanded journey acceptance — 29 December 2026

### Source parity and deployed state

- Latest uploaded archive SHA-256: `8aa023c1fef0cd78812aa8908423f410af899964d8aa3b95748b81905a38b12d` (90,969,054 bytes). Latest Main is `4ee2c0c0b4546f66c44e1804d8e5a61618cd1e7a`, parent `7fc9cafdb04bde65bf612b1c27064f37c35879ee`, in `shihabTech05/Corporate-eReturn`. The commit lazy-loads routes, extracts the existing auth/help UI into components, tightens the Rev10 path setter, and extends browser acceptance.
- Exact Git-blob comparison against Main: all 384 project files present in ZIP 19 match Main; 0 mismatches and 0 extras. Eight Main files are absent: `.env.example`, `bun.lock`, and the six `src/assets/taxpayer-services/service-*-hover.svg` files. Use complete Main and retain these eight files.
- Compared with ZIP 16: 371 common files are unchanged, 7 existing files changed, 6 files were added, and no files were removed. Changed paths: `public/corporate-ereturn-interactive-prototype-rev10.html`; `scripts/browser-acceptance.mjs`; `src/app/app.routes.ts`; `src/app/features/entry/portal-entry/portal-entry.component.html`; its `.scss` and `.ts`; and `src/app/shared/styles/design-tokens.test.ts`. Added paths: one `public/assets/aistudio/` Rev18 reference paste and five portal auth/help component files (`portal-auth-view` HTML/SCSS/TS, `portal-help-drawer` SCSS/TS). The help drawer and auth UI already existed inline in ZIP 16; this is component extraction, not a newly introduced help/auth flow.
- `app.routes.ts` retains the same route paths and route-specific guards/data while loading feature components with `loadComponent`. The standalone Rev10 setter now rejects `__proto__`, `constructor` and `prototype` path segments and creates missing object path nodes. This is a local data-path guard; no backend or new authentication/security infrastructure was added.
- Main push workflow run `52470339608` passed frozen dependency installation, type check, 130 regression tests across 26 suites with 0 failures, Angular Pages build, desktop/mobile browser acceptance, release record, artifact upload and deployment. The log reports `Browser acceptance passed for desktop and mobile.` Sass, Node `punycode`/`url.parse`, and GitHub Actions Node-runtime deprecation warnings remain non-blocking. The run log does not report the earlier initial-bundle/portal-style budget-exceeded warnings.
- Public production `release.json` returned exactly `{"commit":"4ee2c0c0b4546f66c44e1804d8e5a61618cd1e7a"}`, matching Main. The public root loaded the `Taxpayer Services — Corporate eReturn` page and service cards. This verifies release marker and page entry, not every live user flow; the journeys below are covered by CI acceptance against the build.
- PR #47 remains open, unmerged, and non-mergeable, head `8f7b6a7386c502a5bbb09daa225cd63095c0e276`, base `b87d6351e7b05e7985817270c804906fc0df4972`. It was last updated on 28 December. Keep it paused and untouched. Current Main reports `protected:false` and required status-check enforcement off; do not claim or introduce branch protection.

### ZIP 19 progress

- **Source match — PASS for included files.** All 384 archive-included project files match Main; eight Main files are absent from the archive.
- **Individual regular return — PARTIAL, materially broader browser evidence.** Case 14 now drives Assessment → Income → Rebate → Expenditure → Assets & liabilities → Payment → Return View. It checks that negative rebate, expenditure, asset and payment inputs block advancing, then supplies valid values and checks readiness (6/6), IT-10B, TIN, rebate category, expenditure total, asset count and previous-year net wealth in the review. It confirms local review, reloads and checks persistence, edits Payment and checks confirmation invalidation, verifies individual storage separation and checks 390px overflow. This is one strong local simulation journey, not proof of every registry row or legal calculation.
- **Corporate audited accounts — PARTIAL, broader signed chain coverage.** Case 15 now checks nested Level 3 note roll-up for Balance Sheet Note 11 (current/prior 300,000/200,000) and Income Statement Note 17 (100,000/80,000), excluding stale parent scalars. It checks Cash Flow D and G arithmetic and reconciliation to Balance Sheet cash, report full-view sections and note summary, plus computation turnover. This is fixture-based browser evidence for these paths, not full corporate field/legal parity.
- **Individual revised return — PARTIAL.** Case 16 and the 13-category local Capital Gain summary/prefill work from ZIP 16 remain present. Corporate data stays excluded from the revision screen and legacy corporate revision state is preserved. Source values are local/manual, not verified NBR records.
- **Portal/auth UI — implementation match, behavior preservation still required.** The existing inline auth and help content is now split into components and route feature loading is lazy. Preserve the prior approved portal UI, labels, controls, copy, interactions, focus behavior, responsive states and service routes. Do not treat the refactor as authorization to add a help feature or new auth/security behavior.
- **Tax and field evidence — UNVERIFIED where not cross-checked.** The canonical 168-row individual registry still reports 124 rows not reconfirmed from current source evidence. The new browser checks validate exercised prototype behavior but have not been mapped to and reconciled with every registry row. Keep this field-only ratio at 73.8% unconfirmed; do not produce a project-wide percentage without a deduplicated cross-journey denominator.
- **Overall completion — NOT CERTIFIED.** The latest source match, green workflow and selected browser cases do not prove all individual, corporate and revised-return requirements complete. The project is still a browser-local simulation without NBR filing, authoritative return lookup, API/SQL, payment, OTP delivery or server persistence.

### What is done

- Refreshed latest Main and its parent, compared all ZIP 19 project files to exact Git blob IDs, and compared ZIP 19 against ZIP 16.
- Verified passing exact-head workflow `52470339608`, its 130/130 tests, 26 suites, browser acceptance and deployment.
- Opened the public release marker and root page; the deployed SHA matches Main `4ee2c0c0b4546f66c44e1804d8e5a61618cd1e7a`.
- Identified current implementation changes and expanded evidence for all six individual data stages plus key corporate signed note/report/computation paths.
- Updated this ledger to version 119 and generated the complete Rev19 Gemini prompt.
- No application code was changed during this audit.

### Resume from here

1. Start from Main `4ee2c0c0b4546f66c44e1804d8e5a61618cd1e7a`; preserve its lazy routes, local path guard, extracted auth/help components, expanded acceptance and all existing behavior. Retain the eight files absent from ZIP 19.
2. Preserve passing workflow `52470339608` and cases 14–16. The case 14 path now visits all seven UI stages; close remaining source-backed fields/conditions and prove recovery states without repeating the already-covered negative-input and review checks.
3. Continue the 168-row registry reconciliation from the current canonical ledger. 124 rows remain unconfirmed until each is mapped to current field/source/conditional evidence. Keep a separate deduplicated denominator for corporate and revised-return requirements.
4. Cross-check the 13 Capital Gain mappings and all affected calculation rules against current official Bangladesh tax sources. Fixture/browser arithmetic does not establish legal treatment.
5. Preserve the expanded corporate Note 11/17 signed roll-up, Cash Flow, full-report and computation checks. Add more cases only for a concrete uncovered source-backed statement/report requirement.
6. Review auth/help extraction and lazy loading for route, visual, EN/BN, keyboard/focus and responsive parity against ZIP 16 and approved references. These files refactor existing UI; add no unrequested help/auth/security feature.
7. After any implementation, pass applicable exact-head checks, release a safe slice through the actual workflow, verify public URL/SHA and affected user flows, and update this same ledger again. No code release is needed for this audit because no application code changed.


## Staging audit resumed — 29 December 2026

The user reopened the connected Chrome staging session. The authenticated account is in corporate context with assessment year 2026–27. The latest user-provided source is ZIP 19, already compared against Main in the preceding checkpoint. This entry records a partial fresh staging pass, not completion of the requested comprehensive live-to-project audit. No taxpayer identifiers or account-specific values are included here. No forms were saved or submitted.

- **Assessment — observed:** scheme selection; income-year modes; residency; five main-source locations; CSR, donation, SIT, exempt and taxable-income choices; six corporate income heads; foreign and voluntary-disclosure flags; business type, IPO/bank-transfer conditions, business nature, DVC and repeatable BIN. Selected values reflect the existing account and are not rules. Conditional effects and validations were not retested in this pass.
- **Audited accounts — observed:** existing workspace exposes auditor report, balance sheet, income statement, cashflow, changes in equity, notes and report view. Balance sheet provides current and prior columns, assets, equity and liability sections. Income statement exposes revenue, costs, other income, operating, financing, WPPF, tax and profit subtotals.
- **Notes — observed:** index and schedule views include an existing three-level synthetic note. Two leaf values 17 and negative 9 plus 23 and 14 correspond to parent current/prior totals 40 and 5. This is an observation of displayed existing data, not an interactive test of entry, saving, propagation or all note types.
- **Cashflow — observed:** labels identify D as A+B+C and G as D+E+F. Displayed totals were zero; this is not a nonzero calculation test. Changes in equity displays managed fields and columns and current/prior financial-year rows.
- **Income computation — observed:** professional name, designation and registration fields, turnover and profit before tax, separate income and expense groups, inadmissible/admissible expenses and allowable entertainment group. No values edited or saved.
- **Remaining:** individually audit all specified regular, corporate and individual-only revised-return flows against live or available reference evidence, including field options, conditions, validations, calculations, recovery and downstream mapping; compare with ZIP 19 and record row-level evidence. The connected account is corporate; do not infer individual behavior from it. Keep user data and existing staging records intact. Then provide concise status, remaining plan and complete Gemini prompt.


## Live audit continuation — individual priority — 29 December 2026

User directed individual first, then corporate. The available signed-in staging session is a corporate taxpayer context; account menu showed no individual-context switch. Individual regular and revised-return live inspection requires a suitable individual staging session. The corporate observations below are a partial audit and must not be presented as a complete live-to-project comparison. No taxpayer-specific values were recorded in this entry; no data was saved or submitted.

- Corporate assessment business-type picker displayed parent categories tobacco, bank/insurance/finance, mobile operator and others. Bank/insurance/finance and others each expanded to publicly traded and non-publicly traded. No subtype was selected or saved.
- The auditor-report full view showed a navigation index, report, statements and nested notes. An existing synthetic three-level note was visible and a balance-sheet row referred to an existing signed note; this is display evidence, not proof of save/link lifecycle.
- On income computation, the designation menu offered registered chartered accountant, cost and management accountant, and income tax lawyer with practitioner/advocate subtypes. Opening the first separate-income Manage Fields control displayed a dialog with existing disabled choices and optional Rental Income, Capital Gain and Other Source selections. This later observation clarifies the older inconclusive attempt: the dialog can open in the current session; full selection and save behavior remains untested. Appendix 10 showed bilingual controls, print, certificate and computation table; no print or save.
- Live staging exposes Company Return View (IT-11GHA) with taxpayer/business information, income/tax/payment sections, benefit, bank/director/associated-concern and financial-statement sections. It also exposes Statement of International Transactions with declaration, Part I and II, transaction tables and save. The latest archive's Angular route table and searched active source / Rev10 prototype contain no identified corresponding company-return-view or international-transaction screen. Treat these as source-inspection gaps pending full route/component and requirement reconciliation, not proof of every missing field or tax rule.
- Corporate staging shows a Revised Return link. In the current account/year it displayed “No Data Found” and said the regular return had not been submitted. This does not prove individual eligibility or revised-return behavior. The user explicitly restricts revision to individual context in our project; preserve that decision.
- Latest individual revised-return implementation is a browser-local manual-entry/prefill and before-after workflow. Its source explicitly states tax-liability recomputation, statutory eligibility and official submission are unverified. Do not describe it as verified against the live revised-return journey.
- Resume from here: obtain individual staging session, inspect regular assessment → income → rebate → expenditure → assets/liabilities → tax/payment → return view and revised-return eligibility/behavior using safe read-only or reversible actions, crosswalk exact observations to existing PDF/registry and latest project, then return to corporate gaps. Keep source, current staging behavior and project implementation distinct. Preserve all existing staging data.


## Regular eReturn review and corrected journey naming — 29 December 2026

The user reconfirmed the intended project journeys: Regular eReturn is the individual return; Audited Accounts is the corporate journey. Audit the Regular eReturn route in the available session and use the previously supplied individual screenshots and individual observations; do not insist on switching accounts merely because both paths appear in one session. The currently displayed Regular eReturn nevertheless uses a company taxpayer context: its return view labels IT-11GHA for a company and assessment displays corporate business details. Therefore its currently observed options are evidence for that context only, not proof of every individual-specific field and conditional rule.

- Assessment Continue opened Income Details without changing an entered value. It showed income links for financial assets, rent, agriculture, business, capital gain, other sources, foreign income, exempt income and voluntary disclosure, with selected stages Assessment, Income, Donation, Tax & Payment and Return View. Other assessment-year/context screens can differ.
- Financial Assets: in the current context, Interest/Profit (Bank/FI) has bank/FI, account type, branch, account number, gross interest/profit, fees, TDS and year-end balance; an existing displayed entry produced net income equal to gross less fees. Selecting Add Another Type revealed the category selector. A temporary category selection was not saved. This is bounded screen evidence, not full legal or persistence proof.
- Capital Gain: the existing Signing Money / Other benefits screen showed property description, acquisition date, area and unit, developer, agreement number and date, receive date, gross amount and source tax. The latest prototype's capital-gain schema contains these fields (keys assetDescription, acquisitionDate, area, areaUnit, developerName, agreementNumber, agreementDate, receiveDate, grossAmount, tds). This checks field presence, not requiredness, validation, calculations or submission parity. The current context's type selector contains ten options and is not sufficient evidence for the individual option list.
- House Property: live form showed simultaneous Residential and Commercial columns for area rented, rental period, annual rent, rent received, tenant charges, vacancy allowance and totals, followed by ownership, service charge, deductions and special rental income. The latest Rev10 prototype schema instead defines one useType selector and single values for those measurements. This is a concrete data-model/interaction parity gap for mixed-use property; confirm individual reference and preserve both sets, migration and downstream totals when fixing. No values were entered or saved in this observation.
- Agriculture: current session displayed special agricultural income and its Section 41(6) table with expense head, amount, TDS applicable, 50% TDS and total payable. These are screen labels, not validated formulas.
- Donation: current session showed a repeatable table with category, recipient, payer/receiver bank and account, receipt number/date and amount. Compare every field and conditional behavior to the prototype without assuming tax treatment.
- Tax & Payment showed tax computation, rebate, minimum tax, surcharge, other amounts, payment status, source tax, advance tax, refund adjustment and final payable. Return View from this context opened company IT-11GHA. Read-only display is not proof of calculation boundaries or individual Return View.
- Continue from the individual screenshot corpus and existing registry plus accessible live Regular eReturn, then finish corporate audit. Compare project behavior against exact reference context, classify fields, options, dependencies, validations and formulas as observed / missing / unverified. Do not treat the existing broad CI cases as complete field-level acceptance. No user-provided screenshots need re-uploading.


## Business-income options comparison — 29 December 2026

Regular eReturn in the available staging context exposes Business or Professional Income (with TDS) with fifteen subtypes. The inspected Rev10 `regularBusinessTds` list has eleven options. Six staging choices have no equivalent named option in that list: C & F Agency (TDS U/S 122), Export (TDS U/S 123), Foreign Income Agent Services (TDS U/S 124), Real State or Land Development Business (TDS U/S 126), Shipping Business (TDS U/S 132), and Any other Business / Service / Profession (with TDS). The prototype lists Commercial Motor Vehicle U/S 130 and Inland Shipping U/S 139, which were not visible in this staging branch; preserve them until individual-context/version applicability is verified. Other option labels differ and must be mapped, not silently renamed. This is a bounded option-list comparison, not proof of missing conditional forms, tax rates or statutory treatment. The menu was opened without selecting a leaf or saving. User confirmed regular eReturn = individual project journey; currently displayed staging taxpayer context still differs, so verify individual-specific applicability using the supplied individual references.


## Foreign income and voluntary disclosure comparison — 29 December 2026

Regular eReturn in the available staging context showed these bounded screen-to-source findings; no declaration was saved during this pass. The user-defined project priority remains individual first, corporate second, and the current staging context remains company-specific where applicable.

- **Foreign income — field gap:** live displayed Gross Foreign Income, Source of Income, Country of Origin as a select, Name of the Employer/Company, Amount of Foreign Tax Paid and Foreign Income, with Add More F.I. The latest Rev10 `rFields` schema for foreign income defines Country of earning as free text, Source of income and Gross foreign income; the inspected schema does not include employer/company or foreign tax paid. Check exact individual screenshot requirements, stored values, tax relief and review before defining calculations or requiredness.
- **Voluntary disclosure — field/interaction gap:** live displayed repeatable rows for Heads of Income (select), Particulars, Assessment Year of Earning and Net Income, plus a declaration checkbox concerning legitimate-source and pending-proceeding assertions. The Rev10 voluntary schema has a free-text income head/source, particulars, amount and First Schedule reference; the inspected prototype has no matching declaration wording. Reconcile individual screenshots and the current rule before implementing; do not imply a legal assertion has been made or invent submission eligibility.
- **Other income — bounded observation:** Fees for Technical Services displayed particulars, payment authority, date, gross amount, related expense, net income and TDS. A populated example displayed net income equal to gross less expense. This single rendered example does not prove all branch calculations, validations or downstream credit logic.
- **Tax-exempt categories:** the available staging account showed Rewards from Government, Income from Old Home, Income from Prize, Other Exemption under 6th Schedule Part 1 and Exemption by SRO. The prototype lists a different set. This comparison is context/version-sensitive: preserve existing options until the individual evidence and applicability are reconciled.
- **Review caution:** source `rSummary()` includes exempt entries in a generic “Declared income subtotal”; this is not by itself proof that exempt income enters taxable income or tax payable. Trace presentation and actual calculation separately before classifying a defect.

## Current source and release audit — 29 December 2026

- The newly supplied source SHA-256 is `cd1465e058cc9da212adcb1342de19f1a854f89fad98650dbfd2fcd9a8af067b`. Against GitHub Main `de7d9c05006012f957dec5ec02bfc4d9a8f57603`, all 387 included project files outside root `.aistudio` match Git blobs, with no mismatches or extras. Eight Main files are absent: `.env.example`, `bun.lock`, and the six service hover SVGs. Begin work from refreshed Main, retaining those files.
- Main workflow `52477704276`: dependency install, type check, 132 regression tests and Pages build passed; browser acceptance failed at `scripts/browser-acceptance.mjs:1147`, expecting Bengali “অনলাইন কর সেবা” while the captured landing content was English. The release record and production deploy were skipped. Investigate actual application language state, timing and harness before deciding the root cause; do not weaken the check.
- Public `release.json` returned `4ee2c0c0b4546f66c44e1804d8e5a61618cd1e7a`; the landing page loaded. Main is ahead of production, so do not claim its changes are live. Current browser observation of staging assessment was company-context only. No form data was changed or saved.
- PR #47 was open at `8f7b6a7386c502a5bbb09daa225cd63095c0e276`; GitHub returned null for current mergeability. Earlier evidence found conflicts; refresh before acting.
- **What is done:** compared the supplied source and Main, checked exact-head workflow evidence and production marker, reviewed latest canonical live observations and prepared the complete Rev21 Gemini prompt. No application change or release was performed.
- **Resume from here:** coordinate concurrent eReturn work; refresh Main and the latest ledger; diagnose and fix the failed Bengali acceptance and retest; confirm individual-source evidence for mixed-use rent, business TDS options, foreign income and voluntary disclosure; preserve existing draft values and all passing UI; complete individual regular and revised return then corporate audited accounts, validating each against source evidence. Independently back up pre-release Git history and source outside GitHub, verify checksum and restore, pass required tests, release safe slices, verify live SHA/journeys and update this ledger. Treat unsupported field rules and official filing as unverified.
