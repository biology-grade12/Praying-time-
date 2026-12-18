import { openDB, IDBPDatabase } from 'idb';
import { BUNDLED_SURAHS } from '../data/quranMeta';
import { Reciter, SurahContent, UserSettings } from '../types/app';

const SETTINGS_STORAGE_KEY = 'kati_bang_settings_v1';
const DB_NAME = 'kati_bang_offline_db';
const DB_VERSION = 1;
const SURAH_STORE = 'surahs';
const AUDIO_META_STORE = 'audio_downloads';
export const AUDIO_CACHE_NAME = 'kati-bang-quran-audio-v1';

export const DEFAULT_SETTINGS: UserSettings = {
  cityId: 'said-sadiq',
  hasCompletedOnboarding: false,
  calculationMethod: 'kurdistan',
  asrMadhab: 'shafi',
  use24Hour: false,
  themeMode: 'system',
  adhanSound: 'makkah',
  prayerAlerts: {
    fajr: true,
    sunrise: false,
    dhuhr: true,
    asr: true,
    maghrib: true,
    isha: true,
  },
  tasbihTarget: 33,
  tasbihCount: 0,
  tasbihTotalLifetime: 0,
  selectedReciterId: 'ar.alafasy',
  quranFontSize: 26,
};

export function loadUserSettings(): UserSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      prayerAlerts: {
        ...DEFAULT_SETTINGS.prayerAlerts,
        ...(parsed.prayerAlerts ?? {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveUserSettings(settings: UserSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDB(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(SURAH_STORE)) {
          db.createObjectStore(SURAH_STORE, { keyPath: 'number' });
        }
        if (!db.objectStoreNames.contains(AUDIO_META_STORE)) {
          db.createObjectStore(AUDIO_META_STORE, { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export async function getCachedSurahNumbers(): Promise<number[]> {
  const bundled = Object.keys(BUNDLED_SURAHS).map(Number);
  try {
    const db = await getDB();
    const keys = (await db.getAllKeys(SURAH_STORE)) as number[];
    return Array.from(new Set([...bundled, ...keys]));
  } catch {
    return bundled;
  }
}

export async function getDownloadedAudioKeys(): Promise<string[]> {
  try {
    const db = await getDB();
    return (await db.getAllKeys(AUDIO_META_STORE)) as string[];
  } catch {
    return [];
  }
}

export function getAudioDownloadKey(surahNumber: number, reciterId: string): string {
  return `${reciterId}:${surahNumber}`;
}

export function buildAyahAudioUrl(reciter: Reciter, globalAyahNumber: number): string {
  return `https://cdn.islamic.network/quran/audio/${reciter.bitrate}/${reciter.id}/${globalAyahNumber}.mp3`;
}

export async function fetchOrLoadSurahContent(
  surahNumber: number
): Promise<SurahContent> {
  // 1. Check bundled offline data first
  if (BUNDLED_SURAHS[surahNumber]) {
    return BUNDLED_SURAHS[surahNumber];
  }

  // 2. Check IndexedDB
  try {
    const db = await getDB();
    const cached = (await db.get(SURAH_STORE, surahNumber)) as SurahContent | undefined;
    if (cached && cached.ayahs?.length > 0) {
      return cached;
    }
  } catch {
    // Continue to network fetch
  }

  // 3. Fetch Uthmani script from Al Quran Cloud API
  const res = await fetch(
    `https://api.alquran.cloud/v1/surah/${surahNumber}/quran-uthmani`
  );
  if (!res.ok) {
    throw new Error('نەتوانرا دەقی سورەتەکە دابگیرێت');
  }
  const json = await res.json();
  if (!json?.data?.ayahs) {
    throw new Error('زانیاری سورەتەکە نادروستە');
  }

  const content: SurahContent = {
    number: surahNumber,
    ayahs: json.data.ayahs.map(
      (a: { number: number; numberInSurah: number; text: string }) => ({
        number: a.number,
        numberInSurah: a.numberInSurah,
        text: a.text,
      })
    ),
    cachedAt: Date.now(),
  };

  // Persist into IndexedDB
  try {
    const db = await getDB();
    await db.put(SURAH_STORE, content);
  } catch {
    // Ignore IDB write failures
  }

  return content;
}

export async function downloadSurahForOffline(
  surahNumber: number,
  reciter: Reciter,
  onProgress?: (percent: number) => void
): Promise<SurahContent> {
  onProgress?.(5);
  const content = await fetchOrLoadSurahContent(surahNumber);
  onProgress?.(15);

  if (typeof caches !== 'undefined') {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const total = content.ayahs.length;

    // Fetch and cache in small batches of 4 for smooth mobile performance
    const batchSize = 4;
    for (let i = 0; i < total; i += batchSize) {
      const batch = content.ayahs.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (ayah) => {
          const url = buildAyahAudioUrl(reciter, ayah.number);
          const existing = await cache.match(url);
          if (!existing) {
            const response = await fetch(url, { mode: 'cors' });
            if (response.ok) {
              await cache.put(url, response.clone());
            }
          }
        })
      );
      const completed = Math.min(total, i + batchSize);
      const pct = 15 + Math.round((completed / total) * 85);
      onProgress?.(pct);
    }

    const db = await getDB();
    await db.put(AUDIO_META_STORE, {
      key: getAudioDownloadKey(surahNumber, reciter.id),
      surahNumber,
      reciterId: reciter.id,
      downloadedAt: Date.now(),
    });
  }

  onProgress?.(100);
  return content;
}

export async function resolveCachedAudioSrc(url: string): Promise<{
  src: string;
  isBlobUrl: boolean;
}> {
  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(AUDIO_CACHE_NAME);
      const matched = await cache.match(url);
      if (matched) {
        const blob = await matched.blob();
        return { src: URL.createObjectURL(blob), isBlobUrl: true };
      }
    } catch {
      // Fallback to direct URL
    }
  }
  return { src: url, isBlobUrl: false };
}
