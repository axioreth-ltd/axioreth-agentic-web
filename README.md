# AXIORETH Claims Triage Desk — Open Agentic Web Challenge

**Live Site:** https://axioreth-ltd.github.io/axioreth-agentic-web/  
**Companion Peer Node (UK SIU Guidelines):** https://axioreth-ltd.github.io/axioreth-siu-guidelines/  
**License:** MIT

## Who It Is For & What It Solves
Built for **insurance claims handlers and Special Investigations Unit (SIU) analysts** who need fast, auditable triage of incoming claim batches without sending raw spreadsheets to a proprietary backend server. In 2023, LexisNexis Risk Solutions reported that **95% of 254 UK financial firms** experienced rising financial crime compliance and screening costs.

## Architecture (Open Agentic Web Standard)
- **Single-Audience Client-Side Triage Desk:** Drop any claims CSV into the browser (or load the clearly labelled 30-claim synthetic illustrative sample). Auto-detects claim ID, amount, category, reporting delay, and prior-claims columns; scores each claim into **Escalate**, **Analyst Review**, or **Auto-Approve**; updates KPI cards, an SVG distribution chart, queue filter tabs, and one-click triaged CSV export.
- **Real 3-Agent Open Agentic Web Network (`axioreth_claims_triage.network.json`):** Runs directly in the official Cognizant Open Agentic Web reference runtime (`runtime/index.js`) with three cooperating agents:
  1. `claims_triage_assistant` (front agent)
  2. `queue_analyst` (queue inspection, filtering, sample loading)
  3. `audit_clerk` (staging escalations, irreversible hash-chained audit commits, chain verification)
- **6 Grounded Site Tools (`site-actions.js`):** `get_claims_state`, `filter_queue`, `load_sample_batch`, `stage_escalations`, `commit_audit_block` (marked **irreversible** with native browser `<dialog>` confirmation), and `verify_audit_chain`.
- **Live Cross-Site Peer Link (`links.json` + `allowed_peers`):** Connects over HTTPS with user consent to AXIORETH's companion Open Agentic Web node (`https://axioreth-ltd.github.io/axioreth-siu-guidelines/siu_guidelines_reference`), which exposes published ABI 2025 / LexisNexis 2023 UK insurance fraud benchmarks and AXIORETH's own illustrative SIU escalation checklist (labelled illustrative; not an official UK SIU guideline).
- **SHA-256 Hash-Chained Audit Log:** Every committed triage decision appends a block chained via `prevHash → hash` from genesis (`0000...`) using Web Crypto SHA-256, with a live **"Verify Chain Integrity"** recomputation check.

## Data Privacy & Engine Attribution
- **BYOK Privacy Note:** CSV parsing, scoring, charting, and SHA-256 audit chaining execute locally in your browser. When you invoke the Open Agentic Web agent runtime, your chat prompts and tool results are sent to whichever OpenAI-compatible LLM router you configure in BYOK settings (default: `https://api.otari.ai/api/v1`).
- **Benchmark Attribution:** Published throughput and PR-AUC benchmarks (8.33M obs/s, 0.12 µs/obs on NAB; 0.9982 PR-AUC on UCI Robot; 0.7071 on German Credit where RegMahalanobis 0.7343 and LOF 0.7271 lead) are from AXIORETH's Python engine (`axioreth-universal-anomaly-bench` v1.3.2, MIT), not the lightweight browser JavaScript triage scorer in this static demo.

## Conformance Verification
Verified with Cognizant's official `conformance/check_site.mjs`:
- **Published files (`S1, M1–M5, L1, N1–N12, F1, R1`):** All PASS (zero secrets, valid CORS, 3 agents, 6 grounded tools, verified HTTPS peer link).
- **Chrome page checks (`P1, P3, P4, P5, P6`):** All PASS (11 model requests, grounded tool execution, irreversible `commit_audit_block` confirmation dialog, cross-site peer consent dialog, visitor key isolation).

## AI-Assistance Disclosure
Built on Axioreth's existing anomaly-detection product and public benchmarks. The implementation was produced with AI coding agents commissioned by Bilal Razzaq.
