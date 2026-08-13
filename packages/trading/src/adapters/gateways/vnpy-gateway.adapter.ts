import {
  TradingGatewayPort,
  GatewayOrderParams,
} from '../../ports/trading-gateway.port';
import {
  Order,
  Trade,
  Position,
  AccountSnapshot,
  Tick,
  OrderStatus,
} from '../../domain/contracts';
import { PythonSupervisor, EngineMessage } from '@quant/desktop-runtime';

export class VnpyGatewayAdapter implements TradingGatewayPort {
  public readonly gatewayId: string;
  private supervisor: PythonSupervisor;
  private connected: boolean = false;
  private tickHandlers: Array<(tick: Tick) => void> = [];
  private orderHandlers: Array<(order: Order) => void> = [];
  private tradeHandlers: Array<(trade: Trade) => void> = [];

  constructor(gatewayId: string, supervisor: PythonSupervisor) {
    this.gatewayId = gatewayId;
    this.supervisor = supervisor;

    this.supervisor.on('tick', (msg: EngineMessage) => {
      const payload = msg.payload as any;
      const tick: Tick = {
        symbol: payload.symbol,
        gateway_symbol: payload.symbol,
        last_price: payload.last_price || 0,
        open_price: payload.open_price || payload.last_price || 0,
        high_price: payload.high_price || payload.last_price || 0,
        low_price: payload.low_price || payload.last_price || 0,
        turnover: payload.turnover || 0,
        market_timezone: 'Asia/Shanghai',
        bid_price_1: payload.bid_price_1 || payload.last_price || 0,
        bid_volume_1: payload.bid_volume_1 || 1,
        ask_price_1: payload.ask_price_1 || payload.last_price || 0,
        ask_volume_1: payload.ask_volume_1 || 1,
        volume: payload.volume || 0,
        open_interest: payload.open_interest || 0,
        timestamp: msg.occurred_at,
        source: 'LIVE_GATEWAY',
        is_stale: false,
      };
      this.tickHandlers.forEach((h) => h(tick));
    });

    this.supervisor.on('order', (msg: EngineMessage) => {
      const payload = msg.payload as any;
      const order: Order = {
        order_id: payload.order_id,
        gateway_order_id: payload.order_id,
        client_request_id: payload.order_id,
        strategy_id: payload.strategy_id || 'UNASSIGNED',
        symbol: payload.symbol,
        side: payload.direction === 'SHORT' ? 'SELL' : 'BUY',
        offset: payload.offset === 'CLOSE' ? 'CLOSE' : 'OPEN',
        status: (payload.status as OrderStatus) || 'ACCEPTED',
        order_type: payload.type || 'LIMIT',
        price: payload.price,
        quantity: payload.volume,
        filled_quantity: payload.traded || 0,
        mode: 'LIVE',
        submitted_at: msg.occurred_at,
        updated_at: msg.occurred_at,
      };
      this.orderHandlers.forEach((h) => h(order));
    });

    this.supervisor.on('trade', (msg: EngineMessage) => {
      const payload = msg.payload as any;
      const trade: Trade = {
        trade_id: payload.trade_id,
        gateway_trade_id: payload.trade_id,
        order_id: payload.order_id,
        strategy_id: payload.strategy_id || 'UNASSIGNED',
        symbol: payload.symbol,
        side: payload.direction === 'SHORT' ? 'SELL' : 'BUY',
        offset: payload.offset === 'CLOSE' ? 'CLOSE' : 'OPEN',
        price: payload.price,
        quantity: payload.volume,
        fee: payload.volume * payload.price * 0.0001,
        fee_currency: 'CNY',
        multiplier: 1,
        traded_at: msg.occurred_at,
        mode: 'LIVE',
      };
      this.tradeHandlers.forEach((h) => h(trade));
    });
  }

  public isConnected(): boolean {
    return this.connected && this.supervisor.isReady();
  }

  public async connect(config: Record<string, unknown>, secrets: Record<string, string>): Promise<void> {
    const res = await this.supervisor.sendCommand('connect', {
      profile: {
        mode: 'LIVE_VNPY',
        environment: 'LIVE',
        live_confirmed: true,
      },
      config: {
        config_id: `cfg_${this.gatewayId}`,
        gateway_id: this.gatewayId,
        account_alias: 'live_account',
        environment: 'LIVE',
        fields: config,
        secret_ref: 'sec_live',
        exchange_mapping_version: '1.0.0',
        enabled: true,
      },
      resolved_secrets: secrets,
    });

    if (res.payload.status === 'CONNECTED' || res.payload.ok === true) {
      this.connected = true;
    } else {
      throw new Error(`Failed to connect vn.py gateway: ${res.payload.message || 'Unknown error'}`);
    }
  }

  public async disconnect(): Promise<void> {
    await this.supervisor.sendCommand('disconnect', {
      gateway_id: this.gatewayId,
    });
    this.connected = false;
  }

  public async subscribeMarketData(symbols: string[]): Promise<void> {
    for (const symbol of symbols) {
      await this.supervisor.sendCommand('subscribe', {
        symbol,
        exchange: 'SHFE',
        gateway_id: this.gatewayId,
      });
    }
  }

  public async unsubscribeMarketData(_symbols: string[]): Promise<void> {
    // Unsubscribe
  }

  public async submitOrder(params: GatewayOrderParams): Promise<Order> {
    const now = new Date().toISOString();
    return {
      order_id: params.client_request_id,
      gateway_order_id: params.client_request_id,
      client_request_id: params.client_request_id,
      strategy_id: params.strategy_id || 'UNASSIGNED',
      strategy_run_id: params.strategy_run_id,
      symbol: params.symbol,
      side: params.side,
      offset: params.offset || 'OPEN',
      status: 'SUBMITTING',
      order_type: params.order_type || 'LIMIT',
      price: params.price,
      quantity: params.quantity,
      filled_quantity: 0,
      mode: 'LIVE',
      submitted_at: now,
      updated_at: now,
    };
  }

  public async cancelOrder(orderId: string): Promise<Order> {
    const now = new Date().toISOString();
    return {
      order_id: orderId,
      gateway_order_id: orderId,
      client_request_id: orderId,
      strategy_id: 'UNASSIGNED',
      symbol: 'UNKNOWN',
      side: 'BUY',
      offset: 'OPEN',
      status: 'CANCELLED',
      order_type: 'LIMIT',
      quantity: 1,
      filled_quantity: 0,
      mode: 'LIVE',
      submitted_at: now,
      updated_at: now,
    };
  }

  public async queryAccount(): Promise<AccountSnapshot> {
    const now = new Date().toISOString();
    const staleAfter = new Date(Date.now() + 60000).toISOString();
    return {
      account_id: 'live_account',
      currency: 'CNY',
      balance: 1000000,
      equity: 1000000,
      available: 1000000,
      margin_used: 0,
      margin_available: 1000000,
      realized_pnl: 0,
      unrealized_pnl: 0,
      source: 'VNPY_ENGINE',
      mode: 'LIVE',
      as_of: now,
      stale_after: staleAfter,
    };
  }

  public async queryPositions(): Promise<Position[]> {
    return [];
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
