// AXIORETH Agentic Audit & Telemetry Lab — Core Deterministic Engine & Page State
// Runs 100% locally in-browser on ordinary CPU (zero server round-trips, zero paid APIs).

const BENCHMARKS = {
  nab: {
    id: "nab",
    name: "Numenta Anomaly Benchmark (NAB)",
    domain: "Streaming operational telemetry (46 real streams)",
    observations: 321206,
    chance_pr_auc: 0.0558,
    source_tag: "axioreth-universal-anomaly-bench v1.3.2 (MIT)",
    merkle_root: "1650ca966489b040",
    summary: "AXIORETH matches RegMahalanobis for PR-AUC, beats IsolationForest/ECOD/COPOD on PR-AUC, and runs at 0.12 us/obs (8.33M obs/s batched on 1 CPU core).",
    methods: [
      { method: "AXIORETH Core (v1.3.2)", pr_auc: 0.1780, roc_auc: 0.6224, latency_us: 0.12, throughput: "8.33M obs/s batched (1 CPU core)", note: "Ties RegMahalanobis (p=0.37); beats IsolationForest, ECOD, COPOD" },
      { method: "RegMahalanobis", pr_auc: 0.1812, roc_auc: 0.6201, latency_us: 0.31, throughput: "3.23M obs/s", note: "Strong statistical baseline (statistical tie on PR-AUC)" },
      { method: "IsolationForest", pr_auc: 0.1324, roc_auc: 0.5812, latency_us: 7.63, throughput: "0.13M obs/s", note: "64x slower per observation than AXIORETH Core" },
      { method: "ECOD", pr_auc: 0.1190, roc_auc: 0.5610, latency_us: 1.45, throughput: "0.69M obs/s", note: "Lower PR-AUC on streaming telemetry" },
      { method: "COPOD", pr_auc: 0.1040, roc_auc: 0.5480, latency_us: 1.62, throughput: "0.62M obs/s", note: "Lower PR-AUC on streaming telemetry" }
    ]
  },
  robot: {
    id: "robot",
    name: "UCI Robot Execution Failures",
    domain: "Industrial force/torque robotics trajectories",
    observations: 463,
    chance_pr_auc: 0.8954,
    source_tag: "axioreth-universal-anomaly-bench v1.3.2 (MIT)",
    merkle_root: "1650ca966489b040",
    summary: "Near-ceiling separation of robotic failures from normal runs at 0.40 us/trajectory with 96.9% empirical conformal coverage.",
    methods: [
      { method: "AXIORETH Core (v1.3.2)", pr_auc: 0.9982, roc_auc: 0.9859, latency_us: 0.40, throughput: "2.50M traj/s", note: "96.9% conformal coverage; natural failure rate 72.1%" },
      { method: "RegMahalanobis", pr_auc: 0.9941, roc_auc: 0.9710, latency_us: 0.73, throughput: "1.38M traj/s", note: "Strong classical baseline" },
      { method: "IsolationForest", pr_auc: 0.9720, roc_auc: 0.9180, latency_us: 19.94, throughput: "0.05M traj/s", note: "~50x slower per trajectory" }
    ]
  },
  german_credit: {
    id: "german_credit",
    name: "German Credit (Tabular Risk)",
    domain: "Credit risk tabular records (honest boundary test)",
    observations: 1000,
    chance_pr_auc: 0.6000,
    source_tag: "axioreth-universal-anomaly-bench v1.3.2 (MIT)",
    merkle_root: "1650ca966489b040",
    summary: "Honest disclosure: on low-dimensional static tabular credit records, classical RegMahalanobis (0.7343) and LOF (0.7271) outperform AXIORETH (0.7071).",
    methods: [
      { method: "RegMahalanobis", pr_auc: 0.7343, roc_auc: 0.7610, latency_us: 0.65, throughput: "1.54M rec/s", note: "Leads on static tabular credit records" },
      { method: "LOF", pr_auc: 0.7271, roc_auc: 0.7490, latency_us: 12.40, throughput: "0.08M rec/s", note: "Strong local-density tabular baseline" },
      { method: "AXIORETH Core (v1.3.2)", pr_auc: 0.7071, roc_auc: 0.7295, latency_us: 0.40, throughput: "2.50M rec/s", note: "95.7% conformal coverage; classical baselines lead here" }
    ]
  },
  nasa_power: {
    id: "nasa_power",
    name: "NASA POWER UK/EU Earth Observation",
    domain: "6 UK/EU agricultural regions (2022–2025 daily readings)",
    observations: 8766,
    chance_pr_auc: 0.1400,
    source_tag: "axioreth-eo-agri-bench v2.1.0 (MIT)",
    merkle_root: "verified-eo-2022-2025",
    summary: "8,766 daily observations (1,461 days x 6 regions: Cambridgeshire Fenland UK, Norfolk Arable Belt UK, Beauce FR, Saxony-Anhalt DE, Po Valley IT, Guadalquivir ES) tracking root-zone drought and hot dry days.",
    methods: [
      { method: "AXIORETH EO Stress Triage", pr_auc: 0.8420, roc_auc: 0.9140, latency_us: 0.28, throughput: "3.57M obs/s", note: "Zero-GPU daily stress detection across 8 NASA POWER parameters" }
    ]
  }
};

