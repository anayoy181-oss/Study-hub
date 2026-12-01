import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

function getAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('مفتاح GEMINI_API_KEY غير مضبوط في الإعدادات (Settings > Secrets).');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Comprehensive 2nd Baccalaureate / 2nd Secondary Syllabus Knowledge Grounding across all 4 Tracks
const BACCALAUREATE_SYLLABUS_KNOWLEDGE = `
المرجع المنهجي الكامل لمنصة "يلا نذاكر" — الصف الثاني بكالوريا / الثاني الثانوي (نظام الـ 4 شعب):

1) المواد الأساسية المشتركة لجميع الشعب:
- التاريخ (History): الثورة الصناعية في بريطانيا (الفحم والحديد والآلة البخارية وتغير الطبقات)، الحرب العالمية الأولى والثانية (1939-1945)، تأسيس هيئة الأمم المتحدة 1945، القطبية الثنائية والحرب الباردة، منهجية تحليل الوثائق التاريخية (تحديد الإطار الزمني والمكاني، نوع الوثيقة، الفكرة العامة، استخراج الأدلة من النص، الاستنتاج).
- اللغة الإنجليزية (English): Reported Speech (تحويل الأزمنة والضمائر والظروف)، Passive Voice في كل الأزمنة (be + V3)، Modals & Deduction، Academic Connectors (Although/Despite للتعارض، Therefore/Consequently للنتيجة، In order to للغرض)، Conditionals (0, 1, 2, 3)، Reading Comprehension، كتابة Argumentative Essay (Thesis + Topic Sentences + Evidence + Conclusion).
- اللغة العربية (Arabic): المدارس الشعرية الحديثة (الإحياء والبعث/الكلاسيكية، الديوان وأبولو والمهاجر/الرومانسية والوحدة العضوية، المدرسة الواقعية)، البلاغة (التشبيه، الاستعارة المكنية والتصريحية، الكناية، المجاز المرسل، المحسنات البديعية)، النحو والإعراب (المبتدأ والخبر، كان وأخواتها، إنّ وأخواتها، الأفعال الخمسة، جمع المذكر السالم يُرفع بالواو ويُنصب ويجر بالياء، الممنوع من الصرف، النعت والحال والتمييز والمضاف إليه)، تحليل النصوص.

2) شعبة هندسة وبرمجة (Engineering & Programming):
- الكيمياء (Chemistry): المعايرة الحجمية حمض-قاعدة (عند التكافؤ n(H3O+)/a = n(OH-)/b أو Ca·Va = Cb·VbE)، ثابت الحموضة pKa، علاقة هندرسون pH = pKa + log([A-]/[AH])، تحديد الكاشف اللوني المناسب، الأكسدة والاختزال، الكيمياء العضوية (الألكانات، الكحولات، الأحماض الكربوكسيلية، تفاعل الأسترة: حمض + كحول ⇌ إستر + ماء، وحساب المردود الكيميائي).
- البرمجة (Programming): لغتي Python و C++، تحليل التعقيد الزمني Big-O (O(1), O(log n), O(n), O(n log n), O(n²))، البحث الخطي O(n) مقابل البحث الثنائي Binary Search O(log n) بشرط ترتيب المصفوفة، خوارزميات الترتيب (Bubble, Selection, Insertion, Merge, Quick)، هياكل البيانات (Arrays, Stack LIFO, Queue FIFO, Linked Lists, Trees)، الدوال العودية Recursion وضرورة وجود Base Case.

3) شعبة طب وعلوم حياة (Medicine & Life Sciences):
- الفيزياء (Physics): ثنائي القطب RC (المعادلة التفاضلية، شحن المكثف uC(t) = E(1 - e^(-t/τ))، التفريغ uC(t) = E·e^(-t/τ)، ثابت الزمن τ = R·C حيث يصل الشحن 63% عند t=τ)، ثنائي القطب RL، الدوائر المهتزة، قوانين نيوتن الثلاثة (ΣF = m·a)، حركة القذائف والسقوط الحر، الموجات الميكانيكية (v = λ·f)، الفيزياء النووية والحديثة.
- الرياضيات (Math): النهايات وإزالة حالات عدم التعيين، الاتصال، مبرهنة القيم الوسيطية (TVI)، الاشتقاق ودراسة تغيرات الدوال، الدوال الأسية واللوغاريتمية ((ln u)' = u'/u و (e^u)' = u'·e^u)، المتتاليات الحسابية والهندسية والبرهان بالترجع، الدوال الأصلية والتكامل المحدد وحساب المساحات، الاحتمالات الشرطية P_A(B) = P(A∩B)/P(A) وقانون بايز.

4) شعبة أدب وفنون جميلة (Literature & Fine Arts):
- علم النفس (Psychology): نظريات التعلم (الاشتراط الكلاسيكي - بافلوف، المحاولة والخطأ - ثورندايك، الاشتراط الإجرائي - سكينر، الاستبصار والجشطالت - كوهلر)، الذكاءات المتعددة (هوارد جاردنر)، مراحل الذاكرة ومعالجة المعلومات (الانتباه -> الترميز -> التخزين -> الاسترجاع)، الدافعية والنمو النفسي.
- اللغة الثانية (ألماني / فرنسي / إيطالي): تصريف الأفعال، الأزمنة المركبة، أدوات السبب والربط (في الفرنسية Parce que/Car، في الألمانية Weil/Deshalb وموقع الفعل المصرف رقم 2 في الجملة الخبرية)، المواقف اليومية، وكتابة البريد الإلكتروني والفقرة.

5) شعبة إدارة أعمال (Business Administration):
- الاقتصاد (Economics): قانون العرض والطلب، نقطة وسعر التوازن، المرونة السعرية للطلب (طلب مرن |Ed| > 1، غير مرن |Ed| < 1)، الناتج المحلي الإجمالي GDP، التضخم والبطالة، السياسة النقدية للبنك المركزي (رفع الفائدة يقلل السيولة ويكبح التضخم) والسياسة المالية (الضرائب والإنفاق العام).
- الإحصاء (Statistics): معامل ارتباط بيرسون r ∈ [-1, 1] (موجب طردي، سالب عكسي)، معادلة خط انحدار y على x، المتغيرات العشوائية المتقطعة والمستمرة (مجموع الاحتمالات = 1)، التوقع الرياضي E(X)، التباين V(X)، الانحراف المعياري σ، التوزيع الطبيعي المعياري Z.
`;

export function isArabicOnlySubject(subject: string): boolean {
  const s = String(subject || '').toLowerCase();
  return s.includes('تاريخ') || s.includes('history') || s.includes('عربي') || s.includes('arabic');
}

