import { AppError, ErrorCodes } from '@quant/shared';
import {
  Order,
  Trade,
  ActionEvent,
  OrderSide,
  OrderOffset,
  OrderType,
  OrderStatus,
  Tick,
} from '../../domain/contracts';
import { DemoMarketFixture } from './market-fixture';

export interface SubmitOrderParams {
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

export interface MatchingResult {
  order: Order;
  trades: Trade[];
  events: ActionEvent[];
}

export class DemoMatchingEngine {
  private orders: Map<string, Order> = new Map();
  private clientRequestIndex: Map<string, string> = new Map(); // client_request_id -> order_id
  private trades: Trade[] = [];
  private events: ActionEvent[] = [];
  private fixture: DemoMarketFixture;
  private orderCounter = 1;
  private tradeCounter = 1;
  private eventCounter = 1;

  constructor(fixture: DemoMarketFixture) {
    this.fixture = fixture;
  }

  public submitOrder(params: SubmitOrderParams, currentTick?: Tick): MatchingResult {
    // 1. Idempotency Check
    if (this.clientRequestIndex.has(params.client_request_id)) {
      const existingOrderId = this.clientRequestIndex.get(params.client_request_id)!;
      const existingOrder = this.orders.get(existingOrderId)!;
      const matchingTrades = this.trades.filter((t) => t.order_id === existingOrderId);
      return {
        order: existingOrder,
        trades: matchingTrades,
        events: [],
      };
    }

    const orderId = `demo_ord_${this.orderCounter++}`;
    const nowUtc = this.fixture.getCurrentTime().toISOString();
    const tick = currentTick ?? this.fixture.generateTick(params.symbol);

    const orderType = params.order_type ?? 'LIMIT';
    const offset = params.offset ?? 'OPEN';
    const strategyId = params.strategy_id ?? 'UNASSIGNED';

    // 2. Reject checks
    if (params.quantity <= 0) {
      const rejectedOrder: Order = {
        order_id: orderId,
        gateway_order_id: `gtw_${orderId}`,
        strategy_id: strategyId,
        strategy_run_id: params.strategy_run_id,
        symbol: params.symbol,
        side: params.side,
        offset,
        order_type: orderType,
        price: params.price,
        quantity: params.quantity,
        filled_quantity: 0,
        status: 'REJECTED',
        submitted_at: nowUtc,
        updated_at: nowUtc,
        mode: 'DEMO',
        client_request_id: params.client_request_id,
        reject_code: 'INVALID_QUANTITY',
        reject_reason: 'Order quantity must be positive',
      };
      this.orders.set(orderId, rejectedOrder);
      this.clientRequestIndex.set(params.client_request_id, orderId);

      const rejectEvent: ActionEvent = {
        event_id: `demo_evt_${this.eventCounter++}`,
        occurred_at: nowUtc,
        mode: 'DEMO',
        connection_id: 'conn_demo',
        severity: 'WARNING',
        actor: 'USER',
        action_type: 'ORDER_REJECTED',
        result: 'FAILURE',
        message: `Demo order ${orderId} rejected: Invalid quantity`,
        order_id: orderId,
        strategy_id: strategyId,
        request_id: params.client_request_id,
      };
      this.events.push(rejectEvent);

      return { order: rejectedOrder, trades: [], events: [rejectEvent] };
    }

    if (orderType === 'LIMIT' && (!params.price || params.price <= 0)) {
      const rejectedOrder: Order = {
        order_id: orderId,
        gateway_order_id: `gtw_${orderId}`,
        strategy_id: strategyId,
        strategy_run_id: params.strategy_run_id,
        symbol: params.symbol,
        side: params.side,
        offset,
        order_type: orderType,
        price: params.price,
        quantity: params.quantity,
        filled_quantity: 0,
        status: 'REJECTED',
        submitted_at: nowUtc,
        updated_at: nowUtc,
        mode: 'DEMO',
        client_request_id: params.client_request_id,
        reject_code: 'INVALID_PRICE',
        reject_reason: 'Limit order requires a positive price',
      };
      this.orders.set(orderId, rejectedOrder);
      this.clientRequestIndex.set(params.client_request_id, orderId);

      const rejectEvent: ActionEvent = {
        event_id: `demo_evt_${this.eventCounter++}`,
        occurred_at: nowUtc,
        mode: 'DEMO',
        connection_id: 'conn_demo',
        severity: 'WARNING',
        actor: 'USER',
        action_type: 'ORDER_REJECTED',
        result: 'FAILURE',
        message: `Demo order ${orderId} rejected: Invalid price`,
        order_id: orderId,
        strategy_id: strategyId,
        request_id: params.client_request_id,
      };
      this.events.push(rejectEvent);

      return { order: rejectedOrder, trades: [], events: [rejectEvent] };
    }

    // 3. Match against current tick
    let canFill = false;
    let fillPrice = tick.last_price;

    if (orderType === 'MARKET') {
      canFill = true;
      fillPrice = params.side === 'BUY' ? (tick.ask_price_1 || tick.last_price) : (tick.bid_price_1 || tick.last_price);
    } else if (orderType === 'LIMIT' && params.price !== undefined) {
      if (params.side === 'BUY' && params.price >= tick.ask_price_1) {
        canFill = true;
        fillPrice = tick.ask_price_1 || params.price;
      } else if (params.side === 'SELL' && params.price <= tick.bid_price_1) {
        canFill = true;
        fillPrice = tick.bid_price_1 || params.price;
      }
    }

    const orderStatus: OrderStatus = canFill ? 'FILLED' : 'ACCEPTED';
    const filledQty = canFill ? params.quantity : 0;

    const order: Order = {
      order_id: orderId,
      gateway_order_id: `gtw_${orderId}`,
      strategy_id: strategyId,
      strategy_run_id: params.strategy_run_id,
      symbol: params.symbol,
      side: params.side,
      offset,
      order_type: orderType,
      price: params.price ?? fillPrice,
      quantity: params.quantity,
      filled_quantity: filledQty,
      status: orderStatus,
      submitted_at: nowUtc,
      updated_at: nowUtc,
      mode: 'DEMO',
      client_request_id: params.client_request_id,
    };

    this.orders.set(orderId, order);
    this.clientRequestIndex.set(params.client_request_id, orderId);

    const generatedTrades: Trade[] = [];
    const generatedEvents: ActionEvent[] = [];

    const submitEvent: ActionEvent = {
      event_id: `demo_evt_${this.eventCounter++}`,
      occurred_at: nowUtc,
      mode: 'DEMO',
      connection_id: 'conn_demo',
      severity: 'INFO',
      actor: params.strategy_id ? 'STRATEGY' : 'USER',
      action_type: 'ORDER_SUBMITTED',
      result: 'SUCCESS',
      message: `Demo order ${orderId} (${params.side} ${params.quantity} ${params.symbol} @ ${order.price}) submitted`,
      order_id: orderId,
      strategy_id: strategyId,
      strategy_run_id: params.strategy_run_id,
      request_id: params.client_request_id,
    };
    generatedEvents.push(submitEvent);

    if (canFill) {
      const tradeId = `demo_trd_${this.tradeCounter++}`;
      const multiplier = params.symbol.startsWith('IF') || params.symbol.startsWith('IH') ? 300 : 1;
      const fee = Math.round(fillPrice * filledQty * multiplier * 0.00003 * 100) / 100;

      const trade: Trade = {
        trade_id: tradeId,
        gateway_trade_id: `gtrd_${tradeId}`,
        order_id: orderId,
        strategy_id: strategyId,
        strategy_run_id: params.strategy_run_id,
        symbol: params.symbol,
        side: params.side,
        offset,
        price: fillPrice,
        quantity: filledQty,
        fee,
        fee_currency: 'CNY',
        multiplier,
        traded_at: nowUtc,
        mode: 'DEMO',
      };
      this.trades.push(trade);
      generatedTrades.push(trade);

      const fillEvent: ActionEvent = {
        event_id: `demo_evt_${this.eventCounter++}`,
        occurred_at: nowUtc,
        mode: 'DEMO',
        connection_id: 'conn_demo',
        severity: 'INFO',
        actor: 'SYSTEM',
        action_type: 'ORDER_FILLED',
        result: 'SUCCESS',
        message: `Demo trade ${tradeId} filled: ${params.quantity} @ ${fillPrice}`,
        order_id: orderId,
        trade_id: tradeId,
        strategy_id: strategyId,
      };
      generatedEvents.push(fillEvent);
    }

    this.events.push(...generatedEvents);
    return {
      order,
      trades: generatedTrades,
      events: generatedEvents,
    };
  }

