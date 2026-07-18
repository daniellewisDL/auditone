# IIA Global Internal Audit Standards (2024) — Conformance Map

auditOne is designed around the [IIA Global Internal Audit Standards, 2024](https://www.theiia.org/en/standards/2024-standards/global-internal-audit-standards/) (effective January 2025; 5 Domains, 15 Principles, 52 Standards). This map shows where each relevant Standard is supported in-product. Standard numbers and titles are referenced with links out; the Standards' full text is © The Institute of Internal Auditors and is not reproduced here.

Software supports conformance — it cannot confer it. Use this map as input to your internal (Std 12.1) and external (Std 8.4) quality assessments.

## Domain II — Ethics and Professionalism

| Standard | Support in auditOne |
|---|---|
| 5.1 Use of Information / 5.2 Protection of Information | Role-based access with least-privilege matrix; hard-walled auditee portal (owner-scoped queries only); encrypted AI keys; authz-gated file downloads |

## Domain IV — Managing the Internal Audit Function

| Standard | Support in auditOne |
|---|---|
| 9.1 Understanding Governance, Risk Management, and Control Processes | Audit universe hierarchy with business context; entity risk profiles |
| 9.3 Methodologies | Configurable risk scales, rating schemes, and work program / report / scope templates |
| 9.4 Internal Audit Plan | Risk-driven plan items with recorded assessment drivers; quarterly refresh periods; snapshot-on-approval amendments with diffs |
| 9.5 Coordination and Reliance | (Roadmap) |
| 10.2 Human Resources Management | Per-auditor capacity vs. allocations with utilization view |
| 10.3 Technological Resources | Data testing workbench; BYO-key AI tooling |
| 11.3 Communicating Results | Report builder with severity ratings and management responses |
| 11.4 Errors and Omissions | Issued reports locked; reopen-for-reissue with full version history |
| 11.5 Communicating the Acceptance of Risks | Explicit `risk_accepted` issue state, manager-gated, with history |
| 12.2 Performance Measurement | Cross-module dashboard (plan progress, issue aging) |
| 12.3 Oversee and Improve Engagement Performance | Review notes; reviewer sign-off separated from preparer; open notes block approval |

## Domain V — Performing Internal Audit Services

| Standard | Support in auditOne |
|---|---|
| 13.2 Engagement Risk Assessment | Risk & control matrix per engagement |
| 13.3 Engagement Objectives and Scope | Scope documents with draft/final states |
| 13.4 Evaluation Criteria | RCM control attributes and assertions |
| 13.5 Engagement Resources | Engagement lead and team assignment; plan allocations |
| 13.6 Work Program | Template-instantiated programs with per-step assignee, status, conclusion |
| 14.1 Gathering Information for Analyses and Evaluation | Workbench: profiled datasets, sandboxed SQL, saved tests linked as evidence |
| 14.2 / 14.3 Analyses and Evaluation of Findings | Structured condition / criteria / cause / effect findings with severity |
| 14.4 Recommendations and Action Plans | Recommendations, management responses, owners, due dates |
| 14.6 Engagement Documentation | Workpapers with evidence files; approved workpapers locked |
| 15.1 Final Engagement Communication | Versioned, signed-off reports issued as PDF/Word |
| 15.2 Confirming the Implementation of Recommendations or Action Plans | Remediation tracking with owner evidence, verification before closure, reopen path |
