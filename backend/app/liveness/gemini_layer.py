import json
from fastapi import APIRouter, UploadFile, File, HTTPException, status
from google.genai import types as genai_types
from app.utils.gemini import generate_with_fallback, GeminiConfigError

router = APIRouter(prefix="/liveness", tags=["Liveness"])

LIVENESS_PROMPT = """
You are a biometric security AI analyzing face images for a KYC liveness check.

Determine if this is a live person or a spoof/deepfake.
- Look for deepfake artifacts (unnatural lighting, glitching edges, weird blinking).

Return ONLY valid JSON in this exact format:
{
  "is_real_face": true,
  "confidence": 94,
  "liveness_score": 90,
  "deepfake_authenticity_score": 95,
  "flags": [],
  "explanation": "Explain why it is or isn't a deepfake."
}

Rules:
- is_real_face: true if the face appears to be a live human, false if synthetic/spoofed/printed
- confidence: 0-100, your overall certainty
- liveness_score: 0-100, how much live natural behavior is shown vs a static image (higher means more live)
- deepfake_authenticity_score: 0-100, how likely it is NOT a deepfake (100 = definitely authentic/real, 0 = definitely deepfake)
- flags: list any concerns from ["PRINTED_PHOTO", "SCREEN_REPLAY", "DEEPFAKE_ARTIFACTS",
          "FACE_MASK", "LOW_QUALITY", "POOR_LIGHTING", "NO_FACE_DETECTED", "STATIC_FRAMES"]
- explanation: Detailed reasoning why it is considered real or deepfake.
- If no face is detected, set is_real_face: false and add "NO_FACE_DETECTED" to flags.
"""

@router.post("/gemini-analyze")
async def gemini_liveness(
    file: UploadFile = File(..., description="Face frame — JPEG or PNG, max 20 MB"),
):
    if file.content_type not in ("image/jpeg", "image/png", "image/webp"):
        raise HTTPException(status_code=400, detail="Only JPEG, PNG, or WebP accepted.")

    raw = await file.read()
    if len(raw) > 20 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image must be under 20 MB.")

    parts = [genai_types.Part.from_bytes(data=raw, mime_type=file.content_type)]
    text_part  = genai_types.Part.from_text(text=LIVENESS_PROMPT)

    try:
        response = await generate_with_fallback(
            contents=[genai_types.Content(role="user", parts=[*parts, text_part])],
            config=genai_types.GenerateContentConfig(
                temperature=0.1,
                response_mime_type="application/json",
            ),
        )
        result = response.text.strip()
        if result.startswith("```"):
            result = result.split("```")[1]
            if result.startswith("json"):
                result = result[4:]
        return json.loads(result)

    except json.JSONDecodeError:
        raise HTTPException(status_code=502, detail="Gemini returned unexpected response.")
    except GeminiConfigError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Gemini Vision error: {e}")
