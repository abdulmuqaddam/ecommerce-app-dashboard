import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, LogIn, Loader2 } from 'lucide-react';
import API from '../api/axios'; // Axios instance jo humne banaya tha
import Swal from 'sweetalert2';

const Login = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Agar user pehle se login hai, to direct dashboard bhej do
  useEffect(() => {
    const isAuth = localStorage.getItem('profile');
    if (isAuth) {
      navigate('/dashboard');
    }
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Backend Login API Call
      const { data } = await API.post('/auth/login', formData);

      // 1. LocalStorage mein data save karna (Token + User details)
      localStorage.setItem('profile', JSON.stringify(data));

      // 2. Success Alert
      Swal.fire({
        title: 'Welcome Back!',
        text: 'Login successful.',
        icon: 'success',
        confirmButtonColor: '#333366',
        timer: 2000
      });

      // 3. Dashboard par redirect
      navigate('/dashboard');
      
    } catch (error) {
      // Error handling
      Swal.fire({
        title: 'Login Failed',
        text: error.response?.data?.message || "Invalid Email or Password",
        icon: 'error',
        confirmButtonColor: '#333366'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">
        
        {/* Header Section */}
        <div className="bg-primary p-10 text-center text-white">
          <h2 className="text-3xl font-bold text-secondary italic">Welcome Back</h2>
          <p className="mt-2 text-blue-100 opacity-80 text-sm">Please enter your details to sign in</p>
        </div>

        {/* Form Section */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          
          {/* Email Field */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-700 ml-1">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3.5 text-gray-400" size={18} />
              <input 
                required
                type="email" 
                placeholder="admin@example.com"
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
          </div>

          {/* Password Field */}
          <div className="space-y-2">
            <div className="flex justify-between items-center px-1">
              <label className="text-sm font-semibold text-gray-700">Password</label>
              <button type="button" className="text-xs text-primary hover:underline">Forgot Password?</button>
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-3.5 text-gray-400" size={18} />
              <input 
                required
                type="password" 
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              />
            </div>
          </div>

          {/* Login Button */}
          <button 
            disabled={loading}
            className="w-full bg-primary text-white py-4 rounded-xl font-bold flex items-center justify-center gap-3 hover:bg-[#2a2a55] transition-all cursor-pointer shadow-lg active:scale-[0.98] disabled:bg-gray-400"
          >
            {loading ? (
              <Loader2 className="animate-spin" size={20} />
            ) : (
              <>SIGN IN <LogIn size={20} className="text-secondary" /></>
            )}
          </button>
        </form>

        {/* Footer Section */}
        <div className="p-6 bg-gray-50 text-center border-t border-gray-100">
          <p className="text-gray-600 text-sm">
            Don't have an account? 
            <Link to="/signup" className="ml-2 font-bold text-primary hover:text-[#2a2a55] transition-colors border-b-2 border-secondary">
              Create Account
            </Link>
          </p>
        </div>

      </div>
    </div>
  );
};

export default Login;