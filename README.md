# AXIORETH Agentic Audit & Telemetry Lab

**Open Agentic Web Challenge Submission** by **AXIORETH LTD** (UK Company No. 17652441).

- **Live Open Agentic Website:** https://axioreth-ltd.github.io/axioreth-agentic-web/
- **Agent Manifest:** `agent-manifest.json`
- **Agent Network Spec:** `axioreth_audit_lab.network.json`
- **Browser Runtime:** Cognizant Open Agentic Web reference runtime (`runtime/`)
- **Research Portal:** https://axioreth.com/research

## What it does
1. **3-Agent Open Agentic Web Network (`axioreth_audit_lab`):**
   - `axioreth_lab_assistant` (front agent)
   - `benchmark_auditor` (verified public benchmark explorer — NAB, UCI Robot, German Credit, NASA POWER)
   - `triage_operator` (live in-browser CPU anomaly triage, queue staging, and visitor-confirmed SHA-256 receipt signing)
2. **Deterministic Zero-GPU Workbench:** Works immediately in any modern browser with zero API key and zero server cost, running split-conformal 3-tier triage (`AUTO_APPROVE`, `ANALYST_REVIEW`, `ESCALATE`) and real Web Crypto SHA-256 receipt hashing.
3. **Full Open Agentic Web Conformance:** Includes `agent-manifest.json`, `axioreth_audit_lab.network.json`, `site-actions.js`, `links.json`, `.well-known/nsdeploy.json`, `.well-known/nsdeploy-agent.json`, `agent-mcp.json`, and `bridge/action-bridge.html`.

## Verified Public Benchmarks Cited
- **Numenta Anomaly Benchmark (321,206 obs):** 0.1780 PR-AUC, 0.6224 ROC-AUC, 0.12 µs/obs (8.33M obs/s batched on 1 CPU core) vs Isolation Forest 7.63 µs/obs.
- **UCI Robot Execution Failures (463 trajectories):** 0.9982 PR-AUC, 0.9859 ROC-AUC, 0.40 µs/traj.
- **German Credit (1,000 records):** 0.7071 PR-AUC (honestly disclosing that RegMahalanobis 0.7343 and LOF 0.7271 lead).
- **NASA POWER UK/EU Earth Observation (8,766 daily obs):** 6 UK/EU agricultural regions (2022–2025).

## Run Locally
```bash
python3 -m http.server 8080
# Open http://localhost:8080
```
