import {
  Atom,
  BookMarked,
  Calculator,
  Code2,
  Dna,
  FlaskConical,
  Globe,
  Landmark,
  Languages,
  TrendingUp,
  Brain,
} from 'lucide-react';

export interface SubjectThemeToken {
  id: string;
  label: string;
  hex: string;
  gradient: string;
  badgeClass: string;
  softBgClass: string;
  borderClass: string;
  textClass: string;
  icon: any;
}

export const SUBJECT_THEMES: Record<string, SubjectThemeToken> = {
  physics: {
    id: 'physics',
    label: 'الفيزياء',
    hex: '#2563EB',
    gradient: 'from-[#2563EB] to-[#1D4ED8]',
    badgeClass: 'bg-blue-600/15 text-blue-700 dark:text-blue-300 border-blue-500/30',
    softBgClass: 'bg-blue-50 dark:bg-blue-950/35',
    borderClass: 'border-blue-500/30',
    textClass: 'text-blue-600 dark:text-blue-400',
    icon: Atom,
  },
  chemistry: {
    id: 'chemistry',
    label: 'الكيمياء',
    hex: '#16A34A',
    gradient: 'from-[#16A34A] to-[#15803D]',
    badgeClass: 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    softBgClass: 'bg-emerald-50 dark:bg-emerald-950/35',
    borderClass: 'border-emerald-500/30',
    textClass: 'text-emerald-600 dark:text-emerald-400',
    icon: FlaskConical,
  },
  math: {
    id: 'math',
    label: 'الرياضيات',
    hex: '#EA580C',
    gradient: 'from-[#EA580C] to-[#C2410C]',
    badgeClass: 'bg-orange-600/15 text-orange-700 dark:text-orange-300 border-orange-500/30',
    softBgClass: 'bg-orange-50 dark:bg-orange-950/35',
    borderClass: 'border-orange-500/30',
    textClass: 'text-orange-600 dark:text-orange-400',
    icon: Calculator,
  },
  arabic: {
    id: 'arabic',
    label: 'اللغة العربية',
    hex: '#92400E',
    gradient: 'from-[#92400E] to-[#78350F]',
    badgeClass: 'bg-amber-800/15 text-amber-900 dark:text-amber-300 border-amber-700/30',
    softBgClass: 'bg-amber-50 dark:bg-amber-950/35',
    borderClass: 'border-amber-700/30',
    textClass: 'text-amber-800 dark:text-amber-300',
    icon: BookMarked,
  },
  english: {
    id: 'english',
    label: 'اللغة الإنجليزية',
    hex: '#7C3AED',
    gradient: 'from-[#7C3AED] to-[#6D28D9]',
    badgeClass: 'bg-violet-600/15 text-violet-700 dark:text-violet-300 border-violet-500/30',
    softBgClass: 'bg-violet-50 dark:bg-violet-950/35',
    borderClass: 'border-violet-500/30',
    textClass: 'text-violet-600 dark:text-violet-400',
    icon: Languages,
  },
  biology: {
    id: 'biology',
    label: 'الأحياء',
    hex: '#0D9488',
    gradient: 'from-[#0D9488] to-[#0F766E]',
    badgeClass: 'bg-teal-600/15 text-teal-700 dark:text-teal-300 border-teal-500/30',
    softBgClass: 'bg-teal-50 dark:bg-teal-950/35',
    borderClass: 'border-teal-500/30',
    textClass: 'text-teal-600 dark:text-teal-400',
    icon: Dna,
  },
  history: {
    id: 'history',
    label: 'التاريخ',
    hex: '#DC2626',
    gradient: 'from-[#DC2626] to-[#B91C1C]',
    badgeClass: 'bg-red-600/15 text-red-700 dark:text-red-300 border-red-500/30',
    softBgClass: 'bg-red-50 dark:bg-red-950/35',
    borderClass: 'border-red-500/30',
    textClass: 'text-red-600 dark:text-red-400',
    icon: Landmark,
  },
  programming: {
    id: 'programming',
    label: 'البرمجة',
    hex: '#4F46E5',
    gradient: 'from-[#4F46E5] to-[#4338CA]',
    badgeClass: 'bg-indigo-600/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
    softBgClass: 'bg-indigo-50 dark:bg-indigo-950/35',
    borderClass: 'border-indigo-500/30',
    textClass: 'text-indigo-600 dark:text-indigo-400',
    icon: Code2,
  },
  psychology: {
    id: 'psychology',
    label: 'علم النفس',
    hex: '#DB2777',
    gradient: 'from-[#DB2777] to-[#BE185D]',
    badgeClass: 'bg-pink-600/15 text-pink-700 dark:text-pink-300 border-pink-500/30',
    softBgClass: 'bg-pink-50 dark:bg-pink-950/35',
    borderClass: 'border-pink-500/30',
    textClass: 'text-pink-600 dark:text-pink-400',
    icon: Brain,
  },
  economics: {
    id: 'economics',
    label: 'الاقتصاد',
    hex: '#0284C7',
    gradient: 'from-[#0284C7] to-[#0369A1]',
    badgeClass: 'bg-sky-600/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
    softBgClass: 'bg-sky-50 dark:bg-sky-950/35',
    borderClass: 'border-sky-500/30',
    textClass: 'text-sky-600 dark:text-sky-400',
    icon: TrendingUp,
  },
};

