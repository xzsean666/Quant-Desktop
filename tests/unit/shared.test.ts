import { describe, it, expect } from 'vitest';
import {
  ErrorCodes,
  ErrorCodeToStatusMap,
  AppError,
  generateId,
  generateRequestId,
  FixedClock,
  SystemClock,
  ActivateLicenseRequestSchema,
  CreateProductRequestSchema,
  CreateDatasetVersionRequestSchema,
} from '@quant/shared';

describe('Shared Package Tests', () => {
  describe('Error Model & Status Mapping', () => {
    it('maps all error codes to appropriate HTTP status codes', () => {
      expect(ErrorCodeToStatusMap[ErrorCodes.VALIDATION_ERROR]).toBe(400);
      expect(ErrorCodeToStatusMap[ErrorCodes.INVALID_LICENSE_KEY]).toBe(401);
      expect(ErrorCodeToStatusMap[ErrorCodes.UNAUTHORIZED]).toBe(401);
      expect(ErrorCodeToStatusMap[ErrorCodes.LICENSE_INACTIVE]).toBe(403);
      expect(ErrorCodeToStatusMap[ErrorCodes.LICENSE_EXPIRED]).toBe(403);
      expect(ErrorCodeToStatusMap[ErrorCodes.LICENSE_REVOKED]).toBe(403);
      expect(ErrorCodeToStatusMap[ErrorCodes.FEATURE_NOT_ENTITLED]).toBe(403);
      expect(ErrorCodeToStatusMap[ErrorCodes.NOT_FOUND]).toBe(404);
      expect(ErrorCodeToStatusMap[ErrorCodes.MACHINE_LIMIT_REACHED]).toBe(409);
      expect(ErrorCodeToStatusMap[ErrorCodes.RATE_LIMITED]).toBe(429);
      expect(ErrorCodeToStatusMap[ErrorCodes.INTERNAL_ERROR]).toBe(500);
      expect(ErrorCodeToStatusMap[ErrorCodes.STORAGE_UNAVAILABLE]).toBe(503);
    });

    it('creates AppError and formats standard JSON error response', () => {
      const err = new AppError(
        ErrorCodes.INVALID_LICENSE_KEY,
        'The provided license key is not valid',
        { hint: 'Check key formatting' }
      );

      expect(err.statusCode).toBe(401);
      const json = err.toResponseJSON('req_test_123');
      expect(json).toEqual({
        error: {
          code: 'INVALID_LICENSE_KEY',
          message: 'The provided license key is not valid',
          request_id: 'req_test_123',
          details: { hint: 'Check key formatting' },
        },
      });
    });
  });

  describe('ID & RequestId Generation', () => {
    it('generates prefixed IDs with random components', () => {
      const licId = generateId('LIC');
      const macId = generateId('MAC');
      expect(licId.startsWith('LIC_')).toBe(true);
      expect(macId.startsWith('MAC_')).toBe(true);
      expect(licId).not.toEqual(generateId('LIC'));
    });

    it('generates unique request IDs', () => {
      const reqId1 = generateRequestId();
      const reqId2 = generateRequestId();
      expect(reqId1.startsWith('req_')).toBe(true);
      expect(reqId1).not.toEqual(reqId2);
    });
  });

  describe('Clock Utilities', () => {
    it('provides fixed and advanced time with FixedClock', () => {
      const fixed = new FixedClock('2026-08-11T12:00:00.000Z');
      expect(fixed.nowIso()).toBe('2026-08-11T12:00:00.000Z');

      fixed.advanceSeconds(60);
      expect(fixed.nowIso()).toBe('2026-08-11T12:01:00.000Z');
    });

    it('provides system time with SystemClock', () => {
      const sys = new SystemClock();
      expect(sys.now() instanceof Date).toBe(true);
    });
  });

  describe('Schema Validation & Strict Unknown Fields', () => {
    it('rejects unknown fields in ActivateLicenseRequestSchema', () => {
      const valid = {
        license_key: 'QT-PRO-1234',
        machine_fingerprint: 'fp-xyz',
        machine_name: 'Trading Rig',
        platform: 'linux',
        app_version: '1.0.0',
      };
      expect(ActivateLicenseRequestSchema.safeParse(valid).success).toBe(true);

      const invalidWithExtra = {
        ...valid,
        malicious_field: 'should_fail',
      };
      const result = ActivateLicenseRequestSchema.safeParse(invalidWithExtra);
      expect(result.success).toBe(false);
    });

    it('validates product codes format', () => {
      expect(CreateProductRequestSchema.safeParse({ code: 'QUANT_DESKTOP', name: 'Desktop App' }).success).toBe(true);
      expect(CreateProductRequestSchema.safeParse({ code: 'invalid-lowercase', name: 'Desktop App' }).success).toBe(false);
    });

    it('validates SHA256 checksums in DatasetVersion', () => {
      const valid = {
        version: 'v1.0.0',
        storage_key: 'datasets/btc_1m.parquet',
        size_bytes: 1024000,
        checksum_sha256: 'a'.repeat(64),
        start_time: '2026-01-01T00:00:00.000Z',
        end_time: '2026-06-01T00:00:00.000Z',
      };
      expect(CreateDatasetVersionRequestSchema.safeParse(valid).success).toBe(true);

      const invalidChecksum = {
        ...valid,
        checksum_sha256: 'invalid_sha',
      };
      expect(CreateDatasetVersionRequestSchema.safeParse(invalidChecksum).success).toBe(false);
    });
  });
});
