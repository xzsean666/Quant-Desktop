import { AppError, ErrorCodes } from '@quant/shared';

export type CriticalActionType =
  | 'ENABLE_LIVE_CONNECTION'
  | 'START_LIVE_STRATEGY'
  | 'DELETE_SECRET'
  | 'DISCONNECT_LIVE';

export interface ActionConfirmationPayload {
  actionType: CriticalActionType;
  targetId: string;
  expectedConfirmationText: string;
  providedConfirmationText: string;
}

export class ActionConfirmationGuard {
  public static verifyConfirmation(payload: ActionConfirmationPayload): boolean {
    if (!payload.providedConfirmationText || payload.providedConfirmationText.trim() === '') {
      throw new AppError(
        ErrorCodes.CONFIRMATION_REQUIRED,
        `Explicit user confirmation required for dangerous action '${payload.actionType}'`,
        undefined,
        400,
      );
    }

    if (payload.providedConfirmationText.trim() !== payload.expectedConfirmationText.trim()) {
      throw new AppError(
        ErrorCodes.INVALID_CONFIRMATION,
        `Confirmation mismatch. Expected '${payload.expectedConfirmationText}' but received '${payload.providedConfirmationText}'`,
        undefined,
        400,
      );
    }

    return true;
  }
}
