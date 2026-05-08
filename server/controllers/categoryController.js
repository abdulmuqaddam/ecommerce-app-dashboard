import Category from '../models/Category.js';

export const addCategory = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Category name is required' });
    }

    const normalized = name.trim();

    const category = await Category.create({ name: normalized });
    return res.status(201).json({ message: 'Category added successfully', category });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ message: 'Category already exists' });
    }
    return res.status(500).json({ message: 'Error adding category', error: error.message });
  }
};

export const getCategories = async (_req, res) => {
  try {
    const categories = await Category.find().sort({ createdAt: -1 });
    return res.status(200).json(categories);
  } catch (error) {
    return res.status(500).json({ message: 'Error fetching categories', error: error.message });
  }
};

