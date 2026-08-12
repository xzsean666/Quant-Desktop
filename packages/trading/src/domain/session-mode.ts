import { AppError, ErrorCodes } from '@quant/shared';
import { SessionMode, ConnectionState, StrategyStatus } from './contracts';

export interface ActiveSessionContext {
  connectionState: ConnectionState;
  activeStrategies: Array<{ strategy_id: string; status: StrategyStatus }>;
}

export class SessionModeManager {
  private currentMode: SessionMode = 'DEMO';

  public getMode(): SessionMode {
    return this.currentMode;
  }

  public canSwitchTo(targetMode: SessionMode, context: ActiveSessionContext): { allowed: boolean; reason?: string } {
    if (this.currentMode === targetMode) {
      return { allowed: true };
    }

    // Rule: Cannot switch if connection is active or in progress
    if (
      context.connectionState === 'CONNECTED' ||
      context.connectionState === 'TESTING' ||
      context.connectionState === 'DEGRADED' ||
      context.connectionState === 'DISCONNECTING'
    ) {
      return {
        allowed: false,
        reason: `Cannot switch mode while connection is in '${context.connectionState}' state. Please disconnect first.`,
      };
    }

    // Rule: Cannot switch if any strategy is running or starting
    const runningStrategies = context.activeStrategies.filter(
      (s) => s.status === 'RUNNING' || s.status === 'STARTING' || s.status === 'PAUSED',
    );
    if (runningStrategies.length > 0) {
      return {
        allowed: false,
        reason: `Cannot switch mode while ${runningStrategies.length} strategy(ies) are active. Please stop all strategies first.`,
      };
    }

    return { allowed: true };
  }

  public switchMode(targetMode: SessionMode, context: ActiveSessionContext): SessionMode {
    const check = this.canSwitchTo(targetMode, context);
    if (!check.allowed) {
      throw new AppError(
        ErrorCodes.INVALID_SESSION_MODE_TRANSITION,
        check.reason ?? `Cannot transition from ${this.currentMode} to ${targetMode}`,
        undefined,
        409,
      );
    }
    this.currentMode = targetMode;
    return this.currentMode;
  }
}
