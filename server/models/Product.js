import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  purchasePrice: { type: Number, required: true },
  salePrice: { type: Number, required: true },
  stock: { type: Number, required: true },

  category: { type: String, default: 'Hoodies' },
  images: [String],

  // Discount logic
  discountAvailable: { type: Boolean, default: false },
  discountType: { type: String, enum: ['percentage', 'fixed'], default: 'percentage' },
  discountValue: { type: Number, default: 0 },
  discountedPrice: { type: Number, default: 0 },

  reorderLevel: { type: Number, default: 10 },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model('Product', productSchema);

