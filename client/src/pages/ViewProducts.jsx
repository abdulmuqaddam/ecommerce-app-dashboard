import { useEffect, useMemo, useState } from 'react';
import { Search, Eye, Edit, Trash2, AlertCircle, Image as ImageIcon } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Swal from 'sweetalert2';
import API from '../api/axios';
import Modal from '../components/Modal';

const ViewProducts = () => {
  const [searchTerm, setSearchTerm] = useState('');


  const queryClient = useQueryClient();

  const {
    data: productsData,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      const res = await API.get('/products/all');
      return res.data;
    },
  });

  const [viewOpen, setViewOpen] = useState(false);
  const [viewProduct, setViewProduct] = useState(null);

  const [editOpen, setEditOpen] = useState(false);
  const [editProductId, setEditProductId] = useState(null);

  const [editForm, setEditForm] = useState({
    name: '',
    description: '',
    purchasePrice: '',
    salePrice: '',
    stock: '',
    category: '',
    discountAvailable: false,
    discountType: 'percentage',
    discountValue: '',
  });

  const resolveImage = (product) => {
    const img = product?.images?.[0];
    if (!img) return 'https://via.placeholder.com/50';
    if (typeof img === 'string' && img.startsWith('http')) return img;
    return `http://localhost:5000/${String(img).replace('\\', '/')}`;
  };

  useEffect(() => {
    if (!editOpen) return;
    if (!editProductId) return;

    // pre-fill form when the selected product is available
    const p = (productsData || []).find((x) => x._id === editProductId);
    if (!p) return;

    const next = {
      name: p?.name ?? '',
      description: p?.description ?? '',
      purchasePrice: p?.purchasePrice ?? '',
      salePrice: p?.salePrice ?? '',
      stock: p?.stock ?? '',
      category: p?.category ?? '',
      discountAvailable: Boolean(p?.discountAvailable),
      discountType: p?.discountType ?? 'percentage',
      discountValue: p?.discountValue ?? '',
    };

    // prefill form (defer state update to avoid react-hooks lint rule)
    queueMicrotask(() => {
      setEditForm(next);
    });
  }, [editOpen, editProductId, productsData]);


  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const res = await API.delete(`/products/${id}`);
      return res.data;
    },
    onSuccess: () => {
      Swal.fire({
        title: 'Deleted!',
        text: 'Product deleted successfully.',
        icon: 'success',
        confirmButtonColor: '#333366',
        timer: 1200,
        showConfirmButton: false,
      });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (err) => {
      Swal.fire('Error', err?.response?.data?.message || 'Something went wrong', 'error');
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }) => {
      const res = await API.put(`/products/${id}`, payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data;
    },
    onSuccess: () => {
      Swal.fire({
        title: 'Updated!',
        text: 'Product updated successfully.',
        icon: 'success',
        confirmButtonColor: '#333366',
        timer: 1200,
        showConfirmButton: false,
      });
      setEditOpen(false);
      setEditProductId(null);
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (err) => {
      Swal.fire('Error', err?.response?.data?.message || 'Something went wrong', 'error');
    },
  });

  const products = productsData || [];

  const filtered = useMemo(() => {
    if (!searchTerm.trim()) return products;
    const t = searchTerm.toLowerCase();
    return products.filter((p) => (p.name || '').toLowerCase().includes(t));
  }, [products, searchTerm]);

  const discountedFor = (p) => {
    const discounted = p?.discountAvailable ? p?.discountedPrice ?? p?.salePrice : p?.salePrice;
    return Number(discounted);
  };

  const discountedPriceForForm = useMemo(() => {
    const sale = Number(editForm.salePrice || 0);
    const discVal = Number(editForm.discountValue || 0);
    if (!editForm.discountAvailable) return sale;
    if (editForm.discountType === 'percentage') return sale - (sale * discVal) / 100;
    return sale - discVal;
  }, [editForm.discountAvailable, editForm.discountType, editForm.discountValue, editForm.salePrice]);

  const onSubmitEdit = (e) => {
    e.preventDefault();
    if (!editProductId) return;

    const formPayload = new FormData();
    formPayload.append('name', editForm.name);
    formPayload.append('description', editForm.description);
    formPayload.append('purchasePrice', editForm.purchasePrice);
    formPayload.append('salePrice', editForm.salePrice);
    formPayload.append('stock', editForm.stock);
    formPayload.append('category', editForm.category);
    formPayload.append('discountAvailable', editForm.discountAvailable ? 'true' : 'false');
    formPayload.append('discountType', editForm.discountType === 'fixed' ? 'fixed' : 'percentage');
    formPayload.append('discountValue', editForm.discountValue || '0');

    updateMutation.mutate({ id: editProductId, payload: formPayload });
  };

  return (
    <div className="p-8 bg-gray-50 min-h-screen">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-black text-primary">All Products</h1>
          <p className="text-gray-500 text-sm font-bold uppercase tracking-wider">
            Total Uploaded: <span className="text-secondary">{products.length}</span>
          </p>
        </div>

        <div className="relative w-72">
          <Search className="absolute left-3 top-3 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search products..."
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none bg-white shadow-sm cursor-text"
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="p-4 text-xs font-black text-gray-400 uppercase">Sr No.</th>
              <th className="p-4 text-xs font-black text-gray-400 uppercase">Image</th>
              <th className="p-4 text-xs font-black text-gray-400 uppercase">Name</th>
              <th className="p-4 text-xs font-black text-gray-400 uppercase">Category</th>
              <th className="p-4 text-xs font-black text-gray-400 uppercase">Stock</th>
              <th className="p-4 text-xs font-black text-gray-400 uppercase">Original Price</th>
              <th className="p-4 text-xs font-black text-gray-400 uppercase">Discounted Price</th>
              <th className="p-4 text-xs font-black text-gray-400 uppercase text-center">Actions</th>
            </tr>
          </thead>

          <tbody>
            {isLoading ? (
              <tr>
                <td className="p-6 text-center font-bold text-gray-400" colSpan={8}>
                  Loading...
                </td>
              </tr>
            ) : isError ? (
              <tr>
                <td className="p-6 text-center font-bold text-red-500" colSpan={8}>
                  Something went wrong
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td className="p-6 text-center font-bold text-gray-400" colSpan={8}>
                  No products found
                </td>
              </tr>
            ) : (
              filtered.map((p, idx) => {
                return (
                  <tr key={p._id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                    <td className="p-4 font-bold text-gray-600">{String(idx + 1).padStart(2, '0')}</td>

                    <td className="p-4">
                      <img
                        src={resolveImage(p)}
                        alt={p.name}
                        className="w-12 h-12 rounded-lg object-cover border border-gray-100"
                      />
                    </td>

                    <td className="p-4 font-bold text-primary">{p.name}</td>
                    <td className="p-4 font-bold">{p?.category ?? 'Hoodies'}</td>

                    <td className="p-4 font-bold">
                      <div className="flex items-center gap-2">
                        {p.stock}
                        {typeof p.stock === 'number' && p.stock <= (p.reorderLevel || 10) ? (
                          <span className="text-red-500" title="Low Stock Alert">
                            <AlertCircle size={14} />
                          </span>
                        ) : null}
                      </div>
                    </td>

                    <td className="p-4 font-bold text-gray-500">Rs. {p.salePrice}</td>
                    <td className="p-4 font-bold text-[#333366]">Rs. {discountedFor(p).toFixed(2)}</td>

                    <td className="p-4">
                      <div className="flex justify-center gap-3">
                        <button
                          type="button"
                          className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg cursor-pointer"
                          onClick={() => {
                            setViewProduct(p);
                            setViewOpen(true);
                          }}
                        >
                          <Eye size={18} />
                        </button>

                        <button
                          type="button"
                          className="p-2 text-green-500 hover:bg-green-50 rounded-lg cursor-pointer"
                          onClick={() => {
                            setEditProductId(p._id);
                            setEditOpen(true);
                          }}
                        >
                          <Edit size={18} />
                        </button>

                        <button
                          type="button"
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                          disabled={deleteMutation.isPending}
                          onClick={() => {
                            Swal.fire({
                              title: 'Delete?',
                              text: 'This will delete the product.',
                              icon: 'warning',
                              showCancelButton: true,
                              confirmButtonColor: '#333366',
                              confirmButtonText: 'Yes, Delete',
                            }).then((r) => {
                              if (r.isConfirmed) deleteMutation.mutate(p._id);
                            });
                          }}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <Modal open={viewOpen} onClose={() => setViewOpen(false)}>
        <div className="space-y-4 max-w-5xl mx-auto">
          <div className="flex items-start justify-between gap-4">

            <div>
              <div className="text-primary font-black">Product Details</div>
              <div className="text-sm text-gray-500 font-bold">{viewProduct?.name}</div>
            </div>
            <div className="w-16 h-16 rounded-xl border border-gray-100 overflow-hidden flex items-center justify-center bg-gray-50">
              {viewProduct?.images?.length ? (
                <img src={resolveImage(viewProduct)} alt={viewProduct?.name} className="w-full h-full object-cover" />
              ) : (
                <ImageIcon size={18} className="text-gray-400" />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="text-xs text-gray-500 font-bold uppercase tracking-widest">Full Description</div>
              <div className="font-bold text-gray-700">{viewProduct?.description}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 font-bold uppercase tracking-widest">Category</div>
              <div className="font-bold text-gray-700">{viewProduct?.category ?? 'Hoodies'}</div>
            </div>

            <div>
              <div className="text-xs text-gray-500 font-bold uppercase tracking-widest">Purchase Price</div>
              <div className="font-bold text-gray-700">Rs. {viewProduct?.purchasePrice}</div>
            </div>

            <div>
              <div className="text-xs text-gray-500 font-bold uppercase tracking-widest">Sale Price</div>
              <div className="font-bold text-gray-700">Rs. {viewProduct?.salePrice}</div>
            </div>

            <div>
              <div className="text-xs text-gray-500 font-bold uppercase tracking-widest">Stock</div>
              <div className="font-bold text-gray-700">{viewProduct?.stock}</div>
            </div>

            <div>
              <div className="text-xs text-gray-500 font-bold uppercase tracking-widest">Discount Type</div>
              <div className="font-bold text-gray-700">{viewProduct?.discountType}</div>
            </div>

            <div>
              <div className="text-xs text-gray-500 font-bold uppercase tracking-widest">Discount Value</div>
              <div className="font-bold text-gray-700">
                {viewProduct?.discountType === 'percentage'
                  ? `${viewProduct?.discountValue}%`
                  : `Rs. ${viewProduct?.discountValue}`}
              </div>

            </div>

            <div>
              <div className="text-xs text-gray-500 font-bold uppercase tracking-widest">Discounted Price</div>
              <div className="font-bold text-[#333366]">Rs. {Number(viewProduct?.discountedPrice ?? viewProduct?.salePrice).toFixed(2)}</div>
            </div>
          </div>
        </div>
      </Modal>

      <Modal open={editOpen} onClose={() => setEditOpen(false)}>
        <form onSubmit={onSubmitEdit} className="space-y-4 max-h-[90vh] overflow-y-auto">
          <div className="text-primary font-black">Update Product</div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">Product Name</label>
              <input
                type="text"
                value={editForm.name}
                placeholder="e.g. Premium Winter Hoodie"
                className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all cursor-text"
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">Category</label>
              <input
                type="text"
                value={editForm.category}
                placeholder="Category"
                className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none cursor-text"
                onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">Description</label>
              <textarea
                rows="4"
                value={editForm.description}
                placeholder="Describe the quality, material, and fit..."
                className="w-full p-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all cursor-text"
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">Purchase (Rs)</label>
              <input
                type="number"
                value={editForm.purchasePrice}
                placeholder="1500"
                className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none cursor-text"
                onChange={(e) => setEditForm({ ...editForm, purchasePrice: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">Sale (Rs)</label>
              <input
                type="number"
                value={editForm.salePrice}
                placeholder="2500"
                className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none cursor-text"
                onChange={(e) => setEditForm({ ...editForm, salePrice: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">Stock</label>
              <input
                type="number"
                value={editForm.stock}
                placeholder="50"
                className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none cursor-text"
                onChange={(e) => setEditForm({ ...editForm, stock: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">Discount Type</label>
              <select
                value={editForm.discountType}
                onChange={(e) => setEditForm({ ...editForm, discountType: e.target.value })}
                className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none cursor-pointer"
              >
                <option value="percentage">percentage</option>
                <option value="fixed">fixed</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">Discount Value</label>
              <input
                type="number"
                value={editForm.discountValue}
                placeholder={editForm.discountType === 'percentage' ? '10' : '200'}
                className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none cursor-text"
                onChange={(e) => setEditForm({ ...editForm, discountValue: e.target.value })}
              />
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-center justify-between gap-4 border border-gray-100 rounded-2xl p-4 bg-gray-50">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1 ml-1">Discount Available</label>
                  <div className="text-xs text-gray-500 font-bold ml-1">Toggle to apply discount</div>
                </div>

                <button
                  type="button"
                  onClick={() => setEditForm({ ...editForm, discountAvailable: !editForm.discountAvailable })}
                  className={`w-12 h-7 rounded-full transition-all relative ${
                    editForm.discountAvailable ? 'bg-secondary' : 'bg-gray-200'
                  } cursor-pointer`}
                >
                  <span
                    className={`absolute top-1/2 -translate-y-1/2 left-1 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                      editForm.discountAvailable ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  ></span>
                </button>
              </div>

              {editForm.discountAvailable && (
                <div className="flex items-center justify-between gap-4 mt-4">
                  <div className="text-sm font-bold text-gray-700">Final Price</div>
                  <div className="text-lg font-black text-[#333366]">Rs. {Math.max(0, discountedPriceForForm).toFixed(2)}</div>
                </div>
              )}
            </div>
          </div>

          <button
            disabled={updateMutation.isPending}
            type="submit"
            className="w-full bg-secondary text-primary py-3 rounded-xl font-black hover:shadow-xl transition-all active:scale-95 disabled:bg-gray-300 disabled:cursor-not-allowed cursor-pointer"
          >
            {updateMutation.isPending ? 'UPDATING...' : 'UPDATE PRODUCT'}
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default ViewProducts;



