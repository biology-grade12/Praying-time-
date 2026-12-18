import React from 'react';
import {
  Bell,
  BellOff,
  Compass,
  MapPin,
  Moon,
  Sun,
  Sunrise,
  Sunset,
  ChevronLeft,
  Sparkles,
} from 'lucide-react';
import {
  City,
  DailyPrayerSchedule,
  PrayerAlertsMap,
  PrayerKey,
} from '../types/app';

interface HomeViewProps {
  city: City;
  schedule: DailyPrayerSchedule;
  alerts: PrayerAlertsMap;
  onToggleAlert: (key: PrayerKey) => void;
  onOpenCityPicker: () => void;
  onNavigateTab: (tab: 'qibla' | 'adhkar' | 'quran') => void;
}

const PRAYER_ICONS: Record<PrayerKey, React.ComponentType<{ className?: string }>> = {
  fajr: Sunrise,
  sunrise: Sun,
  dhuhr: Sun,
  asr: Sun,
  maghrib: Sunset,
  isha: Moon,
};

export const HomeView: React.FC<HomeViewProps> = ({
  city,
  schedule,
  alerts,
  onToggleAlert,
  onOpenCityPicker,
  onNavigateTab,
}) => {
  return (
    <div className="space-y-6">
      {/* Top Grid: Hero Next Prayer + Quick Shortcuts on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Hero Countdown Card */}
        <section
          aria-label="بانگی داهاتوو"
          className="lg:col-span-7 relative overflow-hidden rounded-3xl bg-gradient-to-bl from-[#0B4635] via-[#0F5D46] to-[#147457] dark:from-[#0E2920] dark:via-[#123A2D] dark:to-[#174A3A] text-white p-6 sm:p-7 shadow-lg shadow-emerald-950/15"
        >
          {/* Subtle geometric Islamic background motif */}
          <svg
            aria-hidden="true"
            viewBox="0 0 200 200"
            className="absolute -left-10 -bottom-10 w-56 h-56 text-[#DFB95E]/10 pointer-events-none"
          >
            <rect
              x="35"
              y="35"
              width="130"
              height="130"
              rx="12"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
            />
            <rect
              x="35"
              y="35"
              width="130"
              height="130"
              rx="12"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              transform="rotate(45 100 100)"
            />
          </svg>

          <div className="relative z-10 flex flex-col justify-between h-full gap-6">
            {/* Location & Dates Row */}
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <button
                type="button"
                onClick={onOpenCityPicker}
                className="min-h-[44px] px-3.5 py-2 rounded-2xl bg-white/12 hover:bg-white/20 backdrop-blur-sm flex items-center gap-2 text-sm font-semibold transition-colors"
              >
                <MapPin className="w-4 h-4 text-[#F2D785]" />
                <span>{city.nameKu}</span>
                <span className="text-white/70 text-xs">({city.regionKu})</span>
              </button>

              <div className="text-left text-xs text-white/85 leading-relaxed">
                <p className="font-medium">{schedule.hijriDateKu}</p>
                <p className="text-white/70">{schedule.gregorianDateKu}</p>
              </div>
            </div>

            {/* Countdown Main Focus */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-sm text-[#F2D785] font-medium">
                  بانگی داهاتوو
                </p>
                <div className="mt-1 flex items-baseline gap-3">
                  <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-balance">
                    {schedule.nextPrayer.labelKu}
                  </h2>
                  <span className="text-lg sm:text-xl font-semibold text-white/90 tabular-nums">
                    {schedule.nextPrayer.formattedTime}
                  </span>
                </div>
              </div>

              <div className="sm:text-left">
                <p className="text-xs text-white/75 mb-1">کاتی ماوە</p>
                <p
                  dir="ltr"
                  className="text-3xl sm:text-4xl font-extrabold tabular-nums tracking-tight text-[#F2D785]"
                >
                  {schedule.countdownText}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Right Side Quick Tools on Desktop / 2-Column Strip on Mobile */}
        <div className="lg:col-span-5 grid grid-cols-2 lg:grid-cols-1 gap-3.5">
          <button
            type="button"
            onClick={() => onNavigateTab('qibla')}
            className="min-h-[88px] rounded-2xl bg-white dark:bg-[#10211C] border border-emerald-950/10 dark:border-emerald-400/15 p-4 sm:p-5 flex items-center justify-between gap-3 text-right hover:border-[#0F5D46]/40 dark:hover:border-[#249F7A]/50 transition-colors"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-[#EEF3F0] dark:bg-[#162C25] text-[#0F5D46] dark:text-[#DFB95E] flex items-center justify-center shrink-0">
                <Compass className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#0E1F1A] dark:text-[#EDF4F1] truncate">
                  قیبلەنما
                </p>
                <p className="text-xs text-[#4A635B] dark:text-[#9BB5AC] tabular-nums mt-0.5 truncate">
                  گۆشە {schedule.qiblaBearing}° · {schedule.qiblaDistanceKm.toLocaleString('en-US')} کم
                </p>
              </div>
            </div>
            <ChevronLeft className="w-4 h-4 text-[#6B827A] shrink-0 hidden sm:block" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('adhkar')}
            className="min-h-[88px] rounded-2xl bg-white dark:bg-[#10211C] border border-emerald-950/10 dark:border-emerald-400/15 p-4 sm:p-5 flex items-center justify-between gap-3 text-right hover:border-[#0F5D46]/40 dark:hover:border-[#249F7A]/50 transition-colors"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-[#EEF3F0] dark:bg-[#162C25] text-[#C59B38] dark:text-[#DFB95E] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#0E1F1A] dark:text-[#EDF4F1] truncate">
                  زیکر و تەسبیحات
                </p>
                <p className="text-xs text-[#4A635B] dark:text-[#9BB5AC] mt-0.5 truncate">
                  ئەزکاری بەیانیان و ئێواران
                </p>
              </div>
            </div>
            <ChevronLeft className="w-4 h-4 text-[#6B827A] shrink-0 hidden sm:block" />
          </button>
        </div>
      </div>

      {/* 6 Daily Prayer Times List */}
      <section aria-label="کاتی بانگەکانی ئەمڕۆ">
        <div className="flex items-center justify-between mb-3 px-1">
          <h3 className="text-base font-bold text-[#0E1F1A] dark:text-[#EDF4F1]">
            کاتەکانی ئەمڕۆ
          </h3>
          <span className="text-xs text-[#4A635B] dark:text-[#9BB5AC]">
            حیسابکردنی ١٠٠٪ بێ ئینتەرنێت
          </span>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#10211C] border border-emerald-950/10 dark:border-emerald-400/15 divide-y divide-emerald-950/5 dark:divide-emerald-400/10 overflow-hidden">
          {schedule.prayers.map((prayer) => {
            const Icon = PRAYER_ICONS[prayer.key];
            const alertEnabled = alerts[prayer.key];

            return (
              <div
                key={prayer.key}
                className={`min-h-[64px] px-4 sm:px-5 py-3 flex items-center justify-between gap-3 transition-colors ${
                  prayer.isNext
                    ? 'bg-[#0F5D46]/[0.07] dark:bg-[#249F7A]/15'
                    : prayer.isPassed
                    ? 'opacity-65'
                    : ''
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      prayer.isNext
                        ? 'bg-[#0F5D46] text-white dark:bg-[#249F7A] dark:text-[#08120F]'
                        : 'bg-[#EEF3F0] dark:bg-[#162C25] text-[#0F5D46] dark:text-[#9BB5AC]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`text-sm sm:text-base font-bold ${
                        prayer.isNext
                          ? 'text-[#0F5D46] dark:text-[#4AD1A7]'
                          : 'text-[#0E1F1A] dark:text-[#EDF4F1]'
                      }`}
                    >
                      {prayer.labelKu}
                    </p>
                    {prayer.isNext && (
                      <p className="text-xs text-[#C59B38] dark:text-[#DFB95E] font-medium">
                        بانگی داهاتوو
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`text-base sm:text-lg font-bold tabular-nums ${
                      prayer.isNext
                        ? 'text-[#0F5D46] dark:text-[#DFB95E]'
                        : 'text-[#0E1F1A] dark:text-[#EDF4F1]'
                    }`}
                  >
                    {prayer.formattedTime}
                  </span>

                  <button
                    type="button"
                    onClick={() => onToggleAlert(prayer.key)}
                    aria-label={
                      alertEnabled
                        ? `ناچالاککردنی ئاگادارکردنەوەی ${prayer.labelKu}`
                        : `چالاککردنی ئاگادارکردنەوەی ${prayer.labelKu}`
                    }
                    className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-colors ${
                      alertEnabled
                        ? 'text-[#0F5D46] dark:text-[#4AD1A7] hover:bg-emerald-950/5 dark:hover:bg-white/5'
                        : 'text-[#8CA29A] dark:text-[#5B746C] hover:bg-emerald-950/5 dark:hover:bg-white/5'
                    }`}
                  >
                    {alertEnabled ? (
                      <Bell className="w-4 h-4" />
                    ) : (
                      <BellOff className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
