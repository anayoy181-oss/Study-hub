import React, { useState } from 'react';
import {
  Sparkles, ShieldCheck, CheckCircle2, BookOpen, Brain, Search,
  ArrowUpLeft, Lightbulb, Eye, EyeOff, FileCheck2, Calculator,
  Compass, Layers, Zap, AlertTriangle,
} from 'lucide-react';
import { AIProofResult, UserProfile } from '../types';
import { getStudentSubjectDetails, getStudentSubjects, getTrackConfig } from '../constants/tracks';
import { FEATURE_PILLARS_100, FEATURES_100, FeatureItem100 } from '../constants/features100';
import { apiFetch } from '../utils/api';
import { playChime, playSoftClick } from '../utils/sound';

interface MasteryHub100ViewProps {
  user: UserProfile;
  onNavigate: (tab: string) => void;
}

const FORMULA_CHEATSHEETS: Record<string, Array<{ title: string; formula: string; proof: string }>> = {
  'التاريخ - History': [
    { title: 'منهجية تحليل الوثيقة التاريخية', formula: 'التعريف (نوع، مصدر، إطار زمني ومكاني) + الفكرة العامة + الأفكار الجزئية + الاستنتاج', proof: 'ثابت في سلم تصحيح البكالوريا لمادة التاريخ.' },
    { title: 'الثورة الصناعية الأولى (القرن 18)', formula: 'انطلقت في بريطانيا ← الفحم + الحديد + المحرك البخاري لجيمس واط', proof: 'تحول الاقتصاد من الزراعة إلى الصناعة الآلية وظهور الطبقة العمالية.' },
    { title: 'النظام العالمي بعد 1945', formula: 'نهاية الحرب العالمية 2 ← تأسيس الأمم المتحدة 1945 ← القطبية الثنائية (حرب باردة)', proof: 'الوثائق الرسمية لمؤتمر سان فرانسيسكو 1945.' },
  ],
  'الانجليزي - English': [
    { title: 'Reported Speech Backshift', formula: 'Present Simple → Past Simple | Past Simple → Past Perfect | will → would', proof: 'يُطبق عند وجود فعل قول في الماضي (said / told).' },
    { title: 'Passive Voice Formula', formula: 'Object + be (in original tense) + Past Participle (V3) + (by Agent)', proof: 'تثبت القاعدة باستخدام التصريف الثالث دائماً بعد verb to be.' },
    { title: 'Contrast Connectors', formula: 'Although / Even though + Clause | Despite / In spite of + Noun/V-ing', proof: 'القاعدة النحوية للربط الأكاديمي في المقال.' },
  ],
  'العربي - Arabic': [
    { title: 'إعراب جمع المذكر السالم', formula: 'يُرفع بالواو (المجتهدون) ويُنصب ويُجر بالياء (المجتهدين)', proof: 'من علامات الإعراب الفرعية في الأسماء.' },
    { title: 'المقارنة بين المدارس الشعرية', formula: 'الإحياء: وزن وقافية وتقليد | الرومانسية: ذاتية + طبيعة + وحدة عضوية | الواقعية: شعر التفعيلة', proof: 'مناهج الأدب العربي الحديث.' },
    { title: 'مفاتيح البلاغة السريعة', formula: 'التشبيه: وجود الطرفين | الاستعارة: حذف أحد الطرفين | الكناية: تعبير يلازم معناه', proof: 'أركان الصورة البيانية في البلاغة.' },
  ],
  'الكيمياء - Chemistry': [
    { title: 'علاقة التكافؤ في المعايرة', formula: 'Ca · Va / a = Cb · VbE / b (أو Ca·Va = Cb·VbE عند المعامل 1:1)', proof: 'عند التكافؤ تتساوى كميات المادة المتفاعلة بنسبها الستوكيومترية.' },
    { title: 'علاقة هندرسون لحساب pH', formula: 'pH = pKa + log([A⁻] / [AH])', proof: 'مشتقة من ثابت الحموضة Ka = [H3O⁺][A⁻]/[AH] بأخذ اللوغاريتم السالب.' },
    { title: 'تفاعل الأسترة العضوي', formula: 'حمض كربوكسيلي + كحول ⇌ إستر + ماء', proof: 'تفاعل بطيء وعكوس ومحدود في وجود حمض الكبريتيك كعامل حفاز.' },
  ],
  'البرمجة - Programming': [
    { title: 'تعقيد البحث الثنائي Binary Search', formula: 'Time: O(log₂ n) | Space: O(1) iterative', proof: 'في كل تكرار ينقسم مجال البحث لنصفه: n / 2^k = 1 ⇒ k = log₂(n).' },
    { title: 'هياكل البيانات الأساسية', formula: 'Stack = LIFO (push/pop) | Queue = FIFO (enqueue/dequeue)', proof: 'مبدأ ترتيب الدخول والخروج المعتمد في الخوارزميات.' },
    { title: 'شرط نجاح الدوال العودية Recursion', formula: 'Base Case (شرط التوقف) + Recursive Step (تقليص المشكلة)', proof: 'غياب Base Case يؤدي إلى Stack Overflow.' },
  ],
  'الفيزياء - Physics': [
    { title: 'شحن المكثف في ثنائي القطب RC', formula: 'uC(t) = E · (1 - e^(-t/τ))  حيث  τ = R · C', proof: 'حل المعادلة التفاضلية RC·duC/dt + uC = E بشرط uC(0)=0.' },
    { title: 'القانون الثاني لنيوتن', formula: 'ΣF_ext = m · a', proof: 'مجموع القوى الخارجية يساوي جداء الكتلة في متجه التسارع.' },
    { title: 'انتشار الموجات الميكانيكية', formula: 'v = λ · f = λ / T', proof: 'المسافة المقطوعة خلال دور واحد T هي طول الموجة λ.' },
  ],
  'الرياضيات - Math': [
    { title: 'مشتقات الدوال اللوغاريتمية والأسية', formula: '(ln u)\' = u\' / u   |   (e^u)\' = u\' · e^u', proof: 'بتطبيق قاعدة السلسلة للاشتقاق المركب.' },
    { title: 'مبرهنة القيم الوسيطية (TVI)', formula: 'f متصلة على [a,b] و f(a)·f(b) < 0 ⇒ يوجد حل c ∈ ]a,b[ لـ f(x)=0', proof: 'إذا كانت رتبية تماماً فإن الحل وحيد.' },
    { title: 'الاحتمال الشرطي', formula: 'P_A(B) = P(A ∩ B) / P(A)  (حيث P(A) > 0)', proof: 'تقليص فضاء العينة إلى الحدث A فقط.' },
  ],
  'علم النفس - Psychology': [
    { title: 'أبرز نظريات التعلم', formula: 'بافلوف (شرطي كلاسيكي) · ثورندايك (محاولة وخطأ) · سكينر (إجرائي) · كوهلر (استبصار)', proof: 'تفسير السلوك والتعلم في علم النفس التربوي.' },
    { title: 'مراحل معالجة المعلومات', formula: 'الانتباه ← الترميز ← التخزين ← الاسترجاع', proof: 'نموذج الذاكرة المعرفي الحديث.' },
  ],
  'اللغة الثانية (ألماني / فرنسي / إيطالي) - Second Language': [
    { title: 'ترتيب الفعل في الألمانية', formula: 'الفعل المصرف دائماً في المركز الثاني (Position 2) في الجملة الخبرية', proof: 'قاعدة V2 الأساسية في النحو الألماني.' },
    { title: 'التعليل والنتيجة في الفرنسية', formula: 'السبب: Parce que / Car | النتيجة: Donc / C\'est pourquoi', proof: 'أدوات الربط المنطقي المعتمدة في كتابة الفقرة.' },
  ],
  'الاقتصاد - Economics': [
    { title: 'المرونة السعرية للطلب', formula: 'Ed = (%ΔQ) / (%ΔP) ← مرن إذا |Ed| > 1، غير مرن إذا |Ed| < 1', proof: 'قياس استجابة الكمية المطلوبة للتغير النسبي في السعر.' },
    { title: 'مكافحة التضخم بالسياسة النقدية', formula: 'رفع سعر الفائدة ← تقليل الاقتراض والسيولة ← خفض الطلب الكلي والأسعار', proof: 'آلية انتقال أثر السياسة النقدية للبنك المركزي.' },
  ],
  'الإحصاء - Statistics': [
    { title: 'معامل ارتباط بيرسون r', formula: '-1 ≤ r ≤ +1 | موجب = طردي | سالب = عكسي | 0 = منعدم', proof: 'r = Cov(X,Y) / (σX · σY).' },
    { title: 'شروط المتغير العشوائي المتقطع', formula: 'Σ P(X = xi) = 1   |   E(X) = Σ xi · P(xi)', proof: 'قانون توزيع الاحتمالات والتوقع الرياضي.' },
  ],
};

