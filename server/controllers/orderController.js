import Order from '../models/Order.js';
import Product from '../models/Product.js';

const parseTimeRange = (timeRange) => {
  const now = new Date();

  switch (String(timeRange || '').toLowerCase()) {
    case 'today': {
      const start = new Date(now);
      start.setHours(0, 0, 0, 0);
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      return { $gte: start, $lte: end };
    }
    case 'week': {
      const start = new Date(now);
      start.setDate(start.getDate() - 6);
      start.setHours(0, 0, 0, 0);
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      return { $gte: start, $lte: end };
    }
    case 'month': {
      const start = new Date(now);
      start.setDate(start.getDate() - 29);
      start.setHours(0, 0, 0, 0);
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      return { $gte: start, $lte: end };
    }
    case 'year': {
      const start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      return { $gte: start, $lte: end };
    }
    default:
      return null;
  }
};

const parseDateRange = ({ startDate, endDate }) => {
  const start = startDate ? new Date(startDate) : null;
  const end = endDate ? new Date(endDate) : null;

  if (!start && !end) return null;

  if (start) start.setHours(0, 0, 0, 0);
  if (end) end.setHours(23, 59, 59, 999);

  if (start && end) return { $gte: start, $lte: end };
  if (start) return { $gte: start };
  return { $lte: end };
};

export const getOrders = async (req, res) => {
  try {
    const { status, timeRange, search, startDate, endDate } = req.query || {};


    const match = {};

    if (status) {
      // Keep it strict based on schema enum.
      const allowed = ['Pending', 'Approve', 'Processing', 'Shipping', 'Cancel'];
      if (!allowed.includes(String(status))) {
        return res.status(400).json({ message: 'Invalid status' });
      }
      match.status = String(status);

    }

    // Time filtering: prefer explicit start/endDate if provided, else use timeRange.
    const explicitRange = parseDateRange({ startDate, endDate });
    const createdAtRange = explicitRange || parseTimeRange(timeRange);
    if (createdAtRange) match.createdAt = createdAtRange;

    const q = String(search || '').trim();

    // Customer name search can be done in Mongo directly.
    if (q) {
      match['customer.name'] = { $regex: q, $options: 'i' };
    }

    const orders = await Order.find(match)
      .sort({ createdAt: -1 })
      .populate('products.product');

    // For product name search, filter in JS (simple without aggregation).
    if (q) {
      const lower = q.toLowerCase();
      return res.status(200).json(
        orders.filter((o) => {
          const customerHit = String(o?.customer?.name || '').toLowerCase().includes(lower);
          const productHit = (o?.products || []).some((it) => {
            const name = it?.product?.name || '';
            return String(name).toLowerCase().includes(lower);
          });
          return customerHit || productHit;
        })
      );
    }

    return res.status(200).json(orders);

  } catch (error) {
    return res.status(500).json({ message: 'Error fetching orders', error: error.message });
  }
};


export const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowed = ['Pending', 'Approve', 'Processing', 'Shipping', 'Cancel'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: 'Invalid order status' });
    }


    const updated = await Order.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    ).populate('products.product');

    if (!updated) return res.status(404).json({ message: 'Order not found' });

    return res.status(200).json(updated);
  } catch (error) {
    return res.status(500).json({ message: 'Error updating order status', error: error.message });
  }
};

