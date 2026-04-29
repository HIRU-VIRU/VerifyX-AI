# VerifyX-AI — Hackathon Execution Plan

> **Stack:** Expo RN (mobile) · FastAPI (backend) · Next.js (mock CryptoX) · snarkjs+circom (ZK)
> **Team:** 3 devs · **Window:** 24h · **Goal:** Hit 5/5 PS bullets, win wow factor

---

## 1. Context

**Problem statement (PS.md):** RBI/BFSI-aligned identity verification system that:
1. Detects deepfakes, biometric spoofing, injection attacks in KYC.
2. Gives users a portable, tamper-proof verifiable credential (DigiLocker / Account Aggregator-aligned).
3. Enables re-KYC and cross-platform onboarding without exposing raw PII (ZK / selective disclosure).
4. Real-time anomaly detection for synthetic identity rings.
5. Inclusive / low-bandwidth / low-literacy operable.

**Why we win:** Naive deepfake detection demos are commodity. We hit **all 5 bullets** in one cohesive flow with a live attack on stage. Wow line: *"the bank onboarded me without ever seeing my DOB."*

---

## 2. Locked decisions

| Area | Decision |
|------|----------|
| **Scope** | Full stack (liveness + VC + ZK + anomaly) |
| **Detection (Phase 1)** | OSS-only: `Silent-Face-Anti-Spoofing` (MiniFASNet) + `prithivMLmods/deepfake-detector-v1` (HF SigLIP). Both must agree → pass. |
| **Detection (Phase 2 stretch)** | Custom active challenge (head turn + blink latency) + injection defense (frame entropy + MediaStream fingerprint) |
| **Mobile** | Expo RN (drop Capacitor — RN is already native; Expo OTA = fastest deploy) |
| **Storage** | On-device W3C VC, JWT-VC format, did:key issuer, `expo-secure-store` |
| **Mock app** | "CryptoX" exchange (Next.js). Bonus: bank KYC flow if time. **Never name CoinDCX on stage.** |
| **ZK** | snarkjs + circom; circuit: `age >= 18`. Precompiled `.wasm` + `.zkey` shipped. |
| **Backend** | FastAPI (Python 3.11) — ML inference + VC issuer + anomaly engine + ZK verifier |

---

## 3. Architecture

```
┌──────────────────────────────────┐        ┌────────────────────────────────────────────┐
│  Expo RN Mobile App              │        │  FastAPI Backend (laptop, hotspot wifi)     │
│                                  │        │                                              │
│  ├─ expo-camera frame capture    │  HTTPS │  ├─ POST /liveness/analyze                   │
│  ├─ Liveness UI (countdown,      │ ─────▶ │  │    ├─ Silent-Face-Anti-Spoofing (P1)     │
│  │   challenge prompt)           │        │  │    ├─ HF SigLIP deepfake-detector (P1)   │
│  ├─ Result UI                    │        │  │    ├─ Active challenge verify (P2)       │
│  ├─ VC vault (expo-secure-store) │        │  │    └─ Injection defense (P2)             │
│  ├─ QR share + scan              │  HTTPS │  ├─ POST /vc/issue       (did:key, JWT-VC)  │
│  ├─ ZK prover (snarkjs RN)       │ ─────▶ │  ├─ POST /vc/verify                          │
│  └─ Anomaly dashboard (admin)    │        │  ├─ POST /zk/verify-proof (snarkjs verifier)│
│                                  │        │  ├─ POST /anomaly/score                      │
└──────────────────────────────────┘        │  └─ GET  /admin/rings   (graph viz data)    │
                                            └────────────────────────────────────────────┘
                                                            ▲
                                                            │ HTTPS
                                            ┌───────────────┴─────────────────────────────┐
                                            │  Next.js Mock CryptoX (separate browser tab) │
                                            │  ├─ /onboard      (QR scan → request VC)    │
                                            │  ├─ /api/verify   (verify VC + ZK proof)    │
                                            │  └─ /admin/rings  (anomaly dashboard)        │
                                            └─────────────────────────────────────────────┘
```

