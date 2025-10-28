import { db } from '../infra/database.js';
import { logger } from '../infra/logger.js';
import { metrics } from './metrics.js';

export interface CreateInvoiceParams {
  userId: string;
  amount: number;
  currency: string;
  description: string;
  payload?: string;
}

export class PaymentService {
  async createPayment(params: CreateInvoiceParams): Promise<any> {
    try {
      const payment = await db.payment.create({
        data: {
          userId: params.userId,
          provider: 'telegram',
          amount: params.amount,
          currency: params.currency,
          description: params.description,
          invoicePayload: params.payload,
          status: 'PENDING',
        },
      });

      metrics.incrementPaymentOperation('create', 'pending');
      logger.info(`Payment created: ${payment.id} for user ${params.userId}`);

      return payment;
    } catch (error) {
      metrics.incrementPaymentOperation('create', 'error');
      logger.error('Error creating payment:', error);
      throw error;
    }
  }

  async updatePaymentStatus(
    telegramPaymentId: string,
    status: 'COMPLETED' | 'FAILED' | 'REFUNDED' | 'CANCELLED'
  ): Promise<any> {
    try {
      const payment = await db.payment.update({
        where: { telegramPaymentId },
        data: {
          status,
          completedAt: status === 'COMPLETED' ? new Date() : undefined,
        },
      });

      metrics.incrementPaymentOperation('update', status.toLowerCase());
      logger.info(`Payment updated: ${payment.id} status: ${status}`);

      return payment;
    } catch (error) {
      metrics.incrementPaymentOperation('update', 'error');
      logger.error('Error updating payment status:', error);
      throw error;
    }
  }

  async handlePreCheckout(query: any): Promise<void> {
    try {
      const payment = await db.payment.findFirst({
        where: {
          invoicePayload: query.invoice_payload,
          status: 'PENDING',
        },
      });

      if (!payment) {
        throw new Error('Payment not found');
      }

      logger.info(`Pre-checkout confirmed for payment: ${payment.id}`);
    } catch (error) {
      logger.error('Error handling pre-checkout:', error);
      throw error;
    }
  }

  async handleSuccessfulPayment(query: any): Promise<any> {
    try {
      const { success, total_amount, currency, invoice_payload, telegram_payment_charge_id } = query;

      if (!success) {
        throw new Error('Payment not successful');
      }

      const payment = await db.payment.update({
        where: { invoicePayload: invoice_payload },
        data: {
          status: 'COMPLETED',
          telegramPaymentId: telegram_payment_charge_id,
          completedAt: new Date(),
        },
      });

      metrics.incrementPaymentOperation('complete', 'success');
      logger.info(`Payment completed: ${payment.id}`);

      return payment;
    } catch (error) {
      metrics.incrementPaymentOperation('complete', 'error');
      logger.error('Error handling successful payment:', error);
      throw error;
    }
  }

  async getUserPayments(userId: string) {
    try {
      const payments = await db.payment.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      });

      return payments;
    } catch (error) {
      logger.error('Error getting user payments:', error);
      throw error;
    }
  }

  async getPaymentStats(userId?: string) {
    try {
      const where = userId ? { userId } : {};
      const [total, completed, failed, refunded] = await Promise.all([
        db.payment.count({ where }),
        db.payment.count({ where: { ...where, status: 'COMPLETED' } }),
        db.payment.count({ where: { ...where, status: 'FAILED' } }),
        db.payment.count({ where: { ...where, status: 'REFUNDED' } }),
      ]);

      return {
        total,
        completed,
        failed,
        refunded,
      };
    } catch (error) {
      logger.error('Error getting payment stats:', error);
      throw error;
    }
  }
}

export const paymentService = new PaymentService();
export default PaymentService;
