import base58
import jwt
import uuid
import time
from datetime import date
from typing import Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, field_validator
from cryptography.hazmat.primitives.asymmetric import ed25519
from cryptography.hazmat.primitives import serialization

router = APIRouter(prefix="", tags=["Issuer"])

PRIVATE_KEY = ed25519.Ed25519PrivateKey.generate()
PUBLIC_KEY = PRIVATE_KEY.public_key()

raw_pub_bytes = PUBLIC_KEY.public_bytes(
    encoding=serialization.Encoding.Raw,
    format=serialization.PublicFormat.Raw,
)
multicodec_pub_key = b"\xed\x01" + raw_pub_bytes
ISSUER_DID_KEY = f"did:key:z{base58.b58encode(multicodec_pub_key).decode('utf-8')}"

PRIVATE_KEY_PEM = PRIVATE_KEY.private_bytes(
    encoding=serialization.Encoding.PEM,
    format=serialization.PrivateFormat.PKCS8,
    encryption_algorithm=serialization.NoEncryption(),
)


class IssuanceRequest(BaseModel):
    user_did: str = "did:key:zMockUserKey12345"
    name: str = "VerifyX User"
    dob: Optional[str] = None  # YYYY-MM-DD preferred
    birth_year: Optional[int] = None  # back-compat fallback

    @field_validator("dob")
    @classmethod
    def _check_dob(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        try:
            date.fromisoformat(v)
        except ValueError:
            raise ValueError("dob must be YYYY-MM-DD")
        return v


@router.post("/issue-vc")
async def issue_verifiable_credential(req: IssuanceRequest):
    if not req.dob and not req.birth_year:
        raise HTTPException(status_code=400, detail="dob or birth_year required")

    if req.dob:
        dob_iso = req.dob
        birth_year = date.fromisoformat(req.dob).year
    else:
        birth_year = int(req.birth_year)  # type: ignore[arg-type]
        dob_iso = f"{birth_year}-01-01"

    now = int(time.time())
    vc_payload = {
        "iss": ISSUER_DID_KEY,
        "sub": req.user_did,
        "jti": f"urn:uuid:{uuid.uuid4()}",
        "iat": now,
        "nbf": now,
        "exp": now + 31536000,
        "vc": {
            "@context": ["https://www.w3.org/2018/credentials/v1"],
            "type": ["VerifiableCredential", "AgeCredential"],
            "credentialSubject": {
                "id": req.user_did,
                "name": req.name,
                "birth_year": birth_year,
                "dob": dob_iso,
            },
        },
    }
    headers = {
        "alg": "EdDSA",
        "typ": "JWT",
        "kid": f"{ISSUER_DID_KEY}#{ISSUER_DID_KEY.split(':')[-1]}",
    }
    try:
        signed_jwt = jwt.encode(
            payload=vc_payload,
            key=PRIVATE_KEY_PEM,
            algorithm="EdDSA",
            headers=headers,
        )
        return {
            "status": "success",
            "issuer_did": ISSUER_DID_KEY,
            "credential": signed_jwt,
            "decoded_payload": vc_payload,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to sign VC: {str(e)}")


@router.get("/issuer/info")
def issuer_info():
    return {"status": "ok", "did": ISSUER_DID_KEY}
