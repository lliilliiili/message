"use client";
import React from "react";

interface SettingsPageProps {
  zoomLevel: number;
  setZoomLevel: (zoom: number) => void;
}

export default function SettingsPage({ zoomLevel, setZoomLevel }: SettingsPageProps) {
  const zoomOptions = [75, 100, 125, 150, 200];

  const handleZoomChange = (zoom: number) => {
    setZoomLevel(zoom);
  };

  return (
    <div className="flex-1 bg-white overflow-y-auto">
      <div className="max-w-4xl mx-auto p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">設定</h1>
        
        {/* 視窗大小設定 */}
        <div className="bg-white rounded-xl border border-gray-200 p-8 mb-8 shadow-sm">
          <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
            <svg className="w-6 h-6 mr-3 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
            </svg>
            聊天介面縮放
          </h2>
          <div className="space-y-6">
            <p className="text-sm text-gray-600 leading-relaxed">
              調整聊天介面的顯示大小，讓您獲得最佳的閱讀體驗。選擇適合您螢幕和視力需求的縮放比例。
            </p>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {zoomOptions.map((zoom) => (
                <button
                  key={zoom}
                  onClick={() => handleZoomChange(zoom)}
                  className={`group relative p-6 rounded-xl border-2 transition-all duration-200 hover:shadow-md ${
                    zoomLevel === zoom
                      ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-md'
                      : 'border-gray-200 hover:border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className="text-center">
                    <div className="text-2xl font-bold mb-1">{zoom}%</div>
                    {zoom === 100 && (
                      <div className="text-xs text-gray-500 font-medium">預設</div>
                    )}
                    {zoom < 100 && (
                      <div className="text-xs text-gray-500">較小</div>
                    )}
                    {zoom > 100 && zoom <= 150 && (
                      <div className="text-xs text-gray-500">較大</div>
                    )}
                    {zoom > 150 && (
                      <div className="text-xs text-gray-500">最大</div>
                    )}
                  </div>
                  {zoomLevel === zoom && (
                    <div className="absolute -top-2 -right-2 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                      <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  )}
                </button>
              ))}
            </div>
            <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
              <div className="flex items-center">
                <svg className="w-5 h-5 text-blue-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                <p className="text-sm text-blue-700 font-medium">
                  目前縮放比例：<span className="font-bold">{zoomLevel}%</span>
                </p>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}