export function getSubjectTheme(subjectName: string): SubjectThemeToken {
  const s = String(subjectName || '').toLowerCase();
  if (s.includes('فيزيا') || s.includes('physics')) return SUBJECT_THEMES.physics;
  if (s.includes('كيميا') || s.includes('chemistry')) return SUBJECT_THEMES.chemistry;
  if (s.includes('رياض') || s.includes('إحصاء') || s.includes('احصاء') || s.includes('math') || s.includes('stat')) {
    return SUBJECT_THEMES.math;
  }
  if (s.includes('عربي') || s.includes('arabic') || s.includes('نحو') || s.includes('بلاغة')) {
    return SUBJECT_THEMES.arabic;
  }
  if (s.includes('انجليز') || s.includes('إنجليز') || s.includes('english') || s.includes('لغة ثانية') || s.includes('فرنسي') || s.includes('ألماني')) {
    return SUBJECT_THEMES.english;
  }
  if (s.includes('أحياء') || s.includes('احياء') || s.includes('biology')) return SUBJECT_THEMES.biology;
  if (s.includes('تاريخ') || s.includes('history')) return SUBJECT_THEMES.history;
  if (s.includes('برمج') || s.includes('خوارزم') || s.includes('python') || s.includes('program')) {
    return SUBJECT_THEMES.programming;
  }
  if (s.includes('نفس') || s.includes('psych')) return SUBJECT_THEMES.psychology;
  if (s.includes('اقتصاد') || s.includes('econ')) return SUBJECT_THEMES.economics;
  return {
    id: 'general',
    label: subjectName || 'عام',
    hex: '#6D28D9',
    gradient: 'from-[#6D28D9] to-[#5B21B6]',
    badgeClass: 'bg-[#6D28D9]/15 text-[#6D28D9] dark:text-[#C4B5FD] border-[#6D28D9]/30',
    softBgClass: 'bg-[#F1EEFE] dark:bg-[#222038]',
    borderClass: 'border-[#6D28D9]/25',
    textClass: 'text-[#6D28D9] dark:text-[#C4B5FD]',
    icon: Globe,
  };
}

export function getEgyptianGreeting(firstName: string): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return `صباح الفل يا ${firstName} ☀️`;
  if (hour >= 12 && hour < 17) return `مساء الهمة يا ${firstName} ⚡`;
  if (hour >= 17 && hour < 22) return `مساء الخير يا بطل ${firstName} 🎯`;
  return `ليلة مذاكرة هادية ومركزة يا ${firstName} 🌙`;
}

export function getEgyptianDateString(): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date());
  } catch {
    return 'اليوم';
  }
}

export function toArabicDigits(value: string | number, useArabic = false): string {
  const str = String(value);
  if (!useArabic) return str;
  const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return str.replace(/\d/g, (d) => map[Number(d)]);
}

export const EGYPTIAN_MOTIVATIONS: string[] = [
  'كل دقيقة تركيز النهاردة بتقربك خطوة أكبر لحلم الكلية اللي بتتمناها.',
  'السر مش في السهر الكتير، السر في 25 دقيقة تركيز من غير موبايل.',
  'لو غلطت في سؤال دلوقتي، أحسن مليون مرة ما تغلط فيه في لجنة الامتحان!',
  'أنت قدّها وقدود — استمر ولو بخطوة صغيرة كل يوم.',
  'مذاكرة ساعة بفهم أحسن من 5 ساعات حفظ من غير تطبيق.',
];
