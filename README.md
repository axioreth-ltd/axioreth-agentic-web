# AXIORETH Agentic Audit & Telemetry Lab

**Open Agentic Web Challenge Entry** — Entrant: **Bilal Razzaq** (individual; founder of AXIORETH LTD, UK Company No. 17652441, pre-revenue).

> **AI-Assistance Disclosure:** This project extends AXIORETH's existing anomaly-checking concept and verified public benchmarks. The code and web assets were developed with AI coding agents under Bilal Razzaq's direction and ownership.

- **Live Open Agentic Website:** https://axioreth-ltd.github.io/axioreth-agentic-web/
- **Agent Manifest:** `agent-manifest.json`
- **3-Agent Network Spec:** `axioreth_audit_lab.network.json`
- **Site Actions Module:** `site-actions.js`
- **Browser Runtime:** Open Agentic Web reference browser runtime (`runtime/`, Apache 2.0)

## What Is New for This Hackathon vs. Prior AXIORETH Work
- **Prior AXIORETH work:** Public Python benchmark repositories (`axioreth-universal-anomaly-bench` v1.3.2 and `axioreth-eo-agri-bench` v2.1.0) and the research portal at https://axioreth.com/research.
- **Newly built for the Open Agentic Web Challenge:**
  1. A complete, conforming Open Agentic Website (`agent-manifest.json`, `axioreth_audit_lab.network.json`, `site-actions.js`, `links.json`, `.well-known/nsdeploy.json`, `bridge/action-bridge.html`).
  2. A 3-agent browser network (`axioreth_lab_assistant`, `benchmark_auditor`, `triage_operator`) that runs local anomaly checks, stages audit batches, and locks Web Crypto SHA-256 receipts behind a visitor confirmation dialog.
  3. An **Instant Judge Sandbox (no API key needed)** so any visitor or judge can exercise all three agents, live tool calls, chart updates, and confirmation modals immediately—alongside full BYOK / Otari / OpenRouter LLM settings.
  4. A reusable MIT-licensed browser triage and receipt-signing module (`script.js` + `site-actions.js`) for any team building private-by-design agentic audit sites.

## Important Data Disclosure
- The four built-in workbench presets are **illustrative example data** (synthetic demo numbers, not real customer records).
- All benchmark numbers come from documented public datasets: Numenta Anomaly Benchmark (321,206 readings), UCI Robot Execution Failures (463 runs), German Credit (1,000 records, where classical baselines still lead AXIORETH), and NASA POWER UK/EU agriculture (8,766 daily readings).
