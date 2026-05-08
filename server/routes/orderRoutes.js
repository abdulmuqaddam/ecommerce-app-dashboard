import express from 'express';
import {
  createOrder,
  getOrders,
  updateOrderStatus,
  getPendingCount,
  getOrderStats,
} from '../controllers/orderController.js';

const router = express.Router();

// Filtered + timed orders (for analytics)
router.get('/', getOrders);
router.get('/stats', getOrderStats);

// Backward compatible endpoints
router.get('/all', getOrders);
router.put('/:id/status', updateOrderStatus);
router.get('/pending-count', getPendingCount);
router.post('/create', createOrder);

export default router;




