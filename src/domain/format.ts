import type { CountdownParts } from './prayers';

type Language = 'en' | 'ar';

export function formatClockParts(parts: CountdownParts): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(parts.hours)}:${pad(parts.minutes)}:${pad(parts.seconds)}`;
}

export function formatRemaining(parts: CountdownParts, language: Language): string {
  if (parts.totalSeconds <= 0) return language === 'ar' ? 'الآن' : 'Now';

  if (parts.hours === 0 && parts.minutes === 0) {
    return language === 'ar'
      ? `${parts.seconds} ${parts.seconds === 1 ? 'ثانية' : 'ثوانٍ'}`
      : `${parts.seconds} ${parts.seconds === 1 ? 'second' : 'seconds'}`;
  }

  const bits: string[] = [];
  if (parts.hours > 0) bits.push(unit(parts.hours, language, 'hour'));
  if (parts.minutes > 0) bits.push(unit(parts.minutes, language, 'minute'));
  return bits.join(language === 'ar' ? ' و' : ' ');
}

function unit(value: number, language: Language, kind: 'hour' | 'minute'): string {
  if (language === 'en') {
    const word = kind === 'hour' ? 'hour' : 'minute';
    return `${value} ${word}${value === 1 ? '' : 's'}`;
  }

  if (kind === 'hour') {
    if (value === 1) return 'ساعة';
    if (value === 2) return 'ساعتان';
    return `${value} ساعات`;
  }

  if (value === 1) return 'دقيقة';
  if (value === 2) return 'دقيقتان';
  return `${value} دقائق`;
}

export function formatPrayerTime(date: Date, language: Language): string {
  return new Intl.DateTimeFormat(language === 'ar' ? 'ar' : 'en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatGregorian(date: Date, language: Language): string {
  return new Intl.DateTimeFormat(language === 'ar' ? 'ar' : 'en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatMonthYear(date: Date, language: Language): string {
  return new Intl.DateTimeFormat(language === 'ar' ? 'ar' : 'en-US', {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatHijri(date: Date, language: Language): string {
  const locale = language === 'ar' ? 'ar-u-ca-islamic-umalqura' : 'en-u-ca-islamic-umalqura';
  try {
    const formatted = new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
    if (formatted) return formatted;
  } catch {
    // Fall through to the civil conversion below.
  }
  return civilHijri(date, language);
}

export function formatDistance(meters: number, language: Language): string {
  if (meters < 1000) {
    const rounded = Math.max(1, Math.round(meters));
    return language === 'ar' ? `على بعد ${rounded} م` : `${rounded} m away`;
  }
  const km = meters / 1000;
  const rounded = km >= 10 ? km.toFixed(0) : km.toFixed(1);
  return language === 'ar' ? `على بعد ${rounded} كم` : `${rounded} km away`;
}

/** Tabular civil Hijri conversion, used when Intl has no Islamic calendar. */
function civilHijri(date: Date, language: Language): string {
  const jd = gregorianToJulian(date.getFullYear(), date.getMonth() + 1, date.getDate());
  let l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const month = Math.floor((24 * l) / 709);
  const day = l - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;
  const monthsEn = [
    'Muharram',
    'Safar',
    "Rabi' al-Awwal",
    "Rabi' al-Thani",
    'Jumada al-Ula',
    'Jumada al-Thani',
    'Rajab',
    "Sha'ban",
    'Ramadan',
    'Shawwal',
    "Dhu al-Qi'dah",
    'Dhu al-Hijjah',
  ];
  const monthsAr = [
    'محرم',
    'صفر',
    'ربيع الأول',
    'ربيع الآخر',
    'جمادى الأولى',
    'جمادى الآخرة',
    'رجب',
    'شعبان',
    'رمضان',
    'شوال',
    'ذو القعدة',
    'ذو الحجة',
  ];
  const monthName = (language === 'ar' ? monthsAr : monthsEn)[month - 1] ?? '';
  return language === 'ar' ? `${day} ${monthName} ${year} هـ` : `${day} ${monthName} ${year} AH`;
}

function gregorianToJulian(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}