---

## 4. Repo layout

```
verifyX-ai/
├── PLAN.md                    ← this file
├── PS.md                      ← problem statement
├── README.md
├── mobile/                    ← Expo RN app
│   ├── app/
│   │   ├── (auth)/welcome.tsx
│   │   ├── (verify)/liveness.tsx       # camera + challenge UI
│   │   ├── (verify)/result.tsx         # pass/fail + VC issued
│   │   ├── (wallet)/vault.tsx          # VC list + QR share
│   │   ├── (wallet)/share.tsx          # QR present screen
│   │   └── (scan)/scan.tsx             # QR scanner for second app
│   ├── lib/
│   │   ├── api.ts                      # backend client
│   │   ├── vc.ts                       # JWT-VC parse/store via expo-secure-store
│   │   ├── zk.ts                       # snarkjs prover wrapper
│   │   └── deviceFp.ts                 # device fingerprint (expo-application + Network)
│   ├── package.json
│   └── app.json
├── backend/                   ← FastAPI
│   ├── app/
│   │   ├── main.py                     # FastAPI router
│   │   ├── deps.py
│   │   ├── liveness/
│   │   │   ├── silent_face.py          # [P1] MiniFASNet wrapper
│   │   │   ├── deepfake_hf.py          # [P1] HF SigLIP inference
│   │   │   ├── pipeline.py             # [P1] orchestrate + score fusion
│   │   │   ├── challenge.py            # [P2] head turn + blink latency
│   │   │   └── injection.py            # [P2] virtual cam detect
│   │   ├── vc/
│   │   │   ├── issuer.py               # did:key sign, JWT-VC encode
│   │   │   ├── verifier.py             # JWT-VC verify
│   │   │   └── revocation.py           # in-memory revocation list (demo)
│   │   ├── zk/
│   │   │   └── verifier.py             # snarkjs verify subprocess wrapper
│   │   └── anomaly/
│   │       ├── engine.py               # rule-based scoring
│   │       └── seed.py                 # fake "ring" data for demo
│   ├── third_party/
│   │   └── Silent-Face-Anti-Spoofing/  # git submodule
│   ├── circuits/
│   │   ├── age_gte_18.circom
│   │   ├── age_gte_18.wasm             # build artifact
│   │   ├── age_gte_18.zkey             # build artifact
│   │   └── verification_key.json
│   ├── requirements.txt
│   └── pyproject.toml
└── mock-cryptox/              ← Next.js 14 (App Router)
    ├── app/
    │   ├── page.tsx                    # landing
    │   ├── onboard/page.tsx            # QR display + verify result
    │   ├── api/verify/route.ts         # VC + ZK proof verification
    │   └── admin/rings/page.tsx        # anomaly graph viz
    ├── package.json
    └── next.config.js
```

---

## 5. 24-hour timeline (3 devs in parallel)

### Roles
- **Dev A (Mobile):** Expo RN UI, camera, VC vault, QR, ZK prover client
- **Dev B (Backend/ML):** FastAPI, OSS liveness models, anomaly, [P2] custom layers
- **Dev C (Issuer/ZK/Mock):** did:key issuer, JWT-VC, circom circuit, Next.js mock app

### Phase 1 — OSS-only viable demo (H0 → H14)

