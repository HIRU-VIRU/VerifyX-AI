from functools import lru_cache
from google import genai
import os


GEMINI_PRO_MODEL   = os.getenv("GEMINI_PRO_MODEL",   "gemini-2.5-flash")
GEMINI_FLASH_MODEL = os.getenv("GEMINI_FLASH_MODEL",  "gemini-2.0-flash")


class GeminiConfigError(RuntimeError):
    pass


@lru_cache(maxsize=1)
def get_gemini_client() -> genai.Client:
    api_key = os.getenv("GEMINI_API_KEY", "")
    if not api_key:
        raise GeminiConfigError("GEMINI_API_KEY not set in .env")
    return genai.Client(api_key=api_key)


def _is_rate_limit(exc: Exception) -> bool:
    msg = str(exc).upper()
    return any(x in msg for x in ("429", "RESOURCE_EXHAUSTED", "QUOTA_EXCEEDED", "RATE_LIMIT"))


def _is_not_found(exc: Exception) -> bool:
    msg = str(exc).upper()
    return "404" in msg or "NOT_FOUND" in msg


async def generate_with_fallback(contents, config=None):
    """Call Pro first; auto-fall back to Flash on rate limits."""
    client = get_gemini_client()
    for model in (GEMINI_PRO_MODEL, GEMINI_FLASH_MODEL):
        try:
            return await client.aio.models.generate_content(
                model=model,
                contents=contents,
                config=config,
            )
        except Exception as exc:
            if model == GEMINI_PRO_MODEL and (_is_rate_limit(exc) or _is_not_found(exc)):
                continue
            raise
    raise RuntimeError("Both Gemini Pro and Flash failed")
