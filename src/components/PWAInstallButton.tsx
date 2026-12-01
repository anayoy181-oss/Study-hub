import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, ExternalLink, Smartphone, WifiOff, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return { isInstallable: !!deferredPrompt, isInstalled, isIOS, install };
}

interface PWAInstallButtonProps {
  apkUrl?: string;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ apkUrl = '', compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showModal, setShowModal] = useState(false);

  if (isInstalled && !apkUrl) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) return;
    }
    setShowModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`btn-3d btn-3d-primary inline-flex items-center gap-1.5 font-bold cursor-pointer whitespace-nowrap shrink-0 ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-xs'
        }`}
      >
        <Smartphone className="w-3.5 h-3.5 shrink-0" />
        <span>حمّل الأبلكيشن</span>
      </button>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" dir="rtl">
          <div className="w-full max-w-md card-3d p-6 space-y-4 shadow-2xl text-[#0F172A] dark:text-[#F8FAFC]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#4F46E5]/10 dark:bg-[#22D3EE]/15 border border-[#4F46E5]/25 text-[#4F46E5] dark:text-[#22D3EE] flex items-center justify-center">
                  <Download className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-extrabold">تحميل تطبيق StudyHub</h3>
                  <p className="text-xs text-[#475569] dark:text-slate-400">تطبيق موبايل متكامل (PWA + Android APK)</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-[#475569] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isInstallable && (
              <button
                type="button"
                onClick={async () => {
                  const ok = await install();
                  if (ok) setShowModal(false);
                }}
                className="btn-3d btn-3d-primary w-full py-3 text-xs font-extrabold flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>تثبيت التطبيق الفوري على جهازك</span>
              </button>
            )}

            {apkUrl && (
              <a
                href={apkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-3d btn-3d-secondary w-full py-3 text-xs font-bold flex items-center justify-center gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                <span>تحميل نسخة الأندرويد المباشرة (APK)</span>
              </a>
            )}

            <div className="rounded-xl border border-slate-200 dark:border-slate-700/70 bg-[#EDF1F8] dark:bg-[#070B14] p-4 space-y-2 text-xs leading-relaxed">
              {isIOS ? (
                <>
                  <p className="font-bold">خطوات التثبيت على الآيفون (iOS Safari):</p>
                  <p className="text-[#475569] dark:text-slate-400">1. اضغط على أيقونة <strong className="text-[#0F172A] dark:text-white">المشاركة (Share)</strong> أسفل المتصفح.</p>
                  <p className="text-[#475569] dark:text-slate-400">2. اختر <strong className="text-[#0F172A] dark:text-white">إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.</p>
                </>
              ) : (
                <>
                  <p className="font-bold">خطوات التثبيت على الأندرويد أو الكمبيوتر:</p>
                  <p className="text-[#475569] dark:text-slate-400">1. افتح قائمة المتصفح (⋮) في متصفح Chrome أو Edge.</p>
                  <p className="text-[#475569] dark:text-slate-400">2. اضغط على <strong className="text-[#0F172A] dark:text-white">تثبيت التطبيق (Install App)</strong> أو <strong className="text-[#0F172A] dark:text-white">إضافة للشاشة الرئيسية</strong>.</p>
                </>
              )}
              <div className="pt-1 flex items-center gap-1.5 text-[#10B981] font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>يدعم المنبه الذكي، قراءة الملخصات بدون إنترنت، والإشعارات.</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="btn-3d btn-3d-secondary w-full py-2.5 text-xs font-bold"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 flex items-center gap-2 rounded-xl bg-[#E60000] px-3.5 py-2 text-xs font-bold text-white shadow-lg">
      <WifiOff className="w-4 h-4" />
      <span>وضع بدون إنترنت — يتم استخدام البيانات المحفوظة</span>
    </div>
  );
};
