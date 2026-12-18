export type AppTab = 'home' | 'qibla' | 'quran' | 'adhkar' | 'settings';

export type ThemeMode = 'light' | 'dark' | 'system';

export type CalculationMethodId =
  | 'kurdistan'
  | 'mwl'
  | 'umm_al_qura'
  | 'egyptian'
  | 'turkey'
  | 'isna'
  | 'karachi';

export type AsrMadhab = 'shafi' | 'hanafi';

export type AdhanSoundId = 'makkah' | 'madinah' | 'simple' | 'silent';

export type PrayerKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface City {
  id: string;
  nameKu: string;
  nameEn: string;
  regionKu: string;
  countryKu: string;
  lat: number;
  lng: number;
  timezone: string;
  isKurdistan?: boolean;
  featured?: boolean;
}

export interface PrayerAlertsMap {
  fajr: boolean;
  sunrise: boolean;
  dhuhr: boolean;
  asr: boolean;
  maghrib: boolean;
  isha: boolean;
}

export interface UserSettings {
  cityId: string;
  hasCompletedOnboarding: boolean;
  calculationMethod: CalculationMethodId;
  asrMadhab: AsrMadhab;
  use24Hour: boolean;
  themeMode: ThemeMode;
  adhanSound: AdhanSoundId;
  prayerAlerts: PrayerAlertsMap;
  tasbihTarget: number;
  tasbihCount: number;
  tasbihTotalLifetime: number;
  selectedReciterId: string;
  quranFontSize: number;
}

export interface ComputedPrayerItem {
  key: PrayerKey;
  labelKu: string;
  time: Date;
  formattedTime: string;
  isNext: boolean;
  isPassed: boolean;
}

export interface DailyPrayerSchedule {
  prayers: ComputedPrayerItem[];
  nextPrayer: ComputedPrayerItem;
  countdownText: string;
  countdownSeconds: number;
  qiblaBearing: number;
  qiblaDistanceKm: number;
  hijriDateKu: string;
  gregorianDateKu: string;
}

export interface SurahMeta {
  number: number;
  nameAr: string;
  nameKu: string;
  revelationType: 'Meccan' | 'Medinan';
  ayahCount: number;
  bundledOffline?: boolean;
}

export interface AyahData {
  number: number; // global 1..6236
  numberInSurah: number;
  text: string;
}

export interface SurahContent {
  number: number;
  ayahs: AyahData[];
  cachedAt?: number;
}

export interface Reciter {
  id: string;
  nameKu: string;
  nameAr: string;
  styleKu: string;
  bitrate: number;
}

export interface DhikrItem {
  id: string;
  categoryId: 'morning' | 'evening' | 'after_prayer' | 'sleep' | 'general';
  arabic: string;
  kurdishNote: string;
  reference: string;
  targetCount: number;
}
