from __future__ import annotations

from pathlib import Path
from typing import Dict, List, Tuple

import fitz  # PyMuPDF

# Every entry is (page_number, article_header, [(clause_id, heading, body_paragraphs), ...])
# Explicitly structured across exactly 50 pages so every evaluation question has verifiable
# ground-truth page numbers and verbatim clause quotes.

PAGE_SPECS: List[Tuple[int, str, List[Tuple[str, str, str]]]] = [
    (
        1,
        "MASTER CLOUD INFRASTRUCTURE & DATA PROCESSING SERVICES AGREEMENT",
        [
            (
                "0.1",
                "Title & Contracting Parties",
                "This Master Cloud Infrastructure and Data Processing Services Agreement (the 'Agreement') is entered into as of January 15, 2026 (the 'Effective Date') by and between Vanguard Cloud Infrastructure Ltd., a Delaware corporation with principal offices at 450 Market Plaza, Suite 1800, Wilmington, Delaware 19801 ('Provider'), and Alderbrook Financial Technologies Inc., a New York corporation with principal offices at 220 Hudson Street, Floor 14, New York, New York 10013 ('Client'). This document is a synthetic evaluation agreement containing strictly fictional entities and terms created for automated legal AI benchmarking.",
            ),
            (
                "0.2",
                "Recitals & Scope Summary",
                "Provider operates a multi-tenant enterprise cloud ledger, analytics, and secure data processing platform known as Vanguard Core. Client wishes to subscribe to Vanguard Core and engage Provider for managed cloud hosting, API processing, and technical support services in accordance with the terms, service levels, pricing schedules, and data protection obligations set forth across Articles 1 through 18 and Schedules A through E of this fifty (50) page Agreement.",
            ),
        ],
    ),
    (
        2,
        "TABLE OF CONTENTS & ORDER OF PRECEDENCE",
        [
            (
                "0.3",
                "Document Structure",
                "Article 1: Definitions (Pages 3-5). Article 2: Scope of Services & Deployment (Pages 6-8). Article 3: Client Responsibilities & Acceptable Use (Pages 9-10). Article 4: Fees, Invoicing & Payment Terms (Pages 11-13). Article 5: Taxes & Expenses (Pages 14-15). Article 6: Service Levels & Maintenance Windows (Pages 16-18). Article 7: Warranties & Disclaimers (Pages 19-20). Article 8: Intellectual Property Rights (Pages 21-23). Article 9: Limitation of Liability (Pages 24-26). Article 10: Indemnification (Pages 27-29). Article 11: Confidentiality (Pages 30-31). Article 12: Term, Renewal & Termination (Pages 32-34). Article 13: Compliance, Audits & Insurance (Pages 35-36). Article 14: General Provisions (Pages 37-38). Article 15: Force Majeure & Business Continuity (Page 39). Article 16: Governing Law & Dispute Resolution (Pages 40-41). Schedules A-E (Pages 42-50).",
            ),
            (
                "0.4",
                "Order of Precedence",
                "In the event of any direct conflict between the main body of this Agreement and any attached Schedule, the provisions of Schedule C (Data Processing Addendum) shall prevail solely with respect to Personal Data processing obligations, and the main body of this Agreement shall prevail over all other Schedules unless a Schedule explicitly identifies the specific Section of the main body being superseded.",
            ),
        ],
    ),
    (
        3,
        "ARTICLE 1 — DEFINITIONS",
        [
            (
                "1.1",
                "Affiliate",
                "'Affiliate' means any entity that directly or indirectly controls, is controlled by, or is under common control with a party, where 'control' means ownership of more than fifty percent (50%) of the voting equity securities or power to direct management policies.",
            ),
            (
                "1.2",
                "Authorized Users",
                "'Authorized Users' means employees, officers, independent contractors, and designated auditors of Client or Client's Affiliates who are provisioned unique credentials by Client to access and use the Platform strictly for Client's internal business operations.",
            ),
            (
                "1.3",
                "Client Data",
                "'Client Data' means all electronic data, financial transaction records, logs, files, Personal Data, and content uploaded, transmitted, or stored by or on behalf of Client or its Authorized Users within the Platform.",
            ),
        ],
    ),
    (
        4,
        "ARTICLE 1 — DEFINITIONS (CONTINUED)",
        [
            (
                "1.4",
                "Confidential Information",
                "'Confidential Information' means all non-public business, technical, financial, security, pricing, architectural, or customer information disclosed by one party ('Disclosing Party') to the other ('Receiving Party') in written, electronic, or oral form that is marked confidential or that a reasonable commercial entity would understand to be confidential.",
            ),
            (
                "1.5",
                "Documentation",
                "'Documentation' means Provider's official technical manuals, API specifications, security architecture guides, and user administration handbooks published on Provider's customer portal, as updated from time to time without materially degrading Platform functionality.",
            ),
            (
                "1.6",
                "Excluded Claims",
                "'Excluded Claims' means claims arising from: (a) a party's indemnification obligations under Article 10; (b) breach of confidentiality obligations under Article 11 (excluding Client Data security incidents governed by Section 9.2); (c) Client's payment obligations under Article 4; or (d) a party's gross negligence, fraud, or wilful misconduct.",
            ),
        ],
    ),
    (
        5,
        "ARTICLE 1 — DEFINITIONS (CONCLUDED)",
        [
            (
                "1.7",
                "Personal Data Breach",
                "'Personal Data Breach' means a confirmed breach of security leading to the accidental or unlawful destruction, loss, alteration, unauthorized disclosure of, or access to Personal Data processed by Provider on behalf of Client.",
            ),
            (
                "1.8",
                "Platform",
                "'Platform' means Provider's hosted Vanguard Core software-as-a-service environment, API gateways, orchestration pipelines, and underlying managed cloud infrastructure provisioned in the US-East and EU-Central regions.",
            ),
            (
                "1.9",
                "Sub-processor",
                "'Sub-processor' means any third-party cloud infrastructure vendor, storage provider, or support entity engaged by Provider that processes Client Data or Personal Data in connection with delivering the Services, as enumerated in Schedule E.",
            ),
        ],
    ),
    (
        6,
        "ARTICLE 2 — SCOPE OF SERVICES & DEPLOYMENT",
        [
            (
                "2.1",
                "Subscription Grant",
                "Subject to Client's timely payment of applicable fees and compliance with this Agreement, Provider hereby grants Client a non-exclusive, non-transferable, worldwide right during the Term to permit up to two thousand five hundred (2,500) Authorized Users to access and use the Platform in accordance with the Documentation.",
            ),
            (
                "2.2",
                "Environment Provisioning",
                "Provider shall provision one (1) Production Environment and two (2) Non-Production Staging Environments within ten (10) business days following the Effective Date. Production workloads for European subsidiaries shall remain pinned to the Frankfurt (EU-Central) availability zone unless Client authorizes cross-region replication in writing.",
            ),
        ],
    ),
    (
        7,
        "ARTICLE 2 — IMPLEMENTATION & SUPPORT",
        [
            (
                "2.3",
                "Onboarding Milestones",
                "Provider shall assign a dedicated Implementation Architect for the initial ninety (90) calendar days following the Effective Date to assist with SSO integration (SAML 2.0 / OIDC), API key lifecycle configuration, and role-based access control setup. Onboarding sessions are capped at forty (40) engineering hours unless extended via a signed Statement of Work.",
            ),
            (
                "2.4",
                "Technical Support Coverage",
                "Provider shall deliver 24x7x365 Severity-1 incident response support via dedicated telephone and priority portal ticketing, and business-hours support (08:00 to 20:00 Eastern Time, Monday through Friday) for Severity-2 and Severity-3 inquiries as detailed in Schedule B.",
            ),
        ],
    ),
    (
        8,
        "ARTICLE 2 — PLATFORM EVOLUTION & DEPRECATION",
        [
            (
                "2.5",
                "Feature Updates",
                "Provider may deploy security patches, performance optimizations, and feature enhancements to the Platform at no additional charge, provided such updates do not materially reduce the core functionality described in the Documentation.",
            ),
            (
                "2.6",
                "API Deprecation Notice",
                "Provider shall provide Client at least one hundred eighty (180) calendar days' advance written notice prior to deprecating any generally available REST API endpoint or breaking webhook payload schema.",
            ),
        ],
    ),
    (
        9,
        "ARTICLE 3 — CLIENT RESPONSIBILITIES & ACCEPTABLE USE",
        [
            (
                "3.1",
                "Account Administration",
                "Client is responsible for maintaining the confidentiality of administrative credentials, enforcing multi-factor authentication across all Authorized Users, and promptly revoking access upon employee departure.",
            ),
            (
                "3.2",
                "Prohibited Conduct",
                "Client shall not: (a) reverse engineer, decompile, or attempt to derive source code from the Platform; (b) sublicense, resell, or operate the Platform as a service bureau for unaffiliated third parties; (c) introduce malware, automated denial-of-service scripts, or unauthorized penetration tests without written consent; or (d) process payment card primary account numbers (PAN) outside the PCI-segmented vault.",
            ),
        ],
    ),
    (
        10,
        "ARTICLE 3 — SUSPENSION RIGHTS",
        [
            (
                "3.3",
                "Emergency Security Suspension",
                "Provider may immediately suspend access for a specific Authorized User or API token if Provider reasonably determines that such credential poses an imminent security threat to the Platform or other customers. Provider shall notify Client's Security Operations Center within two (2) hours of any emergency suspension and restore access promptly once the threat is mitigated.",
            ),
            (
                "3.4",
                "Suspension for Non-Payment",
                "Provider may suspend non-essential administrative APIs if undisputed fees remain unpaid more than forty-five (45) calendar days past the due date, provided Provider first delivers a written ten (10) business day final cure notice.",
            ),
        ],
    ),
    (
        11,
        "ARTICLE 4 — FEES, INVOICING & PAYMENT TERMS",
        [
            (
                "4.1",
                "Annual Subscription Fees",
                "In consideration for the Services, Client shall pay Provider the Annual Platform Subscription Fee of Four Hundred Eighty Thousand United States Dollars (USD $480,000.00) per contract year, billed in four (4) equal quarterly installments of USD $120,000.00 in advance, plus any metered overage charges set forth in Schedule A.",
            ),
            (
                "4.2",
                "Remittance Window & Payment Method",
                "Invoices shall be issued electronically on the first business day of each calendar quarter. Client shall remit payment for all undisputed fees within thirty (30) calendar days of the invoice receipt date via ACH or wire transfer in United States Dollars.",
            ),
        ],
    ),
    (
        12,
        "ARTICLE 4 — LATE INTEREST & INVOICE DISPUTES",
        [
            (
                "4.3",
                "Late Payment Interest",
                "Undisputed amounts remaining unpaid past the thirty (30) calendar day remittance window shall accrue late interest at the lesser of one percent (1.0%) per month or the maximum rate permitted by applicable law, calculated daily from the original due date until paid in full.",
            ),
            (
                "4.4",
                "Good-Faith Billing Disputes",
                "If Client disputes any portion of an invoice in good faith, Client must notify Provider in writing within fifteen (15) calendar days of invoice receipt, specifying the disputed line items and supporting rationale. Client shall timely pay all undisputed portions of the invoice, and Provider shall not assess late interest or exercise suspension rights on timely disputed amounts while resolution is pending.",
            ),
        ],
    ),
    (
        13,
        "ARTICLE 4 — METERED OVERAGES & TRUE-UP",
        [
            (
                "4.5",
                "API Volume Allowance",
                "The Annual Platform Subscription Fee includes up to fifty million (50,000,000) production API calls per calendar quarter and twenty-five (25) terabytes of encrypted hot storage. Usage exceeding these allowances is billed quarterly in arrears at the unit rates listed in Schedule A.",
            ),
            (
                "4.6",
                "Purchase Orders & Currency",
                "All fees under this Agreement are denominated and payable exclusively in United States Dollars (USD). Any pre-printed terms on a Client purchase order shall have no legal effect and shall not modify this Agreement.",
            ),
        ],
    ),
    (
        14,
        "ARTICLE 5 — TAXES & EXPENSES",
        [
            (
                "5.1",
                "Exclusive of Taxes",
                "All stated fees are exclusive of sales, use, value-added (VAT), goods and services (GST), and similar transactional taxes. Client is responsible for paying all applicable transactional taxes associated with its purchases, excluding taxes based solely on Provider's net income, corporate franchise, or employees.",
            ),
            (
                "5.2",
                "Withholding Tax Gross-Up",
                "If Client is legally required by a foreign tax authority to withhold taxes from payments to Provider, Client shall provide official tax withholding receipts within thirty (30) days and cooperate in good faith to invoke applicable double-taxation treaties.",
            ),
        ],
    ),
    (
        15,
        "ARTICLE 5 — TRAVEL & OUT-OF-POCKET EXPENSES",
        [
            (
                "5.3",
                "Pre-Approved Travel Expenses",
                "Provider shall not charge Client for travel, lodging, or meal expenses unless such onsite engagement and an itemized budget cap have been pre-approved in writing by Client's Vice President of Engineering.",
            ),
            (
                "5.4",
                "Receipt Documentation",
                "Approved reimbursable expenses shall be invoiced at actual cost without markup and accompanied by itemized receipts within forty-five (45) calendar days after the expense is incurred.",
            ),
        ],
    ),
    (
        16,
        "ARTICLE 6 — SERVICE LEVELS & MAINTENANCE",
        [
            (
                "6.1",
                "Monthly Uptime Commitment",
                "Provider commits to a Monthly Uptime Percentage of at least ninety-nine point nine five percent (99.95%) for the Production Environment, measured monthly excluding Scheduled Maintenance Windows and Force Majeure events, as calculated in Schedule B.",
            ),
            (
                "6.2",
                "Scheduled Maintenance Windows",
                "Scheduled Maintenance shall be performed on Sundays between 02:00 and 06:00 UTC and shall not exceed four (4) hours per calendar month. Provider shall give at least seven (7) calendar days' advance email notice for any maintenance expected to cause service interruption exceeding five (5) minutes.",
            ),
        ],
    ),
    (
        17,
        "ARTICLE 6 — SERVICE CREDITS",
        [
            (
                "6.3",
                "Service Credit Remedy",
                "If Monthly Uptime falls below 99.95% in any calendar month, Client is entitled to receive Service Credits applied against the subsequent quarterly invoice according to the tiered table in Schedule B, ranging from 5% to 25% of the monthly pro-rated subscription fee.",
            ),
            (
                "6.4",
                "Chronic SLA Failure Right",
                "Service Credits are Client's sole financial remedy for minor availability shortfalls; however, if Monthly Uptime falls below 99.0% in three (3) consecutive calendar months or four (4) months within any rolling twelve (12) month period, Client may terminate this Agreement for cause under Section 12.3 without early termination penalty and receive a pro-rata refund of prepaid unused fees.",
            ),
        ],
    ),
    (
        18,
        "ARTICLE 6 — DISASTER RECOVERY OBJECTIVES",
        [
            (
                "6.5",
                "RPO and RTO Targets",
                "Provider maintains synchronous multi-zone replication and automated encrypted backups engineered to achieve a Recovery Point Objective (RPO) of fifteen (15) minutes and a Recovery Time Objective (RTO) of four (4) hours for Production Environments.",
            ),
            (
                "6.6",
                "Annual Failover Drills",
                "Provider shall conduct disaster recovery failover tests at least once every twelve (12) months and furnish Client an executive summary of test results within thirty (30) calendar days of completion.",
            ),
        ],
    ),
    (
        19,
        "ARTICLE 7 — WARRANTIES & DISCLAIMERS",
        [
            (
                "7.1",
                "Performance & Conformity Warranty",
                "Provider warrants that during the Term: (a) the Platform will operate in all material respects in accordance with the Documentation; (b) professional services will be performed in a professional and workmanlike manner; and (c) Provider utilizes commercially current malware scanning controls to prevent malicious code from entering Platform releases.",
            ),
            (
                "7.2",
                "Mutual Authority Warranty",
                "Each party warrants that it has full corporate power and authority to enter into and perform this Agreement and that its execution does not conflict with any other binding obligation.",
            ),
        ],
    ),
    (
        20,
        "ARTICLE 7 — WARRANTY DISCLAIMERS",
        [
            (
                "7.3",
                "Disclaimer of Implied Warranties",
                "EXCEPT AS EXPRESSLY PROVIDED IN SECTION 7.1 AND SECTION 7.2, THE PLATFORM AND SERVICES ARE PROVIDED 'AS IS' AND PROVIDER DISCLAIMS ALL IMPLIED WARRANTIES, INCLUDING ANY IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, OR NON-INFRINGEMENT TO THE MAXIMUM EXTENT PERMITTED BY LAW.",
            ),
            (
                "7.4",
                "Compliance Responsibility Clarification",
                "Provider provides technical compliance tooling and audit logs, but Client remains solely responsible for ensuring that Client's financial regulatory filings and business policies comply with laws applicable to Client's industry.",
            ),
        ],
    ),
    (
        21,
        "ARTICLE 8 — INTELLECTUAL PROPERTY RIGHTS",
        [
            (
                "8.1",
                "Provider Background IP",
                "Provider and its licensors retain sole and exclusive ownership of all right, title, and interest in and to the Platform, Documentation, underlying algorithms, machine-learning infrastructure, software code, and all improvements or derivative works thereof ('Provider IP').",
            ),
            (
                "8.2",
                "Client Data Ownership",
                "As between the parties, Client retains sole and exclusive ownership of all right, title, and interest in and to all Client Data. Client grants Provider a limited, non-exclusive license to host, copy, transmit, and process Client Data solely as necessary to provide, secure, and maintain the Services.",
            ),
        ],
    ),
    (
        22,
        "ARTICLE 8 — CUSTOM DELIVERABLES & FEEDBACK",
        [
            (
                "8.3",
                "Custom Integration Scripts",
                "Any bespoke integration connectors or configuration scripts developed exclusively for Client under a paid Statement of Work ('Client Deliverables') shall be owned by Client upon full payment, excluding any embedded Provider Background IP, for which Provider grants Client a perpetual, royalty-free internal use license.",
            ),
            (
                "8.4",
                "No AI Training on Client Data",
                "Provider shall NOT use Client Data or Confidential Information to train, fine-tune, or evaluate foundation artificial intelligence models shared with or accessible by third-party customers.",
            ),
        ],
    ),
    (
        23,
        "ARTICLE 8 — TELEMETRY & FEEDBACK",
        [
            (
                "8.5",
                "Anonymized Operational Telemetry",
                "Provider may collect aggregated, irreversibly anonymized system performance telemetry (such as API latency histograms and error rates) that cannot identify Client or any natural person, solely to monitor system reliability and capacity planning.",
            ),
            (
                "8.6",
                "Voluntary Feedback License",
                "If Client voluntarily submits enhancement suggestions or product feedback, Provider may incorporate such feedback into the Platform without royalty or attribution obligation, provided no Client Confidential Information is disclosed.",
            ),
        ],
    ),
    (
        24,
        "ARTICLE 9 — LIMITATION OF LIABILITY",
        [
            (
                "9.1",
                "Exclusion of Consequential Damages",
                "EXCEPT FOR EXCLUDED CLAIMS, IN NO EVENT SHALL EITHER PARTY BE LIABLE TO THE OTHER FOR ANY INDIRECT, INCIDENTAL, SPECIAL, PUNITIVE, OR CONSEQUENTIAL DAMAGES, OR FOR LOST PROFITS, LOST REVENUE, OR LOSS OF GOODWILL, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGES.",
            ),
            (
                "9.2",
                "General Aggregate Liability Cap",
                "SUBJECT TO SECTION 9.3 AND SECTION 9.4, EACH PARTY'S AGGREGATE CUMULATIVE LIABILITY ARISING OUT OF OR RELATED TO THIS AGREEMENT, WHETHER IN CONTRACT, TORT, OR STRICT LIABILITY, SHALL NOT EXCEED THE TOTAL FEES PAID OR PAYABLE BY CLIENT TO PROVIDER IN THE TWELVE (12) MONTHS IMMEDIATELY PRECEDING THE EVENT GIVING RISE TO LIABILITY (USD $480,000.00 AT BASELINE SUBSCRIPTION).",
            ),
        ],
    ),
    (
        25,
        "ARTICLE 9 — DATA PROTECTION SUPER-CAP & CARVE-OUTS",
        [
            (
                "9.3",
                "Data Protection Super-Cap",
                "NOTWITHSTANDING SECTION 9.2, FOR CLAIMS ARISING FROM A PERSONAL DATA BREACH OR BREACH OF SCHEDULE C (DATA PROCESSING ADDENDUM) OR SECURITY OBLIGATIONS IN SCHEDULE D, PROVIDER'S AGGREGATE CUMULATIVE LIABILITY SHALL BE SUBJECT TO AN ENHANCED SUPER-CAP EQUAL TO TWO TIMES (2X) THE ANNUAL FEES PAID OR PAYABLE IN THE PRECEDING TWELVE (12) MONTHS (USD $960,000.00 AT BASELINE SUBSCRIPTION).",
            ),
            (
                "9.4",
                "Uncapped Liability Exceptions",
                "Nothing in Section 9.1, Section 9.2, or Section 9.3 shall limit either party's liability for: (a) fraud or wilful misconduct; (b) death or bodily injury caused by negligence; (c) Client's payment obligations for undisputed fees; or (d) Provider's third-party intellectual property infringement indemnification under Section 10.1.",
            ),
        ],
    ),
    (
        26,
        "ARTICLE 9 — DUTY TO MITIGATE",
        [
            (
                "9.5",
                "Mitigation Obligation",
                "Each party shall take commercially reasonable steps to mitigate any losses or damages for which it seeks recovery under this Agreement. Multiple claims arising from the same underlying incident shall be aggregated and shall not enlarge the applicable liability cap.",
            ),
        ],
    ),
    (
        27,
        "ARTICLE 10 — INDEMNIFICATION",
        [
            (
                "10.1",
                "Provider IP Infringement Indemnity",
                "Provider shall defend, indemnify, and hold harmless Client and its officers, directors, and employees against any unaffiliated third-party claim, suit, or regulatory proceeding alleging that Client's authorized use of the Platform infringes any valid patent, copyright, trademark, or trade secret, and shall pay all resulting final damages and reasonable attorneys' fees awarded.",
            ),
            (
                "10.2",
                "Infringement Remedies",
                "If the Platform becomes or is likely to become the subject of an infringement injunction, Provider shall at its sole expense either: (a) procure the right for Client to continue using the Platform; (b) replace or modify the Platform to render it non-infringing with equivalent functionality; or (c) if neither option is commercially feasible within sixty (60) days, terminate the affected subscription and refund prepaid unused fees on a pro-rata basis.",
            ),
        ],
    ),
    (
        28,
        "ARTICLE 10 — CLIENT INDEMNITY & EXCLUSIONS",
        [
            (
                "10.3",
                "Provider Indemnity Exclusions",
                "Provider shall have no indemnification obligation under Section 10.1 to the extent a claim arises from: (a) unauthorized modification of the Platform by Client; (b) combination of the Platform with non-Provider software where the infringement would not have occurred absent such combination; or (c) Client Data itself.",
            ),
            (
                "10.4",
                "Client Indemnification",
                "Client shall defend and indemnify Provider against any third-party claim alleging that Client Data or Client's violation of Section 3.2 infringes third-party intellectual property or privacy rights.",
            ),
        ],
    ),
    (
        29,
        "ARTICLE 10 — INDEMNIFICATION PROCEDURES",
        [
            (
                "10.5",
                "Notice & Defense Control",
                "The indemnified party must provide prompt written notice of any indemnifiable claim (provided delay relieves the indemnifying party only to the extent materially prejudiced), grant sole control of the defense and settlement to the indemnifying party, and provide reasonable cooperation at the indemnifying party's expense. No settlement imposing admission of fault or monetary obligation on the indemnified party may be entered without prior written consent.",
            ),
        ],
    ),
    (
        30,
        "ARTICLE 11 — CONFIDENTIALITY",
        [
            (
                "11.1",
                "Standard of Care",
                "The Receiving Party shall protect the Disclosing Party's Confidential Information using at least the same degree of care it uses to protect its own confidential information of similar sensitivity, and in no event less than a reasonable standard of care, and shall restrict disclosure strictly to personnel and advisors with a need to know who are bound by written confidentiality duties.",
            ),
            (
                "11.2",
                "Standard Exceptions",
                "Confidential Information does not include information that: (a) is or becomes publicly available without breach of this Agreement; (b) was rightfully known to the Receiving Party prior to disclosure; (c) is independently developed without reference to Confidential Information; or (d) is rightfully received from a third party without confidentiality restriction.",
            ),
        ],
    ),
    (
        31,
        "ARTICLE 11 — COMPELLED DISCLOSURE & SURVIVAL",
        [
            (
                "11.3",
                "Compelled Legal Disclosure",
                "If the Receiving Party is compelled by subpoena, court order, or regulatory mandate to disclose Confidential Information, it shall provide advance written notice to the Disclosing Party (where legally permissible) so the Disclosing Party may seek a protective order, and shall disclose only the minimum information legally required.",
            ),
            (
                "11.4",
                "Survival & Destruction",
                "Confidentiality obligations under this Article 11 shall survive expiration or termination of this Agreement for five (5) years, and shall survive indefinitely with respect to trade secrets for so long as such information qualifies as a trade secret under applicable law. Upon written request after termination, the Receiving Party shall certify destruction of Confidential Information within thirty (30) calendar days.",
            ),
        ],
    ),
    (
        32,
        "ARTICLE 12 — TERM, RENEWAL & TERMINATION",
        [
            (
                "12.1",
                "Initial Term & Auto-Renewal",
                "This Agreement commences on the Effective Date and continues for an Initial Term of twenty-four (24) months. Thereafter, this Agreement shall automatically renew for successive twelve (12) month Renewal Terms unless either party delivers written notice of non-renewal at least sixty (60) calendar days prior to the end of the then-current term. Any renewal subscription price increase under this Section 12.1 shall not exceed five percent (5.0%) over the prior year's base subscription fee.",
            ),
            (
                "12.2",
                "Termination for Convenience",
                "After completion of the first twelve (12) months of the Initial Term, Client may terminate this Agreement for convenience upon ninety (90) calendar days' advance written notice, subject to an early termination fee equal to twenty-five percent (25%) of the remaining unpaid subscription fees for the balance of the Initial Term. Provider has no right to terminate for convenience during the Initial Term.",
            ),
        ],
    ),
    (
        33,
        "ARTICLE 12 — TERMINATION FOR CAUSE",
        [
            (
                "12.3",
                "Material Breach & Cure Period",
                "Either party may terminate this Agreement for cause upon written notice if the other party commits a material breach and fails to cure such breach within thirty (30) calendar days after receiving detailed written notice specifying the breach. Either party may also terminate immediately upon written notice if the other party becomes insolvent, files for bankruptcy, or makes a general assignment for the benefit of creditors.",
            ),
            (
                "12.4",
                "Effect of Termination & Refunds",
                "Upon termination by Client for Provider's uncured material breach under Section 12.3 or chronic SLA failure under Section 6.4, Provider shall refund to Client within thirty (30) calendar days all prepaid, unused subscription fees calculated on a daily pro-rata basis from the effective date of termination.",
            ),
        ],
    ),
    (
        34,
        "ARTICLE 12 — DATA EXPORT & TRANSITION ASSISTANCE",
        [
            (
                "12.5",
                "Post-Termination Data Retrieval",
                "For sixty (60) calendar days following expiration or termination of this Agreement, Provider shall maintain Client Data in read-only exportable JSON, CSV, and Parquet formats at no additional charge. Following expiration of the 60-day retrieval window, Provider shall irreversibly purge all Client Data from active systems within fifteen (15) calendar days and from encrypted backups within ninety (90) calendar days, providing a written Certificate of Destruction.",
            ),
            (
                "12.6",
                "Transition Assistance",
                "At Client's written request made at least thirty (30) days before termination, Provider shall provide up to ninety (90) calendar days of reasonable migration and transition assistance at Provider's standard time-and-materials engineering rate of USD $240 per hour.",
            ),
        ],
    ),
    (
        35,
        "ARTICLE 13 — COMPLIANCE, AUDITS & INSURANCE",
        [
            (
                "13.1",
                "Security Certifications & Audit Rights",
                "Provider shall maintain SOC 2 Type II and ISO/IEC 27001 certifications continuously throughout the Term and deliver current independent audit reports to Client annually upon request. Client may conduct one (1) onsite or remote compliance audit per twelve (12) month period upon thirty (30) calendar days' advance written notice during normal business hours, or immediately following a confirmed Personal Data Breach.",
            ),
            (
                "13.2",
                "Anti-Bribery & Export Compliance",
                "Each party shall comply with the U.S. Foreign Corrupt Practices Act (FCPA), the UK Bribery Act, and applicable OFAC sanctions and export control regulations.",
            ),
        ],
    ),
    (
        36,
        "ARTICLE 13 — INSURANCE COVERAGE",
        [
            (
                "13.3",
                "Minimum Insurance Policies",
                "Provider shall maintain at its sole expense throughout the Term: (a) Commercial General Liability insurance of at least USD $2,000,000 per occurrence; (b) Technology Errors & Omissions insurance of at least USD $5,000,000 in aggregate; and (c) Cyber Liability and Network Security insurance of at least USD $10,000,000 in aggregate, naming Client as an additional insured upon written request.",
            ),
            (
                "13.4",
                "Certificates of Insurance",
                "Provider shall furnish updated Certificates of Insurance within ten (10) business days of the Effective Date and each annual policy renewal.",
            ),
        ],
    ),
    (
        37,
        "ARTICLE 14 — GENERAL PROVISIONS",
        [
            (
                "14.1",
                "Independent Contractors",
                "The parties are independent contractors. Nothing in this Agreement creates a partnership, joint venture, agency, fiduciary, or employment relationship between Provider and Client.",
            ),
            (
                "14.2",
                "Assignment & Change of Control",
                "Neither party may assign this Agreement without the other party's prior written consent, which shall not be unreasonably withheld; provided, however, that either party may assign this Agreement without consent to an Affiliate or successor in connection with a merger, acquisition, or sale of substantially all assets, except that assignment to a direct competitor of Client requires Client's express written approval.",
            ),
        ],
    ),
    (
        38,
        "ARTICLE 14 — NOTICES, SEVERABILITY & ENTIRE AGREEMENT",
        [
            (
                "14.3",
                "Formal Legal Notices",
                "All legal notices under this Agreement must be in writing and delivered via nationally recognized overnight courier or certified email to legal@vanguardcloud.example (for Provider) and generalcounsel@alderbrookfintech.example (for Client), and shall be deemed received upon confirmed delivery.",
            ),
            (
                "14.4",
                "Entire Agreement & Amendments",
                "This Agreement, together with Schedules A through E, constitutes the entire agreement between the parties and supersedes all prior proposals or representations. Amendments must be in writing and executed by authorized officers of both parties.",
            ),
            (
                "14.5",
                "Severability & No Waiver",
                "If any provision is held unenforceable by a court of competent jurisdiction, the remaining provisions shall remain in full force. Failure to enforce any right shall not constitute a waiver of future enforcement.",
            ),
        ],
    ),
    (
        39,
        "ARTICLE 15 — FORCE MAJEURE & BUSINESS CONTINUITY",
        [
            (
                "15.1",
                "Force Majeure Events",
                "Neither party shall be liable for failure or delay in performing non-monetary obligations caused by events beyond its reasonable control, including earthquakes, floods, war, terrorism, nationwide telecommunications outages, or government embargoes ('Force Majeure Event'), provided the affected party notifies the other within forty-eight (48) hours and executes its Business Continuity Plan.",
            ),
            (
                "15.2",
                "Extended Force Majeure Termination",
                "If a Force Majeure Event prevents delivery of core Production Services for more than thirty (30) consecutive calendar days, Client may terminate this Agreement upon written notice without penalty and receive a pro-rata refund of prepaid unused fees. Payment obligations for Services actually rendered prior to the event are not excused.",
            ),
        ],
    ),
    (
        40,
        "ARTICLE 16 — GOVERNING LAW & DISPUTE RESOLUTION",
        [
            (
                "16.1",
                "Governing Law & Exclusive Jurisdiction",
                "This Agreement and any dispute arising out of or relating to it shall be governed by and construed in accordance with the laws of the State of New York, without regard to its conflict-of-laws principles. The United Nations Convention on Contracts for the International Sale of Goods (CISG) is expressly excluded.",
            ),
            (
                "16.2",
                "Executive Escalation",
                "Prior to initiating formal arbitration, senior executives (Vice President level or above) of both parties shall meet in good faith within fifteen (15) business days of written dispute notice to attempt negotiated resolution.",
            ),
        ],
    ),
    (
        41,
        "ARTICLE 16 — ARBITRATION & EQUITABLE RELIEF",
        [
            (
                "16.3",
                "Binding Arbitration",
                "Any dispute not resolved through executive escalation within thirty (30) calendar days shall be finally settled by binding arbitration administered by the American Arbitration Association (AAA) under its Commercial Arbitration Rules in New York County, New York, before a panel of three (3) arbitrators for claims exceeding USD $500,000 or a single arbitrator for smaller claims.",
            ),
            (
                "16.4",
                "Injunctive & Equitable Relief",
                "Notwithstanding Section 16.3, either party may seek immediate injunctive or equitable relief in the state or federal courts located in New York County, New York, to prevent actual or threatened unauthorized disclosure of Confidential Information or infringement of Intellectual Property rights.",
            ),
        ],
    ),
    (
        42,
        "SCHEDULE A — FEE SCHEDULE & RENEWAL PRICING",
        [
            (
                "Schedule A §1.1",
                "Subscription Tier Breakdown",
                "Base Vanguard Core Enterprise Platform Subscription: USD $480,000.00 annually (USD $120,000.00 per quarter). Includes 2,500 Authorized Users, 50,000,000 quarterly API requests, and 25 TB encrypted hot storage.",
            ),
            (
                "Schedule A §1.2",
                "Metered Overage Unit Rates",
                "Additional API Calls beyond quarterly allowance: USD $1.80 per 100,000 API calls. Additional Encrypted Hot Storage: USD $140.00 per terabyte per month. Additional Authorized Users in blocks of 100: USD $6,000.00 per quarter.",
            ),
            (
                "Schedule A §2.3",
                "Renewal Infrastructure Cost Adjustment (Potential Cross-Clause Tension)",
                "Upon each annual Renewal Term, Provider may apply an infrastructure cost adjustment of up to seven percent (7.0%) on Tier-1 compute and platform subscription line items upon ninety (90) days' written notice prior to renewal. (Note: Section 12.1 of the main Agreement caps renewal subscription price increases at 5.0%.)",
            ),
        ],
    ),
    (
        43,
        "SCHEDULE B — SERVICE LEVEL AGREEMENT (SLA)",
        [
            (
                "Schedule B §1.1",
                "Uptime Formula & Exclusions",
                "Monthly Uptime Percentage = ((Total Minutes in Month - Unplanned Downtime Minutes) / Total Minutes in Month) x 100. Unplanned Downtime excludes Scheduled Maintenance under Section 6.2, client-side network failures, and Force Majeure.",
            ),
            (
                "Schedule B §2.1",
                "Service Credit Tiers",
                "Monthly Uptime 99.50% to 99.94%: 5% monthly fee credit. Monthly Uptime 99.00% to 99.49%: 10% monthly fee credit. Monthly Uptime 98.00% to 98.99%: 15% monthly fee credit. Monthly Uptime below 98.00%: 25% monthly fee credit. Client must submit a credit claim within thirty (30) calendar days after the end of the affected month.",
            ),
        ],
    ),
    (
        44,
        "SCHEDULE B — INCIDENT RESPONSE & ESCALATION",
        [
            (
                "Schedule B §3.1",
                "Severity Response Times",
                "Severity 1 (Production Down / Critical Outage): Initial human engineering response within fifteen (15) minutes and status updates every thirty (30) minutes. Severity 2 (Degraded Performance): Initial response within one (1) hour. Severity 3 (General Inquiry): Initial response within one (1) business day.",
            ),
            (
                "Schedule B §4.2",
                "SLA Termination Trigger Note (Cross-Clause Tension)",
                "For clarity, Client's right to terminate for repeated service level failures under this Schedule B arises if Monthly Uptime falls below 99.5% in four (4) consecutive calendar months, subject to written notice. (Compare with Section 6.4 of the main Agreement, which specifies below 99.0% in three consecutive months or four months in twelve.)",
            ),
        ],
    ),
    (
        45,
        "SCHEDULE C — DATA PROCESSING ADDENDUM (DPA)",
        [
            (
                "Schedule C §1.1",
                "Roles of the Parties",
                "With respect to Personal Data contained within Client Data, Client acts as the Data Controller (or Business under CCPA) and Provider acts strictly as the Data Processor (or Service Provider). Provider shall process Personal Data solely on documented written instructions from Client.",
            ),
            (
                "Schedule C §2.1",
                "Categories of Data & Data Subjects",
                "Data Subjects include Client's enterprise customers, employees, and authorized payment signatories. Categories of Personal Data include full names, business contact details, IP addresses, authentication logs, and financial account identifiers. Sensitive biometric or health data is expressly excluded unless authorized in a separate addendum.",
            ),
        ],
    ),
    (
        46,
        "SCHEDULE C — BREACH NOTIFICATION & DATA SUBJECT RIGHTS",
        [
            (
                "Schedule C §3.4",
                "Personal Data Breach Notification",
                "Provider shall notify Client's Data Protection Officer without undue delay, and in no event later than forty-eight (48) hours, after becoming aware of a confirmed Personal Data Breach. Such notice shall include the nature of the breach, categories and approximate count of affected records, mitigation steps taken, and a named security point of contact.",
            ),
            (
                "Schedule C §4.1",
                "Data Subject Access Requests",
                "Provider shall notify Client within two (2) business days if Provider directly receives a Data Subject request (access, rectification, erasure, or portability) under GDPR or CCPA, and shall not respond directly to the Data Subject unless legally mandated.",
            ),
        ],
    ),
    (
        47,
        "SCHEDULE C — INTERNATIONAL TRANSFERS & SUB-PROCESSORS",
        [
            (
                "Schedule C §5.1",
                "Cross-Border Data Transfers",
                "Where Personal Data originating from the European Economic Area (EEA), Switzerland, or the United Kingdom is transferred outside those jurisdictions, the EU Standard Contractual Clauses (Commission Implementing Decision 2021/914, Module Two: Controller-to-Processor) and the UK International Data Transfer Addendum are hereby incorporated by reference.",
            ),
            (
                "Schedule C §6.1",
                "Sub-processor Authorization & Objection",
                "Client grants general written authorization for Provider to engage the Sub-processors listed in Schedule E. Provider shall give Client at least thirty (30) calendar days' advance written notice before adding or replacing any Sub-processor. Client may object on reasonable data-protection grounds within fifteen (15) calendar days of receiving notice.",
            ),
        ],
    ),
    (
        48,
        "SCHEDULE D — TECHNICAL & ORGANIZATIONAL SECURITY CONTROLS",
        [
            (
                "Schedule D §1.1",
                "Encryption Standards",
                "All Client Data at rest shall be encrypted using AES-256-GCM with customer-isolated KMS keys rotated annually. All Client Data in transit over public or internal networks shall be encrypted using TLS 1.3 (or minimum TLS 1.2 with forward secrecy).",
            ),
            (
                "Schedule D §2.1",
                "Vulnerability Management & Penetration Testing",
                "Provider shall conduct automated static and dynamic security scans on every production build and commission an independent CREST-accredited third-party penetration test at least once every twelve (12) months. Critical vulnerabilities (CVSS >= 9.0) must be remediated within seventy-two (72) hours; High vulnerabilities (CVSS 7.0-8.9) within fifteen (15) calendar days.",
            ),
        ],
    ),
    (
        49,
        "SCHEDULE E — AUTHORIZED SUB-PROCESSORS",
        [
            (
                "Schedule E §1.1",
                "Approved Sub-processor Registry",
                "1. Northstar Cloud Infrastructure LLC (Primary IaaS Hosting — US-East Virginia & EU-Central Frankfurt). 2. Meridian Observability Systems Inc. (Encrypted Log Aggregation — US-East, PII-scrubbed). 3. Sentinel Mail Relay Corp. (Transactional Alert Delivery — US & EU). 4. VaultKey HSM Services GmbH (Hardware Security Module Key Custody — Frankfurt, Germany).",
            ),
            (
                "Schedule E §1.2",
                "Flow-Down Obligations",
                "Provider remains fully liable to Client for the performance of each Sub-processor's data protection obligations to the same extent as if performed directly by Provider, subject to the liability limitations in Article 9.",
            ),
        ],
    ),
    (
        50,
        "EXECUTION & SIGNATURE PAGE",
        [
            (
                "18.1",
                "Counterparts & Electronic Execution",
                "IN WITNESS WHEREOF, the parties have caused this fifty (50) page Master Cloud Infrastructure and Data Processing Services Agreement to be executed by their duly authorized representatives as of the Effective Date. Electronic signatures delivered via DocuSign or PDF counterpart shall have the same legal force and effect as original ink signatures.",
            ),
            (
                "18.2",
                "Authorized Signatories (Fictional Evaluation Entities)",
                "VANGUARD CLOUD INFRASTRUCTURE LTD. — By: Eleanor Vance, Chief Operating Officer (Fictional). ALDERBROOK FINANCIAL TECHNOLOGIES INC. — By: Marcus Thorne, Chief Legal & Risk Officer (Fictional). Document ID: SYNTH-MSA-2026-V1.",
            ),
        ],
    ),
]


