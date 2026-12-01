import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Layers,
  Moon,
  Plus,
  RotateCw,
  Shuffle,
  Sparkles,
  Sun,
  Trash2,
  Volume2,
} from 'lucide-react';
import { FlashcardItem, UserProfile } from '../types';
import { getStudentSubjects } from '../constants/tracks';
import { getSubjectTheme } from '../constants/subjectTheme';
import { apiFetch } from '../utils/api';
import { playChime, playSoftClick } from '../utils/sound';
import { EmptyState, useToast } from './ToastProvider';

interface FlashcardsViewProps {
  user: UserProfile;
  onUserUpdate: (u: UserProfile) => void;
}

export const FlashcardsView: React.FC<FlashcardsViewProps> = ({ user, onUserUpdate }) => {
  const { showToast } = useToast();
  const mySubjects = useMemo(() => getStudentSubjects(user.track, user.elective_subject), [user.track, user.elective_subject]);

  const [cards, setCards] = useState<FlashcardItem[]>([]);
  const [filterSubj, setFilterSubj] = useState<string>('all');
  const [wrongOnlyIds, setWrongOnlyIds] = useState<number[]>([]);
  const [repeatWrongMode, setRepeatWrongMode] = useState(false);
  const [nightCardMode, setNightCardMode] = useState(false);
  const [cardFontSize, setCardFontSize] = useState<'sm' | 'md' | 'lg'>('md');

  const [activeIdx, setActiveIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Create & AI generate
  const [newSubject, setNewSubject] = useState(mySubjects[0]);
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [newHint, setNewHint] = useState('');
  const [aiText, setAiText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const loadCards = async () => {
    const data = await apiFetch('/flashcards');
    setCards(data.cards || []);
  };

  useEffect(() => {
    loadCards().catch(() => {});
  }, [user.track, user.elective_subject]);

  useEffect(() => {
    if (!mySubjects.includes(newSubject)) setNewSubject(mySubjects[0]);
  }, [mySubjects, newSubject]);

  const visibleCards = useMemo(() => {
    let list = filterSubj === 'all' ? cards : cards.filter((c) => c.subject === filterSubj);
    if (repeatWrongMode && wrongOnlyIds.length > 0) {
      list = list.filter((c) => wrongOnlyIds.includes(c.id));
    }
    return list;
  }, [cards, filterSubj, repeatWrongMode, wrongOnlyIds]);

  const currentCard = visibleCards[activeIdx % Math.max(1, visibleCards.length)] || null;

  const handleShuffle = () => {
    playSoftClick();
    setCards((prev) => [...prev].sort(() => Math.random() - 0.5));
    setActiveIdx(0);
    setFlipped(false);
    showToast('تم ترتيب البطاقات عشوائياً', 'info');
  };

  const handleSpeakCard = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = /[a-zA-Z]{3,}/.test(text) ? 'en-US' : 'ar-EG';
    window.speechSynthesis.speak(u);
  };

  const handleRateCard = async (knewIt: boolean) => {
    if (!currentCard) return;
    playSoftClick();
    if (!knewIt) {
      setWrongOnlyIds((p) => Array.from(new Set([...p, currentCard.id])));
    } else {
      setWrongOnlyIds((p) => p.filter((x) => x !== currentCard.id));
    }
    try {
      const res = await apiFetch(`/flashcards/${currentCard.id}/review`, {
        method: 'POST',
        body: JSON.stringify({ quality: knewIt ? 5 : 1 }),
      });
      if (res.user) onUserUpdate(res.user);
    } catch {
      // ignore
    }
    setFlipped(false);
    setActiveIdx((i) => (i + 1) % Math.max(1, visibleCards.length));
    showToast(knewIt ? 'عاش! تم تسجيل إنك عرفتها' : 'حفظناها في البطاقات الصعبة للمراجعة', knewIt ? 'xp' : 'info', knewIt ? 5 : undefined);
  };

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
    showToast('تمت إضافة البطاقة لمجموعتك!', 'success');
  };

  const handleGenerateAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiText.trim()) return;
    setAiLoading(true);
    try {
      const res = await apiFetch('/flashcards/generate-ai', {
        method: 'POST',
        body: JSON.stringify({ subject: newSubject, sourceText: aiText }),
      });
      setCards([...(res.cards || []), ...cards]);
      setAiText('');
      playChime(true);
      showToast(`تم توليد ${(res.cards || []).length} بطاقات ذكية!`, 'xp', 15);
    } finally {
      setAiLoading(false);
    }
  };

  const handleDeleteCard = async (id: number) => {
    try {
      await apiFetch(`/flashcards/${id}`, { method: 'DELETE' });
      setCards((p) => p.filter((c) => c.id !== id));
      showToast('تم حذف البطاقة', 'info');
    } catch {
      // ignore
    }
  };

  const textSizeCls = cardFontSize === 'sm' ? 'text-sm' : cardFontSize === 'lg' ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg';

  return (
    <div className="space-y-6" dir="rtl">
      <section className="sh-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-extrabold flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635]" />
              <span>بطاقات المراجعة 3D (Flashcards)</span>
            </h2>
            <p className="text-xs text-[var(--sh-muted)]">اقلب البطاقة 3D، اسمع النطق، وركز على البطاقات الصعبة فقط.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={handleShuffle} className="btn-icon-sm px-3 py-2 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-extrabold flex items-center gap-1 cursor-pointer">
              <Shuffle className="w-3.5 h-3.5" /> خلط
            </button>
            <button
              type="button"
              onClick={() => setRepeatWrongMode((r) => !r)}
              className={`btn-icon-sm px-3 py-2 rounded-xl border text-xs font-extrabold cursor-pointer ${
                repeatWrongMode ? 'bg-red-500/15 border-red-500 text-red-600' : 'bg-[var(--sh-elevated)] border-[var(--sh-border)]'
              }`}
            >
              الصعبة فقط ({wrongOnlyIds.length})
            </button>
            <button
              type="button"
              onClick={() => setNightCardMode((n) => !n)}
              className="btn-icon-sm px-3 py-2 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-extrabold flex items-center gap-1 cursor-pointer"
            >
              {nightCardMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-[#6D28D9]" />}
              <span>{nightCardMode ? 'نهاري' : 'ليلي'}</span>
            </button>
            <div className="flex rounded-xl border border-[var(--sh-border)] overflow-hidden text-[11px] font-extrabold">
              {(['sm', 'md', 'lg'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setCardFontSize(sz)}
                  className={`btn-icon-sm px-2.5 py-1.5 cursor-pointer ${cardFontSize === sz ? 'bg-[#6D28D9] text-white' : 'bg-[var(--sh-elevated)]'}`}
                >
                  {sz === 'sm' ? 'A-' : sz === 'md' ? 'A' : 'A+'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Subject filter chips */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setFilterSubj('all');
              setActiveIdx(0);
            }}
            className={`px-3 py-1 rounded-xl text-xs font-extrabold cursor-pointer ${
              filterSubj === 'all' ? 'bg-[#6D28D9] text-[#F5F3FF]' : 'bg-[var(--sh-elevated)] text-[var(--sh-muted)]'
            }`}
          >
            الكل ({cards.length})
          </button>
          {mySubjects.map((s) => {
            const t = getSubjectTheme(s);
            return (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setFilterSubj(s);
                  setActiveIdx(0);
                }}
                className={`px-3 py-1 rounded-xl border text-xs font-extrabold cursor-pointer ${
                  filterSubj === s ? `bg-gradient-to-l ${t.gradient} text-white border-transparent` : t.badgeClass
                }`}
              >
                {s}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3D FLIPPABLE CARD DECK */}
      {!currentCard ? (
        <EmptyState
          title="مفيش بطاقات في القسم ده"
          subtitle="أضف أول بطاقة أو اكتب نص درس بالأسفل لتوليد بطاقات ذكية تلقائياً."
        />
      ) : (
        <div className="space-y-4 max-w-2xl mx-auto">
          <div
            onClick={() => {
              playSoftClick();
              setFlipped((f) => !f);
            }}
            className="perspective-1000 cursor-pointer select-none"
          >
            <div
              className={`relative w-full min-h-[240px] transition-transform duration-500 preserve-3d ${
                flipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front Face */}
              <div
                className={`absolute inset-0 backface-hidden sh-card p-6 flex flex-col justify-between ${
                  nightCardMode ? '!bg-[#090912] !text-[#F5F3FF]' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-extrabold ${getSubjectTheme(currentCard.subject).badgeClass}`}>
                    {currentCard.subject} · {activeIdx + 1} / {visibleCards.length}
                  </span>
                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <button type="button" onClick={() => handleSpeakCard(currentCard.front)} className="btn-icon-sm p-1.5 rounded-lg bg-[var(--sh-elevated)] cursor-pointer" title="نطق">
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => handleDeleteCard(currentCard.id)} className="btn-icon-sm p-1.5 rounded-lg bg-red-500/10 text-red-500 cursor-pointer" title="حذف">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className={`font-display font-extrabold text-center py-6 leading-relaxed ${textSizeCls}`}>
                  {currentCard.front}
                </p>
                <p className="text-[11px] font-bold text-center text-[var(--sh-muted)] flex items-center justify-center gap-1">
                  <RotateCw className="w-3.5 h-3.5" /> اضغط لقلب البطاقة وإظهار الإجابة
                </p>
              </div>

              {/* Back Face */}
              <div
                className={`absolute inset-0 backface-hidden rotate-y-180 sh-card p-6 flex flex-col justify-between border-[#6D28D9]/40 ${
                  nightCardMode ? '!bg-[#171626] !text-[#F5F3FF]' : 'bg-[var(--sh-elevated)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">الإجابة النموذجية</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSpeakCard(currentCard.back);
                    }}
                    className="btn-icon-sm p-1.5 rounded-lg bg-[var(--sh-surface-solid)] cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
                <p className={`font-bold text-center py-4 leading-relaxed ${textSizeCls}`}>{currentCard.back}</p>
                {currentCard.hint && (
                  <p className="text-[11px] font-bold text-center text-amber-600 dark:text-amber-400">
                    تلميح: {currentCard.hint}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Knew It / Didn't Know Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => handleRateCard(false)} className="btn-3d btn-3d-danger py-3 text-xs sm:text-sm font-extrabold">
              معرفتهاش 🔁 (راجعها تاني)
            </button>
            <button type="button" onClick={() => handleRateCard(true)} className="btn-3d btn-3d-emerald py-3 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> عرفتها ✅
            </button>
          </div>
        </div>
      )}

      {/* Manual Add + AI Flashcard Generator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={handleAddCard} className="sh-card p-5 space-y-3">
          <h3 className="font-display text-base font-extrabold flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#6D28D9] dark:text-[#A3E635]" /> أضف بطاقة يدوية
          </h3>
          <select value={newSubject} onChange={(e) => setNewSubject(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-bold">
            {mySubjects.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <input type="text" required value={newFront} onChange={(e) => setNewFront(e.target.value)} placeholder="وجه البطاقة (السؤال أو المصطلح)" className="w-full px-3 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs" />
          <input type="text" required value={newBack} onChange={(e) => setNewBack(e.target.value)} placeholder="ظهر البطاقة (الإجابة أو التعريف)" className="w-full px-3 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs" />
          <input type="text" value={newHint} onChange={(e) => setNewHint(e.target.value)} placeholder="تلميح سريع (اختياري)" className="w-full px-3 py-2 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs" />
          <button type="submit" className="w-full btn-3d btn-3d-primary text-xs font-extrabold">حفظ البطاقة</button>
        </form>

        <form onSubmit={handleGenerateAi} className="sh-card p-5 space-y-3">
          <h3 className="font-display text-base font-extrabold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#A3E635]" /> توليد بطاقات بالذكاء الاصطناعي
          </h3>
          <textarea
            rows={4}
            value={aiText}
            onChange={(e) => setAiText(e.target.value)}
            placeholder="الصق ملخص درس أو مجموعة قوانين وهيحولها StudyHub فوراً إلى 5 بطاقات..."
            className="w-full p-3 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
          />
          <button type="submit" disabled={aiLoading} className="w-full btn-3d btn-3d-lime text-xs font-extrabold">
            {aiLoading ? 'جاري التوليد...' : 'توليد 5 بطاقات ذكية الآن'}
          </button>
        </form>
      </div>
    </div>
  );
};
