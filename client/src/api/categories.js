import API from './axios';

export const fetchCategories = async () => {
  const res = await API.get('/categories');
  return res.data;
};

export const addCategory = async (name) => {
  const res = await API.post('/categories', { name });
  return res.data;
};

