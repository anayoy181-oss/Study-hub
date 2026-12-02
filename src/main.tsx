import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'حدث خطأ غير متوقع في واجهة المنصة',
    };
  }

  componentDidCatch(error: Error) {
    console.error('StudyHub Runtime Error:', error);
  }

  handleReload = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch {
      // ignore
    }
    window.location.reload();
  };

  handleResetSession = async () => {
    try {
      localStorage.removeItem('focus_tree_token');
      localStorage.removeItem('studyhub_admin_restore_token');
      localStorage.removeItem('yalla_admin_restore_token');
    } catch {
      // ignore
    }
    await this.handleReload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#F8F7FF] dark:bg-[#0F0F1A] text-[#1A1625] dark:text-[#F5F3FF] flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full sh-card p-6 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#6D28D9]/15 text-[#6D28D9] dark:text-[#A3E635] flex items-center justify-center font-extrabold text-xl">
              !
            </div>
            <h1 className="text-lg font-extrabold">حصل عطل بسيط في عرض الصفحة</h1>
            <p className="text-xs text-[#5B5475] dark:text-[#A9A2C8] leading-relaxed">
              {this.state.message}
            </p>
            <div className="flex flex-wrap gap-2 justify-center pt-1">
              <button
                type="button"
                onClick={this.handleReload}
                className="btn-3d btn-3d-primary px-4 py-2.5 text-xs font-extrabold cursor-pointer"
              >
                إعادة تحميل المنصة
              </button>
              <button
                type="button"
                onClick={this.handleResetSession}
                className="btn-3d btn-3d-ghost px-4 py-2.5 text-xs font-extrabold cursor-pointer"
              >
                مسح الجلسة وإعادة الدخول
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
