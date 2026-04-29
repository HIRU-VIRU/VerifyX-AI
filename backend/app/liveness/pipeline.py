import asyncio

# Mocking the other layers for now as they might be implemented in Phase 2 or separately
async def run_silent_face(frames: list[bytes]) -> float:
    # Placeholder for minivision-ai/Silent-Face-Anti-Spoofing
    return 0.95

async def run_deepfake_hf(frames: list[bytes]) -> float:
    # Placeholder for prithivMLmods/deepfake-detector-model-v1
    return 0.90

async def gemini_analyze_frame(frame: bytes, mime: str = "image/jpeg") -> dict:
    from app.liveness.gemini_layer import LIVENESS_PROMPT
    from google.genai import types as genai_types
    from app.utils.gemini import generate_with_fallback
    import json

    image_part = genai_types.Part.from_bytes(data=frame, mime_type=mime)
    text_part  = genai_types.Part.from_text(text=LIVENESS_PROMPT)

    response = await generate_with_fallback(
        contents=[genai_types.Content(role="user", parts=[image_part, text_part])],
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
    # Existing: silent_face score, deepfake_hf score
    silent_face_score = await run_silent_face(frames)
    deepfake_score    = await run_deepfake_hf(frames)

    # Gemini: analyze middle frame only (save quota)
    gemini_result = await gemini_analyze_frame(frames[len(frames) // 2], mime)
    gemini_pass   = gemini_result.get("is_real_face", False) and gemini_result.get("confidence", 0) >= 70

    # All three must agree
    passed = (
        silent_face_score > 0.85
        and deepfake_score > 0.70
        and gemini_pass
    )

    return {
        "passed": passed,
        "scores": {
            "silent_face":  silent_face_score,
            "deepfake_hf":  deepfake_score,
            "gemini":        gemini_result.get("confidence", 0) / 100,
        },
        "breakdown": {
            "silent_face_real": silent_face_score,
            "deepfake_hf_real": deepfake_score,
            "gemini_real": gemini_result.get("confidence", 0) / 100
        },
        "gemini_flags":       gemini_result.get("flags", []),
        "gemini_explanation": gemini_result.get("explanation", ""),
    }
