import React, { useEffect, useState } from 'react';
import {
  Layers, Plus, Sparkles, RotateCw, Trash2, CheckCircle2, Trophy, HelpCircle, Volume2,
} from 'lucide-react';
import { FlashcardItem, UserProfile } from '../types';
import { getStudentSubjects } from '../constants/tracks';
import { apiFetch } from '../utils/api';
import { playChime, playSoftClick } from '../utils/sound';

interface FlashcardsViewProps {
  user: UserProfile;
  onUserUpdate: (u: UserProfile) => void;
}

type QuizletMode =
  | 'flashcards'
  | 'learn'
  | 'write'
  | 'spell'
  | 'test'
  | 'match'
  | 'gravity'
  | 'speller_listen';

export const FlashcardsView: React.FC<FlashcardsViewProps> = ({ user, onUserUpdate }) => {
  const mySubjects = getStudentSubjects(user.track, user.elective_subject);
  const [cards, setCards] = useState<FlashcardItem[]>([]);
  const [filterSubj, setFilterSubj] = useState<string>('all');
  const [studyMode, setStudyMode] = useState<QuizletMode>('flashcards');
  const [activeIdx, setActiveIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Create & AI generate
  const [newSubject, setNewSubject] = useState(mySubjects[0]);
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [newHint, setNewHint] = useState('');
  const [aiText, setAiText] = useState('');
  const [aiImageB64, setAiImageB64] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  // Mode-specific states
  const [writeInput, setWriteInput] = useState('');
  const [modeFeedback, setModeFeedback] = useState('');
  const [matchSelectedLeft, setMatchSelectedLeft] = useState<number | null>(null);
  const [matchedIds, setMatchedIds] = useState<number[]>([]);
  const [gravityScore, setGravityScore] = useState(0);
  const [gravityAnswer, setGravityAnswer] = useState('');
  const [testAnswers, setTestAnswers] = useState<Record<number, number>>({});
  const [testResult, setTestResult] = useState('');
  const [notice, setNotice] = useState('');

  const loadCards = async () => {
    const data = await apiFetch('/flashcards');
    setCards(data.cards || []);
  };

  useEffect(() => {
    loadCards().catch(() => {});
  }, [user.track, user.elective_subject]);

  useEffect(() => {
    if (!mySubjects.includes(newSubject)) {
      setNewSubject(mySubjects[0]);
    }
  }, [user.track, user.elective_subject]);

  const visibleCards = filterSubj === 'all' ? cards : cards.filter((c) => c.subject === filterSubj);
  const currentCard = visibleCards[activeIdx % Math.max(1, visibleCards.length)] || null;

  const handleAddCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) return;
    playSoftClick();
    const res = await apiFetch('/flashcards', {
      method: 'POST',
      body: JSON.stringify({ subject: newSubject, front: newFront, back: newBack, hint: newHint }),
    });
    if (res.card) setCards([res.card, ...cards]);
    setNewFront('');
    setNewBack('');
    setNewHint('');
    setNotice('تمت إضافة البطاقة إلى مجموعتك!');
    setTimeout(() => setNotice(''), 2500);
  };

  const handleGenerateAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiText.trim() && !aiImageB64) return;
    playSoftClick();
    setAiLoading(true);
    try {
      const res = await apiFetch('/flashcards/generate-ai', {
        method: 'POST',
        body: JSON.stringify({
          subject: newSubject,
          sourceText: aiText,
          imageBase64: aiImageB64 || undefined,
        }),
      });
      setCards([...(res.cards || []), ...cards]);
      setAiText('');
      setAiImageB64('');
      playChime(true);
      setNotice(`تم توليد ${(res.cards || []).length} بطاقات ذكية بنظام التكرار المتباعد!`);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSm2Rate = async (quality: 1 | 3 | 4 | 5) => {
    if (!currentCard) return;
    playSoftClick();
    const res = await apiFetch(`/flashcards/${currentCard.id}/review`, {
      method: 'POST',
      body: JSON.stringify({ quality }),
    });
    if (res.user) onUserUpdate(res.user);
    setFlipped(false);
    setModeFeedback('');
    setWriteInput('');
    setActiveIdx((prev) => (prev + 1) % Math.max(1, visibleCards.length));
    await loadCards();
  };

  const speak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = /[A-Za-z]/.test(text) && !/[\u0600-\u06FF]/.test(text) ? 'en-US' : 'ar-EG';
      window.speechSynthesis.speak(u);
    }
  };

  const getMcqOptions = (target: FlashcardItem) => {
    const others = cards.filter((c) => c.id !== target.id).slice(0, 3).map((c) => c.back);
    while (others.length < 3) others.push(`مراجعة ${others.length + 1}`);
    const list = [target.back, ...others];
    return list.sort((a, b) => a.localeCompare(b));
  };

  const MODES: Array<{ id: QuizletMode; label: string }> = [
    { id: 'flashcards', label: '1. بطاقات SM-2' },
    { id: 'learn', label: '2. تعلم (اختياري)' },
    { id: 'write', label: '3. كتابة الإجابة' },
    { id: 'spell', label: '4. إملاء سريع' },
    { id: 'test', label: '5. اختبار شامل' },
    { id: 'match', label: '6. توصيل Match' },
    { id: 'gravity', label: '7. سباق السرعة' },
    { id: 'speller_listen', label: '8. استمع واكتب' },
  ];

  return (
    <div className="space-y-6">
      <section className="yn-hero-blue p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-[#FFFFFF] flex items-center gap-2">
            <Layers className="w-6 h-6 text-[#FFC91F]" />
            <span>بطاقات الحفظ الذكية SM-2 (8 أوضاع مذاكرة)</span>
          </h2>
          <p className="text-xs sm:text-sm text-[#FFFFFF]/95 mt-1">
            بطاقاتك الخاصة بموادك الـ 4 فقط — راجع بتكرار متباعد أو ولّد بطاقات من صورك وملاحظاتك!
          </p>
        </div>

        <select
          value={filterSubj}
          onChange={(e) => {
            setFilterSubj(e.target.value);
            setActiveIdx(0);
          }}
          className="px-4 py-2.5 rounded-xl bg-[#FFFFFF] text-[#111111] text-xs font-extrabold"
        >
          <option value="all">كل موادي الـ 4 ({cards.length})</option>
          {mySubjects.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </section>

      {notice && (
        <div className="p-3.5 rounded-2xl bg-[#FFC91F] text-[#111111] text-xs font-extrabold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#FF2E4D]" />
          <span>{notice}</span>
        </div>
      )}

      {/* 8 Study Mode Buttons */}
      <div className="yn-card p-3 flex flex-wrap gap-2">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => {
              setStudyMode(m.id);
              setModeFeedback('');
              setFlipped(false);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
              studyMode === m.id ? 'yn-btn-blue' : 'yn-subtle text-[#444444]'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Main Study Arena */}
      {visibleCards.length === 0 ? (
        <div className="yn-card p-8 text-center text-sm font-bold text-[#444444]">
          لا توجد بطاقات لهذه المادة بعد — أضف بطاقة يدوية أو استخدم التوليد بالذكاء الاصطناعي بالأسفل!
        </div>
      ) : currentCard && (
        <div className="yn-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#444444]">
            <span>المادة: <strong className="text-[#111111]">{currentCard.subject}</strong></span>
            <span className="tabular-nums">بطاقة {(activeIdx % visibleCards.length) + 1} من {visibleCards.length} · تكرار كل {currentCard.interval_days} يوم</span>
          </div>

          {/* Mode 1: Flashcards SM-2 */}
          {studyMode === 'flashcards' && (
            <div className="space-y-4">
              <div
                onClick={() => setFlipped(!flipped)}
                className="min-h-[210px] p-6 rounded-2xl bg-[#FFF8E7] border-2 border-[#38BDF8] flex flex-col items-center justify-center text-center gap-3 cursor-pointer"
              >
                <span className="text-[11px] font-extrabold text-[#2EA5E8]">
                  {flipped ? 'الإجابة (اضغط للقلب)' : 'السؤال (اضغط لكشف الإجابة)'}
                </span>
                <p className="text-lg sm:text-xl font-extrabold text-[#111111]">
                  {flipped ? currentCard.back : currentCard.front}
                </p>
                {currentCard.hint && !flipped && (
                  <span className="text-xs text-[#444444] inline-flex items-center gap-1">
                    <HelpCircle className="w-3.5 h-3.5 text-[#FFC91F]" /> تلميح: {currentCard.hint}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setFlipped(!flipped)}
                  className="px-4 py-2.5 rounded-xl yn-btn-yellow text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCw className="w-4 h-4" /> اقلب البطاقة
                </button>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => handleSm2Rate(1)} className="px-3.5 py-2 rounded-xl yn-btn-red text-xs font-extrabold cursor-pointer">صعب جداً (اليوم)</button>
                  <button type="button" onClick={() => handleSm2Rate(3)} className="px-3.5 py-2 rounded-xl yn-btn-yellow text-xs font-extrabold cursor-pointer">صعب</button>
                  <button type="button" onClick={() => handleSm2Rate(4)} className="px-3.5 py-2 rounded-xl yn-btn-blue text-xs font-extrabold cursor-pointer">جيد</button>
                  <button type="button" onClick={() => handleSm2Rate(5)} className="px-3.5 py-2 rounded-xl yn-btn-green text-xs font-extrabold cursor-pointer">سهل جداً (+XP)</button>
                </div>
              </div>
            </div>
          )}

          {/* Mode 2: Learn (MCQ) */}
          {studyMode === 'learn' && (
            <div className="space-y-4">
              <p className="text-lg font-extrabold text-[#111111]">{currentCard.front}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {getMcqOptions(currentCard).map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      const ok = opt === currentCard.back;
                      playChime(ok);
                      setModeFeedback(ok ? 'إجابة صحيحة! جاري الانتقال للتالية...' : `الإجابة الصحيحة هي: ${currentCard.back}`);
                      if (ok) setTimeout(() => handleSm2Rate(5), 900);
                    }}
                    className="p-3.5 rounded-xl yn-subtle border hover:border-[#2EA5E8] text-right text-sm font-bold cursor-pointer"
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {modeFeedback && <div className="p-3 rounded-xl bg-[#FFC91F] text-xs font-extrabold">{modeFeedback}</div>}
            </div>
          )}

          {/* Modes 3, 4, 8: Write / Spell / Audio Speller */}
          {(studyMode === 'write' || studyMode === 'spell' || studyMode === 'speller_listen') && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-lg font-extrabold text-[#111111]">
                  {studyMode === 'speller_listen' ? 'استمع جيداً ثم اكتب الإجابة:' : currentCard.front}
                </p>
                <button
                  type="button"
                  onClick={() => speak(studyMode === 'speller_listen' ? currentCard.back : currentCard.front)}
                  className="px-4 py-2 rounded-xl yn-btn-yellow text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" /> تشغيل الصوت
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const ok = writeInput.trim().toLowerCase() === currentCard.back.trim().toLowerCase() ||
                    currentCard.back.includes(writeInput.trim());
                  playChime(ok);
                  setModeFeedback(ok ? `ممتاز! الإجابة مطابقة: ${currentCard.back}` : `الإجابة الكاملة: ${currentCard.back}`);
                  if (ok) setTimeout(() => handleSm2Rate(4), 1000);
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={writeInput}
                  onChange={(e) => setWriteInput(e.target.value)}
                  placeholder="اكتب الإجابة هنا..."
                  className="flex-1 px-4 py-3 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm font-bold"
                />
                <button type="submit" className="px-5 py-3 rounded-xl yn-btn-blue text-xs font-extrabold cursor-pointer">تحقق</button>
              </form>
              {modeFeedback && <div className="p-3 rounded-xl bg-[#FFC91F] text-xs font-extrabold">{modeFeedback}</div>}
            </div>
          )}

          {/* Mode 5: Full Test */}
          {studyMode === 'test' && (
            <div className="space-y-4">
              {visibleCards.slice(0, 4).map((c, idx) => (
                <div key={c.id} className="p-4 rounded-2xl yn-subtle space-y-2">
                  <p className="text-sm font-extrabold">{idx + 1}. {c.front}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {getMcqOptions(c).map((opt, oIdx) => (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() => setTestAnswers({ ...testAnswers, [c.id]: oIdx })}
                        className={`p-2.5 rounded-xl border text-right text-xs font-bold cursor-pointer ${
                          testAnswers[c.id] === oIdx ? 'yn-btn-blue' : 'bg-[#FFFFFF]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() => {
                  const sub = visibleCards.slice(0, 4);
                  let ok = 0;
                  sub.forEach((c) => {
                    const opts = getMcqOptions(c);
                    if (opts[testAnswers[c.id]] === c.back) ok++;
                  });
                  playChime(ok >= Math.ceil(sub.length / 2));
                  setTestResult(`نتيجتك: ${ok} من ${sub.length}`);
                }}
                className="px-6 py-3 rounded-xl yn-btn-green text-xs font-extrabold cursor-pointer"
              >
                تصحيح الاختبار
              </button>
              {testResult && <div className="p-3 rounded-xl bg-[#FFC91F] text-sm font-extrabold">{testResult}</div>}
            </div>
          )}

          {/* Mode 6: Match */}
          {studyMode === 'match' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                {visibleCards.slice(0, 4).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    disabled={matchedIds.includes(c.id)}
                    onClick={() => setMatchSelectedLeft(c.id)}
                    className={`w-full p-3 rounded-xl text-right text-xs font-extrabold border cursor-pointer disabled:opacity-40 ${
                      matchSelectedLeft === c.id ? 'yn-btn-blue' : 'yn-subtle'
                    }`}
                  >
                    {c.front}
                  </button>
                ))}
              </div>
              <div className="space-y-2">
                {[...visibleCards.slice(0, 4)].reverse().map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    disabled={matchedIds.includes(c.id)}
                    onClick={() => {
                      if (matchSelectedLeft === c.id) {
                        playChime(true);
                        setMatchedIds([...matchedIds, c.id]);
                        setMatchSelectedLeft(null);
                      } else {
                        setMatchSelectedLeft(null);
                      }
                    }}
                    className="w-full p-3 rounded-xl text-right text-xs font-bold bg-[#FFF4CC] border border-[#FFC91F] cursor-pointer disabled:opacity-40"
                  >
                    {c.back}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Mode 7: Gravity Speed */}
          {studyMode === 'gravity' && (
            <div className="p-5 rounded-2xl bg-[#FFF8E7] border-2 border-[#FF2E4D] space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#FF2E4D]">سباق السرعة — جاوب بسرعة قبل السقوط!</span>
                <span className="px-3 py-1 rounded-xl bg-[#FFC91F] text-xs font-extrabold tabular-nums flex items-center gap-1">
                  <Trophy className="w-3.5 h-3.5" /> {gravityScore} نقطة
                </span>
              </div>
              <p className="text-lg font-extrabold">{currentCard.front}</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const ok = currentCard.back.toLowerCase().includes(gravityAnswer.trim().toLowerCase()) && gravityAnswer.trim().length > 0;
                  if (ok) {
                    setGravityScore((g) => g + 25);
                    playChime(true);
                    setGravityAnswer('');
                    handleSm2Rate(5);
                  } else {
                    setModeFeedback(`جرب تاني — الإجابة: ${currentCard.back}`);
                  }
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={gravityAnswer}
                  onChange={(e) => setGravityAnswer(e.target.value)}
                  placeholder="اكتب الإجابة السريعة..."
                  className="flex-1 px-4 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#111111]/15 text-sm font-bold"
                />
                <button type="submit" className="px-5 py-2.5 rounded-xl yn-btn-red text-xs font-extrabold cursor-pointer">أطلق الإجابة</button>
              </form>
              {modeFeedback && <div className="p-2.5 rounded-xl bg-[#FFC91F] text-xs font-extrabold">{modeFeedback}</div>}
            </div>
          )}
        </div>
      )}

      {/* Manual Create + AI Generate */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleAddCard} className="yn-card p-5 space-y-3">
          <h3 className="text-base font-extrabold text-[#111111] flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#2EA5E8]" /> أضف بطاقة يدوياً
          </h3>
          <select
            value={newSubject}
            onChange={(e) => setNewSubject(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs font-bold"
          >
            {mySubjects.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <input
            type="text"
            required
            value={newFront}
            onChange={(e) => setNewFront(e.target.value)}
            placeholder="وجه البطاقة (السؤال)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm"
          />
          <input
            type="text"
            required
            value={newBack}
            onChange={(e) => setNewBack(e.target.value)}
            placeholder="ظهر البطاقة (الإجابة)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm"
          />
          <input
            type="text"
            value={newHint}
            onChange={(e) => setNewHint(e.target.value)}
            placeholder="تلميح صغير (اختياري)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs"
          />
          <button type="submit" className="w-full py-2.5 rounded-xl yn-btn-blue text-xs font-extrabold cursor-pointer">
            حفظ البطاقة
          </button>
        </form>

        <form onSubmit={handleGenerateAi} className="yn-card-blue p-5 space-y-3">
          <h3 className="text-base font-extrabold text-[#111111] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#FF2E4D]" /> توليد بطاقات بالـ AI من ملخصك أو صورة
          </h3>
          <textarea
            rows={3}
            value={aiText}
            onChange={(e) => setAiText(e.target.value)}
            placeholder="الصق فقرة من درسك أو ملاحظاتك لتحويلها فوراً إلى بطاقات..."
            className="w-full p-3 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs"
          />
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const r = new FileReader();
              r.onload = () => setAiImageB64(String(r.result || '').split(',')[1] || '');
              r.readAsDataURL(f);
            }}
            className="text-xs font-bold"
          />
          <button type="submit" disabled={aiLoading} className="w-full py-2.5 rounded-xl yn-btn-yellow text-xs font-extrabold cursor-pointer">
            {aiLoading ? 'جاري التوليد...' : 'ولّد 4 بطاقات الآن'}
          </button>
        </form>
      </div>

      {/* Manage Card List */}
      <div className="yn-card p-5 space-y-3">
        <h3 className="text-sm font-extrabold text-[#111111]">قائمة بطاقاتي ({visibleCards.length})</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {visibleCards.map((c) => (
            <div key={c.id} className="p-3.5 rounded-2xl yn-subtle flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] font-extrabold text-[#2EA5E8]">{c.subject}</span>
                <p className="text-xs font-extrabold text-[#111111] mt-0.5">{c.front}</p>
                <p className="text-xs text-[#444444] mt-0.5">{c.back}</p>
              </div>
              {c.user_id === user.id && (
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/flashcards/${c.id}`, { method: 'DELETE' });
                    setCards(cards.filter((x) => x.id !== c.id));
                  }}
                  className="p-1.5 rounded-lg text-[#FF2E4D] hover:bg-[#FFFFFF] cursor-pointer shrink-0"
                  title="حذف"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
