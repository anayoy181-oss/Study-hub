import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { db } from './db.ts';

interface QuestionTemplateSeed {
  track_id: 'medicine' | 'engineering' | 'business' | 'literature' | 'general';
  subject_id: string;
  unit_name: string;
  difficulty_level: 'فهم' | 'تطبيق' | 'تحليل ومستويات عليا';
  exam_year_tag: string;
  law_used: string;
  build: (variantIdx: number) => {
    question_text: string;
    options: string[];
    correct_option: number;
    detailed_model_answer: string;
  };
}

const TEMPLATES: QuestionTemplateSeed[] = [
  // 1. Physics (Medicine & Engineering)
  {
    track_id: 'medicine',
    subject_id: 'الفيزياء - Physics',
    unit_name: 'الكهرباء والمكثفات (RC)',
    difficulty_level: 'تطبيق',
    exam_year_tag: 'البكالوريا المصرية - كراسة المفاهيم',
    law_used: 'τ = R · C  |  uC(τ) = 0.63 · E',
    build: (v) => {
      const rKohm = 2 + (v % 12); // kΩ
      const cUf = 5 + ((v * 3) % 20); // µF
      const tauMs = rKohm * cUf;
      return {
        question_text: `في دائرة شحن مكثف (RC)، إذا كانت المقاومة $R = ${rKohm}\\,\\text{k}\\Omega$ وسعة المكثف $C = ${cUf}\\,\\mu\\text{F}$، فما قيمة ثابت الزمن $\\tau$ اللازم لوصول شحنة المكثف إلى $63\\%$ من قيمتها العظمى؟`,
        options: [
          `${tauMs}\\,\\text{ms}`,
          `${(tauMs / 2).toFixed(1)}\\,\\text{ms}`,
          `${tauMs * 2}\\,\\text{ms}`,
          `${(rKohm + cUf).toFixed(1)}\\,\\text{ms}`,
        ],
        correct_option: 0,
        detailed_model_answer: `بتطبيق قانون ثابت الزمن لثنائي القطب RC:\n$$\\tau = R \\cdot C = (${rKohm} \\times 10^3\\,\\Omega) \\times (${cUf} \\times 10^{-6}\\,\\text{F}) = ${tauMs} \\times 10^{-3}\\,\\text{s} = ${tauMs}\\,\\text{ms}$$\nوعند $t = \\tau$ يبلغ التوتر بين لوحي المكثف $63\\%$ من القوة الدافعة للمولد $E$.`,
      };
    },
  },
  {
    track_id: 'medicine',
    subject_id: 'الفيزياء - Physics',
    unit_name: 'الموجات الميكانيكية والضوء',
    difficulty_level: 'فهم',
    exam_year_tag: 'نموذج استرشادي الوزارة',
    law_used: 'v = λ · f',
    build: (v) => {
      const freq = 100 + (v % 15) * 50;
      const lambda = Number((0.4 + (v % 7) * 0.2).toFixed(1));
      const speed = Math.round(freq * lambda);
      return {
        question_text: `تنتشر موجة ميكانيكية بتردد $f = ${freq}\\,\\text{Hz}$ وطول موجي $\\lambda = ${lambda}\\,\\text{m}$. احسب سرعة انتشار هذه الموجة في الوسط.`,
        options: [
          `${speed}\\,\\text{m/s}`,
          `${Math.round(freq / lambda)}\\,\\text{m/s}`,
          `${speed + 40}\\,\\text{m/s}`,
          `${Math.round(speed / 2)}\\,\\text{m/s}`,
        ],
        correct_option: 0,
        detailed_model_answer: `من العلاقة الأساسية لانتشار الموجات:\n$$v = \\lambda \\cdot f = ${lambda} \\times ${freq} = ${speed}\\,\\text{m/s}$$\nتذكر أن سرعة الموجة تعتمد على نوع الوسط المادي، بينما يظل التردد ثابتاً عند انتقالها.`,
      };
    },
  },
  {
    track_id: 'engineering',
    subject_id: 'الفيزياء - Physics',
    unit_name: 'الميكانيكا وقوانين نيوتن',
    difficulty_level: 'تحليل ومستويات عليا',
    exam_year_tag: 'مستويات عليا - بكالوريا',
    law_used: 'ΣF = m · a',
    build: (v) => {
      const m = 4 + (v % 8);
      const force = (6 + (v % 10)) * m;
      const acc = Math.round(force / m);
      return {
        question_text: `أثرت قوة محصلة أفقية مقدارها $F = ${force}\\,\\text{N}$ على جسم كتلته $m = ${m}\\,\\text{kg}$ موضوع على سطح أملس. ما قيمة تسارع الجسم $a$؟`,
        options: [
          `${acc}\\,\\text{m/s}^2`,
          `${acc + 3}\\,\\text{m/s}^2`,
          `${m}\\,\\text{m/s}^2`,
          `${(acc / 2).toFixed(1)}\\,\\text{m/s}^2`,
        ],
        correct_option: 0,
        detailed_model_answer: `بتطبيق القانون الثاني لنيوتن:\n$$a = \\frac{\\Sigma F}{m} = \\frac{${force}}{${m}} = ${acc}\\,\\text{m/s}^2$$\nوبما أن السطح أملس فإن قوة الاحتكاك تساوي صفراً.`,
      };
    },
  },

  // 2. Chemistry (Engineering & Medicine)
  {
    track_id: 'engineering',
    subject_id: 'الكيمياء - Chemistry',
    unit_name: 'الاتزان الكيميائي والمعايرة الحمضية',
    difficulty_level: 'تطبيق',
    exam_year_tag: 'البكالوريا المصرية 2025',
    law_used: 'Ca · Va = Cb · VbE',
    build: (v) => {
      const ca = Number((0.1 * (1 + (v % 5))).toFixed(2));
      const va = 20 + (v % 4) * 5;
      const vb = 10 + (v % 3) * 10;
      const cb = Number(((ca * va) / vb).toFixed(3));
      return {
        question_text: `في تجربة معايرة حمض أحادي البروتون تركيزه $C_a = ${ca}\\,\\text{mol/L}$ وحجمه $V_a = ${va}\\,\\text{mL}$ باستخدام هيدروكسيد الصوديوم، استُهلك حجم $V_{bE} = ${vb}\\,\\text{mL}$ عند نقطة التكافؤ. ما تركيز القاعدة $C_b$؟`,
        options: [
          `${cb}\\,\\text{mol/L}`,
          `${(cb * 2).toFixed(3)}\\,\\text{mol/L}`,
          `${(cb / 2).toFixed(3)}\\,\\text{mol/L}`,
          `${(ca + 0.1).toFixed(2)}\\,\\text{mol/L}`,
        ],
        correct_option: 0,
        detailed_model_answer: `بما أن التفاعل بنسبة مولية $1:1$ بين الحمض والقاعدة:\n$$C_a \\cdot V_a = C_b \\cdot V_{bE} \\implies C_b = \\frac{${ca} \\times ${va}}{${vb}} = ${cb}\\,\\text{mol/L}$$`,
      };
    },
  },
  {
    track_id: 'medicine',
    subject_id: 'الكيمياء - Chemistry',
    unit_name: 'الكيمياء العضوية والأسترة',
    difficulty_level: 'فهم',
    exam_year_tag: 'كراسة المفاهيم الرسمية',
    law_used: 'R-COOH + R\'-OH ⇌ R-COOR\' + H2O',
    build: (v) => {
      const cases = [
        { acid: 'حمض الإيثانويك (الأسيتيك)', alc: 'الإيثانول', ester: 'إيثانوات الإيثيل' },
        { acid: 'حمض الميثانويك', alc: 'الميثانول', ester: 'ميثانوات الميثيل' },
        { acid: 'حمض البروبانويك', alc: 'الإيثانول', ester: 'بروبانوات الإيثيل' },
      ];
      const item = cases[v % cases.length];
      return {
        question_text: `عند تسخين ${item.acid} مع ${item.alc} في وجود قطرات من حمض الكبريتيك المركز (حالة رقم ${v + 1})، ما الإستر الناتج عن التفاعل؟`,
        options: [item.ester, 'أسيتات الصوديوم', 'إيثر ثنائي الإيثيل', 'بنزوات الميثيل'],
        correct_option: 0,
        detailed_model_answer: `تفاعل الأسترة هو تفاعل بطيء وعكوس ومحدود بين الحمض الكربوكسيلي والكحول:\n$$\\text{Acid} + \\text{Alcohol} \\rightleftharpoons \\text{Ester} + \\text{H}_2\\text{O}$$\nينفصل $-\\text{OH}$ من الحمض و $-\\text{H}$ من الكحول ليتكون **${item.ester}** والماء، ويعمل حمض الكبريتيك كعامل حفاز وممتص للماء.`,
      };
    },
  },

  // 3. Programming & CS (Engineering)
  {
    track_id: 'engineering',
    subject_id: 'البرمجة - Programming',
    unit_name: 'الخوارزميات وتحليل التعقيد Big-O',
    difficulty_level: 'تحليل ومستويات عليا',
    exam_year_tag: 'مسار الهندسة وعلوم الحاسب',
    law_used: 'Binary Search Time Complexity = O(log₂ n)',
    build: (v) => {
      const pow = 6 + (v % 10); // 2^6=64 .. 2^15=32768
      const n = Math.pow(2, pow);
      return {
        question_text: `لديك مصفوفة مرتبة تحتوي على $N = ${n.toLocaleString('en-US')}$ عنصر. ما أقصى عدد من المقارنات تحتاجه خوارزمية البحث الثنائي (Binary Search) للعثور على عنصر أو التأكد من عدم وجوده؟`,
        options: [`${pow} مقارنة`, `${n} مقارنة`, `${pow * 2} مقارنة`, `${Math.round(Math.sqrt(n))} مقارنة`],
        correct_option: 0,
        detailed_model_answer: `في خوارزمية البحث الثنائي ينقسم مجال البحث إلى النصف في كل خطوة:\n$$\\frac{N}{2^k} = 1 \\implies k = \\log_2(${n}) = ${pow}$$\nبالمقارنة مع البحث الخطي الذي قد يحتاج حتى $${n}$ خطوة!`,
      };
    },
  },
  {
    track_id: 'engineering',
    subject_id: 'البرمجة - Programming',
    unit_name: 'هياكل البيانات (Stack & Queue)',
    difficulty_level: 'فهم',
    exam_year_tag: 'نموذج علوم الحاسب',
    law_used: 'Stack: LIFO | Queue: FIFO',
    build: (v) => {
      const a = 10 + (v % 15);
      const b = a + 5;
      const c = b + 5;
      return {
        question_text: `تم إدخال العناصر (${a}, ${b}, ${c}) بالترتيب إلى مكدس فارغ (Stack) عبر العملية \`push\`، ثم تم تنفيذ \`pop()\` مرة واحدة. ما القيمة التي سيتم إرجاعها؟`,
        options: [`${c}`, `${a}`, `${b}`, 'Null'],
        correct_option: 0,
        detailed_model_answer: `المكدس (Stack) يعمل بمبدأ **LIFO (Last-In, First-Out)**، أي أن آخر عنصر تم إدخاله (${c}) هو أول عنصر يخرج عند استدعاء \`pop()\`.`,
      };
    },
  },

  // 4. Math / Calculus (Medicine & Engineering)
  {
    track_id: 'medicine',
    subject_id: 'الرياضيات - Math',
    unit_name: 'التفاضل والدوال الأسية واللوغاريتمية',
    difficulty_level: 'تطبيق',
    exam_year_tag: 'بنك التفاضل والتكامل',
    law_used: "(ln(ax + b))' = a / (ax + b)",
    build: (v) => {
      const a = 2 + (v % 9);
      const b = 1 + (v % 7);
      return {
        question_text: `ما المشتقة الأولى $f'(x)$ للدالة اللوغاريتمية $f(x) = \\ln(${a}x + ${b})$ على مجال تعريفها؟`,
        options: [
          `\\frac{${a}}{${a}x + ${b}}`,
          `\\frac{1}{${a}x + ${b}}`,
          `${a}\\ln(${a}x + ${b})`,
          `\\frac{${b}}{${a}x + ${b}}`,
        ],
        correct_option: 0,
        detailed_model_answer: `بتطبيق قاعدة اشتقاق الدالة اللوغاريتمية المركبة $(\\ln u)' = \\frac{u'}{u}$ حيث $u(x) = ${a}x + ${b}$ ومشتقتها $u'(x) = ${a}$:\n$$f'(x) = \\frac{${a}}{${a}x + ${b}}$$`,
      };
    },
  },
  {
    track_id: 'engineering',
    subject_id: 'الرياضيات - Math',
    unit_name: 'الاحتمالات الشرطية والتكامل',
    difficulty_level: 'تحليل ومستويات عليا',
    exam_year_tag: 'مستويات عليا الوزارة',
    law_used: 'P_A(B) = P(A ∩ B) / P(A)',
    build: (v) => {
      const pA = Number((0.4 + (v % 4) * 0.1).toFixed(2));
      const pInter = Number((pA * (0.25 + (v % 3) * 0.2)).toFixed(3));
      const cond = Number((pInter / pA).toFixed(2));
      return {
        question_text: `ليكن $A$ و $B$ حدثين في تجربة عشوائية بحيث $P(A) = ${pA}$ و $P(A \\cap B) = ${pInter}$. ما قيمة الاحتمال الشرطي $P(B \\mid A)$؟`,
        options: [`${cond}`, `${(cond / 2).toFixed(2)}`, `${Math.min(0.99, cond + 0.25).toFixed(2)}`, `${pInter}`],
        correct_option: 0,
        detailed_model_answer: `من تعريف الاحتمال الشرطي:\n$$P(B \\mid A) = \\frac{P(A \\cap B)}{P(A)} = \\frac{${pInter}}{${pA}} = ${cond}$$`,
      };
    },
  },

  // 5. Biology (Medicine & Life Sciences)
  {
    track_id: 'medicine',
    subject_id: 'الأحياء - Biology',
    unit_name: 'البيولوجيا الجزيئية وتخليق البروتين',
    difficulty_level: 'فهم',
    exam_year_tag: 'مسار الطب وعلوم الحياة',
    law_used: 'مبدأ تكامل القواعد: A=U (في RNA), G≡C',
    build: (v) => {
      const sequences = [
        { dna: 'TAC-GGC-ATA', mrna: 'AUG-CCG-UAU' },
        { dna: 'TAC-AAG-CTT', mrna: 'AUG-UUC-GAA' },
        { dna: 'TAC-TCA-GGG', mrna: 'AUG-AGU-CCC' },
        { dna: 'TAC-CAT-GGA', mrna: 'AUG-GUA-CCU' },
      ];
      const seq = sequences[v % sequences.length];
      return {
        question_text: `إذا كان تتابع النيوكليوتيدات على شريط DNA القالب هو \`${seq.dna}\` (نموذج #${v + 1})، فما تتابع شريط mRNA المنسوخ منه؟`,
        options: [seq.mrna, seq.mrna.replace(/U/g, 'T'), seq.dna, 'UAG-CCG-AUG'],
        correct_option: 0,
        detailed_model_answer: `أثناء عملية النسخ، يرتبط الأدينين (A) باليوراسيل (U) في RNA بدل الثايمين (T)، والثايمين (T) بالأدينين (A)، والجوانين (G) بالسيتوزين (C):\n\`${seq.dna}\` $\\longrightarrow$ \`${seq.mrna}\` ويبدأ بكودون البدء \`AUG\`.`,
      };
    },
  },

  // 6. Business: Economics & Statistics
  {
    track_id: 'business',
    subject_id: 'الاقتصاد - Economics',
    unit_name: 'المرونة السعرية وتوازن السوق',
    difficulty_level: 'تطبيق',
    exam_year_tag: 'مسار الأعمال والاقتصاد',
    law_used: 'Ed = (%ΔQ) / (%ΔP)',
    build: (v) => {
      const pctP = 5 + (v % 4) * 5;
      const pctQ = (2 + (v % 3)) * pctP;
      const ed = Number((pctQ / pctP).toFixed(1));
      return {
        question_text: `إذا ارتفع سعر سلعة بنسبة $${pctP}\\%$ فانخفضت الكمية المطلوبة منها بنسبة $${pctQ}\\%$. ما معامل المرونة السعرية للطلب $|E_d|$ وما نوع الطلب؟`,
        options: [
          `${ed} — طلب مرن`,
          `${ed} — طلب غير مرن`,
          `${(pctP / pctQ).toFixed(2)} — طلب عديم المرونة`,
          '1.0 — طلب متكافئ المرونة',
        ],
        correct_option: 0,
        detailed_model_answer: `نحسب القيمة المطلقة لمعامل المرونة السعرية:\n$$|E_d| = \\frac{\\%\\Delta Q}{\\%\\Delta P} = \\frac{${pctQ}\\%}{${pctP}\\%} = ${ed}$$\nوبما أن $|E_d| > 1$ فإن الطلب **مرن سعرياً** لأن نسبة تغير الكمية أكبر من نسبة تغير السعر.`,
      };
    },
  },
  {
    track_id: 'business',
    subject_id: 'الإحصاء - Statistics',
    unit_name: 'معامل الارتباط والتوقع الرياضي',
    difficulty_level: 'تطبيق',
    exam_year_tag: 'بنك الإحصاء - مسار الأعمال',
    law_used: 'Σ P(X = x_i) = 1  |  E(X) = Σ x_i · P(x_i)',
    build: (v) => {
      const p1 = 0.2 + (v % 3) * 0.1;
      const p2 = 0.35;
      const k = Number((1 - (p1 + p2)).toFixed(2));
      return {
        question_text: `في جدول توزيع احتمالي لمتغير عشوائي متقطع $X$، إذا كانت احتمالات القيم الثلاثة هي: $P(1)=${p1.toFixed(1)},\\; P(2)=${p2},\\; P(3)=k$. ما قيمة الثابت $k$؟`,
        options: [`${k}`, `${(k + 0.15).toFixed(2)}`, `${Math.max(0.05, k - 0.1).toFixed(2)}`, '1.00'],
        correct_option: 0,
        detailed_model_answer: `من شروط دالة التوزيع الاحتمالي أن مجموع الاحتمالات يساوي $1$ دائماً:\n$$${p1.toFixed(1)} + ${p2} + k = 1 \\implies k = 1 - ${(p1 + p2).toFixed(2)} = ${k}$$`,
      };
    },
  },

  // 7. Arabic, English, History, Psychology (All Tracks & Arts)
  {
    track_id: 'general',
    subject_id: 'العربي - Arabic',
    unit_name: 'النحو والبلاغة والمدارس الأدبية',
    difficulty_level: 'فهم',
    exam_year_tag: 'الثوابت النحوية - الوزارة',
    law_used: 'علامات الإعراب الفرعية والأدب الحديث',
    build: (v) => {
      const bank = [
        {
          q: `اختر الإعراب الصحيح لكلمة "المتفوقين" في جملة: (كرمت المدرسة المتفوقين من طلاب البكالوريا) — نموذج #${v + 1}:`,
          opts: ['مفعول به منصوب وعلامة نصبه الياء لأنه جمع مذكر سالم', 'فاعل مرفوع بالواو', 'مضاف إليه مجرور بالكسرة', 'مبتدأ مؤخر مرفوع بالألف'],
          exp: 'وقع الفعل "كرمت" من الفاعل "المدرسة" على "المتفوقين"، وجمع المذكر السالم يُنصب بالياء.',
        },
        {
          q: `ما السمة الفنية الأبرز التي تميزت بها مدرسة أبولو والديوان في الشعر العربي الحديث؟ (تطبيق #${v + 1})`,
          opts: ['الوحدة العضوية والاتجاه إلى الذات والطبيعة', 'تقليد القدماء في البدء بالغزل وبكاء الأطلال', 'الاعتماد الكامل على شعر التفعيلة الخالي من القافية', 'الالتزام بقافية موحدة في كل قصائد الديوان'],
          exp: 'المدارس الرومانسية (الديوان وأبولو والمهاجر) جعلت القصيدة كائناً حياً ذا وحدة عضوية وتجربة ذاتية.',
        },
      ];
      const chosen = bank[v % bank.length];
      return {
        question_text: chosen.q,
        options: chosen.opts,
        correct_option: 0,
        detailed_model_answer: chosen.exp,
      };
    },
  },
  {
    track_id: 'general',
    subject_id: 'الانجليزي - English',
    unit_name: 'Grammar, Connectors & Academic Writing',
    difficulty_level: 'تطبيق',
    exam_year_tag: 'English Curriculum Standard',
    law_used: 'Although + Clause | Despite + Noun/V-ing',
    build: (v) => {
      const items = [
        {
          q: `Choose the grammatically correct sentence (Practice #${v + 1}):`,
          opts: [
            'Despite the heavy rain, the students arrived on time.',
            'Although the heavy rain, the students arrived on time.',
            'Despite it rained heavily, the students arrived on time.',
            'In spite it was raining, the students arrived on time.',
          ],
          exp: '`Despite` and `In spite of` are followed by a noun phrase (`the heavy rain`) or gerund (`V-ing`), whereas `Although` requires a full subject + verb clause.',
        },
        {
          q: `Convert to Reported Speech: Omar said, "I will finish the Physics revision tomorrow." (Item #${v + 1})`,
          opts: [
            'Omar said that he would finish the Physics revision the next day.',
            'Omar said that he will finish the Physics revision tomorrow.',
            'Omar told that he would finished the Physics revision yesterday.',
            'Omar said he finishes the Physics revision next day.',
          ],
          exp: 'When the reporting verb is in the past (`said`), `will` backshifts to `would`, `I` shifts to `he`, and `tomorrow` shifts to `the next day`.',
        },
      ];
      const it = items[v % items.length];
      return {
        question_text: it.q,
        options: it.opts,
        correct_option: 0,
        detailed_model_answer: it.exp,
      };
    },
  },
  {
    track_id: 'general',
    subject_id: 'التاريخ - History',
    unit_name: 'التاريخ الحديث وتحليل الوثائق',
    difficulty_level: 'فهم',
    exam_year_tag: 'المنهج الرسمي - التاريخ',
    law_used: 'منهجية تحليل الوثيقة التاريخية',
    build: (v) => {
      const qs = [
        {
          q: `ما السبب الرئيسي لانطلاق الثورة الصناعية الأولى من بريطانيا في القرن الثامن عشر؟ (سؤال #${v + 1})`,
          opts: [
            'وفرة الفحم والحديد والاستقرار السياسي والأسطول التجاري الواسع',
            'اكتشاف النفط في بحر الشمال عام 1750',
            'حرب الاستقلال الفرنسية وتراجع التجارة البحرية',
            'اعتماد بريطانيا على الطاقة النووية المبكرة',
          ],
          exp: 'اجتمعت في بريطانيا مقومات رأس المال، وفرة مناجم الفحم والحديد، اختراع الآلة البخارية لجيمس واط، واتساع الأسواق البحرية.',
        },
        {
          q: `عند البدء بتحليل وثيقة تاريخية وفق نموذج التصحيح الرسمي للبكالوريا، ما الخطوة الأولى الإلزامية؟ (سؤال #${v + 1})`,
          opts: [
            'تحديد الإطار العام للوثيقة (نوعها، مصدرها، وتحديد الزمان والمكان)',
            'الانتقال مباشرة لكتابة رأي الطالب الشخصي',
            'حفظ نص الوثيقة حرفياً بدون تحليل',
            'إهمال تاريخ صدور الوثيقة والاكتفاء بالعنوان',
          ],
          exp: 'التعريف المنهجي بالوثيقة (التاطير التاريخي + نوع ومصدر الوثيقة) هو مفتاح الفهم والدرجة الأولى في سلم التصحيح.',
        },
      ];
      const cur = qs[v % qs.length];
      return {
        question_text: cur.q,
        options: cur.opts,
        correct_option: 0,
        detailed_model_answer: cur.exp,
      };
    },
  },
  {
    track_id: 'literature',
    subject_id: 'علم النفس - Psychology',
    unit_name: 'نظريات التعلم والذاكرة والذكاءات',
    difficulty_level: 'فهم',
    exam_year_tag: 'مسار الآداب والفنون',
    law_used: 'نظريات التعلم المعرفية والسلوكية',
    build: (v) => {
      const qs = [
        {
          q: `ما التسلسل العلمي الصحيح لمراحل معالجة المعلومات في الذاكرة عند الإنسان؟ (تطبيق #${v + 1})`,
          opts: ['الانتباه ← الترميز ← التخزين ← الاسترجاع', 'التخزين ← الانتباه ← الاسترجاع ← الترميز', 'الاسترجاع ← الترميز ← النسيان ← الانتباه', 'الترميز ← التخزين ← الانتباه فقط'],
          exp: 'تبدأ الذاكرة بالانتباه للمثير، ثم ترميزه وإعطائه معنى، ثم تخزينه في الذاكرة طويلة المدى، وأخيراً استرجاعه عند الامتحان.',
        },
        {
          q: `أي نظرية تعلم تؤكد أن الفهم المفاجئ للعلاقات الكلية داخل الموقف هو أساس التعلم الحقيقي؟ (سؤال #${v + 1})`,
          opts: ['نظرية التعلم بالفهم والاستبصار (الجشطالت - كوهلر)', 'نظرية الاشتراط الكلاسيكي (بافلوف)', 'نظرية المحاولة والخطأ الميكانيكية فقط', 'نظرية الإشراط الإجرائي'],
          exp: 'مدرسة الجشطالت (كوهلر وفرتهايمر) أوضحت أن الكل أكبر من مجموع أجزائه وأن الاستبصار يحدث نتيجة إدراك العلاقات.',
        },
      ];
      const cur = qs[v % qs.length];
      return {
        question_text: cur.q,
        options: cur.opts,
        correct_option: 0,
        detailed_model_answer: cur.exp,
      };
    },
  },
];