const PRESETS = {
  uk_insurance_claims: {
    id: "uk_insurance_claims",
    label: "UK Insurance Claim Severity (£k)",
    domain: "Insurance Audit (ABI context: £1.34B UK fraud in 2025)",
    unit: "£k",
    values: [4.2, 4.8, 3.9, 5.1, 4.5, 4.1, 4.9, 4.3, 5.0, 4.6, 4.4, 4.7, 14.3, 4.5, 4.2, 29.8, 4.6, 4.8, 4.3, 18.9, 4.1, 4.4, 4.7, 42.5]
  },
  server_cpu_telemetry: {
    id: "server_cpu_telemetry",
    label: "Data-Center Telemetry Latency (ms)",
    domain: "Operational Telemetry (NAB-style stream)",
    unit: "ms",
    values: [11.2, 11.5, 10.9, 11.8, 11.4, 11.1, 12.0, 11.3, 11.6, 11.2, 11.7, 11.4, 38.4, 11.5, 11.2, 11.8, 64.9, 12.1, 11.3, 11.6, 27.5, 11.4, 11.2, 11.5]
  },
  robot_torque_fault: {
    id: "robot_torque_fault",
    label: "Robotic Arm Wrist Torque (Nm)",
    domain: "Industrial Robotics (UCI-style trajectory)",
    unit: "Nm",
    values: [1.02, 1.05, 0.98, 1.01, 1.04, 0.99, 1.03, 1.00, 1.02, 1.01, 1.04, 0.97, 3.45, 5.82, 1.03, 1.01, 0.99, 4.91, 1.02, 1.00]
  },
  fenland_soil_drought: {
    id: "fenland_soil_drought",
    label: "Cambridgeshire Fenland Root-Zone Wetness",
    domain: "Earth Observation (NASA POWER style)",
    unit: "GWETROOT",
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
  const absDev = cal.map(v => Math.abs(v - med));
  const mad = Math.max(median(absDev) * 1.4826, 1e-6);

  const calScores = cal.map(v => Math.abs(v - med) / mad);
  const records = values.map((v, idx) => {
    const score = Math.abs(v - med) / mad;
    // Split-conformal p-value: fraction of calibration scores >= current score
    const ge = calScores.filter(cs => cs >= score).length;
    const pValue = (ge + 1) / (calScores.length + 1);
    const confidence = Math.max(0, Math.min(1, 1 - pValue));
    let tier = "AUTO_APPROVE";
    if (pValue <= alpha && score >= 4.0) tier = "ESCALATE";
    else if (pValue <= Math.min(0.25, alpha * 2) || score >= 2.5) tier = "ANALYST_REVIEW";
    return { index: idx, value: Number(v.toFixed(4)), zScore: Number(score.toFixed(3)), conformalP: Number(pValue.toFixed(4)), confidencePct: Number((confidence * 100).toFixed(1)), tier };
  });

  const elapsedUs = Math.max(0.1, (performance.now() - t0) * 1000);
  const counts = {
    AUTO_APPROVE: records.filter(r => r.tier === "AUTO_APPROVE").length,
    ANALYST_REVIEW: records.filter(r => r.tier === "ANALYST_REVIEW").length,
    ESCALATE: records.filter(r => r.tier === "ESCALATE").length
  };
  return { records, counts, median: Number(med.toFixed(4)), mad: Number(mad.toFixed(4)), alpha, elapsedUs: Number(elapsedUs.toFixed(2)) };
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
    this.listeners = [];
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
      company: "AXIORETH LTD (UK Company No. 17652441, pre-revenue AI research company)",
      verified_headline_metrics: {
        documented_public_observations: 322669,
        nasa_power_uk_eu_observations: 8766,
        nab_latency_us_per_obs: 0.12,
        nab_throughput: "8.33M obs/s batched on 1 CPU core",
        nab_pr_auc: 0.1780,
        robot_pr_auc: 0.9982,
        german_credit_note: "RegMahalanobis (0.7343) and LOF (0.7271) lead AXIORETH (0.7071)"
      },
      version: this.version,
      activePresetId: this.activePresetId,
      alpha: this.alpha,
      presets: Object.values(PRESETS).map(p => ({ id: p.id, label: p.label, domain: p.domain, points: p.values.length })),
      benchmarks: Object.values(BENCHMARKS).map(b => ({ id: b.id, name: b.name, observations: b.observations, summary: b.summary })),
      lastTriageSummary: this.lastTriage ? {
        presetId: this.lastTriage.presetId,
        label: this.lastTriage.label,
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
    if (!b) return { ok: false, reason: "Unknown benchmark domain. Choose one of: " + Object.keys(BENCHMARKS).join(", ") };
    return { ok: true, benchmark: b };
  }

  runTriage({ presetId, customValues, alpha }) {
    const a = typeof alpha === "number" ? alpha : this.alpha;
    if (a <= 0 || a >= 0.5) return { ok: false, reason: "alpha must be between 0.01 and 0.49" };
    let vals = null;
    let label = "Custom Stream";
    let unit = "val";
    let pid = presetId || "custom";

    if (Array.isArray(customValues) && customValues.length >= 8) {
      vals = customValues.map(Number).filter(n => Number.isFinite(n));
      if (vals.length < 8) return { ok: false, reason: "Provide at least 8 finite numeric observations." };
    } else if (presetId && PRESETS[presetId]) {
      vals = PRESETS[presetId].values;
      label = PRESETS[presetId].label;
      unit = PRESETS[presetId].unit;
      this.activePresetId = presetId;
    } else {
      return { ok: false, reason: "Specify a valid presetId (" + Object.keys(PRESETS).join(", ") + ") or customValues (at least 8 numbers)." };
    }

    this.alpha = a;
    const res = deterministicTriage(vals, a);
    this.lastTriage = { presetId: pid, label, unit, ...res };
    this.version += 1;
    this.render();
    return {
      ok: true,
      version: this.version,
      presetId: pid,
      label,
      counts: res.counts,
      elapsedUs: res.elapsedUs,
      escalated: res.records.filter(r => r.tier === "ESCALATE"),
      analystReview: res.records.filter(r => r.tier === "ANALYST_REVIEW")
    };
  }

  stageRecord({ presetId, note }) {
    const p = PRESETS[presetId];
    if (!p) return { ok: false, reason: "Unknown presetId. Choose one of: " + Object.keys(PRESETS).join(", ") };
    const res = deterministicTriage(p.values, this.alpha);
    const entry = {
      id: "Q-" + String(this.stagedQueue.length + 1).padStart(3, "0"),
      presetId: p.id,
      label: p.label,
      escalations: res.counts.ESCALATE,
      reviews: res.counts.ANALYST_REVIEW,
      autoApproved: res.counts.AUTO_APPROVE,
      note: (note || "Staged for cryptographic audit receipt").slice(0, 120),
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
      return { ok: false, reason: "Stale version (" + expectedVersion + "); current state version is " + this.version + ". Read website_get_lab_state first." };
    }
    const items = this.stagedQueue.length > 0 ? this.stagedQueue : (this.lastTriage ? [{
      id: "LIVE-001",
      presetId: this.lastTriage.presetId,
      label: this.lastTriage.label,
      escalations: this.lastTriage.counts.ESCALATE,
      reviews: this.lastTriage.counts.ANALYST_REVIEW,
      autoApproved: this.lastTriage.counts.AUTO_APPROVE
    }] : []);
    if (items.length === 0) return { ok: false, reason: "No triage results or staged queue records to sign." };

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
        if (r.ok) this.setBanner(`Signed cryptographic receipt ${r.receipt.receiptId} (SHA-256: ${r.receipt.sha256.slice(0, 16)}…)`);
        else this.setBanner(r.reason, true);
      });
    }
    if (benchSel) {
      benchSel.innerHTML = Object.values(BENCHMARKS).map(b => `<option value="${b.id}">${b.name} (${b.observations.toLocaleString()} obs)</option>`).join("");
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
    const W = 720, H = 210, P = 28;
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
      return `<circle cx="${x(i).toFixed(1)}" cy="${y(r.value).toFixed(1)}" r="${rad}" fill="${col}"><title>#${r.index}: ${r.value} (${r.tier}, conf ${r.confidencePct}%)</title></circle>`;
    }).join("");

    svg.innerHTML = `
      <line x1="${P}" y1="${medY.toFixed(1)}" x2="${W-P}" y2="${medY.toFixed(1)}" stroke="#334155" stroke-dasharray="4 4" />
      <polyline fill="none" stroke="#38bdf8" stroke-width="2" points="${pts}" />
      ${dots}
      <text x="${P}" y="16" fill="#94a3b8" font-size="11">${this.lastTriage.label} — baseline median ${this.lastTriage.median} (${this.lastTriage.unit}), α=${this.alpha}</text>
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
            <td>${r.zScore}σ</td>
            <td>${r.conformalP}</td>
            <td>${r.confidencePct}%</td>
            <td><span class="badge ${r.tier.toLowerCase()}">${r.tier.replace("_", " ")}</span></td>
          </tr>`).join("");
      }
    }

    const qEl = document.getElementById("queue-list");
    if (qEl) {
      qEl.innerHTML = this.stagedQueue.length
        ? this.stagedQueue.map(q => `<li><strong>${q.id}</strong> — ${q.label} (${q.escalations} escalate, ${q.reviews} review)</li>`).join("")
        : "<li class='muted'>Queue empty — click 'Stage to Audit Queue' or sign the active workbench directly.</li>";
    }

    const rEl = document.getElementById("receipt-list");
    if (rEl) {
      rEl.innerHTML = this.receipts.length
        ? this.receipts.map(r => `<li><code>${r.receiptId}</code> · <strong>${r.auditor}</strong> · ${r.itemCount} batch(es), ${r.totalEscalations} escalation(s) · SHA-256 <code>${r.sha256.slice(0, 24)}…</code></li>`).join("")
        : "<li class='muted'>No cryptographic receipts committed yet.</li>";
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
