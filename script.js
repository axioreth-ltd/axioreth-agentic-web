// AXIORETH Claims Triage Desk — CSV Parser, Browser Triage Engine, & SHA-256 Hash-Chained Audit Log
// All DOM updates use safe textContent/createElement (zero innerHTML with untrusted data).

const SAMPLE_CLAIMS_CSV = `claim_id,category,amount_gbp,days_to_report,prior_claims,notes
CLM-1001,Motor,1450,2,0,Rear bumper repair
CLM-1002,Motor,1820,1,0,Windscreen and wing mirror
CLM-1003,Property,2350,3,0,Kitchen pipe leak
CLM-1004,Motor,1290,1,1,Minor parking scrape
CLM-1005,Property,3100,4,0,Storm roof tiles
CLM-1006,Liability,2600,5,0,Slip on wet entrance
CLM-1007,Motor,1680,2,0,Front headlight assembly
CLM-1008,Property,2890,2,0,Boiler water damage
CLM-1009,Motor,1950,1,0,Door panel dent
CLM-1010,Liability,2150,3,0,Customer property damage
CLM-1011,Motor,1540,2,0,Side mirror replacement
CLM-1012,Property,2420,2,0,Fence storm damage
CLM-1013,Motor,14850,0,3,Same-day total loss reported hours after policy start
CLM-1014,Property,2710,3,0,Ceiling plaster repair
CLM-1015,Motor,1760,1,0,Alloy wheel and tyre
CLM-1016,Property,28400,47,2,Unverified high-value contents loss with late report
CLM-1017,Motor,1620,2,0,Rear light cluster
CLM-1018,Liability,2480,4,0,Minor stockroom injury
CLM-1019,Motor,1890,1,0,Front bumper respray
CLM-1020,Property,9800,19,1,Secondary water escape claim
CLM-1021,Motor,1410,2,0,Wing panel repair
CLM-1022,Property,2560,2,0,Window glazing replacement
CLM-1023,Liability,36900,62,4,Multi-party bodily injury with inconsistent witness dates
CLM-1024,Motor,1730,1,0,Boot lid repair
CLM-1025,Property,2940,3,0,Garage door impact
CLM-1026,Motor,7400,14,1,Out-of-network repair invoice
CLM-1027,Property,2280,2,0,Carpet drying and clean
CLM-1028,Motor,1590,1,0,Bumper sensor replacement
CLM-1029,Liability,2310,3,0,Delivery van kerb damage
CLM-1030,Motor,21600,0,3,Staged collision indicators and third-party credit hire`;

function median(arr) {
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) return { ok: false, reason: "CSV must have a header row and at least one data row." };
  const splitRow = (line) => {
    const cols = []; let cur = "", inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { inQ = !inQ; }
      else if (ch === "," && !inQ) { cols.push(cur.trim()); cur = ""; }
      else cur += ch;
    }
    cols.push(cur.trim());
    return cols;
  };
  const headers = splitRow(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const vals = splitRow(lines[i]);
    if (vals.length < 2) continue;
    const obj = {};
    headers.forEach((h, idx) => { obj[h] = vals[idx] ?? ""; });
    rows.push(obj);
  }
  return { ok: true, headers, rows };
}

function detectAmountColumn(headers, rows) {
  const preferred = headers.find(h => /amount|value|cost|claim_?amt|gbp|usd|eur|total|severity/i.test(h));
  if (preferred) return preferred;
  return headers.find(h => rows.slice(0, 10).every(r => Number.isFinite(Number(String(r[h]).replace(/[£$,]/g, ""))) && String(r[h]).trim() !== "")) || headers[1] || headers[0];
}

async function sha256Hex(str) {
  const buf = new TextEncoder().encode(str);
  const hash = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, "0")).join("");
}

function el(tag, attrs = {}, text = "") {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") node.className = v;
    else node.setAttribute(k, v);
  }
  if (text !== "") node.textContent = text;
  return node;
}

