import { AppError, ErrorCodes } from '@quant/shared';
import { ConnectionEntity, createDefaultSubchannels } from '../domain/connection';
import { SessionMode, ConnectionState } from '../domain/contracts';
import { SecretVaultPort } from '../ports/secret-vault.port';

export interface CreateConnectionInput {
  name: string;
  gateway_id: string;
  mode: SessionMode;
  config?: Record<string, unknown>;
  secrets?: Record<string, string>;
}

export class ConnectionManager {
  private connections = new Map<string, ConnectionEntity>();
  private secretVault: SecretVaultPort;
  private idCounter = 1;

  constructor(secretVault: SecretVaultPort) {
    this.secretVault = secretVault;
  }

  public async createConnection(input: CreateConnectionInput): Promise<ConnectionEntity> {
    const id = `conn_${this.idCounter++}`;
    const nowUtc = new Date().toISOString();

    const secretKeys: string[] = [];
    if (input.secrets) {
      for (const [k, v] of Object.entries(input.secrets)) {
        if (v) {
          const vaultKey = `${id}_${k}`;
          await this.secretVault.setSecret(vaultKey, v);
          secretKeys.push(k);
        }
      }
    }

    const conn: ConnectionEntity = {
      id,
      name: input.name,
      gateway_id: input.gateway_id,
      mode: input.mode,
      status: 'DRAFT',
      is_active: false,
      config: input.config ?? {},
      secret_keys: secretKeys,
      subchannels: createDefaultSubchannels(nowUtc),
      created_at: nowUtc,
      updated_at: nowUtc,
    };

    this.connections.set(id, conn);
    return conn;
  }

  public getConnection(id: string): ConnectionEntity | undefined {
    return this.connections.get(id);
  }

  public listConnections(): ConnectionEntity[] {
    return Array.from(this.connections.values());
  }

  public getActiveConnection(): ConnectionEntity | undefined {
    for (const conn of this.connections.values()) {
      if (conn.is_active) return conn;
    }
    return undefined;
  }

  /**
   * Enforces MVP constraint: exactly ONE active connection per desktop client.
   */
  public async setActiveConnection(id: string): Promise<ConnectionEntity> {
    const target = this.connections.get(id);
    if (!target) {
      throw new AppError(ErrorCodes.CONNECTION_NOT_FOUND, `Connection '${id}' not found`, undefined, 404);
    }

    const nowUtc = new Date().toISOString();

    // Deactivate any currently active connection
    for (const conn of this.connections.values()) {
      if (conn.id !== id && conn.is_active) {
        conn.is_active = false;
        conn.status = 'DISCONNECTED';
        conn.updated_at = nowUtc;
        conn.subchannels = createDefaultSubchannels(nowUtc);
      }
    }

    target.is_active = true;
    target.updated_at = nowUtc;
    return target;
  }

  public updateConnectionStatus(id: string, status: ConnectionState): ConnectionEntity {
    const target = this.connections.get(id);
    if (!target) {
      throw new AppError(ErrorCodes.CONNECTION_NOT_FOUND, `Connection '${id}' not found`, undefined, 404);
    }
    target.status = status;
    target.updated_at = new Date().toISOString();
    if (status === 'CONNECTED') {
      target.last_connected_at = target.updated_at;
    }
    return target;
  }

  public async deleteConnection(id: string): Promise<void> {
    const target = this.connections.get(id);
    if (!target) {
      throw new AppError(ErrorCodes.CONNECTION_NOT_FOUND, `Connection '${id}' not found`, undefined, 404);
    }

    if (target.is_active && target.status === 'CONNECTED') {
      throw new AppError(ErrorCodes.CANNOT_DELETE_ACTIVE_CONNECTION, `Cannot delete active connection while connected`, undefined, 400);
    }

    // Clean up secrets
    for (const k of target.secret_keys) {
      const vaultKey = `${id}_${k}`;
      await this.secretVault.deleteSecret(vaultKey);
    }

    this.connections.delete(id);
  }

  public resetAllToDisconnected(): void {
    const nowUtc = new Date().toISOString();
    for (const conn of this.connections.values()) {
      conn.status = 'DISCONNECTED';
      conn.subchannels = createDefaultSubchannels(nowUtc);
      conn.updated_at = nowUtc;
    }
  }
}