// Deterministic seeded shuffle of options so correct_option isn't always index 0
function rotateOptions(options: string[], correctIdx: number, shift: number) {
  const n = options.length;
  const s = shift % n;
  const rotated: string[] = [];
  let newCorrect = 0;
  for (let i = 0; i < n; i++) {
    const srcIdx = (i + s) % n;
    rotated.push(options[srcIdx]);
    if (srcIdx === correctIdx) newCorrect = i;
  }
  return { options: rotated, correctIndex: newCorrect };
}

export function seedQuestionBankIfNeeded(targetMinCount = 2040): number {
  const current = (db.prepare('SELECT COUNT(*) as c FROM question_bank').get() as { c: number }).c;
  if (current >= targetMinCount) return current;

  const insertStmt = db.prepare(`
    INSERT INTO question_bank (
      track_id, subject_id, unit_name, difficulty_level,
      question_text, options_json, correct_option, detailed_model_answer,
      law_used, exam_year_tag
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const needed = targetMinCount - current;
  const runTx = db.transaction(() => {
    for (let i = 0; i < needed; i++) {
      const tpl = TEMPLATES[i % TEMPLATES.length];
      const variant = Math.floor(i / TEMPLATES.length) + 1;
      const built = tpl.build(variant + i);
      const { options, correctIndex } = rotateOptions(built.options, built.correct_option, i);
      insertStmt.run(
        tpl.track_id,
        tpl.subject_id,
        tpl.unit_name,
        tpl.difficulty_level,
        built.question_text,
        JSON.stringify(options),
        correctIndex,
        built.detailed_model_answer,
        tpl.law_used,
        tpl.exam_year_tag
      );
    }
  });
  runTx();

  return (db.prepare('SELECT COUNT(*) as c FROM question_bank').get() as { c: number }).c;
}

export async function generateAndInsertAIQuestions(params: {
  trackId: string;
  subjectId: string;
  unitName: string;
  difficultyLevel: string;
  count: number;
}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('مفتاح GEMINI_API_KEY غير متاح للتوليد التلقائي بالذكاء الاصطناعي.');
  }
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const batchCount = Math.min(20, Math.max(1, params.count));
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `أنت رئيس لجنة وضع امتحانات البكالوريا المصرية.
أنشئ ${batchCount} سؤال اختيار من متعدد (4 اختيارات) متوافق مع معايير وزارة التربية والتعليم المصرية وكراسة المفاهيم:
- المسار: ${params.trackId}
- المادة: ${params.subjectId}
- الباب / الوحدة: ${params.unitName}
- مستوى الصعوبة: ${params.difficultyLevel}

تأكد من صحة كل قانون ومعادلة بنسبة 100% واكتب المعادلات بصيغة LaTeX واضحة ($...$ أو $$...$$) مع شرح نموذج إجابة وذكر القانون المستخدم.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question_text: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correct_option: { type: Type.INTEGER },
            detailed_model_answer: { type: Type.STRING },
            law_used: { type: Type.STRING },
          },
          required: ['question_text', 'options', 'correct_option', 'detailed_model_answer', 'law_used'],
        },
      },
    },
  });

  const items = JSON.parse((response.text ?? '[]').trim()) as Array<{
    question_text: string;
    options: string[];
    correct_option: number;
    detailed_model_answer: string;
    law_used: string;
  }>;

  const insertStmt = db.prepare(`
    INSERT INTO question_bank (
      track_id, subject_id, unit_name, difficulty_level,
      question_text, options_json, correct_option, detailed_model_answer,
      law_used, exam_year_tag
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertedIds: number[] = [];
  for (const q of items) {
    if (!q.question_text || !Array.isArray(q.options) || q.options.length < 2) continue;
    const res = insertStmt.run(
      params.trackId,
      params.subjectId,
      params.unitName,
      params.difficultyLevel,
      q.question_text,
      JSON.stringify(q.options.slice(0, 4)),
      Math.max(0, Math.min(3, Number(q.correct_option || 0))),
      q.detailed_model_answer,
      q.law_used || 'المنهج الرسمي',
      'توليد ذكاء اصطناعي موثق'
    );
    insertedIds.push(res.lastInsertRowid as number);
  }
  return insertedIds;
}