| Block | Dev A (Mobile) | Dev B (Backend/ML) | Dev C (Issuer/ZK/Mock) |
|-------|----------------|--------------------|------------------------|
| **H0–2** | `npx create-expo-app`, react-navigation, expo-camera permissions, scaffolds for `liveness.tsx`, `result.tsx`, `vault.tsx` | `uv venv` + FastAPI + uvicorn boot, `git submodule add` Silent-Face-Anti-Spoofing, smoke-test MiniFASNet on test image | `npx create-next-app mock-cryptox`, scaffold `/onboard` page, generate did:key keypair w/ `did:key` lib, write `/api/verify` stub |
| **H2–6** | `liveness.tsx` — capture frame → POST `/liveness/analyze` → render score. Loading + countdown UI. | `silent_face.py` wrapper + `/liveness/silent-face` endpoint. `deepfake_hf.py` w/ `transformers` SigLIP load. Both return prob + confidence. | `vc/issuer.py`: build JWT-VC w/ subject DID, claims `{kyc:true, dob, name}`, sign w/ Ed25519 did:key. `vc/verifier.py` checks sig + expiry. |
| **H6–10** | `result.tsx` shows scores + heatmap mock + "VC issued" button. `vault.tsx` lists VCs from `expo-secure-store`, "Share" → QR. | `pipeline.py` — fuse silent_face + deepfake_hf (AND gate, both > threshold). Tune thresholds w/ team's faces + DeepFaceLive sample. | Mobile QR scanner → mock site URL with VC payload. `mock-cryptox/api/verify` calls backend `/vc/verify`. End-to-end: phone enrolls → QR → mock site verifies. |
| **H10–14** | `lib/zk.ts` — call snarkjs `groth16.fullProve` w/ witness, send proof to backend. UI: "generating proof..." spinner. | `anomaly/engine.py` rule-based: device fp dup count, IP dup, sub-minute creation velocity. `seed.py` plants 5 fake users w/ shared fp. `/admin/rings` returns clusters. | `circuits/age_gte_18.circom` (input: dob hash + nullifier; output: 1 if age≥18). `snarkjs powersoftau` + `groth16 setup` → `.zkey` + `verification_key.json`. `zk/verifier.py` shells out to `snarkjs groth16 verify`. |

**Phase 1 exit gate (H14): demo viable.** Liveness blocks deepfake. VC issued + reused via QR. ZK proof verifies on second app. Anomaly dashboard shows ring.

### Phase 2 — Stretch (H14 → H22)

| Block | Dev A | Dev B | Dev C |
|-------|-------|-------|-------|
| **H14–18** | End-to-end flow polish, animations (`react-native-reanimated`), error states, dark mode | **[P2]** `challenge.py` — random "turn head right then blink" prompt; verify via face-mesh landmarks delta over time. Reject if no motion or motion too fast (replay) | Bonus: clone CryptoX → mock bank KYC page. Same QR flow, different branding. Demonstrates **VC reuse across institutions**. |
| **H18–22** | Demo-ready dark theme, app icon, splash screen, loading states. Test on all 3 phones. | **[P2]** `injection.py` — frame entropy histogram (synthetic frames have lower entropy variance), MediaStream fingerprint hint from RN side, virtual-cam blacklist heuristic. Tune w/ OBS virtual cam attack. | Demo seed data: 5 fake user profiles, 1 legit. Pre-recorded QR codes. Pitch deck (5 slides). |

### Phase 3 — Demo prep (H22 → H24)

- Dry-run demo 3× end-to-end on all phones
- Record full backup video of demo flow (laptop screen + phone screen)
- Pitch deck final pass
- Charge phones, set hotspot, pre-load DeepFaceLive

---

## 6. Detailed task breakdown (file-level)

### Mobile (Dev A)

#### H0–2 · Scaffold
- [ ] `cd mobile && npx create-expo-app . --template blank-typescript`
- [ ] `npx expo install expo-camera expo-secure-store expo-application expo-barcode-scanner expo-network`
- [ ] `npm i react-native-svg @react-navigation/native @react-navigation/native-stack react-native-qrcode-svg`
- [ ] Wire `app/_layout.tsx` w/ Stack navigator
- [ ] Add expo-camera permissions in `app.json`

#### H2–6 · Liveness flow
- [ ] `app/(verify)/liveness.tsx` — `<CameraView>` + capture every 500ms → POST `/liveness/analyze` → store result
- [ ] Show countdown 3…2…1, then capture window 3s
- [ ] Send 6 frames as multipart, await fused score
- [ ] `app/(verify)/result.tsx` — pass/fail badge, breakdown bars, "Issue Credential" CTA → POST `/vc/issue` → save to vault

