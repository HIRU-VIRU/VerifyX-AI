from fastapi import APIRouter, UploadFile, File, Request
from fastapi.responses import JSONResponse
from .pipeline import fused_liveness_check
import typing

router = APIRouter(prefix="/liveness", tags=["Liveness"])

@router.post("/analyze")
async def analyze_liveness(request: Request):
    form = await request.form()
    frames = []
    
    # Extract frames from the form data
    for key, value in form.items():
        if key.startswith("frame_"):
            upload = value if isinstance(value, UploadFile) else None
            if upload is None and hasattr(value, "filename"):
                upload = value
            if upload is not None:
                frames.append(await upload.read())
            
    if not frames:
        return JSONResponse(status_code=400, content={"detail": "No frames provided."})

    try:
        result = await fused_liveness_check(frames)
        return result
    except Exception as e:
        import traceback
        traceback.print_exc()
        return JSONResponse(status_code=500, content={"detail": str(e)})
