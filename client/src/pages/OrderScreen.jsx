import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Search, Printer } from 'lucide-react';
import Swal from 'sweetalert2';
import API from '../api/axios';
import Modal from '../components/Modal';

const resolveProductName = (p) => {
  const product = p?.product;
  return product?.name ?? 'N/A';
};

const resolveProductId = (p) => {
  const product = p?.product;
  return product?._id ?? null;
};

const resolveDateTime = (d) => {
  try {
    const date = d ? new Date(d) : null;
    if (!date) return '—';
    return date.toLocaleString();
  } catch {
    return '—';
  }
};

const resolveCity = (order) => {
  return order?.customer?.city ?? '—';
};

const resolveDiscountBadge = (order) => {
  const products = order?.products || [];

  const discountedItem = products.find((item) => {
    const prod = item?.product;
    if (!prod) return false;

    const percent = prod?.discountPercent ?? prod?.discountPercentage ?? prod?.discount;
    const hasDiscount = !!prod?.discountAvailable || (percent !== undefined && percent !== null && Number(percent) > 0);
    return hasDiscount;
  });

  if (!discountedItem) return null;

  const prod = discountedItem?.product;
  const percent = prod?.discountPercent ?? prod?.discountPercentage ?? prod?.discount;

  if (percent !== undefined && percent !== null && String(percent).trim() !== '' && Number(percent) > 0) {
    return { text: `${Number(percent)}% Off` };
  }

  return { text: 'Discounted' };
};

