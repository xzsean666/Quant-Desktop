import crypto from 'node:crypto';
import type { LicenseSignedPayload } from './domain';

export interface KeyPairResult {
  privateKeyPem: string;
  publicKeyPem: string;
}

export function generateEd25519KeyPair(): KeyPairResult {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519', {
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  });
  return {
    privateKeyPem: privateKey,
    publicKeyPem: publicKey,
  };
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64url');
}

function base64UrlDecode(input: string): Buffer {
  return Buffer.from(input, 'base64url');
}

export function signLicensePayload(
  payload: LicenseSignedPayload,
  privateKeyPem: string,
  keyId: string
): string {
  const header = {
    alg: 'EdDSA',
    typ: 'JWT',
    kid: keyId,
  };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${encodedHeader}.${encodedPayload}`;

  const privateKey = crypto.createPrivateKey(privateKeyPem);
  const signature = crypto.sign(null, Buffer.from(signingInput, 'utf8'), privateKey);
  const encodedSignature = base64UrlEncode(signature);

  return `${signingInput}.${encodedSignature}`;
}

export interface VerifyResult {
  valid: boolean;
  payload?: LicenseSignedPayload;
  error?: string;
}

export function verifySignedLicense(
  jwsToken: string,
  publicKeyPem: string,
  options: {
    expectedAud?: string;
    expectedIss?: string;
    now?: Date;
  } = {}
): VerifyResult {
  try {
    const parts = jwsToken.split('.');
    if (parts.length !== 3) {
      return { valid: false, error: 'Malformed JWS token: expected 3 parts' };
    }

    const [encodedHeader, encodedPayload, encodedSignature] = parts;
    const header = JSON.parse(base64UrlDecode(encodedHeader).toString('utf8'));

    // Enforce EdDSA algorithm only (no alg downgrade!)
    if (header.alg !== 'EdDSA') {
      return { valid: false, error: `Invalid algorithm '${header.alg}', only EdDSA is accepted` };
    }

    const signingInput = `${encodedHeader}.${encodedPayload}`;
    const signature = base64UrlDecode(encodedSignature);
    const publicKey = crypto.createPublicKey(publicKeyPem);

    const isVerified = crypto.verify(
      null,
      Buffer.from(signingInput, 'utf8'),
      publicKey,
      signature
    );

    if (!isVerified) {
      return { valid: false, error: 'Signature verification failed' };
    }

    const payload = JSON.parse(base64UrlDecode(encodedPayload).toString('utf8')) as LicenseSignedPayload;

    if (options.expectedIss && payload.iss !== options.expectedIss) {
      return { valid: false, error: `Issuer mismatch: expected '${options.expectedIss}', got '${payload.iss}'` };
    }

    if (options.expectedAud && payload.aud !== options.expectedAud) {
      return { valid: false, error: `Audience mismatch: expected '${options.expectedAud}', got '${payload.aud}'` };
    }

    if (options.now) {
      const expDate = new Date(payload.exp);
      if (expDate <= options.now) {
        return { valid: false, error: 'Signed license payload has expired' };
      }
    }

    return { valid: true, payload };
  } catch (err) {
    return { valid: false, error: (err as Error).message };
  }
}