export const getOrderStats = async (req, res) => {
  try {
    const { timeRange, search, startDate, endDate } = req.query || {};

    const match = {};
    const explicitRange = parseDateRange({ startDate, endDate });
    const createdAtRange = explicitRange || parseTimeRange(timeRange);
    if (createdAtRange) {
      match.createdAt = createdAtRange;
    }

    const q = String(search || '').trim();

    if (q) {
      // Customer name can be counted in Mongo.
      match['customer.name'] = { $regex: q, $options: 'i' };
    }


    const baseFilter = match;

    // For product name search, we count based on orders with populated products.
    // This keeps logic consistent with getOrders filtering.
    if (q) {
      const orders = await Order.find(match).populate('products.product');
      const lower = q.toLowerCase();

      const filtered = orders.filter((o) => {
        const customerHit = String(o?.customer?.name || '').toLowerCase().includes(lower);
        const productHit = (o?.products || []).some((it) => {
          const name = it?.product?.name || '';
          return String(name).toLowerCase().includes(lower);
        });
        return customerHit || productHit;
      });

      const byStatus = (s) => filtered.filter((o) => o?.status === s).length;

      return res.status(200).json({
        totalOrders: filtered.length,
        pendingCount: byStatus('Pending'),
        approveCount: byStatus('Approve'),
        processingCount: byStatus('Processing'),
        shippingCount: byStatus('Shipping'),
        cancelCount: byStatus('Cancel'),
      });
    }

    const [pendingCount, approveCount, processingCount, shippingCount, cancelCount, totalOrders] = await Promise.all([
      Order.countDocuments({ ...baseFilter, status: 'Pending' }),
      Order.countDocuments({ ...baseFilter, status: 'Approve' }),
      Order.countDocuments({ ...baseFilter, status: 'Processing' }),
      Order.countDocuments({ ...baseFilter, status: 'Shipping' }),
      Order.countDocuments({ ...baseFilter, status: 'Cancel' }),
      Order.countDocuments(baseFilter),
    ]);

    return res.status(200).json({
      totalOrders,
      pendingCount,
      approveCount,
      processingCount,
      shippingCount,
      cancelCount,
    });

  } catch (error) {
    return res.status(500).json({ message: 'Error fetching order stats', error: error.message });
  }
};

export const getPendingCount = async (_req, res) => {
  try {
    const pendingCount = await Order.countDocuments({ status: 'Pending' });
    return res.status(200).json({ pendingCount });
  } catch (error) {
    return res.status(500).json({ message: 'Error fetching pending order count', error: error.message });
  }
};

export const createOrder = async (req, res) => {

  try {
    const {
      customer,
      products,
      totalPrice,
      paymentMethod,
    } = req.body || {};

    if (!customer || !customer.name || !customer.address || !customer.phone) {
      return res.status(400).json({ message: 'Customer details are required' });
    }

    if (!Array.isArray(products) || products.length === 0) {
      return res.status(400).json({ message: 'Products are required' });
    }

    const normalizedProducts = products.map((p) => ({
      product: p?.product,
      qty: Number(p?.quantity ?? p?.qty ?? 0),
    }));

    if (normalizedProducts.some((p) => !p.product || !Number.isFinite(p.qty) || p.qty < 1)) {
      return res.status(400).json({ message: 'Invalid product items' });
    }

    const paymentAllowed = ['COD', 'Bank Transfer', 'JazzCash', 'EasyPaisa'];
    if (!paymentAllowed.includes(paymentMethod)) {
      return res.status(400).json({ message: 'Invalid payment method' });
    }

    const priceNum = Number(totalPrice);
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      return res.status(400).json({ message: 'Invalid totalPrice' });
    }

    // Stock update (sequential to keep logic simple; can be optimized later)
    const orderProducts = [];
    for (const item of normalizedProducts) {
      const productDoc = await Product.findById(item.product);

      if (!productDoc) {
        return res.status(404).json({ message: `Product not found: ${item.product}` });
      }

      if (productDoc.stock < item.qty) {
        return res.status(400).json({ message: `Insufficient stock for ${productDoc.name}` });
      }

      productDoc.stock = productDoc.stock - item.qty;
      await productDoc.save();

      orderProducts.push({
        product: productDoc._id,
        qty: item.qty,
      });
    }

    const newOrder = await Order.create({
      customer: {
        name: String(customer.name).trim(),
        address: String(customer.address),
        phone: String(customer.phone).trim(),
      },
      products: orderProducts,
      totalPrice: priceNum,
      paymentMethod,
      status: 'Pending',
    });

    return res.status(201).json(newOrder);
  } catch (error) {
    return res.status(500).json({ message: 'Error creating order', error: error.message });
  }
};



