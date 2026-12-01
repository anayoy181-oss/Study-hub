import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmClock,
  Bell,
  Calendar,
  Camera,
  Check,
  CheckCheck,
  Copy,
  FileText,
  Image as ImageIcon,
  Mic,
  MicOff,
  Paperclip,
  Send,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  ChatAttachmentItem,
  ChatMessageItem,
  ChatRoomItem,
  QuestionBankItem,
  QuizAttemptStats,
  StarredNoteItem,
  UserAlarmItem,
  UserProfile,
} from '../types';
import { getTrackConfig } from '../constants/tracks';
import { apiFetch, getToken } from '../utils/api';
import { RichMessageRenderer } from './RichMessageRenderer';
import { playChime, playSoftClick } from '../utils/sound';

interface WhatsAppStudyHubProps {
  user: UserProfile;
  onUserUpdate: (u: UserProfile) => void;
  onNavigateTab?: (tab: string) => void;
  initialContextRequest?: { title: string; subject: string; prompt: string } | null;
  onConsumeContextRequest?: () => void;
}

interface PendingImageState {
  fileName: string;
  mimeType: string;
  dataUrl: string;
  base64: string;
  forGrading: boolean;
}

function formatTimeShort(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
}

export const WhatsAppStudyHub: React.FC<WhatsAppStudyHubProps> = ({
  user,
  onUserUpdate,
  initialContextRequest,
  onConsumeContextRequest,
}) => {
  const track = getTrackConfig(user.track);

  const [activeRoom, setActiveRoom] = useState<ChatRoomItem | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [attachments, setAttachments] = useState<ChatAttachmentItem[]>([]);
  const [starredNotes, setStarredNotes] = useState<StarredNoteItem[]>([]);
  const [quizStats, setQuizStats] = useState<QuizAttemptStats>({ total: 0, correct: 0, accuracyPct: 0 });

  const [composerText, setComposerText] = useState('');
  const [pendingAttachment, setPendingAttachment] = useState<ChatAttachmentItem | null>(null);
  const [pendingImage, setPendingImage] = useState<PendingImageState | null>(null);
  const [imagePickIntent, setImagePickIntent] = useState<'solve' | 'grade'>('solve');
  const [isUploading, setIsUploading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [chatError, setChatError] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Utility Popover Panels (Alarms / Saved Files & Starred Notes)
  const [sideDrawer, setSideDrawer] = useState<'none' | 'alarms' | 'vault'>('none');

  // Smart Alarms
  const [alarms, setAlarms] = useState<UserAlarmItem[]>([]);
  const [alarmInput, setAlarmInput] = useState('');
  const [alarmNotice, setAlarmNotice] = useState('');
  const [ringingAlarm, setRingingAlarm] = useState<UserAlarmItem | null>(null);
  const triggeredIdsRef = useRef<Set<number>>(new Set());
  const consumedContextRef = useRef<string>('');

  // Voice recording
  const [isRecording, setIsRecording] = useState(false);
  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const activeRoomId = activeRoom?.id || null;

  // Auto-bootstrap single unified Ziko room
  const initUnifiedRoom = async () => {
    try {
      const res = await apiFetch('/chats/rooms');
      const list: ChatRoomItem[] = res.rooms || [];
      let unified =
        list.find((r) => r.tutor_role === 'general') ||
        list.find((r) => r.subject === 'عام وشامل') ||
        list[0] ||
        null;

      if (!unified) {
        const created = await apiFetch('/chats/rooms', {
          method: 'POST',
          body: JSON.stringify({
            title: 'زيكو — مساعدك الذكي الشامل',
            subject: 'عام وشامل',
            category: 'general',
          }),
        });
        unified = created.room || null;
      }

      if (unified) {
        setActiveRoom(unified);
        const msgRes = await apiFetch(`/chats/rooms/${unified.id}/messages`);
        setMessages(msgRes.messages || []);
        setAttachments(msgRes.attachments || []);
        setStarredNotes(msgRes.starredNotes || []);
        if (msgRes.quizStats) setQuizStats(msgRes.quizStats);
      }
    } catch (err: any) {
      setChatError(err.message || 'تعذر تحميل محادثة زيكو');
    }
  };

  const loadAlarms = async () => {
    try {
      const res = await apiFetch('/alarms');
      setAlarms(res.alarms || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    initUnifiedRoom();
    loadAlarms();
  }, []);

  // Foreground smart alarm check every 15s
  useEffect(() => {
    const iv = setInterval(() => {
      const now = Date.now();
      for (const al of alarms) {
        if (!al.is_active || triggeredIdsRef.current.has(al.id)) continue;
        const t = new Date(al.trigger_at).getTime();
        if (!Number.isNaN(t) && now >= t && now - t <= 120000) {
          triggeredIdsRef.current.add(al.id);
          setRingingAlarm(al);
          playChime(true);
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            new Notification('منبه زيكو الذكي — يلا نذاكر', { body: al.title });
          }
          break;
        }
      }
    }, 15000);
    return () => clearInterval(iv);
  }, [alarms]);

  // Consume "افتح مع زيكو" request from Tab 1 Home Library
  useEffect(() => {
    if (!initialContextRequest || !activeRoomId) return;
    const key = `${initialContextRequest.title}::${initialContextRequest.prompt}`;
    if (consumedContextRef.current === key) return;
    consumedContextRef.current = key;
    setComposerText(initialContextRequest.prompt);
    onConsumeContextRequest?.();
  }, [initialContextRequest, activeRoomId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, streamingContent]);

  // Upload PDF / Document for RAG
  const handlePdfUpload = async (file: File) => {
    if (!activeRoomId || !file) return;
    if (file.size > 12 * 1024 * 1024) {
      setChatError('حجم الملف يجب ألا يتعدى 12 ميجابايت');
      return;
    }
    setChatError('');
    setIsUploading(true);
    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || '');
          const commaIdx = result.indexOf(',');
          resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
        };
        reader.onerror = () => reject(new Error('تعذر قراءة الملف'));
        reader.readAsDataURL(file);
      });

      const res = await apiFetch(`/chats/rooms/${activeRoomId}/upload`, {
        method: 'POST',
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type || 'application/pdf',
          base64Data,
          fileSize: file.size,
        }),
      });
      if (res.attachment) {
        setAttachments((prev) => [res.attachment, ...prev]);
        setPendingAttachment(res.attachment);
        setComposerText((prev) =>
          prev.trim() ? prev : `لخّص الملف المرفق (${file.name}) واستخرج أهم القوانين والنقط المتوقعة في الامتحان`
        );
      }
    } catch (err: any) {
      setChatError(err.message || 'فشل تحليل الملف المرفق');
    } finally {
      setIsUploading(false);
    }
  };

  // Pick Image for inline Homework Solver or Handwritten Grader
  const handleImagePick = (file: File, intent: 'solve' | 'grade') => {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      setChatError('حجم الصورة يجب ألا يتجاوز 8 ميجابايت');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const commaIdx = dataUrl.indexOf(',');
      const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
      setPendingImage({
        fileName: file.name,
        mimeType: file.type || 'image/jpeg',
        dataUrl,
        base64,
        forGrading: intent === 'grade',
      });
      if (!composerText.trim()) {
        setComposerText(
          intent === 'grade'
            ? 'صحح إجابتي المكتوبة بخط اليد في هذه الصورة بالتفصيل وأخبرني بالدرجة والملاحظات'
            : 'اشرح وحل السؤال الموجود في هذه الصورة خطوة بخطوة مع القانون المستخدم'
        );
      }
    };
    reader.readAsDataURL(file);
  };

  const sendMessageStream = async (
    textToSend: string,
    actionMode: 'normal' | 'summary' | 'quiz' | 'steps' | 'laws' | 'bank_question' | 'grade_photo' = 'normal'
  ) => {
    if (!activeRoomId || (!textToSend.trim() && !pendingImage) || isStreaming) return;
    setChatError('');

    const imgToUse = pendingImage;
    const attToUse = pendingAttachment;
    const finalMode = imgToUse?.forGrading && actionMode === 'normal' ? 'grade_photo' : actionMode;
    const cleanText =
      textToSend.trim() ||
      (finalMode === 'grade_photo'
        ? 'صحح إجابتي في الصورة خطوة بخطوة'
        : 'حل السؤال في الصورة خطوة بخطوة');

    setComposerText('');
    setPendingAttachment(null);
    setPendingImage(null);
    setIsStreaming(true);
    setStreamingContent('');

    const tempUserId = Date.now();
    const optimisticUserMsg: ChatMessageItem = {
      id: tempUserId,
      room_id: activeRoomId,
      user_id: user.id,
      sender: 'user',
      content: imgToUse ? `${cleanText}\n\n[صورة مرفقة: ${imgToUse.fileName}]` : cleanText,
      attachment_id: attToUse?.id || null,
      attachment_name: imgToUse?.fileName || attToUse?.file_name || '',
      attachment_type: imgToUse?.mimeType || attToUse?.mime_type || '',
      is_starred: 0,
      status: 'read',
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUserMsg]);

    try {
      const token = getToken();
      const resp = await fetch(`/api/v1/chats/rooms/${activeRoomId}/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          message: cleanText,
          actionMode: finalMode,
          attachmentId: attToUse?.id || null,
          attachmentName: attToUse?.file_name || '',
          attachmentType: attToUse?.mime_type || '',
          imageBase64: imgToUse?.base64 || undefined,
          mimeType: imgToUse?.mimeType || undefined,
        }),
      });

      if (!resp.ok || !resp.body) {
        const errJson = await resp.json().catch(() => ({}));
        throw new Error(errJson.error || 'تعذر الاتصال بالمساعد الذكي زيكو');
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const ev of events) {
          const line = ev.split('\n').find((l) => l.startsWith('data: '));
          if (!line) continue;
          try {
            const payload = JSON.parse(line.slice(6));
            if (payload.userMessage) {
              setMessages((prev) => prev.map((m) => (m.id === tempUserId ? payload.userMessage : m)));
            } else if (payload.alarmCreated) {
              setAlarms((prev) => [payload.alarmCreated, ...prev.filter((a) => a.id !== payload.alarmCreated.id)]);
              setAlarmNotice(`تم ضبط منبه زيكو: ${payload.alarmCreated.title}`);
            } else if (payload.delta) {
              accumulated += payload.delta;
              setStreamingContent(accumulated);
            } else if (payload.done && payload.aiMessage) {
              setMessages((prev) => [...prev, payload.aiMessage]);
              setStreamingContent('');
              if (typeof payload.dailyAiUsed === 'number') {
                onUserUpdate({ ...user, daily_ai_used: payload.dailyAiUsed });
              }
            } else if (payload.error) {
              setChatError(payload.error);
            }
          } catch {
            // partial JSON chunk
          }
        }
      }
    } catch (err: any) {
      setChatError(err.message || 'تعذر إتمام البث المباشر');
    } finally {
      setIsStreaming(false);
      setStreamingContent('');
    }
  };

  // Quick Pill 1: اختبرني سؤال
  const handleQuickQuiz = async () => {
    playSoftClick();
    if (!activeRoomId || isStreaming) return;
    try {
      const res = await apiFetch('/question-bank/random');
      const q: QuestionBankItem | null = res.question || null;
      if (q) {
        const quizPayload = JSON.stringify({
          question: q.question_text,
          options: q.options,
          correctIndex: q.correct_option,
          explanation: `${q.detailed_model_answer}${q.law_used ? ` — القانون: ${q.law_used}` : ''}`,
        });
        await sendMessageStream(
          `اختبرني في هذا السؤال من منهج تانية بكالوريا (${q.subject_id} — ${q.unit_name}):\n\n:::quiz\n${quizPayload}\n:::`,
          'bank_question'
        );
        return;
      }
    } catch {
      // fallback to AI generated question
    }
    await sendMessageStream('اختبرني بسؤال تفاعلي ذكي على مستوى امتحانات تانية بكالوريا 2026 في شعبتي', 'quiz');
  };

  // Quick Pill 2: صحح إجابتي بالصورة
  const handleQuickGradePhoto = () => {
    playSoftClick();
    if (pendingImage) {
      sendMessageStream(
        composerText.trim() || 'صحح إجابتي المكتوبة بخط اليد في الصورة واذكر الدرجة والأخطاء',
        'grade_photo'
      );
      return;
    }
    setImagePickIntent('grade');
    imageInputRef.current?.click();
  };

  // Quick Pill 3: اعمل منبه مذاكرة
  const handleQuickAlarm = () => {
    playSoftClick();
    setSideDrawer('alarms');
    if (!alarmInput.trim()) {
      setAlarmInput('فكرني بكره الساعة 5 العصر بمذاكرة الفيزياء والانجليزي');
    }
  };

  // Quick Pill 4: لخّص ملف
  const handleQuickSummarizeFile = () => {
    playSoftClick();
    if (pendingAttachment) {
      sendMessageStream(
        `لخّص الملف "${pendingAttachment.file_name}" في نقاط مركزة واستخرج أهم القوانين والتعريفات`,
        'summary'
      );
      return;
    }
    pdfInputRef.current?.click();
  };

  const handleToggleStarMessage = async (msgId: number) => {
    try {
      const res = await apiFetch(`/chats/messages/${msgId}/star`, { method: 'POST' });
      setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, is_starred: res.is_starred } : m)));
      if (res.starredNotes) setStarredNotes(res.starredNotes);
    } catch {
      // ignore
    }
  };

  const handleToggleVoice = async () => {
    if (isRecording) {
      recognitionRef.current?.stop?.();
      mediaRecorderRef.current?.stop?.();
      setIsRecording(false);
      return;
    }

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRec) {
      const rec = new SpeechRec();
      rec.lang = 'ar-EG';
      rec.interimResults = false;
      rec.onresult = (ev: any) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setComposerText((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = () => setIsRecording(false);
      rec.onend = () => setIsRecording(false);
      recognitionRef.current = rec;
      setIsRecording(true);
      rec.start();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      mr.ondataavailable = (e) => chunks.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onload = async () => {
          const b64 = String(reader.result || '').split(',')[1] || '';
          try {
            const res = await apiFetch('/chats/transcribe', {
              method: 'POST',
              body: JSON.stringify({ audioBase64: b64, mimeType: 'audio/webm' }),
            });
            if (res.text) setComposerText((prev) => (prev ? `${prev} ${res.text}` : res.text));
          } catch {
            // ignore
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = mr;
      setIsRecording(true);
      mr.start();
    } catch {
      setChatError('الميكروفون غير متاح أو لم يتم السماح بالوصول إليه');
    }
  };

  const handleCreateNaturalAlarm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alarmInput.trim()) return;
    playSoftClick();
    setAlarmNotice('');
    try {
      const res = await apiFetch('/alarms/parse', {
        method: 'POST',
        body: JSON.stringify({ text: alarmInput.trim(), autoCreate: true }),
      });
      if (res.alarm) {
        setAlarms((prev) => [res.alarm, ...prev]);
        setAlarmNotice(`تم ضبط المنبه: ${res.alarm.title}`);
        setAlarmInput('');
        if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
          Notification.requestPermission().catch(() => {});
        }
      } else {
        setAlarmNotice('اكتب وقتاً واضحاً مثل: "فكرني بكرة الساعة 6 الصبح بمراجعة التاريخ"');
      }
    } catch (err: any) {
      setAlarmNotice(err.message);
    }
  };

  const handleDownloadIcs = (alarm: UserAlarmItem) => {
    const start = new Date(alarm.trigger_at);
    const end = new Date(start.getTime() + 30 * 60000);
    const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//YallaNezaker//ZikoSmartAlarm//AR',
      'BEGIN:VEVENT',
      `UID:yn-alarm-${alarm.id}@yallanezaker.eg`,
      `DTSTAMP:${fmt(new Date())}`,
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      `SUMMARY:${alarm.title}`,
      'DESCRIPTION:تنبيه مذاكرة ذكي من منصة يلا نذاكر',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ziko-alarm-${alarm.id}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteAlarm = async (id: number) => {
    try {
      await apiFetch(`/alarms/${id}`, { method: 'DELETE' });
      setAlarms((prev) => prev.filter((a) => a.id !== id));
    } catch {
      // ignore
    }
  };

  const handleDeleteAttachment = async (attId: number) => {
    try {
      await apiFetch(`/chats/attachments/${attId}`, { method: 'DELETE' });
      setAttachments((prev) => prev.filter((a) => a.id !== attId));
      if (pendingAttachment?.id === attId) setPendingAttachment(null);
    } catch {
      // ignore
    }
  };

  const dailyLimit = user.is_premium ? 'غير محدود' : `${user.daily_ai_used || 0} / 25`;

  return (
    <div className="h-[calc(100vh-8.75rem)] lg:h-[calc(100vh-5.5rem)] flex gap-3 overflow-hidden" dir="rtl">
      {/* MAIN UNIFIED WHATSAPP CHAT COLUMN */}
      <section className="flex-1 flex flex-col bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_2px_8px_rgba(0,0,0,0.04)] overflow-hidden min-w-0">
        {/* Chat Top Header */}
        <div className="px-4 py-3 border-b border-[#E5E7EB] bg-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#E60000] text-white font-extrabold text-base flex items-center justify-center shrink-0">
              ز
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold text-[#1A1A1A] truncate">
                زيكو — معلمك الذكي الشامل
              </h1>
              <p className="text-[11px] font-medium text-[#666666] truncate">
                {track.nameAr}
                <span aria-hidden="true"> · </span>
                <span>{user.study_language === 'english' ? 'لغات EN' : 'عربي AR'}</span>
                <span aria-hidden="true"> · </span>
                <span>رسائل اليوم: {dailyLimit}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSideDrawer((s) => (s === 'alarms' ? 'none' : 'alarms'))}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition ${
                sideDrawer === 'alarms'
                  ? 'bg-[#E60000] border-[#E60000] text-white'
                  : 'bg-[#F4F5F7] border-[#E5E7EB] text-[#1A1A1A] hover:border-[#E60000]'
              }`}
            >
              <AlarmClock className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">المنبهات</span>
              <span className="tabular-nums">({alarms.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setSideDrawer((s) => (s === 'vault' ? 'none' : 'vault'))}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition ${
                sideDrawer === 'vault'
                  ? 'bg-[#E60000] border-[#E60000] text-white'
                  : 'bg-[#F4F5F7] border-[#E5E7EB] text-[#1A1A1A] hover:border-[#E60000]'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">المحفوظات</span>
              <span className="tabular-nums">({attachments.length + starredNotes.length})</span>
            </button>
          </div>
        </div>

        {/* Notice / Error Strip */}
        {(chatError || alarmNotice) && (
          <div className="px-4 py-2 bg-[#F4F5F7] border-b border-[#E5E7EB] flex items-center justify-between gap-2 text-xs font-semibold shrink-0">
            <span className={chatError ? 'text-[#CC0000]' : 'text-[#009900]'}>{chatError || alarmNotice}</span>
            <button
              type="button"
              onClick={() => {
                setChatError('');
                setAlarmNotice('');
              }}
              className="text-[#666666] hover:text-[#1A1A1A] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto bg-[#F4F5F7] p-3 sm:p-5 space-y-3">
          {messages.length === 0 && !isStreaming && (
            <div className="max-w-lg mx-auto my-8 bg-white rounded-2xl border border-[#E5E7EB] p-6 text-center space-y-2.5 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
              <div className="w-11 h-11 rounded-full bg-red-50 text-[#E60000] flex items-center justify-center mx-auto font-extrabold text-lg">
                ز
              </div>
              <h2 className="text-base font-extrabold text-[#1A1A1A]">
                أهلاً يا {user.name.split(' ')[0]}! أنا زيكو معلمك الشخصي
              </h2>
              <p className="text-xs text-[#666666] leading-relaxed">
                اسألني في أي مادة من موادك الأربعة ({track.nameAr})، ابعت صورة مسألة أو إجابة لتصحيحها، ارفع ملف PDF لشرحه وتلخيصه، أو اطلب مني أظبطلك منبه مذاكرة.
              </p>
            </div>
          )}

          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            return (
              <div key={msg.id} className={`flex ${isUser ? 'justify-start' : 'justify-end'}`}>
                <div
                  className={`max-w-[90%] sm:max-w-[78%] rounded-2xl px-4 py-3 border ${
                    isUser
                      ? 'bg-[#FEF2F2] border-red-200 text-[#1A1A1A] rounded-tr-sm'
                      : 'bg-white border-[#E5E7EB] text-[#1A1A1A] rounded-tl-sm shadow-[0_2px_6px_rgba(0,0,0,0.03)]'
                  }`}
                >
                  {msg.attachment_name && (
                    <div className="mb-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F4F5F7] border border-[#E5E7EB] text-[11px] font-bold text-[#1A1A1A]">
                      {msg.attachment_type?.startsWith('image/') ? (
                        <ImageIcon className="w-3.5 h-3.5 text-[#E60000]" />
                      ) : (
                        <FileText className="w-3.5 h-3.5 text-[#E60000]" />
                      )}
                      <span>{msg.attachment_name}</span>
                    </div>
                  )}

                  {isUser ? (
                    <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <RichMessageRenderer
                      content={msg.content}
                      roomId={activeRoomId || undefined}
                      subject={activeRoom?.subject || 'عام وشامل'}
                      onQuizAnswered={(st) => setQuizStats(st)}
                    />
                  )}

                  <div className="mt-2 pt-1.5 border-t border-black/5 flex items-center justify-between gap-3 text-[10px] text-[#666666]">
                    <div className="flex items-center gap-1.5">
                      <span>{formatTimeShort(msg.created_at)}</span>
                      {isUser && <CheckCheck className="w-3.5 h-3.5 text-[#E60000]" />}
                    </div>
                    {!isUser && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(msg.content).catch(() => {});
                            setCopiedId(msg.id);
                            setTimeout(() => setCopiedId(null), 1500);
                          }}
                          className="inline-flex items-center gap-1 hover:text-[#1A1A1A] cursor-pointer"
                          title="نسخ الإجابة"
                        >
                          {copiedId === msg.id ? <Check className="w-3 h-3 text-[#009900]" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedId === msg.id ? 'تم النسخ' : 'نسخ'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStarMessage(msg.id)}
                          className={`inline-flex items-center gap-1 cursor-pointer ${
                            msg.is_starred ? 'text-[#E60000] font-bold' : 'hover:text-[#1A1A1A]'
                          }`}
                          title="حفظ في الملاحظات"
                        >
                          <Star className={`w-3 h-3 ${msg.is_starred ? 'fill-[#E60000]' : ''}`} />
                          <span>{msg.is_starred ? 'محفوظة' : 'حفظ'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {isStreaming && (
            <div className="flex justify-end">
              <div className="max-w-[90%] sm:max-w-[78%] rounded-2xl rounded-tl-sm px-4 py-3 bg-white border border-[#E5E7EB] text-[#1A1A1A] shadow-[0_2px_6px_rgba(0,0,0,0.03)]">
                {streamingContent ? (
                  <RichMessageRenderer
                    content={streamingContent}
                    roomId={activeRoomId || undefined}
                    subject={activeRoom?.subject || 'عام وشامل'}
                    isStreaming
                  />
                ) : (
                  <p className="text-xs font-semibold text-[#666666]">زيكو يكتب الآن...</p>
                )}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Bottom Composer Area */}
        <div className="bg-white border-t border-[#E5E7EB] px-3 sm:px-4 py-2.5 space-y-2 shrink-0">
          {/* Pending Attachment or Image Preview */}
          {(pendingAttachment || pendingImage || isUploading) && (
            <div className="flex flex-wrap items-center gap-2">
              {isUploading && (
                <span className="px-3 py-1 rounded-lg bg-[#F4F5F7] border border-[#E5E7EB] text-xs font-semibold text-[#666666]">
                  جاري قراءة وتحليل الملف...
                </span>
              )}
              {pendingAttachment && (
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#F4F5F7] border border-[#E5E7EB] text-xs font-bold text-[#1A1A1A]">
                  <FileText className="w-3.5 h-3.5 text-[#E60000]" />
                  <span>{pendingAttachment.file_name}</span>
                  <button
                    type="button"
                    onClick={() => setPendingAttachment(null)}
                    className="text-[#666666] hover:text-[#E60000] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              {pendingImage && (
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-red-50 border border-red-200 text-xs font-bold text-[#1A1A1A]">
                  <img
                    src={pendingImage.dataUrl}
                    alt="صورة مرفقة"
                    className="w-7 h-7 rounded object-cover border border-[#E5E7EB]"
                  />
                  <span>{pendingImage.forGrading ? 'للتصحيح بالذكاء الاصطناعي' : pendingImage.fileName}</span>
                  <button
                    type="button"
                    onClick={() => setPendingImage(null)}
                    className="text-[#666666] hover:text-[#E60000] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 4 Quick Action Pills Above Input */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={handleQuickQuiz}
              disabled={isStreaming}
              className="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-red-50 border border-[#E5E7EB] hover:border-[#E60000] text-[11px] font-bold text-[#1A1A1A] cursor-pointer whitespace-nowrap shrink-0 transition"
            >
              اختبرني سؤال
            </button>
            <button
              type="button"
              onClick={handleQuickGradePhoto}
              disabled={isStreaming}
              className="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-red-50 border border-[#E5E7EB] hover:border-[#E60000] text-[11px] font-bold text-[#1A1A1A] cursor-pointer whitespace-nowrap shrink-0 transition"
            >
              صحح إجابتي بالصورة
            </button>
            <button
              type="button"
              onClick={handleQuickAlarm}
              className="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-red-50 border border-[#E5E7EB] hover:border-[#E60000] text-[11px] font-bold text-[#1A1A1A] cursor-pointer whitespace-nowrap shrink-0 transition"
            >
              اعمل منبه مذاكرة
            </button>
            <button
              type="button"
              onClick={handleQuickSummarizeFile}
              disabled={isStreaming || isUploading}
              className="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-red-50 border border-[#E5E7EB] hover:border-[#E60000] text-[11px] font-bold text-[#1A1A1A] cursor-pointer whitespace-nowrap shrink-0 transition"
            >
              لخّص ملف
            </button>
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessageStream(composerText, 'normal');
            }}
            className="flex items-center gap-2"
          >
            <input
              ref={pdfInputRef}
              type="file"
              accept=".pdf,.txt,.md,.csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handlePdfUpload(file);
                e.target.value = '';
              }}
            />
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImagePick(file, imagePickIntent);
                e.target.value = '';
              }}
            />

            <button
              type="button"
              onClick={() => pdfInputRef.current?.click()}
              disabled={isUploading}
              className="p-2.5 rounded-xl bg-[#F4F5F7] border border-[#E5E7EB] text-[#666666] hover:text-[#E60000] cursor-pointer shrink-0"
              title="إرفاق ملف PDF أو ملخص"
            >
              <Paperclip className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setImagePickIntent('solve');
                imageInputRef.current?.click();
              }}
              className="p-2.5 rounded-xl bg-[#F4F5F7] border border-[#E5E7EB] text-[#666666] hover:text-[#E60000] cursor-pointer shrink-0"
              title="تصوير أو رفع مسألة"
            >
              <Camera className="w-4 h-4" />
            </button>

            <input
              type="text"
              value={composerText}
              onChange={(e) => setComposerText(e.target.value)}
              placeholder="اسأل زيكو في أي درس أو اكتب: فكرني بكره الساعة 6..."
              className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-[#F4F5F7] border border-[#E5E7EB] text-xs sm:text-sm text-[#1A1A1A] placeholder:text-[#666666] focus:outline-none focus:border-[#E60000]"
            />

            <button
              type="button"
              onClick={handleToggleVoice}
              className={`p-2.5 rounded-xl border cursor-pointer shrink-0 ${
                isRecording
                  ? 'bg-[#E60000] border-[#E60000] text-white'
                  : 'bg-[#F4F5F7] border-[#E5E7EB] text-[#666666] hover:text-[#E60000]'
              }`}
              title="تسجيل صوتي"
            >
              {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <button
              type="submit"
              disabled={isStreaming || (!composerText.trim() && !pendingImage)}
              className="px-4 py-2.5 rounded-xl bg-[#E60000] hover:bg-[#B80000] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 transition"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">إرسال</span>
            </button>
          </form>
        </div>
      </section>

      {/* COLLAPSIBLE ALARMS & SAVED FILES SIDE PANEL */}
      {sideDrawer !== 'none' && (
        <aside className="w-80 shrink-0 bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_2px_8px_rgba(0,0,0,0.04)] flex flex-col overflow-hidden fixed inset-y-16 left-3 z-40 lg:static lg:inset-auto">
          <div className="px-4 py-3 border-b border-[#E5E7EB] flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#1A1A1A]">
              {sideDrawer === 'alarms' ? 'منبهات المذاكرة الذكية' : 'الملفات والملاحظات المحفوظة'}
            </h2>
            <button
              type="button"
              onClick={() => setSideDrawer('none')}
              className="p-1.5 rounded-lg bg-[#F4F5F7] text-[#666666] hover:text-[#1A1A1A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {sideDrawer === 'alarms' ? (
              <>
                <form onSubmit={handleCreateNaturalAlarm} className="space-y-2">
                  <label className="block text-xs font-bold text-[#1A1A1A]">
                    أضف منبه بلغة طبيعية
                  </label>
                  <input
                    type="text"
                    value={alarmInput}
                    onChange={(e) => setAlarmInput(e.target.value)}
                    placeholder="مثال: صحيني بكره 6 الصبح لمراجعة الكيمياء"
                    className="w-full px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#E5E7EB] text-xs text-[#1A1A1A]"
                  />
                  <button
                    type="submit"
                    className="w-full py-2 rounded-xl bg-[#E60000] hover:bg-[#B80000] text-white text-xs font-bold cursor-pointer transition"
                  >
                    ضبط المنبه الآن
                  </button>
                </form>

                <div className="space-y-2">
                  {alarms.length === 0 ? (
                    <p className="text-xs text-[#666666] text-center py-6">لا توجد منبهات مضبوطة حالياً.</p>
                  ) : (
                    alarms.map((al) => (
                      <div key={al.id} className="p-3 rounded-xl bg-[#F4F5F7] border border-[#E5E7EB] space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-[#1A1A1A]">{al.title}</p>
                            <p className="text-[11px] text-[#666666] mt-0.5">
                              {new Date(al.trigger_at).toLocaleString('ar-EG')}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteAlarm(al.id)}
                            className="text-[#666666] hover:text-[#CC0000] cursor-pointer"
                            title="حذف المنبه"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDownloadIcs(al)}
                          className="w-full py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-[11px] font-bold text-[#1A1A1A] hover:border-[#E60000] flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Calendar className="w-3.5 h-3.5 text-[#E60000]" />
                          <span>إضافة لتقويم الموبايل (.ics)</span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="p-3 rounded-xl bg-[#F4F5F7] border border-[#E5E7EB] flex items-center justify-between text-xs">
                  <span className="font-bold text-[#1A1A1A]">إحصائيات الكويز داخل زيكو</span>
                  <span className="font-extrabold text-[#E60000] tabular-nums">
                    {quizStats.correct} / {quizStats.total} ({quizStats.accuracyPct}%)
                  </span>
                </div>

                <div className="space-y-2">
                  <h3 className="text-xs font-extrabold text-[#1A1A1A]">الملفات المرفوعة ({attachments.length})</h3>
                  {attachments.length === 0 ? (
                    <p className="text-xs text-[#666666]">لم ترفع أي ملفات PDF بعد.</p>
                  ) : (
                    attachments.map((att) => (
                      <div key={att.id} className="p-2.5 rounded-xl bg-[#F4F5F7] border border-[#E5E7EB] flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setPendingAttachment(att)}
                          className="text-right text-xs font-bold text-[#1A1A1A] hover:text-[#E60000] truncate cursor-pointer"
                        >
                          {att.file_name}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAttachment(att.id)}
                          className="text-[#666666] hover:text-[#CC0000] cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <div className="space-y-2">
                  <h3 className="text-xs font-extrabold text-[#1A1A1A]">الملاحظات المميزة ({starredNotes.length})</h3>
                  {starredNotes.length === 0 ? (
                    <p className="text-xs text-[#666666]">اضغط "حفظ" تحت أي رد من زيكو لحفظه هنا.</p>
                  ) : (
                    starredNotes.map((note) => (
                      <div key={note.id} className="p-2.5 rounded-xl bg-[#F4F5F7] border border-[#E5E7EB] space-y-1">
                        <p className="text-xs font-bold text-[#E60000]">{note.title}</p>
                        <p className="text-[11px] text-[#666666] line-clamp-3">{note.content}</p>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        </aside>
      )}

      {/* FOREGROUND ALARM RINGING MODAL */}
      {ringingAlarm && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="max-w-sm w-full bg-white rounded-2xl border border-[#E5E7EB] p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-red-50 text-[#E60000] flex items-center justify-center mx-auto">
              <Bell className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-extrabold text-[#1A1A1A]">منبه المذاكرة الذكي</h3>
            <p className="text-sm font-bold text-[#E60000]">{ringingAlarm.title}</p>
            <button
              type="button"
              onClick={() => setRingingAlarm(null)}
              className="w-full py-2.5 rounded-xl bg-[#E60000] hover:bg-[#B80000] text-white text-xs font-bold cursor-pointer"
            >
              ابدأ المذاكرة الآن
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
