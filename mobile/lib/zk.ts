import snarkjs from 'snarkjs';

export interface ZKProof {
  proof: any;
  publicSignals: string[];
}

export interface ZKInput {
  dobYear: number;
  currentYear: number;
}

export async function generateAgeProof(input: ZKInput): Promise<ZKProof> {
  try {
    const wasmPath = require('../assets/age_gte_18.wasm');
    const zkeyPath = require('../assets/age_gte_18.zkey');

    const { proof, publicSignals } = await snarkjs.groth16.fullProve(
      {
        dob_year: input.dobYear,
        current_year: input.currentYear,
      },
      wasmPath,
      zkeyPath
    );

    return { proof, publicSignals };
  } catch (error) {
    console.error('Error generating ZK proof:', error);
    throw error;
  }
}

export async function verifyAgeProof(proof: any, publicSignals: string[]): Promise<boolean> {
  try {
    const vkeyPath = require('../assets/verification_key.json');
    
    const res = await snarkjs.groth16.verify(vkeyPath, publicSignals, proof);
    return res;
  } catch (error) {
    console.error('Error verifying ZK proof:', error);
    return false;
  }
}

export function extractDOBFromVC(vcPayload: any): number | null {
  try {
    const claims = vcPayload.vc?.credentialSubject || {};
    const dob = claims.dob;
    
    if (!dob) return null;
    
    const dobDate = new Date(dob);
    return dobDate.getFullYear();
  } catch (error) {
    console.error('Error extracting DOB from VC:', error);
    return null;
  }
}

export function getCurrentYear(): number {
  return new Date().getFullYear();
}
