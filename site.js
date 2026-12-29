// Boots the Open Agentic Web browser runtime in #agent-app AND binds the Zero-Key Judge Sandbox
import { App } from "./script.js";

export class AssistantMount {
  static GREETING = "Welcome to AXIORETH Agentic Audit & Telemetry Lab. Ask me to check our verified CPU benchmarks, run live 3-tier triage on an example stream, or lock a SHA-256 audit receipt.";

  static DIALOGS = {
    commit_audit_receipt: {
      title: "Lock SHA-256 audit receipt?",
      sentence: "This permanently records the current triage batch in the on-page receipt ledger.",
      confirm: "Lock receipt",
      decline: "Cancel"
    }
  };

  static async start() {
    AssistantMount.bindSandbox();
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
          ? "Full Open Agentic Web runtime loaded. Use the Zero-Key Agent Sandbox above right now, or add your own LLM key in AI model settings below."
          : "Open Agentic Web 3-agent network connected.";
      }
      if (!needsKey) {
        const first = document.querySelector("#ns-msgs .ns-msg.bot");
        if (first) first.textContent = AssistantMount.GREETING;
      }
      return booted.engine;
    } catch (error) {
      if (status) status.textContent = "LLM runtime could not load. The Zero-Key Agent Sandbox and CPU workbench above remain fully functional.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  static bindSandbox() {
    const inp = document.getElementById("sandbox-input");
    const btn = document.getElementById("sandbox-run");
    const log = document.getElementById("sandbox-log");
    const runPrompt = async (text) => {
      if (!text.trim() || !log) return;
      const out = await App.page.runLocalAgentSandbox(text, AssistantMount.review);
      const traceHtml = out.trace.map(t => `<div class="trace-line"><code>[${t.agent}]</code> ${t.step}</div>`).join("");
      log.innerHTML = `<div class="sandbox-turn"><div class="sandbox-q"><strong>You:</strong> ${text}</div>${traceHtml}<div class="sandbox-a"><strong>Result:</strong> ${out.answer}</div></div>` + log.innerHTML;
    };
    if (btn && inp) {
      btn.addEventListener("click", () => { runPrompt(inp.value); inp.value = ""; });
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { runPrompt(inp.value); inp.value = ""; } });
    }
    document.querySelectorAll("[data-sandbox-prompt]").forEach(b => {
      b.addEventListener("click", () => runPrompt(b.getAttribute("data-sandbox-prompt")));
    });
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