const OrderScreen = () => {
  const queryClient = useQueryClient();

  const [searchText, setSearchText] = useState('');

  // Date inputs (draft) + applied values (only update query on Filter)
  const [startDateInput, setStartDateInput] = useState(''); // YYYY-MM-DD
  const [endDateInput, setEndDateInput] = useState(''); // YYYY-MM-DD

  const [startDate, setStartDate] = useState(''); // applied
  const [endDate, setEndDate] = useState(''); // applied

  const {
    data: ordersData,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['orders', { searchText, startDate, endDate }],
    queryFn: async () => {
      const res = await API.get('/orders', {
        params: {
          search: searchText || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        },
      });
      return res.data;
    },
    refetchInterval: 30000,
  });

  const {
    data: orderStatsData,
    isLoading: orderStatsLoading,
  } = useQuery({
    queryKey: ['orderStats', { searchText, startDate, endDate }],
    queryFn: async () => {
      const res = await API.get('/orders/stats', {
        params: {
          search: searchText || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        },
      });
      return res.data;
    },
    refetchInterval: 30000,
  });

  const orders = ordersData || [];

  const stats = orderStatsData || {
    totalOrders: 0,
    pendingCount: 0,
    approveCount: 0,
    processingCount: 0,
    cancelCount: 0,
    shippingCount: 0,
  };

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const openDetails = (order) => {
    setSelectedOrder(order);
    setModalOpen(true);
  };

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }) => {
      const res = await API.put(`/orders/${id}/status`, { status });
      return res.data;
    },
    onSuccess: () => {
      Swal.fire({
        title: 'Updated!',
        text: 'Order status updated successfully.',
        icon: 'success',
        confirmButtonColor: '#333366',
        timer: 1200,
        showConfirmButton: false,
      });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['orderStats'] });
    },
    onError: (err) => {
      Swal.fire('Error', err?.response?.data?.message || 'Something went wrong', 'error');
    },
  });

  const totalProductsForOrder = useMemo(() => {
    if (!selectedOrder) return 0;
    return (selectedOrder?.products || []).reduce((acc, item) => acc + (item?.qty || 0), 0);
  }, [selectedOrder]);

  const invoiceRef = useRef(null);

  const handlePrintInvoice = () => {
    // Allow the invoice markup to be present before printing
    setTimeout(() => {
      window.print();
    }, 50);
  };

  useEffect(() => {
    if (!modalOpen) return;
    if (!invoiceRef.current) return;
  }, [modalOpen]);

  const STATUS_OPTIONS = ['Pending', 'Approve', 'Processing', 'Shipping', 'Cancel'];



  return (
    <div className="p-8 bg-gray-50 min-h-screen">
      <div className="flex flex-col gap-2 mb-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-black text-primary">Orders</h1>

            {/* Stats */}
            <div className="flex flex-wrap items-center gap-2">
              {[
                { label: 'Total', value: stats?.totalOrders ?? 0, cls: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
                { label: 'Pending', value: stats?.pendingCount ?? 0, cls: 'bg-gray-100 text-gray-700 border-gray-200' },
                { label: 'Approved', value: stats?.approveCount ?? 0, cls: 'bg-blue-100 text-blue-700 border-blue-200' },
                { label: 'Processing', value: stats?.processingCount ?? 0, cls: 'bg-purple-100 text-purple-700 border-purple-200' },
                { label: 'Shipping', value: stats?.shippingCount ?? 0, cls: 'bg-green-100 text-green-700 border-green-200' },
                { label: 'Cancelled', value: stats?.cancelCount ?? 0, cls: 'bg-red-100 text-red-700 border-red-200' },
              ].map((b) => (
                <span
                  key={b.label}
                  className={`px-3 py-1 rounded-full text-xs font-black border ${b.cls} ${orderStatsLoading ? 'opacity-70' : ''}`}
                >
                  {b.label}: {orderStatsLoading ? '—' : b.value}
                </span>
              ))}
            </div>
          </div>

          <div className="relative w-72">
            <Search className="absolute left-3 top-3 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search orders..."
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none bg-white shadow-sm cursor-text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </div>
        </div>

        {/* Filter row */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-4">
          <div className="flex flex-col md:flex-row md:items-end gap-3 justify-between">
            <div className="flex flex-col md:flex-row md:items-end gap-3">
              <div>
                <div className="text-xs font-black uppercase tracking-wider text-gray-400 mb-1">Start Date</div>
                <input
                  type="date"
                  value={startDateInput}
                  onChange={(e) => setStartDateInput(e.target.value)}
                  className="p-2 border border-gray-200 rounded-xl bg-white outline-none focus:ring-2 focus:ring-primary cursor-pointer"
                />
              </div>
              <div>
                <div className="text-xs font-black uppercase tracking-wider text-gray-400 mb-1">End Date</div>
                <input
                  type="date"
                  value={endDateInput}
                  onChange={(e) => setEndDateInput(e.target.value)}
                  className="p-2 border border-gray-200 rounded-xl bg-white outline-none focus:ring-2 focus:ring-primary cursor-pointer"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="px-5 py-2 rounded-xl bg-primary text-white text-sm font-black cursor-pointer hover:opacity-95"
                  onClick={() => {
                    setStartDate(startDateInput);
                    setEndDate(endDateInput);
                  }}
                >
                  Filter
                </button>

                <button
                  type="button"
                  className="px-4 py-2 rounded-xl border border-gray-200 bg-white text-sm font-bold cursor-pointer hover:bg-gray-50"
                  onClick={() => {
                    setStartDateInput('');
                    setEndDateInput('');
                    setStartDate('');
                    setEndDate('');
                  }}
                >
                  Clear Filter
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="p-4 text-xs font-black text-gray-400 uppercase hidden sm:table-cell">Sr No.</th>
                <th className="p-4 text-xs font-black text-gray-400 uppercase">Date &amp; Time</th>
                <th className="p-4 text-xs font-black text-gray-400 uppercase">Customer Name</th>
                <th className="p-4 text-xs font-black text-gray-400 uppercase hidden sm:table-cell">City</th>
                <th className="p-4 text-xs font-black text-gray-400 uppercase">Product Name</th>
                <th className="p-4 text-xs font-black text-gray-400 uppercase">Total Price</th>
                <th className="p-4 text-xs font-black text-gray-400 uppercase">Status (Dropdown)</th>
                <th className="p-4 text-xs font-black text-gray-400 uppercase text-center">Actions (View)</th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td className="p-6 text-center font-bold text-gray-400" colSpan={7}>
                    Loading...
                  </td>
                </tr>
              ) : isError ? (
                <tr>
                  <td className="p-6 text-center font-bold text-red-500" colSpan={7}>
                    Something went wrong
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td className="p-6 text-center font-bold text-gray-400" colSpan={7}>
                    No orders found
                  </td>
                </tr>
              ) : (
                orders.map((order, idx) => {
                  const customerName = order?.customer?.name ?? 'N/A';
                  const firstProduct = order?.products?.[0];
                  const productName = resolveProductName(firstProduct);
                  const city = resolveCity(order);

                  const isPending = (order?.status ?? 'Pending') === 'Pending';
                  const discountBadge = resolveDiscountBadge(order);
                  const totalPrice = Number(order?.totalPrice ?? 0);

                  return (
                    <tr
                      key={order?._id}
                      className={`border-b border-gray-50 transition-colors ${isPending ? 'bg-gray-100' : 'hover:bg-gray-50/50'}`}
                    >
                      <td className="p-4 font-bold text-gray-600 hidden sm:table-cell">{String(idx + 1).padStart(2, '0')}</td>

                      <td className="p-4 font-bold text-gray-500">{resolveDateTime(order?.createdAt)}</td>

                      <td className="p-4 font-bold text-primary">{customerName}</td>

                      <td className="p-4 font-bold text-gray-700 hidden sm:table-cell">{city}</td>

                      <td className="p-4 font-bold hidden lg:table-cell">{productName}</td>

                      <td className="p-4 font-bold text-gray-500">
                        <div className="flex items-center gap-2">
                          <span>Rs. {totalPrice}</span>
                          {discountBadge && (
                            <span className="bg-green-100 text-green-700 border border-green-200 text-[11px] font-black px-2 py-0.5 rounded-full whitespace-nowrap">
                              {discountBadge.text}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="p-4">
                        <select
                          value={order?.status ?? 'Pending'}
                          onChange={(e) => {
                            e.stopPropagation();
                            const nextStatus = e.target.value;
                            updateStatusMutation.mutate({ id: order?._id, status: nextStatus });
                          }}
                          className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none cursor-pointer"
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="p-4">
                        <div className="flex justify-center gap-3">
                          <button
                            type="button"
                            className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              openDetails(order);
                            }}
                          >
                            <Eye size={18} />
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
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={selectedOrder ? 'Order Details' : 'Order Details'}
      >
        <div className="space-y-4 max-w-5xl mx-auto w-[95%] sm:w-full overflow-y-auto">
          {/* Print CSS */}
          <style>{`
            @media print {
              body * {
                visibility: hidden !important;
              }
              #invoice-print-root, #invoice-print-root * {
                visibility: visible !important;
              }
              #invoice-print-root {
                position: absolute;
                left: 0;
                top: 0;
                width: 100%;
              }
              .no-print { display: none !important; }
            }
          `}</style>

          <div className="flex items-start justify-between gap-4 no-print">
            <div>
              <div className="text-primary font-black">Order Details</div>
              <div className="text-sm text-gray-500 font-bold">{selectedOrder?.customer?.name ?? '—'}</div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handlePrintInvoice}
                className="p-3 rounded-xl border border-gray-100 bg-white hover:bg-gray-50 cursor-pointer"
              >
                <span className="flex items-center gap-2 font-black text-primary">
                  <Printer size={18} />
                  Print Invoice
                </span>
              </button>

              <div className="w-16 h-16 rounded-xl border border-gray-100 overflow-hidden flex items-center justify-center bg-gray-50">
                <div className="text-2xl font-black text-[#333366]">🧾</div>
              </div>
            </div>
          </div>

          <div id="invoice-print-root" ref={invoiceRef} className="space-y-4">
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-primary font-black text-lg">Invoice</div>
                  <div className="text-sm text-gray-500 font-bold mt-1">Order ID: {selectedOrder?._id ?? '—'}</div>
                  <div className="text-sm text-gray-500 font-bold">Order Date: {resolveDateTime(selectedOrder?.createdAt)}</div>
                </div>

                <div className="text-right">
                  <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Payment</div>
                  <div className="font-bold text-[#333366]">{selectedOrder?.paymentMethod ?? '—'}</div>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-gray-500 font-bold uppercase tracking-widest">Customer Name</div>
                  <div className="font-bold text-gray-700">{selectedOrder?.customer?.name ?? '—'}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 font-bold uppercase tracking-widest">Phone</div>
                  <div className="font-bold text-gray-700">{selectedOrder?.customer?.phone ?? '—'}</div>
                </div>
                <div className="sm:col-span-2">
                  <div className="text-xs text-gray-500 font-bold uppercase tracking-widest">Full Address</div>
                  <div className="font-bold text-gray-700">{selectedOrder?.customer?.address ?? '—'}</div>
                </div>
              </div>

              <div className="mt-6">
                <div className="text-primary font-black mb-3">Products</div>
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr>
                      <th className="p-2 text-xs font-black text-gray-400 uppercase border-b border-gray-200">Product</th>
                      <th className="p-2 text-xs font-black text-gray-400 uppercase border-b border-gray-200">Qty</th>
                      <th className="p-2 text-xs font-black text-gray-400 uppercase border-b border-gray-200 text-right">Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedOrder?.products || []).map((p, i) => {
                      const prod = p?.product;
                      const unit = prod?.discountAvailable
                        ? Number(prod?.discountedPrice ?? prod?.salePrice ?? 0)
                        : Number(prod?.salePrice ?? 0);
                      const qty = Number(p?.qty ?? 0);
                      const lineTotal = unit * qty;

                      return (
<tr key={resolveProductId(p) ?? `prod-${p?.qty}-${i}`}>
                          <td className="p-2 font-bold text-gray-700">{resolveProductName(p)}</td>
                          <td className="p-2 font-bold text-gray-700">{qty}</td>
                          <td className="p-2 font-bold text-gray-700 text-right">Rs. {lineTotal.toFixed(2)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                <div className="flex items-center justify-between gap-4 mt-4 border-t border-gray-200 pt-3">
                  <div className="font-bold text-gray-700">Total Bill</div>
                  <div className="font-black text-[#333366]">Rs. {(selectedOrder?.totalPrice ?? 0).toFixed(2)}</div>
                </div>

                <div className="mt-2 text-xs text-gray-400 font-bold">Total Items: {totalProductsForOrder}</div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-2xl border border-gray-100 p-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-gray-500 font-bold uppercase tracking-widest">Order Status</div>
                  <div className="font-bold text-[#333366]">{selectedOrder?.status ?? 'Pending'}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 font-bold uppercase tracking-widest">Last Updated</div>
                  <div className="font-bold text-gray-700">{resolveDateTime(selectedOrder?.updatedAt)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default OrderScreen;

