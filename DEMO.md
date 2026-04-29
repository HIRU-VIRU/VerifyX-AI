# VerifyX-AI — Final Demo Walkthrough

A complete narrative of the 5-minute demo we'll show on stage, scene by scene.

---

## Setup on stage

Before the demo starts, we have the following arranged:

- **Projector / big screen** mirroring the presenter's laptop
- **Laptop** running:
  - Mock CryptoX exchange site (one browser tab)
  - Mock Bank site (another browser tab)
  - DeepFaceLive (face-swap deepfake tool)
  - OBS Studio with the virtual camera output enabled
- **Phone A** — the "attacker's" phone, running our VerifyX app
- **Phone B** — Dev A's phone (a real human), running our VerifyX app
- **Phone C** — Dev B's phone, displaying the admin/anomaly dashboard

The laptop and all phones are on the same Wi-Fi (laptop hotspot to avoid venue Wi-Fi failures). The FastAPI backend runs locally on the laptop.

---

## Scene 1 — The Hook (0:00 – 0:30)

**Goal:** Convince the audience that current KYC is fundamentally broken.

The presenter walks up and says something like:

> "In 2025, ₹500 crore was lost to KYC fraud in Indian fintech. Watch us bypass exchange-grade KYC live, in 10 seconds."

On the projector, the presenter opens the **Mock CryptoX** site. It looks like a real crypto exchange — logo, sign-up form, "Verify your identity" button. They click it, and the page asks for a face scan via webcam.

But the webcam input isn't a real camera — it's the **OBS virtual camera**, which is being fed by **DeepFaceLive** running a celebrity face overlay on top of Dev A's actual face. So when the presenter tilts their head, the celebrity's face moves correspondingly.

The mock CryptoX page does a basic face check (this is a deliberately weak baseline mimicking real-world KYC) and shows a green "✅ Verified" message. The attacker is "in" — wearing someone else's face.

**Audience reaction:** gasps. People realize this is a real, working bypass of the kind of KYC their own apps use today.

---

## Scene 2 — Our Defense Catches the Attack (0:30 – 1:30)

**Goal:** Show that VerifyX detects the same attack that just defeated the baseline.

Presenter picks up **Phone A** and opens the VerifyX app. They tap "Verify Identity." The phone shows a 3-2-1 countdown, then a 3-second capture window during which the camera streams 6 frames to the FastAPI backend.

Behind the scenes, the backend runs both OSS models on the captured frames:

1. **Silent-Face-Anti-Spoofing (MiniFASNet)** — looks for screen reflection, moiré patterns, texture flatness — signs that the camera is looking at a screen or a printed photo, not a real face.
2. **HuggingFace SigLIP deepfake-detector-v1** — a vision model that classifies whether a face is real or AI-generated.

The phone screen now shows a result card with a clear breakdown:

```
✗ Silent-Face-Anti-Spoofing: REPLAY DETECTED  (confidence 0.92)
✗ Deepfake-HF (SigLIP):       SYNTHETIC FACE  (confidence 0.87)

KYC DENIED
```

The presenter says:

> "Two independent models. One catches replay. One catches AI-generated faces. Both must agree before we issue a credential. The attacker has to beat both, simultaneously, in real time."

This frames our defense story: it's not "one magic ML model" — it's a layered system where each layer fails in a different way to a different attack class.

---

## Scene 3 — A Real User Goes Through the Flow (1:30 – 3:00)

**Goal:** Show the legitimate user path and introduce the verifiable credential concept.

Dev A picks up **Phone B** (their actual phone, with their actual face — no deepfake). They open VerifyX and tap "Verify Identity." Same countdown, same capture.

This time, the result is:

```
✓ Silent-Face-Anti-Spoofing: REAL    (confidence 0.94)
✓ Deepfake-HF (SigLIP):       AUTHENTIC  (confidence 0.91)

KYC PASSED
```

A button appears: **"Issue Credential."** Dev A taps it. The backend:

1. Generates a **W3C Verifiable Credential** in JWT format (`JWT-VC`)
2. Signs it using the issuer's **`did:key`** (a self-contained decentralized identifier)
3. Returns the signed JWT to the phone

