import { z } from 'zod';
import { ISODateStringSchema } from '@quant/shared';
import { SessionModeSchema, ConnectionStateSchema, SubChannelHealthSchema } from './contracts';

export const ConnectionEntitySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  gateway_id: z.string().min(1),
  mode: SessionModeSchema,
  status: ConnectionStateSchema.default('DRAFT'),
  is_active: z.boolean().default(false),
  config: z.record(z.unknown()).default({}),
  secret_keys: z.array(z.string()).default([]),
  subchannels: SubChannelHealthSchema,
  last_connected_at: ISODateStringSchema.optional(),
  last_error: z.object({
    code: z.string(),
    message: z.string(),
    timestamp: ISODateStringSchema,
  }).optional(),
  created_at: ISODateStringSchema,
  updated_at: ISODateStringSchema,
}).strict();
export type ConnectionEntity = z.infer<typeof ConnectionEntitySchema>;

export function createDefaultSubchannels(nowUtc: string = new Date().toISOString()) {
  return {
    transport: { state: 'DISCONNECTED' as const, last_updated_at: nowUtc, latency_ms: 0 },
    market_data: { state: 'DISCONNECTED' as const, last_updated_at: nowUtc, latency_ms: 0 },
    trading: { state: 'DISCONNECTED' as const, last_updated_at: nowUtc, latency_ms: 0 },
    account: { state: 'DISCONNECTED' as const, last_updated_at: nowUtc, latency_ms: 0 },
  };
}
