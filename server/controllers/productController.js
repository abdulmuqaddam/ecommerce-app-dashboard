import Product from '../models/Product.js';

export const addProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      purchasePrice,
      salePrice,
      stock,
      category,
      discountAvailable,
      discountType,
      discountValue,
    } = req.body;

    // Images ke paths array mein convert karein
    const files = req.files || [];
    const imagePaths = files.map((file) => file.path);

    const sale = Number(salePrice);
    const discVal = discountValue === undefined || discountValue === '' ? 0 : Number(discountValue);

    let discountedPrice = sale;
    if (discountAvailable === 'true' || discountAvailable === true) {
      if (discountType === 'percentage') {
        discountedPrice = sale - (sale * discVal) / 100;
      } else {
        discountedPrice = sale - discVal;
      }
    }

    const newProduct = new Product({
      name,
      description,
      purchasePrice,
      salePrice,
      stock,
      category,
      images: imagePaths,
      discountAvailable: discountAvailable === 'true' || discountAvailable === true,
      discountType: discountType || 'percentage',
      discountValue: discVal,
      discountedPrice: discountedPrice < 0 ? 0 : discountedPrice,
    });

    await newProduct.save();
    res.status(201).json({ message: 'Product added successfully', product: newProduct });
  } catch (error) {
    res.status(500).json({ message: 'Error adding product', error: error.message });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      purchasePrice,
      salePrice,
      stock,
      category,
      discountAvailable,
      discountType,
      discountValue,
    } = req.body;

    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const sale = salePrice !== undefined ? Number(salePrice) : Number(product.salePrice);
    const discVal = discountValue === undefined || discountValue === '' ? 0 : Number(discountValue);

    let discountedPrice = sale;
    const discEnabled = discountAvailable === 'true' || discountAvailable === true;
    if (discEnabled) {
      if (discountType === 'percentage') {
        discountedPrice = sale - (sale * discVal) / 100;
      } else {
        discountedPrice = sale - discVal;
      }
    }

    const files = req.files || [];
    const imagePaths = files.map((file) => file.path);

    product.name = name ?? product.name;
    product.description = description ?? product.description;
    product.purchasePrice = purchasePrice ?? product.purchasePrice;
    product.salePrice = salePrice ?? product.salePrice;
    product.stock = stock ?? product.stock;
    product.category = category ?? product.category;

    if (files.length) {
      product.images = imagePaths;
    }

    product.discountAvailable = discEnabled;
    product.discountType = discountType || product.discountType;
    product.discountValue = discVal;
    product.discountedPrice = discountedPrice < 0 ? 0 : discountedPrice;

    await product.save();
    return res.status(200).json({ message: 'Product updated successfully', product });
  } catch (error) {
    return res.status(500).json({ message: 'Error updating product', error: error.message });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Product not found' });
    return res.status(200).json({ message: 'Product deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: 'Error deleting product', error: error.message });
  }
};

export const getProducts = async (_req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    return res.status(200).json(products);
  } catch (error) {
    return res.status(500).json({ message: 'Error fetching products', error: error.message });
  }
};
