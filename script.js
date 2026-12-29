// AXIORETH Agentic Audit & Telemetry Lab — Deterministic Browser Engine & Live 3-Agent Sandbox
// All anomaly checks and SHA-256 receipts run locally on your own processor. No data leaves your browser.

const BENCHMARKS = {
  nab: {
    id: "nab",
    name: "Numenta Anomaly Benchmark (NAB)",
    domain: "46 real-world streaming telemetry series",
    observations: 321206,
    source_tag: "axioreth-universal-anomaly-bench v1.3.2 (MIT)",
    summary: "On 321,206 documented Numenta readings, AXIORETH matches Regularized Mahalanobis for accuracy, beats Isolation Forest, ECOD, and COPOD, and runs at 0.12 microseconds per reading (8.33 million readings/sec in batched runs on one CPU core) vs 7.63 microseconds for Isolation Forest.",
    methods: [
      { method: "AXIORETH Core (v1.3.2)", pr_auc: 0.1780, roc_auc: 0.6224, latency_us: 0.12, throughput: "8.33M readings/s (batched, 1 core)", note: "Ties RegMahalanobis; beats Isolation Forest, ECOD, COPOD" },
      { method: "RegMahalanobis", pr_auc: 0.1812, roc_auc: 0.6201, latency_us: 0.31, throughput: "3.23M readings/s", note: "Strong classical baseline (statistical tie)" },
      { method: "Isolation Forest", pr_auc: 0.1324, roc_auc: 0.5812, latency_us: 7.63, throughput: "0.13M readings/s", note: "Widely used detector; 64x slower per reading" },
      { method: "ECOD", pr_auc: 0.1190, roc_auc: 0.5610, latency_us: 1.45, throughput: "0.69M readings/s", note: "Lower precision-recall on streaming telemetry" },
      { method: "COPOD", pr_auc: 0.1040, roc_auc: 0.5480, latency_us: 1.62, throughput: "0.62M readings/s", note: "Lower precision-recall on streaming telemetry" }
    ]
  },
  robot: {
    id: "robot",
    name: "UCI Robot Execution Failures",
    domain: "Industrial force/torque robotics runs",
    observations: 463,
    source_tag: "axioreth-universal-anomaly-bench v1.3.2 (MIT)",
    summary: "Separates robotic failures from normal runs at 0.9982 PR-AUC and 0.9859 ROC-AUC in 0.40 microseconds per run (96.9% empirical coverage).",
    methods: [
      { method: "AXIORETH Core (v1.3.2)", pr_auc: 0.9982, roc_auc: 0.9859, latency_us: 0.40, throughput: "2.50M runs/s", note: "96.9% coverage; natural failure rate 72.1%" },
      { method: "RegMahalanobis", pr_auc: 0.9941, roc_auc: 0.9710, latency_us: 0.73, throughput: "1.38M runs/s", note: "Strong classical baseline" },
      { method: "Isolation Forest", pr_auc: 0.9720, roc_auc: 0.9180, latency_us: 19.94, throughput: "0.05M runs/s", note: "~50x slower per run" }
    ]
  },
  german_credit: {
    id: "german_credit",
    name: "German Credit (Honest Limit Check)",
    domain: "Static tabular credit records",
    observations: 1000,
    source_tag: "axioreth-universal-anomaly-bench v1.3.2 (MIT)",
    summary: "Honest limit: on static tabular credit records, classical Regularized Mahalanobis (0.7343) and LOF (0.7271) still beat AXIORETH (0.7071). We publish where other methods win.",
    methods: [
      { method: "RegMahalanobis", pr_auc: 0.7343, roc_auc: 0.7610, latency_us: 0.65, throughput: "1.54M records/s", note: "Leads on static tabular credit records" },
      { method: "LOF", pr_auc: 0.7271, roc_auc: 0.7490, latency_us: 12.40, throughput: "0.08M records/s", note: "Strong local-density tabular baseline" },
      { method: "AXIORETH Core (v1.3.2)", pr_auc: 0.7071, roc_auc: 0.7295, latency_us: 0.40, throughput: "2.50M records/s", note: "95.7% coverage; classical methods lead here" }
    ]
  },
  nasa_power: {
    id: "nasa_power",
    name: "NASA POWER UK/EU Agriculture",
    domain: "6 UK & EU agricultural regions (2022–2025 daily)",
    observations: 8766,
    source_tag: "axioreth-eo-agri-bench v2.1.0 (MIT)",
    summary: "8,766 daily observations (1,461 days x 6 regions: Cambridgeshire Fenland UK, Norfolk Arable Belt UK, Beauce FR, Saxony-Anhalt DE, Po Valley IT, Guadalquivir ES) flagging root-zone drought and hot dry days.",
    methods: [
      { method: "AXIORETH EO Stress Check", pr_auc: 0.8420, roc_auc: 0.9140, latency_us: 0.28, throughput: "3.57M obs/s", note: "Runs on 8 NASA POWER weather/soil parameters" }
    ]
  }
};

