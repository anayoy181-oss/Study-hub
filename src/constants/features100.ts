export interface FeatureItem100 {
  id: number;
  pillar: string;
  title: string;
  inspiredBy: string;
  description: string;
  targetTab:
    | 'dashboard'
    | 'focus'
    | 'curriculum'
    | 'flashcards'
    | 'tree'
    | 'sayed'
    | 'homework'
    | 'summaries'
    | 'workspace'
    | 'community'
    | 'avatar'
    | 'premium'
    | 'features100';
}

export const FEATURE_PILLARS_100 = [
  'الكل (100 ميزة)',
  '1. الذكاء الاصطناعي والحل بالدليل',
  '2. التركيز ومنع الغش والكاميرا',
  '3. الحفظ والتكرار المتباعد (Anki)',
  '4. منهج تانية بكالوريا والامتحانات',
  '5. التخطيط والجدولة والملاحظات',
  '6. التحفيز والألعاب (Duolingo + Forest)',
  '7. الواجب والتصحيح والملخصات',
  '8. المجتمع والتنافس والشلة',
  '9. الرفاهية النفسية ومتابعة الأهل',
  '10. الاحترافية وسرعة الوصول',
] as const;

export const FEATURES_100: FeatureItem100[] = [
  // Pillar 1: الذكاء الاصطناعي والحل بالدليل (1-10)
  { id: 1, pillar: '1. الذكاء الاصطناعي والحل بالدليل', title: 'محرك التفكير العميق XHIGH (100% دقة)', inspiredBy: 'Wolfram + AI Tutor', description: 'تحليل عميق قبل الإجابة للتحقق من صحة كل معادلة وقاعدة.', targetTab: 'features100' },
  { id: 2, pillar: '1. الذكاء الاصطناعي والحل بالدليل', title: 'الإجابة المشفوعة بالدليل العلمي والمنهجي', inspiredBy: 'Perplexity + Khan', description: 'كل إجابة تأتي مع القانون أو النظرية واسم الوحدة الدراسية.', targetTab: 'features100' },
  { id: 3, pillar: '1. الذكاء الاصطناعي والحل بالدليل', title: 'التحقق الذاتي للنتيجة (Self-Verification)', inspiredBy: 'Wolfram Alpha', description: 'خطوة مراجعة رياضية/منطقية تثبت أن الناتج النهائي صحيح 100%.', targetTab: 'features100' },
  { id: 4, pillar: '1. الذكاء الاصطناعي والحل بالدليل', title: 'شرح بأسلوب فاينمان (Feynman Technique)', inspiredBy: 'Feynman Method', description: 'تبسيط أعقد مفاهيم الفيزياء والكيمياء والرياضيات بأمثلة حياتية.', targetTab: 'features100' },
  { id: 5, pillar: '1. الذكاء الاصطناعي والحل بالدليل', title: 'الحوار السقراطي التفاعلي (Socratic AI)', inspiredBy: 'Khanmigo', description: 'يوجه تفكيرك بأسئلة ذكية بدل الحفظ الأعمى لتبني فهمك بنفسك.', targetTab: 'curriculum' },
  { id: 6, pillar: '1. الذكاء الاصطناعي والحل بالدليل', title: 'حل الواجب بتصوير الكراسة أو الكتاب (OCR)', inspiredBy: 'Photomath', description: 'ارفع صورة المسألة لقراءة الخط العربي والرياضيات وحلها في 5 خطوات.', targetTab: 'homework' },
  { id: 7, pillar: '1. الذكاء الاصطناعي والحل بالدليل', title: 'زر "مش فاهم — بسّطهالي بـ 3 طرق"', inspiredBy: 'Noon Academy', description: 'يعيد شرح نفس المسألة بقصة وثلاث زوايا مختلفة فوراً.', targetTab: 'homework' },
  { id: 8, pillar: '1. الذكاء الاصطناعي والحل بالدليل', title: 'مصحح خطوات الطالب من 10', inspiredBy: 'Gradescope', description: 'اكتب محاولتك وسيكتشف الذكاء أين أخطأت ويعطيك الدرجة والتعديل.', targetTab: 'homework' },
  { id: 9, pillar: '1. الذكاء الاصطناعي والحل بالدليل', title: 'المساعد الشخصي "سيد" باللهجة المصرية', inspiredBy: 'Duolingo Max', description: 'رفيق مذاكرة ذكي يفهم شعبتك وعدد أشجارك وخطتك اليومية.', targetTab: 'sayed' },
  { id: 10, pillar: '1. الذكاء الاصطناعي والحل بالدليل', title: 'تحويل الدروس لأغاني وقوافي حفظ', inspiredBy: 'Flocabulary', description: 'يؤلف قافية شبابية تحفظ بها التواريخ والقوانين الصعبة بسرعة.', targetTab: 'sayed' },

  // Pillar 2: التركيز ومنع الغش والكاميرا (11-20)
  { id: 11, pillar: '2. التركيز ومنع الغش والكاميرا', title: 'توثيق المذاكرة المباشر بكاميرا الذكاء', inspiredBy: 'Yalla Nzaker Cam', description: 'تحقق ذكي من وجود الطالب وكتاب مفتوح أمامه أثناء الجلسة.', targetTab: 'focus' },
  { id: 12, pillar: '2. التركيز ومنع الغش والكاميرا', title: 'كشف تغطية العدسة أو الظلام فوراً', inspiredBy: 'Proctor AI', description: 'يوقف المؤقت تلقائياً إذا تم حجب الكاميرا أو إبعاد الهاتف.', targetTab: 'focus' },
  { id: 13, pillar: '2. التركيز ومنع الغش والكاميرا', title: 'إيقاف تلقائي عند ترك المكتب 10 ثواني', inspiredBy: 'Smart Focus', description: 'تتبع لحظي للحضور يمنع احتساب وقت وهمي بدون مذاكرة حقيقية.', targetTab: 'focus' },
  { id: 14, pillar: '2. التركيز ومنع الغش والكاميرا', title: 'استئناف تلقائي عند العودة للكتاب', inspiredBy: 'Smart Focus', description: 'يعود المؤقت للعمل بمجرد عودة جلوسك أمام الكتاب المفتوح.', targetTab: 'focus' },
  { id: 15, pillar: '2. التركيز ومنع الغش والكاميرا', title: 'نظام الـ 5 ساعات بدون كاميرا + امتحان صعب', inspiredBy: 'Mastery Check', description: 'وضع بديل يعتمد على اجتياز امتحان توثيق قوي لضمان التركيز.', targetTab: 'focus' },
  { id: 16, pillar: '2. التركيز ومنع الغش والكاميرا', title: 'نظام الـ 2 ساعة بكاميرا + امتحان خفيف', inspiredBy: 'Focus Cam', description: 'تحقيق شجرة كاملة في ساعتين فقط عند تفعيل الكاميرا الموثقة.', targetTab: 'focus' },
  { id: 17, pillar: '2. التركيز ومنع الغش والكاميرا', title: 'بومودورو صارم 25/5 مع قتل الشجرة عند الخروج', inspiredBy: 'Forest App', description: 'مغادرة التبويب أثناء البومودورو تموت الشجرة وتخصم قلباً.', targetTab: 'focus' },
  { id: 18, pillar: '2. التركيز ومنع الغش والكاميرا', title: 'بومودورو الدورات العميقة 50/10 و 52/17', inspiredBy: 'DeskTime', description: 'مؤقتات مرنة للجلسات الطويلة في الفيزياء والرياضيات.', targetTab: 'focus' },
  { id: 19, pillar: '2. التركيز ومنع الغش والكاميرا', title: 'أصوات ضوضاء بيضاء ومطر ومكتبة للتركيز', inspiredBy: 'Brain.fm + Tide', description: 'مؤثرات صوتية مدمجة لعزل المشتتات أثناء الجلسة.', targetTab: 'focus' },
  { id: 20, pillar: '2. التركيز ومنع الغش والكاميرا', title: 'مراقبة هدف البومودورو اليومي', inspiredBy: 'Focus To-Do', description: 'تحديد هدف يومي للجلسات مع ربط كل 4 جلسات بجزء من الشجرة.', targetTab: 'dashboard' },

  // Pillar 3: الحفظ والتكرار المتباعد (21-30)
  { id: 21, pillar: '3. الحفظ والتكرار المتباعد (Anki)', title: 'خوارزمية التكرار المتباعد SM-2 الحقيقية', inspiredBy: 'Anki', description: 'تحسب ميعاد المراجعة القادم تلقائياً حسب صعوبة تذكرك للبطاقة.', targetTab: 'flashcards' },
  { id: 22, pillar: '3. الحفظ والتكرار المتباعد (Anki)', title: '8 أوضاع مذاكرة للبطاقات (Flashcards)', inspiredBy: 'Quizlet', description: 'وجهان، تلميح، اختيار من متعدد، كتابة، صوت، ومراجعة مستحقة.', targetTab: 'flashcards' },
  { id: 23, pillar: '3. الحفظ والتكرار المتباعد (Anki)', title: 'تحويل أي صورة أو تلخيص إلى بطاقات بالـ AI', inspiredBy: 'Quizlet Magic Notes', description: 'ارفع صفحة كتاب وسيحولها الذكاء إلى 5 بطاقات مراجعة فوراً.', targetTab: 'flashcards' },
  { id: 24, pillar: '3. الحفظ والتكرار المتباعد (Anki)', title: 'إخفاء أجزاء النص للتسميع الذاتي (Cloze Blur)', inspiredBy: 'RemNote', description: 'اضغط لإخفاء الكلمات المفتاحية واختبر تذكرك قبل إظهارها.', targetTab: 'features100' },
  { id: 25, pillar: '3. الحفظ والتكرار المتباعد (Anki)', title: 'نظام صناديق لايتنر (Leitner Boxes)', inspiredBy: 'Anki + Leitner', description: 'تصنيف البطاقات حسب عدد التكرارات ومعامل السهولة.', targetTab: 'flashcards' },
  { id: 26, pillar: '3. الحفظ والتكرار المتباعد (Anki)', title: 'نطق البطاقات والملخصات صوتياً بالعربي والإنجليزي', inspiredBy: 'Speechify', description: 'قراءة صوتية للبطاقات والملخصات للمذاكرة السمعية في المواصلات.', targetTab: 'curriculum' },
  { id: 27, pillar: '3. الحفظ والتكرار المتباعد (Anki)', title: 'تلميحات ذكية قبل كشف الإجابة', inspiredBy: 'Brilliant', description: 'زر تلميح يساعد ذاكرتك على استرجاع المعلومة دون حرقها.', targetTab: 'flashcards' },
  { id: 28, pillar: '3. الحفظ والتكرار المتباعد (Anki)', title: 'تصنيف البطاقات تلقائياً حسب المواد الـ 4 فقط', inspiredBy: 'Anki Decks', description: 'تظهر لك بطاقات مواد شعبتك الأربعة فقط بلا تشتيت.', targetTab: 'flashcards' },
  { id: 29, pillar: '3. الحفظ والتكرار المتباعد (Anki)', title: 'بنك القوانين السريعة (Formula Sheets)', inspiredBy: 'Wolfram + Cheatography', description: 'ورقة القوانين الحاسمة لكل مادة اختيارية وثابتة في مكان واحد.', targetTab: 'features100' },
  { id: 30, pillar: '3. الحفظ والتكرار المتباعد (Anki)', title: 'نقاط XP وعملات فورية مع كل بطاقة مراجعة', inspiredBy: 'Duolingo', description: 'مكافآت فورية تحول المراجعة اليومية إلى عادة ممتعة.', targetTab: 'flashcards' },

  // Pillar 4: منهج تانية بكالوريا والامتحانات (31-40)
  { id: 31, pillar: '4. منهج تانية بكالوريا والامتحانات', title: 'نظام الـ 4 مواد الدقيق حسب الشعبة', inspiredBy: 'Baccalaureate System', description: '3 مواد ثابتة (تاريخ، إنجليزي، عربي) + 1 اختيارية حسب شعبتك.', targetTab: 'curriculum' },
  { id: 32, pillar: '4. منهج تانية بكالوريا والامتحانات', title: 'إتقان لكل وحدة ودرس بنسبة (0% - 100%)', inspiredBy: 'Khan Academy Mastery', description: 'قياس رقمي لإتقان كل درس وإبراز الدروس التي تحتاج إعادة.', targetTab: 'curriculum' },
  { id: 33, pillar: '4. منهج تانية بكالوريا والامتحانات', title: 'رادار نقاط الضعف التلقائي (Weak Flag)', inspiredBy: 'IXL + Khan', description: 'أي درس تقل فيه درجتك عن 60% يتحول تلقائياً لقائمة المراجعة.', targetTab: 'curriculum' },
  { id: 34, pillar: '4. منهج تانية بكالوريا والامتحانات', title: 'الأستاذ الافتراضي بالدارجة أو العربية الفصحى', inspiredBy: 'Noon + Khanmigo', description: 'اختر لهجة الشرح المفضلة لديك مع أمثلة ونماذج امتحانية.', targetTab: 'curriculum' },
  { id: 35, pillar: '4. منهج تانية بكالوريا والامتحانات', title: 'محاكي الامتحان الوطني الموحد بالذكاء', inspiredBy: 'Brilliant + ExamSim', description: 'يولد نماذج امتحانات بمستوى الامتحان الرسمي مع تصحيح نموذجي.', targetTab: 'curriculum' },
  { id: 36, pillar: '4. منهج تانية بكالوريا والامتحانات', title: 'امتحانات الإدارة وبنك الأسئلة المعتمد', inspiredBy: 'LMS Exams', description: 'امتحانات رسمية منشورة من المدرسين والأدمن مع درجات مسجلة.', targetTab: 'curriculum' },
  { id: 37, pillar: '4. منهج تانية بكالوريا والامتحانات', title: 'امتحان تخرج الشجرة (Anti-Cheat Quiz)', inspiredBy: 'Coursera Verified', description: 'لا تُحسب الشجرة الجديدة إلا بعد اجتياز اختبار التحقق.', targetTab: 'focus' },
  { id: 38, pillar: '4. منهج تانية بكالوريا والامتحانات', title: 'حاسبة المجموع الموزون من 20 حسب المعاملات', inspiredBy: 'Bac Calculator', description: 'احسب معدلك التوقعي فوراً بضرب المواد الثابتة في 3 والاختيارية في 5.', targetTab: 'curriculum' },
  { id: 39, pillar: '4. منهج تانية بكالوريا والامتحانات', title: 'شهادات إتقان قابلة للتحميل PNG باسمك', inspiredBy: 'Coursera Certificates', description: 'احصل على شهادة فورية عند تحقيق 80%+ في أي وحدة دراسية.', targetTab: 'curriculum' },
  { id: 40, pillar: '4. منهج تانية بكالوريا والامتحانات', title: 'العد التنازلي ليوم الامتحان الرسمي', inspiredBy: 'Exam Countdown', description: 'متابعة يومية لعدد الأيام المتبقية لرفع الحماس والالتزام.', targetTab: 'curriculum' },

  // Pillar 5: التخطيط والجدولة والملاحظات (41-50)
  { id: 41, pillar: '5. التخطيط والجدولة والملاحظات', title: 'دفتر ملاحظات رقمي بأسلوب Notion', inspiredBy: 'Notion', description: 'إنشاء وتنظيم ملخصات الدروس وقوائم القوانين داخل المنصة.', targetTab: 'workspace' },
  { id: 42, pillar: '5. التخطيط والجدولة والملاحظات', title: 'قوالب ملاحظات جاهزة (درس / قوانين / خطة)', inspiredBy: 'Notion Templates', description: 'اختر القالب المناسب وابدأ التدوين المنسق في ثانية.', targetTab: 'workspace' },
  { id: 43, pillar: '5. التخطيط والجدولة والملاحظات', title: 'تطبيق طريقة كورنيل (Cornell Notes) المدمجة', inspiredBy: 'Cornell System', description: 'تقسيم الملاحظة إلى أفكار رئيسية + تفاصيل + خلاصة للامتحان.', targetTab: 'features100' },
  { id: 44, pillar: '5. التخطيط والجدولة والملاحظات', title: 'منظم الجدول الدراسي الأسبوعي (Timetable)', inspiredBy: 'MyStudyLife', description: 'سجل حصصك ومواعيد مذاكرة كل مادة في جدول أسبوعي واضح.', targetTab: 'workspace' },
  { id: 45, pillar: '5. التخطيط والجدولة والملاحظات', title: 'خطة مراجعة يوم بيوم بالذكاء الاصطناعي', inspiredBy: 'Motion AI', description: 'جدول ذكي من 7 أيام يتكيف مع مواد ضعفك والأيام المتبقية.', targetTab: 'curriculum' },
  { id: 46, pillar: '5. التخطيط والجدولة والملاحظات', title: 'خطة VIP اليومية والأسبوعية لمشتركي البريميوم', inspiredBy: 'Personal Coach AI', description: 'توصية ذكية بالضبط: ماذا تذاكر اليوم لتحصيل أعلى مجموع.', targetTab: 'sayed' },
  { id: 47, pillar: '5. التخطيط والجدولة والملاحظات', title: 'إدارة المهام بالأولويات (عالية / متوسطة / هادئة)', inspiredBy: 'Todoist', description: 'مهام مربوطة بموادك مع تقدير الدقائق وتسقي الشجرة عند الإتمام.', targetTab: 'dashboard' },
  { id: 48, pillar: '5. التخطيط والجدولة والملاحظات', title: 'مهام ترحيبية مولدة تلقائياً حسب الشعبة', inspiredBy: 'Smart Onboarding', description: 'بمجرد اختيار شعبتك ومادتك الاختيارية تجد 4 مهام جاهزة لك.', targetTab: 'dashboard' },
  { id: 49, pillar: '5. التخطيط والجدولة والملاحظات', title: 'مؤشر التقدم الأسبوعي وساعات المذاكرة', inspiredBy: 'Toggl Track', description: 'رسم بياني واضح لساعاتك ودورات البومودورو خلال آخر 7 أيام.', targetTab: 'dashboard' },
  { id: 50, pillar: '5. التخطيط والجدولة والملاحظات', title: 'تذكيرات سيد الذكية لمواعيد الدروس', inspiredBy: 'Google Calendar', description: 'أضف تنبيهات لمواعيد المذاكرة والحصص في شاشة سيد.', targetTab: 'sayed' },

  // Pillar 6: التحفيز والألعاب (51-60)
  { id: 51, pillar: '6. التحفيز والألعاب (Duolingo + Forest)', title: 'شجرة 3D تفاعلية تنمو مع كل دقيقة مذاكرة', inspiredBy: 'Forest 3D', description: 'تجربة ثلاثية الأبعاد تبدأ كبذرة وتكتمل شجرة مثمرة.', targetTab: 'tree' },
  { id: 52, pillar: '6. التحفيز والألعاب (Duolingo + Forest)', title: 'الشجرة الذهبية 3D وجزيئات الاحتفال للبريميوم', inspiredBy: 'Forest Gold', description: 'أوراق ذهبية مضيئة ومؤثرات احتفالية مخصصة لأعضاء GOLD.', targetTab: 'tree' },
  { id: 53, pillar: '6. التحفيز والألعاب (Duolingo + Forest)', title: 'سقي الشجرة بنقط المياه لكسب نمو إضافي', inspiredBy: 'Habitica + Forest', description: 'استخدم نقط المياه التي تكسبها من المهام لتسريع نمو الشجرة.', targetTab: 'tree' },
  { id: 54, pillar: '6. التحفيز والألعاب (Duolingo + Forest)', title: 'متجر زجاجات المياه والباقات الذهبية', inspiredBy: 'Gamified Store', description: 'استبدل عملات المذاكرة بنقط مياه لتطوير غابتك الدراسية.', targetTab: 'tree' },
  { id: 55, pillar: '6. التحفيز والألعاب (Duolingo + Forest)', title: 'نظام الستريك اليومي (Daily Streak)', inspiredBy: 'Duolingo', description: 'حافظ على سلسلة أيام الالتزام دون انقطاع لبناء عادة يومية.', targetTab: 'dashboard' },
  { id: 56, pillar: '6. التحفيز والألعاب (Duolingo + Forest)', title: 'تجميد الستريك (Streak Freeze) بعملاتك', inspiredBy: 'Duolingo', description: 'احمِ سلسلتك من الضياع في الأيام المزدحمة بضغطة واحدة.', targetTab: 'dashboard' },
  { id: 57, pillar: '6. التحفيز والألعاب (Duolingo + Forest)', title: 'نظام القلوب الـ 5 والتحدي الحقيقي', inspiredBy: 'Duolingo', description: 'تفقد قلباً عند الرسوب أو كسر جلسة البومودورو وتعيد شحنها بعملاتك.', targetTab: 'dashboard' },
  { id: 58, pillar: '6. التحفيز والألعاب (Duolingo + Forest)', title: 'الدوريات الأسبوعية (البرونزية -> الفضية -> الذهبية)', inspiredBy: 'Duolingo Leagues', description: 'اجمع XP أسبوعي للصعود في الترتيب بين طلاب نفس مرحلتك.', targetTab: 'community' },
  { id: 59, pillar: '6. التحفيز والألعاب (Duolingo + Forest)', title: 'مضاعفة النقاط ×2 في كل الأنشطة للبريميوم', inspiredBy: 'VIP Boosters', description: 'كل مهمة، سؤال، بومودورو، وشجرة تمنحك ضعف العملات تلقائياً.', targetTab: 'premium' },
  { id: 60, pillar: '6. التحفيز والألعاب (Duolingo + Forest)', title: 'أفاتار 3D مخصص بالكامل ودولاب ملابس', inspiredBy: 'Snapchat Bitmoji', description: 'غيّر ملامح وجهك، الحجاب/الشعر، النظارة، والهودي بعملات المذاكرة.', targetTab: 'avatar' },

  // Pillar 7: الواجب والتصحيح والملخصات (61-70)
  { id: 61, pillar: '7. الواجب والتصحيح والملخصات', title: 'مكتبة ملخصات ومذكرات مفلترة للشعبة', inspiredBy: 'CourseHero', description: 'اعرض ملخصات موادك الـ 4 فقط مع عدد التحميلات والتقييم.', targetTab: 'summaries' },
  { id: 62, pillar: '7. الواجب والتصحيح والملخصات', title: 'ملخصات صوتية ومرئية لكل درس مهم', inspiredBy: 'Blinkist', description: 'ملخص نصي + سيناريو فيديو + تلخيص صوتي في بطاقة واحدة.', targetTab: 'summaries' },
  { id: 63, pillar: '7. الواجب والتصحيح والملخصات', title: 'مكتبة الكتب الخارجية وكتب الوزارة PDF', inspiredBy: 'Kotobi + Noon', description: 'المرجع الكامل لكل مادة مع روابط مباشرة للمذاكرة.', targetTab: 'summaries' },
  { id: 64, pillar: '7. الواجب والتصحيح والملخصات', title: 'مشاركة ملخصاتك الخاصة وكسب عملات', inspiredBy: 'StuDocu', description: 'ارفع ملخصك المفيد لزملائك في الشعبة واكسب نقاطاً فورية.', targetTab: 'summaries' },
  { id: 65, pillar: '7. الواجب والتصحيح والملخصات', title: 'توليد اختبارات سريعة (Quick Quiz) لأي درس', inspiredBy: 'Quizizz', description: 'اكتب اسم أي درس وسيصنع الذكاء اختباراً فورياً من 4 أسئلة.', targetTab: 'homework' },
  { id: 66, pillar: '7. الواجب والتصحيح والملخصات', title: 'كشف الأخطاء الشائعة في كل مسألة', inspiredBy: 'Brilliant', description: 'تنبيه فوري للفخاخ التي يقع فيها 80% من الطلاب في الامتحان.', targetTab: 'homework' },
  { id: 67, pillar: '7. الواجب والتصحيح والملخصات', title: 'سجل تاريخي لكل المسائل المحلولة بالـ AI', inspiredBy: 'Notion History', description: 'ارجع في أي وقت لكل مسألة صعبة حللتها مع خطواتها الكاملة.', targetTab: 'homework' },
  { id: 68, pillar: '7. الواجب والتصحيح والملخصات', title: 'وحدات وفيديوهات الدروس المنشورة من الإدارة', inspiredBy: 'Coursera + Noon', description: 'فيديوهات شرح ومذكرات PDF مرتبة بوحدات المنهج من المدرسين.', targetTab: 'curriculum' },
  { id: 69, pillar: '7. الواجب والتصحيح والملخصات', title: 'حماية المحتوى التعليمي ومنع النسخ العشوائي', inspiredBy: 'DRM Protection', description: 'عرض نظيف للملخصات يحفظ حقوق المدرسين والمنصة.', targetTab: 'summaries' },
  { id: 70, pillar: '7. الواجب والتصحيح والملخصات', title: 'استخلاص نقاط الضعف من أسئلة الواجب', inspiredBy: 'Adaptive AI', description: 'يربط كل سؤال بوسم الدرس لتعرف ما يجب مراجعته قبل الامتحان.', targetTab: 'homework' },

  // Pillar 8: المجتمع والتنافس والشلة (71-80)
  { id: 71, pillar: '8. المجتمع والتنافس والشلة', title: 'غرف مذاكرة ونقاش طلاب الشعبة', inspiredBy: 'Discord Study', description: 'دردشة منظمة ومفلترة حسب الشعبة لتبادل الأسئلة والتحفيز.', targetTab: 'community' },
  { id: 72, pillar: '8. المجتمع والتنافس والشلة', title: 'ميزة "الشلّة" — مجموعة مذاكرة خاصة بكود دعوة', inspiredBy: 'StudyTogether', description: 'انضم لأصدقائك بكود شلة وتابع تقدمهم اليومي.', targetTab: 'community' },
  { id: 73, pillar: '8. المجتمع والتنافس والشلة', title: 'لوحة متصدري الشعبة (Top 10 Leaderboard)', inspiredBy: 'Duolingo + Kahoot', description: 'تنافس شريف مع أوائل نفس شعبتك بعدد الأشجار وساعات التركيز.', targetTab: 'community' },
  { id: 74, pillar: '8. المجتمع والتنافس والشلة', title: 'لوحة الأبطال الذهبية (GOLD Leaderboard)', inspiredBy: 'VIP Ranking', description: 'تصنيف خاص لمشتركي البريميوم مع تاج ذهبي مميز.', targetTab: 'community' },
  { id: 75, pillar: '8. المجتمع والتنافس والشلة', title: 'تحدي اليوم الجماعي (Daily Challenge)', inspiredBy: 'Strava Challenges', description: 'انضم للتحدي اليومي مع مئات الطلاب لإنهاء شجرتين اليوم.', targetTab: 'community' },
  { id: 76, pillar: '8. المجتمع والتنافس والشلة', title: 'فيديوهات الشورتس التعليمية السريعة (30 ثانية)', inspiredBy: 'TikTok Edu', description: 'معلومة مركزة في 30 ثانية للمراجعة الخاطفة بين الحصص.', targetTab: 'community' },
  { id: 77, pillar: '8. المجتمع والتنافس والشلة', title: 'مشاركة مرحلة شجرتك في المجموعة', inspiredBy: 'Forest Social', description: 'انشر إنجاز نمو شجرتك لتحفيز أصحابك في الشات.', targetTab: 'tree' },
  { id: 78, pillar: '8. المجتمع والتنافس والشلة', title: 'نظام الإبلاغ والحظر لحماية بيئة المذاكرة', inspiredBy: 'Safety Moderation', description: 'حظر فوري للمزعجين وإبلاغ الإدارة للمراجعة الفورية.', targetTab: 'community' },
  { id: 79, pillar: '8. المجتمع والتنافس والشلة', title: 'برنامج دعوة الأصدقاء (+50 نقطة وشجرة لكل دعوة)', inspiredBy: 'Referral Growth', description: 'شارك كود الإحالة الخاص بك واكسب نقاطاً مع كل صديق يسجل.', targetTab: 'dashboard' },
  { id: 80, pillar: '8. المجتمع والتنافس والشلة', title: 'تصفح حصص لايف وكورسات المدرسين المعتمدين', inspiredBy: 'Noon Live', description: 'مواعيد الحصص المباشرة وكورسات كل مادة متاحة بسهولة.', targetTab: 'curriculum' },

  // Pillar 9: الرفاهية النفسية ومتابعة الأهل (81-90)
  { id: 81, pillar: '9. الرفاهية النفسية ومتابعة الأهل', title: 'بوابة ولي الأمر المستقلة لمتابعة الابن', inspiredBy: 'ClassDojo Parent', description: 'يتابع ولي الأمر ساعات المذاكرة والأشجار ونسبة التحسن.', targetTab: 'dashboard' },
  { id: 82, pillar: '9. الرفاهية النفسية ومتابعة الأهل', title: 'إرسال مكافآت ونقاط وشجر من ولي الأمر', inspiredBy: 'Parent Rewards', description: 'يستطيع ولي الأمر تحفيز ابنه بهدية فورية تصل كإشعار.', targetTab: 'dashboard' },
  { id: 83, pillar: '9. الرفاهية النفسية ومتابعة الأهل', title: 'رسائل تشجيع صوتية/نصية من الأهل عبر سيد', inspiredBy: 'Family Support', description: 'تصل رسالة ولي الأمر بصوت وأسلوب رفيق المذاكرة سيد.', targetTab: 'sayed' },
  { id: 84, pillar: '9. الرفاهية النفسية ومتابعة الأهل', title: 'تخصيص شخصية سيد (مضحك / محفز / جاد / هادئ)', inspiredBy: 'Replika Coach', description: 'اختر نبرة التحدث التي تريحك نفسياً وتزيد إنتاجيتك.', targetTab: 'sayed' },
  { id: 85, pillar: '9. الرفاهية النفسية ومتابعة الأهل', title: 'ضبط مواعيد الاستيقاظ والنوم الصحية', inspiredBy: 'Sleep Cycle', description: 'ينبهك سيد للراحة وتنظيم نومك قبل أيام الامتحانات.', targetTab: 'sayed' },
  { id: 86, pillar: '9. الرفاهية النفسية ومتابعة الأهل', title: 'تبديل المادة الاختيارية بمرونة تامة', inspiredBy: 'Track Flexibility', description: 'إمكانية تحديث مادتك الاختيارية من داخل المنهج فتتغير كل بياناتك.', targetTab: 'curriculum' },
  { id: 87, pillar: '9. الرفاهية النفسية ومتابعة الأهل', title: 'مؤثرات صوتية مبهجة عند الإجابة الصحيحة', inspiredBy: 'Duolingo Audio', description: 'أصوات تشجيعية لطيفة تعزز الدوبامين الإيجابي مع كل إنجاز.', targetTab: 'curriculum' },
  { id: 88, pillar: '9. الرفاهية النفسية ومتابعة الأهل', title: 'تصفح هادئ خالٍ من الإعلانات 100% في البريميوم', inspiredBy: 'YouTube Premium', description: 'تركيز كامل بلا بانرات أو عد تنازلي في الباقة الذهبية.', targetTab: 'premium' },
  { id: 89, pillar: '9. الرفاهية النفسية ومتابعة الأهل', title: 'إعلانات مكافآت اختيارية للطلاب المجانيين', inspiredBy: 'Rewarded Ads', description: 'كسب نقط مياه أو ملابس أفاتار أو عملات باختيارك دون إجبار.', targetTab: 'tree' },
  { id: 90, pillar: '9. الرفاهية النفسية ومتابعة الأهل', title: 'حماية خصوصية الطالب وخيار إخفاء بيانات عن الأهل', inspiredBy: 'Privacy Control', description: 'تحكم كامل في إعدادات الخصوصية من لوحة الطالب.', targetTab: 'dashboard' },

  // Pillar 10: الاحترافية وسرعة الوصول (91-100)
  { id: 91, pillar: '10. الاحترافية وسرعة الوصول', title: 'تطبيق ويب تقدمي PWA قابل للتثبيت على الهاتف', inspiredBy: 'Native PWA', description: 'أيقونة مباشرة على شاشة الموبايل أو اللابتوب بضغطة زر.', targetTab: 'dashboard' },
  { id: 92, pillar: '10. الاحترافية وسرعة الوصول', title: 'مؤشر ذكي لحالة الاتصال Offline Mode', inspiredBy: 'Offline First', description: 'تنبيه فوري عند انقطاع الإنترنت لحفظ بيانات جلساتك.', targetTab: 'dashboard' },
  { id: 93, pillar: '10. الاحترافية وسرعة الوصول', title: 'دعم RTL عربي كامل متجاوب للموبايل والكمبيوتر', inspiredBy: 'Responsive Design', description: 'واجهة نظيفة بدون تداخل أو عشوائية على كل الشاشات.', targetTab: 'dashboard' },
  { id: 94, pillar: '10. الاحترافية وسرعة الوصول', title: 'تفعيل فوري بأكواد الشحن والبطاقات (Vouchers)', inspiredBy: 'Gift Cards', description: 'اشحن نقاطاً أو افتح باقات وكورسات بكود التفعيل في ثانية.', targetTab: 'premium' },
  { id: 95, pillar: '10. الاحترافية وسرعة الوصول', title: 'دفع محلي ميسر عبر فودافون كاش مع تتبع الحالة', inspiredBy: 'Local Fintech', description: 'رفع إيصال التحويل ومتابعة التفعيل من داخل المنصة.', targetTab: 'premium' },
  { id: 96, pillar: '10. الاحترافية وسرعة الوصول', title: 'تخصيص ديناميكي لشعار وألوان المنصة من الإدارة', inspiredBy: 'White-Label CMS', description: 'تغيير اسم المنصة والألوان واللافتات لحظياً لكل الطلاب.', targetTab: 'dashboard' },
  { id: 97, pillar: '10. الاحترافية وسرعة الوصول', title: 'بوابات متخصصة: طالب، مدرس، ولي أمر، معلن، وأدمن', inspiredBy: 'Multi-Role LMS', description: 'لكل دور لوحة تحكم وأدوات مخصصة لاحتياجاته الفعلية.', targetTab: 'dashboard' },
  { id: 98, pillar: '10. الاحترافية وسرعة الوصول', title: 'إدارة خارقة (God Mode) للتحكم المطلق في الحسابات', inspiredBy: 'Enterprise Admin', description: 'دخول مباشر كأي حساب، تعديل الدرجات، وإنشاء الامتحانات.', targetTab: 'dashboard' },
  { id: 99, pillar: '10. الاحترافية وسرعة الوصول', title: 'إشعارات فورية موجهة أو عامة من الإدارة', inspiredBy: 'Push Center', description: 'جرس إشعارات حي في الشريط العلوي لتنبيهات الامتحانات والمكافآت.', targetTab: 'dashboard' },
  { id: 100, pillar: '10. الاحترافية وسرعة الوصول', title: 'تأثيرات بصرية محترمة للسن الكبير بلا طفولية', inspiredBy: 'Modern Student UI', description: 'هوية بصرية شبابية ناضجة بألوان متوازنة وخط Cairo الواضح.', targetTab: 'dashboard' },
];