def generate_synthetic_agreement_pdf(output_path: Path) -> Path:
    """Generate the deterministic 50-page synthetic Master Services Agreement PDF via PyMuPDF."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    doc = fitz.open()

    for page_num, header, clauses in PAGE_SPECS:
        page = doc.new_page(width=612, height=792)  # Standard US Letter
        margin_x = 56
        y = 54

        # Running top editorial header
        page.insert_text(
            (margin_x, y),
            "VANGUARD CLOUD INFRASTRUCTURE LTD. / ALDERBROOK FINANCIAL TECHNOLOGIES INC.",
            fontsize=7.5,
            fontname="helv",
            color=(0.35, 0.37, 0.42),
        )
        page.draw_line((margin_x, y + 8), (612 - margin_x, y + 8), color=(0.75, 0.75, 0.78), width=0.6)
        y += 32

        # Article / Schedule Title
        page.insert_text(
            (margin_x, y),
            header,
            fontsize=13,
            fontname="hebo",
            color=(0.07, 0.08, 0.12),
        )
        y += 28

        # Clauses on this page
        for clause_id, heading, body in clauses:
            title_line = f"{clause_id} {heading}"
            page.insert_text(
                (margin_x, y),
                title_line,
                fontsize=10.5,
                fontname="hebo",
                color=(0.11, 0.25, 0.65),
            )
            y += 16

            text_rect = fitz.Rect(margin_x, y, 612 - margin_x, 730)
            # Insert wrapped text cleanly inside bounding rectangle
            rc = page.insert_textbox(
                text_rect,
                body,
                fontsize=9.8,
                fontname="helv",
                lineheight=1.42,
                color=(0.12, 0.13, 0.16),
            )
            # Estimate consumed vertical height based on character length & line width
            approx_lines = max(3, (len(body) // 82) + 2)
            y += approx_lines * 14.5 + 18
            if rc < 0:
                y = min(y, 680)

        # Running footer with authoritative page number
        page.draw_line((margin_x, 746), (612 - margin_x, 746), color=(0.75, 0.75, 0.78), width=0.5)
        page.insert_text(
            (margin_x, 762),
            "SYNTHETIC EVALUATION AGREEMENT — FICTIONAL ENTITIES ONLY",
            fontsize=7.5,
            fontname="helv",
            color=(0.45, 0.47, 0.52),
        )
        page.insert_text(
            (612 - margin_x - 62, 762),
            f"Page {page_num} of 50",
            fontsize=8,
            fontname="hebo",
            color=(0.25, 0.27, 0.32),
        )

    doc.set_metadata(
        {
            "title": "Master Cloud Infrastructure & Data Processing Services Agreement (Synthetic 50-Page Benchmark)",
            "author": "LawLoop Evaluation Lab",
            "subject": "Synthetic Commercial Agreement for Grounded AI Reliability Evaluation",
        }
    )
    doc.save(str(output_path))
    doc.close()
    return output_path