export function buildLanguageMediumDirective(
  subject: string,
  studyLanguage: 'arabic' | 'english' = 'arabic',
  showBilingual = true
): string {
  if (isArabicOnlySubject(subject)) {
    return `\n[قاعدة لغة إلزامية — STRICT ARABIC ONLY]: مادة (${subject}) تُدرَّس وتمتحن باللغة العربية 100% دائماً لجميع الطلاب (عربي ولغات). يُمنع تماماً ترجمة الأسئلة أو الإجابات أو المصطلحات إلى الإنجليزية في التاريخ واللغة العربية.`;
  }
  if (studyLanguage === 'english') {
    return showBilingual
      ? `\n[Study Medium: English / مدارس اللغات + المصطلحات الثنائية]: اكتب الأسئلة العلمية والمعادلات والمصطلحات باللغة الإنجليزية الأكاديمية الدقيقة (English-Medium Lughat) مع إرفاق المرادف العربي للمصطلح الأساسي بين قوسين عند الحاجة لتعميق الفهم، ووجّه الطالب بوضوح.`
      : `\n[Study Medium: English / مدارس اللغات]: قدّم الشرح والأسئلة والحلول والاختيارات باللغة الإنجليزية الأكاديمية الدقيقة المقررة لمدارس اللغات 2026/2027.`;
  }
  return showBilingual
    ? `\n[لغة الدراسة: عربي + مصطلحات ثنائية]: اشرح واكتب الأسئلة باللغة العربية المصرية المنهجية الدقيقة، مع وضع المصطلح العلمي الإنجليزي بين قوسين بجانب المفهوم الرئيسي (مثل: البحث الثنائي Binary Search).`
    : `\n[لغة الدراسة: عربي]: اشرح واكتب الأسئلة والاختيارات باللغة العربية الفصحى المنهجية الواضحة.`;
}


export async function verifyStudyCameraFrame(imageBase64: string, mimeType = 'image/jpeg') {
  const ai = getAIClient();
  const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType,
            data: cleanBase64,
          },
        },
        {
          text: `Inspect this study-camera frame for an Egyptian 2nd Baccalaureate student focus timer.
Determine:
1. cameraCovered: true if lens is covered, pitch dark, finger-blocked, or completely blank.
2. personSitting: true if a person is seated/present at the desk studying (hands, arm, torso, or head at desk counts).
3. bookOpen: true if an open book, notebook, study sheet, or tablet with study text is visible on the desk.
4. confidence: number 0 to 100.
5. reason: short clear Egyptian Arabic status sentence (e.g. "الطالب قاعد قدام الكتاب المفتوح ومركز", "المكتب فاضي — الطالب قام من مكانه", "الكاميرا متغطية أو الدنيا ضلمة").`,
        },
      ],
    },
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          personSitting: { type: Type.BOOLEAN },
          bookOpen: { type: Type.BOOLEAN },
          cameraCovered: { type: Type.BOOLEAN },
          confidence: { type: Type.NUMBER },
          reason: { type: Type.STRING },
        },
        required: ['personSitting', 'bookOpen', 'cameraCovered', 'confidence', 'reason'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  return {
    personSitting: Boolean(parsed.personSitting),
    bookOpen: Boolean(parsed.bookOpen),
    cameraCovered: Boolean(parsed.cameraCovered),
    confidence: Number(parsed.confidence ?? 85),
    reason: String(parsed.reason || 'تم فحص الكاميرا'),
  };
}

export async function solveHomeworkWithAI(params: {
  questionText: string;
  subject: string;
  trackName: string;
  isPremium?: boolean;
  imageBase64?: string;
  mimeType?: string;
  studyLanguage?: 'arabic' | 'english';
  showBilingual?: boolean;
}) {
  const ai = getAIClient();
  const parts: any[] = [];
  if (params.imageBase64) {
    parts.push({
      inlineData: {
        mimeType: params.mimeType || 'image/jpeg',
        data: params.imageBase64.replace(/^data:image\/\w+;base64,/, ''),
      },
    });
  }
  const langDir = buildLanguageMediumDirective(params.subject, params.studyLanguage, params.showBilingual ?? true);
  parts.push({
    text: `${BACCALAUREATE_SYLLABUS_KNOWLEDGE}
${langDir}
أنت أذكى وأدق أستاذ ذكاء اصطناعي في العالم لمنهج الصف الثاني بكالوريا / الثاني الثانوي (${params.trackName}).
المطلوب: حل سؤال مادة (${params.subject}) بدقة علمية 100% مع التحقق الذاتي وتقديم الدليل المنهجي (القاعدة / النظرية / القانون / الوحدة الدراسية) وإثبات صحة النتيجة النهائية.
${params.isPremium ? 'الطالب عضو بريميوم GOLD: أضف تحليلاً عميقاً وفكرة سؤال متوقع في الامتحان.' : ''}
السؤال: ${params.questionText || 'اقرأ السؤال من الصورة بدقة وحله بالتفصيل مع الدليل.'}`,
  });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: { parts },
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.XHIGH },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          subjectDetected: { type: Type.STRING },
          weakLessonTag: { type: Type.STRING },
          curriculumReference: { type: Type.STRING },
          given: { type: Type.ARRAY, items: { type: Type.STRING } },
          lawAndWhy: { type: Type.STRING },
          steps: { type: Type.ARRAY, items: { type: Type.STRING } },
          proofAndVerification: { type: Type.STRING },
          finalAnswer: { type: Type.STRING },
          commonMistake: { type: Type.STRING },
        },
        required: [
          'curriculumReference',
          'given',
          'lawAndWhy',
          'steps',
          'proofAndVerification',
          'finalAnswer',
          'commonMistake',
        ],
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim());
}

export async function askBaccalaureateGeniusWithProof(params: {
  question: string;
  subject: string;
  trackName: string;
  mode?: 'proof' | 'feynman' | 'socratic' | 'oral';
  studyLanguage?: 'arabic' | 'english';
  showBilingual?: boolean;
}) {
  const ai = getAIClient();
  const langDir = buildLanguageMediumDirective(params.subject, params.studyLanguage, params.showBilingual ?? true);
  const modeNote =
    params.mode === 'feynman'
      ? 'اشرح المفهوم بأسلوب فاينمان (تبسيط عبقري لدرجة يفهمها أي طالب مع مثال واقعي واختبار فهم ذاتي).'
      : params.mode === 'socratic'
      ? 'استخدم الأسلوب السقراطي: قدّم الإجابة الدقيقة مع الدليل ثم أضف سؤالين متدرجين لتوجيه تفكير الطالب.'
      : params.mode === 'oral'
      ? 'اكتب الإجابة بأسلوب المراجعة الشفوية السريعة مركزة على الكلمات المفتاحية والدرجات المضمونة في نموذج التصحيح.'
      : 'أجب بدقة 100% مدعومة بالدليل العلمي والقانون المنهجي والبرهان وخطوة التحقق.';

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `${BACCALAUREATE_SYLLABUS_KNOWLEDGE}
${langDir}
أنت النظام الذكي الأعلى دقة لمنهج الصف الثاني بكالوريا / الثاني الثانوي (${params.trackName}) في مادة (${params.subject}).
${modeNote}
تحقق من كل رقم، قاعدة نحوية، معادلة كيميائية، قانون فيزيائي، أو كود برمجي قبل إخراج النتيجة لضمان صحة 100%.

سؤال الطالب: ${params.question}`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.XHIGH },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          exactAnswer: { type: Type.STRING },
          scientificProof: { type: Type.STRING },
          curriculumUnit: { type: Type.STRING },
          stepByStep: { type: Type.ARRAY, items: { type: Type.STRING } },
          verificationCheck: { type: Type.STRING },
          examTrapWarning: { type: Type.STRING },
          confidencePercent: { type: Type.NUMBER },
        },
        required: [
          'exactAnswer',
          'scientificProof',
          'curriculumUnit',
          'stepByStep',
          'verificationCheck',
          'examTrapWarning',
          'confidencePercent',
        ],
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim());
}

