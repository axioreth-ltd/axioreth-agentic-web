// Open Agentic Web site actions for AXIORETH Claims Triage Desk
import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_claims_state",
      description: "Read the loaded insurance claims CSV batch, queue counts (Auto-Approve, Analyst Review, Escalate), escalated claim details, state version, and SHA-256 audit chain status. Call before answering about the queue or before committing an audit block.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState()
    });

    actions.register({
      name: "filter_queue",
      description: "Filter the visible claims table to ALL, ESCALATE, ANALYST_REVIEW, or AUTO_APPROVE and return the matching claims.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["tier"],
        properties: {
          tier: { type: "string", enum: ["ALL", "ESCALATE", "ANALYST_REVIEW", "AUTO_APPROVE"], description: "Queue tier to display." }
        }
      },
      execute: (args) => App.page.filterQueue(args.tier)
    });

    actions.register({
      name: "load_sample_batch",
      description: "Load the illustrative 30-claim synthetic sample CSV into the triage workbench.",
      effect: "write",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.loadSampleBatch()
    });

    actions.register({
      name: "stage_escalations",
      description: "Stage all currently escalated claims into a batch ready for the SHA-256 hash-chained audit log. Increments state version.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: { note: { type: "string", maxLength: 140, description: "Optional SIU review note." } }
      },
      execute: (args) => App.page.stageEscalations(args?.note)
    });

    actions.register({
      name: "commit_audit_block",
      description: "Irreversibly append a SHA-256 hash-chained block to the on-page audit log for the staged/escalated claims. First call website_get_claims_state in the same turn to obtain expectedVersion.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["auditorName", "expectedVersion"],
        properties: {
          auditorName: { type: "string", minLength: 1, maxLength: 80, description: "Name of the claims analyst or SIU auditor." },
          expectedVersion: { type: "integer", minimum: 1, description: "Current page state version from website_get_claims_state." }
        }
      },
      execute: (args) => App.page.commitAuditBlock(args)
    });

    actions.register({
      name: "verify_audit_chain",
      description: "Recompute every SHA-256 hash link from genesis to verify the audit log chain has not been altered.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.verifyAuditChain()
    });
  }
}

export const registerActions = SiteActions.registerActions;