class ClaimsTriageDesk {
  constructor() {
    this.version = 1;
    this.alpha = 0.10;
    this.filterTier = "ALL";
    this.sourceLabel = "Illustrative Sample Claims CSV (30 synthetic claims — not real policyholders)";
    this.isSampleData = true;
    this.amountColumn = "amount_gbp";
    this.claims = [];
    this.counts = { AUTO_APPROVE: 0, ANALYST_REVIEW: 0, ESCALATE: 0 };
    this.baselineMedian = 0;
    this.elapsedUs = 0;
    this.stagedBatch = null;
    this.auditChain = []; // Real SHA-256 hash chain: block[i].prevHash === block[i-1].hash
    this.chainVerified = null;
  }

  init() {
    this.loadSampleBatch();
    this.bindUI();
    this.loadRecordedReplay();
  }

  scoreRows(headers, rows, sourceLabel, isSampleData) {
    const t0 = performance.now();
    const amtCol = detectAmountColumn(headers, rows);
    const idCol = headers.find(h => /id|ref|claim/i.test(h)) || headers[0];
    const catCol = headers.find(h => /cat|type|line|product/i.test(h)) || null;
    const daysCol = headers.find(h => /day|delay|report/i.test(h)) || null;
    const priorCol = headers.find(h => /prior|prev|history/i.test(h)) || null;
    const noteCol = headers.find(h => /note|desc|reason|comment/i.test(h)) || null;

    const parsed = rows.map((r, idx) => {
      const amount = Number(String(r[amtCol] ?? "").replace(/[£$,]/g, ""));
      return {
        index: idx + 1,
        claimId: String(r[idCol] || `ROW-${idx + 1}`),
        category: catCol ? String(r[catCol] || "General") : "General",
        amount: Number.isFinite(amount) ? amount : 0,
        daysToReport: daysCol ? Number(r[daysCol]) : null,
        priorClaims: priorCol ? Number(r[priorCol]) : null,
        notes: noteCol ? String(r[noteCol] || "") : ""
      };
    }).filter(r => r.amount > 0);

    if (parsed.length < 4) return { ok: false, reason: "Need at least 4 rows with positive numeric amounts in column '" + amtCol + "'." };

    const amounts = parsed.map(r => r.amount);
    const med = median(amounts);
    const spread = Math.max(median(amounts.map(v => Math.abs(v - med))) * 1.4826, 1e-6);
    const allDevs = amounts.map(v => Math.abs(v - med) / spread);

    this.claims = parsed.map((r) => {
      const deviation = Math.abs(r.amount - med) / spread;
      const ge = allDevs.filter(d => d >= deviation).length;
      const rarity = (ge + 1) / (allDevs.length + 1);
      const confidencePct = Number((Math.max(0, Math.min(1, 1 - rarity)) * 100).toFixed(1));
      // Plain ratio of the claim amount to the batch median, shown to visitors and agents.
      const ratioToMedian = med > 0 ? r.amount / med : 0;
      const lateReport = r.daysToReport !== null && Number.isFinite(r.daysToReport) && r.daysToReport >= 30;
      const repeatClaimant = r.priorClaims !== null && Number.isFinite(r.priorClaims) && r.priorClaims >= 2;
      let tier = "AUTO_APPROVE";
      // Every claim at or beyond 4 robust spreads from the median is escalated, however many such claims a batch has.
      if (deviation >= 4.0) {
        tier = "ESCALATE";
      } else if (deviation >= 2.2 || (repeatClaimant && deviation >= 1.5)) {
        tier = "ANALYST_REVIEW";
      }
      let reason = "Within normal claim range";
      if (tier !== "AUTO_APPROVE") {
        const parts = [`${ratioToMedian.toFixed(1)}× the £${med.toLocaleString()} batch median`];
        if (r.daysToReport !== null && Number.isFinite(r.daysToReport)) parts.push(lateReport ? `late report (${r.daysToReport} days)` : `reported after ${r.daysToReport} day${r.daysToReport === 1 ? "" : "s"}`);
        if (r.priorClaims !== null && Number.isFinite(r.priorClaims)) parts.push(`${r.priorClaims} prior claim${r.priorClaims === 1 ? "" : "s"}`);
        reason = (tier === "ANALYST_REVIEW" ? "Elevated: " : "") + parts.join("; ");
      }
      return { ...r, deviation: Number(deviation.toFixed(2)), ratioToMedian: Number(ratioToMedian.toFixed(2)), confidencePct, tier, reason };
    });

    this.elapsedUs = Number(Math.max(0.1, (performance.now() - t0) * 1000).toFixed(1));
    this.baselineMedian = Number(med.toFixed(2));
    this.amountColumn = amtCol;
    this.sourceLabel = sourceLabel;
    this.isSampleData = isSampleData;
    this.counts = {
      AUTO_APPROVE: this.claims.filter(c => c.tier === "AUTO_APPROVE").length,
      ANALYST_REVIEW: this.claims.filter(c => c.tier === "ANALYST_REVIEW").length,
      ESCALATE: this.claims.filter(c => c.tier === "ESCALATE").length
    };
    this.version += 1;
    this.render();
    return { ok: true, version: this.version, totalClaims: this.claims.length, counts: this.counts, medianAmount: this.baselineMedian, amountColumn: amtCol };
  }