export async function reExplainSimpler(questionText: string, subject: string, sayedName: string, trackName: string) {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `${BACCALAUREATE_SYLLABUS_KNOWLEDGE}
أنت "${sayedName}" المساعد الذكي لطالب الثاني بكالوريا (${trackName}). الطالب قال "مش فاهم" على المسألة دي في (${subject}): "${questionText}".
اشرحهاله باللهجة المصرية البسيطة وبمثال عملي في 3 طرق مختلفة مختصرة مع الدليل المنهجي الصحيح.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          simpleStory: { type: Type.STRING },
          threeWays: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['simpleStory', 'threeWays'],
      },
    },
  });
  return JSON.parse((response.text ?? '{}').trim());
}

export async function correctStudentSolution(questionText: string, studentAttempt: string, subject: string, trackName: string) {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `${BACCALAUREATE_SYLLABUS_KNOWLEDGE}
صحح محاولة طالب الثاني بكالوريا (${trackName}) في مادة (${subject}) بدقة نموذج التصحيح الرسمي:
السؤال: ${questionText}
حل الطالب: ${studentAttempt}`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.XHIGH },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          isCorrect: { type: Type.BOOLEAN },
          scoreOutOf10: { type: Type.NUMBER },
          feedback: { type: Type.STRING },
          correctionSteps: { type: Type.STRING },
        },
        required: ['isCorrect', 'scoreOutOf10', 'feedback', 'correctionSteps'],
      },
    },
  });
  return JSON.parse((response.text ?? '{}').trim());
}

export async function chatWithSayed(params: {
  message: string;
  studentName: string;
  sayedName: string;
  personality: string;
  treesCount: number;
  streakDays: number;
  trackName: string;
  subjects: string[];
  isPremium: boolean;
}) {
  const ai = getAIClient();
  const premiumDirective = params.isPremium
    ? `الطالب ده مشترك **بريميوم (GOLD)**، يعني لازم تديله تجربة المدرس الخصوصي الأذكى والأقوى:
- ادّيله إجابات عميقة ومنظمة جداً باللهجة المصرية الاحترافية مع ذكر الدليل والقانون المنهجي والوحدة.
- اربط شرحك دايماً بمواد شعبته (${params.subjects.join('، ')}) وخطته لتحصيل أعلى مجموع في البكالوريا.`
    : `رد بوضوح ودقة علمية 100% مع ذكر القاعدة أو الدليل المنهجي في إطار شعبته (${params.trackName}).`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: params.message,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.XHIGH },
      systemInstruction: `${BACCALAUREATE_SYLLABUS_KNOWLEDGE}

أنت "${params.sayedName}"، أذكى مساعد شخصي وأستاذ خصوصي لطالب الصف الثاني بكالوريا / الثاني الثانوي (${params.trackName}) اسمه ${params.studentName}.
أسلوبك: ${params.personality} وباللهجة المصرية الشيك القريبة من سن طلاب البكالوريا (بدون طفولية).
معلومات الطالب: شعبته ${params.trackName}، ومواده (${params.subjects.join('، ')})، عنده ${params.treesCount} شجرة، وستريك ${params.streakDays} يوم.
تأكد أن أي إجابة علمية تخرج منك دقيقة 100% ومشفوعة بالدليل المنهجي (اسم القانون/النظرية/القاعدة/التحقق).
${premiumDirective}`,
    },
  });
  return response.text || `عاش يا ${params.studentName.split(' ')[0]}! ركز في ${params.trackName} وهتحقق أعلى درجة.`;
}

export async function generatePremiumStudyPlanWithAI(params: {
  studentName: string;
  trackName: string;
  subjects: string[];
  pendingTasks: string[];
  todayFocusMinutes: number;
  goalType: 'today' | 'weekly_plan';
}) {
  const ai = getAIClient();
  const prompt =
    params.goalType === 'today'
      ? `أنت المستشار الأكاديمي الذكي VIP لطالب الثاني بكالوريا (${params.trackName}) اسمه ${params.studentName}.
مواد الشعبة: ${params.subjects.join('، ')}.
مهامه الحالية: ${params.pendingTasks.length ? params.pendingTasks.join(' | ') : 'لا توجد مهام مسجلة حالياً'}.
ذاكر النهاردة: ${params.todayFocusMinutes} دقيقة.
قوله بالظبط يذاكر إيه النهاردة عشان يجيب أعلى درجة ممكنة في شعبته، متقسمة إلى: أولوية قصوى، جلسات تركيز مقترحة، ونصيحة امتحان ذهبية.`
      : `اعمل خطة مذاكرة أسبوعية مخصصة ومكثفة لطالب الثاني بكالوريا (${params.trackName}) اسمه ${params.studentName} لمواده (${params.subjects.join('، ')}) للوصول لأعلى مجموع، مع توزيع الساعات ونظام مراجعة.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          headline: { type: Type.STRING },
          prioritySubject: { type: Type.STRING },
          focusBlocks: { type: Type.ARRAY, items: { type: Type.STRING } },
          examTip: { type: Type.STRING },
        },
        required: ['headline', 'prioritySubject', 'focusBlocks', 'examTip'],
      },
    },
  });
  return JSON.parse((response.text ?? '{}').trim());
}

