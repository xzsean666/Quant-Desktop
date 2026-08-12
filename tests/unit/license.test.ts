import { describe, it, expect } from 'vitest';
import {
  generateRandomLicenseKey,
  hashLicenseKey,
  verifyLicenseKey,
  hashMachineFingerprint,
  isLicenseEligible,
  checkMachineLimit,
  checkFeatureEntitlement,
  buildSignedPayload,
  generateEd25519KeyPair,
  signLicensePayload,
  verifySignedLicense,
} from '@quant/license';
import { AppError } from '@quant/shared';

describe('License Domain & Security Tests', () => {
  const PEPPER = 'pepper-secret-key-32-chars-long!!';
  const MACHINE_SECRET = 'machine-secret-key-32-chars-long';

  describe('Key Generation & Hashing', () => {
    it('generates well-formatted keys with prefix', () => {
      const { rawKey, prefix } = generateRandomLicenseKey('QT-PRO');
      expect(prefix).toBe('QTPRO');
      expect(rawKey.startsWith('QTPRO-')).toBe(true);
      expect(rawKey.split('-').length).toBe(5);
    });

    it('hashes keys and verifies constant-time match', () => {
      const { rawKey } = generateRandomLicenseKey('QT');
      const hash = hashLicenseKey(rawKey, PEPPER);
      expect(hash.length).toBe(64); // SHA-256 hex string

      expect(verifyLicenseKey(rawKey, hash, PEPPER)).toBe(true);
      expect(verifyLicenseKey(rawKey.toLowerCase(), hash, PEPPER)).toBe(true);
      expect(verifyLicenseKey('QT-DIFFERENT-KEY-1234', hash, PEPPER)).toBe(false);
    });

    it('hashes machine fingerprints stably', () => {
      const fp1 = 'machine-hw-uuid-12345';
      const hash1 = hashMachineFingerprint(fp1, MACHINE_SECRET);
      const hash2 = hashMachineFingerprint(fp1, MACHINE_SECRET);
      expect(hash1).toBe(hash2);
    });
  });

  describe('Domain Rules', () => {
    const now = new Date('2026-08-11T12:00:00.000Z');

    it('checks license eligibility against expiration and status', () => {
      expect(
        isLicenseEligible({ status: 'ACTIVE', expiresAt: new Date('2027-01-01') }, now).eligible
      ).toBe(true);

      expect(
        isLicenseEligible({ status: 'ACTIVE', expiresAt: new Date('2025-01-01') }, now).eligible
      ).toBe(false);

      expect(
        isLicenseEligible({ status: 'REVOKED', expiresAt: new Date('2027-01-01') }, now).eligible
      ).toBe(false);

      expect(
        isLicenseEligible({ status: 'SUSPENDED', expiresAt: new Date('2027-01-01') }, now).eligible
      ).toBe(false);
    });

    it('enforces machine limits', () => {
      expect(() => checkMachineLimit(0, 1)).not.toThrow();
      expect(() => checkMachineLimit(1, 1)).toThrow(AppError);
    });

    it('enforces feature entitlements', () => {
      const features = ['FEATURE_BACKTEST', 'FEATURE_DATA_DOWNLOAD'];
      expect(() => checkFeatureEntitlement(features, 'FEATURE_BACKTEST')).not.toThrow();
      expect(() => checkFeatureEntitlement(features, 'FEATURE_LIVE_TRADING')).toThrow(AppError);
    });
  });

  describe('Ed25519 JWS Signing & Verification', () => {
    const keyPair = generateEd25519KeyPair();
    const now = new Date('2026-08-11T12:00:00.000Z');
    const exp = new Date('2027-08-11T12:00:00.000Z');

    it('signs and successfully verifies valid JWS token', () => {
      const payload = buildSignedPayload({
        licenseId: 'LIC_001',
        productCode: 'QUANT_DESKTOP',
        planCode: 'PRO',
        machineId: 'MAC_001',
        features: ['FEATURE_BACKTEST', 'FEATURE_DATA_DOWNLOAD'],
        issuedAt: now,
        expiresAt: exp,
        keyId: 'key-2026-01',
      });

      const token = signLicensePayload(payload, keyPair.privateKeyPem, 'key-2026-01');
      expect(typeof token).toBe('string');
      expect(token.split('.').length).toBe(3);

      const verification = verifySignedLicense(token, keyPair.publicKeyPem, {
        expectedAud: 'quant-desktop',
        expectedIss: 'quant-license-server',
        now,
      });

      expect(verification.valid).toBe(true);
      expect(verification.payload?.product).toBe('QUANT_DESKTOP');
      expect(verification.payload?.plan).toBe('PRO');
      expect(verification.payload?.features).toEqual(['FEATURE_BACKTEST', 'FEATURE_DATA_DOWNLOAD']);
    });

    it('fails on tampered signature or mismatched audience', () => {
      const payload = buildSignedPayload({
        licenseId: 'LIC_001',
        productCode: 'QUANT_DESKTOP',
        planCode: 'PRO',
        machineId: 'MAC_001',
        features: ['FEATURE_BACKTEST'],
        issuedAt: now,
        expiresAt: exp,
        keyId: 'key-2026-01',
      });

      const token = signLicensePayload(payload, keyPair.privateKeyPem, 'key-2026-01');
      const tamperedToken = token.slice(0, -4) + 'AAAA';

      const tamperedCheck = verifySignedLicense(tamperedToken, keyPair.publicKeyPem);
      expect(tamperedCheck.valid).toBe(false);

      const wrongAudCheck = verifySignedLicense(token, keyPair.publicKeyPem, {
        expectedAud: 'wrong-audience',
      });
      expect(wrongAudCheck.valid).toBe(false);
    });
  });
});
