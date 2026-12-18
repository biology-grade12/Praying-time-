import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  Home,
  Moon,
  Settings,
  Sparkles,
  Sun,
  WifiOff,
} from 'lucide-react';
import { AdhkarView } from './components/AdhkarView';
import { CitySelectorModal } from './components/CitySelectorModal';
import { HomeView } from './components/HomeView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { QiblaView } from './components/QiblaView';
import { QuranView } from './components/QuranView';
import { SettingsView } from './components/SettingsView';
import { findCityById } from './data/cities';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { AppTab, PrayerKey, UserSettings } from './types/app';
import { loadUserSettings, saveUserSettings } from './utils/offlineStorage';
import { computeDailyPrayerSchedule, PRAYER_LABELS_KU } from './utils/prayerEngine';
import { playAdhanSound } from './utils/soundEngine';

const NAV_ITEMS: {
  id: AppTab;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'سەرەکی', Icon: Home },
  { id: 'qibla', label: 'قیبلە', Icon: Compass },
  { id: 'quran', label: 'قورئان', Icon: BookOpen },
  { id: 'adhkar', label: 'زیکر', Icon: Sparkles },
  { id: 'settings', label: 'ڕێکخستن', Icon: Settings },
];

export default function App() {
  const [settings, setSettings] = useState<UserSettings>(() => loadUserSettings());
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [cityPickerOpen, setCityPickerOpen] = useState<boolean>(false);
  const [now, setNow] = useState<Date>(() => new Date());
  const isOnline = useOnlineStatus();
  const firedAlertsRef = useRef<Set<string>>(new Set());

  // Live 1-second timer for countdown & prayer alert check
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Theme application (Light / Dark / System)
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const isDark =
        settings.themeMode === 'dark' ||
        (settings.themeMode === 'system' && media.matches);
      root.classList.toggle('dark', isDark);

      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute('content', isDark ? '#08120F' : '#0F5D46');
      }
    };

    applyTheme();
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [settings.themeMode]);

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveUserSettings(next);
      return next;
    });
  }, []);

  const city = useMemo(() => findCityById(settings.cityId), [settings.cityId]);

  const schedule = useMemo(
    () =>
      computeDailyPrayerSchedule(
        city,
        now,
        settings.calculationMethod,
        settings.asrMadhab,
        settings.use24Hour
      ),
    [city, now, settings.calculationMethod, settings.asrMadhab, settings.use24Hour]
  );

  // Foreground Prayer Alert & Adhan trigger when prayer time arrives
  useEffect(() => {
    const nowMs = now.getTime();
    const dayKey = now.toISOString().slice(0, 10);

    for (const prayer of schedule.prayers) {
      if (!settings.prayerAlerts[prayer.key]) continue;
      const diff = nowMs - prayer.time.getTime();
      const alertId = `${dayKey}:${city.id}:${prayer.key}`;
      if (diff >= 0 && diff < 3000 && !firedAlertsRef.current.has(alertId)) {
        firedAlertsRef.current.add(alertId);
        playAdhanSound(settings.adhanSound);

        if (
          typeof Notification !== 'undefined' &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification('کاتی بانگ', {
              body: `کاتی بانگی ${PRAYER_LABELS_KU[prayer.key]} لە ${city.nameKu} (${prayer.formattedTime})`,
              icon: `${import.meta.env.BASE_URL}pwa-192x192.png`,
            });
          } catch {
            // Ignore notification errors in restricted contexts
          }
        }
      }
    }
  }, [now, schedule.prayers, settings.prayerAlerts, settings.adhanSound, city.id, city.nameKu]);

  const handleToggleAlert = useCallback((key: PrayerKey) => {
    setSettings((prev) => {
      const next: UserSettings = {
        ...prev,
        prayerAlerts: {
          ...prev.prayerAlerts,
          [key]: !prev.prayerAlerts[key],
        },
      };
      saveUserSettings(next);
      return next;
    });
  }, []);

  const handleSelectCity = useCallback(
    (cityId: string) => {
      updateSettings({
        cityId,
        hasCompletedOnboarding: true,
      });
      setCityPickerOpen(false);
    },
    [updateSettings]
  );

  const handleQuickToggleTheme = () => {
    const isCurrentlyDark = document.documentElement.classList.contains('dark');
    updateSettings({ themeMode: isCurrentlyDark ? 'light' : 'dark' });
  };

  return (
    <div dir="rtl" className="min-h-screen flex flex-col bg-[#F6F8F7] dark:bg-[#08120F]">
      {/* Compact Top App Bar (Mobile & Desktop) */}
      <header className="sticky top-0 z-30 h-14 pt-safe bg-white/90 dark:bg-[#0B1915]/90 backdrop-blur-md border-b border-emerald-950/10 dark:border-emerald-400/15">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <img
              src={`${import.meta.env.BASE_URL}icon.svg`}
              alt="کاتی بانگ"
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-lg shrink-0"
            />
            <span className="text-base sm:text-lg font-extrabold text-[#0E1F1A] dark:text-[#EDF4F1] whitespace-nowrap shrink-0">
              کاتی بانگ
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={handleQuickToggleTheme}
              aria-label="گۆڕینی دۆخی ڕووناکی"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-[#EEF3F0] dark:bg-[#162C25] text-[#0F5D46] dark:text-[#DFB95E] flex items-center justify-center hover:opacity-90 transition-opacity"
            >
              <Sun className="w-4 h-4 hidden dark:block" />
              <Moon className="w-4 h-4 block dark:hidden" />
            </button>
          </div>
        </div>
      </header>

      {/* Non-intrusive Offline Mode Notice */}
      {!isOnline && (
        <div className="bg-[#0F5D46] dark:bg-[#16362B] text-white text-xs py-1.5 px-4 text-center flex items-center justify-center gap-2">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>دۆخی بێ ئینتەرنێت — کاتی بانگ، قیبلە و قورئانی داگیراو بە تەواوی کاردەکەن</span>
        </div>
      )}

      {/* Main Responsive Container (Desktop Sidebar + Mobile Bottom Tab Bar) */}
      <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24 lg:pb-10 lg:flex lg:gap-7 items-start">
        {/* Desktop Navigation Rail */}
        <aside
          aria-label="بەشەکانی ئەپ"
          className="hidden lg:flex flex-col w-60 shrink-0 sticky top-20 rounded-3xl bg-white dark:bg-[#10211C] border border-emerald-950/10 dark:border-emerald-400/15 p-3 space-y-1"
        >
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`w-full min-h-[48px] px-4 rounded-2xl text-sm font-semibold flex items-center gap-3 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#0F5D46] text-white dark:bg-[#249F7A] dark:text-[#08120F]'
                    : 'text-[#354E46] dark:text-[#B9CFC7] hover:bg-[#F6F8F7] dark:hover:bg-[#162C25]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}

          <div className="pt-3 mt-2 border-t border-emerald-950/10 dark:border-emerald-400/10 px-3 py-2 text-xs text-[#6B827A] dark:text-[#7E9B91]">
            <p className="font-semibold text-[#0E1F1A] dark:text-[#EDF4F1]">
              {city.nameKu}
            </p>
            <p className="mt-0.5">دروستکراوە لە لایەن ئاکار</p>
          </div>
        </aside>

        {/* Active Screen */}
        <main className="flex-1 min-w-0">
          {activeTab === 'home' && (
            <HomeView
              city={city}
              schedule={schedule}
              alerts={settings.prayerAlerts}
              onToggleAlert={handleToggleAlert}
              onOpenCityPicker={() => setCityPickerOpen(true)}
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === 'qibla' && (
            <QiblaView
              city={city}
              qiblaBearing={schedule.qiblaBearing}
              qiblaDistanceKm={schedule.qiblaDistanceKm}
              onOpenCityPicker={() => setCityPickerOpen(true)}
            />
          )}

          {activeTab === 'quran' && (
            <QuranView
              selectedReciterId={settings.selectedReciterId}
              fontSize={settings.quranFontSize}
              onChangeReciter={(reciterId) =>
                updateSettings({ selectedReciterId: reciterId })
              }
              onChangeFontSize={(size) =>
                updateSettings({ quranFontSize: size })
              }
            />
          )}

          {activeTab === 'adhkar' && (
            <AdhkarView
              tasbihCount={settings.tasbihCount}
              tasbihTarget={settings.tasbihTarget}
              tasbihLifetime={settings.tasbihTotalLifetime}
              onIncrementTasbih={() =>
                updateSettings({
                  tasbihCount: settings.tasbihCount + 1,
                  tasbihTotalLifetime: settings.tasbihTotalLifetime + 1,
                })
              }
              onResetTasbih={() => updateSettings({ tasbihCount: 0 })}
              onChangeTarget={(target) => updateSettings({ tasbihTarget: target })}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              city={city}
              schedule={schedule}
              onOpenCityPicker={() => setCityPickerOpen(true)}
              onUpdateSettings={updateSettings}
              onToggleAlert={handleToggleAlert}
            />
          )}
        </main>
      </div>

      {/* Fixed Bottom Thumb-Zone Tab Bar (Mobile / Tablet) */}
      <nav
        aria-label="گەڕان لە ئەپ"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0B1915]/95 backdrop-blur-md border-t border-emerald-950/10 dark:border-emerald-400/15 pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-16 max-w-xl mx-auto px-1">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
                  active
                    ? 'text-[#0F5D46] dark:text-[#DFB95E]'
                    : 'text-[#6B827A] dark:text-[#7E9B91]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* First-Time Onboarding & Settings City Picker Modal */}
      <CitySelectorModal
        isOpen={!settings.hasCompletedOnboarding || cityPickerOpen}
        isOnboarding={!settings.hasCompletedOnboarding}
        selectedCityId={settings.cityId}
        onSelectCity={handleSelectCity}
        onClose={
          settings.hasCompletedOnboarding
            ? () => setCityPickerOpen(false)
            : undefined
        }
      />
    </div>
  );
}
