# Classic.com — Self-Healing Dealer & Auction Ingestion Workbench (PoC)

**Live Demo:** [https://classic-ingestion-poc.vercel.app](https://classic-ingestion-poc.vercel.app)

A technical Proof-of-Concept modeling a resilient 3rd-party inventory acquisition and vehicle enrichment pipeline for collector and classic car marketplaces.

---

## Architectural Thesis

At 1M+ vehicle scale across hundreds of heterogeneous auction houses and specialty dealers, naive LLM-per-page scraping is prohibitively expensive and slow, while rigid CSS scrapers silently break whenever a dealer rolls out a CMS template update.

This workbench implements a **Deterministic-First, Self-Healing Fallback** pattern:

1. **Primary Deterministic Contract (`<5ms`, zero token cost):** Runs strict CSS selector and structured-spec contracts (`h1.lot-title`, `.vin-code`, `.dealer-price-tag`, `.spec-list`) for 99%+ of healthy runs.
2. **Identifier-Aware Enrichment Routing:**
   - **1981+ Modern Collector Vehicles (17-char ISO-3779 VIN):** Calls the live public US DOT **NHTSA vPIC API** (`DecodeVinValuesExtended`) to cross-verify factory Make, Model, Year, Plant, Body Class, and Displacement—surfacing conflicts when dealer copy disagrees with factory data.
   - **Pre-1981 Classic Vehicles (`<17-char` Marque Chassis):** Bypasses NHTSA (not applicable pre-1981) and routes to a deterministic marque/series chassis decoder.
3. **Self-Healing Schema Drift Recovery & Auto-Patching:** When a dealer website redesign breaks primary selectors (`SelectorDriftException`), structural DOM heuristics (`<th>/<td>`, `<dt>/<dd>`, `data-*` attributes, label-value pairs, and regex anchors) recover canonical fields with **zero dropped listings** and synthesize a unified TypeScript adapter `.patch` diff ready for automated PR review (or downstream LLM selector synthesis in production).

---

## Quick Walkthrough (45 Seconds)

1. **Modern Collector + Live NHTSA Enrichment:** Select **Feed A (`1996 Porsche 911 Turbo 993`)** or **Feed B (`1991 Acura NSX`)** — inspect real NHTSA round-trip latency and canonical `classic.vehicle.v2` JSON output.
2. **Pre-1981 Chassis Routing:** Select **Feed C (`1969 Porsche 911S`)** — observe automatic routing of chassis `#119300542` away from ISO-3779 VIN decoding.
3. **Custom VIN / Raw HTML:** Select **Feed D** and paste any real 17-character VIN or arbitrary dealer HTML snippet, then click **RUN PIPELINE**.
4. **Schema Drift Simulation:** Click **Simulate Dealer Website Redesign (Break CSS Selectors)** (or **BREAK SELECTORS**) — the loaded DOM mutates in place, primary selectors fail, the self-healing engine recovers `13/13` fields, and a downloadable `.patch` diff is generated.

---

## Project Structure

```text
src/
├── engine/
│   ├── pipeline.ts      # End-to-end stage orchestrator, conflict checks & canonical payload builder
│   ├── extract.ts       # Primary CSS selector contract + structural DOM self-healing heuristics
│   ├── nhtsa.ts         # Live US DOT NHTSA vPIC REST client with AbortController support
│   ├── chassis.ts       # Pre-1981 classic marque/chassis decoder
│   └── patch.ts         # Unified diff (.patch) synthesizer for broken selector contracts
├── data/
│   └── samples.ts       # Dealer, auction, pre-1981 classic, and custom HTML/DOM drift fixtures
└── components/          # Telemetry log, stage rail, drift healing panel & canonical JSON inspector
```

---

## Local Development

```bash
npm install
npm run dev      # Start Vite dev server
npm run build    # Type-check (tsc) + production bundle
```
