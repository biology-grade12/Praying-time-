import React, { useMemo, useState } from 'react';
import { Check, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { ADHKAR_CATEGORIES, ADHKAR_ITEMS } from '../data/adhkar';
import { DhikrItem } from '../types/app';
import { playTasbihClick, triggerHaptic } from '../utils/soundEngine';

interface AdhkarViewProps {
  tasbihCount: number;
  tasbihTarget: number;
  tasbihLifetime: number;
  onIncrementTasbih: () => void;
  onResetTasbih: () => void;
  onChangeTarget: (target: number) => void;
}

const TASBIH_PHRASES = [
  { ar: 'سُبْحَانَ اللَّهِ', ku: 'پاک و بێگەردی بۆ خودا' },
  { ar: 'الْحَمْدُ لِلَّهِ', ku: 'سوپاس و ستایش بۆ خودا' },
  { ar: 'اللَّهُ أَكْبَرُ', ku: 'خودا لە هەموو شتێک گەورەترە' },
  { ar: 'لَا إِلَٰهَ إِلَّا اللَّهُ', ku: 'هیچ پەرستراوێکی بەحەق نییە جگە لە اللە' },
  { ar: 'أَسْتَغْفِرُ اللَّهَ', ku: 'داوای لێخۆشبوون لە خودا دەکەم' },
];

export const AdhkarView: React.FC<AdhkarViewProps> = ({
  tasbihCount,
  tasbihTarget,
  tasbihLifetime,
  onIncrementTasbih,
  onResetTasbih,
  onChangeTarget,
}) => {
  const [subMode, setSubMode] = useState<'adhkar' | 'tasbih'>('adhkar');
  const [activeCategory, setActiveCategory] =
    useState<DhikrItem['categoryId']>('morning');
  const [dhikrProgress, setDhikrProgress] = useState<Record<string, number>>({});
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [selectedPhraseIdx, setSelectedPhraseIdx] = useState<number>(0);

  const visibleItems = useMemo(
    () => ADHKAR_ITEMS.filter((item) => item.categoryId === activeCategory),
    [activeCategory]
  );

  const handleTapDhikr = (item: DhikrItem) => {
    const current = dhikrProgress[item.id] ?? 0;
    if (current >= item.targetCount) return;
    const next = current + 1;
    setDhikrProgress((prev) => ({ ...prev, [item.id]: next }));
    triggerHaptic(next >= item.targetCount ? [15, 35, 15] : 10);
    if (soundEnabled) playTasbihClick();
  };

  const handleResetDhikr = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDhikrProgress((prev) => ({ ...prev, [id]: 0 }));
  };

  const handleTasbihTap = () => {
    const next = tasbihCount + 1;
    onIncrementTasbih();
    if (tasbihTarget > 0 && next % tasbihTarget === 0) {
      triggerHaptic([20, 40, 20]);
    } else {
      triggerHaptic(12);
    }
    if (soundEnabled) playTasbihClick();
  };

  const progressRatio =
    tasbihTarget > 0 ? Math.min(1, (tasbihCount % tasbihTarget || (tasbihCount > 0 && tasbihCount % tasbihTarget === 0 ? tasbihTarget : 0)) / tasbihTarget) : 0;
  const ringCircumference = 2 * Math.PI * 86;
  const strokeDashoffset = ringCircumference * (1 - progressRatio);

  return (
    <div className="space-y-5">
      {/* Mode Switcher */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1 p-1 bg-[#EAEFED] dark:bg-[#10211C] rounded-2xl border border-emerald-950/10 dark:border-emerald-400/15">
          <button
            type="button"
            onClick={() => setSubMode('adhkar')}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              subMode === 'adhkar'
                ? 'bg-[#0F5D46] text-white dark:bg-[#249F7A] dark:text-[#08120F]'
                : 'text-[#4A635B] dark:text-[#9BB5AC]'
            }`}
          >
            ئەزکارەکان
          </button>
          <button
            type="button"
            onClick={() => setSubMode('tasbih')}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              subMode === 'tasbih'
                ? 'bg-[#0F5D46] text-white dark:bg-[#249F7A] dark:text-[#08120F]'
                : 'text-[#4A635B] dark:text-[#9BB5AC]'
            }`}
          >
            تەسبیحاتی دیجیتاڵی
          </button>
        </div>

        <button
          type="button"
          onClick={() => setSoundEnabled((v) => !v)}
          aria-label={soundEnabled ? 'بێدەنگکردنی کرتە' : 'چالاککردنی دەنگی کرتە'}
          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#10211C] border border-emerald-950/10 dark:border-emerald-400/15 text-xs font-medium text-[#4A635B] dark:text-[#9BB5AC] flex items-center gap-1.5"
        >
          {soundEnabled ? (
            <Volume2 className="w-4 h-4 text-[#0F5D46] dark:text-[#4AD1A7]" />
          ) : (
            <VolumeX className="w-4 h-4" />
          )}
          <span>{soundEnabled ? 'دەنگی کرتە چالاکە' : 'بێدەنگ'}</span>
        </button>
      </div>

      {subMode === 'adhkar' ? (
        <div className="space-y-4">
          {/* Category Filter Bar */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {ADHKAR_CATEGORIES.map((cat) => {
              const active = cat.id === activeCategory;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#0F5D46] text-white border-[#0F5D46] dark:bg-[#249F7A] dark:text-[#08120F] dark:border-[#249F7A]'
                      : 'bg-white dark:bg-[#10211C] text-[#354E46] dark:text-[#B9CFC7] border-emerald-950/10 dark:border-emerald-400/15'
                  }`}
                >
                  {cat.labelKu}
                </button>
              );
            })}
          </div>

          {/* Adhkar Cards Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {visibleItems.map((item) => {
              const doneCount = dhikrProgress[item.id] ?? 0;
              const isCompleted = doneCount >= item.targetCount;

              return (
                <div
                  key={item.id}
                  onClick={() => handleTapDhikr(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleTapDhikr(item);
                    }
                  }}
                  className={`rounded-3xl p-5 border text-right cursor-pointer select-none transition-colors flex flex-col justify-between gap-4 ${
                    isCompleted
                      ? 'bg-[#0F5D46]/[0.06] dark:bg-[#249F7A]/15 border-[#0F5D46]/30 dark:border-[#249F7A]/40'
                      : 'bg-white dark:bg-[#10211C] border-emerald-950/10 dark:border-emerald-400/15 hover:border-[#0F5D46]/35'
                  }`}
                >
                  <div className="space-y-3">
                    <p
                      dir="rtl"
                      className="font-quran text-xl sm:text-2xl text-[#0E1F1A] dark:text-[#EDF4F1] leading-loose"
                    >
                      {item.arabic}
                    </p>
                    <p className="text-sm text-[#4A635B] dark:text-[#9BB5AC] leading-relaxed">
                      {item.kurdishNote}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-emerald-950/5 dark:border-emerald-400/10 flex items-center justify-between gap-3">
                    <span className="text-xs text-[#6B827A] dark:text-[#7E9B91]">
                      {item.reference}
                    </span>

                    <div className="flex items-center gap-2">
                      {doneCount > 0 && (
                        <button
                          type="button"
                          onClick={(e) => handleResetDhikr(item.id, e)}
                          aria-label="سفرکردنەوە"
                          className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center text-[#6B827A] hover:bg-black/5 dark:hover:bg-white/5"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                      )}

                      <span
                        className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold tabular-nums flex items-center gap-1.5 ${
                          isCompleted
                            ? 'bg-[#0F5D46] text-white dark:bg-[#249F7A] dark:text-[#08120F]'
                            : 'bg-[#EEF3F0] dark:bg-[#162C25] text-[#0F5D46] dark:text-[#DFB95E]'
                        }`}
                      >
                        {isCompleted && <Check className="w-3.5 h-3.5" />}
                        <span>
                          {doneCount} / {item.targetCount}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Interactive Digital Tasbih */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#10211C] border border-emerald-950/10 dark:border-emerald-400/15 p-6 flex flex-col items-center">
            {/* Active Phrase Selector */}
            <div className="w-full flex gap-2 overflow-x-auto no-scrollbar pb-2 mb-4">
              {TASBIH_PHRASES.map((phrase, idx) => (
                <button
                  key={phrase.ar}
                  type="button"
                  onClick={() => setSelectedPhraseIdx(idx)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                    selectedPhraseIdx === idx
                      ? 'bg-[#0F5D46] text-white border-[#0F5D46] dark:bg-[#249F7A] dark:text-[#08120F] dark:border-[#249F7A]'
                      : 'bg-[#F6F8F7] dark:bg-[#162C25] text-[#354E46] dark:text-[#B9CFC7] border-emerald-950/10 dark:border-emerald-400/15'
                  }`}
                >
                  {phrase.ar}
                </button>
              ))}
            </div>

            <p className="font-quran text-2xl sm:text-3xl font-bold text-[#0F5D46] dark:text-[#DFB95E] text-center">
              {TASBIH_PHRASES[selectedPhraseIdx].ar}
            </p>
            <p className="text-xs text-[#4A635B] dark:text-[#9BB5AC] mt-1 mb-6">
              {TASBIH_PHRASES[selectedPhraseIdx].ku}
            </p>

            {/* Ergonomic Circular Tap Ring */}
            <button
              type="button"
              onClick={handleTasbihTap}
              aria-label="ژماردنی تەسبیحات"
              className="relative w-56 h-56 rounded-full flex items-center justify-center active:scale-[0.97] transition-transform focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0F5D46]/40"
            >
              <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
                <circle
                  cx="100"
                  cy="100"
                  r="86"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="12"
                  className="text-[#EEF3F0] dark:text-[#162C25]"
                />
                {tasbihTarget > 0 && (
                  <circle
                    cx="100"
                    cy="100"
                    r="86"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={strokeDashoffset}
                    className="text-[#0F5D46] dark:text-[#249F7A] transition-all duration-150"
                  />
                )}
              </svg>

              <div className="absolute inset-4 rounded-full bg-[#F6F8F7] dark:bg-[#132620] border border-emerald-950/10 dark:border-emerald-400/15 flex flex-col items-center justify-center shadow-inner">
                <span className="text-5xl font-extrabold text-[#0E1F1A] dark:text-[#EDF4F1] tabular-nums">
                  {tasbihCount}
                </span>
                <span className="mt-1 text-xs font-medium text-[#4A635B] dark:text-[#9BB5AC] tabular-nums">
                  {tasbihTarget > 0 ? `ئامانج: ${tasbihTarget}` : 'ژماردنی کراوە'}
                </span>
              </div>
            </button>

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={onResetTasbih}
                className="min-h-[44px] px-5 py-2 rounded-xl border border-emerald-950/15 dark:border-emerald-400/20 text-sm font-semibold text-[#354E46] dark:text-[#B9CFC7] hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>سفرکردنەوە</span>
              </button>
            </div>
          </section>

          {/* Target & Stats */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-3xl bg-white dark:bg-[#10211C] border border-emerald-950/10 dark:border-emerald-400/15 p-5 space-y-3">
              <h3 className="text-base font-bold text-[#0E1F1A] dark:text-[#EDF4F1]">
                ئامانجی تەسبیحات
              </h3>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { value: 33, label: '٣٣' },
                  { value: 99, label: '٩٩' },
                  { value: 100, label: '١٠٠' },
                  { value: 0, label: 'بێسنوور' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChangeTarget(opt.value)}
                    className={`min-h-[44px] rounded-xl text-sm font-bold border transition-colors ${
                      tasbihTarget === opt.value
                        ? 'bg-[#0F5D46] text-white border-[#0F5D46] dark:bg-[#249F7A] dark:text-[#08120F] dark:border-[#249F7A]'
                        : 'bg-[#F6F8F7] dark:bg-[#162C25] text-[#354E46] dark:text-[#B9CFC7] border-emerald-950/10 dark:border-emerald-400/15'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-3xl bg-white dark:bg-[#10211C] border border-emerald-950/10 dark:border-emerald-400/15 p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-[#4A635B] dark:text-[#9BB5AC]">
                  کۆی گشتی هەموو زیکرەکان
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#0F5D46] dark:text-[#DFB95E] tabular-nums">
                  {tasbihLifetime.toLocaleString('en-US')}
                </p>
              </div>
              <span className="text-xs text-[#6B827A] dark:text-[#7E9B91]">
                پارێزراوە لەسەر ئامێرەکەت
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
