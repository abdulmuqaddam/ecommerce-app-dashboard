import API from './axios';

export const fetchProducts = async () => {
  const res = await API.get('/products/all');
  return res.data;
};

export const addProduct = async (formData) => {
  const res = await API.post('/products/add', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

export const deleteProduct = async (id) => {
  const res = await API.delete(`/products/${id}`);
  return res.data;
};