export const MasteryHub100View: React.FC<MasteryHub100ViewProps> = ({ user, onNavigate }) => {
  const track = getTrackConfig(user.track);
  const mySubjects = getStudentSubjects(user.track, user.elective_subject);
  const mySubjectDetails = getStudentSubjectDetails(user.track, user.elective_subject);

  // Super AI Proof Solver State
  const [aiSubject, setAiSubject] = useState(mySubjects[0]);
  const [aiMode, setAiMode] = useState<'proof' | 'feynman' | 'socratic' | 'oral'>('proof');
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AIProofResult | null>(null);
  const [aiError, setAiError] = useState('');

  // Interactive Micro-Tools inside Hub (Active Recall Blur, Cornell Note, Formula Sheet)
  const [activeMicroTool, setActiveMicroTool] = useState<'formulas' | 'recall' | 'cornell'>('formulas');
  const [revealedIds, setRevealedIds] = useState<Record<number, boolean>>({});
  const [cornellCue, setCornellCue] = useState('');
  const [cornellBody, setCornellBody] = useState('');
  const [cornellSummary, setCornellSummary] = useState('');
  const [cornellSaved, setCornellSaved] = useState('');

  // 100 Features Explorer State
  const [selectedPillar, setSelectedPillar] = useState<string>(FEATURE_PILLARS_100[0]);
  const [featureQuery, setFeatureQuery] = useState('');

  const handleAskGeniusAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiQuestion.trim()) return;
    playSoftClick();
    setAiLoading(true);
    setAiError('');
    try {
      const res = await apiFetch<{ ok: boolean; result: AIProofResult }>('/ai/ask-with-proof', {
        method: 'POST',
        body: JSON.stringify({
          question: aiQuestion.trim(),
          subject: aiSubject,
          mode: aiMode,
        }),
      });
      setAiResult(res.result);
      playChime(true);
    } catch (err: any) {
      setAiError(err.message);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveCornellToWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cornellCue.trim() || !cornellBody.trim()) return;
    playSoftClick();
    try {
      const formatted = `【الكلمات المفتاحية / الأسئلة】\n${cornellCue}\n\n【الشرح والتفاصيل】\n${cornellBody}\n\n【خلاصة الامتحان】\n${cornellSummary}`;
      await apiFetch('/notes', {
        method: 'POST',
        body: JSON.stringify({
          title: `ملاحظة كورنيل: ${cornellCue.slice(0, 40)}`,
          subject: aiSubject,
          content: formatted,
          template_type: 'cornell',
        }),
      });
      setCornellSaved('تم حفظ ملاحظة كورنيل في دفتر ملاحظاتك (Workspace) بنجاح!');
      setCornellCue('');
      setCornellBody('');
      setCornellSummary('');
      playChime(true);
      setTimeout(() => setCornellSaved(''), 3500);
    } catch (err: any) {
      setCornellSaved(err.message);
    }
  };

  const filteredFeatures = FEATURES_100.filter((f) => {
    const matchPillar = selectedPillar === FEATURE_PILLARS_100[0] || f.pillar === selectedPillar;
    const q = featureQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      f.title.toLowerCase().includes(q) ||
      f.description.toLowerCase().includes(q) ||
      f.inspiredBy.toLowerCase().includes(q) ||
      String(f.id) === q;
    return matchPillar && matchSearch;
  });

  const activeCheats = FORMULA_CHEATSHEETS[aiSubject] || FORMULA_CHEATSHEETS[mySubjects[0]] || [];

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="yn-hero-blue p-6 sm:p-8 flex flex-wrap items-center justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-[#FFFFFF] text-[#111111] text-xs font-extrabold">
            <Sparkles className="w-4 h-4 text-[#FF2E4D]" />
            <span>أذكى ذكاء اصطناعي لمنهج تانية بكالوريا + 100 ميزة تعليمية مفعلة</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#FFFFFF]">
            موسوعة التفوق — ذكاء خارق بالدليل 100% + 100 أداة مذاكرة
          </h1>
          <p className="text-xs sm:text-sm text-[#FFFFFF]/95 leading-relaxed">
            محرك Gemini 4 بتفكير XHIGH العميق مدعوم بكل قواعد ووحدات {track.nameAr} — يجيب على أي سؤال صحيح 100% مع ذكر الدليل العلمي والوحدة والتحقق الذاتي، بالإضافة إلى 100 ميزة من أفضل المنصات التعليمية في العالم.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 shrink-0">
          <div className="px-4 py-3 rounded-2xl bg-[#FFC91F] text-[#111111] text-center">
            <span className="text-2xl font-extrabold tabular-nums block">100</span>
            <span className="text-[11px] font-extrabold">ميزة تعليمية</span>
          </div>
          <div className="px-4 py-3 rounded-2xl bg-[#FFFFFF] text-[#111111] text-center">
            <span className="text-2xl font-extrabold tabular-nums text-[#2EA5E8] block">100%</span>
            <span className="text-[11px] font-extrabold">إجابات بالدليل</span>
          </div>
        </div>
      </section>

      {/* SUPER AI BACCALAUREATE SOLVER WITH PROOF */}
      <section className="yn-card-blue p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-[#111111] flex items-center gap-2">
              <Brain className="w-6 h-6 text-[#FF2E4D]" />
              <span>اسأل أذكى ذكاء اصطناعي لمنهج تانية بكالوريا (صحيح 100% مع دليل)</span>
            </h2>
            <p className="text-xs text-[#444444]">
              يحلل السؤال بأقصى عمق تفكير (XHIGH) ويخرج الإجابة الدقيقة + القانون/البرهان + اسم الوحدة + التحقق الذاتي + فخ الامتحان.
            </p>
          </div>
          <select
            value={aiSubject}
            onChange={(e) => setAiSubject(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs font-extrabold"
          >
            {mySubjects.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'proof', label: 'إجابة 100% بالدليل والبرهان', icon: ShieldCheck },
            { id: 'feynman', label: 'تبسيط فاينمان العبقري', icon: Lightbulb },
            { id: 'socratic', label: 'المعلم السقراطي خطوة بخطوة', icon: Compass },
            { id: 'oral', label: 'خلاصة التسميع ونموذج الإجابة', icon: FileCheck2 },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setAiMode(m.id as any)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                  aiMode === m.id ? 'yn-btn-yellow' : 'yn-subtle text-[#444444]'
                }`}
              >
                <Icon className="w-4 h-4 text-[#FF2E4D]" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleAskGeniusAI} className="space-y-3">
          <textarea
            rows={3}
            value={aiQuestion}
            onChange={(e) => setAiQuestion(e.target.value)}
            placeholder={`اكتب أي سؤال في ${aiSubject} (قانون، إعراب، معادلة، خوارزمية، وثيقة تاريخية، إثبات...) وسيتم التحقق منه وتقديم الدليل...`}
            className="w-full p-4 rounded-2xl bg-[#FFF8E7] border border-[#111111]/15 text-sm focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {mySubjectDetails.slice(0, 4).map((sd) => (
                <button
                  key={sd.id}
                  type="button"
                  onClick={() => {
                    setAiSubject(sd.name);
                    setAiQuestion(sd.lessons[0]?.quizQuestion.question || sd.bacSamplePrompt);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#E0F4FE] text-[11px] font-extrabold text-[#111111] cursor-pointer hover:brightness-95"
                >
                  مثال {sd.name.split(' - ')[0]}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={aiLoading}
              className="px-6 py-2.5 rounded-xl yn-btn-red text-sm font-extrabold flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Zap className="w-4 h-4" />
              <span>{aiLoading ? 'جاري البرهنة والتحقق XHIGH...' : 'احصل على الإجابة بالدليل 100%'}</span>
            </button>
          </div>
        </form>

        {aiError && (
          <div className="p-3 rounded-xl bg-[#FF2E4D]/10 text-[#FF2E4D] text-xs font-extrabold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{aiError}</span>
          </div>
        )}

        {aiResult && (
          <div className="p-5 rounded-2xl bg-[#FFF8E7] border border-[#2EA5E8] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-xl bg-[#6ED95B] text-[#111111] text-xs font-extrabold">
                  دقة موثقة: {aiResult.confidencePercent}%
                </span>
                <span className="text-xs font-extrabold text-[#2EA5E8]">{aiResult.curriculumUnit}</span>
              </div>
              <span className="text-[11px] font-bold text-[#444444]">تم التحقق من النتيجة بالبرهان</span>
            </div>

            <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#111111]/10 space-y-1">
              <h3 className="text-xs font-extrabold text-[#2EA5E8]">1. الإجابة الصحيحة النهائية</h3>
              <p className="text-sm sm:text-base font-extrabold text-[#111111] leading-relaxed">{aiResult.exactAnswer}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-[#FFC91F]/25 border border-[#FFC91F] space-y-1">
                <h4 className="text-xs font-extrabold text-[#111111]">2. الدليل العلمي والمنهجي (القاعدة / البرهان)</h4>
                <p className="text-xs leading-relaxed text-[#111111]">{aiResult.scientificProof}</p>
              </div>
              <div className="p-4 rounded-2xl bg-[#E0F4FE] space-y-1">
                <h4 className="text-xs font-extrabold text-[#111111]">3. خطوة التحقق الذاتي من الصحة</h4>
                <p className="text-xs leading-relaxed text-[#111111]">{aiResult.verificationCheck}</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#111111]/10 space-y-2">
              <h4 className="text-xs font-extrabold text-[#2EA5E8]">4. الخطوات التفصيلية</h4>
              <ol className="list-decimal list-inside text-xs sm:text-sm space-y-1.5 text-[#111111]">
                {(aiResult.stepByStep || []).map((st, i) => <li key={i}>{st}</li>)}
              </ol>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FF2E4D]/10 border border-[#FF2E4D] text-xs font-extrabold text-[#FF2E4D]">
              تنبيه فخ الامتحان: {aiResult.examTrapWarning}
            </div>
          </div>
        )}
      </section>

      {/* BUILT-IN INTERACTIVE STUDY BOOSTERS (Cheat Sheets + Active Recall Blur + Cornell Notes) */}
      <section className="yn-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-[#111111] flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#2EA5E8]" />
            <span>أدوات المذاكرة الفورية السريعة (استدعاء نشط · قوانين · كورنيل)</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'formulas', label: 'موسوعة القوانين والأدلة', icon: Calculator },
              { id: 'recall', label: 'التسميع السريع (Blur & Reveal)', icon: Eye },
              { id: 'cornell', label: 'دفتر كورنيل الذكي', icon: BookOpen },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveMicroTool(t.id as any)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                    activeMicroTool === t.id ? 'yn-btn-blue' : 'yn-subtle text-[#444444]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {activeMicroTool === 'formulas' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {activeCheats.map((item, idx) => (
              <div key={idx} className="p-4 rounded-2xl yn-subtle space-y-2">
                <h3 className="text-sm font-extrabold text-[#111111]">{item.title}</h3>
                <p className="text-xs font-extrabold text-[#2EA5E8] bg-[#FFFFFF] p-2.5 rounded-xl border border-[#111111]/10" dir="auto">
                  {item.formula}
                </p>
                <p className="text-[11px] text-[#444444]">الدليل: {item.proof}</p>
              </div>
            ))}
          </div>
        )}

        {activeMicroTool === 'recall' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {mySubjectDetails.map((subj, idx) => {
              const q = subj.lessons[0]?.quizQuestion;
              if (!q) return null;
              const shown = Boolean(revealedIds[idx]);
              return (
                <div key={subj.id} className="p-4 rounded-2xl yn-subtle space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#2EA5E8]">{subj.name}</span>
                    <button
                      type="button"
                      onClick={() => setRevealedIds((p) => ({ ...p, [idx]: !p[idx] }))}
                      className="px-3 py-1 rounded-xl yn-btn-yellow text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
                    >
                      {shown ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{shown ? 'إخفاء الإجابة' : 'اكشف الإجابة والدليل'}</span>
                    </button>
                  </div>
                  <p className="text-sm font-extrabold text-[#111111]">{q.question}</p>
                  {shown ? (
                    <div className="p-3 rounded-xl bg-[#6ED95B]/25 border border-[#6ED95B] text-xs space-y-1">
                      <p className="font-extrabold text-[#111111]">الإجابة: {q.options[q.correctIndex]}</p>
                      <p className="text-[#444444]">الدليل: {q.explanation}</p>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-[#111111]/5 text-xs font-bold text-[#444444]">
                      حاول تسترجع الإجابة من ذاكرتك قبل ما تضغط على "اكشف الإجابة"...
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {activeMicroTool === 'cornell' && (
          <form onSubmit={handleSaveCornellToWorkspace} className="space-y-3">
            {cornellSaved && (
              <div className="p-3 rounded-xl bg-[#6ED95B] text-[#111111] text-xs font-extrabold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" /> <span>{cornellSaved}</span>
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-4">
                <label className="block text-xs font-extrabold text-[#444444] mb-1">عمود الكلمات المفتاحية والأسئلة</label>
                <textarea
                  rows={4}
                  value={cornellCue}
                  onChange={(e) => setCornellCue(e.target.value)}
                  placeholder="مثال: ما قيمة ثابت الزمن τ؟"
                  className="w-full p-3 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs"
                />
              </div>
              <div className="md:col-span-8">
                <label className="block text-xs font-extrabold text-[#444444] mb-1">عمود الشرح والقوانين والأدلة</label>
                <textarea
                  rows={4}
                  value={cornellBody}
                  onChange={(e) => setCornellBody(e.target.value)}
                  placeholder="اكتب القوانين والتعريفات والأمثلة..."
                  className="w-full p-3 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-extrabold text-[#444444] mb-1">الخلاصة النهائية في سطرين</label>
              <input
                type="text"
                value={cornellSummary}
                onChange={(e) => setCornellSummary(e.target.value)}
                placeholder="أهم ما يُركز عليه في ورقة الامتحان..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs"
              />
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-xl yn-btn-green text-xs font-extrabold cursor-pointer">
              حفظ ملاحظة كورنيل في دفتري
            </button>
          </form>
        )}
      </section>

      {/* ALL 100 PLATFORM FEATURES EXPLORER */}
      <section className="yn-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-[#111111]">
              قائمة الـ 100 ميزة تعليمية مدمجة بالكامل داخل المنصة ({filteredFeatures.length} / 100)
            </h2>
            <p className="text-xs text-[#444444]">
              كل ميزة مستوحاة من أقوى منصات التعليم العالمية ومرتبطة مباشرة بأداتها داخل يلا نذاكر — اضغط على أي ميزة لفتحها فوراً.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#444444] absolute right-3 top-3" />
            <input
              type="text"
              value={featureQuery}
              onChange={(e) => setFeatureQuery(e.target.value)}
              placeholder="ابحث في الـ 100 ميزة..."
              className="w-full pr-9 pl-3 py-2 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs"
            />
          </div>
        </div>

        {/* 10 Pillars Filter */}
        <div className="flex flex-wrap gap-1.5">
          {FEATURE_PILLARS_100.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setSelectedPillar(p)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold cursor-pointer ${
                selectedPillar === p ? 'yn-btn-blue' : 'yn-subtle text-[#444444]'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        {/* 100 Features Clean Responsive Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredFeatures.map((feat: FeatureItem100) => (
            <button
              key={feat.id}
              type="button"
              onClick={() => {
                playSoftClick();
                if (feat.targetTab !== 'features100') {
                  onNavigate(feat.targetTab);
                } else {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className="p-4 rounded-2xl yn-subtle text-right hover:border-[#2EA5E8] transition flex flex-col justify-between gap-2.5 cursor-pointer"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded-lg bg-[#FFC91F] text-[#111111] text-[11px] font-extrabold tabular-nums">
                    #{feat.id}
                  </span>
                  <span className="text-[10px] font-extrabold text-[#2EA5E8]">{feat.inspiredBy}</span>
                </div>
                <h3 className="text-sm font-extrabold text-[#111111] leading-snug">{feat.title}</h3>
                <p className="text-xs text-[#444444] leading-relaxed">{feat.description}</p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[#111111]/8 text-[11px] font-extrabold text-[#2EA5E8]">
                <span>{feat.pillar.split('. ')[1]}</span>
                <span className="inline-flex items-center gap-0.5">
                  افتح الأداة <ArrowUpLeft className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
