import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, Link, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  User as UserIcon,
  Bell,
  ChevronUp,
  ChevronDown,
  PlusCircle,
  List,
  CheckCircle2
} from 'lucide-react';

import Swal from 'sweetalert2';

// --- Helper Components (Function se bahar rakhein) ---
const NavItem = ({ icon, label, active, isOpen }) => (
  <div className={`flex items-center gap-4 p-3.5 rounded-xl cursor-pointer transition-all ${
    active 
    ? 'bg-yellow-500 text-[#333366] font-bold shadow-xl translate-x-2' 
    : 'hover:bg-white/10 text-gray-300 hover:text-white'
  }`}>
    {icon}
    {isOpen && <span className="text-[15px]">{label}</span>}
  </div>
);

const StatCard = ({ title, value, color }) => (
  <div className={`p-8 bg-white rounded-3xl shadow-sm border-b-4 transition-transform hover:scale-[1.02] ${color === 'primary' ? 'border-[#333366]' : 'border-yellow-500'}`}>
    <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2">{title}</p>
    <p className="text-3xl font-black text-[#333366]">{value}</p>
  </div>
);

const Dashboard = () => {
  const {
    data: pendingOrdersCountData,
    isLoading: pendingOrdersLoading,
  } = useQuery({
    queryKey: ['pendingOrdersCount'],
    queryFn: async () => {
      const res = await fetch('http://localhost:5000/api/orders/pending-count');
      return res.json();
    },
    refetchInterval: 30000,
    refetchOnWindowFocus: false,
  });

  const pendingOrdersCount = pendingOrdersLoading ? 0 : pendingOrdersCountData?.pendingCount ?? 0;
  const [user, setUser] = useState(null);
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [isProductOpen, setIsProductOpen] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const profile = JSON.parse(localStorage.getItem('profile'));
    if (!profile) {
      navigate('/login');
    } else {
      setUser(profile.result);
    }
  }, [navigate]);

  const handleLogout = () => {
    Swal.fire({
      title: 'Logout?',
      text: "Are you sure?",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#333366',
      confirmButtonText: 'Yes, Logout'
    }).then((result) => {
      if (result.isConfirmed) {
        localStorage.removeItem('profile');
        navigate('/login');
      }
    });
  };

  return (
    <div className="flex min-h-screen bg-gray-50 font-sans">
      {/* --- SIDEBAR --- */}
      <aside className={`${isSidebarOpen ? 'w-72' : 'w-20'} bg-[#333366] transition-all duration-300 flex flex-col text-white shadow-2xl z-20`}>
        <div className="h-20 flex items-center gap-3 px-6 border-b border-white/10">
          <div className="min-w-[40px] h-10 bg-yellow-500 rounded-xl flex items-center justify-center text-[#333366] font-black shadow-lg">E</div>
          {isSidebarOpen && <h1 className="text-xl font-black tracking-tighter text-yellow-500 uppercase">E-Shop Admin</h1>}
        </div>

        <nav className="p-4 space-y-2 flex-1 overflow-y-auto">
          <Link to="/dashboard">
            <NavItem 
              icon={<LayoutDashboard size={22} />} 
              label="Dashboard" 
              isOpen={isSidebarOpen} 
              active={location.pathname === '/dashboard'} 
            />
          </Link>

          {/* Products Dropdown */}
          <div className="space-y-1">
            <Link to="/dashboard/orders" className="block">
              <div
                className={`w-full flex items-center justify-between p-3.5 rounded-xl cursor-pointer transition-all ${
                  location.pathname.includes('orders') ? 'bg-white/10 text-yellow-500' : 'text-gray-300 hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-4">
                  <ShoppingBag size={22} />
                  {isSidebarOpen && <span className="text-[15px] font-medium">Orders</span>}
                </div>
                {isSidebarOpen && (
                  <span className="bg-green-500 text-white text-xs font-black px-3 py-1 rounded-full">
                    {pendingOrdersCount}
                  </span>
                )}
              </div>
            </Link>

            <Link to="/dashboard/test-order" className="block">
              <div
                className={`w-full flex items-center justify-start gap-4 p-3.5 rounded-xl cursor-pointer transition-all ${
                  location.pathname.includes('test-order') ? 'bg-white/10 text-yellow-500' : 'text-gray-300 hover:bg-white/5'
                }`}
              >
                <CheckCircle2 size={22} />
                {isSidebarOpen && <span className="text-[15px] font-medium">Test Order</span>}
              </div>
            </Link>


            <button
              onClick={() => setIsProductOpen(!isProductOpen)}
              className={`w-full flex items-center justify-between p-3.5 rounded-xl cursor-pointer transition-all ${
                location.pathname.includes('product') ? 'bg-white/10 text-yellow-500' : 'text-gray-300 hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-4">
                <ShoppingBag size={22} />
                {isSidebarOpen && <span className="text-[15px] font-medium">Products</span>}
              </div>
              {isSidebarOpen && (isProductOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />)}
            </button>

            {isProductOpen && isSidebarOpen && (
              <div className="ml-6 mt-1 space-y-1 border-l border-white/20 pl-4">
                <Link to="/dashboard/add-product" className={`flex items-center gap-3 p-3 rounded-lg text-[14px] transition-all ${
                  location.pathname === '/dashboard/add-product' ? 'text-yellow-500 font-bold' : 'text-gray-400 hover:text-white'
                }`}>
                  <PlusCircle size={18} /> Add Product
                </Link>
                <Link to="/dashboard/view-products" className={`flex items-center gap-3 p-3 rounded-lg text-[14px] transition-all ${
                  location.pathname === '/dashboard/view-products' ? 'text-yellow-500 font-bold' : 'text-gray-400 hover:text-white'
                }`}>
                  <List size={18} /> View Products
                </Link>
              </div>
            )}
          </div>

          <NavItem icon={<Users size={22} />} label="Customers" isOpen={isSidebarOpen} />
          <NavItem icon={<Settings size={22} />} label="Settings" isOpen={isSidebarOpen} />
        </nav>

        <button onClick={handleLogout} className="m-4 flex items-center gap-4 p-4 text-red-300 hover:bg-red-500/10 rounded-xl transition-all cursor-pointer">
          <LogOut size={20} />
          {isSidebarOpen && <span className="text-sm font-bold">Sign Out</span>}
        </button>
      </aside>

      {/* --- MAIN CONTENT AREA --- */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="h-20 bg-white border-b border-gray-200 flex items-center justify-between px-8 shadow-sm">
          <button onClick={() => setSidebarOpen(!isSidebarOpen)} className="p-2 hover:bg-gray-100 rounded-lg text-gray-600 transition-colors">
            {isSidebarOpen ? <X size={24}/> : <Menu size={24}/>}
          </button>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-4 pl-6 border-l border-gray-100">
              <div className="text-right">
                <p className="text-sm font-black text-[#333366] leading-none uppercase">{user?.name || 'Admin'}</p>
                <p className="text-[10px] text-gray-400 font-black tracking-widest mt-1">SUPER ADMIN</p>
              </div>
              <div className="w-11 h-11 bg-yellow-500 rounded-xl flex items-center justify-center text-[#333366] font-black shadow-md border-2 border-white">
                {user?.name?.charAt(0) || <UserIcon size={22} />}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-gray-50/50">
           {/* Iska matlab hai nested components yahan dikhen ge */}
           <Outlet /> 

           {/* Stats sirf main dashboard par dikhane ke liye */}
           {location.pathname === '/dashboard' && (
             <div className="p-8 animate-in fade-in duration-500">
               <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
                 <StatCard title="Total Sales" value="Rs. 128,430" color="primary" />
                 <StatCard title="Active Orders" value="1,240" color="secondary" />
                 <StatCard title="Total Users" value="45,200" color="primary" />
               </div>
               <div className="bg-white p-12 rounded-3xl border border-gray-100 shadow-sm flex flex-col items-center justify-center border-dashed">
                 <p className="text-gray-400 font-bold uppercase tracking-widest text-sm">Dashboard Overview</p>
               </div>
             </div>
           )}
        </main>
      </div>
    </div>
  );
};

export default Dashboard;