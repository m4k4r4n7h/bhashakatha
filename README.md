# BhashaKatha — भाषाकथा

Voice-first oral history and land-memory brief generator for rural Indian property clarity. One TypeScript codebase builds a static web app and an Android APK. No cloud service, account, or API key is required for the full offline workflow.

## What it does

- Registers cases with generated IDs such as `BK-1998-04`, village, taluk and district.
- Stores multiple stakeholder accounts with speaker name, role and language tag (Hindi, Kannada, Hinglish, English).
- Accepts direct Wispr Flow dictation in a large recessed field, Web Speech API input in Chrome, or native Android speech recognition through the microphone button.
- Preserves the raw transcript verbatim and shows a separate normalized punctuation view.
- Extracts people, kinship terms, years and eras, physical landmarks, acreage/share claims, water/borewell schedules and events. Every fact keeps an exact quote and character offset.
- Uses a deterministic rule engine offline, or an OpenAI/Gemini-compatible structured JSON endpoint when configured.
- Compares two accounts across land share, boundary landmarks, water rights and event timeline, classifying each row as ALIGNED, DISCREPANCY or NEEDS CLARIFICATION with an objective, non-legal summary.
- Generates a bilingual English + Hindi/Kannada Pre-Mediation Clarity Brief with an event table, review checklist, quote index and a prominent non-advice banner.
- Prints to PDF from the browser or Android WebView, shares through the native Android share sheet, and exports a standalone HTML ledger sheet.
- Enrolls every installer with a name, role, language and village on first launch. The first user on an installation becomes the administrator.
- Includes a separate old-school Admin Control Console for user registry, groups, permissions, suspension, theme changes, chat rooms, live voice status, application logs, global notices and full JSON/text export.
- Works locally on one device with no server, or points every install at one optional control server so a single dashboard can manage all users across devices.

## Quick start on Web

Requirements: Node.js 18+ and npm.

```bash
npm install
npm run web
```

Open `http://localhost:5173`. Click **LOAD SAMPLE RURAL DISPUTE** to see a complete two-speaker case with extracted facts, comparison results and a printable brief.

Production static bundle:

```bash
npm run build
npm run preview
```

The generated `dist/` folder is a plain static site and can be deployed to any static host.

## Android APK build

Requirements: Android Studio with Android SDK 34, JDK 17, and an Android device or emulator for testing. The Gradle wrapper is committed, so no global Gradle install is needed.

```bash
npm install
npm run android:apk
```

The debug APK is written to:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

To open the native project in Android Studio instead:

```bash
npm run android
```

If the `android/` folder is ever removed, regenerate it with `npm run cap:add`, then run `npm run android:apk`. The `android:apk` and `android` scripts always run `npx cap sync android` first, which copies the latest web bundle into the native project and refreshes plugin Gradle files. `npm run clean:android` then strips generated Android config comments so the committed platform stays comment-free.

### Native permissions

`android/app/src/main/AndroidManifest.xml` declares `INTERNET` for optional LLM and control-server calls, `RECORD_AUDIO` for microphone capture, and `usesCleartextTraffic` for plain-HTTP LAN control endpoints. Android grants the microphone permission at runtime on first recording.

## Admin control console

Open **ADMIN CONSOLE** in the top action bar. Non-admin users see **MY PROFILE** instead. The console has six rectangular sections:

- **OVERVIEW** — user, group, log and live-recording counts; theme switcher; global notice; sync, export and reset actions.
- **USER REGISTRY** — add users, assign groups and roles, suspend or activate accounts, and toggle record/chat/extract/admin permissions.
- **GROUPS** — create and delete field groups; deleting a group unassigns its members.
- **CHAT ROOM** — send channel messages and system broadcasts; messages are stored in the same local/shared control state.
- **VOICE STATUS** — shows who is recording, when it started, duration and case/speaker context, with an administrator stop-all action.
- **APPLICATION LOGS** — filter by level or text, export a plain-text log file, and clear the archive.

