"use client";

import React from "react";

export default function NotFound() {
  return (
    <div className="flex h-screen w-full flex-col items-center justify-center bg-gray-100">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-gray-800">404</h1>
        <p className="mt-2 text-xl font-medium text-gray-600">
          找不到頁面
        </p>
        <p className="mt-4 text-gray-500">
          抱歉，我們找不到您要尋找的頁面。
        </p>
        <a
          href="/"
          className="mt-6 inline-block rounded bg-blue-600 px-6 py-2 font-semibold text-white hover:bg-blue-700"
        >
          返回首頁
        </a>
      </div>
    </div>
  );
} 