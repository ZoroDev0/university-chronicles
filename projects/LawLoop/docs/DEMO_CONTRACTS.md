# Demo contracts

> **Update (2026-12-10):** the ready-to-use set is now in [`demo-docs/`](../demo-docs/README.md): five downloaded, text-based contracts with questions and expected answers, plus `download.ps1`. The UC San Diego link below now returns 404 and has been replaced there by the Common Paper Mutual NDA and the Government of India GeM general terms.

These are publicly available contracts for showing LawLoop. **None has been downloaded or ingested by this repository.** Download a contract yourself from its publisher, read the licence or terms on that page, and upload it through **Library → Upload**.

Check every link before a presentation; publishers move files. The verification column says what was confirmed on 2026‑12‑10.

| # | Contract | Publisher | Type | Pages | Verified |
|---|---|---|---|---|---|
| 1 | Master Services Agreement template | The Regents of the University of California (UC San Diego) | Services MSA, US public university | 4 | **Link dead (404) since 2026-12-10** |
| 2 | SaaS Master Subscription Agreement V2, APAC | UnifyApps | Commercial SaaS MSA | not measured | Link confirmed |
| 3 | SaaS Master Subscription Agreement V2, EU/USA | UNIFYAPPS Inc. (Delaware) | Commercial SaaS MSA | not measured | Link confirmed |
| 4 | Cloud Service Agreement (Standard Terms) | Common Paper (CC BY 4.0) | Standardised SaaS agreement | not measured | Link confirmed |
| 5 | MeitY cloud procurement or MSA guidelines | Ministry of Electronics and IT, Government of India | Government procurement terms | unknown | **Not confirmed** |
| 6 | ScanContract SaaS template | – | – | – | **Source not found** |

Page counts are given only where they were checked. LawLoop shows the real page count after upload.

---

## 1. UC San Diego, Master Services Agreement template

- **URL:** https://programsabroad.ucsd.edu/_files/master-services-agreement-template.pdf
- **Publisher:** The Regents of the University of California, on behalf of UC San Diego (revision dated 5.9.19).
- **What it is:** a short template the university uses to engage outside service providers. It is a good first demo because it is short, cleanly typeset and has numbered sections.
- **Demo questions:**
  1. What is the term of this agreement and how can either party terminate it?
  2. Who owns work product created under the agreement?
  3. What insurance must the service provider carry?
  4. Which law governs the agreement?
  5. Does the agreement contain a liability cap? *(A good test of refusal: if there is no cap, LawLoop should say it is not found and not invent one.)*

## 2. UnifyApps SaaS MSA V2, APAC

- **URL:** https://www.unifyapps.com/legal/apac/SaaS_MSA_V2.pdf
- **Publisher:** UnifyApps, the version for Asia‑Pacific customers.
- **What it is:** a full commercial SaaS subscription agreement: subscriptions, fees, data protection, warranties, indemnities, limitation of liability and termination.
- **Demo questions:**
  1. What is the limitation of liability, and what is excluded from the cap?
  2. When can the provider suspend the service?
  3. How long does the customer have to export data after termination?
  4. What are the payment terms and the consequence of late payment?
  5. Which courts or arbitration seat apply to disputes?

## 3. UnifyApps SaaS MSA V2, EU/USA

- **URL:** https://www.unifyapps.com/legal/eu-usa/SaaS_MSA_V2.pdf
- **Publisher:** UNIFYAPPS Inc., a Delaware corporation; the version for EU and US customers.
- **Why show it with #2:** the two versions share a structure but differ in jurisdiction-specific clauses. Attach both to one conversation to show multi-document comparison with citations to each.
- **Demo questions:**
  1. Compare the governing law clauses of the APAC and EU/USA agreements.
  2. Do the two agreements treat personal data or GDPR differently?
  3. Is the liability cap the same in both versions?
  4. Which agreement gives the customer more notice before a price change?

## 4. Common Paper, Cloud Service Agreement

- **Page:** https://commonpaper.com/standards/cloud-service-agreement/ (download the Standard Terms PDF there; version 2.1 was current when checked)
- **Source and licence:** https://github.com/CommonPaper/CSA, licensed CC BY 4.0, which permits reuse with attribution.
- **What it is:** a standardised cloud agreement drafted by a committee of more than 40 lawyers. It is split into a short Cover Page and incorporated Standard Terms, which makes it good for showing how definitions in one part govern clauses in another.
- **Demo questions:**
  1. What does the agreement mean by "Customer Content", and who owns it?
  2. What are the provider's security obligations?
  3. Under what circumstances is a party's liability not capped?
  4. What happens to fees already paid if the customer terminates for cause?

## 5. MeitY (Government of India): not confirmed

The Ministry of Electronics and Information Technology publishes cloud procurement guidance, including contractual terms and a master service agreement template for empanelled cloud providers. A direct, working PDF link could **not** be confirmed for this document. Before using it:

1. Search https://www.meity.gov.in for "Guidelines for Master Service Agreement" or "Contractual Terms for Cloud Procurement".
2. Or check the guidelines list at https://egovstandards.gov.in/guidelines-1.
3. Only use a PDF served from a `.gov.in` domain.

Suggested questions if you find it: *What data localisation requirements apply? What are the exit management obligations? What audit rights does the government department have?*

## 6. ScanContract SaaS template: source not found

No publisher or download for a "ScanContract SaaS template" could be found. Do not use a copy from an unknown source. Alternatives:

- Use the Common Paper agreement (#4) as the SaaS template.
- Use the **sample contract** offered on an empty Overview page. It is a synthetic 50‑page MSA bundled with LawLoop and labelled as sample data.

## Larger corpus (optional)

For evaluation work rather than live demos, the **CUAD** dataset (The Atticus Project, CC BY 4.0) contains 510 commercial contracts annotated across 41 clause categories: https://www.atticusprojectai.org/cuad. It is about 106 MB, and indexing many contracts uses embedding quota, so upload only one or two.

## Tips for the demonstration

- Upload contracts **before** the presentation. Indexing makes embedding requests, and the Overview chart shows how many.
- Ask questions whose answers you have checked yourself, and click each citation to show it opening the exact PDF page with the quoted text highlighted.
- Include one question whose answer is not in the contract. A correct refusal is one of LawLoop's strongest features.
- Text‑based PDFs only. Scanned contracts are detected and flagged, but LawLoop has no OCR.
