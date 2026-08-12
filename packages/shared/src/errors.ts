export const ErrorCodes = {
  // 400
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  BAD_REQUEST: 'BAD_REQUEST',

  // 401
  UNAUTHORIZED: 'UNAUTHORIZED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  INVALID_LICENSE_KEY: 'INVALID_LICENSE_KEY',
  SESSION_EXPIRED: 'SESSION_EXPIRED',

  // 403
  FORBIDDEN: 'FORBIDDEN',
  INSUFFICIENT_PERMISSIONS: 'INSUFFICIENT_PERMISSIONS',
  LICENSE_INACTIVE: 'LICENSE_INACTIVE',
  LICENSE_EXPIRED: 'LICENSE_EXPIRED',
  LICENSE_REVOKED: 'LICENSE_REVOKED',
  LICENSE_SUSPENDED: 'LICENSE_SUSPENDED',
  MACHINE_NOT_BOUND: 'MACHINE_NOT_BOUND',
  FEATURE_NOT_ENTITLED: 'FEATURE_NOT_ENTITLED',

  // 404
  NOT_FOUND: 'NOT_FOUND',
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  PRODUCT_NOT_FOUND: 'PRODUCT_NOT_FOUND',
  PLAN_NOT_FOUND: 'PLAN_NOT_FOUND',
  FEATURE_NOT_FOUND: 'FEATURE_NOT_FOUND',
  LICENSE_NOT_FOUND: 'LICENSE_NOT_FOUND',
  MACHINE_NOT_FOUND: 'MACHINE_NOT_FOUND',
  DATASET_NOT_FOUND: 'DATASET_NOT_FOUND',
  DATASET_VERSION_NOT_FOUND: 'DATASET_VERSION_NOT_FOUND',
  RELEASE_NOT_FOUND: 'RELEASE_NOT_FOUND',

  // 409
  CONFLICT: 'CONFLICT',
  MACHINE_LIMIT_REACHED: 'MACHINE_LIMIT_REACHED',
  DATASET_VERSION_NOT_PUBLISHED: 'DATASET_VERSION_NOT_PUBLISHED',
  IMMUTABLE_VERSION_VIOLATION: 'IMMUTABLE_VERSION_VIOLATION',

  // 429
  RATE_LIMITED: 'RATE_LIMITED',

  // Trading Desktop Error Codes
  INVALID_SESSION_MODE_TRANSITION: 'INVALID_SESSION_MODE_TRANSITION',
  ORDER_NOT_FOUND: 'ORDER_NOT_FOUND',
  CANNOT_CANCEL_ORDER: 'CANNOT_CANCEL_ORDER',
  CONNECTION_NOT_FOUND: 'CONNECTION_NOT_FOUND',
  CANNOT_DELETE_ACTIVE_CONNECTION: 'CANNOT_DELETE_ACTIVE_CONNECTION',
  GATEWAY_NOT_CONNECTED: 'GATEWAY_NOT_CONNECTED',
  NO_ACTIVE_GATEWAY: 'NO_ACTIVE_GATEWAY',
  CONFIRMATION_REQUIRED: 'CONFIRMATION_REQUIRED',
  INVALID_CONFIRMATION: 'INVALID_CONFIRMATION',
  INVALID_FORM_DATA: 'INVALID_FORM_DATA',

  // 500 & 503
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  STORAGE_UNAVAILABLE: 'STORAGE_UNAVAILABLE',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
} as const;

export type ErrorCode = typeof ErrorCodes[keyof typeof ErrorCodes];

export const ErrorCodeToStatusMap: Record<ErrorCode, number> = {
  [ErrorCodes.VALIDATION_ERROR]: 400,
  [ErrorCodes.BAD_REQUEST]: 400,

  [ErrorCodes.UNAUTHORIZED]: 401,
  [ErrorCodes.INVALID_CREDENTIALS]: 401,
  [ErrorCodes.INVALID_LICENSE_KEY]: 401,
  [ErrorCodes.SESSION_EXPIRED]: 401,

  [ErrorCodes.FORBIDDEN]: 403,
  [ErrorCodes.INSUFFICIENT_PERMISSIONS]: 403,
  [ErrorCodes.LICENSE_INACTIVE]: 403,
  [ErrorCodes.LICENSE_EXPIRED]: 403,
  [ErrorCodes.LICENSE_REVOKED]: 403,
  [ErrorCodes.LICENSE_SUSPENDED]: 403,
  [ErrorCodes.MACHINE_NOT_BOUND]: 403,
  [ErrorCodes.FEATURE_NOT_ENTITLED]: 403,

  [ErrorCodes.NOT_FOUND]: 404,
  [ErrorCodes.USER_NOT_FOUND]: 404,
  [ErrorCodes.PRODUCT_NOT_FOUND]: 404,
  [ErrorCodes.PLAN_NOT_FOUND]: 404,
  [ErrorCodes.FEATURE_NOT_FOUND]: 404,
  [ErrorCodes.LICENSE_NOT_FOUND]: 404,
  [ErrorCodes.MACHINE_NOT_FOUND]: 404,
  [ErrorCodes.DATASET_NOT_FOUND]: 404,
  [ErrorCodes.DATASET_VERSION_NOT_FOUND]: 404,
  [ErrorCodes.RELEASE_NOT_FOUND]: 404,

  [ErrorCodes.CONFLICT]: 409,
  [ErrorCodes.MACHINE_LIMIT_REACHED]: 409,
  [ErrorCodes.DATASET_VERSION_NOT_PUBLISHED]: 409,
  [ErrorCodes.IMMUTABLE_VERSION_VIOLATION]: 409,

  [ErrorCodes.RATE_LIMITED]: 429,

  [ErrorCodes.INVALID_SESSION_MODE_TRANSITION]: 409,
  [ErrorCodes.ORDER_NOT_FOUND]: 404,
  [ErrorCodes.CANNOT_CANCEL_ORDER]: 400,
  [ErrorCodes.CONNECTION_NOT_FOUND]: 404,
  [ErrorCodes.CANNOT_DELETE_ACTIVE_CONNECTION]: 400,
  [ErrorCodes.GATEWAY_NOT_CONNECTED]: 400,
  [ErrorCodes.NO_ACTIVE_GATEWAY]: 400,
  [ErrorCodes.CONFIRMATION_REQUIRED]: 400,
  [ErrorCodes.INVALID_CONFIRMATION]: 400,
  [ErrorCodes.INVALID_FORM_DATA]: 400,

  [ErrorCodes.INTERNAL_ERROR]: 500,
  [ErrorCodes.STORAGE_UNAVAILABLE]: 503,
  [ErrorCodes.SERVICE_UNAVAILABLE]: 503,
};

export interface ApiErrorResponsePayload {
  error: {
    code: string;
    message: string;
    request_id: string;
    details?: Record<string, unknown> | undefined;
  };
}

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown> | undefined;

  constructor(
    code: ErrorCode,
    message: string,
    details?: Record<string, unknown>,
    statusCode?: number
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode ?? ErrorCodeToStatusMap[code] ?? 500;
    this.details = details;
  }

  public toResponseJSON(requestId: string): ApiErrorResponsePayload {
    return {
      error: {
        code: this.code,
        message: this.message,
        request_id: requestId,
        ...(this.details && Object.keys(this.details).length > 0
          ? { details: this.details }
          : {}),
      },
    };
  }
}
