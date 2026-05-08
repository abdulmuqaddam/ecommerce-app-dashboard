import express from 'express';
import { addProduct, getProducts, updateProduct, deleteProduct } from '../controllers/productController.js';
import { upload } from '../utils/multer.js';

const router = express.Router();

// 'images' wohi naam hona chahiye jo frontend ke FormData mein hai
router.post('/add', upload.array('images', 5), addProduct);
router.get('/all', getProducts);
router.put('/:id', upload.array('images', 5), updateProduct);
router.delete('/:id', deleteProduct);

export default router;
