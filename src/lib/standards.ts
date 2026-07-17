// Registry of IIA Global Internal Audit Standards (2024) references.
// Numbers and titles only — the Standards' full text is copyrighted by The
// Institute of Internal Auditors and is never reproduced here; we link out.
// https://www.theiia.org/en/standards/2024-standards/global-internal-audit-standards/

export const IIA_STANDARDS_URL =
  "https://www.theiia.org/en/standards/2024-standards/global-internal-audit-standards/";

export const IIA_STANDARDS = {
  "1.1": "Honesty and Professional Courage",
  "2.1": "Individual Objectivity",
  "3.1": "Competency",
  "4.2": "Due Professional Care",
  "4.3": "Professional Skepticism",
  "5.1": "Use of Information",
  "5.2": "Protection of Information",
  "6.2": "Internal Audit Charter",
  "8.3": "Quality",
  "8.4": "External Quality Assessment",
  "9.1": "Understanding Governance, Risk Management, and Control Processes",
  "9.2": "Internal Audit Strategy",
  "9.3": "Methodologies",
  "9.4": "Internal Audit Plan",
  "9.5": "Coordination and Reliance",
  "10.1": "Financial Resource Management",
  "10.2": "Human Resources Management",
  "10.3": "Technological Resources",
  "11.1": "Building Relationships and Communicating with Stakeholders",
  "11.2": "Effective Communication",
  "11.3": "Communicating Results",
  "11.4": "Errors and Omissions",
  "11.5": "Communicating the Acceptance of Risks",
  "12.1": "Internal Quality Assessment",
  "12.2": "Performance Measurement",
  "12.3": "Oversee and Improve Engagement Performance",
  "13.1": "Engagement Communication",
  "13.2": "Engagement Risk Assessment",
  "13.3": "Engagement Objectives and Scope",
  "13.4": "Evaluation Criteria",
  "13.5": "Engagement Resources",
  "13.6": "Work Program",
  "14.1": "Gathering Information for Analyses and Evaluation",
  "14.2": "Analyses and Potential Engagement Findings",
  "14.3": "Evaluation of Findings",
  "14.4": "Recommendations and Action Plans",
  "14.5": "Engagement Conclusions",
  "14.6": "Engagement Documentation",
  "15.1": "Final Engagement Communication",
  "15.2": "Confirming the Implementation of Recommendations or Action Plans",
} as const;

export type StandardId = keyof typeof IIA_STANDARDS;
