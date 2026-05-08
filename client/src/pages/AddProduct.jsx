import { useMemo, useState } from 'react';
import {
  Package,
  PlusCircle,
  X,
  UploadCloud,
  Loader2,
  Plus,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';
import { fetchCategories, addCategory } from '../api/categories';
import Modal from '../components/Modal';

const AddProduct = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    purchasePrice: '',
    salePrice: '',
    stock: '',
    category: 'Hoodies',

    // Discount
    discountAvailable: false,
    discountType: 'percentage', // percentage | fixed
    discountValue: '',
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  });

  const categories = categoriesData || [];

  const { mutate: mutateAddCategory, isPending: isAddingCategory } = useMutation({
    mutationFn: (payload) => addCategory(payload.name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setIsCategoryModalOpen(false);
      setNewCategoryName('');
      Swal.fire({
        title: 'Success!',
        text: 'Category added successfully.',
        icon: 'success',
        confirmButtonColor: '#333366',
        timer: 1200,
        showConfirmButton: false,
      });
    },
    onError: (err) => {
      Swal.fire('Error', err?.response?.data?.message || 'Something went wrong', 'error');
    },
  });

  // Image Selection Logic
  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    const newImages = files.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));
    setImages([...images, ...newImages]);
  };

  const removeImage = (index) => {
    const filteredImages = images.filter((_, i) => i !== index);
    setImages(filteredImages);
  };

  const salePriceNum = Number(formData.salePrice || 0);
  const discountValueNum = Number(formData.discountValue || 0);

  const finalPrice = useMemo(() => {
    if (!formData.discountAvailable) return salePriceNum;
    if (!formData.discountType) return salePriceNum;

    if (formData.discountType === 'percentage') {
      return salePriceNum - (salePriceNum * discountValueNum) / 100;
    }
    return salePriceNum - discountValueNum;
  }, [formData.discountAvailable, formData.discountType, discountValueNum, salePriceNum]);

  // Form Submit Logic
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (images.length === 0) {
      return Swal.fire('Error', 'Please upload at least one image', 'error');
    }

    setLoading(true);

    // FormData create karna (Images + Text fields)
    const data = new FormData();
    data.append('name', formData.name);
    data.append('description', formData.description);
    data.append('purchasePrice', formData.purchasePrice);
    data.append('salePrice', formData.salePrice);
    data.append('stock', formData.stock);
    data.append('category', formData.category);

    data.append('discountAvailable', formData.discountAvailable ? 'true' : 'false');
    data.append('discountType', formData.discountType === 'fixed' ? 'fixed' : 'percentage');
    data.append('discountValue', formData.discountValue || '0');

    // Multiple images add karna
    images.forEach((img) => {
      data.append('images', img.file);
    });

    try {
      const response = await API.post('/products/add', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (response.status === 201) {
        Swal.fire({
          title: 'Success!',
          text: 'Product added successfully.',
          icon: 'success',
          confirmButtonColor: '#333366',
        });

        queryClient.invalidateQueries({ queryKey: ['products'] });
        navigate('/dashboard/view-products');

        // Form reset karna
        setFormData({
          name: '',
          description: '',
          purchasePrice: '',
          salePrice: '',
          stock: '',
          category: 'Hoodies',
          discountAvailable: false,
          discountType: 'percentage',
          discountValue: '',
        });
        setImages([]);
      }
    } catch (error) {
      Swal.fire('Error', error.response?.data?.message || 'Something went wrong', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 md:p-8 bg-gray-50 min-h-screen">
      <div className="max-w-4xl mx-auto bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="bg-primary p-6 text-white flex justify-between items-center">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <PlusCircle className="text-secondary" /> Add New Product
          </h2>
          <span className="bg-secondary/20 text-secondary px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest">Inventory</span>
        </div>

        <form onSubmit={handleSubmit} className="p-6 md:p-10 grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Left Column: Basic Info */}
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">Product Name</label>
              <div className="relative">
                <Package className="absolute left-3 top-3.5 text-gray-400" size={18} />
                <input
                  required
                  type="text"
                  value={formData.name}
                  placeholder="e.g. Premium Winter Hoodie"
                  className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all"
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">Description</label>
              <textarea
                rows="4"
                value={formData.description}
                placeholder="Describe the quality, material, and fit..."
                className="w-full p-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all"
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              ></textarea>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">Purchase (Rs)</label>
                <input
                  required
                  type="number"
                  value={formData.purchasePrice}
                  placeholder="1500"
                  className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                  onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">Sale (Rs)</label>
                <input
                  required
                  type="number"
                  value={formData.salePrice}
                  placeholder="2500"
                  className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                  onChange={(e) => setFormData({ ...formData, salePrice: e.target.value })}
                />
              </div>
            </div>

            <div>
              <div className="flex items-end justify-between gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none cursor-pointer"
                  >
                    {categories?.map((c) => (
                      <option key={c._id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(true)}
                  className="bg-secondary text-primary px-4 py-3 rounded-xl font-black hover:shadow-xl transition-all active:scale-95 cursor-pointer flex items-center justify-center"
                >
                  <Plus size={18} />
                </button>
              </div>
            </div>

            <div className="border border-gray-100 rounded-2xl p-4 bg-gray-50">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1 ml-1">Discount Available</label>
                  <div className="text-xs text-gray-500 font-bold ml-1">Toggle to apply discount</div>
                </div>

                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, discountAvailable: !formData.discountAvailable })}
                  className={`w-12 h-7 rounded-full transition-all relative ${
                    formData.discountAvailable ? 'bg-secondary' : 'bg-gray-200'
                  } cursor-pointer`}
                >
                  <span
                    className={`absolute top-1/2 -translate-y-1/2 left-1 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                      formData.discountAvailable ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  ></span>
                </button>
              </div>

              {formData.discountAvailable && (
                <div className="mt-4 space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">Type</label>
                      <select
                        value={formData.discountType}
                        onChange={(e) => setFormData({ ...formData, discountType: e.target.value })}
                        className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none cursor-pointer"
                      >
                        <option value="percentage">Percentage (%)</option>
                        <option value="fixed">Fixed Amount (Rs)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">Value</label>
                      <input
                        type="number"
                        value={formData.discountValue}
                        placeholder={formData.discountType === 'percentage' ? '10' : '200'}
                        className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none cursor-text"
                        onChange={(e) => setFormData({ ...formData, discountValue: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="text-sm font-bold text-gray-700">Final Price</div>
                    <div className="text-lg font-black text-[#333366]">Rs. {Math.max(0, finalPrice).toFixed(2)}</div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Stock & Media */}
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">Initial Stock</label>
              <input
                required
                type="number"
                value={formData.stock}
                placeholder="50"
                className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
              />
            </div>

            {/* Multiple Image Upload Area */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">Product Images</label>
              <div className="border-2 border-dashed border-gray-200 rounded-2xl p-6 text-center hover:border-secondary hover:bg-gray-50 transition-all cursor-pointer relative group">
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  className="absolute inset-0 opacity-0 cursor-pointer z-10"
                  onChange={handleImageChange}
                />
                <UploadCloud size={40} className="mx-auto text-gray-300 group-hover:text-secondary mb-2 transition-colors" />
                <p className="text-sm text-gray-500">Click or drag images to upload</p>
                <p className="text-[10px] text-gray-400 mt-1 uppercase font-bold tracking-widest">Max 5 images recommended</p>
              </div>

              {/* Preview Grid */}
              <div className="flex flex-wrap gap-3 mt-4">
                {images.map((img, index) => (
                  <div key={index} className="relative w-20 h-20 rounded-lg overflow-hidden border border-gray-200 group">
                    <img src={img.preview} alt="preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-0.5 shadow-md hover:bg-red-600 transition-colors cursor-pointer"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <button
              disabled={loading}
              type="submit"
              className="w-full bg-secondary text-primary py-4 rounded-xl font-black text-lg hover:shadow-xl transition-all active:scale-95 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center gap-3"
            >
              {loading ? <Loader2 className="animate-spin" /> : 'UPLOAD PRODUCT'}
            </button>
          </div>
        </form>

        <Modal open={isCategoryModalOpen} onClose={() => setIsCategoryModalOpen(false)}>
          <div className="space-y-4">
            <div className="text-primary font-black">Add Category</div>
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="Category name"
              className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary outline-none cursor-text"
            />
            <button
              type="button"
              disabled={isAddingCategory || !newCategoryName.trim()}
              onClick={() => mutateAddCategory({ name: newCategoryName })}
              className="w-full bg-secondary text-primary py-3 rounded-xl font-black hover:shadow-xl transition-all active:scale-95 disabled:bg-gray-300 disabled:cursor-not-allowed cursor-pointer"
            >
              {isAddingCategory ? <Loader2 className="animate-spin inline-block" /> : 'SAVE CATEGORY'}
            </button>
          </div>
        </Modal>
      </div>
    </div>
  );
};

export default AddProduct;