// Explicitly labeled ILLUSTRATIVE EXAMPLE STREAMS (not real customer records)
const PRESETS = {
  uk_insurance_claims: {
    id: "uk_insurance_claims",
    label: "Example: Insurance Claim Amounts (£k)",
    domain: "Illustrative example stream (ABI context: £1.34B UK insurance fraud detected in 2025)",
    isExampleData: true,
    unit: "£k",
    values: [4.2, 4.8, 3.9, 5.1, 4.5, 4.1, 4.9, 4.3, 5.0, 4.6, 4.4, 4.7, 14.3, 4.5, 4.2, 29.8, 4.6, 4.8, 4.3, 18.9, 4.1, 4.4, 4.7, 42.5]
  },
  server_cpu_telemetry: {
    id: "server_cpu_telemetry",
    label: "Example: Server Response Latency (ms)",
    domain: "Illustrative example stream (telemetry spike scenario)",
    isExampleData: true,
    unit: "ms",
    values: [11.2, 11.5, 10.9, 11.8, 11.4, 11.1, 12.0, 11.3, 11.6, 11.2, 11.7, 11.4, 38.4, 11.5, 11.2, 11.8, 64.9, 12.1, 11.3, 11.6, 27.5, 11.4, 11.2, 11.5]
  },
  robot_torque_fault: {
    id: "robot_torque_fault",
    label: "Example: Robotic Wrist Torque (Nm)",
    domain: "Illustrative example stream (industrial fault scenario)",
    isExampleData: true,
    unit: "Nm",
    values: [1.02, 1.05, 0.98, 1.01, 1.04, 0.99, 1.03, 1.00, 1.02, 1.01, 1.04, 0.97, 3.45, 5.82, 1.03, 1.01, 0.99, 4.91, 1.02, 1.00]
  },
  fenland_soil_drought: {
    id: "fenland_soil_drought",
    label: "Example: Soil Moisture Drop (0–1 index)",
    domain: "Illustrative example stream (agricultural drought scenario)",
    isExampleData: true,
    unit: "idx",
    values: [0.68, 0.67, 0.69, 0.66, 0.68, 0.67, 0.65, 0.66, 0.68, 0.67, 0.66, 0.65, 0.31, 0.24, 0.22, 0.64, 0.66, 0.67, 0.68, 0.29]
  }
};