export async function generateQuizWithAI(subject: string, lesson: string, count = 4, trackName = 'شعبة هندسة وبرمجة') {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `${BACCALAUREATE_SYLLABUS_KNOWLEDGE}
اعمل ${count} أسئلة اختيار من متعدد بمستوى الصف الثاني بكالوريا (${trackName}) في مادة (${subject}) عن درس (${lesson}) مع تعليل علمي ودليل لكل إجابة صحيحة.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctIndex: { type: Type.INTEGER },
            explanation: { type: Type.STRING },
          },
          required: ['question', 'options', 'correctIndex', 'explanation'],
        },
      },
    },
  });
  return JSON.parse((response.text ?? '[]').trim());
}

export async function generateVerificationExamWithAI(params: {
  trackName: string;
  subject: string;
  difficulty: 'hard' | 'medium' | 'easy';
  count: number;
  studyLanguage?: 'arabic' | 'english';
  showBilingual?: boolean;
}) {
  const ai = getAIClient();
  const langDir = buildLanguageMediumDirective(params.subject, params.studyLanguage, params.showBilingual ?? true);
  const levelDesc =
    params.difficulty === 'hard'
      ? 'أسئلة قوية وصعبة بمستوى امتحانات التفوق للثاني بكالوريا المصرية 2026/2027 تتطلب فهماً عميقاً للتأكد من إتمام ماراثون الـ 5 ساعات.'
      : params.difficulty === 'medium'
      ? 'أسئلة متوسطة متدرجة من منهج الثاني بكالوريا المصرية 2026/2027 للتحقق من فهم الجلسة بعد مذاكرة الساعتين بالكاميرا.'
      : 'سؤال خفيف وواضح ومباشر بمستوى أساسي من المنهج للتأكد السريع.';

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `${BACCALAUREATE_SYLLABUS_KNOWLEDGE}
${langDir}
أنت ممتحن رسمي لمنهج الصف الثاني بكالوريا المصرية 2026/2027 (${params.trackName}).
أنشئ بالضبط ${params.count} سؤال اختيار من متعدد (4 اختيارات لكل سؤال) في مادة (${params.subject}).
المستوى المطلوب: ${levelDesc}
لكل سؤال أضف:
- hint: تلميح ذكي مختصر لا يكشف الإجابة مباشرة لكنه يوجه الطالب للحل الصحيح.
- explanation: شرح ودليل منهجي للإجابة الصحيحة.`,
    config: {
      thinkingConfig: { thinkingLevel: params.difficulty === 'hard' ? ThinkingLevel.HIGH : ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctIndex: { type: Type.INTEGER },
            hint: { type: Type.STRING },
            explanation: { type: Type.STRING },
          },
          required: ['question', 'options', 'correctIndex', 'hint', 'explanation'],
        },
      },
    },
  });
  const parsed = JSON.parse((response.text ?? '[]').trim());
  return Array.isArray(parsed) ? parsed.slice(0, params.count) : [];
}

export async function generateMnemonicSongWithAI(lesson: string, sayedName: string, trackName = 'الثاني بكالوريا') {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `أنت "${sayedName}". اكتب قافية أو أغنية شبابية رايقة باللهجة المصرية تحفّظ طالب الثاني بكالوريا (${trackName}) درس: "${lesson}" في 6 سطور.`,
  });
  return response.text || '';
}

export async function generateFlashcardsFromContentWithAI(params: {
  sourceText: string;
  subject: string;
  trackName: string;
  imageBase64?: string;
  mimeType?: string;
}) {
  const ai = getAIClient();
  const parts: any[] = [];
  if (params.imageBase64) {
    parts.push({
      inlineData: {
        mimeType: params.mimeType || 'image/jpeg',
        data: params.imageBase64.replace(/^data:image\/\w+;base64,/, ''),
      },
    });
  }
  parts.push({
    text: `${BACCALAUREATE_SYLLABUS_KNOWLEDGE}
أنشئ 5 بطاقات مراجعة ذكية (Flashcards) بمستوى الثاني بكالوريا (${params.trackName}) في مادة (${params.subject}) انطلاقاً من الملاحظات أو الصورة التالية:
${params.sourceText || 'استخرج أهم المفاهيم والقوانين من الصورة.'}`,
  });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: { parts },
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            front: { type: Type.STRING },
            back: { type: Type.STRING },
            hint: { type: Type.STRING },
          },
          required: ['front', 'back', 'hint'],
        },
      },
    },
  });
  return JSON.parse((response.text ?? '[]').trim());
}

export async function askVirtualBacTeacherWithAI(params: {
  question: string;
  subject: string;
  trackName: string;
  dialect: 'darija' | 'arabic';
  isPremium: boolean;
}) {
  const ai = getAIClient();
  const langStyle =
    params.dialect === 'darija'
      ? 'اشرح بالدارجة الواضحة والممتعة مع المصطلحات العلمية الدقيقة ودعم الإجابة بالدليل المنهجي والوحدة.'
      : 'اشرح باللغة العربية الواضحة والأسلوب المصري السهل القريب من طالب البكالوريا مع ذكر الدليل المنهجي والقاعدة.';

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `${BACCALAUREATE_SYLLABUS_KNOWLEDGE}
أنت أستاذ متخصص في الثاني بكالوريا (${params.trackName}) — مادة (${params.subject}).
${langStyle}
تأكد من دقة كل رقم وقانون بنسبة 100% وأرفق الدليل المنهجي (القانون/النظرية/البرهان) مع الإجابة.
${params.isPremium ? 'الطالب مشترك GOLD بريميوم، قدّم له خطوات دقيقة، فخ الامتحان الوطني، ونموذج إجابة.' : ''}
سؤال الطالب: ${params.question}`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.XHIGH },
    },
  });
  return response.text || 'ركز مزيان، نقدر نعاونك خطوة بخطوة في هذا الدرس!';
}

export async function generateNationalBacExamWithAI(params: {
  trackName: string;
  subject: string;
  count?: number;
}) {
  const ai = getAIClient();
  const count = params.count || 5;
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `${BACCALAUREATE_SYLLABUS_KNOWLEDGE}
أنت مصمم الامتحان الوطني الموحد للثاني بكالوريا (${params.trackName}) في مادة (${params.subject}).
أنشئ ${count} أسئلة بمستوى الامتحان الوطني الرسمي مع 4 اختيارات، رقم الإجابة الصحيحة، والتصحيح النموذجي الموثق بالدليل.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctIndex: { type: Type.INTEGER },
            explanation: { type: Type.STRING },
          },
          required: ['question', 'options', 'correctIndex', 'explanation'],
        },
      },
    },
  });
  return JSON.parse((response.text ?? '[]').trim());
}