#### H6–10 · Vault + QR
- [ ] `lib/vc.ts` — `saveVC(jwt)`, `listVCs()`, `getVC(id)` via `expo-secure-store`
- [ ] `app/(wallet)/vault.tsx` — list VCs, tap → QR present
- [ ] `app/(wallet)/share.tsx` — render QR w/ `{vc, nonce, ts}` JSON payload
- [ ] `app/(scan)/scan.tsx` — scanner that reads URL, opens it (verifier site)

#### H10–14 · ZK prover
- [ ] `npm i snarkjs`
- [ ] `lib/zk.ts` — load `.wasm` + `.zkey` from `assets/`, build witness from VC claims, run `groth16.fullProve`, return `{proof, publicSignals}`
- [ ] Hook into `share.tsx`: if verifier requests `age_gte_18`, generate proof and embed in QR / POST it

#### H18–22 · Polish
- [ ] Theme tokens (dark + brand color)
- [ ] App icon + splash (use any quick generator)
- [ ] Loading spinners + error boundaries
- [ ] Test on all 3 phones, lock thresholds per device type

### Backend (Dev B)

#### H0–2 · Scaffold
- [ ] `cd backend && uv venv && source .venv/bin/activate`
- [ ] `uv pip install fastapi uvicorn[standard] python-multipart pillow opencv-python torch torchvision transformers pyjwt cryptography python-jose`
- [ ] `app/main.py` — FastAPI app, CORS allow `*` for demo
- [ ] `git submodule add https://github.com/minivision-ai/Silent-Face-Anti-Spoofing.git third_party/Silent-Face-Anti-Spoofing`
- [ ] Smoke test MiniFASNet on `third_party/Silent-Face-Anti-Spoofing/images/sample/image_F1.jpg`

#### H2–6 · Liveness pipeline
- [ ] `app/liveness/silent_face.py` — load 2 model weights (`2.7_80x80_MiniFASNetV2.pth`, `4_0_0_80x80_MiniFASNetV1SE.pth`), face crop via included detector, predict, sum probs
- [ ] `app/liveness/deepfake_hf.py` — `pipeline("image-classification", model="prithivMLmods/deepfake-detector-model-v1")`. Return `{label, score}`.
- [ ] `app/liveness/pipeline.py` — input: list of frames (bytes). Run both models on each. Aggregate: median of silent_face, max of deepfake_hf. **Pass if** silent_face_real > 0.85 AND deepfake_hf_real > 0.7
- [ ] `POST /liveness/analyze` — multipart frames → fused result `{passed, scores: {silent_face, deepfake_hf}, breakdown}`

#### H6–10 · Threshold tuning
- [ ] Capture 20 real samples (3 team faces × good light × phone camera)
- [ ] Capture 20 attack samples: 5 print, 5 replay (phone screen), 10 DeepFaceLive
- [ ] Plot ROC, pick threshold for ≥ 90% TPR, ≤ 5% FPR
- [ ] Hardcode in `pipeline.py`

#### H10–14 · Anomaly engine
- [ ] `app/anomaly/engine.py` — input: enrollment event `{user_id, device_fp, ip, ts}`. Score = weighted sum of: same fp count, same IP count, sub-minute velocity, geo mismatch.
- [ ] `app/anomaly/seed.py` — pre-create 5 fake users w/ identical device_fp, sequential ts within 90s, return ring graph
- [ ] `GET /admin/rings` — return JSON `{nodes: [...], edges: [...]}` for d3 viz on mock dashboard

#### H14–22 · Stretch (Phase 2)
- [ ] **[P2]** `app/liveness/challenge.py` — endpoint `/liveness/challenge` issues a random nonce (e.g. `head_right_then_blink`). Verify endpoint takes 30 frames + nonce, runs MediaPipe face mesh, checks yaw motion + blink (eye aspect ratio < 0.2 then > 0.3) within 2s window
- [ ] **[P2]** `app/liveness/injection.py` — entropy fingerprint: stddev of pixel histogram across frames. Real cam has natural noise variance; OBS virtual cam recapture has flat variance. Threshold experimentally.

