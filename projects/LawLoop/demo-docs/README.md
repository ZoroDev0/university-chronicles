# Demo documents

Five real, publicly published contracts for testing and demonstrating LawLoop. All are text-based PDFs (no OCR needed), downloaded on 2026-12-10 from their publishers.

Upload them in **Library → Upload**, attach one or more to a conversation, and ask the questions below. The "expected answer" column comes from the documents themselves, so you can check LawLoop's answer and its citations live.

| File | Publisher | Pages | Type | Licence / status |
|---|---|---|---|---|
| `01_CommonPaper_Mutual_NDA.pdf` | Common Paper | 2 | Mutual non-disclosure agreement | CC BY 4.0 |
| `02_UnifyApps_SaaS_MSA_APAC.pdf` | UnifyApps | 9 | SaaS master services agreement (Asia-Pacific, Indian law terms) | Publicly posted terms |
| `03_UnifyApps_SaaS_MSA_EU_USA.pdf` | UNIFYAPPS Inc. | 25 | SaaS customer agreement with DPA (EU/USA) | Publicly posted terms |
| `04_CommonPaper_Cloud_Service_Agreement.pdf` | Common Paper | 9 | Cloud service agreement with SLA | CC BY 4.0 |
| `05_GeM_General_Terms_and_Conditions_India.pdf` | Government e-Marketplace (GeM), Government of India | 33 | Public procurement general terms (GeM 3.0, v1.10) | Government publication |

The PDFs are not committed to git (see `.gitignore`), because two of them are third-party terms we do not have a licence to redistribute. Run `download.ps1` to fetch them again on another machine.

## Suggested questions

### 01 · Common Paper Mutual NDA (2 pages): a quick first demo
| Question | Expected answer |
|---|---|
| How long is confidential information protected? | For the "Term of Confidentiality" set on the cover page; trade secrets stay protected until they are no longer trade secrets under applicable law. |
| What may the receiving party use confidential information for? | Only for the "Purpose" stated on the cover page. |
| What is the governing law? | A blank in this template: it is chosen on the cover page. **A good refusal test**: LawLoop should say the document does not specify it. |

### 02 · UnifyApps SaaS MSA, APAC (9 pages)
| Question | Expected answer |
|---|---|
| How are disputes resolved? | The parties first try to settle; if not settled within 30 days of the first notice, the dispute goes to arbitration under Clause 10. |
| Where is the limitation of liability, and what does it say? | Clause 8, "Limitation of Liability". Ask LawLoop to quote it. |
| How are changes to payment terms handled? | Any change in payment terms caused by a Change Order must be agreed in writing. |

### 03 · UnifyApps SaaS MSA, EU/USA (25 pages)
| Question | Expected answer |
|---|---|
| When must invoices be paid? | Within 30 days of receipt, unless the Order Form sets a specific date. |
| What can the customer do if a warranty breach is not fixed? | If not fixed within 30 days of written notice, the customer may terminate the Order Form and recover a pro-rata share of prepaid fees. |
| How long does the customer have to object to a new sub-processor? | 10 days from the notice, on reasonable, documented data-protection grounds. |

### 04 · Common Paper Cloud Service Agreement (9 pages)
| Question | Expected answer |
|---|---|
| When can the customer terminate for SLA failures? | If the provider misses the SLA in two consecutive months, or in three months in any 12-month period; the customer gets a prorated refund of prepaid fees. |
| How are SLA credits applied? | Only to future invoices, and they expire if the agreement ends. |
| What is the liability cap in dollars? | Not stated: the multiplier is a blank on the cover page (a multiple of fees paid in the prior 12 months). **A good refusal test.** |

### 05 · GeM General Terms and Conditions (33 pages, India)
| Question | Expected answer |
|---|---|
| How are disputes under a GeM contract resolved? | By sole arbitration by an officer nominated as arbitrator by the Primary Buyer of the buyer organisation. |
| What happens to materials when the buyer terminates the contract? | The buyer may take finished, accepted material and components in the seller's possession, except what the seller elects to keep with the buyer's agreement. |
| Who is responsible for keeping login credentials secure? | The user must keep their User ID and password secure and confidential. |

### Multi-document demo
Attach **02** and **03** together and ask: *"Compare how the APAC and EU/USA agreements handle dispute resolution."* Each claim should cite its own document and page.

## Tips
- Upload before the presentation: indexing makes Gemini embedding requests.
- Click a citation to open the original PDF at that page with the quote highlighted.
- Always include one refusal question; a correct "the document does not say" is a key feature.
