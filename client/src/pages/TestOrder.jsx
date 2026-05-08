import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Package, Plus, Search, Truck, CreditCard } from 'lucide-react';
import Swal from 'sweetalert2';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';

const PAYMENT_METHODS = ['COD', 'Bank Transfer', 'JazzCash', 'EasyPaisa'];

const TestOrder = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const {
    data: productsData,
    isLoading: productsLoading,
    isError: productsError,
  } = useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      const res = await API.get('/products/all');
      return res.data;
    },
    refetchInterval: 30000,
  });

  const products = productsData || [];

  const [searchTerm, setSearchTerm] = useState('');
  const filtered = useMemo(() => {
    if (!searchTerm.trim()) return products;
    const t = searchTerm.toLowerCase();
    return products.filter((p) => (p?.name || '').toLowerCase().includes(t));
  }, [products, searchTerm]);

  const [selectedProductId, setSelectedProductId] = useState('');
  const [qty, setQty] = useState(1);

  const selectedProduct = useMemo(() => {
    if (!selectedProductId) return null;
    return products.find((p) => String(p?._id) === String(selectedProductId)) || null;
  }, [products, selectedProductId]);

  const [cart, setCart] = useState([]); // [{productId, quantity}]

  const cartTotalPrice = useMemo(() => {
    // Using discountedPrice if available like other pages
    return cart.reduce((acc, item) => {
      const p = products.find((x) => String(x?._id) === String(item.productId));
      if (!p) return acc;
      const unit = p?.discountAvailable ? Number(p?.discountedPrice ?? p?.salePrice) : Number(p?.salePrice ?? 0);
      return acc + unit * Number(item.quantity || 0);
    }, 0);
  }, [cart, products]);

  const cartCount = useMemo(() => cart.reduce((acc, x) => acc + Number(x.quantity || 0), 0), [cart]);

  useEffect(() => {
    // If selected product is deleted/changed after fetch, keep quantity sane
    if (selectedProduct && Number(qty) > Number(selectedProduct?.stock ?? 0)) {
      setQty(Number(selectedProduct?.stock ?? 0) || 1);
    }
  }, [selectedProduct, qty]);

  const addToCartMutation = useMutation({
    mutationFn: async () => {
      if (!selectedProductId) throw new Error('Select a product');
      const q = Number(qty);
      if (!Number.isFinite(q) || q < 1) throw new Error('Quantity must be at least 1');
      if (!selectedProduct) throw new Error('Product not found');
      if (q > Number(selectedProduct?.stock ?? 0)) {
        throw new Error(`Insufficient stock. Available: ${selectedProduct?.stock ?? 0}`);
      }

      return { productId: selectedProductId, quantity: q };
    },
    onSuccess: ({ productId, quantity }) => {
      setCart((prev) => {
        const existing = prev.find((x) => String(x.productId) === String(productId));
        if (!existing) return [...prev, { productId, quantity }];
        // merge quantities
        return prev.map((x) => (String(x.productId) === String(productId) ? { ...x, quantity: x.quantity + quantity } : x));
      });

      Swal.fire({
        title: 'Added to cart',
        text: 'Product added successfully.',
        icon: 'success',
        confirmButtonColor: '#333366',
        timer: 1000,
        showConfirmButton: false,
      });
    },
    onError: (err) => {
      Swal.fire('Error', err?.message || 'Something went wrong', 'error');
    },
  });

  const updateCartQty = (productId, nextQty) => {
    const q = Number(nextQty);
    if (!Number.isFinite(q) || q < 1) return;

    const p = products.find((x) => String(x?._id) === String(productId));
    const max = Number(p?.stock ?? 0);

    if (q > max) {
      Swal.fire('Error', `Insufficient stock. Available: ${max}`, 'error');
      return;
    }

    setCart((prev) => prev.map((x) => (String(x.productId) === String(productId) ? { ...x, quantity: q } : x)));
  };

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((x) => String(x.productId) !== String(productId)));
  };

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD');

  const placeOrderMutation = useMutation({
    mutationFn: async () => {
      if (!customerName.trim()) throw new Error('Customer name is required');
      if (!customerPhone.trim()) throw new Error('Customer phone is required');
      if (!customerAddress.trim()) throw new Error('Full address is required');

      if (cart.length === 0) throw new Error('Add at least one product to cart');

      const payload = {
        customer: {
          name: customerName.trim(),
          address: customerAddress.trim(),
          phone: customerPhone.trim(),
        },
        products: cart.map((x) => ({ product: x.productId, quantity: Number(x.quantity) })),
        totalPrice: cartTotalPrice,
        paymentMethod,
      };

      const res = await API.post('/orders/create', payload);
      return res.data;
    },
    onSuccess: () => {
      Swal.fire({
        title: 'Order Placed!',
        text: 'Your order has been created successfully.',
        icon: 'success',
        confirmButtonColor: '#333366',
        timer: 1200,
        showConfirmButton: false,
      });

      queryClient.invalidateQueries({ queryKey: ['pendingOrdersCount'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      // Keep products in sync (stock changed)
      queryClient.invalidateQueries({ queryKey: ['products'] });

      navigate('/dashboard/orders');
    },
    onError: (err) => {
      Swal.fire('Error', err?.response?.data?.message || err?.message || 'Something went wrong', 'error');
    },
  });

  return (
    <div className="p-8 bg-gray-50 min-h-screen">
      <div className="max-w-6xl mx-auto bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="bg-primary p-6 text-white flex justify-between items-center">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Truck className="text-secondary" size={22} /> Test Order Placement
          </h2>
          <span className="bg-secondary/20 text-secondary px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest">
            Cart: {cartCount}
          </span>
        </div>

        <div className="p-6 md:p-10 grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Left Column: Product Selection */}
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between gap-4 mb-3">
                <div className="text-primary font-black flex items-center gap-2">
                  <Package size={18} /> Products
                </div>
                <div className="text-xs text-gray-500 font-bold">Available: {products.length}</div>
              </div>

              <div className="relative w-full">
                <Search className="absolute left-3 top-3 text-gray-400" size={18} />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search products..."
                  className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none bg-white shadow-sm cursor-text"
                />
              </div>

              <div className="mt-4 border border-gray-100 rounded-2xl p-4 bg-gray-50">
                {productsLoading ? (
                  <div className="text-gray-500 font-bold">Loading...</div>
                ) : productsError ? (
                  <div className="text-red-500 font-bold">Something went wrong</div>
                ) : filtered.length === 0 ? (
                  <div className="text-gray-500 font-bold">No products found</div>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-2">
                    {filtered.slice(0, 50).map((p) => {
                      const unit = p?.discountAvailable ? Number(p?.discountedPrice ?? p?.salePrice) : Number(p?.salePrice ?? 0);
                      const isSelected = String(p?._id) === String(selectedProductId);
                      return (
                        <button
                          key={p._id}
                          type="button"
                          onClick={() => {
                            setSelectedProductId(p._id);
                            setQty(1);
                          }}
                          className={`w-full flex items-center justify-between gap-4 p-3 rounded-xl transition-all cursor-pointer border ${
                            isSelected ? 'border-secondary/60 bg-secondary/10' : 'border-transparent hover:border-gray-200 hover:bg-white'
                          }`}
                        >
                          <div className="text-left">
                            <div className="font-bold text-primary">{p?.name}</div>
                            <div className="text-xs text-gray-500 font-bold">Stock: {p?.stock}</div>
                          </div>
                          <div className="text-right">
                            <div className="font-black text-[#333366]">Rs. {unit.toFixed(2)}</div>
                            <div className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Unit</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="border border-gray-100 rounded-2xl p-4 bg-gray-50">
              <div className="flex items-center justify-between gap-4 mb-3">
                <div className="text-primary font-black flex items-center gap-2">
                  <Plus size={18} /> Add to cart
                </div>
                <div className="text-xs text-gray-500 font-bold">Qty per item</div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">Selected Product</label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => {
                      setSelectedProductId(e.target.value);
                      setQty(1);
                    }}
                    className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none cursor-pointer"
                  >
                    <option value="">Select product</option>
                    {products.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p?.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">Quantity</label>
                  <input
                    type="number"
                    min={1}
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none cursor-text"
                    placeholder="1"
                  />
                  {selectedProduct && (
                    <div className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-2">
                      Max: {selectedProduct?.stock ?? 0}
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                disabled={addToCartMutation.isPending}
                onClick={() => addToCartMutation.mutate()}
                className="w-full bg-secondary text-primary py-4 rounded-xl font-black text-lg hover:shadow-xl transition-all active:scale-95 disabled:bg-gray-300 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-3 mt-4"
              >
                {addToCartMutation.isPending ? 'ADDING...' : 'ADD PRODUCT'}
              </button>
            </div>
          </div>

          {/* Right Column: Customer + Cart + Submit */}
          <div className="space-y-6">
            <div>
              <div className="text-primary font-black mb-3">Customer Details</div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">Customer Name</label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Ali Ahmed"
                    className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all cursor-text"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">Phone</label>
                  <input
                    type="text"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="e.g. 0300xxxxxxx"
                    className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all cursor-text"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">Full Address</label>
                  <textarea
                    rows="4"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="House/Street, City, Area"
                    className="w-full p-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all cursor-text"
                  />
                </div>
              </div>
            </div>

            <div className="border border-gray-100 rounded-2xl p-4 bg-gray-50">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div className="flex items-center gap-2 text-primary font-black">
                  <CreditCard size={18} /> Payment Method
                </div>
                <div className="text-xs text-gray-500 font-bold">Choose one</div>
              </div>

              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none cursor-pointer"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="border border-gray-100 rounded-2xl p-4 bg-gray-50">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div className="text-primary font-black">Cart</div>
                <div className="text-xs text-gray-500 font-bold">Items: {cart.length}</div>
              </div>

              {cart.length === 0 ? (
                <div className="text-gray-500 font-bold">Cart is empty. Add products first.</div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => {
                    const p = products.find((x) => String(x?._id) === String(item.productId));
                    const unit = p?.discountAvailable ? Number(p?.discountedPrice ?? p?.salePrice) : Number(p?.salePrice ?? 0);
                    const max = Number(p?.stock ?? 0);
                    return (
                      <div key={item.productId} className="flex items-center justify-between gap-4 border border-gray-100 rounded-2xl p-3 bg-white">
                        <div>
                          <div className="font-bold text-primary">{p?.name ?? 'N/A'}</div>
                          <div className="text-xs text-gray-500 font-bold">Unit: Rs. {unit.toFixed(2)}</div>
                          <div className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Max Stock: {max}</div>
                        </div>

                        <div className="text-right">
                          <div className="flex items-center gap-2 justify-end">
                            <input
                              type="number"
                              min={1}
                              value={item.quantity}
                              onChange={(e) => updateCartQty(item.productId, e.target.value)}
                              className="w-20 p-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none cursor-text"
                            />
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.productId)}
                              className="p-2 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                            >
                              ✕
                            </button>
                          </div>
                          <div className="font-black text-[#333366] mt-1">
                            Rs. {(unit * Number(item.quantity || 0)).toFixed(2)}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  <div className="flex items-center justify-between gap-4 mt-4 border-t border-gray-200 pt-3">
                    <div className="font-bold text-gray-700">Total Bill</div>
                    <div className="font-black text-[#333366]">Rs. {cartTotalPrice.toFixed(2)}</div>
                  </div>
                </div>
              )}
            </div>

            <button
              disabled={placeOrderMutation.isPending}
              type="button"
              onClick={() => placeOrderMutation.mutate()}
              className="w-full bg-secondary text-primary py-4 rounded-xl font-black text-lg hover:shadow-xl transition-all active:scale-95 disabled:bg-gray-300 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-3"
            >
              {placeOrderMutation.isPending ? 'PLACING ORDER...' : 'PLACE ORDER'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestOrder;