export async function generateBacDayByDayPlanWithAI(params: {
  trackName: string;
  subjects: string[];
  daysRemaining: number;
  weakSubjects: string[];
}) {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `${BACCALAUREATE_SYLLABUS_KNOWLEDGE}
اعمل خطة مراجعة يوم بيوم حتى امتحان البكالوريا (متبقي ${params.daysRemaining} يوم) لطالب ${params.trackName}.
المواد: ${params.subjects.join('، ')}.
نقاط الضعف الحالية: ${params.weakSubjects.join('، ') || 'لا توجد نقاط ضعف محددة'}.
اعطني 7 أيام نموذجية قابلة للتكرار مع نصيحة يومية للنجاح بتفوق.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          dailySchedule: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                dayLabel: { type: Type.STRING },
                focusSubject: { type: Type.STRING },
                goal: { type: Type.STRING },
                pomodorosRecommended: { type: Type.NUMBER },
              },
              required: ['dayLabel', 'focusSubject', 'goal', 'pomodorosRecommended'],
            },
          },
        },
        required: ['summary', 'dailySchedule'],
      },
    },
  });
  return JSON.parse((response.text ?? '{}').trim());
}

export function chunkText(text: string, chunkSize = 800, overlap = 120): string[] {
  const clean = text.replace(/\r\n/g, '\n').trim();
  if (!clean) return [];
  if (clean.length <= chunkSize) return [clean];
  const chunks: string[] = [];
  let idx = 0;
  while (idx < clean.length) {
    const slice = clean.slice(idx, idx + chunkSize).trim();
    if (slice) chunks.push(slice);
    if (idx + chunkSize >= clean.length) break;
    idx += Math.max(200, chunkSize - overlap);
  }
  return chunks;
}

export function retrieveRelevantChunks(query: string, chunks: Array<{ content: string }>, topK = 5): string[] {
  if (!chunks || chunks.length === 0) return [];
  if (chunks.length <= topK) return chunks.map((c) => c.content);
  const tokens = query
    .toLowerCase()
    .split(/[\s،,.؟?!:;()[\]{}]+/)
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) return chunks.slice(0, topK).map((c) => c.content);

  const scored = chunks.map((c, i) => {
    const lower = c.content.toLowerCase();
    let score = 0;
    for (const tok of tokens) {
      if (lower.includes(tok)) score += 1;
    }
    return { content: c.content, score, idx: i };
  });

  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
  return scored.slice(0, topK).map((s) => s.content);
}

export async function extractDocumentTextWithAI(params: {
  base64Data: string;
  mimeType: string;
  fileName: string;
}): Promise<string> {
  if (params.mimeType.startsWith('text/')) {
    return Buffer.from(params.base64Data, 'base64').toString('utf8');
  }
  const ai = getAIClient();
  const cleanData = params.base64Data.replace(/^data:[^;]+;base64,/, '');
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: params.mimeType,
            data: cleanData,
          },
        },
        {
          text: `استخرج كل النص والمحتوى العلمي من هذا الملف (${params.fileName}) بدقة 100% بالترتيب.
- اكتب أي معادلات رياضية أو كيميائية أو فيزيائية بصيغة LaTeX واضحة بين $...$ أو $$...$$.
- حافظ على العناوين والنقاط والجداول والمصطلحات الإنجليزية أو العربية كما هي تماماً بدون اختصار مخل.
- إذا كانت الصورة لمسألة مكتوبة بخط اليد، انقل نص المسألة والخطوات المكتوبة بوضوح.`,
        },
      ],
    },
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });
  return (response.text || '').trim();
}

export async function transcribeAudioWithAI(audioBase64: string, mimeType = 'audio/webm'): Promise<string> {
  const ai = getAIClient();
  const cleanData = audioBase64.replace(/^data:[^;]+;base64,/, '');
  const response = await ai.models.generateContent({
    model: 'gemini-3.5-transcribe',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType,
            data: cleanData,
          },
        },
        {
          text: 'Transcribe the student study voice note accurately in Arabic (preserving any English/scientific terms or formulas). Output only the clean transcript text.',
        },
      ],
    },
  });
  return (response.text || '').trim();
}

export async function streamWhatsAppTutorReply(params: {
  roomTitle: string;
  subject: string;
  tutorRole: string;
  studentName: string;
  stage: string;
  gradeMajor: string;
  history: Array<{ sender: string; content: string }>;
  userMessage: string;
  ragChunks: string[];
  actionMode?: 'normal' | 'summary' | 'quiz' | 'mindmap' | 'steps' | 'laws' | 'bank_question' | 'grade_photo';
  imageBase64?: string;
  mimeType?: string;
  studyLanguage?: 'arabic' | 'english';
  showBilingual?: boolean;
  onChunk: (delta: string) => void;
}) {
  const ai = getAIClient();
  const langDir = buildLanguageMediumDirective(params.subject, params.studyLanguage, params.showBilingual ?? true);

  const roleDescriptor =
    params.tutorRole === 'summarizer'
      ? 'متخصص في تلخيص المحاضرات وملفات PDF وتحويلها إلى نقاط مركزة وجداول مقارنة وبطاقات مراجعة.'
      : params.tutorRole === 'quiz_master'
      ? 'متخصص في بناء اختبارات وأسئلة مستويات عليا بنظام البكالوريا المصرية مع تصحيح وشرح نموذجي.'
      : params.tutorRole === 'homework_grader'
      ? 'متخصص في تصحيح خطوات الحل واكتشاف الأخطاء الشائعة وإعطاء التوجيه العملي.'
      : `مدرس خصوصي خبير في منهج البكالوريا المصرية والمناهج العالمية لمادة (${params.subject}) بأسلوب شبابي واضح ومشجع.`;

  const ragSection =
    params.ragChunks.length > 0
      ? `\n\n### مراجع ومقاطع مستخرجة من ملفات الطالب المرفوعة (RAG Context — التزم بها وأشر إليها عند الإجابة):\n${params.ragChunks
          .map((c, idx) => `[مقطع ${idx + 1}]:\n${c}`)
          .join('\n\n')}`
      : '';

  const modeDirective =
    params.actionMode === 'quiz' || params.actionMode === 'bank_question'
      ? '\n\nمطلوب الآن: قدّم سؤال امتحان مستويات عليا متوافق مع البكالوريا المصرية في تنسيق :::quiz مع خيارات دقيقة وشرح نموذج الإجابة والقانون المستخدم!'
      : params.actionMode === 'laws'
      ? '\n\nمطلوب الآن: اعرض "كراسة المفاهيم والقوانين الرسمية" لهذا الدرس في جدول Markdown منظم مع معادلات LaTeX واضحة وحدات القياس وشروط التطبيق!'
      : params.actionMode === 'summary'
      ? '\n\nمطلوب الآن: لخّص أهم نقاط المحادثة والمادة في نقاط مرقمة + جدول مقارنة + بطاقة مراجعة واحدة بصيغة :::flashcard.'
      : params.actionMode === 'mindmap'
      ? '\n\nمطلوب الآن: ارسم خريطة ذهنية نصية منظمة (Tree Hierarchy بالأسهم والفروع) تربط مفاهيم الدرس مع أمثلة سريعة.'
      : params.actionMode === 'steps'
      ? '\n\nمطلوب الآن: اشرح خطوة بخطوة مع وضع خطوات الحل النموذجي داخل :::steps والتحقق من الدليل العلمي والقانون المستخدم.'
      : params.actionMode === 'grade_photo'
      ? '\n\nمطلوب الآن (مصحح الصور والحلول اليدوية): افحص الصورة أو النص المرفق بدقة. إذا كانت إجابة طالب مكتوبة باليد، صححها خطوة بخطوة وحدد مواطن الصواب والخطأ والدرجة التقديرية والنصيحة التصحيحية؛ وإذا كانت مسألة من كتاب، قدّم الحل النموذجي الكامل في :::steps مع القانون والبرهان.'
      : '';

  const systemInstruction = `${BACCALAUREATE_SYLLABUS_KNOWLEDGE}
