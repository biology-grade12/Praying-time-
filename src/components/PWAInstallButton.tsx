import React, { useState } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`flex items-center justify-center gap-2 rounded-xl bg-[#0F5D46] hover:bg-[#0B4635] dark:bg-[#249F7A] dark:hover:bg-[#1E8767] text-white dark:text-[#08120F] font-semibold transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'min-h-[40px] px-3 py-1.5 text-xs' : 'w-full min-h-[46px] px-4 py-2.5 text-sm'
        }`}
      >
        <Download className="w-4 h-4" />
        <span>دابەزاندنی ئەپ</span>
      </button>
    );
  }

  // Always offer iOS / Safari Home Screen guide when on iOS or when non-compact inside Settings
  if (isIOS || !compact) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`flex items-center justify-center gap-2 rounded-xl border border-emerald-950/15 dark:border-emerald-400/20 bg-white dark:bg-[#162C25] text-[#0F5D46] dark:text-[#DFB95E] hover:bg-emerald-950/5 dark:hover:bg-white/5 font-semibold transition-colors whitespace-nowrap shrink-0 ${
            compact ? 'min-h-[40px] px-3 py-1.5 text-xs' : 'w-full min-h-[46px] px-4 py-2.5 text-sm'
          }`}
        >
          <PlusSquare className="w-4 h-4" />
          <span>زیادکردن بۆ شاشەی ئایفۆن</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label="ڕێنمایی زیادکردن بۆ ئایفۆن"
          >
            <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#0F201B] p-6 border border-emerald-950/10 dark:border-emerald-400/15 shadow-2xl">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-bold text-[#0E1F1A] dark:text-[#EDF4F1]">
                  دابەزاندن لەسەر ئایفۆن (iOS)
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="داخستن"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#4A635B] dark:text-[#9BB5AC] hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-3 text-sm text-[#354E46] dark:text-[#B9CFC7] leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#EEF3F0] dark:bg-[#162C25] text-[#0F5D46] dark:text-[#DFB95E] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    ١
                  </span>
                  <span>
                    لە براوزەری <strong>Safari</strong> دوگمەی{' '}
                    <span className="inline-flex items-center gap-1 font-semibold text-[#0F5D46] dark:text-[#4AD1A7]">
                      Share <Share className="w-3.5 h-3.5" />
                    </span>{' '}
                    لە خوارەوەی شاشە داگرە.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#EEF3F0] dark:bg-[#162C25] text-[#0F5D46] dark:text-[#DFB95E] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    ٢
                  </span>
                  <span>
                    بەرەو خوارەوە بڕۆ و{' '}
                    <strong>Add to Home Screen</strong> هەڵبژێرە.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#EEF3F0] dark:bg-[#162C25] text-[#0F5D46] dark:text-[#DFB95E] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    ٣
                  </span>
                  <span>
                    لە سەرەوە دوگمەی <strong>Add</strong> داگرە — ئێستا ئەپەکە وەک ئەپێکی سەربەخۆ و ١٠٠٪ بێ ئینتەرنێت کاردەکات.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[#0F5D46] dark:bg-[#249F7A] text-white dark:text-[#08120F] text-sm font-semibold transition-colors"
              >
                باشە، تێگەیشتم
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
