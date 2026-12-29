// Boots Cognizant's Open Agentic Web browser runtime in #agent-app (zero innerHTML with user text)
import { App } from "./script.js";

export class AssistantMount {
  static GREETING = "Welcome to AXIORETH Claims Triage Desk. Ask me to summarize escalated claims, filter the queue, check linked UK SIU guidelines, or commit a SHA-256 hash-chained audit block.";

  static DIALOGS = {
    commit_audit_block: {
      title: "Append block to SHA-256 audit chain?",
      sentence: "This permanently appends the escalated claims batch to the on-page hash-chained audit log.",
      confirm: "Commit block",
      decline: "Cancel"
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
          ? "Open Agentic Web runtime ready. Open AI model settings below to enter your own LLM key (Otari, OpenRouter, OpenAI, or DeepSeek) — or expand the recorded real-LLM replay below."
          : "Open Agentic Web 3-agent network connected.";
      }
      if (!needsKey) {
        const first = document.querySelector("#ns-msgs .ns-msg.bot");
        if (first) first.textContent = AssistantMount.GREETING;
      }
      return booted.engine;
    } catch (error) {
      if (status) status.textContent = "The AI runtime could not load. The CSV triage desk and hash-chained audit log above still work.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  static review(request) {
    const copy = AssistantMount.DIALOGS[request?.name];
    if (!copy) return AssistantMount.defaultReview ? AssistantMount.defaultReview(request) : Promise.resolve(true);
    const state = App.page.getState();
    const auditor = String(request?.args?.auditorName || "Auditor");
    const count = state.stagedBatch ? state.stagedBatch.claimCount : state.counts.ESCALATE;
    return new Promise((resolve) => {
      const dlg = document.createElement("dialog");
      dlg.className = "confirm-dialog";
      const h3 = document.createElement("h3"); h3.textContent = copy.title;
      const p1 = document.createElement("p"); p1.textContent = copy.sentence;
      const p2 = document.createElement("p"); p2.textContent = `Auditor: ${auditor} · Escalated claims: ${count} · State: v${state.version}`;
      const actions = document.createElement("div"); actions.className = "dialog-actions";
      const noBtn = document.createElement("button"); noBtn.type = "button"; noBtn.className = "btn-secondary"; noBtn.textContent = copy.decline; noBtn.dataset.choice = "no";
      const yesBtn = document.createElement("button"); yesBtn.type = "button"; yesBtn.className = "btn-primary"; yesBtn.textContent = copy.confirm; yesBtn.dataset.choice = "yes";
      actions.append(noBtn, yesBtn);
      dlg.append(h3, p1, p2, actions);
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
