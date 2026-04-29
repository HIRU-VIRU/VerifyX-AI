import asyncio

# Mocking the other layers for now as they might be implemented in Phase 2 or separately
async def run_silent_face(frames: list[bytes]) -> float:
    # Placeholder for minivision-ai/Silent-Face-Anti-Spoofing
    return 0.95

async def run_deepfake_hf(frames: list[bytes]) -> float:
    # Placeholder for prithivMLmods/deepfake-detector-model-v1
    return 0.90

async def gemini_analyze_frames(frames: list[bytes], mime: str = "image/jpeg") -> dict:
    from app.liveness.gemini_layer import LIVENESS_PROMPT
    from google.genai import types as genai_types
    from app.utils.gemini import generate_with_fallback
    import json

    parts = [genai_types.Part.from_bytes(data=f, mime_type=mime) for f in frames]
    text_part  = genai_types.Part.from_text(text=LIVENESS_PROMPT)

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


async def fused_liveness_check(frames: list[bytes], mime: str = "image/jpeg") -> dict:
    # Send all frames to Gemini 2.5 Flash
    gemini_result = await gemini_analyze_frames(frames, mime)
    gemini_pass   = gemini_result.get("is_real_face", False) and gemini_result.get("confidence", 0) >= 70

    silent_face_score = gemini_result.get("liveness_score", 0) / 100.0
    deepfake_score    = gemini_result.get("deepfake_authenticity_score", 0) / 100.0

    # Verification threshold check
    passed = (
        silent_face_score >= 0.85
        and deepfake_score >= 0.70
        and gemini_pass
    )

    return {
        "passed": passed,
        "scores": {
            "liveness":  silent_face_score,
            "authenticity":  deepfake_score,
            "confidence":       gemini_result.get("confidence", 0) / 100.0,
        },
        "breakdown": {
            "liveness_score": silent_face_score,
            "authenticity_score": deepfake_score,
            "confidence_score": gemini_result.get("confidence", 0) / 100.0
        },
        "flags":       gemini_result.get("flags", []),
        "explanation": gemini_result.get("explanation", ""),
    }
