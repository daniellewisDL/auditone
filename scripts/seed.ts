/**
 * Demo seed: "Meridian Manufacturing" — a coherent fictional company so the
 * app is explorable immediately. Doubles as the e2e fixture.
 *
 *   pnpm db:seed
 *
 * Idempotent: skips if the Meridian org marker already exists.
 * Demo logins (password for all: auditone-demo-123):
 *   manager@meridian.example  (audit manager)
 *   auditor@meridian.example  (auditor)
 *   auditee@meridian.example  (auditee portal)
 * The admin account is whatever you created at /setup.
 */
import "dotenv/config";
import { eq } from "drizzle-orm";
import { db } from "../src/server/db";
import {
  appSettings,
  auditPlans,
  engagements,
  entities,
  issues,
  issueStatusHistory,
  kris,
  kriValues,
  planItems,
  planVersionItems,
  planVersions,
  ratingSchemeLevels,
  ratingSchemes,
  rcmRows,
  remediationUpdates,
  reportBlocks,
  reports,
  riskAssessments,
  riskAssessmentScores,
  riskFactors,
  riskScaleLevels,
  riskScales,
  scopeDocs,
  templates,
  users,
  workpapers,
  workProgramSteps,
  workPrograms,
} from "../src/server/db/schema";
import { auth } from "../src/server/auth/auth";

const DEMO_PASSWORD = "auditone-demo-123";
const ORG = "Meridian Manufacturing";

async function ensureUser(name: string, email: string, role: "audit_manager" | "auditor" | "auditee") {
  const [existing] = await db.select().from(users).where(eq(users.email, email));
  if (existing) return existing.id;
  const result = await auth.api.signUpEmail({
    body: { name, email, password: DEMO_PASSWORD },
  });
  await db.update(users).set({ role }).where(eq(users.id, result.user.id));
  return result.user.id;
}

