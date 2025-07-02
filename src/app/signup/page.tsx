'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { UserIcon, LockClosedIcon, EyeIcon, EyeSlashIcon, UserPlusIcon, ArrowRightIcon, AtSymbolIcon } from '@heroicons/react/24/outline';
import { authService } from '@/lib/auth';
import { expandToChatroomSize } from '@/utils/resizeWindow';

export default function SignupPage() {
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<{[key: string]: string}>({});
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // 隱藏滾動條
    document.body.style.overflow = 'hidden';
    return () => {
      // 組件卸載時恢復滾動條
      document.body.style.overflow = 'auto';
    };
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // 清除該欄位的錯誤訊息
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors: {[key: string]: string} = {};
    
    if (!formData.name.trim()) {
      newErrors.name = '請輸入名稱';
    }
    
    if (!formData.username.trim()) {
      newErrors.username = '請輸入用戶名';
    }
    
    if (!formData.email.trim()) {
      newErrors.email = '請輸入電子郵件';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = '請輸入有效的電子郵件格式';
    }
    
    if (formData.password.length < 6) {
      newErrors.password = '密碼至少需要6個字元';
    }
    
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = '密碼確認不一致';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsLoading(true);
    setErrors({});

    try {
      const response = await authService.register({
        username: formData.username,
        name: formData.name,
        email: formData.email,
        password: formData.password
      });

      if (response.success) {
        console.log('註冊成功:', response.data?.user);

        // 註冊成功後，調整視窗大小並置中
        await expandToChatroomSize();

        // 註冊成功後導航到聊天頁面
        window.location.href = '/chat';
      } else {
        setErrors({ general: response.message || '註冊失敗，請稍後再試' });
      }
    } catch (err) {
      console.error('註冊錯誤:', err);
      setErrors({ 
        general: err instanceof Error ? err.message : '註冊失敗，請稍後再試' 
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-6 px-4 sm:px-6 lg:px-8 bg-[radial-gradient(circle_at_top,_#eef6ff_0%,_#f9fbff_100%)]" style={{fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif'}}>
      <div className="max-w-md w-full">
        {/* 主註冊卡片 */}
        <div className="rounded-xl p-6 space-y-6 bg-white/70 backdrop-blur-lg border border-white/40 shadow-[0_8px_32px_rgba(34,197,94,0.05)]">
          {/* 標題區域 */}
          <div className="text-center">
            <div className="mx-auto h-12 w-12 rounded-full flex items-center justify-center mb-4 bg-green-500/80 backdrop-blur-lg border border-white/30 shadow-[0_4px_12px_rgba(34,197,94,0.2)]">
              <UserPlusIcon className="h-6 w-6 text-white" />
            </div>
            <h2 className="text-2xl text-gray-900" style={{fontWeight: 600, fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif'}}>
              建立新帳號
            </h2>
            <p className="mt-2 text-sm text-gray-600" style={{fontWeight: 400, fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif'}}>
              加入我們的聊天室
            </p>
          </div>

          {/* 錯誤訊息 */}
          {(Object.keys(errors).length > 0 || errors.general) && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              {errors.general && (
                <p className="text-sm text-red-600 text-center mb-2" style={{fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif', fontWeight: 400}}>
                  {errors.general}
                </p>
              )}
              {Object.entries(errors).filter(([key]) => key !== 'general').map(([key, error]) => (
                <p key={key} className="text-sm text-red-600 text-center" style={{fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif', fontWeight: 400}}>
                  {error}
                </p>
              ))}
            </div>
          )}
          
          <form className="space-y-4" onSubmit={handleSubmit}>
            {/* 名稱輸入框 */}
            <div>
              <label htmlFor="name" className="block text-sm text-gray-700 mb-2" style={{fontWeight: 500, fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif'}}>
                名稱
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <UserIcon className="h-5 w-5 text-green-400" />
                </div>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  className="block w-full pl-11 pr-4 py-3 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                  style={{fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif', fontWeight: 400}}
                  placeholder="請輸入您的名稱"
                  value={formData.name}
                  onChange={handleChange}
                />
              </div>
            </div>

            {/* 用戶名輸入框 */}
            <div>
              <label htmlFor="username" className="block text-sm text-gray-700 mb-2" style={{fontWeight: 500, fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif'}}>
                用戶名
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <UserIcon className="h-5 w-5 text-green-400" />
                </div>
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  className="block w-full pl-11 pr-4 py-3 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                  style={{fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif', fontWeight: 400}}
                  placeholder="請輸入用戶名"
                  value={formData.username}
                  onChange={handleChange}
                />
              </div>
            </div>

            {/* 電子郵件輸入框 */}
            <div>
              <label htmlFor="email" className="block text-sm text-gray-700 mb-2" style={{fontWeight: 500, fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif'}}>
                電子郵件
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <AtSymbolIcon className="h-5 w-5 text-green-400" />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  className="block w-full pl-11 pr-4 py-3 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                  style={{fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif', fontWeight: 400}}
                  placeholder="請輸入電子郵件"
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>
            </div>

            {/* 密碼輸入框 */}
            <div>
              <label htmlFor="password" className="block text-sm text-gray-700 mb-2" style={{fontWeight: 500, fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif'}}>
                密碼 (至少6個字元)
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <LockClosedIcon className="h-5 w-5 text-green-400" />
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  className="block w-full pl-11 pr-11 py-3 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                  style={{fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif', fontWeight: 400}}
                  placeholder="請輸入密碼"
                  value={formData.password}
                  onChange={handleChange}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeSlashIcon className="h-5 w-5 text-gray-400" />
                  ) : (
                    <EyeIcon className="h-5 w-5 text-gray-400" />
                  )}
                </button>
              </div>
            </div>

            {/* 確認密碼輸入框 */}
            <div>
              <label htmlFor="confirmPassword" className="block text-sm text-gray-700 mb-2" style={{fontWeight: 500, fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif'}}>
                確認密碼
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <LockClosedIcon className="h-5 w-5 text-green-400" />
                </div>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  className="block w-full pl-11 pr-11 py-3 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                  style={{fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif', fontWeight: 400}}
                  placeholder="請再次輸入密碼"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? (
                    <EyeSlashIcon className="h-5 w-5 text-gray-400" />
                  ) : (
                    <EyeIcon className="h-5 w-5 text-gray-400" />
                  )}
                </button>
              </div>
            </div>

            {/* 註冊按鈕 */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex justify-center items-center py-3 px-6 border border-transparent rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-105 group"
              style={{
                background: 'linear-gradient(to right, #22c55e, #16a34a)',
                boxShadow: '0 4px 12px rgba(34, 197, 94, 0.3)',
                fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif',
                fontWeight: 500
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = '0 6px 20px rgba(34, 197, 94, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(34, 197, 94, 0.3)';
              }}
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-4 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span className="text-sm" style={{fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif', fontWeight: 400}}>註冊中...</span>
                </>
              ) : (
                <>
                  <UserPlusIcon className="mr-4 h-5 w-5" />
                  <span className="text-sm" style={{fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif', fontWeight: 500}}>註冊</span>
                  <ArrowRightIcon className="ml-4 h-5 w-5 transition-all duration-500 ease-in-out group-hover:translate-x-6 group-hover:opacity-0" />
                </>
              )}
            </button>

            {/* 登入連結 */}
            <div className="text-center">
              <Link
                href="/login"
                className="inline-flex items-center text-sm text-green-600 hover:text-green-500 transition-colors"
                style={{fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif', fontWeight: 500}}
              >
                <LockClosedIcon className="mr-3 h-5 w-5" />
                已有帳號？立即登入
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}