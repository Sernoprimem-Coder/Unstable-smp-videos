import { AR2 } from './ar2';
// Arabic strings, keyed by the English text used in the UI. Anything missing falls back to English.
const AR1 = {
  'Home': 'الرئيسية', 'Videos': 'الفيديوهات', 'Story arcs': 'أقواس القصة', 'Wiki': 'الموسوعة', 'Creators': 'صنّاع المحتوى',
  'Characters': 'الشخصيات', 'Timeline': 'الجدول الزمني', 'Maps': 'الخرائط', 'Favorites': 'المفضلة', 'Watch history': 'سجل المشاهدة',
  'Install & settings': 'التثبيت والإعدادات', 'Install app': 'تثبيت التطبيق', 'More': 'المزيد', 'Arcs': 'الأقواس',
  'Search videos, arcs, wiki...': 'ابحث في الفيديوهات والأقواس والموسوعة...',
  'Unofficial fan-made story database': 'قاعدة قصصية غير رسمية من إعداد المعجبين',
  'One world, countless stories.': 'عالم واحد، حكايات لا تنتهي.',
  'Follow the Unstable SMP from every creator perspective. Explore the episode timeline, story arcs, wiki, world atlas and your own watch progress, all in one organised archive.': 'تابع عالم Unstable SMP من وجهات نظر صنّاع المحتوى المختلفين. استكشف تسلسل الحلقات وأقواس القصة والموسوعة وخريطة العالم وتقدّمك في المشاهدة، كل ذلك في أرشيف واحد منظّم.',
  'Browse videos': 'تصفّح الفيديوهات', 'Surprise me': 'فاجئني', 'Watch here': 'شاهد هنا', 'Featured episode': 'حلقة مميزة',
  'Choose a perspective': 'اختر وجهة نظر', 'All creators': 'كل الصنّاع', 'Latest uploads': 'أحدث الفيديوهات', 'View all': 'عرض الكل',
  'Featured story arcs': 'أقواس قصة مميزة', 'All arcs': 'كل الأقواس', 'Continue watching': 'تابع المشاهدة',
  'Videos in order': 'الفيديوهات بالترتيب', 'Storyline': 'خط القصة', 'Previous': 'السابق', 'Next in storyline': 'التالي في القصة', 'After that': 'بعد ذلك',
  'Start storyline': 'ابدأ القصة', 'Continue storyline': 'أكمل القصة',
  'Story arcs ': 'أقواس القصة', 'Story arc': 'قوس القصة', 'Wiki pages': 'صفحات الموسوعة', 'Maps ': 'الخرائط',
  'Spoiler mode': 'وضع منع الحرق', 'Your data': 'بياناتك', 'Language': 'اللغة', 'Install the app': 'ثبّت التطبيق',
  'Export backup': 'تصدير نسخة احتياطية', 'Import backup': 'استيراد نسخة احتياطية', 'Clear all': 'مسح الكل',
  'Achievements': 'الإنجازات', 'Unlocked': 'مفتوح', 'Locked': 'مقفل', 'First steps': 'الخطوات الأولى', 'Watch 1 episode': 'شاهد حلقة واحدة',
  'Arc explorer': 'مستكشف الأقواس', 'Watch 3 different arcs': 'شاهد 3 أقواس مختلفة', 'Ten down': 'عشر حلقات', 'Watch 10 episodes': 'شاهد 10 حلقات',
  'Lore keeper': 'حارس التاريخ', 'Watch 25 episodes': 'شاهد 25 حلقة', 'Archive master': 'سيّد الأرشيف', 'Watch 100 episodes': 'شاهد 100 حلقة',
  'By upload date': 'حسب تاريخ الرفع', 'By storyline': 'حسب القصة', 'Find an episode': 'ابحث عن حلقة', 'Report a correction': 'أبلغ عن تصحيح',
  'Show more': 'عرض المزيد', 'World atlas': 'أطلس العالم', 'Watch history ': 'سجل المشاهدة', 'Overworld': 'العالم العلوي', 'Nether': 'النذر', 'The End': 'النهاية', 'Underworld': 'العالم السفلي',
};

export const AR = { ...AR1, ...AR2 };
