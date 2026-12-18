import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  Madhab,
  PrayerTimes,
  Qibla,
} from 'adhan';
import {
  AsrMadhab,
  CalculationMethodId,
  City,
  ComputedPrayerItem,
  DailyPrayerSchedule,
  PrayerKey,
} from '../types/app';

const KAABA_LAT = 21.4225;
const KAABA_LNG = 39.8262;

export const PRAYER_LABELS_KU: Record<PrayerKey, string> = {
  fajr: 'بەیانی',
  sunrise: 'خۆرهەڵاتن',
  dhuhr: 'نیوەڕۆ',
  asr: 'عەسر',
  maghrib: 'ئێوارە',
  isha: 'خەوتنان',
};

export const CALCULATION_METHOD_OPTIONS: {
  id: CalculationMethodId;
  labelKu: string;
  descKu: string;
}[] = [
  {
    id: 'kurdistan',
    labelKu: 'ستانداردی کوردستان / عێراق',
    descKu: 'بەیانی ١٨° · خەوتنان ١٧° (پێشنیارکراو)',
  },
  {
    id: 'mwl',
    labelKu: 'ڕابیتەی جیهانی ئیسلامی',
    descKu: 'بەیانی ١٨° · خەوتنان ١٧°',
  },
  {
    id: 'umm_al_qura',
    labelKu: 'ئومولقورا (مەککەی پیرۆز)',
    descKu: 'بەیانی ١٨.٥° · خەوتنان ٩٠ خولەک',
  },
  {
    id: 'egyptian',
    labelKu: 'دەستەی گشتی میسر',
    descKu: 'بەیانی ١٩.٥° · خەوتنان ١٧.٥°',
  },
  {
    id: 'turkey',
    labelKu: 'دیانەتی تورکیا',
    descKu: 'بەیانی ١٨° · خەوتنان ١٧°',
  },
  {
    id: 'karachi',
    labelKu: 'زانکۆی کەرەچی',
    descKu: 'بەیانی ١٨° · خەوتنان ١٨°',
  },
  {
    id: 'isna',
    labelKu: 'ئەمریکای باکوور (ISNA)',
    descKu: 'بەیانی ١٥° · خەوتنان ١٥°',
  },
];

function buildCalculationParams(
  method: CalculationMethodId,
  madhab: AsrMadhab
): CalculationParameters {
  let params: CalculationParameters;
  switch (method) {
    case 'kurdistan':
      params = new CalculationParameters('Other', 18, 17);
      break;
    case 'mwl':
      params = CalculationMethod.MuslimWorldLeague();
      break;
    case 'umm_al_qura':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'egyptian':
      params = CalculationMethod.Egyptian();
      break;
    case 'turkey':
      params = CalculationMethod.Turkey();
      break;
    case 'karachi':
      params = CalculationMethod.Karachi();
      break;
    case 'isna':
      params = CalculationMethod.NorthAmerica();
      break;
    default:
      params = new CalculationParameters('Other', 18, 17);
  }
  params.madhab = madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  return params;
}

export function formatPrayerTime(
  date: Date,
  timezone: string,
  use24Hour: boolean
): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: !use24Hour,
    }).formatToParts(date);

    const hour = parts.find((p) => p.type === 'hour')?.value ?? '00';
    const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
    const dayPeriod = parts.find((p) => p.type === 'dayPeriod')?.value;

    if (use24Hour || !dayPeriod) {
      return `${hour}:${minute}`;
    }
    const suffix = dayPeriod === 'AM' ? 'ب.ن' : 'د.ن';
    return `${hour}:${minute} ${suffix}`;
  } catch {
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
  }
}

