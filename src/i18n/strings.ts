import type { CalculationMethodId, PrayerName } from '@/domain/prayers';

export type Language = 'en' | 'ar';

export interface Copy {
  appName: string;
  greeting: string;
  nextPrayer: string;
  prayerTime: string;
  remaining: string;
  todaysSalah: string;
  ofFive: (done: number) => string;
  completed: string;
  upcoming: string;
  pending: string;
  missed: string;
  mark: string;
  markDone: string;
  undo: string;
  locationNeeded: string;
  locationNeededBody: string;
  chooseLocation: string;
  findingLocation: string;
  home: string;
  calendar: string;
  mosques: string;
  settings: string;
  completedStat: string;
  remainingStat: string;
  completionStat: string;
  throughToday: string;
  fullMonth: string;
  upcomingMonth: string;
  legendDone: string;
  legendPartial: string;
  legendNone: string;
  legendFuture: string;
  weekdays: string[];
  dayPrayers: string;
  back: string;
  searchPlaceholder: string;
  search: string;
  nearMe: string;
  favourites: string;
  nearby: string;
  viewOnMap: string;
  googleMaps: string;
  appleMaps: string;
  navigate: string;
  noMosques: string;
  mosqueHint: string;
  saved: string;
  save: string;
  language: string;
  english: string;
  arabic: string;
  calculationMethod: string;
  asrMethod: string;
  shafi: string;
  hanafi: string;
  shafiDetail: string;
  hanafiDetail: string;
  notifications: string;
  notificationsNote: string;
  notificationsWeb: string;
  reminder: string;
  atPrayerTime: string;
  minutesBefore: (minutes: number) => string;
  location: string;
  gpsLocation: string;
  chosenLocation: string;
  searchCity: string;
  notificationsBlockedTitle: string;
  notificationsBlockedBody: string;
  savedOnDevice: string;
  synced: string;
  syncing: string;
  loading: string;
  methods: Record<CalculationMethodId, string>;
  prayers: Record<PrayerName, string>;
  prayersArabic: Record<PrayerName, string>;
  notificationTitle: (prayer: string) => string;
  notificationNow: (prayer: string) => string;
  notificationSoon: (prayer: string, minutes: number) => string;
  mapSourceGoogle: string;
  mapSourceOsm: string;
  results: string;
  noCity: string;
  useThisCity: string;
  clearCity: string;
}

