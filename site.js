// Boots the Open Agentic Web browser runtime in #agent-app
import { App } from "./script.js";

export class AssistantMount {
  static GREETING = "Welcome to AXIORETH Agentic Audit & Telemetry Lab. Ask me to compare our verified CPU anomaly benchmarks, run live 3-tier conformal triage on operational telemetry, or commit a SHA-256 cryptographic audit receipt.";

  static DIALOGS = {
    commit_audit_receipt: {
      title: "Commit SHA-256 audit receipt?",
      sentence: "This will lock the staged triage batch into the on-page cryptographic receipt ledger.",
      confirm: "Commit receipt",
      decline: "Don't commit"
    }
  };

  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      const needsKey = !booted.engine.mockLLM && !booted.engine.publisherFundedLLM && (!booted.engine.byokKey || booted.engine.byokKey === "demo");
      if (status) {
        status.textContent = needsKey
          ? "Open Agentic Web runtime ready. Add your LLM provider key in AI model settings below to chat with the 3-agent network — or use the deterministic CPU workbench above with zero API key."
          : "Open Agentic Web 3-agent network connected to this page.";
      }
      if (!needsKey) {
        const first = document.querySelector("#ns-msgs .ns-msg.bot");
        if (first) first.textContent = AssistantMount.GREETING;
      }
      return booted.engine;
    } catch (error) {
      if (status) status.textContent = "The assistant could not load. You can still use the deterministic CPU workbench above.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  static review(request) {
    const copy = AssistantMount.DIALOGS[request?.name];
    if (!copy) return AssistantMount.defaultReview ? AssistantMount.defaultReview(request) : Promise.resolve(true);
    const state = App.page.getState();
    const auditor = request?.args?.auditorName || "Auditor";
    const items = state.stagedQueue.length || (state.lastTriageSummary ? 1 : 0);
    return new Promise((resolve) => {
      const dlg = document.createElement("dialog");
      dlg.className = "confirm-dialog";
      dlg.innerHTML = `
        <h3>${copy.title}</h3>
        <p>${copy.sentence}</p>
        <p><strong>Auditor:</strong> ${auditor} · <strong>Batches:</strong> ${items} · <strong>State:</strong> v${state.version}</p>
        <div class="dialog-actions">
          <button type="button" class="btn-secondary" data-choice="no">${copy.decline}</button>
          <button type="button" class="btn-primary" data-choice="yes">${copy.confirm}</button>
        </div>`;
      document.body.appendChild(dlg);
      dlg.addEventListener("click", (ev) => {
        const choice = ev.target?.dataset?.choice;
        if (!choice) return;
        dlg.close();
        dlg.remove();
        resolve(choice === "yes");
      });
      dlg.addEventListener("cancel", () => { dlg.remove(); resolve(false); });
      dlg.showModal();
    });
  }
}

AssistantMount.start();
