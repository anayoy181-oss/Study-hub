import { AvatarConfig, TrackId } from '../types';

export interface LessonItem {
  id: string;
  title: string;
  durationMin: number;
  videoScript: string;
  summary: string;
  examTip: string;
  quizQuestion: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export interface SubjectDetail {
  id: string;
  name: string;
  nameEn: string;
  isFixed: boolean;
  coefficient: number;
  colorHex: string;
  iconKey: string;
  unitTitle: string;
  lessons: LessonItem[];
  bacSamplePrompt: string;
}

export interface TrackTeacher {
  id: string;
  name: string;
  subject: string;
  bio: string;
  avatar: AvatarConfig;
}

export interface TrackConfig {
  id: TrackId;
  nameAr: string;
  nameEn: string;
  shortLabel: string;
  description: string;
  fixedSubjects: SubjectDetail[];
  electiveOptions: [SubjectDetail, SubjectDetail];
  teachers: TrackTeacher[];
}

export const BACCALAUREATE_GRADE = 'الثاني بكالوريا';

export const FIXED_SUBJECT_NAMES = [
  'التاريخ - History',
  'الانجليزي - English',
  'العربي - Arabic',
] as const;

export const FIXED_SUBJECTS: SubjectDetail[] = [
  {
    id: 'fixed-history',
    name: 'التاريخ - History',
    nameEn: 'History',
    isFixed: true,
    coefficient: 3,
    colorHex: '#FFC91F',
    iconKey: 'map',
    unitTitle: 'تاريخ العالم المعاصر والحضارات وتحليل الوثائق',
    lessons: [
      {
        id: 'fixed-history-1',
        title: 'الثورة الصناعية والتحولات الكبرى في العالم الحديث',
        durationMin: 12,
        videoScript: 'النهاردة هنفهم مع بعض إزاي الثورة الصناعية غيّرت شكل الاقتصاد والسياسة في أوروبا والعالم، وإزاي تربط الأسباب بالنتائج في سؤال التاريخ.',
        summary: 'بدايات الثورة الصناعية في بريطانيا، تطور الإنتاج الآلي، أثرها على المجتمع والطبقات العمالية، وبداية التنافس الاستعماري.',
        examTip: 'في أي سؤال تاريخي رتب الإجابة إلى: الأسباب المباشرة، الأحداث الرئيسية، والنتائج طويلة المدى.',
        quizQuestion: {
          question: 'في أي دولة بدأت الشرارة الأولى للثورة الصناعية في القرن الثامن عشر؟',
          options: ['بريطانيا', 'إيطاليا', 'إسبانيا', 'البرازيل'],
          correctIndex: 0,
          explanation: 'بدأت الثورة الصناعية الأولى في بريطانيا بفضل الفحم والحديد والتقدم التقني.',
        },
      },
      {
        id: 'fixed-history-2',
        title: 'الحرب العالمية الثانية والنظام الدولي الجديد',
        durationMin: 14,
        videoScript: 'من 1939 لحد 1945 وبعدها القطبية الثنائية — خريطة ذهنية سريعة تخليك تحل أي وثيقة تاريخية بثقة.',
        summary: 'تحالفات الحرب العالمية الثانية، تأسيس الأمم المتحدة، وبروز القوتين العظميين وبداية الحرب الباردة.',
        examTip: 'عند تحليل وثيقة تاريخية اذكر السياق الزمني والمكاني وموضوع الوثيقة قبل استخراج الأفكار.',
        quizQuestion: {
          question: 'ما المنظمة الدولية التي تأسست عام 1945 بعد الحرب العالمية الثانية؟',
          options: ['هيئة الأمم المتحدة', 'حلف وارسو', 'عصبة التجار', 'الاتحاد الجمركي'],
          correctIndex: 0,
          explanation: 'تأسست هيئة الأمم المتحدة سنة 1945 لحفظ السلم والأمن الدوليين.',
        },
      },
    ],
    bacSamplePrompt: 'تحليل وثيقة تاريخية حول التحولات العالمية الكبرى + مقال تاريخي منظم',
  },
  {
    id: 'fixed-english',
    name: 'الانجليزي - English',
    nameEn: 'English',
    isFixed: true,
    coefficient: 3,
    colorHex: '#38BDF8',
    iconKey: 'globe',
    unitTitle: 'Academic Grammar, Reading & Essay Writing',
    lessons: [
      {
        id: 'fixed-english-1',
        title: 'Reported Speech, Modals & Academic Connectors',
        durationMin: 11,
        videoScript: 'أهم قواعد الانجليزي اللي بتيجي في كل امتحان: تحويل الكلام المباشر لغير مباشر واستخدام أدوات الربط الأكاديمية في المقال.',
        summary: 'قواعد تحويل الأزمنة والضمائر في Reported Speech + استخدام In order to, Although, However في كتابة المقال.',
        examTip: 'اقرأ الجملة كاملة وحدد زمن فعل القول (said / told) قبل اختيار الزمن الصحيح.',
        quizQuestion: {
          question: 'Which connector correctly expresses contrast?',
          options: ['Although', 'In order to', 'Because of', 'Therefore'],
          correctIndex: 0,
          explanation: '"Although" introduces contrast between two clauses.',
        },
      },
      {
        id: 'fixed-english-2',
        title: 'Passive Voice & Writing a Strong Paragraph',
        durationMin: 12,
        videoScript: 'إزاي تبني جملة Passive صح في كل الأزمنة، وإزاي تبدأ كل فقرة في الـ Essay بـ Topic Sentence قوية.',
        summary: 'المبني للمجهول في المضارع والماضي والمستقبل + هيكلة المقال من مقدمة وعرض وخاتمة.',
        examTip: 'تأكد من وجود التصريف الثالث (Past Participle) بعد verb to be في المبني للمجهول.',
        quizQuestion: {
          question: 'Choose the correct passive form: "The report ____ yesterday."',
          options: ['was written', 'wrote', 'is writing', 'writes'],
          correctIndex: 0,
          explanation: 'Past simple passive uses "was/were + past participle".',
        },
      },
    ],
    bacSamplePrompt: 'Reading Comprehension + Grammar Practice + Argumentative Essay Writing',
  },
  {
    id: 'fixed-arabic',
    name: 'العربي - Arabic',
    nameEn: 'Arabic',
    isFixed: true,
    coefficient: 3,
    colorHex: '#6ED95B',
    iconKey: 'pen',
    unitTitle: 'الأدب العربي والبلاغة والنحو والتعبير التحليلي',
    lessons: [
      {
        id: 'fixed-arabic-1',
        title: 'المدارس الشعرية الحديثة والصورة البلاغية',
        durationMin: 12,
        videoScript: 'الفرق البسيط والواضح بين الكلاسيكية والرومانسية والواقعية، وإزاي تطلع الاستعارة والتشبيه والمحسنات من أي بيت شعر.',
        summary: 'خصائص المدارس الشعرية الحديثة، الوحدة العضوية، ودلالة الألفاظ والإيقاع في النص الأدبي.',
        examTip: 'اربط دائماً بين الصورة البيانية وإحساس الشاعر عشان تاخد درجة التحليل كاملة.',
        quizQuestion: {
          question: 'ما أبرز سمة في القصيدة الرومانسية؟',
          options: ['الذاتية والامتزاج بالطبيعة والوحدة العضوية', 'الاقتصار على المدح القديم', 'غياب العاطفة تماماً', 'كتابة القوانين فقط'],
          correctIndex: 0,
          explanation: 'تقوم الرومانسية على التعبير الذاتي والامتزاج بالطبيعة ووحدة الموضوع والعاطفة.',
        },
      },
      {
        id: 'fixed-arabic-2',
        title: 'أساسيات الإعراب والجملة الاسمية والفعلية',
        durationMin: 13,
        videoScript: 'مراجعة مركزة لأهم قواعد النحو: المبتدأ والخبر، إنّ وأخواتها، كان وأخواتها، والممنوع من الصرف.',
        summary: 'تحديد أركان الجملة بدقة، إعراب النعت والحال والمضاف إليه، وعلامات الإعراب الأصلية والفرعية.',
        examTip: 'اسأل نفسك قبل الإعراب: الجملة اسمية ولا فعلية؟ ده بيمنع 90% من أخطاء النحو.',
        quizQuestion: {
          question: 'ما علامة رفع جمع المذكر السالم؟',
          options: ['الواو', 'الفتحة', 'الكسرة', 'الألف'],
          correctIndex: 0,
          explanation: 'جمع المذكر السالم يُرفع بالواو ويُنصب ويُجر بالياء.',
        },
      },
    ],
    bacSamplePrompt: 'تحليل نص أدبي متكامل + تطبيقات نحوية وبلاغية + تعبير مقالي',
  },
];

// ALL 8 ELECTIVES (EXACTLY 2 PER TRACK)
const ELECTIVE_CHEMISTRY: SubjectDetail = {
  id: 'elec-chemistry',
  name: 'الكيمياء - Chemistry',
  nameEn: 'Chemistry',
  isFixed: false,
  coefficient: 5,
  colorHex: '#FF2E4D',
  iconKey: 'atom',
  unitTitle: 'الكيمياء التحليلية والعضوية والأحماض والقواعد',
  lessons: [
    {
      id: 'elec-chemistry-1',
      title: 'تفاعلات حمض-قاعدة والمعايرة وحساب pH',
      durationMin: 14,
      videoScript: 'عند نقطة التكافؤ: كمية مادة الحمض المضاف تساوي كمية مادة القاعدة Ca·Va = Cb·VbE. خطوات سهلة تحل بيها أي مسألة معايرة.',
      summary: 'ثابت الحموضة pKa، علاقة هندرسون، تحديد نقطة التكافؤ بالمنحنى، واختيار الكاشف اللوني المناسب.',
      examTip: 'تأكد من تحويل الحجوم من mL إلى L عند حساب عدد المولات بدقة.',
      quizQuestion: {
        question: 'عند أي حالة يهيمن الشكل القاعدي A⁻ على الشكل الحمضي AH؟',
        options: ['عندما يكون pH > pKa', 'عندما يكون pH < pKa', 'عند pH = 0 فقط', 'لا علاقة لـ pH'],
        correctIndex: 0,
        explanation: 'بحسب علاقة pH = pKa + log([A⁻]/[AH])، إذا زاد pH عن pKa يغلب الشكل القاعدي.',
      },
    },
    {
      id: 'elec-chemistry-2',
      title: 'الكيمياء العضوية: الاسترة والمجموعات الوظيفية',
      durationMin: 13,
      videoScript: 'حمض كربوكسيلي + كحول يدي إستر + ماء! ركز في تسمية المركبات ومردود تفاعل الاسترة.',
      summary: 'تسمية الألكانات والكحولات والأحماض الكربوكسيلية، تفاعلات الاسترة والحلمهة، وتحسين المردود.',
      examTip: 'استخدام أحد المتفاعلين بوفرة أو إزالة الماء يزيح التوازن نحو تكوين الإستر.',
      quizQuestion: {
        question: 'ما ناتج تفاعل حمض كربوكسيلي مع كحول في وسط حمضي؟',
        options: ['إستر + ماء', 'ألكان + أكسجين', 'ملح صلب فقط', 'هيدروجين نقي'],
        correctIndex: 0,
        explanation: 'تفاعل الاسترة ينتج الإستر والماء في تفاعل عكوس.',
      },
    },
  ],
  bacSamplePrompt: 'مسألة معايرة حمض-قاعدة + تفاعل أسترة وحساب المردود الكيميائي',
};

const ELECTIVE_PROGRAMMING: SubjectDetail = {
  id: 'elec-programming',
  name: 'البرمجة - Programming',
  nameEn: 'Programming',
  isFixed: false,
  coefficient: 5,
  colorHex: '#6ED95B',
  iconKey: 'code',
  unitTitle: 'Python · C++ · Algorithms · Data Structures',
  lessons: [
    {
      id: 'elec-programming-1',
      title: 'الخوارزميات والبحث الثنائي والتعقيد الزمني (Big-O)',
      durationMin: 15,
      videoScript: 'الفرق بين البحث الخطي O(n) والبحث الثنائي Binary Search O(log n) في Python و C++ بأمثلة عملية واضحة.',
      summary: 'تحليل التعقيد الزمني، خوارزميات البحث والترتيب، وهياكل البيانات Stack و Queue والمصفوفات.',
      examTip: 'تأكد أن المصفوفة مرتبة قبل تطبيق البحث الثنائي Binary Search.',
      quizQuestion: {
        question: 'ما التعقيد الزمني لخوارزمية البحث الثنائي Binary Search؟',
        options: ['O(log n)', 'O(n²)', 'O(n!)', 'O(1) دائماً'],
        correctIndex: 0,
        explanation: 'في كل خطوة نقسم نطاق البحث للنصف، مما يعطي O(log n).',
      },
    },
    {
      id: 'elec-programming-2',
      title: 'الدوال والتكرار (Recursion) وهياكل البيانات',
      durationMin: 14,
      videoScript: 'إمتى تكتب دالة تستدعي نفسها بدون ما تقع في Infinite Loop؟ الشرط الأساسي Base Case هو السر!',
      summary: 'كتابة الدوال العودية، القوائم والمكدس، وحل مسائل البرمجة في امتحانات الثاني.',
      examTip: 'اكتب دايماً شرط التوقف Base Case في أول سطر داخل دالة Recursion.',
      quizQuestion: {
        question: 'ما العنصر الذي يخرج أولاً من المكدس (Stack)؟',
        options: ['آخر عنصر تم إدخاله (LIFO)', 'أول عنصر تم إدخاله', 'أصغر رقم فقط', 'عنصر عشوائي'],
        correctIndex: 0,
        explanation: 'المكدس Stack يعمل بمبدأ Last-In First-Out (LIFO).',
      },
    },
  ],
  bacSamplePrompt: 'كتابة برنامج بلغة Python/C++ + حساب التعقيد الزمني + تتبع خوارزمية',
};

const ELECTIVE_PSYCHOLOGY: SubjectDetail = {
  id: 'elec-psychology',
  name: 'علم النفس - Psychology',
  nameEn: 'Psychology',
  isFixed: false,
  coefficient: 5,
  colorHex: '#FF2E4D',
  iconKey: 'brain',
  unitTitle: 'الذكاء والتعلم والنمو النفسي والاجتماعي',
  lessons: [
    {
      id: 'elec-psychology-1',
      title: 'نظريات التعلم (الشرطي والإجرائي والاستبصار)',
      durationMin: 13,
      videoScript: 'بافلوف وسكينر ونظرية الجشطالت: إزاي العقل البشري بيتعلم ويثبت المعلومات بالممارسة والفهم.',
      summary: 'قوانين التعلم، التعزيز الإيجابي والسلبي، والفرق بين الحفظ الآلي والتعلم القائم على الفهم.',
      examTip: 'ميّز بين التعلم بالمحاولة والخطأ (ثورندايك) والتعلم بالاستبصار (الجشطالت).',
      quizQuestion: {
        question: 'أي عالم ارتبط اسمه بالتعلم بالاستبصار في مدرسة الجشطالت؟',
        options: ['فولفجانج كوهلر', 'نيوتن', 'مندليف', 'أرخميدس'],
        correctIndex: 0,
        explanation: 'أجرى كوهلر تجارب الاستبصار في مدرسة الجشطالت لإثبات دور الفهم الكلي.',
      },
    },
    {
      id: 'elec-psychology-2',
      title: 'الذكاء المتعدد والذاكرة والانتباه',
      durationMin: 12,
      videoScript: 'مراحل معالجة المعلومات: الانتباه -> الترميز -> التخزين -> الاسترجاع. دي خطوات بتفيدك في مذاكرتك كمان!',
      summary: 'نظرية الذكاءات المتعددة لجاردنر، الذاكرة قصيرة وطويلة المدى، وطرق تقوية الانتباه.',
      examTip: 'اربط التعريف النظري بمثال حياتي من دراسة الطالب في الأسئلة التطبيقية.',
      quizQuestion: {
        question: 'من صاحب نظرية الذكاءات المتعددة؟',
        options: ['هوارد جاردنر', 'باسكال', 'جاليليو', 'ماركوني'],
        correctIndex: 0,
        explanation: 'طوّر هوارد جاردنر نظرية الذكاءات المتعددة رافضاً فكرة الذكاء الواحد فقط.',
      },
    },
  ],
  bacSamplePrompt: 'تحليل موقف سلوكي وفق نظريات التعلم + تطبيقات الذاكرة والذكاء',
};

const ELECTIVE_SECOND_LANG: SubjectDetail = {
  id: 'elec-second-lang',
  name: 'اللغة الثانية (ألماني / فرنسي / إيطالي) - Second Language',
  nameEn: 'Second Language - German / French / Italian',
  isFixed: false,
  coefficient: 5,
  colorHex: '#38BDF8',
  iconKey: 'languages',
  unitTitle: 'German · French · Italian — قواعد، محادثة، وكتابة',
  lessons: [
    {
      id: 'elec-second-lang-1',
      title: 'الفرنسية والألمانية والإيطالية: مواقف الحياة اليومية والتعبير',
      durationMin: 12,
      videoScript: 'أهم التعبيرات اليومية والروابط المنطقية في لغتك الثانية سواء اخترت ألماني أو فرنسي أو إيطالي.',
      summary: 'الضمائر، تصريف الأفعال الشائعة في الحاضر والماضي، وكتابة رسالة أو فقرة منظمة.',
      examTip: 'حدد زمن الجملة وأدوات الربط قبل الإجابة على أسئلة المواقف والقواعد.',
      quizQuestion: {
        question: 'ما هو الرابط الفرنسي الذي يعبر عن السبب (Cause)؟',
        options: ['Parce que / Car', 'Cependant', 'Bien que', 'Pourtant'],
        correctIndex: 0,
        explanation: 'نستخدم Parce que أو Car للتعبير عن السبب في الجمل الفرنسية.',
      },
    },
    {
      id: 'elec-second-lang-2',
      title: 'فهم القطعة وكتابة البريد الإلكتروني باللغة الثانية',
      durationMin: 12,
      videoScript: 'خطوات بسيطة تقفل بيها سؤال الـ Email والفقرة القصيرة بالألماني أو الفرنسي أو الإيطالي بدون أخطاء إملائية.',
      summary: 'قواعد صياغة الأسئلة والرد عليها بجمل واضحة وقصيرة ومباشرة.',
      examTip: 'احرص على الترتيب الصحيح للفعل (في المركز الثاني بالألمانية مثلاً) عند كتابة الجمل.',
      quizQuestion: {
        question: 'في اللغة الألمانية، أين يقع الفعل المصرف في الجملة الخبرية البسيطة؟',
        options: ['في المركز الثاني (Position 2)', 'في آخر الصفحة دائماً', 'لا يوجد فعل في الألمانية', 'قبل الفاعل دائماً فقط'],
        correctIndex: 0,
        explanation: 'في الجملة الخبرية الألمانية يحتل الفعل المصرف دائماً الموقع الثاني.',
      },
    },
  ],
  bacSamplePrompt: 'قطعة فهم + قواعد اللغة الثانية (ألماني/فرنسي/إيطالي) + كتابة بريد قصير',
};

const ELECTIVE_ECONOMICS: SubjectDetail = {
  id: 'elec-economics',
  name: 'الاقتصاد - Economics',
  nameEn: 'Economics',
  isFixed: false,
  coefficient: 5,
  colorHex: '#FFC91F',
  iconKey: 'trending',
  unitTitle: 'الاقتصاد الكلي والجزئي والسوق والتضخم',
  lessons: [
    {
      id: 'elec-economics-1',
      title: 'العرض والطلب وتوازن السوق والمرونة السعرية',
      durationMin: 13,
      videoScript: 'متى يحدث التوازن في السوق؟ لما تتساوى الكمية المطلوبة مع الكمية المعروضة! شرح بسيط بالرسومات.',
      summary: 'قانون الطلب، قانون العرض، تحديد سعر التوازن، والمرونة السعرية للطلب.',
      examTip: 'لا تخلط بين التحرك على نفس المنحنى (تغير السعر) وانتقال المنحنى بالكامل (تغير الدخل أو الأذواق).',
      quizQuestion: {
        question: 'متى يوصف الطلب بأنه مرن سعرياً؟',
        options: ['عندما تكون القيمة المطلقة لمعامل المرونة أكبر من 1', 'عندما تساوي صفر دائماً', 'عندما ينعدم السعر', 'عندما لا يتغير الدخل'],
        correctIndex: 0,
        explanation: 'الطلب المرن يستجيب بنسبة أكبر من نسبة التغير في السعر (|Ed| > 1).',
      },
    },
    {
      id: 'elec-economics-2',
      title: 'التضخم والبطالة والسياسة النقدية للبنك المركزي',
      durationMin: 13,
      videoScript: 'ليه البنك المركزي بيرفع الفائدة لما التضخم يزيد؟ عشان يقلل السيولة ويهدي ارتفاع الأسعار!',
      summary: 'الناتج المحلي الإجمالي GDP، مؤشرات التضخم، وأدوات السياسة النقدية والمالية.',
      examTip: 'فسّر كل رقم اقتصادي بجملة تحليلية توضح أثره على المستهلك والمستثمر.',
      quizQuestion: {
        question: 'ما أثر رفع سعر الفائدة الرئيسي من البنك المركزي على التضخم؟',
        options: ['يساعد في كبح التضخم بتقليل السيولة والاقتراض', 'يلغي جميع الضرائب فوراً', 'يضاعف التضخم تلقائياً', 'لا أثر له نهائياً'],
        correctIndex: 0,
        explanation: 'رفع الفائدة يزيد تكلفة الاقتراض ويشجع الادخار فيقلل الطلب الكلي والتضخم.',
      },
    },
  ],
  bacSamplePrompt: 'تحليل وثائق اقتصادية حول العرض والطلب والتضخم والناتج المحلي',
};

const ELECTIVE_STATISTICS: SubjectDetail = {
  id: 'elec-statistics',
  name: 'الإحصاء - Statistics',
  nameEn: 'Statistics',
  isFixed: false,
  coefficient: 5,
  colorHex: '#6ED95B',
  iconKey: 'barChart',
  unitTitle: 'الارتباط والانحدار الخطي والاحتمالات والتوزيع الطبيعي',
  lessons: [
    {
      id: 'elec-statistics-1',
      title: 'معامل ارتباط بيرسون ومعادلة خط الانحدار',
      durationMin: 14,
      videoScript: 'لو معامل الارتباط r قريب من +1 يبقى الارتباط طردي قوي، ولو قريب من -1 يبقى عكسي قوي، ولو 0 يبقى منعدم!',
      summary: 'حساب معامل الارتباط الخطي r، تفسير إشارته وقيمته، وإيجاد معادلة خط انحدار y على x.',
      examTip: 'تأكد من أن قيمة معامل الارتباط r تقع دائماً بين -1 و +1 وإلا راجع الحساب.',
      quizQuestion: {
        question: 'إذا كان معامل الارتباط الخطي r = -0.92 فما نوع الارتباط؟',
        options: ['ارتباط عكسي قوي', 'ارتباط طردي ضعيف', 'ارتباط منعدم', 'ارتباط طردي تام'],
        correctIndex: 0,
        explanation: 'الإشارة السالبة تعني ارتباطاً عكسياً والقيمة القريبة من 1 تعني قوة عالية.',
      },
    },
    {
      id: 'elec-statistics-2',
      title: 'المتغيرات العشوائية والتوزيع الطبيعي',
      durationMin: 13,
      videoScript: 'الوسط الحسابي والتباين والانحراف المعياري — أهم خطوات تحويل أي توزيع طبيعي للتوزيع المعياري Z.',
      summary: 'قانون التوقع الرياضي E(X)، التباين V(X)، وحساب الاحتمالات بالمنحنى الاعتدالي.',
      examTip: 'تحقق دائماً أن مجموع احتمالات قيم المتغير العشوائي يساوي 1 بالضبط.',
      quizQuestion: {
        question: 'ما مجموع احتمالات جميع القيم الممكنة لمتغير عشوائي متقطع؟',
        options: ['1', '0', '0.5', '100'],
        correctIndex: 0,
        explanation: 'مجموع توزيع الاحتمالات يساوي دائماً 1 (أو 100%).',
      },
    },
  ],
  bacSamplePrompt: 'مسألة ارتباط بيرسون ومعادلة انحدار + حساب توقع وتباين متغير عشوائي',
};

const ELECTIVE_PHYSICS: SubjectDetail = {
  id: 'elec-physics',
  name: 'الفيزياء - Physics',
  nameEn: 'Physics',
  isFixed: false,
  coefficient: 5,
  colorHex: '#FF2E4D',
  iconKey: 'zap',
  unitTitle: 'الكهرباء والموجات والميكانيك والفيزياء الحديثة',
  lessons: [
    {
      id: 'elec-physics-1',
      title: 'ثنائي القطب RC والمعادلة التفاضلية وثابت الزمن',
      durationMin: 14,
      videoScript: 'في شحن المكثف: uC(t) = E(1 - e^(-t/τ)) وثابت الزمن τ = R·C بالثانية. قانون مضمون في الامتحان!',
      summary: 'تطبيق قانون إضافية التوترات، استنتاج المعادلة التفاضلية، وتحديد ثابت الزمن τ بيانياً.',
      examTip: 'أثبت بالوحدات أن τ = R·C بوحدة الثانية قبل حساب القيمة الرقمية.',
      quizQuestion: {
        question: 'ما قيمة ثابت الزمن τ لثنائي القطب RC؟',
        options: ['τ = R · C', 'τ = R / C', 'τ = C / R', 'τ = R + C'],
        correctIndex: 0,
        explanation: 'المقاومة بالأوم × السعة بالفاراد تعطي ثابت الزمن τ بوحدة الثانية.',
      },
    },
    {
      id: 'elec-physics-2',
      title: 'قوانين نيوتن والحركة والموجات الميكانيكية',
      durationMin: 13,
      videoScript: 'القانون الثاني لنيوتن: مجموع القوى الخارجية يساوي الكتلة × التسارع (ΣF = m·a).',
      summary: 'تحليل القوى على سطح أفقي ومائل، سرعة انتشار الموجات v = λ·f، والطاقة الحركية.',
      examTip: 'ارسم مخطط القوى وحدد المحاور قبل كتابة إسقاط معادلة الحركة.',
      quizQuestion: {
        question: 'ما العلاقة بين سرعة الموجة v والطول الموجي λ والتردد f؟',
        options: ['v = λ · f', 'v = λ / f', 'v = f / λ', 'v = λ + f'],
        correctIndex: 0,
        explanation: 'سرعة انتشار الموجة تساوي حاصل ضرب الطول الموجي في التردد.',
      },
    },
  ],
  bacSamplePrompt: 'مسألة دائرة كهربائية RC + تحليل حركة بقوانين نيوتن والموجات',
};

const ELECTIVE_MATH: SubjectDetail = {
  id: 'elec-math',
  name: 'الرياضيات - Math',
  nameEn: 'Math',
  isFixed: false,
  coefficient: 5,
  colorHex: '#38BDF8',
  iconKey: 'sigma',
  unitTitle: 'التحليل والدوال والتكامل والاحتمالات',
  lessons: [
    {
      id: 'elec-math-1',
      title: 'النهايات والاشتقاق والدوال الأسية واللوغاريتمية',
      durationMin: 15,
      videoScript: 'مشتقة ln(u) هي u\'/u ومشتقة e^u هي u\'·e^u. أهم قواعد التحليل اللي هتفتحلك كل مسائل الدوال.',
      summary: 'الاتصال، مبرهنة القيم الوسيطية (TVI)، حساب المشتقات، جدول التغيرات، ورسم المنحنى.',
      examTip: 'حدد مجموعة تعريف الدالة قبل البدء في حساب أي نهاية أو مشتقة.',
      quizQuestion: {
        question: 'ما مشتقة الدالة f(x) = ln(x² + 1)؟',
        options: ['2x / (x² + 1)', '1 / (x² + 1)', '2x · ln(x)', 'x / (x² + 1)'],
        correctIndex: 0,
        explanation: 'مشتقة ln(u) تساوي u\'/u وبما أن u = x² + 1 إذن u\' = 2x.',
      },
    },
    {
      id: 'elec-math-2',
      title: 'المتتاليات العددية والتكامل والاحتمالات',
      durationMin: 14,
      videoScript: 'إزاي تثبت إن المتتالية هندسية وتجيب حدها العام، وإزاي تحسب المساحة بالتكامل المحدد.',
      summary: 'البرهان بالترجع، تقارب المتتاليات، التكامل بالأجزاء، والاحتمالات الشرطية.',
      examTip: 'في مسألة الاحتمالات الشرطية ارسم شجرة الاحتمالات وتأكد أن مجموع الفروع يساوي 1.',
      quizQuestion: {
        question: 'إذا كان P(A) = 0.4 و P(A ∩ B) = 0.2 فإن P_A(B) يساوي:',
        options: ['0.5', '0.08', '0.8', '0.2'],
        correctIndex: 0,
        explanation: 'P_A(B) = P(A ∩ B) / P(A) = 0.2 / 0.4 = 0.5.',
      },
    },
  ],
  bacSamplePrompt: 'دراسة دالة لوغاريتمية وأسية + متتالية عددية + مسألة احتمالات',
};

export const ALL_VALID_SUBJECTS: SubjectDetail[] = [
  ...FIXED_SUBJECTS,
  ELECTIVE_CHEMISTRY,
  ELECTIVE_PROGRAMMING,
  ELECTIVE_PSYCHOLOGY,
  ELECTIVE_SECOND_LANG,
  ELECTIVE_ECONOMICS,
  ELECTIVE_STATISTICS,
  ELECTIVE_PHYSICS,
  ELECTIVE_MATH,
];

export const ALL_VALID_SUBJECT_NAMES: string[] = ALL_VALID_SUBJECTS.map((s) => s.name);

export const TRACKS: Record<TrackId, TrackConfig> = {
  engineering: {
    id: 'engineering',
    nameAr: 'شعبة هندسة وبرمجة',
    nameEn: 'Engineering & Programming',
    shortLabel: 'هندسة وبرمجة',
    description: '3 مواد أساسية ثابتة (التاريخ، الانجليزي، العربي) + مادة اختيارية واحدة: الكيمياء أو البرمجة.',
    fixedSubjects: FIXED_SUBJECTS,
    electiveOptions: [ELECTIVE_CHEMISTRY, ELECTIVE_PROGRAMMING],
    teachers: [
      {
        id: 't-tarek',
        name: 'م. طارق المنصور',
        subject: 'البرمجة - Programming',
        bio: 'مهندس برمجيات ومدرب خوارزميات Python & C++ لطلاب الثاني',
        avatar: {
          faceShape: 'square', skinColor: '#e0a986', hairStyle: 'curly', hairColor: '#241c18',
          eyes: 'bright', eyebrows: 'bold', nose: 'sharp', mouth: 'grin', glasses: 'round_gold',
          beard: 'stubble', top: 'hoodie_forest', pants: 'chinos_beige', shoes: 'runners_orange',
          hat: 'none', accessory: 'none',
        },
      },
      {
        id: 't-hana',
        name: 'د. هناء الزيني',
        subject: 'الكيمياء - Chemistry',
        bio: 'تبسيط المعايرة والكيمياء العضوية بأسهل خطوات حل',
        avatar: {
          faceShape: 'round', skinColor: '#e6b89c', hairStyle: 'hijab', hairColor: '#1b1817',
          eyes: 'friendly', eyebrows: 'arched', nose: 'button', mouth: 'smile', glasses: 'rimmed',
          beard: 'none', top: 'tee_sage', pants: 'trousers_olive', shoes: 'sneakers_white',
          hat: 'none', accessory: 'none',
        },
      },
      {
        id: 't-nadia',
        name: 'أ. نادية الشريف',
        subject: 'العربي والتاريخ',
        bio: 'تحليل النصوص الأدبية والوثائق التاريخية لأعلى الدرجات',
        avatar: {
          faceShape: 'oval', skinColor: '#e0a986', hairStyle: 'bob', hairColor: '#2d1c15',
          eyes: 'friendly', eyebrows: 'arched', nose: 'classic', mouth: 'smile', glasses: 'rimmed',
          beard: 'none', top: 'tee_cream', pants: 'trousers_olive', shoes: 'loafers_dark',
          hat: 'none', accessory: 'none',
        },
      },
      {
        id: 't-dina',
        name: 'أ. دينا العطار',
        subject: 'الانجليزي - English',
        bio: 'إتقان القواعد والـ Essay وفهم المقروء بوضوح',
        avatar: {
          faceShape: 'round', skinColor: '#e0a986', hairStyle: 'long_wave', hairColor: '#2d1c15',
          eyes: 'bright', eyebrows: 'natural', nose: 'classic', mouth: 'smile', glasses: 'none',
          beard: 'none', top: 'sweater_knit', pants: 'chinos_beige', shoes: 'sneakers_white',
          hat: 'none', accessory: 'none',
        },
      },
    ],
  },

  medicine: {
    id: 'medicine',
    nameAr: 'شعبة طب وعلوم حياة',
    nameEn: 'Life Sciences',
    shortLabel: 'طب وعلوم حياة',
    description: '3 مواد أساسية ثابتة (التاريخ، الانجليزي، العربي) + مادة اختيارية واحدة: الفيزياء أو الرياضيات.',
    fixedSubjects: FIXED_SUBJECTS,
    electiveOptions: [ELECTIVE_PHYSICS, ELECTIVE_MATH],
    teachers: [
      {
        id: 't-deeb',
        name: 'د. أحمد الديب',
        subject: 'الفيزياء - Physics',
        bio: 'تبسيط الكهرباء RC والموجات وقوانين نيوتن بالمسائل المتوقعة',
        avatar: {
          faceShape: 'square', skinColor: '#d49a74', hairStyle: 'short_fade', hairColor: '#1b1817',
          eyes: 'focused', eyebrows: 'natural', nose: 'classic', mouth: 'smirk', glasses: 'wayfarer',
          beard: 'trimmed', top: 'hoodie_forest', pants: 'denim_indigo', shoes: 'loafers_dark',
          hat: 'none', accessory: 'none',
        },
      },
      {
        id: 't-karim',
        name: 'أ. كريم محمود',
        subject: 'الرياضيات - Math',
        bio: 'خبير الدوال والتكامل والاحتمالات لطلاب العلوم',
        avatar: {
          faceShape: 'oval', skinColor: '#d9a17c', hairStyle: 'short_fade', hairColor: '#1b1817',
          eyes: 'focused', eyebrows: 'natural', nose: 'classic', mouth: 'smile', glasses: 'wayfarer',
          beard: 'trimmed', top: 'varsity_pro', pants: 'denim_indigo', shoes: 'sneakers_white',
          hat: 'none', accessory: 'smart_watch',
        },
      },
      {
        id: 't-nadia-med',
        name: 'أ. نادية الشريف',
        subject: 'العربي والتاريخ',
        bio: 'منهجية كتابة المقال التاريخي وتحليل النصوص الأدبية',
        avatar: {
          faceShape: 'oval', skinColor: '#e0a986', hairStyle: 'hijab', hairColor: '#1b1817',
          eyes: 'bright', eyebrows: 'arched', nose: 'button', mouth: 'smile', glasses: 'round_gold',
          beard: 'none', top: 'varsity_pro', pants: 'chinos_beige', shoes: 'sneakers_white',
          hat: 'none', accessory: 'smart_watch',
        },
      },
      {
        id: 't-dina-med',
        name: 'أ. دينا العطار',
        subject: 'الانجليزي - English',
        bio: 'قراءة الفهم والقواعد والمقال الأكاديمي',
        avatar: {
          faceShape: 'round', skinColor: '#e8bca0', hairStyle: 'long_wave', hairColor: '#3a261c',
          eyes: 'friendly', eyebrows: 'natural', nose: 'button', mouth: 'grin', glasses: 'none',
          beard: 'none', top: 'tee_sage', pants: 'chinos_beige', shoes: 'sneakers_white',
          hat: 'none', accessory: 'none',
        },
      },
    ],
  },

  literature: {
    id: 'literature',
    nameAr: 'شعبة أدب وفنون جميلة',
    nameEn: 'Arts / Fine Arts',
    shortLabel: 'أدب وفنون جميلة',
    description: '3 مواد أساسية ثابتة (التاريخ، الانجليزي، العربي) + مادة اختيارية واحدة: علم النفس أو اللغة الثانية (ألماني/فرنسي/إيطالي).',
    fixedSubjects: FIXED_SUBJECTS,
    electiveOptions: [ELECTIVE_PSYCHOLOGY, ELECTIVE_SECOND_LANG],
    teachers: [
      {
        id: 't-hosam',
        name: 'د. حسام زهران',
        subject: 'علم النفس - Psychology',
        bio: 'شرح نظريات التعلم والذكاء والذاكرة بأسلوب واقعي ممتع',
        avatar: {
          faceShape: 'oval', skinColor: '#d49a74', hairStyle: 'short_fade', hairColor: '#1b1817',
          eyes: 'focused', eyebrows: 'natural', nose: 'classic', mouth: 'focused', glasses: 'wayfarer',
          beard: 'full', top: 'sweater_knit', pants: 'joggers_charcoal', shoes: 'loafers_dark',
          hat: 'none', accessory: 'none',
        },
      },
      {
        id: 't-claire',
        name: 'أ. سلمى البحيري',
        subject: 'اللغة الثانية (ألماني / فرنسي / إيطالي)',
        bio: 'إتقان اللغات الأوروبية وقواعد المواقف والكتابة',
        avatar: {
          faceShape: 'round', skinColor: '#e8bca0', hairStyle: 'bun', hairColor: '#3a261c',
          eyes: 'bright', eyebrows: 'natural', nose: 'button', mouth: 'smile', glasses: 'none',
          beard: 'none', top: 'tee_sage', pants: 'chinos_beige', shoes: 'sneakers_white',
          hat: 'none', accessory: 'none',
        },
      },
      {
        id: 't-nadia-lit',
        name: 'أ. نادية الشريف',
        subject: 'العربي والتاريخ',
        bio: 'نقد الشعر الحديث وتحليل الوثائق التاريخية',
        avatar: {
          faceShape: 'oval', skinColor: '#e0a986', hairStyle: 'bob', hairColor: '#2d1c15',
          eyes: 'friendly', eyebrows: 'arched', nose: 'classic', mouth: 'smile', glasses: 'rimmed',
          beard: 'none', top: 'tee_cream', pants: 'trousers_olive', shoes: 'loafers_dark',
          hat: 'none', accessory: 'none',
        },
      },
      {
        id: 't-dina-lit',
        name: 'أ. دينا العطار',
        subject: 'الانجليزي - English',
        bio: 'الكتابة الإبداعية والنقدية والقواعد الشاملة',
        avatar: {
          faceShape: 'square', skinColor: '#c98f6b', hairStyle: 'long_wave', hairColor: '#1b1817',
          eyes: 'bright', eyebrows: 'bold', nose: 'sharp', mouth: 'grin', glasses: 'round_gold',
          beard: 'none', top: 'hoodie_orange', pants: 'denim_indigo', shoes: 'boots_tan',
          hat: 'none', accessory: 'none',
        },
      },
    ],
  },

  business: {
    id: 'business',
    nameAr: 'شعبة إدارة أعمال',
    nameEn: 'Business Administration',
    shortLabel: 'إدارة أعمال',
    description: '3 مواد أساسية ثابتة (التاريخ، الانجليزي، العربي) + مادة اختيارية واحدة: الاقتصاد أو الإحصاء.',
    fixedSubjects: FIXED_SUBJECTS,
    electiveOptions: [ELECTIVE_ECONOMICS, ELECTIVE_STATISTICS],
    teachers: [
      {
        id: 't-rania',
        name: 'د. رانيا فؤاد',
        subject: 'الاقتصاد - Economics',
        bio: 'تبسيط توازن السوق والتضخم والسياسات النقدية والمالية',
        avatar: {
          faceShape: 'oval', skinColor: '#e8bca0', hairStyle: 'hijab', hairColor: '#1b1817',
          eyes: 'bright', eyebrows: 'arched', nose: 'button', mouth: 'smile', glasses: 'rimmed',
          beard: 'none', top: 'tee_sage', pants: 'trousers_olive', shoes: 'sneakers_white',
          hat: 'none', accessory: 'none',
        },
      },
      {
        id: 't-sherif',
        name: 'د. شريف علام',
        subject: 'الإحصاء - Statistics',
        bio: 'معاملات الارتباط والانحدار والتوزيع الطبيعي بخطوات مضمونة',
        avatar: {
          faceShape: 'square', skinColor: '#d9a17c', hairStyle: 'short_fade', hairColor: '#1b1817',
          eyes: 'focused', eyebrows: 'natural', nose: 'classic', mouth: 'smile', glasses: 'round_gold',
          beard: 'trimmed', top: 'varsity_pro', pants: 'chinos_beige', shoes: 'loafers_dark',
          hat: 'none', accessory: 'smart_watch',
        },
      },
      {
        id: 't-nadia-biz',
        name: 'أ. نادية الشريف',
        subject: 'العربي والتاريخ',
        bio: 'تطوير مهارات الفهم والنصوص والتاريخ الاقتصادي والسياسي',
        avatar: {
          faceShape: 'oval', skinColor: '#e0a986', hairStyle: 'bob', hairColor: '#2d1c15',
          eyes: 'friendly', eyebrows: 'arched', nose: 'classic', mouth: 'smile', glasses: 'rimmed',
          beard: 'none', top: 'tee_cream', pants: 'trousers_olive', shoes: 'loafers_dark',
          hat: 'none', accessory: 'none',
        },
      },
      {
        id: 't-dina-biz',
        name: 'أ. دينا العطار',
        subject: 'الانجليزي - English',
        bio: 'المقالات الأكاديمية والقواعد الأساسية بأعلى دقة',
        avatar: {
          faceShape: 'round', skinColor: '#e0a986', hairStyle: 'long_wave', hairColor: '#2d1c15',
          eyes: 'bright', eyebrows: 'natural', nose: 'classic', mouth: 'smile', glasses: 'none',
          beard: 'none', top: 'sweater_knit', pants: 'chinos_beige', shoes: 'sneakers_white',
          hat: 'none', accessory: 'none',
        },
      },
    ],
  },
};

export const TRACK_LIST: TrackConfig[] = [
  TRACKS.engineering,
  TRACKS.medicine,
  TRACKS.literature,
  TRACKS.business,
];

export function getTrackConfig(trackId?: string | null): TrackConfig {
  if (trackId && trackId in TRACKS) {
    return TRACKS[trackId as TrackId];
  }
  return TRACKS.engineering;
}

/**
 * Resolves the student's 1 valid elective for their track (defaults to electiveOptions[0] if unset/invalid).
 */
export function resolveStudentElective(trackId?: string | null, electiveSubject?: string | null): SubjectDetail {
  const track = getTrackConfig(trackId);
  if (electiveSubject) {
    const match = track.electiveOptions.find((e) => e.name === electiveSubject || e.id === electiveSubject);
    if (match) return match;
  }
  return track.electiveOptions[0];
}

/**
 * Returns STRICTLY the 4 subjects for a student:
 * 3 Fixed (التاريخ - History, الانجليزي - English, العربي - Arabic) + 1 Chosen Elective.
 */
export function getStudentSubjectDetails(trackId?: string | null, electiveSubject?: string | null): SubjectDetail[] {
  const track = getTrackConfig(trackId);
  const chosenElective = resolveStudentElective(trackId, electiveSubject);
  return [...track.fixedSubjects, chosenElective];
}

export function getStudentSubjects(trackId?: string | null, electiveSubject?: string | null): string[] {
  return getStudentSubjectDetails(trackId, electiveSubject).map((s) => s.name);
}

export function getStarterTasksForStudent(trackId?: string | null, electiveSubject?: string | null) {
  const subjects = getStudentSubjects(trackId, electiveSubject);
  const elec = subjects[3];
  return [
    { title: `مراجعة الدرس الأول وحل أسئلة الفهم (${elec})`, subject: elec, estimated_minutes: 45, priority: 'عالية' as const },
    { title: 'تحليل وثيقة تاريخية وتلخيص أسباب الحرب العالمية الثانية', subject: 'التاريخ - History', estimated_minutes: 40, priority: 'عالية' as const },
    { title: 'حل تمارين Reported Speech وكتابة فقرة Essay', subject: 'الانجليزي - English', estimated_minutes: 35, priority: 'متوسطة' as const },
    { title: 'تحليل نص شعري وتطبيق قواعد الإعراب الأساسية', subject: 'العربي - Arabic', estimated_minutes: 30, priority: 'هادئة' as const },
  ];
}