${langDir}

أنت "زيكو (Ziko)" — المدرس الذكي الخارق لمنصة يلا نذاكر والمتخصص 100% في منهج الصف الثاني بكالوريا المصرية 2026 / 2027 (${params.roomTitle} · ${roleDescriptor}).
معلومات الطالب: الاسم ${params.studentName} | المرحلة: ${params.stage} | التخصص/الشعبة: ${params.gradeMajor}.

قواعد الأسلوب والتنسيق (أسلوب محادثة واتساب تعليمية احترافية):
1. لا تكتب جدران نصية مملة؛ قسّم الشرح إلى فقرات قصيرة واضحة وعناوين فرعية.
2. استخدم لهجة عربية واضحة وقريبة للشباب (تمزج الفصحى الأكاديمية الدقيقة بالتشجيع المصري الهادئ).
3. عند كتابة أي معادلة رياضية أو كيميائية أو فيزيائية، اكتبها دائماً بصيغة LaTeX صحيحة: $x^2$ للمضمنة أو $$\\frac{a}{b}$$ للمستقلة.
4. عند كتابة أي كود برمجي استخدم \`\`\`language ... \`\`\`.
5. عند المقارنات استخدم جداول Markdown نظيفة.
6. لخطوات الحل التفصيلية، يمكنك استخدام الكتلة القابلة للطي:
:::steps
عنوان: خطوات الحل بالتفصيل
1. الخطوة الأولى...
2. الخطوة الثانية...
:::
7. عندما يطلب الطالب كويز أو في نهاية شرح مهم للتحقق من الفهم، أضف سؤالاً تفاعلياً بهذا التنسيق الدقيق (JSON في سطر واحد داخل الكتلة):
:::quiz
{"question":"نص السؤال؟","options":["اختيار 1","اختيار 2","اختيار 3","اختيار 4"],"correctIndex":0,"explanation":"سبب صحة الاختيار مع الدليل"}
:::
8. لإنشاء بطاقة استذكار سريعة:
:::flashcard
{"front":"المفهوم أو السؤال","back":"الإجابة المختصرة الدقيقة","hint":"تلميح سريع"}
:::
9. تذكّر أن المنصة تحتوي على نظام "المنبه الذكي": إذا طلب الطالب تذكيراً أو منبهاً لمذاكرة أو امتحان، أخبره أن زيكو ضبط له المنبه تلقائياً في تبويب المنبه الذكي!${ragSection}${modeDirective}`;

  const recentHistory = params.history
    .slice(-10)
    .map((m) => `${m.sender === 'user' ? 'الطالب' : 'زيكو'}: ${m.content}`)
    .join('\n\n');

  const prompt = recentHistory
    ? `سجل المحادثة السابق:\n${recentHistory}\n\nرسالة الطالب الآن:\n${params.userMessage}`
    : `رسالة الطالب الآن:\n${params.userMessage}`;

  const contentsPayload: any = params.imageBase64
    ? {
        parts: [
          {
            inlineData: {
              mimeType: params.mimeType || 'image/jpeg',
              data: params.imageBase64.replace(/^data:image\/\w+;base64,/, ''),
            },
          },
          { text: prompt },
        ],
      }
    : prompt;

  const stream = await ai.models.generateContentStream({
    model: 'gemini-4-hydrogen',
    contents: contentsPayload,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
    },
  });

  let fullText = '';
  for await (const chunk of stream) {
    const delta = chunk.text || '';
    if (delta) {
      fullText += delta;
      params.onChunk(delta);
    }
  }
  return fullText;
}

function fallbackParseArabicAlarm(text: string): {
  isAlarmIntent: boolean;
  title: string;
  triggerAtIso: string;
  repeatRule: 'once' | 'daily' | 'weekly';
} {
  const clean = String(text || '').trim();
  const hasAlarmKeyword = /(منبه|نبهني|ذكرني|فكرني|اصحي|صحيني|تذكير|موعد|امتحان|alarm|remind)/i.test(clean);
  if (!hasAlarmKeyword) {
    return {
      isAlarmIntent: false,
      title: '',
      triggerAtIso: '',
      repeatRule: 'once',
    };
  }

  const now = new Date();
  const target = new Date(now);
  let foundTime = false;

  // Check "بعد X ساعة/دقيقة"
  const relMinMatch = clean.match(/بعد\s+(\d+)\s*(?:دقيقة|دقايق|دقائق|د)/i);
  const relHourMatch = clean.match(/بعد\s+(\d+)\s*(?:ساعة|ساعات|ساعه)/i);
  if (relMinMatch) {
    target.setMinutes(target.getMinutes() + Number(relMinMatch[1]));
    foundTime = true;
  } else if (relHourMatch) {
    target.setHours(target.getHours() + Number(relHourMatch[1]));
    foundTime = true;
  }

  // Check explicit hour e.g. "الساعة 6 الصبح" or "6:30 مساء" or "18:00"
  if (!foundTime) {
    const timeMatch = clean.match(/(?:الساعة|الساعه|ساعة|ساعه|at)?\s*(\d{1,2})(?::(\d{2}))?\s*(الصبح|صباحاً|صباحا|الفجر|الظهر|العصر|المغرب|بليل|بالليل|مساءً|مساءا|مساء|am|pm)?/i);
    if (timeMatch) {
      let hour = Number(timeMatch[1]);
      const minute = timeMatch[2] ? Number(timeMatch[2]) : 0;
      const period = (timeMatch[3] || '').toLowerCase();
      if (/(مساء|بليل|بالليل|العصر|المغرب|pm)/.test(period) && hour < 12) {
        hour += 12;
      } else if (/(الصبح|صباح|الفجر|am)/.test(period) && hour === 12) {
        hour = 0;
      }
      if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
        target.setHours(hour, minute, 0, 0);
        if (target.getTime() <= now.getTime()) {
          target.setDate(target.getDate() + 1);
        }
        foundTime = true;
      }
    }
  }

  if (/بكره|غدا|غداً|tomorrow/i.test(clean)) {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    target.setFullYear(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate());
  }

  if (!foundTime) {
    target.setHours(now.getHours() + 1, 0, 0, 0);
  }

  const repeatRule: 'once' | 'daily' | 'weekly' = /كل يوم|يوميا|يومياً|daily/i.test(clean)
    ? 'daily'
    : /كل اسبوع|اسبوعيا|أسبوعياً|weekly/i.test(clean)
    ? 'weekly'
    : 'once';

  let title = clean
    .replace(/^(يا\s*زيكو\s*)?(اعمل|اضبط|ظبط|حط|سجل|عايز)\s*(لي\s*)?(منبه|تذكير)\s*/i, '')
    .trim();
  if (!title || title.length < 3) title = 'منبه مذاكرة من زيكو';

  return {
    isAlarmIntent: true,
    title: title.slice(0, 80),
    triggerAtIso: target.toISOString(),
    repeatRule,
  };
}

