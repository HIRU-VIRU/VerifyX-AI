// Native stub — snarkjs uses Node built-ins unavailable in Hermes.
// Metro picks zk.web.ts for web and this file for iOS/Android.

export interface ZKProof {
  proof: any;
  publicSignals: string[];
}

export interface ZKInput {
  dobYear: number;
  currentYear: number;
}

export async function generateAgeProof(_input: ZKInput): Promise<ZKProof> {
  throw new Error('ZK_NATIVE_UNSUPPORTED');
}

export async function verifyAgeProof(_proof: any, _publicSignals: string[]): Promise<boolean> {
  return false;
}

export function extractDOBFromVC(vcPayload: any): number | null {
  try {
    const claims = vcPayload.vc?.credentialSubject || {};
    const dob = claims.dob;
    if (!dob) return null;
    return new Date(dob).getFullYear();
  } catch {
    return null;
  }
}

export function getCurrentYear(): number {
  return new Date().getFullYear();
}
