import { describe, it, expect } from 'vitest';
import { SHARED_VERSION } from '@quant/shared';

describe('Bootstrap Smoke Test', () => {
  it('loads shared module correctly', () => {
    expect(SHARED_VERSION).toBe('1.0.0');
  });
});
