import React, { useState } from 'react';
import {
  Bell,
  Check,
  Code2,
  Copy,
  MapPin,
  Monitor,
  Moon,
  Smartphone,
  Sun,
  Volume2,
  ChevronDown,
  ChevronUp,
  Info,
  Download,
} from 'lucide-react';
import { SWIFT_WIDGETKIT_CODE } from '../data/swiftWidgetCode';
import {
  AdhanSoundId,
  AsrMadhab,
  CalculationMethodId,
  City,
  DailyPrayerSchedule,
  PrayerKey,
  ThemeMode,
  UserSettings,
} from '../types/app';
import { CALCULATION_METHOD_OPTIONS, PRAYER_LABELS_KU } from '../utils/prayerEngine';
import { playAdhanSound } from '../utils/soundEngine';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: UserSettings;
  city: City;
  schedule: DailyPrayerSchedule;
  onOpenCityPicker: () => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onToggleAlert: (key: PrayerKey) => void;
}

const ADHAN_OPTIONS: { id: AdhanSoundId; labelKu: string; descKu: string }[] = [
  { id: 'makkah', labelKu: 'دەنگی بانگی مەککە', descKu: 'ئاوازی حەرەمی مەککە' },
  { id: 'madinah', labelKu: 'دەنگی بانگی مەدینە', descKu: 'ئاوازی مەدینەی منەوەرە' },
  { id: 'simple', labelKu: 'ئاگادارکەرەوەی سادە', descKu: 'دەنگێکی نەرم و کورت' },
  { id: 'silent', labelKu: 'بێدەنگ', descKu: 'تەنها ئاگادارکردنەوەی نووسراو' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  city,
  schedule,
  onOpenCityPicker,
  onUpdateSettings,
  onToggleAlert,
}) => {
  const [showWidgetCode, setShowWidgetCode] = useState(false);
  const [copiedWidget, setCopiedWidget] = useState(false);
  const [notifStatus, setNotifStatus] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const handleRequestNotifications = async () => {
    if (typeof Notification === 'undefined') return;
    try {
      const res = await Notification.requestPermission();
      setNotifStatus(res);
    } catch {
      // Ignore unsupported environments
    }
  };

  const handleCopySwiftCode = async () => {
    try {
      await navigator.clipboard.writeText(SWIFT_WIDGETKIT_CODE);
      setCopiedWidget(true);
      setTimeout(() => setCopiedWidget(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Location, Calculation & Theme */}
        <div className="lg:col-span-6 space-y-5">
          {/* City Selection */}
          <section className="rounded-3xl bg-white dark:bg-[#10211C] border border-emerald-950/10 dark:border-emerald-400/15 p-5 space-y-3">
            <h2 className="text-base font-bold text-[#0E1F1A] dark:text-[#EDF4F1]">
              شوێن و شار
            </h2>
            <button
              type="button"
              onClick={onOpenCityPicker}
              className="w-full min-h-[58px] px-4 py-3 rounded-2xl bg-[#F6F8F7] dark:bg-[#162C25] border border-emerald-950/10 dark:border-emerald-400/15 flex items-center justify-between gap-3 text-right hover:border-[#0F5D46]"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#0F5D46] text-white dark:bg-[#249F7A] dark:text-[#08120F] flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#0E1F1A] dark:text-[#EDF4F1]">
                    {city.nameKu}
                  </p>
                  <p className="text-xs text-[#4A635B] dark:text-[#9BB5AC]">
                    {city.regionKu} · {city.timezone}
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-[#0F5D46] dark:text-[#DFB95E]">
                گۆڕین
              </span>
            </button>
          </section>

          {/* Calculation Method & Time Format */}
          <section className="rounded-3xl bg-white dark:bg-[#10211C] border border-emerald-950/10 dark:border-emerald-400/15 p-5 space-y-4">
            <h2 className="text-base font-bold text-[#0E1F1A] dark:text-[#EDF4F1]">
              شێوازی حیسابکردن
            </h2>

            <div className="space-y-1.5">
              <label
                htmlFor="calc-method"
                className="text-xs font-medium text-[#4A635B] dark:text-[#9BB5AC] block"
              >
                دەستەی حیسابکردنی کاتی بانگ
              </label>
              <select
                id="calc-method"
                value={settings.calculationMethod}
                onChange={(e) =>
                  onUpdateSettings({
                    calculationMethod: e.target.value as CalculationMethodId,
                  })
                }
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#162C25] text-sm font-semibold text-[#0E1F1A] dark:text-[#EDF4F1] border border-emerald-950/10 dark:border-emerald-400/15 focus:outline-none"
              >
                {CALCULATION_METHOD_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.labelKu} — {opt.descKu}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <p className="text-xs font-medium text-[#4A635B] dark:text-[#9BB5AC] mb-1.5">
                  کاتی نوێژی عەسر
                </p>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#EEF3F0] dark:bg-[#162C25]">
                  {(
                    [
                      { id: 'shafi', label: 'شافعی' },
                      { id: 'hanafi', label: 'حەنەفی' },
                    ] as { id: AsrMadhab; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onUpdateSettings({ asrMadhab: m.id })}
                      className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                        settings.asrMadhab === m.id
                          ? 'bg-white dark:bg-[#0F201B] text-[#0F5D46] dark:text-[#DFB95E] shadow-xs'
                          : 'text-[#4A635B] dark:text-[#9BB5AC]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-[#4A635B] dark:text-[#9BB5AC] mb-1.5">
                  شێوازی کاتژمێر
                </p>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#EEF3F0] dark:bg-[#162C25]">
                  {[
                    { val: false, label: '١٢ کاتژمێر' },
                    { val: true, label: '٢٤ کاتژمێر' },
                  ].map((f) => (
                    <button
                      key={String(f.val)}
                      type="button"
                      onClick={() => onUpdateSettings({ use24Hour: f.val })}
                      className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                        settings.use24Hour === f.val
                          ? 'bg-white dark:bg-[#0F201B] text-[#0F5D46] dark:text-[#DFB95E] shadow-xs'
                          : 'text-[#4A635B] dark:text-[#9BB5AC]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Theme Mode */}
          <section className="rounded-3xl bg-white dark:bg-[#10211C] border border-emerald-950/10 dark:border-emerald-400/15 p-5 space-y-3">
            <h2 className="text-base font-bold text-[#0E1F1A] dark:text-[#EDF4F1]">
              ڕووکاری ئەپ (Theme)
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'light', label: 'ڕووناک', Icon: Sun },
                  { id: 'dark', label: 'تاریک', Icon: Moon },
                  { id: 'system', label: 'سیستەم', Icon: Monitor },
                ] as {
                  id: ThemeMode;
                  label: string;
                  Icon: React.ComponentType<{ className?: string }>;
                }[]
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onUpdateSettings({ themeMode: id })}
                  className={`min-h-[48px] rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                    settings.themeMode === id
                      ? 'bg-[#0F5D46] text-white border-[#0F5D46] dark:bg-[#249F7A] dark:text-[#08120F] dark:border-[#249F7A]'
                      : 'bg-[#F6F8F7] dark:bg-[#162C25] text-[#354E46] dark:text-[#B9CFC7] border-emerald-950/10 dark:border-emerald-400/15'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column: Notifications, Adhan Sound, Widget Preview & About */}
        <div className="lg:col-span-6 space-y-5">
          {/* Prayer Alerts & Adhan Sound */}
          <section className="rounded-3xl bg-white dark:bg-[#10211C] border border-emerald-950/10 dark:border-emerald-400/15 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-base font-bold text-[#0E1F1A] dark:text-[#EDF4F1]">
                ئاگادارکردنەوە و دەنگی بانگ
              </h2>
              {notifStatus !== 'granted' && notifStatus !== 'unsupported' && (
                <button
                  type="button"
                  onClick={handleRequestNotifications}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#EEF3F0] dark:bg-[#162C25] text-xs font-semibold text-[#0F5D46] dark:text-[#DFB95E] flex items-center gap-1.5"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>ڕێگەپێدانی ئاگاداری</span>
                </button>
              )}
            </div>

            {/* Adhan Sound Picker */}
            <div className="space-y-2">
              {ADHAN_OPTIONS.map((opt) => {
                const selected = settings.adhanSound === opt.id;
                return (
                  <div
                    key={opt.id}
                    className={`rounded-2xl border p-3 flex items-center justify-between gap-3 transition-colors ${
                      selected
                        ? 'bg-[#0F5D46]/[0.07] dark:bg-[#249F7A]/15 border-[#0F5D46]/35'
                        : 'bg-[#F6F8F7] dark:bg-[#162C25] border-emerald-950/5 dark:border-emerald-400/10'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ adhanSound: opt.id })}
                      className="flex-1 text-right flex items-center gap-3 min-h-[36px]"
                    >
                      <span
                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          selected
                            ? 'border-[#0F5D46] dark:border-[#DFB95E]'
                            : 'border-[#8CA29A]'
                        }`}
                      >
                        {selected && (
                          <span className="w-2 h-2 rounded-full bg-[#0F5D46] dark:bg-[#DFB95E]" />
                        )}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#0E1F1A] dark:text-[#EDF4F1]">
                          {opt.labelKu}
                        </p>
                        <p className="text-xs text-[#4A635B] dark:text-[#9BB5AC]">
                          {opt.descKu}
                        </p>
                      </div>
                    </button>

                    {opt.id !== 'silent' && (
                      <button
                        type="button"
                        onClick={() => playAdhanSound(opt.id)}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#0F201B] border border-emerald-950/10 dark:border-emerald-400/15 text-xs font-semibold text-[#0F5D46] dark:text-[#4AD1A7] flex items-center gap-1.5 shrink-0"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>تاقیکردنەوە</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Per-prayer alert toggles */}
            <div className="pt-2 border-t border-emerald-950/10 dark:border-emerald-400/10">
              <p className="text-xs font-medium text-[#4A635B] dark:text-[#9BB5AC] mb-2.5">
                ئاگادارکردنەوە بۆ هەر بانگێک
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {(Object.keys(PRAYER_LABELS_KU) as PrayerKey[]).map((key) => {
                  const enabled = settings.prayerAlerts[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onToggleAlert(key)}
                      className={`min-h-[42px] px-3 rounded-xl border text-xs font-semibold flex items-center justify-between transition-colors ${
                        enabled
                          ? 'bg-[#0F5D46] text-white border-[#0F5D46] dark:bg-[#249F7A] dark:text-[#08120F] dark:border-[#249F7A]'
                          : 'bg-[#F6F8F7] dark:bg-[#162C25] text-[#4A635B] dark:text-[#9BB5AC] border-emerald-950/10 dark:border-emerald-400/15'
                      }`}
                    >
                      <span>{PRAYER_LABELS_KU[key]}</span>
                      <span>{enabled ? 'چالاک' : 'ناچالاک'}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* iPhone PWA Install & WidgetKit Guide */}
          <section className="rounded-3xl bg-white dark:bg-[#10211C] border border-emerald-950/10 dark:border-emerald-400/15 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-[#0F5D46] dark:text-[#DFB95E]" />
              <h2 className="text-base font-bold text-[#0E1F1A] dark:text-[#EDF4F1]">
                ویجێتی ئایفۆن (Widget) و دابەزاندن
              </h2>
            </div>

            <PWAInstallButton />

            {/* Live Compact iOS Widget Preview */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#4A635B] dark:text-[#9BB5AC]">
                نموونەی ویجێتی شاشەی سەرەکی ئایفۆن (iOS Widget Preview)
              </p>
              <div className="rounded-3xl bg-gradient-to-bl from-[#0B4635] to-[#147457] p-4 text-white shadow-md">
                <div className="flex items-center justify-between text-xs text-white/80">
                  <span>{city.nameKu}</span>
                  <span dir="ltr" className="tabular-nums font-bold text-[#F2D785]">
                    {schedule.countdownText}
                  </span>
                </div>
                <p className="mt-1 text-base font-bold">
                  بانگی داهاتوو: {schedule.nextPrayer.labelKu} (
                  <span className="tabular-nums">{schedule.nextPrayer.formattedTime}</span>)
                </p>
                <div className="mt-3 grid grid-cols-5 gap-1.5 pt-2.5 border-t border-white/15 text-center">
                  {schedule.prayers
                    .filter((p) => p.key !== 'sunrise')
                    .map((p) => (
                      <div key={p.key} className="space-y-0.5">
                        <p
                          className={`text-[10px] ${
                            p.isNext ? 'text-[#F2D785] font-bold' : 'text-white/75'
                          }`}
                        >
                          {p.labelKu}
                        </p>
                        <p className="text-[11px] font-bold tabular-nums">
                          {p.formattedTime.replace(/\s*(ب\.ن|د\.ن)/, '')}
                        </p>
                      </div>
                    ))}
                </div>
              </div>
              <p className="text-xs text-[#4A635B] dark:text-[#9BB5AC] leading-relaxed">
                بەو پێیەی ویجێتی شاشەی سەرەکی ئایفۆن لە ڕێگەی WidgetKitی Xcodeـەوە کاردەکات، ئەگەر ویستت وەک فایلێکی <span dir="ltr">.ipa</span> بیگۆڕیت، کۆدی ئامادەی SwiftUI WidgetKit لێرەدا داندراوە:
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setShowWidgetCode((v) => !v)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#EEF3F0] dark:bg-[#162C25] text-xs font-semibold text-[#0F5D46] dark:text-[#DFB95E] flex items-center gap-1.5"
              >
                <Code2 className="w-4 h-4" />
                <span>{showWidgetCode ? 'شاردنەوەی کۆدی SwiftUI' : 'بینینی کۆدی SwiftUI WidgetKit'}</span>
                {showWidgetCode ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={handleCopySwiftCode}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-emerald-950/15 dark:border-emerald-400/20 text-xs font-semibold text-[#354E46] dark:text-[#B9CFC7] flex items-center gap-1.5"
              >
                {copiedWidget ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#0F5D46] dark:text-[#4AD1A7]" />
                    <span>کۆپی کرا</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>کۆپیکردنی کۆد</span>
                  </>
                )}
              </button>
            </div>

            {showWidgetCode && (
              <pre
                dir="ltr"
                className="max-h-64 overflow-auto rounded-2xl bg-[#091411] text-[#D7EAE3] p-4 text-[11px] leading-relaxed font-mono border border-emerald-400/15"
              >
                <code>{SWIFT_WIDGETKIT_CODE}</code>
              </pre>
            )}
          </section>

          {/* About Section (دەربارە) */}
          <section className="rounded-3xl bg-white dark:bg-[#10211C] border border-emerald-950/10 dark:border-emerald-400/15 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Info className="w-5 h-5 text-[#0F5D46] dark:text-[#4AD1A7]" />
              <h2 className="text-base font-bold text-[#0E1F1A] dark:text-[#EDF4F1]">
                دەربارە
              </h2>
            </div>
            <p className="text-sm text-[#4A635B] dark:text-[#9BB5AC] leading-relaxed">
              ئەپی <strong>کاتی بانگ</strong> ئەپێکی سەربەخۆ و بێ بەرامبەرە بۆ کاتی بانگەکانی هەموو شار و قەزاکانی کوردستان و جیهان، قیبلەنما، زیکر و تەسبیحات، و قورئانی پیرۆز بە ١٠٠٪ کارکردنی بێ ئینتەرنێت.
            </p>
            <div className="pt-3 border-t border-emerald-950/10 dark:border-emerald-400/10 flex items-center justify-between gap-2 flex-wrap">
              <p className="text-sm font-bold text-[#0F5D46] dark:text-[#DFB95E]">
                دروستکراوە لە لایەن ئاکار
              </p>
              <span className="text-xs text-[#6B827A] dark:text-[#7E9B91] tabular-nums">
                وەشانی 1.0.0
              </span>
            </div>

            <a
              href={`${import.meta.env.BASE_URL}kati-bang-source.zip`}
              download="kati-bang-source.zip"
              className="mt-2 w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-[#0F5D46] hover:bg-[#0B4635] dark:bg-[#249F7A] dark:hover:bg-[#1E8767] text-white dark:text-[#08120F] text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>داگرتنی سۆرس کۆدی تەواو (ZIP)</span>
            </a>
          </section>
        </div>
      </div>
    </div>
  );
};