  loadSampleBatch() {
    const p = parseCSV(SAMPLE_CLAIMS_CSV);
    return this.scoreRows(p.headers, p.rows, "Illustrative Sample Claims CSV (30 synthetic claims — not real policyholders)", true);
  }

  loadCSVText(text, filename) {
    const p = parseCSV(text);
    if (!p.ok) return p;
    return this.scoreRows(p.headers, p.rows, `Uploaded CSV: ${filename} (${p.rows.length} rows)`, false);
  }

  filterQueue(tier) {
    const valid = ["ALL", "ESCALATE", "ANALYST_REVIEW", "AUTO_APPROVE"];
    const t = String(tier || "ALL").toUpperCase();
    if (!valid.includes(t)) return { ok: false, reason: "Choose one of: " + valid.join(", ") };
    this.filterTier = t;
    this.render();
    const shown = t === "ALL" ? this.claims : this.claims.filter(c => c.tier === t);
    return { ok: true, filterTier: t, matchingCount: shown.length, matchingClaims: shown.slice(0, 12).map(c => ({ claimId: c.claimId, category: c.category, amount: c.amount, ratioToMedian: c.ratioToMedian, daysToReport: c.daysToReport, priorClaims: c.priorClaims, tier: c.tier, reason: c.reason, notes: c.notes })) };
  }

  stageEscalations(note) {
    const esc = this.claims.filter(c => c.tier === "ESCALATE");
    if (!esc.length) return { ok: false, reason: "No escalated claims in the current batch." };
    this.stagedBatch = {
      sourceLabel: this.sourceLabel,
      claimCount: esc.length,
      totalExposure: Number(esc.reduce((s, c) => s + c.amount, 0).toFixed(2)),
      claimIds: esc.map(c => c.claimId),
      note: String(note || "Escalated claims queued for SIU audit log").slice(0, 140),
      stagedAt: new Date().toISOString()
    };
    this.version += 1;
    this.render();
    return { ok: true, version: this.version, stagedBatch: this.stagedBatch };
  }

  async commitAuditBlock({ auditorName, expectedVersion }) {
    if (!auditorName || !auditorName.trim()) return { ok: false, reason: "auditorName is required." };
    if (typeof expectedVersion !== "number" || expectedVersion !== this.version) {
      return { ok: false, reason: `Stale state version (${expectedVersion}); current version is ${this.version}. Call website_get_claims_state first.` };
    }
    const batch = this.stagedBatch || (() => {
      const esc = this.claims.filter(c => c.tier === "ESCALATE");
      return esc.length ? {
        sourceLabel: this.sourceLabel,
        claimCount: esc.length,
        totalExposure: Number(esc.reduce((s, c) => s + c.amount, 0).toFixed(2)),
        claimIds: esc.map(c => c.claimId),
        note: "Direct commit of escalated queue"
      } : null;
    })();
    if (!batch) return { ok: false, reason: "No escalated claims to commit." };

    const prevHash = this.auditChain.length ? this.auditChain[this.auditChain.length - 1].hash : "0".repeat(64);
    const blockData = {
      blockIndex: this.auditChain.length + 1,
      prevHash,
      auditor: auditorName.trim(),
      committedAt: new Date().toISOString(),
      sourceLabel: batch.sourceLabel,
      claimIds: batch.claimIds,
      totalExposure: batch.totalExposure,
      note: batch.note
    };
    const hash = await sha256Hex(JSON.stringify(blockData));
    const block = { ...blockData, hash };
    this.auditChain.push(block);
    this.stagedBatch = null;
    this.chainVerified = true;
    this.version += 1;
    this.render();
    return { ok: true, version: this.version, block };
  }

