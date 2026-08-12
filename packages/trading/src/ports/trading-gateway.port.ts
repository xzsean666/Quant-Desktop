import {
  Order,
  Trade,
  Position,
  AccountSnapshot,
  Tick,
  OrderSide,
  OrderOffset,
  OrderType,
} from '../domain/contracts';

export interface GatewayOrderParams {
  symbol: string;
  side: OrderSide;
  offset?: OrderOffset;
  order_type?: OrderType;
  price?: number;
  quantity: number;
  strategy_id?: string;
  strategy_run_id?: string;
  client_request_id: string;
}

export interface TradingGatewayPort {
  readonly gatewayId: string;
  connect(config: Record<string, unknown>, secrets: Record<string, string>): Promise<void>;
  disconnect(): Promise<void>;
  isConnected(): boolean;
  subscribeMarketData(symbols: string[]): Promise<void>;
  unsubscribeMarketData(symbols: string[]): Promise<void>;
  submitOrder(params: GatewayOrderParams): Promise<Order>;
  cancelOrder(orderId: string): Promise<Order>;
  queryAccount(): Promise<AccountSnapshot>;
  queryPositions(): Promise<Position[]>;
  onTick(handler: (tick: Tick) => void): void;
  onOrder(handler: (order: Order) => void): void;
  onTrade(handler: (trade: Trade) => void): void;
}
