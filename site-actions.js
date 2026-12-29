// Open Agentic Web site actions for AXIORETH Agentic Audit & Telemetry Lab
import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_lab_state",
      description: "Read AXIORETH's verified headline benchmark metrics, available presets, current triage summary, audit queue, state version, and committed SHA-256 receipts. Call before answering about page state or before committing a receipt.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState()
    });

    actions.register({
      name: "compare_methods",
      description: "Compare AXIORETH Core against classical detectors (RegMahalanobis, IsolationForest, ECOD, COPOD, LOF) on one verified public benchmark domain with measured PR-AUC, ROC-AUC, and CPU latency.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["domain"],
        properties: {
          domain: {
            type: "string",
            enum: App.page.benchmarkIds(),
            description: "Benchmark domain id: nab, robot, german_credit, or nasa_power."
          }
        }
      },
      execute: (args) => App.page.compareMethods(args.domain)
    });

    actions.register({
      name: "run_triage",
      description: "Run deterministic in-browser CPU anomaly detection and split-conformal 3-tier triage (AUTO_APPROVE, ANALYST_REVIEW, ESCALATE) on a preset or custom numeric stream. Updates the live chart and triage table.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          presetId: {
            type: "string",
            enum: App.page.presetIds(),
            description: "Optional built-in operational scenario preset."
          },
          customValues: {
            type: "array",
            items: { type: "number" },
            minItems: 8,
            maxItems: 200,
            description: "Optional custom numeric time-series or claim amounts (at least 8 values)."
          },
          alpha: {
            type: "number",
            minimum: 0.01,
            maximum: 0.49,
            description: "Optional conformal significance level (default 0.10)."
          }
        }
      },
      execute: (args) => App.page.runTriage(args)
    });

    actions.register({
      name: "stage_record",
      description: "Stage a scenario's triage batch into the visible audit queue for cryptographic receipt signing. Reversible; increments state version.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["presetId"],
        properties: {
          presetId: {
            type: "string",
            enum: App.page.presetIds(),
            description: "Scenario preset id to stage."
          },
          note: {
            type: "string",
            maxLength: 120,
            description: "Short audit note."
          }
        }
      },
      execute: (args) => App.page.stageRecord(args)
    });

    actions.register({
      name: "commit_audit_receipt",
      description: "Irreversibly commit the staged audit queue (or active triage batch) into the on-page ledger with a Web Crypto SHA-256 cryptographic receipt. First call website_get_lab_state in the same turn to obtain the current expectedVersion.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["auditorName", "expectedVersion"],
        properties: {
          auditorName: {
            type: "string",
            minLength: 1,
            maxLength: 80,
            description: "Name of the auditor committing this receipt."
          },
          expectedVersion: {
            type: "integer",
            minimum: 1,
            description: "Current state version from website_get_lab_state or the latest write action."
          }
        }
      },
      execute: (args) => App.page.commitAuditReceipt(args)
    });
  }
}

export const registerActions = SiteActions.registerActions;