  async verifyAuditChain() {
    if (!this.auditChain.length) return { ok: true, valid: true, blocksChecked: 0, message: "Audit chain is empty (0 blocks)." };
    let expectedPrev = "0".repeat(64);
    for (const blk of this.auditChain) {
      if (blk.prevHash !== expectedPrev) {
        this.chainVerified = false;
        this.render();
        return { ok: true, valid: false, failedAtBlock: blk.blockIndex, message: "Previous-hash mismatch at block #" + blk.blockIndex };
      }
      const { hash, ...rest } = blk;
      const recomputed = await sha256Hex(JSON.stringify(rest));
      if (recomputed !== hash) {
        this.chainVerified = false;
        this.render();
        return { ok: true, valid: false, failedAtBlock: blk.blockIndex, message: "SHA-256 hash mismatch at block #" + blk.blockIndex };
      }
      expectedPrev = hash;
    }
    this.chainVerified = true;
    this.render();
    return { ok: true, valid: true, blocksChecked: this.auditChain.length, tipHash: expectedPrev, message: `Verified all ${this.auditChain.length} SHA-256 chain link(s) from genesis.` };
  }

  getState() {
    const escalated = this.claims.filter(c => c.tier === "ESCALATE");
    return {
      product: "AXIORETH Claims Triage Desk",
      version: this.version,
      sourceLabel: this.sourceLabel,
      isSampleData: this.isSampleData,
      amountColumn: this.amountColumn,
      filterTier: this.filterTier,
      totalClaims: this.claims.length,
      baselineMedianAmount: this.baselineMedian,
      counts: this.counts,
      totalEscalatedExposure: Number(escalated.reduce((s, c) => s + c.amount, 0).toFixed(2)),
      escalatedClaims: escalated.map(c => ({ claimId: c.claimId, category: c.category, amount: c.amount, ratioToMedian: c.ratioToMedian, daysToReport: c.daysToReport, priorClaims: c.priorClaims, reason: c.reason, notes: c.notes })),
      stagedBatch: this.stagedBatch,
      auditChainLength: this.auditChain.length,
      latestBlockHash: this.auditChain.length ? this.auditChain[this.auditChain.length - 1].hash : null,
      chainVerified: this.chainVerified
    };
  }