### Issuer/ZK/Mock (Dev C)

#### H0–2 · Scaffold
- [ ] `cd mock-cryptox && npx create-next-app@latest . --typescript --app --tailwind`
- [ ] `npm i did-jwt-vc did-resolver key-did-resolver`
- [ ] Generate Ed25519 keypair, derive `did:key:z6...`, persist in `backend/.env`
- [ ] Scaffold `/onboard`, `/api/verify`, `/admin/rings` routes

#### H2–6 · VC issuance
- [ ] `backend/app/vc/issuer.py`: load Ed25519 priv, `createVerifiableCredentialJwt({sub: subjectDid, vc: {credentialSubject: {kyc: true, dob, name, livenessScore}}}, issuer)`
- [ ] `POST /vc/issue` — body: liveness session id + user details → returns JWT-VC
- [ ] `backend/app/vc/verifier.py`: `verifyCredential(jwt, resolver)` → `{verified, payload}`
- [ ] `POST /vc/verify` — body: jwt → returns verification result

#### H6–10 · QR flow + mock CryptoX
- [ ] `mock-cryptox/app/onboard/page.tsx` — page generates session id, displays "Scan to onboard" + URL: `verifyx://share?session=xyz&request=age_gte_18`
- [ ] User's phone scanner picks up URL → opens vault → user picks VC → POSTs `{vc, zkProof}` to `mock-cryptox/api/verify`
- [ ] `mock-cryptox/app/api/verify/route.ts` — calls backend `/vc/verify` and `/zk/verify-proof`. Returns `onboarded: true`. Page polls and shows success.

#### H10–14 · ZK circuit
- [ ] `circuits/age_gte_18.circom` — pragma circom 2.0.0; takes `dob_year` (private), `current_year` (public), outputs `is_adult` = `(current_year - dob_year) >= 18`
- [ ] `snarkjs powersoftau new bn128 12 pot12_0000.ptau` → contribute → prepare phase 2
- [ ] `snarkjs groth16 setup age_gte_18.r1cs pot12_final.ptau age_gte_18_0000.zkey`
- [ ] Export `verification_key.json`
- [ ] `backend/app/zk/verifier.py` — subprocess: `snarkjs groth16 verify verification_key.json public.json proof.json`
- [ ] `POST /zk/verify-proof` — body: `{proof, publicSignals}` → bool

#### H14–22 · Bank flow + dashboard
- [ ] Duplicate mock-cryptox into `/mock-bank` route w/ different branding (still single Next.js app, just routes)
- [ ] `mock-cryptox/app/admin/rings/page.tsx` — fetch `/admin/rings`, render w/ `react-force-graph-2d`
- [ ] Pre-load 5 fake users into demo DB

---

## 7. Reusable libs (do not rebuild)

| Lib | Use |
|-----|-----|
| `minivision-ai/Silent-Face-Anti-Spoofing` | Passive liveness — print/replay/mask. Apache-2. |
| `prithivMLmods/deepfake-detector-model-v1` (HF) | Deepfake classifier (SigLIP). One transformers call. |
| `did-jwt-vc` (npm) | W3C VC encode/verify |
| `key-did-resolver` (npm) | did:key resolver |
| `snarkjs` + `circomlib` | ZK proofs (groth16) |
| `transformers`, `torch` | Model inference |
| `expo-camera`, `expo-secure-store`, `expo-application`, `expo-barcode-scanner` | RN essentials |
| `react-native-qrcode-svg` | QR display |
| `mediapipe` (Phase 2 only) | Face mesh for challenge layer |
| `react-force-graph-2d` | Anomaly ring viz |

---

## 8. Demo script (5 minutes, on stage)

