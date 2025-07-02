import Link from 'next/link';

export default function Home() {
  return (
    <>
      <meta httpEquiv="refresh" content="0; url=/login" />
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">
            正在跳轉到登入頁面... 如果沒有自動跳轉，請{' '}
            <Link href="/login" className="text-blue-600 hover:underline">
              點擊這裡
            </Link>
            .
          </p>
        </div>
      </div>
    </>
  );
}
