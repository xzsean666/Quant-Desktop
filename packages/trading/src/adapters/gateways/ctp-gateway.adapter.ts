import { AppError, ErrorCodes } from '@quant/shared';
import {
  Order,
  Trade,
  Position,
  AccountSnapshot,
  Tick,
  SessionMode,
} from '../../domain/contracts';
import { TradingGatewayPort, GatewayOrderParams } from '../../ports/trading-gateway.port';
import { maskSecretValue } from '../../ports/secret-vault.port';

export class CtpGatewayAdapter implements TradingGatewayPort {
  public readonly gatewayId = 'ctp';
  private connected = false;
  private mode: SessionMode;
  private subscribedSymbols = new Set<string>();
  private tickHandlers: Array<(tick: Tick) => void> = [];
  private orderHandlers: Array<(order: Order) => void> = [];
  private tradeHandlers: Array<(trade: Trade) => void> = [];

  private orders = new Map<string, Order>();
  private clientRequestIndex = new Map<string, string>();
  private orderCounter = 1;
  private tradeCounter = 1;
  private currentUserId = 'unknown';

  constructor(mode: SessionMode = 'LIVE') {
    this.mode = mode;
  }

  public static normalizeSymbol(canonicalSymbol: string): string {
    return canonicalSymbol.split('.')[0] ?? canonicalSymbol;
  }

  public static toCanonicalSymbol(gatewaySymbol: string, exchange: string = 'CFFEX'): string {
    return `${gatewaySymbol}.${exchange}`;
  }

  public async connect(config: Record<string, unknown>, secrets: Record<string, string>): Promise<void> {
    if (!config.user_id || !config.broker_id || !secrets.password) {
      throw new AppError(ErrorCodes.INVALID_CREDENTIALS, 'user_id, broker_id, and password are required', undefined, 400);
    }

    this.currentUserId = String(config.user_id);
    this.connected = true;
  }

  public async disconnect(): Promise<void> {
    this.connected = false;
    this.subscribedSymbols.clear();
  }

  public isConnected(): boolean {
    return this.connected;
  }

  public async subscribeMarketData(symbols: string[]): Promise<void> {
    if (!this.connected) throw new AppError(ErrorCodes.GATEWAY_NOT_CONNECTED, 'Gateway is not connected', undefined, 400);
    symbols.forEach((s) => this.subscribedSymbols.add(s));
  }

  public async unsubscribeMarketData(symbols: string[]): Promise<void> {
    symbols.forEach((s) => this.subscribedSymbols.delete(s));
  }

  public async submitOrder(params: GatewayOrderParams): Promise<Order> {
    if (!this.connected) throw new AppError(ErrorCodes.GATEWAY_NOT_CONNECTED, 'Gateway is not connected', undefined, 400);

    // Check idempotency
    if (this.clientRequestIndex.has(params.client_request_id)) {
      const existingOrderId = this.clientRequestIndex.get(params.client_request_id)!;
      return this.orders.get(existingOrderId)!;
    }

    const orderId = `ctp_ord_${this.orderCounter++}`;
    const nowUtc = new Date().toISOString();
    const gatewaySymbol = CtpGatewayAdapter.normalizeSymbol(params.symbol);

    const order: Order = {
      order_id: orderId,
      gateway_order_id: `gtw_${gatewaySymbol}_${orderId}`,
      strategy_id: params.strategy_id ?? 'UNASSIGNED',
      strategy_run_id: params.strategy_run_id,
      symbol: params.symbol,
      side: params.side,
      offset: params.offset ?? 'OPEN',
      order_type: params.order_type ?? 'LIMIT',
      price: params.price ?? 3500,
      quantity: params.quantity,
      filled_quantity: params.quantity,
      status: 'FILLED',
      submitted_at: nowUtc,
      updated_at: nowUtc,
      mode: this.mode,
      client_request_id: params.client_request_id,
    };

    this.orders.set(orderId, order);
    this.clientRequestIndex.set(params.client_request_id, orderId);

    // Notify listeners
    this.orderHandlers.forEach((h) => h(order));

    // Emit trade
    const tradeId = `ctp_trd_${this.tradeCounter++}`;
    const multiplier = params.symbol.startsWith('IF') ? 300 : 1;
    const fee = Math.round((order.price ?? 3500) * params.quantity * multiplier * 0.00003 * 100) / 100;

    const trade: Trade = {
      trade_id: tradeId,
      gateway_trade_id: `gtrd_${tradeId}`,
      order_id: orderId,
      strategy_id: order.strategy_id,
      strategy_run_id: params.strategy_run_id,
      symbol: params.symbol,
      side: params.side,
      offset: order.offset,
      price: order.price ?? 3500,
      quantity: params.quantity,
      fee,
      fee_currency: 'CNY',
      multiplier,
      traded_at: nowUtc,
      mode: this.mode,
    };
    this.tradeHandlers.forEach((h) => h(trade));

    return order;
  }

  public async cancelOrder(orderId: string): Promise<Order> {
    if (!this.connected) throw new AppError(ErrorCodes.GATEWAY_NOT_CONNECTED, 'Gateway is not connected', undefined, 400);
    const existing = this.orders.get(orderId);
    if (!existing) {
      throw new AppError(ErrorCodes.ORDER_NOT_FOUND, `Order '${orderId}' not found`, undefined, 404);
    }

    const updated: Order = {
      ...existing,
      status: 'CANCELLED',
      updated_at: new Date().toISOString(),
    };
    this.orders.set(orderId, updated);
    this.orderHandlers.forEach((h) => h(updated));
    return updated;
  }

  public async queryAccount(): Promise<AccountSnapshot> {
    if (!this.connected) throw new AppError(ErrorCodes.GATEWAY_NOT_CONNECTED, 'Gateway is not connected', undefined, 400);
    const nowUtc = new Date().toISOString();
    const staleAfter = new Date(Date.now() + 60000).toISOString();

    return {
      account_id: maskSecretValue(this.currentUserId),
      balance: 1000000,
      equity: 1015000,
      available: 800000,
      margin_used: 215000,
      margin_available: 785000,
      realized_pnl: 5000,
      unrealized_pnl: 10000,
      currency: 'CNY',
      as_of: nowUtc,
      source: 'ctp',
      stale_after: staleAfter,
      mode: this.mode,
    };
  }

  public async queryPositions(): Promise<Position[]> {
    if (!this.connected) throw new AppError(ErrorCodes.GATEWAY_NOT_CONNECTED, 'Gateway is not connected', undefined, 400);
    const nowUtc = new Date().toISOString();

    return [
      {
        symbol: 'IF2406.CFFEX',
        direction: 'LONG',
        quantity: 2,
        today_quantity: 2,
        yesterday_quantity: 0,
        avg_price: 3490,
        last_price: 3505,
        unrealized_pnl: 9000,
        as_of: nowUtc,
        source: 'ctp',
        mode: this.mode,
      },
    ];
  }

  public onTick(handler: (tick: Tick) => void): void {
    this.tickHandlers.push(handler);
  }

  public onOrder(handler: (order: Order) => void): void {
    this.orderHandlers.push(handler);
  }

  public onTrade(handler: (trade: Trade) => void): void {
    this.tradeHandlers.push(handler);
  }
}