| Time | Action | Wow factor |
|------|--------|------------|
| **0:00–0:30 Hook** | "₹500cr lost to KYC fraud in 2025. Watch us bypass exchange-grade KYC in 10 seconds." Run DeepFaceLive on laptop → OBS virtual cam → mock CryptoX KYC → **passes**. | Crowd gasps. |
| **0:30–1:30 Our flow** | Same attack on VerifyX. Silent-Face says "REPLAY". SigLIP says "FAKE". Both red. KYC denied. Show breakdown bars. | "Two independent models had to disagree. Both caught it." |
| **1:30–3:00 Real user** | Dev A's face. Silent-Face green. SigLIP green. Pass. VC issued. Open vault on phone, show JWT-VC payload (decoded). | Phone holds the credential. No central DB. |
| **3:00–4:00 Reuse magic** | Open mock bank tab. Phone scans QR. Generates ZK proof for `age >= 18`. Bank onboards user. **Show network tab — only proof bytes, no DOB, no PAN.** | "Bank onboarded me without ever seeing my DOB." |
| **4:00–4:30 Anomaly** | Admin dashboard. 5 fake users light up red — same device fp, same IP, sub-minute creation. | Synthetic identity ring exposed live. |
| **4:30–5:00 Close** | PS bullets checklist. Tick all 5. End slide: "VerifyX. KYC done once. Verified everywhere. Owned by you." | Memorable tagline. |

---

## 9. Verification (test plan before demo)

- **Liveness:**
  - 10 real-face trials → pass rate ≥ 90%
  - 10 DeepFaceLive trials → fail rate ≥ 90%
  - 10 print/screen replay trials → fail rate ≥ 95%
- **VC:** Issue → externally verify w/ `did-jwt-vc` CLI → match. Tamper one byte → verify fails.
- **ZK:** `age=22 >= 18` → accepts. `age=15 >= 18` → rejects. Tampered proof → rejects.
- **Anomaly:** 5 seeded ring users → engine score ≥ 0.8, all in same cluster.
- **End-to-end:** Phone A enrolls (≤30s) → QR → Phone B (mock CryptoX) accepts (≤5s).
- **Backup:** H22 record full demo video. Both phones + laptop screen.

---

## 10. Risk register

| Risk | Likelihood | Mitigation |
|------|-----------|-----------|
| snarkjs slow / crashes on RN | High | Fallback: prove on backend with user consent. Selective disclosure story still holds. |
| DeepFaceLive setup eats hours | Med | Pre-stage on Dev B's laptop H0. If broken, use pre-recorded deepfake video file. |
| Single OSS model fooled | Med | Run 2 OSS models in parallel; both must agree to pass. Phase 2 challenge layer adds 3rd. |
| Phone camera quality varies | Med | Test on all 3 phones H6, lock thresholds per device. |
| Network at venue dies | High | Backend on laptop hotspot wifi. Phones pre-paired. No cloud deps. |
| HuggingFace model download stalls at venue | Med | Pre-cache `~/.cache/huggingface` on Dev B's laptop H0. |
| Phone runs out of battery mid-demo | Low | Power banks ready. Backup video as final fallback. |

---

## 11. Hard cut order (drop in this order if behind schedule)

1. Injection defense (P2)
2. Active challenge (P2)
3. Mock bank flow (P1 bonus)
4. ZK age proof → fall back to "VC reuse w/o ZK" — still strong story
5. Anomaly graph viz → keep score endpoint, drop d3 viz

**Non-negotiable:** Silent-Face + HF SigLIP + VC issue/verify + QR share. These ship or we don't demo.

---

## 12. Win thesis

Judges have seen 50 deepfake demos this season. They have not seen, in one 5-minute live demo on real phones with a live attack:

- ✅ Multi-model deepfake catch on stage
- ✅ Portable W3C verifiable credential on phone
- ✅ Cross-app reuse via QR with **zero PII leak** (ZK selective disclosure)
- ✅ Synthetic-identity ring exposed in real time
- ✅ DigiLocker / Account Aggregator alignment narrative

That hits 5/5 PS bullets. Wow line: *"the bank onboarded me without ever seeing my DOB."*