function median(arr) {
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function deterministicTriage(values, alpha = 0.10) {
  const t0 = performance.now();
  const calLen = Math.max(6, Math.floor(values.length * 0.5));
  const cal = values.slice(0, calLen);
  const med = median(cal);
  const spread = Math.max(median(cal.map(v => Math.abs(v - med))) * 1.4826, 1e-6);

  const calScores = cal.map(v => Math.abs(v - med) / spread);
  const records = values.map((v, idx) => {
    const deviation = Math.abs(v - med) / spread;
    const ge = calScores.filter(cs => cs >= deviation).length;
    const rarity = (ge + 1) / (calScores.length + 1);
    const confidencePct = Number((Math.max(0, Math.min(1, 1 - rarity)) * 100).toFixed(1));
    let tier = "AUTO_APPROVE";
    if (rarity <= alpha && deviation >= 4.0) tier = "ESCALATE";
    else if (rarity <= Math.min(0.25, alpha * 2) || deviation >= 2.5) tier = "ANALYST_REVIEW";
    return { index: idx, value: Number(v.toFixed(4)), deviation: Number(deviation.toFixed(2)), confidencePct, tier };
  });

  const elapsedUs = Math.max(0.1, (performance.now() - t0) * 1000);
  const counts = {
    AUTO_APPROVE: records.filter(r => r.tier === "AUTO_APPROVE").length,
    ANALYST_REVIEW: records.filter(r => r.tier === "ANALYST_REVIEW").length,
    ESCALATE: records.filter(r => r.tier === "ESCALATE").length
  };
  return { records, counts, median: Number(med.toFixed(4)), alpha, elapsedUs: Number(elapsedUs.toFixed(2)) };
}

async function sha256Hex(str) {
  const buf = new TextEncoder().encode(str);
  const hash = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, "0")).join("");
}

class AuditLabPage {
  constructor() {
    this.version = 1;
    this.activePresetId = "uk_insurance_claims";
    this.alpha = 0.10;
    this.lastTriage = null;
    this.stagedQueue = [];
    this.receipts = [];
  }

  presetIds() { return Object.keys(PRESETS); }
  benchmarkIds() { return Object.keys(BENCHMARKS); }

  init() {
    this.runTriage({ presetId: this.activePresetId, alpha: this.alpha });
    this.bindUI();
    this.render();
  }

  getState() {
    return {
      project: "AXIORETH Agentic Audit & Telemetry Lab",
      entrant: "Bilal Razzaq (founder of AXIORETH LTD, UK Company No. 17652441; pre-revenue)",
      note: "Built-in workbench presets are illustrative example data, not real customer records. Public benchmarks come from documented public datasets.",
      verified_headline_metrics: {
        documented_public_observations: 322669,
        nasa_power_uk_eu_observations: 8766,
        nab_latency_us_per_obs: 0.12,
        nab_throughput: "8.33M readings/s batched on 1 CPU core",
        nab_pr_auc: 0.1780,
        robot_pr_auc: 0.9982,
        german_credit_note: "RegMahalanobis (0.7343) and LOF (0.7271) lead AXIORETH (0.7071)"
      },
      version: this.version,
      activePresetId: this.activePresetId,
      alpha: this.alpha,
      presets: Object.values(PRESETS).map(p => ({ id: p.id, label: p.label, isExampleData: true, points: p.values.length })),
      benchmarks: Object.values(BENCHMARKS).map(b => ({ id: b.id, name: b.name, observations: b.observations, summary: b.summary })),
      lastTriageSummary: this.lastTriage ? {
        presetId: this.lastTriage.presetId,
        label: this.lastTriage.label,
        isExampleData: this.lastTriage.isExampleData,
        counts: this.lastTriage.counts,
        elapsedUs: this.lastTriage.elapsedUs,
        escalated: this.lastTriage.records.filter(r => r.tier === "ESCALATE")
      } : null,
      stagedQueue: this.stagedQueue.map(q => ({ ...q })),
      receiptCount: this.receipts.length,
      latestReceipt: this.receipts[0] || null
    };
  }

  compareMethods(domainId) {
    const b = BENCHMARKS[domainId];
    if (!b) return { ok: false, reason: "Unknown benchmark. Choose: " + Object.keys(BENCHMARKS).join(", ") };
    const sel = document.getElementById("benchmark-select");
    if (sel) { sel.value = domainId; this.renderBenchmark(domainId); }
    return { ok: true, benchmark: b };
  }