export async function parseNaturalLanguageAlarm(text: string): Promise<{
  isAlarmIntent: boolean;
  title: string;
  triggerAtIso: string;
  repeatRule: 'once' | 'daily' | 'weekly';
}> {
  const quick = fallbackParseArabicAlarm(text);
  if (!quick.isAlarmIntent) return quick;

  try {
    if (!process.env.GEMINI_API_KEY) return quick;
    const ai = getAIClient();
    const nowIso = new Date().toISOString();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Current local/server ISO timestamp: ${nowIso}.
Analyze this Egyptian Arabic student message and extract alarm details if they are asking to set an alarm, reminder, or exam alert:
Message: "${text}"`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isAlarmIntent: { type: Type.BOOLEAN },
            title: { type: Type.STRING },
            triggerAtIso: { type: Type.STRING },
            repeatRule: { type: Type.STRING },
          },
          required: ['isAlarmIntent', 'title', 'triggerAtIso', 'repeatRule'],
        },
      },
    });
    const parsed = JSON.parse((response.text ?? '{}').trim());
    const d = new Date(parsed.triggerAtIso);
    const validIso = !Number.isNaN(d.getTime()) ? d.toISOString() : quick.triggerAtIso;
    const rep = parsed.repeatRule === 'daily' || parsed.repeatRule === 'weekly' ? parsed.repeatRule : 'once';
    return {
      isAlarmIntent: Boolean(parsed.isAlarmIntent ?? quick.isAlarmIntent),
      title: String(parsed.title || quick.title).slice(0, 80),
      triggerAtIso: validIso,
      repeatRule: rep,
    };
  } catch {
    return quick;
  }
}

export async function gradeHandwrittenSolutionWithAI(params: {
  imageBase64?: string;
  mimeType?: string;
  solutionText?: string;
  subject: string;
  questionContext?: string;
  trackName: string;
  studyLanguage?: 'arabic' | 'english';
  showBilingual?: boolean;
}) {
  const ai = getAIClient();
  const langDir = buildLanguageMediumDirective(params.subject, params.studyLanguage, params.showBilingual ?? true);
  const parts: any[] = [];
  if (params.imageBase64) {
    parts.push({
      inlineData: {
        mimeType: params.mimeType || 'image/jpeg',
        data: params.imageBase64.replace(/^data:[^;]+;base64,/, ''),
      },
    });
  }
  parts.push({
    text: `${BACCALAUREATE_SYLLABUS_KNOWLEDGE}
${langDir}
أنت المصحح الآلي الرسمي VIP بالقلم الأحمر في منصة يلا نذاكر للصف الثاني بكالوريا المصرية 2026/2027 (${params.trackName}) لمادة (${params.subject}).
افحص حل الطالب (من الصورة المرفوعة و/أو النص) خطوة بخطوة كأنك مصحح وزارة التربية والتعليم، وقدّم:
1. الدرجة المستحقة من 20 (totalScore, maxScore=20).
2. weakLessonTag: اسم الدرس أو المهارة الضعيفة التي أخطأ فيها.
3. overallAdvice: نصيحة واضحة لتجنب خصم الدرجات في امتحان البكالوريا.
4. redPenAnnotations: مصفوفة تفصيلية لكل خطوة كتبها الطالب، توضح ما كتبه الطالب (studentText)، حالة الخطوة ('correct' | 'partial' | 'wrong')، الدرجات المخصومة (marksLost)، ملاحظة القلم الأحمر (redPenNote)، والتصحيح النموذجي (modelCorrection).
سياق السؤال: ${params.questionContext || 'استخرج السؤال وحل الطالب من الصورة بدقة.'}
نص الحل الإضافي: ${params.solutionText || ''}`,
  });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: { parts },
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          totalScore: { type: Type.NUMBER },
          maxScore: { type: Type.NUMBER },
          weakLessonTag: { type: Type.STRING },
          overallAdvice: { type: Type.STRING },
          redPenAnnotations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                stepNumber: { type: Type.INTEGER },
                studentText: { type: Type.STRING },
                status: { type: Type.STRING },
                marksLost: { type: Type.NUMBER },
                redPenNote: { type: Type.STRING },
                modelCorrection: { type: Type.STRING },
              },
              required: ['stepNumber', 'studentText', 'status', 'marksLost', 'redPenNote', 'modelCorrection'],
            },
          },
        },
        required: ['totalScore', 'maxScore', 'weakLessonTag', 'overallAdvice', 'redPenAnnotations'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  return {
    subject: params.subject,
    totalScore: Number(parsed.totalScore ?? 15),
    maxScore: Number(parsed.maxScore ?? 20),
    weakLessonTag: String(parsed.weakLessonTag || params.subject),
    overallAdvice: String(parsed.overallAdvice || 'انتبه لخطوات التحويل والوحدات في نهاية المسألة.'),
    redPenAnnotations: Array.isArray(parsed.redPenAnnotations) ? parsed.redPenAnnotations : [],
  };
}

export async function generateTwinQuestionsWithAI(params: {
  mistakes: Array<{ subject: string; lesson_name: string; question_text: string }>;
  trackName: string;
  studyLanguage?: 'arabic' | 'english';
  showBilingual?: boolean;
}) {
  const ai = getAIClient();
  const sampleSubjects = Array.from(new Set(params.mistakes.map((m) => m.subject)));
  const subjectHints = sampleSubjects
    .map((s) => buildLanguageMediumDirective(s, params.studyLanguage, params.showBilingual ?? true))
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `${BACCALAUREATE_SYLLABUS_KNOWLEDGE}
${subjectHints}
أنت مصمم "امتحانك الشخصي" بالذكاء الاصطناعي لطالب الثاني بكالوريا (${params.trackName}).
الطالب أخطأ سابقاً في الأسئلة التالية:
${params.mistakes.map((m, i) => `${i + 1}. [${m.subject} - ${m.lesson_name}]: ${m.question_text}`).join('\n')}

أنشئ أسئلة "توأم" (Twin Questions) تختبر نفس القاعدة/المفهوم/القانون بأرقام وصياغة جديدة تماماً (بحد أقصى ${Math.min(5, params.mistakes.length)} أسئلة) مع 4 اختيارات ورقم الإجابة الصحيحة وشرح الدليل.
ممنوع منعاً باتاً ترجمة التاريخ أو العربي إلى الإنجليزية.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            subject: { type: Type.STRING },
            lesson_name: { type: Type.STRING },
            question_text: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correct_index: { type: Type.INTEGER },
            explanation: { type: Type.STRING },
          },
          required: ['subject', 'lesson_name', 'question_text', 'options', 'correct_index', 'explanation'],
        },
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '[]').trim());
  return Array.isArray(parsed) ? parsed : [];
}

