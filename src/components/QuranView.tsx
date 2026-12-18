import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  HardDrive,
  Pause,
  Play,
  Search,
  SkipBack,
  SkipForward,
  Volume2,
  WifiOff,
} from 'lucide-react';
import {
  BUNDLED_SURAH_NUMBERS,
  RECITERS,
  SURAHS_META,
} from '../data/quranMeta';
import { SurahContent, SurahMeta } from '../types/app';
import {
  buildAyahAudioUrl,
  downloadSurahForOffline,
  fetchOrLoadSurahContent,
  getAudioDownloadKey,
  getCachedSurahNumbers,
  getDownloadedAudioKeys,
  resolveCachedAudioSrc,
} from '../utils/offlineStorage';

interface QuranViewProps {
  selectedReciterId: string;
  fontSize: number;
  onChangeReciter: (reciterId: string) => void;
  onChangeFontSize: (size: number) => void;
}

export const QuranView: React.FC<QuranViewProps> = ({
  selectedReciterId,
  fontSize,
  onChangeReciter,
  onChangeFontSize,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'offline'>('all');
  const [cachedSurahs, setCachedSurahs] = useState<number[]>(
    Array.from(BUNDLED_SURAH_NUMBERS)
  );
  const [downloadedAudioKeys, setDownloadedAudioKeys] = useState<string[]>([]);

  const [activeSurah, setActiveSurah] = useState<SurahMeta | null>(null);
  const [surahContent, setSurahContent] = useState<SurahContent | null>(null);
  const [loadingSurah, setLoadingSurah] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Audio Playback State
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentAyahIdx, setCurrentAyahIdx] = useState<number>(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeBlobUrlRef = useRef<string | null>(null);
  const ayahRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  const activeReciter = useMemo(
    () => RECITERS.find((r) => r.id === selectedReciterId) ?? RECITERS[0],
    [selectedReciterId]
  );

  // Refresh offline cache index on mount
  useEffect(() => {
    getCachedSurahNumbers().then(setCachedSurahs);
    getDownloadedAudioKeys().then(setDownloadedAudioKeys);
  }, []);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (activeBlobUrlRef.current) {
        URL.revokeObjectURL(activeBlobUrlRef.current);
      }
    };
  }, []);

  const filteredSurahs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SURAHS_META.filter((s) => {
      const hasOfflineText = cachedSurahs.includes(s.number);
      const hasOfflineAudio = downloadedAudioKeys.includes(
        getAudioDownloadKey(s.number, activeReciter.id)
      );
      if (filterMode === 'offline' && !hasOfflineText && !hasOfflineAudio) {
        return false;
      }
      if (!q) return true;
      return (
        s.nameAr.includes(q) ||
        s.nameKu.toLowerCase().includes(q) ||
        String(s.number) === q
      );
    });
  }, [searchQuery, filterMode, cachedSurahs, downloadedAudioKeys, activeReciter.id]);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
  };

  const openSurah = async (surah: SurahMeta) => {
    stopAudio();
    setActiveSurah(surah);
    setSurahContent(null);
    setCurrentAyahIdx(0);
    setLoadingSurah(true);
    setLoadError(null);
    setAudioError(null);

    try {
      const content = await fetchOrLoadSurahContent(surah.number);
      setSurahContent(content);
      setCachedSurahs((prev) =>
        prev.includes(surah.number) ? prev : [...prev, surah.number]
      );
    } catch {
      setLoadError(
        'بۆ کردنەوەی ئەم سورەتە بۆ یەکەم جار پێویستە ئینتەرنێت هەبێت، پاشان بۆ هەمیشە بێ ئینتەرنێت دەمێنێتەوە.'
      );
    } finally {
      setLoadingSurah(false);
    }
  };

  const playAyahAtIndex = async (idx: number, contentOverride?: SurahContent) => {
    const content = contentOverride ?? surahContent;
    if (!content || idx < 0 || idx >= content.ayahs.length) {
      setIsPlaying(false);
      return;
    }

    setAudioError(null);
    setCurrentAyahIdx(idx);

    const targetEl = ayahRefs.current[idx];
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    const ayah = content.ayahs[idx];
    const url = buildAyahAudioUrl(activeReciter, ayah.number);

    try {
      const { src, isBlobUrl } = await resolveCachedAudioSrc(url);
      if (activeBlobUrlRef.current) {
        URL.revokeObjectURL(activeBlobUrlRef.current);
        activeBlobUrlRef.current = null;
      }
      if (isBlobUrl) {
        activeBlobUrlRef.current = src;
      }

      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      const audio = audioRef.current;
      audio.src = src;
      audio.onended = () => {
        if (idx + 1 < content.ayahs.length) {
          playAyahAtIndex(idx + 1, content);
        } else {
          setIsPlaying(false);
        }
      };
      audio.onerror = () => {
        setIsPlaying(false);
        setAudioError(
          'نەتوانرا دەنگەکە لێبدرێت. ئەگەر بێ ئینتەرنێتیت، سەرەتا دوگمەی داگرتن داگرە.'
        );
      };

      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
      setAudioError(
        'نەتوانرا دەنگی قورئانخوێنەکە لێبدرێت. تکایە هێڵی ئینتەرنێت بپشکنە یان سورەتەکە دابگرە.'
      );
    }
  };

  const handleTogglePlay = () => {
    if (!surahContent) return;
    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else if (audioRef.current && audioRef.current.src && audioRef.current.paused && audioRef.current.currentTime > 0) {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {
        playAyahAtIndex(currentAyahIdx);
      });
    } else {
      playAyahAtIndex(currentAyahIdx);
    }
  };

  const handleDownloadCurrentSurah = async () => {
    if (!activeSurah || downloadProgress !== null) return;
    setAudioError(null);
    setDownloadProgress(0);
    try {
      const content = await downloadSurahForOffline(
        activeSurah.number,
        activeReciter,
        (pct) => setDownloadProgress(pct)
      );
      setSurahContent(content);
      setCachedSurahs((prev) =>
        prev.includes(activeSurah.number) ? prev : [...prev, activeSurah.number]
      );
      const key = getAudioDownloadKey(activeSurah.number, activeReciter.id);
      setDownloadedAudioKeys((prev) => (prev.includes(key) ? prev : [...prev, key]));
    } catch {
      setAudioError(
        'داگرتن سەرکەوتوو نەبوو. تکایە دڵنیابە لە بوونی ئینتەرنێت لە کاتی داگرتندا.'
      );
    } finally {
      setTimeout(() => setDownloadProgress(null), 600);
    }
  };

  // Surah Reader View
  if (activeSurah) {
    const isAudioDownloaded = downloadedAudioKeys.includes(
      getAudioDownloadKey(activeSurah.number, activeReciter.id)
    );

    return (
      <div className="space-y-4 pb-24">
        {/* Top Reader Toolbar */}
        <div className="rounded-2xl bg-white dark:bg-[#10211C] border border-emerald-950/10 dark:border-emerald-400/15 p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                stopAudio();
                setActiveSurah(null);
              }}
              className="min-h-[44px] px-3 rounded-xl bg-[#EEF3F0] dark:bg-[#162C25] text-[#0E1F1A] dark:text-[#EDF4F1] text-sm font-semibold flex items-center gap-1.5 hover:opacity-90"
            >
              <ArrowRight className="w-4 h-4" />
              <span>سورەتەکان</span>
            </button>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#0E1F1A] dark:text-[#EDF4F1]">
                سورەتی {activeSurah.nameAr}
              </h2>
              <p className="text-xs text-[#4A635B] dark:text-[#9BB5AC]">
                {activeSurah.revelationType === 'Meccan' ? 'مەککی' : 'مەدەنی'} ·{' '}
                {activeSurah.ayahCount} ئایەت
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Font size controls */}
            <div className="flex items-center gap-1 bg-[#F6F8F7] dark:bg-[#162C25] rounded-xl p-1 border border-emerald-950/10 dark:border-emerald-400/10">
              <button
                type="button"
                onClick={() => onChangeFontSize(Math.max(20, fontSize - 2))}
                aria-label="بچووککردنەوەی فۆنت"
                className="min-h-[36px] min-w-[36px] rounded-lg text-xs font-bold text-[#354E46] dark:text-[#B9CFC7] hover:bg-white dark:hover:bg-[#0F201B]"
              >
                ئـ-
              </button>
              <button
                type="button"
                onClick={() => onChangeFontSize(Math.min(38, fontSize + 2))}
                aria-label="گەورەکردنەوەی فۆنت"
                className="min-h-[36px] min-w-[36px] rounded-lg text-sm font-bold text-[#354E46] dark:text-[#B9CFC7] hover:bg-white dark:hover:bg-[#0F201B]"
              >
                ئـ+
              </button>
            </div>

            {/* Offline Audio Download Button */}
            <button
              type="button"
              onClick={handleDownloadCurrentSurah}
              disabled={downloadProgress !== null}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                isAudioDownloaded
                  ? 'bg-[#0F5D46]/10 dark:bg-[#249F7A]/20 text-[#0F5D46] dark:text-[#4AD1A7] border border-[#0F5D46]/25'
                  : 'bg-[#0F5D46] hover:bg-[#0B4635] dark:bg-[#249F7A] dark:text-[#08120F] text-white'
              }`}
            >
              {downloadProgress !== null ? (
                <span className="tabular-nums">دادەگیرێت {downloadProgress}%</span>
              ) : isAudioDownloaded ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>داگیراوە (ئۆفلاین)</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>داگرتن بۆ ئۆفلاین</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Reciter Picker */}
        <div className="rounded-2xl bg-white dark:bg-[#10211C] border border-emerald-950/10 dark:border-emerald-400/15 p-3.5 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4A635B] dark:text-[#9BB5AC]">
            <Volume2 className="w-4 h-4 text-[#0F5D46] dark:text-[#DFB95E]" />
            <span>قورئانخوێن:</span>
          </div>
          <select
            value={activeReciter.id}
            onChange={(e) => {
              stopAudio();
              onChangeReciter(e.target.value);
            }}
            aria-label="هەڵبژاردنی قورئانخوێن"
            className="min-h-[40px] flex-1 sm:flex-none sm:min-w-[230px] px-3 rounded-xl bg-[#F6F8F7] dark:bg-[#162C25] text-sm font-semibold text-[#0E1F1A] dark:text-[#EDF4F1] border border-emerald-950/10 dark:border-emerald-400/15 focus:outline-none"
          >
            {RECITERS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nameKu}
              </option>
            ))}
          </select>
        </div>

        {audioError && (
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300/60 dark:border-amber-600/40 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>{audioError}</span>
          </div>
        )}

        {/* Mushaf Content */}
        <article className="rounded-3xl bg-white dark:bg-[#10211C] border border-emerald-950/10 dark:border-emerald-400/15 p-5 sm:p-8">
          {loadingSurah ? (
            <div className="py-16 text-center text-sm text-[#4A635B] dark:text-[#9BB5AC]">
              دەقی قورئان ئامادە دەکرێت...
            </div>
          ) : loadError ? (
            <div className="py-12 text-center space-y-4">
              <p className="text-sm text-rose-600 dark:text-rose-400 max-w-md mx-auto">
                {loadError}
              </p>
              <button
                type="button"
                onClick={() => openSurah(activeSurah)}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0F5D46] text-white text-sm font-semibold"
              >
                هەوڵدانەوە
              </button>
            </div>
          ) : (
            surahContent && (
              <div className="space-y-6">
                {/* Bismillah except Surah 9 (At-Tawbah) and Surah 1 (already Ayah 1) */}
                {activeSurah.number !== 1 && activeSurah.number !== 9 && (
                  <p className="font-quran text-2xl sm:text-3xl text-center text-[#0F5D46] dark:text-[#DFB95E] pb-4 border-b border-emerald-950/10 dark:border-emerald-400/10">
                    بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                  </p>
                )}

                <div className="space-y-3" dir="rtl">
                  {surahContent.ayahs.map((ayah, idx) => {
                    const isCurrent = isPlaying && currentAyahIdx === idx;
                    const isSelected = currentAyahIdx === idx;

                    return (
                      <button
                        key={ayah.number}
                        ref={(el) => {
                          ayahRefs.current[idx] = el;
                        }}
                        type="button"
                        onClick={() => playAyahAtIndex(idx)}
                        className={`w-full text-right rounded-2xl px-4 py-3.5 transition-colors block border ${
                          isCurrent
                            ? 'bg-[#0F5D46]/10 dark:bg-[#249F7A]/20 border-[#0F5D46]/40 dark:border-[#249F7A]/50'
                            : isSelected
                            ? 'bg-[#F6F8F7] dark:bg-[#162C25]/70 border-emerald-950/10 dark:border-emerald-400/15'
                            : 'border-transparent hover:bg-[#F6F8F7] dark:hover:bg-[#162C25]/40'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p
                            className="font-quran text-[#0E1F1A] dark:text-[#EDF4F1] flex-1"
                            style={{ fontSize: `${fontSize}px`, lineHeight: 2.1 }}
                          >
                            {ayah.text}{' '}
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-[#C59B38]/60 text-xs font-sans font-bold text-[#0F5D46] dark:text-[#DFB95E] align-middle mx-1 tabular-nums">
                              {ayah.numberInSurah}
                            </span>
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )
          )}
        </article>

        {/* Synced Audio Control Bar */}
        {surahContent && (
          <div className="fixed bottom-[72px] lg:bottom-5 left-4 right-4 lg:right-[280px] z-30 max-w-2xl mx-auto rounded-2xl bg-[#0B4635] dark:bg-[#14362B] text-white p-3 shadow-xl border border-white/10 flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold truncate">
                {activeSurah.nameAr} · ئایەتی {surahContent.ayahs[currentAyahIdx]?.numberInSurah ?? 1}
              </p>
              <p className="text-[11px] text-white/75 truncate">
                {activeReciter.nameKu}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0" dir="ltr">
              <button
                type="button"
                onClick={() =>
                  playAyahAtIndex(Math.max(0, currentAyahIdx - 1))
                }
                aria-label="ئایەتی پێشوو"
                className="min-h-[42px] min-w-[42px] rounded-xl hover:bg-white/10 flex items-center justify-center"
              >
                <SkipBack className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={isPlaying ? 'وەستان' : 'لێدان'}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-[#DFB95E] text-[#08120F] flex items-center justify-center font-bold hover:opacity-95"
              >
                {isPlaying ? (
                  <Pause className="w-5 h-5" />
                ) : (
                  <Play className="w-5 h-5 ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  playAyahAtIndex(
                    Math.min(surahContent.ayahs.length - 1, currentAyahIdx + 1)
                  )
                }
                aria-label="ئایەتی دواتر"
                className="min-h-[42px] min-w-[42px] rounded-xl hover:bg-white/10 flex items-center justify-center"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Surah Directory View
  return (
    <div className="space-y-5">
      {/* Header & Filter Controls */}
      <div className="rounded-3xl bg-white dark:bg-[#10211C] border border-emerald-950/10 dark:border-emerald-400/15 p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-lg font-bold text-[#0E1F1A] dark:text-[#EDF4F1]">
              قورئانی پیرۆز
            </h2>
            <p className="text-xs text-[#4A635B] dark:text-[#9BB5AC] mt-0.5">
              خوێندنەوە و داگرتنی دەنگی قورئانخوێنان بۆ کارکردنی ئۆفلاین
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#EEF3F0] dark:bg-[#162C25] rounded-xl">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                filterMode === 'all'
                  ? 'bg-white dark:bg-[#0F201B] text-[#0F5D46] dark:text-[#DFB95E] shadow-xs'
                  : 'text-[#4A635B] dark:text-[#9BB5AC]'
              }`}
            >
              هەموو (١١٤)
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('offline')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                filterMode === 'offline'
                  ? 'bg-white dark:bg-[#0F201B] text-[#0F5D46] dark:text-[#DFB95E] shadow-xs'
                  : 'text-[#4A635B] dark:text-[#9BB5AC]'
              }`}
            >
              ئۆفلاین ({cachedSurahs.length})
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#4A635B] dark:text-[#9BB5AC] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="گەڕان بە ناوی سورەت یان ژمارە (بۆ نموونە: الفاتحة، ١٨، الملك...)"
            className="w-full h-11 pr-10 pl-4 rounded-xl bg-[#F2F5F4] dark:bg-[#162C25] text-sm text-[#0E1F1A] dark:text-[#EDF4F1] placeholder:text-[#6B827A] focus:outline-none border border-transparent focus:border-[#0F5D46] dark:focus:border-[#249F7A]"
          />
        </div>
      </div>

      {/* Surah Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filteredSurahs.map((surah) => {
          const textReady = cachedSurahs.includes(surah.number);
          const audioReady = downloadedAudioKeys.includes(
            getAudioDownloadKey(surah.number, activeReciter.id)
          );

          return (
            <button
              key={surah.number}
              type="button"
              onClick={() => openSurah(surah)}
              className="min-h-[72px] rounded-2xl bg-white dark:bg-[#10211C] border border-emerald-950/10 dark:border-emerald-400/15 p-4 flex items-center justify-between gap-3 text-right hover:border-[#0F5D46]/45 dark:hover:border-[#249F7A]/50 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#EEF3F0] dark:bg-[#162C25] text-[#0F5D46] dark:text-[#DFB95E] font-bold text-sm tabular-nums flex items-center justify-center shrink-0">
                  {surah.number}
                </div>
                <div className="min-w-0">
                  <p className="font-quran text-lg font-bold text-[#0E1F1A] dark:text-[#EDF4F1] leading-tight truncate">
                    {surah.nameAr}
                  </p>
                  <p className="text-xs text-[#4A635B] dark:text-[#9BB5AC] mt-0.5 truncate">
                    {surah.revelationType === 'Meccan' ? 'مەککی' : 'مەدەنی'} ·{' '}
                    {surah.ayahCount} ئایەت
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 text-xs">
                {audioReady ? (
                  <span
                    title="دەنگ و دەق داگیراوە بۆ ئۆفلاین"
                    className="text-[#0F5D46] dark:text-[#4AD1A7] flex items-center gap-1 font-medium"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>داگیراو</span>
                  </span>
                ) : textReady ? (
                  <span
                    title="دەقی سورەتەکە ئۆفلاین ئامادەیە"
                    className="text-[#4A635B] dark:text-[#9BB5AC] flex items-center gap-1"
                  >
                    <HardDrive className="w-3.5 h-3.5" />
                    <span>دەق ئامادەیە</span>
                  </span>
                ) : null}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