const prayersEn: Record<PrayerName, string> = {
  fajr: 'Fajr',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

const prayersAr: Record<PrayerName, string> = {
  fajr: 'الفجر',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

const methodsEn: Record<CalculationMethodId, string> = {
  MuslimWorldLeague: 'Muslim World League',
  NorthAmerica: 'ISNA (North America)',
  Egyptian: 'Egyptian General Authority',
  UmmAlQura: 'Umm al-Qura, Makkah',
  Karachi: 'University of Islamic Sciences, Karachi',
  Dubai: 'Dubai',
  Kuwait: 'Kuwait',
  Qatar: 'Qatar',
  Singapore: 'Singapore',
  MoonsightingCommittee: 'Moonsighting Committee',
  Turkey: 'Turkey (Diyanet)',
};

const methodsAr: Record<CalculationMethodId, string> = {
  MuslimWorldLeague: 'رابطة العالم الإسلامي',
  NorthAmerica: 'أمريكا الشمالية (ISNA)',
  Egyptian: 'الهيئة المصرية العامة للمساحة',
  UmmAlQura: 'أم القرى، مكة',
  Karachi: 'جامعة العلوم الإسلامية، كراتشي',
  Dubai: 'دبي',
  Kuwait: 'الكويت',
  Qatar: 'قطر',
  Singapore: 'سنغافورة',
  MoonsightingCommittee: 'لجنة رؤية الهلال',
  Turkey: 'تركيا (ديانت)',
};

export const copy: Record<Language, Copy> = {
  en: {
    appName: 'Noor',
    greeting: 'Assalamu Alaikum',
    nextPrayer: 'Next prayer',
    prayerTime: 'Prayer time',
    remaining: 'Remaining',
    todaysSalah: "Today's Salah",
    ofFive: (done) => `${done} of 5`,
    completed: 'Completed',
    upcoming: 'Upcoming',
    pending: 'Pending',
    missed: 'Missed',
    mark: 'Mark',
    markDone: 'Mark done',
    undo: 'Undo',
    locationNeeded: 'Location needed',
    locationNeededBody: 'Prayer times follow your position and the calculation method you choose.',
    chooseLocation: 'Choose location',
    findingLocation: 'Finding your location…',
    home: 'Home',
    calendar: 'Calendar',
    mosques: 'Mosques',
    settings: 'Settings',
    completedStat: 'Completed',
    remainingStat: 'Remaining',
    completionStat: 'Completion',
    throughToday: 'Counted through today',
    fullMonth: 'Full month',
    upcomingMonth: 'This month has not started',
    legendDone: 'All five',
    legendPartial: 'Partial',
    legendNone: 'None completed',
    legendFuture: 'Upcoming',
    weekdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    dayPrayers: 'Five prayers',
    back: 'Back',
    searchPlaceholder: 'Search city or area',
    search: 'Search',
    nearMe: 'Near me',
    favourites: 'Favourites',
    nearby: 'Nearby',
    viewOnMap: 'View location on map',
    googleMaps: 'Google Maps',
    appleMaps: 'Apple Maps',
    navigate: 'Navigate',
    noMosques: 'No mosques found for this search.',
    mosqueHint: 'Allow location, or search a city, to find nearby masjids.',
    saved: 'Saved',
    save: 'Save',
    language: 'Language',
    english: 'English',
    arabic: 'العربية',
    calculationMethod: 'Calculation method',
    asrMethod: 'Asr calculation',
    shafi: "Shafi'i",
    hanafi: 'Hanafi',
    shafiDetail: "Earlier Asr. Used by the Shafi'i, Maliki, and Hanbali schools.",
    hanafiDetail: 'Later Asr, when the shadow of an object is twice its length.',
    notifications: 'Prayer reminders',
    notificationsNote: 'The phone rings once before each prayer. The usual alarm is 30 minutes before. It never marks a prayer complete.',
    notificationsWeb: 'Reminders are scheduled on the iOS and Android app.',
    reminder: 'Remind me',
    atPrayerTime: 'At prayer time',
    minutesBefore: (minutes) => `${minutes} minutes before`,
    location: 'Location',
    gpsLocation: 'Use GPS',
    chosenLocation: 'Chosen place',
    searchCity: 'Search a city',
    notificationsBlockedTitle: 'Notifications are off',
    notificationsBlockedBody: 'Allow notifications for Noor in your device settings to receive prayer reminders.',
    savedOnDevice: 'Saved on this device. Sync resumes when the server is reachable.',
    synced: 'Synced',
    syncing: 'Syncing',
    loading: "Preparing today's prayers…",
    methods: methodsEn,
    prayers: prayersEn,
    prayersArabic: prayersAr,
    notificationTitle: (prayer) => `${prayer} prayer`,
    notificationNow: (prayer) => `${prayer} time has begun.`,
    notificationSoon: (prayer, minutes) => `${prayer} is in ${minutes} minutes.`,
    mapSourceGoogle: 'Google Maps',
    mapSourceOsm: 'Showing community mosque data while Google Maps is not configured.',
    results: 'Results',
    noCity: 'No matching city.',
    useThisCity: 'Use this place',
    clearCity: 'Use GPS again',
  },
  ar: {
    appName: 'نور',
    greeting: 'السلام عليكم',
    nextPrayer: 'الصلاة القادمة',
    prayerTime: 'وقت الصلاة',
    remaining: 'المتبقي',
    todaysSalah: 'صلوات اليوم',
    ofFive: (done) => `${done} من 5`,
    completed: 'أُدّيت',
    upcoming: 'قادمة',
    pending: 'بانتظار التأكيد',
    missed: 'فاتت',
    mark: 'تسجيل',
    markDone: 'تمّت',
    undo: 'تراجع',
    locationNeeded: 'الموقع مطلوب',
    locationNeededBody: 'تُحسب أوقات الصلاة من موقعك وطريقة الحساب التي تختارها.',
    chooseLocation: 'اختيار الموقع',
    findingLocation: 'جارٍ تحديد موقعك…',
    home: 'اليوم',
    calendar: 'التقويم',
    mosques: 'المساجد',
    settings: 'الإعدادات',
    completedStat: 'أُدّيت',
    remainingStat: 'المتبقي',
    completionStat: 'الإنجاز',
    throughToday: 'حتى اليوم',
    fullMonth: 'الشهر كامل',
    upcomingMonth: 'هذا الشهر لم يبدأ',
    legendDone: 'الصلوات الخمس',
    legendPartial: 'جزئي',
    legendNone: 'لم تُسجَّل',
    legendFuture: 'قادم',
    weekdays: ['إث', 'ثل', 'أر', 'خم', 'جم', 'سب', 'أح'],
    dayPrayers: 'الصلوات الخمس',
    back: 'رجوع',
    searchPlaceholder: 'ابحث عن مدينة أو منطقة',
    search: 'بحث',
    nearMe: 'قريب مني',
    favourites: 'المفضلة',
    nearby: 'القريبة',
    viewOnMap: 'عرض الموقع على الخريطة',
    googleMaps: 'خرائط قوقل',
    appleMaps: 'خرائط آبل',
    navigate: 'اتجاه',
    noMosques: 'لا توجد مساجد لهذه البحث.',
    mosqueHint: 'اسمح بالموقع، أو ابحث عن مدينة، للعثور على المساجد القريبة.',
    saved: 'محفوظ',
    save: 'حفظ',
    language: 'اللغة',
    english: 'English',
    arabic: 'العربية',
    calculationMethod: 'طريقة الحساب',
    asrMethod: 'حساب العصر',
    shafi: 'شافعي',
    hanafi: 'حنفي',
    shafiDetail: 'عصر أبكر. وهو حساب المذهب الشافعي والمالكي والحنبلي.',
    hanafiDetail: 'عصر متأخر، عندما يصير ظل الشيء مثليه.',
    notifications: 'تذكير الصلاة',
    notificationsNote: 'يرن الهاتف مرة واحدة قبل كل صلاة. التنبيه المعتاد قبلها بثلاثين دقيقة، ولا يسجّل الصلاة.',
    notificationsWeb: 'يُجدول التذكير في تطبيق iOS و Android.',
    reminder: 'ذكّرني',
    atPrayerTime: 'عند دخول الوقت',
    minutesBefore: (minutes) => `قبل ${minutes} دقائق`,
    location: 'الموقع',
    gpsLocation: 'استخدام الموقع',
    chosenLocation: 'مكان محدد',
    searchCity: 'ابحث عن مدينة',
    notificationsBlockedTitle: 'التنبيهات متوقفة',
    notificationsBlockedBody: 'اسمح بتنبيهات نور من إعدادات الجهاز ليصلك تذكير الصلاة.',
    savedOnDevice: 'محفوظ على هذا الجهاز. تُستأنف المزامنة عند الاتصال بالخادم.',
    synced: 'تمت المزامنة',
    syncing: 'جارٍ المزامنة',
    loading: 'جارٍ تجهيز صلوات اليوم…',
    methods: methodsAr,
    prayers: prayersAr,
    prayersArabic: prayersEn,
    notificationTitle: (prayer) => `صلاة ${prayer}`,
    notificationNow: (prayer) => `دخل وقت ${prayer}.`,
    notificationSoon: (prayer, minutes) => `${prayer} بعد ${minutes} دقائق.`,
    mapSourceGoogle: 'خرائط قوقل',
    mapSourceOsm: 'تُعرض بيانات المساجد المجتمعية لأن خرائط قوقل غير مهيأة.',
    results: 'النتائج',
    noCity: 'لا توجد مدينة مطابقة.',
    useThisCity: 'استخدام هذا المكان',
    clearCity: 'العودة إلى الموقع',
  },
};

export function statusLabel(status: 'completed' | 'missed' | 'pending' | 'upcoming', text: Copy): string {
  if (status === 'completed') return text.completed;
  if (status === 'missed') return text.missed;
  if (status === 'pending') return text.pending;
  return text.upcoming;
}