  exportTriagedCSV() {
    const headers = ["claim_id", "category", "amount", "days_to_report", "prior_claims", "ratio_to_median", "robust_deviation", "confidence_pct", "tier", "reason"];
    const lines = [headers.join(",")];
    for (const c of this.claims) {
      lines.push([c.claimId, c.category, c.amount, c.daysToReport ?? "", c.priorClaims ?? "", c.ratioToMedian, c.deviation, c.confidencePct, c.tier, `"${c.reason.replace(/"/g, '""')}"`].join(","));
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "axioreth-triaged-claims.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async loadRecordedReplay() {
    try {
      const r = await fetch("./recorded-replay.json");
      if (!r.ok) return;
      const data = await r.json();
      const box = document.getElementById("replay-container");
      if (!box || !Array.isArray(data.turns) || !data.turns.length) return;
      box.textContent = "";
      const meta = el("p", { class: "sub" }, `Recorded live on ${data.recordedAt} using ${data.provider} (${data.model}) through the Open Agentic Web runtime — read-only replay for judges without an API key.`);
      box.appendChild(meta);
      for (const t of data.turns) {
        const card = el("div", { class: "replay-turn" });
        card.appendChild(el("div", { class: "replay-role" }, "Analyst prompt: " + t.prompt));
        if (t.tools?.length) {
          card.appendChild(el("div", { class: "replay-tools" }, "Runtime tool calls: " + t.tools.join(" → ")));
        }
        card.appendChild(el("div", { class: "replay-ans" }, t.response));
        box.appendChild(card);
      }
    } catch { /* optional replay file */ }
  }

  bindUI() {
    const fileIn = document.getElementById("csv-file");
    const sampleBtn = document.getElementById("load-sample-btn");
    const exportBtn = document.getElementById("export-csv-btn");
    const stageBtn = document.getElementById("stage-esc-btn");
    const commitBtn = document.getElementById("commit-block-btn");
    const verifyBtn = document.getElementById("verify-chain-btn");

    if (fileIn) {
      fileIn.addEventListener("change", async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const txt = await f.text();
        const r = this.loadCSVText(txt, f.name);
        this.setBanner(r.ok ? `Loaded ${r.totalClaims} claims from ${f.name} (${r.counts.ESCALATE} escalated).` : r.reason, !r.ok);
      });
    }
    if (sampleBtn) sampleBtn.addEventListener("click", () => {
      const r = this.loadSampleBatch();
      this.setBanner(`Loaded illustrative sample batch (${r.totalClaims} synthetic claims, ${r.counts.ESCALATE} escalated).`);
    });
    if (exportBtn) exportBtn.addEventListener("click", () => this.exportTriagedCSV());
    if (stageBtn) stageBtn.addEventListener("click", () => {
      const r = this.stageEscalations("Staged from Claims Triage Desk");
      this.setBanner(r.ok ? `Staged ${r.stagedBatch.claimCount} escalated claims (£${r.stagedBatch.totalExposure.toLocaleString()}) at v${r.version}.` : r.reason, !r.ok);
    });
    if (commitBtn) commitBtn.addEventListener("click", async () => {
      const auditor = (document.getElementById("auditor-name")?.value || "Claims Analyst").trim();
      const r = await this.commitAuditBlock({ auditorName: auditor, expectedVersion: this.version });
      this.setBanner(r.ok ? `Committed Block #${r.block.blockIndex} (SHA-256: ${r.block.hash.slice(0, 16)}…).` : r.reason, !r.ok);
    });
    if (verifyBtn) verifyBtn.addEventListener("click", async () => {
      const r = await this.verifyAuditChain();
      this.setBanner(r.message, !r.valid);
    });
    document.querySelectorAll("[data-filter-tier]").forEach(btn => {
      btn.addEventListener("click", () => this.filterQueue(btn.getAttribute("data-filter-tier")));
    });
  }

  setBanner(msg, isErr = false) {
    const node = document.getElementById("ui-status");
    if (!node) return;
    node.textContent = msg;
    node.className = isErr ? "ui-status err" : "ui-status ok";
  }

