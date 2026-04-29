import time
import uuid
from typing import Any, Dict, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter(prefix="/verify-session", tags=["VerifySession"])

# In-memory session store. Hackathon-grade — single process, lost on restart.
SESSIONS: Dict[str, Dict[str, Any]] = {}
TTL_SECONDS = 600


def _gc():
    now = time.time()
    expired = [k for k, v in SESSIONS.items() if v["created_at"] + TTL_SECONDS < now]
    for k in expired:
        SESSIONS.pop(k, None)


class CreateRequest(BaseModel):
    verifier: str = "cryptox"
    require: str = "age>=18"


class CreateResponse(BaseModel):
    sessionId: str


class SubmitRequest(BaseModel):
    sessionId: str
    proof: Any
    publicSignals: Any
    vc: Optional[str] = None


class RejectRequest(BaseModel):
    sessionId: str
    reason: str
    code: str  # "underage" | "no_credential" | "user_cancelled" | "error"


@router.post("/create", response_model=CreateResponse)
def create_session(req: CreateRequest):
    _gc()
    sid = uuid.uuid4().hex[:16]
    SESSIONS[sid] = {
        "created_at": time.time(),
        "verifier": req.verifier,
        "require": req.require,
        "status": "pending",
        "result": None,
    }
    return CreateResponse(sessionId=sid)


@router.post("/submit")
def submit_proof(req: SubmitRequest):
    _gc()
    sess = SESSIONS.get(req.sessionId)
    if not sess:
        raise HTTPException(status_code=404, detail="session not found or expired")

    # Hackathon shortcut: validate proof shape, trust the structure.
    # Real impl would call snarkjs verify with verification_key.json.
    if not isinstance(req.proof, dict) or not isinstance(req.publicSignals, list):
        sess["status"] = "failed"
        sess["result"] = {"reason": "malformed proof"}
        return {"ok": False, "reason": "malformed proof"}

    # publicSignals[0] should be 1 if circuit asserted age>=18
    passed = bool(req.publicSignals) and str(req.publicSignals[0]) == "1"
    sess["status"] = "verified" if passed else "failed"
    sess["result"] = {
        "passed": passed,
        "publicSignals": req.publicSignals,
        "submitted_at": time.time(),
    }
    return {"ok": True, "passed": passed}


GENERIC_REASONS = {
    "underage": "User does not meet the age threshold.",
    "no_credential": "User has no eligible credential in their wallet.",
    "user_cancelled": "User cancelled the verification request.",
    "error": "Verification could not be completed.",
}


@router.post("/reject")
def reject_session(req: RejectRequest):
    _gc()
    sess = SESSIONS.get(req.sessionId)
    if not sess:
        raise HTTPException(status_code=404, detail="session not found or expired")
    sess["status"] = "failed"
    # Strip any leaky details from the user-supplied reason (e.g. "Computed age 6 < 18").
    # The verifier must learn ZERO PII — only the rejection category.
    sess["result"] = {
        "passed": False,
        "code": req.code,
        "reason": GENERIC_REASONS.get(req.code, "Verification rejected."),
        "submitted_at": time.time(),
    }
    return {"ok": True}


@router.get("/{session_id}/status")
def status(session_id: str):
    _gc()
    sess = SESSIONS.get(session_id)
    if not sess:
        raise HTTPException(status_code=404, detail="session not found")
    return {
        "sessionId": session_id,
        "status": sess["status"],
        "result": sess["result"],
    }
