import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware.js';
import { paymentService } from '../services/payment.service.js';

export class PaymentController {
  async pay(req: AuthRequest, res: Response) {
    try {
      const order = await paymentService.pay(
        req.params.id,
        req.body.method,
        req.user!,
      );
      res.json({ success: true, data: order });
    } catch (error: any) {
      const status = error.message === 'Order not found' ? 404 : 400;
      res.status(status).json({ success: false, error: error.message });
    }
  }
}

export const paymentController = new PaymentController();