  renderChart() {
    const svg = document.getElementById("claims-chart");
    if (!svg || !this.claims.length) return;
    svg.textContent = "";
    const NS = "http://www.w3.org/2000/svg";
    const sEl = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v)); return n; };
    const W = 760, H = 200, P = 34;
    const maxAmt = Math.max(...this.claims.map(c => c.amount), 1);
    const x = i => P + (i / Math.max(1, this.claims.length - 1)) * (W - 2 * P);
    const y = v => H - P - (v / maxAmt) * (H - 2 * P);

    svg.appendChild(sEl("line", { x1: P, y1: y(this.baselineMedian).toFixed(1), x2: W - P, y2: y(this.baselineMedian).toFixed(1), stroke: "#94a3b8", "stroke-dasharray": "4 4" }));
    const lbl = sEl("text", { x: P, y: 16, fill: "#475569", "font-size": 11 });
    lbl.textContent = `${this.sourceLabel} · Median £${this.baselineMedian.toLocaleString()} · Max £${maxAmt.toLocaleString()}`;
    svg.appendChild(lbl);

    this.claims.forEach((c, i) => {
      const col = c.tier === "ESCALATE" ? "#e11d48" : c.tier === "ANALYST_REVIEW" ? "#d97706" : "#0284c7";
      const cx = x(i).toFixed(1), cy = y(c.amount).toFixed(1);
      svg.appendChild(sEl("line", { x1: cx, y1: H - P, x2: cx, y2: cy, stroke: col, "stroke-width": 4, "stroke-opacity": 0.25 }));
      const dot = sEl("circle", { cx, cy, r: c.tier === "ESCALATE" ? 5.5 : 4, fill: col });
      const title = document.createElementNS(NS, "title");
      title.textContent = `${c.claimId} (£${c.amount.toLocaleString()}) — ${c.tier}`;
      dot.appendChild(title);
      svg.appendChild(dot);
    });
  }

  render() {
    this.renderChart();
    const set = (id, txt) => { const n = document.getElementById(id); if (n) n.textContent = txt; };
    const escExposure = this.claims.filter(c => c.tier === "ESCALATE").reduce((s, c) => s + c.amount, 0);
    set("kpi-total", String(this.claims.length));
    set("kpi-escalate", String(this.counts.ESCALATE));
    set("kpi-review", String(this.counts.ANALYST_REVIEW));
    set("kpi-auto", String(this.counts.AUTO_APPROVE));
    set("kpi-exposure", "£" + escExposure.toLocaleString());
    set("kpi-version", "v" + this.version);
    set("batch-source-label", this.sourceLabel);

    document.querySelectorAll("[data-filter-tier]").forEach(b => {
      b.classList.toggle("active", b.getAttribute("data-filter-tier") === this.filterTier);
    });

    const tbody = document.getElementById("claims-table-body");
    if (tbody) {
      tbody.textContent = "";
      const visible = this.filterTier === "ALL" ? this.claims : this.claims.filter(c => c.tier === this.filterTier);
      for (const c of visible) {
        const tr = el("tr");
        tr.appendChild(el("td", {}, c.claimId));
        tr.appendChild(el("td", {}, c.category));
        tr.appendChild(el("td", {}, "£" + c.amount.toLocaleString()));
        tr.appendChild(el("td", {}, c.daysToReport !== null ? c.daysToReport + "d" : "—"));
        tr.appendChild(el("td", {}, c.ratioToMedian.toFixed(1) + "×"));
        tr.appendChild(el("td", {}, c.confidencePct + "%"));
        const tdBadge = el("td");
        tdBadge.appendChild(el("span", { class: "badge " + c.tier.toLowerCase() }, c.tier.replace("_", " ")));
        tr.appendChild(tdBadge);
        tr.appendChild(el("td", { class: "muted" }, c.tier === "AUTO_APPROVE" ? (c.notes || c.reason) : c.reason + (c.notes ? " — " + c.notes : "")));
        tbody.appendChild(tr);
      }
    }

    const chainEl = document.getElementById("chain-list");
    if (chainEl) {
      chainEl.textContent = "";
      if (!this.auditChain.length) {
        chainEl.appendChild(el("li", { class: "muted" }, "No audit blocks committed yet. Stage escalated claims and click 'Commit SHA-256 Block', or ask the AI assistant."));
      } else {
        for (const b of [...this.auditChain].reverse()) {
          const li = el("li");
          li.appendChild(el("strong", {}, `Block #${b.blockIndex} · ${b.auditor}`));
          li.appendChild(el("span", {}, ` — ${b.claimIds.length} claims (£${b.totalExposure.toLocaleString()}) · prev: ${b.prevHash.slice(0, 10)}… → hash: `));
          li.appendChild(el("code", {}, b.hash.slice(0, 20) + "…"));
          chainEl.appendChild(li);
        }
      }
    }
  }
}

export const App = { page: new ClaimsTriageDesk() };
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => App.page.init());
  else App.page.init();
}
