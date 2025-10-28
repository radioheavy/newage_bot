import client, { Counter, Gauge, Histogram, Registry } from 'prom-client';
import { logger } from '../infra/logger.js';

class MetricsService {
  private register = new Registry();
  private initialized = false;

  botUpdatesTotal: Counter<string>;
  botErrorsTotal: Counter<string>;
  handlerLatency: Histogram<string>;
  activeUsersGauge: Gauge<string>;
  queueJobsTotal: Counter<string>;
  queueJobsActive: Gauge<string>;
  apiCallsTotal: Counter<string>;
  apiCallDuration: Histogram<string>;
  databaseOperationsTotal: Counter<string>;
  paymentOperationsTotal: Counter<string>;

  constructor() {
    this.register.setDefaultLabels({
      app: 'newage-bot',
      version: '1.0.0',
    });

    this.botUpdatesTotal = new client.Counter({
      name: 'bot_updates_total',
      help: 'Total number of Telegram updates received',
      labelNames: ['type', 'command'],
    });

    this.botErrorsTotal = new client.Counter({
      name: 'bot_errors_total',
      help: 'Total number of bot errors',
      labelNames: ['type', 'command'],
    });

    this.handlerLatency = new client.Histogram({
      name: 'bot_handler_latency_seconds',
      help: 'Bot handler execution time in seconds',
      labelNames: ['type', 'command'],
      buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5],
    });

    this.activeUsersGauge = new client.Gauge({
      name: 'bot_active_users_total',
      help: 'Total number of active users',
    });

    this.queueJobsTotal = new client.Counter({
      name: 'queue_jobs_total',
      help: 'Total number of processed jobs',
      labelNames: ['queue', 'status'],
    });

    this.queueJobsActive = new client.Gauge({
      name: 'queue_jobs_active',
      help: 'Current number of active jobs',
      labelNames: ['queue'],
    });

    this.apiCallsTotal = new client.Counter({
      name: 'bot_api_calls_total',
      help: 'Total number of Telegram API calls',
      labelNames: ['method', 'status'],
    });

    this.apiCallDuration = new client.Histogram({
      name: 'bot_api_call_duration_seconds',
      help: 'Telegram API call duration in seconds',
      labelNames: ['method'],
      buckets: [0.1, 0.5, 1, 2, 5, 10],
    });

    this.databaseOperationsTotal = new client.Counter({
      name: 'bot_db_operations_total',
      help: 'Total number of database operations',
      labelNames: ['operation', 'table', 'status'],
    });

    this.paymentOperationsTotal = new client.Counter({
      name: 'bot_payment_operations_total',
      help: 'Total number of payment operations',
      labelNames: ['operation', 'status'],
    });

    this.register.registerMetric(this.botUpdatesTotal);
    this.register.registerMetric(this.botErrorsTotal);
    this.register.registerMetric(this.handlerLatency);
    this.register.registerMetric(this.activeUsersGauge);
    this.register.registerMetric(this.queueJobsTotal);
    this.register.registerMetric(this.queueJobsActive);
    this.register.registerMetric(this.apiCallsTotal);
    this.register.registerMetric(this.apiCallDuration);
    this.register.registerMetric(this.databaseOperationsTotal);
    this.register.registerMetric(this.paymentOperationsTotal);

    client.collectDefaultMetrics({ register: this.register });
  }

  initialize(): void {
    if (this.initialized) {
      return;
    }

    this.initialized = true;
    logger.info('📊 Metrics service initialized');
  }

  incrementUpdate(type: string, command?: string): void {
    this.botUpdatesTotal.inc({ type, command: command || 'none' });
  }

  incrementError(type: string, command: string): void {
    this.botErrorsTotal.inc({ type, command });
  }

  observeLatency(type: string, command: string, duration: number): void {
    this.handlerLatency.observe({ type, command }, duration);
  }

  setActiveUsers(count: number): void {
    this.activeUsersGauge.set(count);
  }

  incrementQueueJob(queue: string, status: 'completed' | 'failed' | 'processed'): void {
    this.queueJobsTotal.inc({ queue, status });
  }

  setQueueJobsActive(queue: string, count: number): void {
    this.queueJobsActive.set({ queue }, count);
  }

  incrementApiCall(method: string, status: 'success' | 'error'): void {
    this.apiCallsTotal.inc({ method, status });
  }

  observeApiCall(method: string, duration: number): void {
    this.apiCallDuration.observe({ method }, duration);
  }

  incrementDbOperation(operation: string, table: string, status: 'success' | 'error'): void {
    this.databaseOperationsTotal.inc({ operation, table, status });
  }

  incrementPaymentOperation(operation: string, status: 'success' | 'error' | 'pending'): void {
    this.paymentOperationsTotal.inc({ operation, status });
  }

  async getMetrics(): Promise<string> {
    return await this.register.metrics();
  }

  getRegister(): Registry {
    return this.register;
  }
}

export const metrics = new MetricsService();
export default MetricsService;