Available themes are **Gingerbread Classic**, **Night Shift** and **High-Contrast Ledger**. Theme changes are stored in the control state and pushed to connected clients.

Suspended accounts cannot create cases, extract facts, record voice or open the admin console. Permission toggles are enforced in the field app, not just displayed in the dashboard.

## Shared control server

Single-device mode needs no server. To manage users across installs, start the included zero-dependency Node server:

```bash
npm run console
```

It serves the built web app and the control API at `http://localhost:8787`. For phones and other machines, use the host machine's LAN address instead of `localhost`.

In the field app, open **SETTINGS** and set **Control endpoint** to that URL, or set `VITE_CONTROL_ENDPOINT` in `.env` before building. Every install should use the same endpoint. Clients poll every five seconds and push local control changes immediately. The server stores its state in `server/control-state.json`, which is gitignored.

For Android builds using a plain HTTP LAN endpoint, the manifest already enables cleartext traffic. Prefer HTTPS for real deployments.

Server endpoints:

```text
GET  /api/health
GET  /api/control
POST /api/control
```

## Optional LLM extraction

The offline parser works with no configuration. To use live structured JSON extraction, copy `.env.example` to `.env` and set:

```text
VITE_LLM_PROVIDER=openai
VITE_LLM_ENDPOINT=https://api.openai.com/v1
VITE_LLM_MODEL=gpt-4o-mini
VITE_LLM_API_KEY=
```

For Gemini-compatible endpoints, set `VITE_LLM_PROVIDER=gemini`, an endpoint base such as `https://generativelanguage.googleapis.com/v1beta`, and a model such as `gemini-1.5-flash`.

You can also enter the same values in the in-app **SETTINGS** dialog; those values are saved locally on the device and override the environment defaults for that installation. If an LLM call fails or returns unusable output, the app automatically falls back to the offline parser and reports why.

## Architecture

```text
src/
  App.tsx                 orchestration, cases, control state, persistence, actions
  types.ts                shared domain and control types
  main.tsx                React mount
  data/sampleCases.ts     realistic two-speaker code-switched sample
  components/             action bar, tabs, field modules, admin console, dialogs
  lib/storage.ts          IndexedDB adapter on web, Capacitor Preferences on native
  lib/control.ts          users, groups, chat, logs, voice status, server sync
  lib/exportFile.ts       Blob download on web, share sheet on Android
  lib/normalize.ts        punctuation normalization, token and quote helpers
  lib/extract.ts          deterministic Indian land-memory rule parser
  lib/llm.ts              OpenAI/Gemini structured JSON adapter
  lib/compare.ts          four-dimension cross-account classification
  lib/brief.ts            plain-text and standalone HTML brief generators
  lib/voice.ts            Web Speech API and native speech plugin adapter
  lib/id.ts               IDs and case numbering
  styles/theme.css        Gingerbread/Holo ledger visual system and themes
  styles/print.css        one-page A4 print rules
server/index.mjs          zero-dependency static host and control API
android/                  committed Capacitor Android platform
```

Data is stored as one local JSON state record: cases, speakers, extracted entities, settings and the control state containing users, groups, messages, logs and voice activity. On web it lives in IndexedDB; in the APK it lives in Capacitor Preferences backed by Android shared preferences. A control server is optional and only needed to manage users across multiple installs.

## Design system

The interface deliberately uses 2010-era Android utility conventions: solid `#2B2B2B` title bar with a `#FF8800` accent rule, `#D4D0C8` window chrome, `#EFECE6` ledger paper, white recessed fields with 1px `#7A7A7A` borders, tactile beveled buttons, flat rectangular status badges, 13px compact type, monospace IDs/timestamps/quotes, and a fixed four-tab strip. No rounded pill cards, glassmorphism, soft shadows or gradient hero banners are used.

## Safety note

The brief is a documentation aid for mediators and paralegals. It records differences; it does not decide ownership or give legal advice. Every generated item requires human confirmation.