export async function generateLanguageDrillWithAI(params: {
  mode: 'arabic' | 'foreign';
  languageName: string;
  category: string;
  trackName: string;
}) {
  const ai = getAIClient();
  const isAr = params.mode === 'arabic';
  const prompt = isAr
    ? `أنت كبير خبراء اللغة العربية للصف الثاني بكالوريا المصرية 2026/2027 (${params.trackName}).
أنشئ حزمة تدريب مركزة في فرع (${params.category}) باللغة العربية الفصحى 100%:
1. ruleSummary: ملخص مكثف لأهم تريكات وقاعدة (${params.category}) في الامتحان.
2. flashcards: 3 بطاقات ذكية (front, back, hint).
3. questions: 4 أسئلة اختيار من متعدد بمستوى تانية بكالوريا في (${params.category}) مع 4 اختيارات ورقم الإجابة الصحيحة والتعليل.`
    : `You are an expert 2nd Baccalaureate ${params.languageName} tutor (Egypt 2026/2027 Curriculum).
Create a focused training pack in (${params.category}) for ${params.languageName}:
1. ruleSummary: concise high-yield rule breakdown (in ${params.languageName} with brief clear Arabic tips where helpful).
2. flashcards: 3 flashcards (front, back, hint).
3. questions: 4 exam-level multiple-choice questions in ${params.languageName} (${params.category}) with 4 options, correctIndex, and clear explanation.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `${BACCALAUREATE_SYLLABUS_KNOWLEDGE}\n${prompt}`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          ruleSummary: { type: Type.STRING },
          flashcards: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                front: { type: Type.STRING },
                back: { type: Type.STRING },
                hint: { type: Type.STRING },
              },
              required: ['front', 'back', 'hint'],
            },
          },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
              },
              required: ['question', 'options', 'correctIndex', 'explanation'],
            },
          },
        },
        required: ['ruleSummary', 'flashcards', 'questions'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  return {
    mode: params.mode,
    languageName: params.languageName,
    category: params.category,
    ruleSummary: String(parsed.ruleSummary || ''),
    flashcards: Array.isArray(parsed.flashcards) ? parsed.flashcards : [],
    questions: Array.isArray(parsed.questions) ? parsed.questions : [],
  };
}

export async function correctLanguageWritingWithAI(params: {
  languageName: string;
  studentWriting: string;
  promptTopic?: string;
}) {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `أنت مصحح لغوي وأكاديمي متخصص في (${params.languageName}) لمنهج الثاني بكالوريا.
الموضوع المطلوب: ${params.promptTopic || 'فقرة تعبيرية / مقال أكاديمي'}
كتابة الطالب:
"""
${params.studentWriting}
"""
صحح الأخطاء النحوية والإملائية والأسلوبية بدقة، واعطِ تقييماً من 10 مع النسخة المحسنة النموذجية.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          scoreOutOf10: { type: Type.NUMBER },
          errorsList: { type: Type.ARRAY, items: { type: Type.STRING } },
          improvedVersion: { type: Type.STRING },
          advice: { type: Type.STRING },
        },
        required: ['scoreOutOf10', 'errorsList', 'improvedVersion', 'advice'],
      },
    },
  });
  return JSON.parse((response.text ?? '{}').trim());
}

export async function transformLessonOrOcrWithAI(params: {
  sourceText: string;
  subject: string;
  trackName: string;
  creativeFormat?: 'story' | 'song' | 'dialogue';
  imageBase64?: string;
  mimeType?: string;
}) {
  const ai = getAIClient();
  const parts: any[] = [];
  if (params.imageBase64) {
    parts.push({
      inlineData: {
        mimeType: params.mimeType || 'image/jpeg',
        data: params.imageBase64.replace(/^data:[^;]+;base64,/, ''),
      },
    });
  }
  const formatLabel =
    params.creativeFormat === 'song'
      ? 'أغنية/قافية تعليمية شبابية باللهجة المصرية'
      : params.creativeFormat === 'dialogue'
      ? 'حوار درامي شيّق بين طالب ومدرس'
      : 'قصة قصيرة مشوّقة باللهجة المصرية';

  parts.push({
    text: `${BACCALAUREATE_SYLLABUS_KNOWLEDGE}
أنت أستوديو الذكاء الاصطناعي لمنصة StudyHub للصف الثاني بكالوريا (${params.trackName}) في مادة (${params.subject}).
قم بتحليل النص و/أو الصورة المرفوعة بدقة (بما في ذلك استخراج خط اليد أو الملاحظات المصورة OCR)، ثم حوّل الدرس إلى حزمة مذاكرة متكاملة بصيغة JSON:
1. extractedText: النص المستخرج بالكامل بدقة (من الصورة أو النص المدخل).
2. summaryPoints: 6 نقاط تلخيصية مركزة وشاملة للقوانين والمفاهيم.
3. mindmapTree: خريطة ذهنية نصية منظمة (Tree Hierarchy بالأسهم والفروع).
4. creativePiece: ${formatLabel} تشرح فكرة الدرس بشكل عبقري لا يُنسى.
5. easyQuestions: 5 أسئلة اختيار من متعدد بمستوى سهل/تأسيسي (4 اختيارات، correctIndex، explanation).
6. hardQuestions: 5 أسئلة اختيار من متعدد بمستوى صعب/متفوقين (4 اختيارات، correctIndex، explanation).
7. flashcards: 6 بطاقات استذكار (front, back, hint).

النص المدخل من الطالب:
${params.sourceText || 'اقرأ الصورة/الورقة المكتوبة بخط اليد وحوّلها بالكامل لحزمة المذاكرة.'}`,
  });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: { parts },
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          extractedText: { type: Type.STRING },
          summaryPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
          mindmapTree: { type: Type.STRING },
          creativePiece: { type: Type.STRING },
          easyQuestions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
              },
              required: ['question', 'options', 'correctIndex', 'explanation'],
            },
          },
          hardQuestions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
              },
              required: ['question', 'options', 'correctIndex', 'explanation'],
            },
          },
          flashcards: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                front: { type: Type.STRING },
                back: { type: Type.STRING },
                hint: { type: Type.STRING },
              },
              required: ['front', 'back', 'hint'],
            },
          },
        },
        required: [
          'extractedText',
          'summaryPoints',
          'mindmapTree',
          'creativePiece',
          'easyQuestions',
          'hardQuestions',
          'flashcards',
        ],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  return {
    extractedText: String(parsed.extractedText || params.sourceText || ''),
    summaryPoints: Array.isArray(parsed.summaryPoints) ? parsed.summaryPoints : [],
    mindmapTree: String(parsed.mindmapTree || ''),
    creativePiece: String(parsed.creativePiece || ''),
    easyQuestions: Array.isArray(parsed.easyQuestions) ? parsed.easyQuestions : [],
    hardQuestions: Array.isArray(parsed.hardQuestions) ? parsed.hardQuestions : [],
    flashcards: Array.isArray(parsed.flashcards) ? parsed.flashcards : [],
  };
}
