import mongoose from 'mongoose';

const orderProductSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    qty: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    customer: {
      name: { type: String, required: true, trim: true },
      address: { type: String, required: true },
      phone: { type: String, required: true, trim: true },
    },

    products: { type: [orderProductSchema], default: [] },

    totalPrice: { type: Number, required: true, min: 0 },

    status: {
      type: String,
      enum: ['Pending', 'Approve', 'Processing', 'Cancel'],
      default: 'Pending',
      index: true,
    },

    paymentMethod: {
      type: String,
      enum: ['COD', 'Bank Transfer', 'JazzCash', 'EasyPaisa'],
      required: true,
    },

    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.model('Order', orderSchema);