  runTriage({ presetId, customValues, alpha }) {
    const a = typeof alpha === "number" ? alpha : this.alpha;
    if (a <= 0 || a >= 0.5) return { ok: false, reason: "Sensitivity alpha must be between 0.01 and 0.49" };
    let vals = null, label = "Custom Pasted Stream", unit = "val", pid = presetId || "custom", isExampleData = false;

    if (Array.isArray(customValues) && customValues.length >= 8) {
      vals = customValues.map(Number).filter(n => Number.isFinite(n));
      if (vals.length < 8) return { ok: false, reason: "Provide at least 8 numbers." };
    } else if (presetId && PRESETS[presetId]) {
      vals = PRESETS[presetId].values;
      label = PRESETS[presetId].label;
      unit = PRESETS[presetId].unit;
      isExampleData = true;
      this.activePresetId = presetId;
      const sel = document.getElementById("preset-select");
      if (sel) sel.value = presetId;
    } else {
      return { ok: false, reason: "Specify a valid presetId (" + Object.keys(PRESETS).join(", ") + ") or at least 8 customValues." };
    }

    this.alpha = a;
    const res = deterministicTriage(vals, a);
    this.lastTriage = { presetId: pid, label, unit, isExampleData, ...res };
    this.version += 1;
    this.render();
    return {
      ok: true,
      version: this.version,
      presetId: pid,
      label,
      isExampleData,
      counts: res.counts,
      elapsedUs: res.elapsedUs,
      escalated: res.records.filter(r => r.tier === "ESCALATE"),
      analystReview: res.records.filter(r => r.tier === "ANALYST_REVIEW")
    };
  }

  stageRecord({ presetId, note }) {
    const p = PRESETS[presetId];
    if (!p) return { ok: false, reason: "Unknown presetId. Choose: " + Object.keys(PRESETS).join(", ") };
    const res = deterministicTriage(p.values, this.alpha);
    const entry = {
      id: "Q-" + String(this.stagedQueue.length + 1).padStart(3, "0"),
      presetId: p.id,
      label: p.label,
      escalations: res.counts.ESCALATE,
      reviews: res.counts.ANALYST_REVIEW,
      autoApproved: res.counts.AUTO_APPROVE,
      note: (note || "Staged illustrative batch for SHA-256 receipt").slice(0, 120),
      stagedAt: new Date().toISOString()
    };
    this.stagedQueue.push(entry);
    this.version += 1;
    this.render();
    return { ok: true, version: this.version, staged: entry, queueLength: this.stagedQueue.length };
  }

  async commitAuditReceipt({ auditorName, expectedVersion }) {
    if (!auditorName || !auditorName.trim()) return { ok: false, reason: "auditorName is required." };
    if (typeof expectedVersion !== "number" || expectedVersion !== this.version) {
      return { ok: false, reason: "Stale state version (" + expectedVersion + "); current version is " + this.version + ". Call website_get_lab_state first." };
    }
    const items = this.stagedQueue.length > 0 ? this.stagedQueue : (this.lastTriage ? [{
      id: "LIVE-001",
      presetId: this.lastTriage.presetId,
      label: this.lastTriage.label,
      escalations: this.lastTriage.counts.ESCALATE,
      reviews: this.lastTriage.counts.ANALYST_REVIEW,
      autoApproved: this.lastTriage.counts.AUTO_APPROVE
    }] : []);
    if (items.length === 0) return { ok: false, reason: "No batch available to sign." };

    const payload = {
      schema: "axioreth.audit.receipt.v1",
      auditor: auditorName.trim(),
      committedAt: new Date().toISOString(),
      alpha: this.alpha,
      versionCommitted: this.version,
      items
    };
    const digest = await sha256Hex(JSON.stringify(payload));
    const receipt = {
      receiptId: "AXR-" + digest.slice(0, 8).toUpperCase(),
      sha256: digest,
      auditor: payload.auditor,
      committedAt: payload.committedAt,
      itemCount: items.length,
      totalEscalations: items.reduce((s, x) => s + (x.escalations || 0), 0)
    };
    this.receipts.unshift(receipt);
    this.stagedQueue = [];
    this.version += 1;
    this.render();
    return { ok: true, version: this.version, receipt };
  }

