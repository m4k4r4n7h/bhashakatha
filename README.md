
# BhashaKatha (भाषाकथा)

**Voice-first oral history and land-memory brief generator for rural Indian property disputes.**

Built from a single TypeScript codebase that compiles to both a static web app and an Android APK, with full offline functionality out of the box.

## Core Features

- **Case & Speaker Intake:** Logs cases with generated IDs (`BK-1998-04`), village, taluk, and district, alongside multiple speaker accounts (Hindi, Kannada, Hinglish, English).

- **Voice Capture:** Works with Wispr Flow dictation, Chrome's Web Speech API, or native Android speech-to-text, storing verbatim transcripts alongside a normalized punctuation view.

- **Fact Extraction:** Pulls out people, kinship terms, years/eras, physical landmarks, acreage claims, and water schedules—linking every item to its exact quote and character offset. Runs offline via a deterministic rule engine, with optional OpenAI/Gemini structured JSON support.

- **Side-by-Side Comparison:** Compares accounts across land share, landmarks, water rights, and timelines, tagging items as `ALIGNED`, `DISCREPANCY`, or `NEEDS CLARIFICATION` without making legal rulings.

- **Bilingual Clarity Brief:** Generates a print-ready English + Hindi/Kannada pre-mediation summary with an event table, review checklist, quote index, and PDF/HTML export.

- **Local & Multi-Device Admin Console:** Includes first-launch user enrollment and an admin console for managing users, groups, permissions, themes, chat, live recording status, and logs—either locally on one device or synced across installs via an optional Node server.

---

## Quick Start (Docker — one command)

The whole app (web UI + optional control server) runs from a single container. No API keys and no `.env` file are required.

### Prerequisites

- Docker Desktop (or Docker Engine + Compose v2)

### Start

```
docker compose up --build
```

Open **[http://localhost:3000](http://localhost:3000)**.

On first launch, enroll a local profile (name + language), then click **LOAD SAMPLE RURAL DISPUTE** to see a complete two-speaker demo case. Everything works offline; the built-in rule engine extracts facts without any API key.

### Stop

```
docker compose down
```

Shared control state (users, groups, chat, logs) is stored in the `bhashakatha-data` volume and survives restarts. Remove it with `docker compose down -v`.

### Optional configuration

Copy `.env.example` to `.env` and rebuild to change defaults:

```
cp .env.example .env
docker compose up --build
```

- `VITE_CONTROL_ENDPOINT=/` turns on same-origin multi-device sync using the bundled server.
- Live LLM extraction is optional. Enter the endpoint, model and key in the in-app **SETTINGS** dialog — those values stay on the device. Without a key, the offline rule engine runs and the UI shows a “key not set” hint.
- Advanced: the `VITE_LLM_*` build args in the `Dockerfile` can bake an LLM configuration into the static bundle.

---

## Quick Start (Web)

### Prerequisites

- Node.js 18+
- npm

### Installation

```bash
npm install
```

### Run the Development Server

```bash
npm run web
```

Open [http://localhost:5173](http://localhost:5173) in your browser and click **LOAD SAMPLE RURAL DISPUTE** to load a complete two-speaker demo case.

### Build the Static Production Bundle

```bash
npm run build
npm run preview
```

---

## Android APK Build

### Prerequisites

- Android Studio (SDK 34)
- JDK 17
- Android device or emulator
- Node.js 18+
- npm

### Build the APK

```bash
npm install
npm run android:apk
```

**Output APK path:**

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

### Open in Android Studio

```bash
npm run android
```

If the `android/` directory is removed, restore it using:

```bash
npm run cap:add
```

Both build scripts automatically sync the latest web bundle via `npx cap sync android` and run `npm run clean:android`.

---

## Optional Live LLM Extraction

No API key is needed for offline extraction.

To enable live LLM parsing, copy `.env.example` to `.env` and configure the following variables:

```env
VITE_LLM_PROVIDER=openai
VITE_LLM_ENDPOINT=https://api.openai.com/v1
VITE_LLM_MODEL=gpt-4o-mini
VITE_LLM_API_KEY=your_key_here
```

### Gemini Configuration

For Gemini endpoints, use:

```env
VITE_LLM_PROVIDER=gemini
VITE_LLM_ENDPOINT=https://generativelanguage.googleapis.com/v1beta
VITE_LLM_MODEL=gemini-1.5-flash
```

You can also override these settings directly inside the in-app **SETTINGS** dialog.

**Automatic Fallback:** If an API call fails, the application automatically falls back to the offline rule engine.

---

## Optional Shared Control Server

To sync users, themes, and logs across multiple devices on a network, run the zero-dependency Node server:

```bash
npm run console
```

The server runs at:

```text
http://localhost:8787
```

For mobile devices, use your machine's LAN IP address instead of `localhost`.

The server persists state to:

```text
server/control-state.json
```

Configure the server URL in:

**SETTINGS → Control endpoint**

Alternatively, configure it through `.env`:

```env
VITE_CONTROL_ENDPOINT=http://localhost:8787
```


---

## Key Capabilities

| Capability | Description |
|---|---|
| Case Management | Unique case IDs and location details |
| Speaker Management | Multiple speakers and language support |
| Voice Capture | Browser and native Android speech-to-text |
| Offline Extraction | Deterministic rule-based fact extraction |
| LLM Integration | Optional OpenAI and Gemini support |
| Evidence Linking | Exact quotes and character offsets |
| Account Comparison | Aligned, discrepancy, and clarification tags |
| Clarity Brief | Bilingual pre-mediation documentation |
| Export | PDF and HTML |
| Admin Console | Users, groups, permissions, themes, and logs |
| Multi-Device Sync | Optional Node.js control server |
| Deployment | Static web app and Android APK |

---

## Disclaimer

BhashaKatha is a **pre-mediation documentation aid** designed for families, mediators, and paralegals.

It records spoken statements, preserves oral histories, organizes land-related memories, and highlights discrepancies between different accounts.

**BhashaKatha does not determine land ownership, establish legal rights, resolve property disputes, or provide legal advice.**

All extracted facts, comparisons, and generated summaries should be reviewed and verified by the relevant people before being used in mediation or any legal process.

---

**BhashaKatha (भाषाकथा) — Preserving voices. Documenting memories. Clarifying land histories.**