export function calculateDistanceToKaabaKm(lat: number, lng: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(KAABA_LAT - lat);
  const dLng = toRad(KAABA_LNG - lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat)) *
      Math.cos(toRad(KAABA_LAT)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

const KURDISH_WEEKDAYS: Record<string, string> = {
  Sunday: 'یەکشەممە',
  Monday: 'دووشەممە',
  Tuesday: 'سێشەممە',
  Wednesday: 'چوارشەممە',
  Thursday: 'پێنجشەممە',
  Friday: 'هەینی',
  Saturday: 'شەممە',
};

const KURDISH_MONTHS: string[] = [
  'کانوونی دووەم',
  'شوبات',
  'ئازار',
  'نیسان',
  'ئایار',
  'حوزەیران',
  'تەممووز',
  'ئاب',
  'ئەیلوول',
  'تشرینی یەکەم',
  'تشرینی دووەم',
  'کانوونی یەکەم',
];

const HIJRI_MONTHS_KU: Record<number, string> = {
  1: 'موحەڕڕەم',
  2: 'سەفەر',
  3: 'ڕەبیعی یەکەم',
  4: 'ڕەبیعی دووەم',
  5: 'جومادای یەکەم',
  6: 'جومادای دووەم',
  7: 'ڕەجەب',
  8: 'شەعبان',
  9: 'ڕەمەزان',
  10: 'شەووال',
  11: 'زولقەعدە',
  12: 'زولحیججە',
};

export function formatDatesKurdish(now: Date, timezone: string) {
  let weekdayKu = '';
  let gregDate = '';
  let hijriDate = '';

  try {
    const weekdayEn = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      weekday: 'long',
    }).format(now);
    weekdayKu = KURDISH_WEEKDAYS[weekdayEn] ?? weekdayEn;

    const gParts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(now);
    const gDay = gParts.find((p) => p.type === 'day')?.value ?? '';
    const gMonth = Number(gParts.find((p) => p.type === 'month')?.value ?? '1');
    const gYear = gParts.find((p) => p.type === 'year')?.value ?? '';
    gregDate = `${weekdayKu}، ${gDay}ی ${KURDISH_MONTHS[gMonth - 1] ?? ''} ${gYear}`;

    const hParts = new Intl.DateTimeFormat('en-TN-u-ca-islamic-umalqura', {
      timeZone: timezone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(now);
    const hDay = hParts.find((p) => p.type === 'day')?.value ?? '';
    const hMonth = Number(hParts.find((p) => p.type === 'month')?.value ?? '1');
    const hYear = hParts.find((p) => p.type === 'year')?.value ?? '';
    hijriDate = `${hDay}ی ${HIJRI_MONTHS_KU[hMonth] ?? ''} ${hYear} کۆچی`;
  } catch {
    gregDate = now.toLocaleDateString();
    hijriDate = '';
  }

  return { gregDate, hijriDate };
}

function getCityLocalDate(now: Date, timezone: string): Date {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(now);
    const y = Number(parts.find((p) => p.type === 'year')?.value);
    const m = Number(parts.find((p) => p.type === 'month')?.value);
    const d = Number(parts.find((p) => p.type === 'day')?.value);
    return new Date(y, m - 1, d);
  } catch {
    return now;
  }
}

export function computeDailyPrayerSchedule(
  city: City,
  now: Date,
  method: CalculationMethodId,
  madhab: AsrMadhab,
  use24Hour: boolean
): DailyPrayerSchedule {
  const coords = new Coordinates(city.lat, city.lng);
  const params = buildCalculationParams(method, madhab);
  const localDate = getCityLocalDate(now, city.timezone);
  const todayTimes = new PrayerTimes(coords, localDate, params);

  const rawList: { key: PrayerKey; time: Date }[] = [
    { key: 'fajr', time: todayTimes.fajr },
    { key: 'sunrise', time: todayTimes.sunrise },
    { key: 'dhuhr', time: todayTimes.dhuhr },
    { key: 'asr', time: todayTimes.asr },
    { key: 'maghrib', time: todayTimes.maghrib },
    { key: 'isha', time: todayTimes.isha },
  ];

  const nowMs = now.getTime();
  let nextIdx = rawList.findIndex((item) => item.time.getTime() > nowMs);

  let nextPrayerTargetTime: Date;
  let nextKey: PrayerKey;

  if (nextIdx === -1) {
    // After Isha -> next prayer is tomorrow's Fajr
    const tomorrow = new Date(localDate.getTime() + 24 * 60 * 60 * 1000);
    const tomorrowTimes = new PrayerTimes(coords, tomorrow, params);
    nextPrayerTargetTime = tomorrowTimes.fajr;
    nextKey = 'fajr';
  } else {
    nextPrayerTargetTime = rawList[nextIdx].time;
    nextKey = rawList[nextIdx].key;
  }

  const diffSec = Math.max(0, Math.floor((nextPrayerTargetTime.getTime() - nowMs) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  const countdownText = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const prayers: ComputedPrayerItem[] = rawList.map((item, idx) => ({
    key: item.key,
    labelKu: PRAYER_LABELS_KU[item.key],
    time: item.time,
    formattedTime: formatPrayerTime(item.time, city.timezone, use24Hour),
    isNext: nextIdx !== -1 && idx === nextIdx,
    isPassed: item.time.getTime() <= nowMs,
  }));

  const nextPrayerItem: ComputedPrayerItem =
    nextIdx !== -1
      ? prayers[nextIdx]
      : {
          key: nextKey,
          labelKu: `${PRAYER_LABELS_KU[nextKey]} (سبەینێ)`,
          time: nextPrayerTargetTime,
          formattedTime: formatPrayerTime(nextPrayerTargetTime, city.timezone, use24Hour),
          isNext: true,
          isPassed: false,
        };

  const qiblaBearing = Math.round(Qibla(coords) * 10) / 10;
  const qiblaDistanceKm = calculateDistanceToKaabaKm(city.lat, city.lng);
  const { gregDate, hijriDate } = formatDatesKurdish(now, city.timezone);

  return {
    prayers,
    nextPrayer: nextPrayerItem,
    countdownText,
    countdownSeconds: diffSec,
    qiblaBearing,
    qiblaDistanceKm,
    hijriDateKu: hijriDate,
    gregorianDateKu: gregDate,
  };
}