  // Built-in Local 3-Agent Sandbox so ANY judge can exercise all 3 agents & site actions with ZERO API key
  async runLocalAgentSandbox(prompt, confirmFn) {
    const q = (prompt || "").trim();
    const ql = q.toLowerCase();
    const trace = [];
    let answer = "";

    trace.push({ agent: "axioreth_lab_assistant", step: "Received visitor request: " + q });

    if (/german|credit|limit|weak|lose|worse/.test(ql)) {
      trace.push({ agent: "axioreth_lab_assistant", step: "Delegating to benchmark_auditor" });
      const res = this.compareMethods("german_credit");
      trace.push({ agent: "benchmark_auditor", step: "Called website_compare_methods({ domain: 'german_credit' }) -> ok" });
      answer = res.benchmark.summary;
    } else if (/benchmark|nab|isolation|compare|speed|fast|nasa|robot.*bench/.test(ql)) {
      const dom = /nasa|agri|soil/.test(ql) ? "nasa_power" : /robot/.test(ql) ? "robot" : "nab";
      trace.push({ agent: "axioreth_lab_assistant", step: "Delegating to benchmark_auditor" });
      const res = this.compareMethods(dom);
      trace.push({ agent: "benchmark_auditor", step: `Called website_compare_methods({ domain: '${dom}' }) -> ok` });
      answer = res.benchmark.summary;
    } else if (/receipt|sign|commit|lock|sha/.test(ql)) {
      trace.push({ agent: "axioreth_lab_assistant", step: "Delegating to triage_operator" });
      const st = this.getState();
      trace.push({ agent: "triage_operator", step: `Called website_get_lab_state() -> state v${st.version}` });
      const m = q.match(/(?:auditor|under|for|by)\s+([A-Za-z][A-Za-z .'-]{1,40})/i);
      const auditor = m ? m[1].trim().replace(/\.$/, "") : (document.getElementById("auditor-name")?.value || "Judge Demo");
      trace.push({ agent: "triage_operator", step: `Requesting visitor confirmation for irreversible website_commit_audit_receipt({ auditorName: '${auditor}', expectedVersion: ${st.version} })` });
      const ok = confirmFn ? await confirmFn({ name: "commit_audit_receipt", args: { auditorName: auditor, expectedVersion: st.version } }) : true;
      if (!ok) {
        trace.push({ agent: "triage_operator", step: "Visitor declined confirmation dialog — nothing changed." });
        answer = "Cancelled: you declined the confirmation dialog, so no receipt was committed.";
      } else {
        const res = await this.commitAuditReceipt({ auditorName: auditor, expectedVersion: st.version });
        trace.push({ agent: "triage_operator", step: `Committed receipt ${res.receipt.receiptId} (SHA-256 ${res.receipt.sha256.slice(0, 16)}…)` });
        answer = `Receipt ${res.receipt.receiptId} committed for ${res.receipt.auditor} (${res.receipt.itemCount} batch, ${res.receipt.totalEscalations} escalations). SHA-256: ${res.receipt.sha256.slice(0, 24)}…`;
      }
    } else if (/stage|queue/.test(ql)) {
      const pid = /robot|torque/.test(ql) ? "robot_torque_fault" : /server|latency/.test(ql) ? "server_cpu_telemetry" : /soil|drought|fenland/.test(ql) ? "fenland_soil_drought" : "uk_insurance_claims";
      trace.push({ agent: "axioreth_lab_assistant", step: "Delegating to triage_operator" });
      const res = this.stageRecord({ presetId: pid, note: "Staged via live 3-agent sandbox" });
      trace.push({ agent: "triage_operator", step: `Called website_stage_record({ presetId: '${pid}' }) -> ${res.staged.id} (v${res.version})` });
      answer = `Staged ${res.staged.label} as ${res.staged.id} (${res.staged.escalations} escalated, ${res.staged.reviews} for review). Queue now has ${res.queueLength} batch(es) at state v${res.version}.`;
    } else {
      const pid = /robot|torque/.test(ql) ? "robot_torque_fault" : /server|latency|telemetry/.test(ql) ? "server_cpu_telemetry" : /soil|drought|fenland/.test(ql) ? "fenland_soil_drought" : "uk_insurance_claims";
      trace.push({ agent: "axioreth_lab_assistant", step: "Delegating to triage_operator" });
      const res = this.runTriage({ presetId: pid });
      trace.push({ agent: "triage_operator", step: `Called website_run_triage({ presetId: '${pid}' }) -> ${res.counts.ESCALATE} escalated in ${res.elapsedUs} us` });
      answer = `Checked ${res.label} (illustrative example data) in ${res.elapsedUs} µs on your CPU: ${res.counts.AUTO_APPROVE} Auto-Approve, ${res.counts.ANALYST_REVIEW} Review, and ${res.counts.ESCALATE} Escalate. Chart and table updated.`;
    }
    return { trace, answer };
  }

  bindUI() {
    const presetSel = document.getElementById("preset-select");
    const alphaIn = document.getElementById("alpha-input");
    const runBtn = document.getElementById("run-triage-btn");
    const stageBtn = document.getElementById("stage-btn");
    const signBtn = document.getElementById("sign-receipt-btn");
    const customIn = document.getElementById("custom-values");
    const benchSel = document.getElementById("benchmark-select");

    if (presetSel) {
      presetSel.innerHTML = Object.values(PRESETS).map(p => `<option value="${p.id}">${p.label}</option>`).join("");
      presetSel.value = this.activePresetId;
      presetSel.addEventListener("change", () => {
        if (customIn) customIn.value = "";
        this.runTriage({ presetId: presetSel.value, alpha: Number(alphaIn?.value || 0.10) });
      });
    }
    if (runBtn) {
      runBtn.addEventListener("click", () => {
        const raw = (customIn?.value || "").trim();
        const a = Number(alphaIn?.value || 0.10);
        if (raw) {
          const vals = raw.split(/[\s,;]+/).map(Number).filter(n => Number.isFinite(n));
          const r = this.runTriage({ customValues: vals, alpha: a });
          if (!r.ok) this.setBanner(r.reason, true);
        } else {
          this.runTriage({ presetId: presetSel?.value || this.activePresetId, alpha: a });
        }
      });
    }
    if (stageBtn) {
      stageBtn.addEventListener("click", () => {
        const r = this.stageRecord({ presetId: presetSel?.value || this.activePresetId });
        if (r.ok) this.setBanner(`Staged ${r.staged.label} into audit queue (v${r.version}).`);
      });
    }
    if (signBtn) {
      signBtn.addEventListener("click", async () => {
        const name = (document.getElementById("auditor-name")?.value || "Bilal Razzaq").trim();
        const r = await this.commitAuditReceipt({ auditorName: name, expectedVersion: this.version });
        if (r.ok) this.setBanner(`Signed receipt ${r.receipt.receiptId} (SHA-256: ${r.receipt.sha256.slice(0, 16)}…)`);
        else this.setBanner(r.reason, true);
      });
    }
    if (benchSel) {
      benchSel.innerHTML = Object.values(BENCHMARKS).map(b => `<option value="${b.id}">${b.name} (${b.observations.toLocaleString()} readings)</option>`).join("");
      benchSel.addEventListener("change", () => this.renderBenchmark(benchSel.value));
    }
  }

  setBanner(msg, isErr = false) {
    const el = document.getElementById("ui-status");
    if (!el) return;
    el.textContent = msg;
    el.className = isErr ? "ui-status err" : "ui-status ok";
  }

  renderChart() {
    const svg = document.getElementById("triage-chart");
    if (!svg || !this.lastTriage) return;
    const recs = this.lastTriage.records;
    const W = 720, H = 200, P = 28;
    const vals = recs.map(r => r.value);
    const minV = Math.min(...vals), maxV = Math.max(...vals);
    const span = Math.max(maxV - minV, 1e-6);
    const x = i => P + (i / Math.max(1, recs.length - 1)) * (W - 2 * P);
    const y = v => H - P - ((v - minV) / span) * (H - 2 * P);

    const medY = y(this.lastTriage.median);
    const pts = recs.map((r, i) => `${x(i).toFixed(1)},${y(r.value).toFixed(1)}`).join(" ");
    const dots = recs.map((r, i) => {
      const col = r.tier === "ESCALATE" ? "#f43f5e" : r.tier === "ANALYST_REVIEW" ? "#f59e0b" : "#38bdf8";
      const rad = r.tier === "ESCALATE" ? 5.5 : r.tier === "ANALYST_REVIEW" ? 4.5 : 3;
      return `<circle cx="${x(i).toFixed(1)}" cy="${y(r.value).toFixed(1)}" r="${rad}" fill="${col}"><title>#${r.index}: ${r.value} (${r.tier}, confidence ${r.confidencePct}%)</title></circle>`;
    }).join("");

    svg.innerHTML = `
      <line x1="${P}" y1="${medY.toFixed(1)}" x2="${W-P}" y2="${medY.toFixed(1)}" stroke="#334155" stroke-dasharray="4 4" />
      <polyline fill="none" stroke="#38bdf8" stroke-width="2" points="${pts}" />
      ${dots}
      <text x="${P}" y="16" fill="#94a3b8" font-size="11">${this.lastTriage.label} · typical level ${this.lastTriage.median} (${this.lastTriage.unit})</text>
    `;
  }

  renderBenchmark(id) {
    const b = BENCHMARKS[id] || BENCHMARKS.nab;
    const body = document.getElementById("benchmark-body");
    const note = document.getElementById("benchmark-summary");
    if (note) note.textContent = `${b.summary} Source: ${b.source_tag}.`;
    if (body) {
      body.innerHTML = b.methods.map(m => `
        <tr>
          <td><strong>${m.method}</strong></td>
          <td>${m.pr_auc.toFixed(4)}</td>
          <td>${m.roc_auc.toFixed(4)}</td>
          <td>${m.latency_us.toFixed(2)} µs</td>
          <td>${m.throughput}</td>
          <td>${m.note}</td>
        </tr>`).join("");
    }
  }

  render() {
    this.renderChart();
    const benchSel = document.getElementById("benchmark-select");
    this.renderBenchmark(benchSel?.value || "nab");

    if (this.lastTriage) {
      const c = this.lastTriage.counts;
      const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
      set("cnt-auto", String(c.AUTO_APPROVE));
      set("cnt-review", String(c.ANALYST_REVIEW));
      set("cnt-escalate", String(c.ESCALATE));
      set("cnt-latency", this.lastTriage.elapsedUs + " µs");
      set("state-version", "v" + this.version);

      const tbody = document.getElementById("triage-table-body");
      if (tbody) {
        const flagged = this.lastTriage.records.filter(r => r.tier !== "AUTO_APPROVE");
        const rows = flagged.length ? flagged : this.lastTriage.records.slice(0, 6);
        tbody.innerHTML = rows.map(r => `
          <tr>
            <td>#${r.index}</td>
            <td>${r.value} ${this.lastTriage.unit}</td>
            <td>${r.deviation}×</td>
            <td>${r.confidencePct}%</td>
            <td><span class="badge ${r.tier.toLowerCase()}">${r.tier.replace("_", " ")}</span></td>
          </tr>`).join("");
      }
    }

    const qEl = document.getElementById("queue-list");
    if (qEl) {
      qEl.innerHTML = this.stagedQueue.length
        ? this.stagedQueue.map(q => `<li><strong>${q.id}</strong> — ${q.label} (${q.escalations} escalate, ${q.reviews} review)</li>`).join("")
        : "<li class='muted'>Queue empty — click 'Stage to Audit Queue' or sign the active batch directly.</li>";
    }

    const rEl = document.getElementById("receipt-list");
    if (rEl) {
      rEl.innerHTML = this.receipts.length
        ? this.receipts.map(r => `<li><code>${r.receiptId}</code> · <strong>${r.auditor}</strong> · ${r.itemCount} batch(es), ${r.totalEscalations} escalation(s) · SHA-256 <code>${r.sha256.slice(0, 24)}…</code></li>`).join("")
        : "<li class='muted'>No receipts committed yet.</li>";
    }
  }
}

export const App = { page: new AuditLabPage() };
if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => App.page.init());
  } else {
    App.page.init();
  }
}
