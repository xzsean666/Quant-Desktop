import { AppError, ErrorCodes, type ErrorCode } from '@quant/shared';

export interface LicenseEntity {
  id: string;
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED' | 'SUSPENDED';
  expiresAt: Date;
  maxMachines: number;
}

export interface LicenseSignedPayload {
  iss: string;
  aud: string;
  jti: string;
  license_id: string;
  product: string;
  plan: string;
  machine_id: string;
  features: string[];
  iat: string;
  exp: string;
  kid: string;
}

export function isLicenseEligible(
  license: Pick<LicenseEntity, 'status' | 'expiresAt'>,
  now: Date
): { eligible: boolean; errorCode?: ErrorCode; message?: string } {
  if (license.status === 'REVOKED') {
    return {
      eligible: false,
      errorCode: ErrorCodes.LICENSE_REVOKED,
      message: 'License has been revoked',
    };
  }
  if (license.status === 'SUSPENDED') {
    return {
      eligible: false,
      errorCode: ErrorCodes.LICENSE_SUSPENDED,
      message: 'License is temporarily suspended',
    };
  }
  if (license.status !== 'ACTIVE') {
    return {
      eligible: false,
      errorCode: ErrorCodes.LICENSE_INACTIVE,
      message: `License status is ${license.status}`,
    };
  }
  if (license.expiresAt <= now) {
    return {
      eligible: false,
      errorCode: ErrorCodes.LICENSE_EXPIRED,
      message: 'License has expired',
    };
  }
  return { eligible: true };
}

export function assertLicenseEligible(
  license: Pick<LicenseEntity, 'status' | 'expiresAt'>,
  now: Date
): void {
  const check = isLicenseEligible(license, now);
  if (!check.eligible && check.errorCode) {
    throw new AppError(check.errorCode, check.message || 'License is not eligible');
  }
}

export function checkMachineLimit(
  currentMachineCount: number,
  maxMachines: number
): void {
  if (currentMachineCount >= maxMachines) {
    throw new AppError(
      ErrorCodes.MACHINE_LIMIT_REACHED,
      `Maximum machine limit of ${maxMachines} reached for this license`,
      { current_machines: currentMachineCount, max_machines: maxMachines }
    );
  }
}

export function checkFeatureEntitlement(
  featureCodes: string[],
  requiredFeature: string
): void {
  if (!featureCodes.includes(requiredFeature)) {
    throw new AppError(
      ErrorCodes.FEATURE_NOT_ENTITLED,
      `License does not have required feature entitlement: '${requiredFeature}'`,
      { required_feature: requiredFeature, available_features: featureCodes }
    );
  }
}

export function buildSignedPayload(params: {
  licenseId: string;
  productCode: string;
  planCode: string;
  machineId: string;
  features: string[];
  issuedAt: Date;
  expiresAt: Date;
  keyId: string;
}): LicenseSignedPayload {
  return {
    iss: 'quant-license-server',
    aud: 'quant-desktop',
    jti: `${params.licenseId}:${params.machineId}:${params.issuedAt.getTime()}`,
    license_id: params.licenseId,
    product: params.productCode,
    plan: params.planCode,
    machine_id: params.machineId,
    features: [...params.features].sort(),
    iat: params.issuedAt.toISOString(),
    exp: params.expiresAt.toISOString(),
    kid: params.keyId,
  };
}