async function main() {
  const [org] = await db.select().from(appSettings).limit(1);
  if (org?.orgName === ORG) {
    console.log("Seed marker found — Meridian demo already present. Nothing to do.");
    return;
  }

  console.log("Seeding Meridian Manufacturing…");

  // ── Users ────────────────────────────────────────────────────────────────
  const managerId = await ensureUser("Morgan Reyes", "manager@meridian.example", "audit_manager");
  const auditorId = await ensureUser("Alex Chen", "auditor@meridian.example", "auditor");
  const auditeeId = await ensureUser("Sam Patel", "auditee@meridian.example", "auditee");

  // ── Org ──────────────────────────────────────────────────────────────────
  if (org) {
    await db.update(appSettings).set({ orgName: ORG }).where(eq(appSettings.id, org.id));
  } else {
    await db.insert(appSettings).values({ orgName: ORG });
  }

  // ── Methodology config ───────────────────────────────────────────────────
  const [scale] = await db
    .insert(riskScales)
    .values({ name: "Composite Risk (5-point)", type: "composite", createdBy: managerId })
    .returning({ id: riskScales.id });
  const levelDefs = [
    { label: "Minimal", value: 1, color: "#22c55e" },
    { label: "Low", value: 2, color: "#84cc16" },
    { label: "Moderate", value: 3, color: "#eab308" },
    { label: "High", value: 4, color: "#f97316" },
    { label: "Critical", value: 5, color: "#ef4444" },
  ];
  const levels = await db
    .insert(riskScaleLevels)
    .values(levelDefs.map((l, i) => ({ ...l, scaleId: scale.id, sortOrder: i })))
    .returning({ id: riskScaleLevels.id, value: riskScaleLevels.value });

  const factorDefs = [
    { name: "Financial materiality", weight: "2" },
    { name: "Process complexity", weight: "1.5" },
    { name: "Change since last audit", weight: "1.5" },
    { name: "Fraud exposure", weight: "2" },
    { name: "Regulatory sensitivity", weight: "1" },
    { name: "Prior audit results", weight: "1" },
  ];
  const factors = await db
    .insert(riskFactors)
    .values(
      factorDefs.map((f, i) => ({
        ...f,
        scaleId: scale.id,
        sortOrder: i,
        createdBy: managerId,
      })),
    )
    .returning({ id: riskFactors.id, weight: riskFactors.weight });

  const [severityScheme] = await db
    .insert(ratingSchemes)
    .values({ name: "Issue Severity", kind: "issue_severity", createdBy: managerId })
    .returning({ id: ratingSchemes.id });
  const severityLevels = await db
    .insert(ratingSchemeLevels)
    .values(
      [
        { label: "Low", color: "#22c55e" },
        { label: "Medium", color: "#eab308" },
        { label: "High", color: "#f97316" },
        { label: "Critical", color: "#ef4444" },
      ].map((l, i) => ({ ...l, schemeId: severityScheme.id, sortOrder: i })),
    )
    .returning({ id: ratingSchemeLevels.id, label: ratingSchemeLevels.label });

  await db.insert(ratingSchemes).values({
    name: "Engagement Opinion",
    kind: "engagement_opinion",
    createdBy: managerId,
  });

  const [wpTemplate] = await db
    .insert(templates)
    .values({
      name: "Standard Process Audit Program",
      type: "work_program",
      description: "Baseline steps for a process-level assurance engagement.",
      content: {
        items: [
          "Obtain and document an understanding of the process (walkthrough)",
          "Identify key risks and controls; build the RCM",
          "Test control design for key controls",
          "Test operating effectiveness on a sample basis",
          "Perform data analytics over the full population",
          "Evaluate exceptions and draft findings",
          "Clear review notes and finalize workpapers",
          "Debrief results with process management",
        ],
      },
      createdBy: managerId,
    })
    .returning({ id: templates.id });

  // ── Audit universe ───────────────────────────────────────────────────────
  const divisions = await db
    .insert(entities)
    .values(
      ["Finance", "Operations", "Commercial", "Technology"].map((name) => ({
        name: `${name} Division`,
        type: "division" as const,
        status: "active" as const,
        createdBy: managerId,
      })),
    )
    .returning({ id: entities.id, name: entities.name });

  const childDefs: [string, string][] = [
    ["Procure-to-Pay", "Finance Division"],
    ["Order-to-Cash", "Finance Division"],
    ["Payroll", "Finance Division"],
    ["Financial Close & Reporting", "Finance Division"],
    ["Treasury & Cash Management", "Finance Division"],
    ["Production Planning", "Operations Division"],
    ["Inventory Management", "Operations Division"],
    ["Plant Maintenance", "Operations Division"],
    ["Quality Assurance", "Operations Division"],
    ["Logistics & Distribution", "Operations Division"],
    ["Sales Contracting", "Commercial Division"],
    ["Pricing & Rebates", "Commercial Division"],
    ["Customer Master Data", "Commercial Division"],
    ["Marketing Spend", "Commercial Division"],
    ["IT General Controls", "Technology Division"],
    ["Cybersecurity Operations", "Technology Division"],
    ["ERP Change Management", "Technology Division"],
    ["Identity & Access Management", "Technology Division"],
    ["Business Continuity & DR", "Technology Division"],
    ["Third-Party Risk Management", "Technology Division"],
  ];
  const children = await db
    .insert(entities)
    .values(
      childDefs.map(([name, parent]) => ({
        name,
        type: "process" as const,
        parentId: divisions.find((d) => d.name === parent)!.id,
        ownerName: "Sam Patel",
        ownerEmail: "auditee@meridian.example",
        status: "active" as const,
        createdBy: managerId,
      })),
    )
    .returning({ id: entities.id, name: entities.name });

  // ── Risk assessments (2026, finalized) ───────────────────────────────────
  const byValue = (v: number) => levels[levelDefs.findIndex((l) => l.value === v)];
  // Deterministic pseudo-random scores per entity.
  let n = 0;
  for (const child of children) {
    n += 1;
    const [assessment] = await db
      .insert(riskAssessments)
      .values({ entityId: child.id, period: "2026-Q2", createdBy: managerId })
      .returning({ id: riskAssessments.id });
    let composite = 0;
    const scores = factors.map((f, i) => {
      const value = ((n * 3 + i * 5) % 5) + 1;
      composite += value * parseFloat(f.weight);
      return {
        assessmentId: assessment.id,
        factorId: f.id,
        levelId: byValue(value).id,
        value,
        rationale: "Assessed during the 2026-Q2 refresh cycle.",
      };
    });
    await db.insert(riskAssessmentScores).values(scores);
    await db
      .update(riskAssessments)
      .set({
        status: "final",
        compositeScore: composite.toFixed(2),
        finalizedAt: new Date("2026-04-15T10:00:00Z"),
        finalizedBy: managerId,
      })
      .where(eq(riskAssessments.id, assessment.id));
  }

  // ── KRIs ─────────────────────────────────────────────────────────────────
  const p2p = children.find((c) => c.name === "Procure-to-Pay")!;
  const iam = children.find((c) => c.name === "Identity & Access Management")!;
  const [kri1] = await db
    .insert(kris)
    .values({
      entityId: p2p.id,
      name: "Duplicate payment rate",
      unit: "%",
      targetValue: "0.1",
      warnThreshold: "0.5",
      alertThreshold: "1",
      createdBy: managerId,
    })
    .returning({ id: kris.id });
  const [kri2] = await db
    .insert(kris)
    .values({
      entityId: iam.id,
      name: "Overdue access reviews",
      unit: "count",
      targetValue: "0",
      warnThreshold: "5",
      alertThreshold: "15",
      createdBy: managerId,
    })
    .returning({ id: kris.id });
  await db.insert(kriValues).values([
    { kriId: kri1.id, value: "0.4", asOfDate: "2026-05-31", source: "manual", createdBy: auditorId },
    { kriId: kri1.id, value: "0.7", asOfDate: "2026-06-30", source: "manual", createdBy: auditorId },
    { kriId: kri2.id, value: "18", asOfDate: "2026-06-30", source: "manual", createdBy: auditorId },
  ]);

  // ── 2026 plan with approval + one amendment ─────────────────────────────
  const [plan] = await db
    .insert(auditPlans)
    .values({ year: 2026, title: "2026 Internal Audit Plan", status: "approved", createdBy: managerId })
    .returning({ id: auditPlans.id });

  const pickAssessment = async (entityId: string) => {
    const [a] = await db
      .select({ id: riskAssessments.id })
      .from(riskAssessments)
      .where(eq(riskAssessments.entityId, entityId));
    return a?.id ?? null;
  };

  const planDefs: [string, number, number][] = [
    ["Procure-to-Pay Process Audit", 1, 350],
    ["Identity & Access Management Audit", 1, 300],
    ["Inventory Management Audit", 2, 280],
    ["Payroll Audit", 2, 220],
    ["ERP Change Management Audit", 3, 260],
    ["Pricing & Rebates Audit", 3, 300],
    ["Business Continuity & DR Review", 4, 200],
    ["Third-Party Risk Advisory", 4, 150],
  ];
  const items: (typeof planItems.$inferSelect)[] = [];
  for (const [title, quarter, hours] of planDefs) {
    const entityName = title
      .replace(/ (Process Audit|Audit|Review|Advisory)$/g, "")
      .trim();
    const entity = children.find((c) => c.name.startsWith(entityName.split(" ")[0]) && c.name.includes(entityName.split(" ").at(-1) ?? ""))
      ?? children.find((c) => title.startsWith(c.name));
    const target = entity ?? children[0];
    const [item] = await db
      .insert(planItems)
      .values({
        planId: plan.id,
        entityId: target.id,
        title,
        type: title.includes("Advisory") ? "advisory" : "assurance",
        quarter,
        estimatedHours: hours,
        status: "approved",
        driverAssessmentId: await pickAssessment(target.id),
        rationale: "High composite risk in the 2026-Q2 assessment.",
        createdBy: managerId,
      })
      .returning();
    items.push(item);
  }

  const snapshotOf = (item: (typeof items)[number]) => ({
    title: item.title,
    type: item.type,
    quarter: item.quarter,
    estimatedHours: item.estimatedHours,
    status: item.status,
    entityId: item.entityId,
    rationale: item.rationale,
  });

  const [v1] = await db
    .insert(planVersions)
    .values({
      planId: plan.id,
      versionNo: 1,
      reason: "Initial annual plan approval",
      approvedBy: managerId,
      approvedAt: new Date("2026-01-10T09:00:00Z"),
    })
    .returning({ id: planVersions.id });
  await db.insert(planVersionItems).values(
    items.slice(0, 7).map((item) => ({
      versionId: v1.id,
      planItemId: item.id,
      snapshot: snapshotOf(item),
    })),
  );
  const [v2] = await db
    .insert(planVersions)
    .values({
      planId: plan.id,
      versionNo: 2,
      reason: "Q2 amendment: added third-party risk advisory after supplier incident",
      approvedBy: managerId,
      approvedAt: new Date("2026-05-02T09:00:00Z"),
    })
    .returning({ id: planVersions.id });
  await db.insert(planVersionItems).values(
    items.map((item) => ({
      versionId: v2.id,
      planItemId: item.id,
      snapshot: snapshotOf(item),
    })),
  );

  // ── Engagements at three stages ─────────────────────────────────────────
  async function buildEngagement(
    itemTitle: string,
    phase: "planning" | "fieldwork" | "wrapup",
  ) {
    const item = items.find((i) => i.title === itemTitle)!;
    const [engagement] = await db
      .insert(engagements)
      .values({
        planItemId: item.id,
        entityId: item.entityId!,
        title: item.title,
        phase,
        leadId: auditorId,
        objective:
          "Assess the design and operating effectiveness of key controls and identify improvement opportunities.",
        startDate: phase === "planning" ? "2026-07-01" : "2026-02-01",
        endDate: phase === "wrapup" ? "2026-04-30" : null,
        createdBy: managerId,
      })
      .returning({ id: engagements.id });
    await db
      .update(planItems)
      .set({ engagementId: engagement.id, status: phase === "wrapup" ? "complete" : "in_progress" })
      .where(eq(planItems.id, item.id));

    await db.insert(scopeDocs).values({
      engagementId: engagement.id,
      status: phase === "planning" ? "draft" : "final",
      content: {
        text: `Objectives\n- Evaluate key controls over ${item.title.replace(/ (Process Audit|Audit|Review|Advisory)$/g, "")}.\n\nScope\n- In scope: FY26 activity through the fieldwork date.\n- Out of scope: entity-level controls covered by SOX testing.`,
      },
      createdBy: auditorId,
    });

    if (phase !== "planning") {
      await db.insert(rcmRows).values([
        {
          engagementId: engagement.id,
          sortOrder: 0,
          riskDescription: "Duplicate or fraudulent payments are processed and not detected.",
          controlDescription: "System three-way match blocks invoices without matching PO and receipt.",
          controlType: "preventive",
          controlFrequency: "continuous",
          testApproach: "Full-population analytics over FY26 payments; re-perform match on exceptions.",
        },
        {
          engagementId: engagement.id,
          sortOrder: 1,
          riskDescription: "Master data changes are made without authorization.",
          controlDescription: "Vendor master changes require second-person approval in the ERP.",
          controlType: "preventive",
          controlFrequency: "continuous",
          testApproach: "Sample 25 changes; inspect approval evidence.",
        },
      ]);

      const [program] = await db
        .insert(workPrograms)
        .values({
          engagementId: engagement.id,
          templateId: wpTemplate.id,
          name: "Standard Process Audit Program",
          createdBy: auditorId,
        })
        .returning({ id: workPrograms.id });
      const stepRows = (
        (await db.select().from(templates).where(eq(templates.id, wpTemplate.id)))[0]
          .content as { items: string[] }
      ).items;
      await db.insert(workProgramSteps).values(
        stepRows.map((description, i) => ({
          workProgramId: program.id,
          sortOrder: i,
          description,
          assignedTo: auditorId,
          status:
            phase === "wrapup"
              ? ("complete" as const)
              : i < 3
                ? ("complete" as const)
                : ("in_progress" as const),
        })),
      );

      await db.insert(workpapers).values([
        {
          engagementId: engagement.id,
          refNo: "A-1",
          title: "Process walkthrough",
          content: { text: "Purpose\nDocument the end-to-end process.\n\nConclusion\nProcess understood; key controls identified." },
          status: "approved",
          preparerId: auditorId,
          preparedAt: new Date("2026-02-20T12:00:00Z"),
          reviewerId: managerId,
          reviewedAt: new Date("2026-02-22T12:00:00Z"),
          createdBy: auditorId,
        },
        {
          engagementId: engagement.id,
          refNo: "B-1",
          title: "Control testing — three-way match",
          content: { text: "Work performed\nAnalytics over FY26 population.\n\nResults\n14 duplicate payments identified totaling $86k." },
          status: phase === "wrapup" ? "approved" : "in_review",
          preparerId: auditorId,
          preparedAt: new Date("2026-03-10T12:00:00Z"),
          ...(phase === "wrapup"
            ? { reviewerId: managerId, reviewedAt: new Date("2026-03-12T12:00:00Z") }
            : {}),
          createdBy: auditorId,
        },
      ]);
    }
    return engagement.id;
  }

  const wrapupEngagementId = await buildEngagement("Procure-to-Pay Process Audit", "wrapup");
  await buildEngagement("Identity & Access Management Audit", "fieldwork");
  await buildEngagement("Inventory Management Audit", "planning");

  // ── Issues across the lifecycle ─────────────────────────────────────────
  const sev = (label: string) => severityLevels.find((s) => s.label === label)!.id;
  const issueDefs: {
    title: string;
    severity: string;
    status: "draft" | "issued" | "in_remediation" | "evidence_submitted" | "closed_verified" | "risk_accepted" | "reopened";
    due: string;
    entityId: string;
    engagementId?: string;
  }[] = [
    { title: "Duplicate vendor payments not prevented", severity: "High", status: "in_remediation", due: "2026-09-30", entityId: p2p.id, engagementId: wrapupEngagementId },
    { title: "Vendor master changes lack second approval", severity: "Medium", status: "issued", due: "2026-10-31", entityId: p2p.id, engagementId: wrapupEngagementId },
    { title: "Privileged accounts without MFA", severity: "Critical", status: "evidence_submitted", due: "2026-08-15", entityId: iam.id },
    { title: "Quarterly access reviews overdue", severity: "High", status: "in_remediation", due: "2026-06-30", entityId: iam.id },
    { title: "Terminated user access not removed timely", severity: "High", status: "closed_verified", due: "2026-04-30", entityId: iam.id },
    { title: "Cycle count variances not investigated", severity: "Medium", status: "issued", due: "2026-11-30", entityId: children.find((c) => c.name === "Inventory Management")!.id },
    { title: "Manual journal entries lack support", severity: "Medium", status: "risk_accepted", due: "2026-07-31", entityId: children.find((c) => c.name === "Financial Close & Reporting")!.id },
    { title: "DR test not performed in 24 months", severity: "High", status: "reopened", due: "2026-05-31", entityId: children.find((c) => c.name === "Business Continuity & DR")!.id },
    { title: "Rebate accruals based on stale rates", severity: "Low", status: "draft", due: "2026-12-31", entityId: children.find((c) => c.name === "Pricing & Rebates")!.id },
    { title: "Payroll change log not reviewed", severity: "Low", status: "issued", due: "2026-10-15", entityId: children.find((c) => c.name === "Payroll")!.id },
  ];
  for (const def of issueDefs) {
    const [issue] = await db
      .insert(issues)
      .values({
        engagementId: def.engagementId ?? null,
        entityId: def.entityId,
        title: def.title,
        condition: "Testing identified control gaps requiring remediation.",
        criteria: "Company policy and standard control expectations.",
        cause: "Process and monitoring gaps.",
        effect: "Increased risk of financial loss or compliance failure.",
        severityLevelId: sev(def.severity),
        recommendation: "Remediate the control gap and implement monitoring.",
        managementResponse: "Agreed. Remediation plan in progress.",
        ownerUserId: def.status === "draft" ? null : auditeeId,
        dueDate: def.due,
        status: def.status,
        closedAt: def.status === "closed_verified" ? new Date("2026-05-05T12:00:00Z") : null,
        createdBy: auditorId,
      })
      .returning({ id: issues.id });
    await db.insert(issueStatusHistory).values({
      issueId: issue.id,
      fromStatus: null,
      toStatus: def.status,
      actorId: managerId,
      note: "Seeded demo state",
    });
    if (["in_remediation", "evidence_submitted"].includes(def.status)) {
      await db.insert(remediationUpdates).values({
        issueId: issue.id,
        authorId: auditeeId,
        narrative: "Remediation underway — control changes deployed to the ERP; evidence being compiled.",
      });
    }
  }

  // ── Issued report for the completed engagement ──────────────────────────
  const [report] = await db
    .insert(reports)
    .values({
      engagementId: wrapupEngagementId,
      title: "Internal Audit Report — Procure-to-Pay",
      status: "draft",
      createdBy: managerId,
    })
    .returning({ id: reports.id });
  await db.insert(reportBlocks).values([
    { reportId: report.id, orderIndex: 0, type: "heading", content: { text: "Internal Audit Report — Procure-to-Pay" } },
    {
      reportId: report.id,
      orderIndex: 1,
      type: "exec_summary_ai",
      content: {
        text: "Internal Audit completed a review of the Procure-to-Pay process. Overall, controls require improvement: analytics identified duplicate payments totaling $86k, and vendor master data changes lacked consistent secondary approval. Management has agreed remediation plans with target dates in Q3–Q4 2026.",
      },
    },
    { reportId: report.id, orderIndex: 2, type: "scope_auto", content: null },
    { reportId: report.id, orderIndex: 3, type: "findings_table_auto", content: null },
  ]);

  console.log("Seed complete.");
  console.log("Demo logins (password: %s):", DEMO_PASSWORD);
  console.log("  manager@meridian.example / auditor@meridian.example / auditee@meridian.example");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