The phone stores the JWT in `expo-secure-store` (the device's secure keystore — Keychain on iOS, Keystore on Android).

The presenter taps the "Vault" tab on Phone B. A list of credentials appears. They tap the new one to expand it and show the decoded JWT-VC payload on screen:

```json
{
  "sub": "did:key:z6MkiTBz1ymuep...",       // user's DID
  "iss": "did:key:z6MkrptzkWv...",          // issuer's DID
  "iat": 1714400000,
  "vc": {
    "@context": ["https://www.w3.org/2018/credentials/v1"],
    "type": ["VerifiableCredential", "KYCCredential"],
    "credentialSubject": {
      "kyc": true,
      "name": "Gautham K",
      "dob": "1998-05-12",
      "livenessScore": 0.94
    }
  }
}
```

The presenter explains:

> "The phone holds the credential. There's no central database that owns Gautham's face. The exchange never gets to keep his biometric. The credential is signed by the issuer — anyone can verify it cryptographically — but only Gautham decides who sees it."

This is the **DigiLocker / Account Aggregator alignment** moment. Judges from BFSI/regulatory backgrounds will recognize the framing immediately.

---

## Scene 4 — The Wow Moment: Cross-App Reuse Without Leaking PII (3:00 – 4:00)

**Goal:** Demonstrate zero-knowledge selective disclosure. This is the highlight of the demo.

The presenter switches the laptop to the **Mock Bank** tab. Different branding (let's call it "MockBank"), different colors, clearly a separate institution. The page says:

> **Open a savings account.** Scan the QR to verify your identity. Requirement: age ≥ 18.

A QR code appears on the laptop screen.

Dev A scans the QR with **Phone B**. The VerifyX app opens automatically and shows:

> **MockBank requests a proof:**
> "I am at least 18 years old."
>
> [Allow] [Deny]

Dev A taps **Allow**. The phone shows a spinner: *"Generating zero-knowledge proof…"* For 2-3 seconds, `snarkjs` runs the precompiled `age_gte_18` Groth16 circuit on the phone:

- **Private input:** the DOB from Dev A's stored credential (`1998-05-12`)
- **Public input:** the current year (`2026`)
- **Output:** a cryptographic proof (~200 bytes) that says "I know a date of birth that, when subtracted from 2026, produces a number ≥ 18" — without revealing the date itself

The phone POSTs `{proof, publicSignals}` to MockBank. MockBank's backend calls our `/zk/verify-proof` endpoint, which runs `snarkjs groth16 verify`. Returns `true`.

The MockBank page updates: **"✅ Onboarded. Welcome, customer."**

Now the kicker. The presenter opens the **browser DevTools → Network tab**, finds the request to `/api/verify`, and projects the request payload on the big screen:

```
POST /api/verify
Content-Type: application/json

{
  "proof": "0x2a4f8b1c...e891",   // ~200 bytes of cryptographic proof
  "publicSignals": ["1", "2026"]   // 1 = "is adult", 2026 = current year
}
```

The presenter slows down and says, very deliberately:

> "MockBank just onboarded me as a customer.
> It never saw my date of birth.
> It never saw my name.
> It never saw my PAN.
> All it received was a 200-byte mathematical proof that I'm over 18.
> If MockBank gets breached tomorrow, attackers get nothing — because there's nothing to steal."

This is the moment that judges remember. It maps directly to PS bullet #3: *"leverage prior verified credentials without exposing raw PII, using zero-knowledge proofs or selective disclosure."*

---

## Scene 5 — Real-Time Anomaly Detection (4:00 – 4:30)

**Goal:** Show that we also handle the synthetic-identity-ring problem — multiple fake users created from the same source.

The presenter projects **Phone C**, which is showing the admin dashboard. On screen is a **force-directed graph** of all users who have tried to enroll. Most of the nodes are gray (legitimate users), but five of them are clustered tightly together and glowing **red**.

The presenter hovers over the red cluster. A tooltip pops up:

```
Cluster #1 — flagged: synthetic identity ring
- 5 user accounts
- Same device fingerprint: a83f...c109
- Same IP address: 192.168.1.42
- All accounts created within 90 seconds
- Anomaly score: 0.94
```

These five are the ones we seeded ahead of time using `backend/app/anomaly/seed.py` to make sure the demo always shows the ring. The anomaly engine itself is real, rule-based:

- Same device fingerprint across multiple users → high signal
- Same IP across multiple users → medium signal
- Multiple registrations within a short window → high signal
- Weighted sum → score → cluster membership

Presenter says:

> "Five accounts. One device. One IP. Created in 90 seconds. That's not five users — that's one fraudster spinning up a synthetic identity ring. We catch it in real time. This is PS bullet four."

---

## Scene 6 — The Close (4:30 – 5:00)

**Goal:** Tie it back to the problem statement. Make sure judges remember every bullet was hit.

The presenter switches to a single slide showing the original PS bullets, and ticks them off one by one as they speak:

- ✅ **Detect AI deepfakes, biometric spoofing, and injection attacks** — Silent-Face + SigLIP, two-model defense
- ✅ **User-held portable verifiable credential** — JWT-VC stored on-device, signed `did:key`, aligned with DigiLocker / AA
- ✅ **Cross-institution reuse without exposing raw PII** — ZK selective disclosure (the MockBank moment)
- ✅ **Real-time anomaly detection for synthetic identity** — device fingerprint + IP + velocity rules
- ✅ **Inclusive, accessible, low-bandwidth** — runs on the team's daily-use Android phones, ~50KB request size, no GPU required at the user end

Final slide:

> **VerifyX**
>
> *KYC done once. Verified everywhere. Owned by you.*

Presenter: *"Questions?"*

---

## Why this flow wins

- **Live attack on stage, not in a slide** — judges see DeepFaceLive bypass a baseline KYC and then fail against ours. Visceral.
- **Two-model defense, clearly explained** — judges understand the layering immediately. It's not "trust our magic AI."
- **The decoded JWT payload is visible** — proves we're using a real W3C standard, not handwaving.
- **The Network tab is the wow moment** — judges literally see, byte-for-byte, that no DOB or PAN was sent. ZK becomes concrete instead of abstract.
- **Anomaly graph adds visual variety** — a different kind of evidence, breaks up the camera-heavy first half of the demo.
- **The 5-minute pacing has two emotional beats:** the gasp at 0:30 (current KYC is broken), and the pause at 3:50 (we solved it without the user giving up their data).

---

## Backup plan if anything goes wrong on stage

- We pre-record the full demo flow at H22, with both phones and the laptop screen captured. If the live demo breaks, we cut to the recording mid-presentation with no apology — judges won't notice.
- Backend runs on the laptop's local hotspot, so venue Wi-Fi failure doesn't affect us.
- Pre-cached HuggingFace models in `~/.cache/huggingface` so no model download happens during demo.
- Power banks ready for all three phones.

---

The story arc is: **here's a scary problem live → here's our defense → here's the credential you own → here's how you reuse it without leaking → here's how we catch fraud rings → all five PS bullets ticked.**