  public cancelOrder(orderId: string): { order: Order; event: ActionEvent } {
    const existing = this.orders.get(orderId);
    if (!existing) {
      throw new AppError(ErrorCodes.ORDER_NOT_FOUND, `Order '${orderId}' not found`, undefined, 404);
    }

    if (existing.status === 'FILLED' || existing.status === 'CANCELLED' || existing.status === 'REJECTED') {
      throw new AppError(ErrorCodes.CANNOT_CANCEL_ORDER, `Order '${orderId}' is already in final status ${existing.status}`, undefined, 400);
    }

    const nowUtc = this.fixture.getCurrentTime().toISOString();
    const updated: Order = {
      ...existing,
      status: 'CANCELLED',
      updated_at: nowUtc,
    };
    this.orders.set(orderId, updated);

    const cancelEvent: ActionEvent = {
      event_id: `demo_evt_${this.eventCounter++}`,
      occurred_at: nowUtc,
      mode: 'DEMO',
      connection_id: 'conn_demo',
      severity: 'INFO',
      actor: 'USER',
      action_type: 'ORDER_CANCELLED',
      result: 'SUCCESS',
      message: `Demo order ${orderId} cancelled`,
      order_id: orderId,
      strategy_id: existing.strategy_id,
    };
    this.events.push(cancelEvent);

    return { order: updated, event: cancelEvent };
  }

  public getOrders(): Order[] {
    return Array.from(this.orders.values());
  }

  public getTrades(): Trade[] {
    return [...this.trades];
  }

  public getEvents(): ActionEvent[] {
    return [...this.events];
  }

  public reset(): void {
    this.orders.clear();
    this.clientRequestIndex.clear();
    this.trades = [];
    this.events = [];
    this.orderCounter = 1;
    this.tradeCounter = 1;
    this.eventCounter = 1;
  }
}
