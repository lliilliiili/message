'use client';

import { useState, useEffect } from 'react';
import { EyeIcon, EyeSlashIcon, LockClosedIcon, UserIcon, ArrowRightIcon, UserPlusIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import { authService } from '@/lib/auth';
import { expandToChatroomSize } from '@/utils/resizeWindow';

export default function LoginPage() {
  const [emailOrUsername, setEmailOrUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  useEffect(() => {
    // 隱藏滾動條
    document.body.style.overflow = 'hidden';

    const rememberedUser = localStorage.getItem('rememberedUser');
    if (rememberedUser) {
      try {
        const { emailOrUsername: rememberedEmail, password: rememberedPassword } = JSON.parse(atob(rememberedUser));
        setEmailOrUsername(rememberedEmail);
        setPassword(rememberedPassword);
        setRememberMe(true);
      } catch (e) {
        console.error("Failed to parse remembered user", e);
        localStorage.removeItem('rememberedUser');
      }
    }

    return () => {
      // 組件卸載時恢復滾動條
      document.body.style.overflow = 'auto';
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      if (!emailOrUsername || !password) {
        setError('請填寫所有必填欄位');
        return;
      }

      // 調用後端登入 API
      const response = await authService.login({
        emailOrUsername,
        password
      });

      if (response.success) {
        console.log('登入成功:', response.data?.user);

        // 根據 rememberMe 的狀態儲存或清除登入資訊
        if (rememberMe) {
          const credentials = { emailOrUsername, password };
          localStorage.setItem('rememberedUser', btoa(JSON.stringify(credentials)));
        } else {
          localStorage.removeItem('rememberedUser');
        }

        // 登入成功後，調整視窗大小並置中
        await expandToChatroomSize();

        // 重定向到聊天頁面
        window.location.href = '/chat';
      } else {
        setError('登入失敗，請檢查您的憑證');
      }
    } catch (err) {
      console.error('登入錯誤:', err);
      setError(err instanceof Error ? err.message : '登入失敗，請稍後再試');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTestAccountClick = (account: string, password: string) => {
    setEmailOrUsername(account);
    setPassword(password);
    setError('');
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-[radial-gradient(circle_at_top,_#eef6ff_0%,_#f9fbff_100%)]" style={{fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif'}}>
      <div className="max-w-lg w-full">
        {/* 主登入卡片 */}
        <div className="rounded-2xl p-12 space-y-10 bg-white/70 backdrop-blur-lg border border-white/40 shadow-[0_8px_32px_rgba(0,85,255,0.05)]">
          {/* 標題區域 */}
          <div className="text-center">
            <div className="mx-auto h-16 w-16 rounded-full flex items-center justify-center mb-6 bg-blue-500/80 backdrop-blur-lg border border-white/30 shadow-[0_4px_12px_rgba(59,130,246,0.2)]">
              <LockClosedIcon className="h-8 w-8 text-white" />
            </div>
            <h2 className="text-4xl text-gray-900" style={{fontWeight: 600, fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif'}}>
              登入您的帳號
            </h2>
            <p className="mt-4 text-lg text-gray-600" style={{fontWeight: 400, fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif'}}>
              歡迎回到聊天室
            </p>
          </div>

          {/* 錯誤訊息 */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-sm text-red-600 text-center" style={{fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif', fontWeight: 400}}>{error}</p>
            </div>
          )}
          
          <form className="space-y-8" onSubmit={handleSubmit}>
            {/* 帳號輸入框 */}
            <div>
              <label htmlFor="emailOrUsername" className="block text-lg text-gray-700 mb-3" style={{fontWeight: 500, fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif'}}>
                帳號或電子郵件
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <UserIcon className="h-6 w-6 text-blue-400" />
                </div>
                <input
                  id="emailOrUsername"
                  name="emailOrUsername"
                  type="text"
                  required
                  className="block w-full pl-14 pr-5 py-5 text-lg border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  style={{fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif', fontWeight: 400}}
                  placeholder="請輸入帳號或電子郵件"
                  value={emailOrUsername}
                  onChange={(e) => setEmailOrUsername(e.target.value)}
                />
              </div>
            </div>

            {/* 密碼輸入框 */}
            <div>
              <label htmlFor="password" className="block text-lg text-gray-700 mb-3" style={{fontWeight: 500, fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif'}}>
                密碼
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <LockClosedIcon className="h-6 w-6 text-blue-400" />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  className="block w-full pl-14 pr-5 py-5 text-lg border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  style={{fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif', fontWeight: 400}}
                  placeholder="請輸入密碼"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            {/* 記住我 & 忘記密碼 */}
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <label htmlFor="remember-me" className="ml-2 block text-md text-gray-900" style={{fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif', fontWeight: 400}}>
                  記住我
                </label>
              </div>
            </div>

            {/* 登入按鈕 */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex justify-center items-center py-5 px-8 border border-transparent rounded-lg text-lg text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-105 group"
              style={{
                background: 'linear-gradient(to right, #3b82f6, #2563eb)',
                boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
                fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif',
                fontWeight: 500
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = '0 6px 20px rgba(59, 130, 246, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(59, 130, 246, 0.3)';
              }}
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-4 h-7 w-7 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span className="text-xl" style={{fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif', fontWeight: 400}}>登入中...</span>
                </>
              ) : (
                <>
                  <LockClosedIcon className="mr-4 h-6 w-6" />
                  <span className="text-xl" style={{fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif', fontWeight: 500}}>登入</span>
                  <ArrowRightIcon className="ml-4 h-6 w-6 transition-all duration-500 ease-in-out group-hover:translate-x-6 group-hover:opacity-0" />
                </>
              )}
            </button>

            {/* 註冊連結 */}
            <div className="text-center">
              <Link
                href="/signup"
                className="inline-flex items-center text-lg text-blue-600 hover:text-blue-500 transition-colors"
                style={{fontFamily: 'PingFang TC, PingFang SC, system-ui, -apple-system, sans-serif', fontWeight: 500}}
              >
                <UserPlusIcon className="mr-3 h-6 w-6" />
                尚未註冊帳號嗎？立即註冊
              </Link>
            </div>
          </form>
        </div>


      </div>
    </div>
  );
}