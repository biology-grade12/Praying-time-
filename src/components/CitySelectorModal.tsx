import React, { useMemo, useState } from 'react';
import { Check, MapPin, Navigation, Search, X } from 'lucide-react';
import { CITIES } from '../data/cities';
import { City } from '../types/app';

interface CitySelectorModalProps {
  isOpen: boolean;
  isOnboarding: boolean;
  selectedCityId: string;
  onSelectCity: (cityId: string) => void;
  onClose?: () => void;
}

export const CitySelectorModal: React.FC<CitySelectorModalProps> = ({
  isOpen,
  isOnboarding,
  selectedCityId,
  onSelectCity,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [filterRegion, setFilterRegion] = useState<'all' | 'kurdistan' | 'world'>('all');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const featuredCities = useMemo(() => CITIES.filter((c) => c.featured), []);

  const filteredCities = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CITIES.filter((city) => {
      if (filterRegion === 'kurdistan' && !city.isKurdistan) return false;
      if (filterRegion === 'world' && city.isKurdistan) return false;
      if (!q) return true;
      return (
        city.nameKu.toLowerCase().includes(q) ||
        city.nameEn.toLowerCase().includes(q) ||
        city.regionKu.toLowerCase().includes(q) ||
        city.countryKu.toLowerCase().includes(q)
      );
    });
  }, [query, filterRegion]);

  if (!isOpen) return null;

  const handleFindNearestByGPS = () => {
    if (!navigator.geolocation) {
      setGpsError('ئامێرەکەت پشتگیری دۆزینەوەی شوێن ناکات.');
      return;
    }
    setGpsLoading(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        let closest: City = CITIES[0];
        let minDist = Infinity;
        for (const c of CITIES) {
          const d = Math.hypot(c.lat - latitude, c.lng - longitude);
          if (d < minDist) {
            minDist = d;
            closest = c;
          }
        }
        setGpsLoading(false);
        onSelectCity(closest.id);
      },
      () => {
        setGpsLoading(false);
        setGpsError('دەسەڵاتی شوێن نەدرا. تکایە شارەکەت لە لیستەکە هەڵبژێرە.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isOnboarding ? 'بەخێربێن بۆ ئەپی کاتی بانگ' : 'هەڵبژاردنی شار'}
    >
      <div className="w-full sm:max-w-lg bg-white dark:bg-[#0F201B] rounded-t-3xl sm:rounded-3xl border border-emerald-950/10 dark:border-emerald-400/15 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-5 pt-5 pb-4 border-b border-emerald-950/10 dark:border-emerald-400/10 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#0E1F1A] dark:text-[#EDF4F1] text-balance">
              {isOnboarding ? 'بەخێربێن بۆ ئەپی کاتی بانگ' : 'هەڵبژاردنی شار'}
            </h2>
            <p className="mt-1 text-sm text-[#4A635B] dark:text-[#9BB5AC]">
              {isOnboarding
                ? 'بۆ حیسابکردنی وردی کاتی بانگەکان و قیبلە بێ ئینتەرنێت، شارەکەت هەڵبژێرە.'
                : 'شارەکەت بگۆڕە بۆ هەر شار و قەزایەکی کوردستان یان جیهان.'}
            </p>
          </div>
          {!isOnboarding && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="داخستن"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#4A635B] dark:text-[#9BB5AC] hover:bg-emerald-950/5 dark:hover:bg-white/5 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Search & GPS */}
        <div className="px-5 py-3 space-y-3 border-b border-emerald-950/5 dark:border-emerald-400/10">
          <div className="relative">
            <Search className="w-4 h-4 text-[#4A635B] dark:text-[#9BB5AC] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="گەڕان بۆ شار (بۆ نموونە: سەیدسادق، سلێمانی، لەندەن...)"
              className="w-full h-11 pr-10 pl-4 rounded-xl bg-[#F2F5F4] dark:bg-[#162C25] text-sm text-[#0E1F1A] dark:text-[#EDF4F1] placeholder:text-[#6B827A] border border-transparent focus:border-[#0F5D46] dark:focus:border-[#249F7A] focus:outline-none transition-colors"
            />
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1 p-1 bg-[#EEF3F0] dark:bg-[#162C25] rounded-xl">
              {(
                [
                  { id: 'all', label: 'هەموو' },
                  { id: 'kurdistan', label: 'کوردستان' },
                  { id: 'world', label: 'جیهان' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterRegion(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                    filterRegion === tab.id
                      ? 'bg-white dark:bg-[#0F201B] text-[#0F5D46] dark:text-[#DFB95E] shadow-xs'
                      : 'text-[#4A635B] dark:text-[#9BB5AC]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleFindNearestByGPS}
              disabled={gpsLoading}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-emerald-950/15 dark:border-emerald-400/20 text-xs font-medium text-[#0F5D46] dark:text-[#4AD1A7] hover:bg-emerald-950/5 dark:hover:bg-white/5 flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Navigation className="w-3.5 h-3.5" />
              {gpsLoading ? 'دەدۆزرێتەوە...' : 'نزیکترین شار (GPS)'}
            </button>
          </div>

          {gpsError && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{gpsError}</p>
          )}
        </div>

        {/* Quick-pick featured Kurdistan cities when search is empty */}
        {!query && filterRegion !== 'world' && (
          <div className="px-5 pt-3 pb-2">
            <p className="text-xs font-medium text-[#4A635B] dark:text-[#9BB5AC] mb-2">
              شارە سەرەکییەکان
            </p>
            <div className="flex flex-wrap gap-2">
              {featuredCities.map((city) => {
                const active = city.id === selectedCityId;
                return (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => onSelectCity(city.id)}
                    className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#0F5D46] text-white border-[#0F5D46] dark:bg-[#249F7A] dark:text-[#08120F] dark:border-[#249F7A]'
                        : 'bg-[#F6F8F7] dark:bg-[#162C25] text-[#0E1F1A] dark:text-[#EDF4F1] border-emerald-950/10 dark:border-emerald-400/15 hover:border-[#0F5D46]'
                    }`}
                  >
                    {city.nameKu}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* City List */}
        <div className="flex-1 overflow-y-auto px-5 py-2 divide-y divide-emerald-950/5 dark:divide-emerald-400/10">
          {filteredCities.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#4A635B] dark:text-[#9BB5AC]">
              هیچ شارێک بەم ناوە نەدۆزرایەوە.
            </div>
          ) : (
            filteredCities.map((city) => {
              const active = city.id === selectedCityId;
              return (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => onSelectCity(city.id)}
                  className="w-full min-h-[56px] py-2.5 flex items-center justify-between gap-3 text-right hover:bg-emerald-950/[0.03] dark:hover:bg-white/[0.03] px-2 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-[#0F5D46] text-white dark:bg-[#249F7A] dark:text-[#08120F]'
                          : 'bg-[#EEF3F0] dark:bg-[#162C25] text-[#0F5D46] dark:text-[#9BB5AC]'
                      }`}
                    >
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0E1F1A] dark:text-[#EDF4F1] truncate">
                        {city.nameKu}
                      </p>
                      <p className="text-xs text-[#4A635B] dark:text-[#9BB5AC] truncate">
                        {city.regionKu} · {city.nameEn}
                      </p>
                    </div>
                  </div>
                  {active && (
                    <Check className="w-5 h-5 text-[#0F5D46] dark:text-[#DFB95E] shrink-0" />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
