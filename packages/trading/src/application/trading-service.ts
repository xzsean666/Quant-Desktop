import { AppError, ErrorCodes } from '@quant/shared';
import {
  Order,
  Trade,
  Position,
  AccountSnapshot,
  ActionEvent,
  SessionMode,
  OrderSide,
  OrderOffset,
  OrderType,
} from '../domain/contracts';
import { InMemoryTradingStore } from '../adapters/memory/trading-store';
import { TradingGatewayPort } from '../ports/trading-gateway.port';

export interface SubmitOrderRequest {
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

export class TradingService {
  private store: InMemoryTradingStore;
  private gateway: TradingGatewayPort | null = null;
  private mode: SessionMode = 'DEMO';
  private eventCounter = 1;

  constructor(store: InMemoryTradingStore, mode: SessionMode = 'DEMO') {
    this.store = store;
    this.mode = mode;
  }

  public setMode(mode: SessionMode): void {
    this.mode = mode;
  }

  public setGateway(gateway: TradingGatewayPort | null): void {
    this.gateway = gateway;
    if (gateway) {
      gateway.onOrder((order) => this.store.saveOrder(order));
      gateway.onTrade((trade) => this.store.saveTrade(trade));
    }
  }

  public async submitOrder(req: SubmitOrderRequest): Promise<Order> {
    if (!this.gateway || !this.gateway.isConnected()) {
      throw new AppError(ErrorCodes.NO_ACTIVE_GATEWAY, 'No active trading gateway connected', undefined, 400);
    }

    const order = await this.gateway.submitOrder({
      ...req,
      strategy_id: req.strategy_id ?? 'UNASSIGNED',
    });

    this.store.saveOrder(order);

    const event: ActionEvent = {
      event_id: `evt_submit_${this.eventCounter++}`,
      occurred_at: new Date().toISOString(),
      mode: this.mode,
      connection_id: this.gateway.gatewayId,
      severity: 'INFO',
      actor: req.strategy_id ? 'STRATEGY' : 'USER',
      action_type: 'ORDER_SUBMITTED',
      result: 'SUCCESS',
      message: `Order ${order.order_id} submitted for ${req.symbol}`,
      order_id: order.order_id,
      strategy_id: req.strategy_id,
      strategy_run_id: req.strategy_run_id,
      request_id: req.client_request_id,
    };
    this.store.saveEvent(event);

    return order;
  }

  public async cancelOrder(orderId: string): Promise<Order> {
    if (!this.gateway || !this.gateway.isConnected()) {
      throw new AppError(ErrorCodes.NO_ACTIVE_GATEWAY, 'No active trading gateway connected', undefined, 400);
    }

    const order = await this.gateway.cancelOrder(orderId);
    this.store.saveOrder(order);

    const event: ActionEvent = {
      event_id: `evt_cancel_${this.eventCounter++}`,
      occurred_at: new Date().toISOString(),
      mode: this.mode,
      connection_id: this.gateway.gatewayId,
      severity: 'INFO',
      actor: 'USER',
      action_type: 'ORDER_CANCELLED',
      result: 'SUCCESS',
      message: `Order ${order.order_id} cancelled`,
      order_id: order.order_id,
      strategy_id: order.strategy_id,
    };
    this.store.saveEvent(event);

    return order;
  }

  public async syncAccountAndPositions(): Promise<{ snapshot: AccountSnapshot; positions: Position[] }> {
    if (!this.gateway || !this.gateway.isConnected()) {
      throw new AppError(ErrorCodes.NO_ACTIVE_GATEWAY, 'No active trading gateway connected', undefined, 400);
    }

    const snapshot = await this.gateway.queryAccount();
    const positions = await this.gateway.queryPositions();

    this.store.saveAccountSnapshot(snapshot);
    positions.forEach((p) => this.store.savePosition(p));

    return { snapshot, positions };
  }
}
