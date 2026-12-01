import React, { useEffect, useRef, useState } from 'react';
import {
  AlarmClock,
  Calculator,
  Camera,
  Check,
  Copy,
  FileText,
  Image as ImageIcon,
  Mic,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import {
  ChatAttachmentItem,
  ChatMessageItem,
  ChatRoomItem,
  QuestionBankItem,
  UserProfile,
} from '../types';
import { getTrackConfig } from '../constants/tracks';
import { apiFetch, getToken } from '../utils/api';
import { RichMessageRenderer } from './RichMessageRenderer';
import { playChime, playSoftClick } from '../utils/sound';

interface ZikoFloatingModalProps {
  user: UserProfile;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onUserUpdate: (u: UserProfile) => void;
  initialContextRequest?: { title: string; subject: string; prompt: string } | null;
  onConsumeContextRequest?: () => void;
}

interface PendingImageState {
  fileName: string;
  mimeType: string;
  dataUrl: string;
  base64: string;
  objectUrl?: string;
}

const SUGGESTION_CHIPS = [
  'لخّص لي أهم قوانين الفيزياء في نقاط مركزة',
  'اختبرني بسؤال متوقع على مستوى الامتحان',
  'اشرح لي خطوات حل مسائل الاتزان والمعايرة',
];

export const ZikoFloatingModal: React.FC<ZikoFloatingModalProps> = ({
  user,
  isOpen,
  onOpen,
  onClose,
  onUserUpdate,
  initialContextRequest,
  onConsumeContextRequest,
}) => {
  const track = getTrackConfig(user.track);
  const [activeRoom, setActiveRoom] = useState<ChatRoomItem | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [composerText, setComposerText] = useState('');
  const [plusMenuOpen, setPlusMenuOpen] = useState(false);

  const [pendingAttachment, setPendingAttachment] = useState<ChatAttachmentItem | null>(null);
  const [pendingImage, setPendingImage] = useState<PendingImageState | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [speakingId, setSpeakingId] = useState<number | null>(null);

  // Live Camera Capture Modal inside Ziko
  const [camCaptureOpen, setCamCaptureOpen] = useState(false);
  const camVideoRef = useRef<HTMLVideoElement | null>(null);
  const camStreamRef = useRef<MediaStream | null>(null);

  // Voice Recording Studio Bar
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordTimerRef = useRef<number | null>(null);
  const voiceTranscriptRef = useRef('');

  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const lastUserPromptRef = useRef<string>('');
  const consumedKeyRef = useRef<string>('');

  const activeRoomId = activeRoom?.id || null;

  useEffect(() => {
    if (!isOpen || activeRoomId) return;
    (async () => {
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
              title: 'زيكو — مساعد StudyHub الذكي',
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
        }
      } catch (err: any) {
        setErrorMsg(err?.message || 'تعذر فتح محادثة زيكو');
      }
    })();
  }, [isOpen, activeRoomId]);

  useEffect(() => {
    if (!initialContextRequest || !isOpen) return;
    const k = `${initialContextRequest.title}::${initialContextRequest.prompt}`;
    if (consumedKeyRef.current === k) return;
    consumedKeyRef.current = k;
    setComposerText(initialContextRequest.prompt);
    onConsumeContextRequest?.();
  }, [initialContextRequest, isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, streamingContent]);

  useEffect(() => {
    return () => {
      if (pendingImage?.objectUrl) URL.revokeObjectURL(pendingImage.objectUrl);
      if (camStreamRef.current) camStreamRef.current.getTracks().forEach((t) => t.stop());
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const clearPendingImage = () => {
    if (pendingImage?.objectUrl) URL.revokeObjectURL(pendingImage.objectUrl);
    setPendingImage(null);
  };

  const handleImagePick = (file: File) => {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      setErrorMsg('حجم الصورة يجب ألا يتعدى 8 ميجابايت');
      return;
    }
    clearPendingImage();
    const objectUrl = URL.createObjectURL(file);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const idx = dataUrl.indexOf(',');
      setPendingImage({
        fileName: file.name,
        mimeType: file.type || 'image/jpeg',
        dataUrl,
        base64: idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl,
        objectUrl,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleOpenLiveCamera = async () => {
    playSoftClick();
    setPlusMenuOpen(false);
    setErrorMsg('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      camStreamRef.current = stream;
      setCamCaptureOpen(true);
      setTimeout(() => {
        if (camVideoRef.current) {
          camVideoRef.current.srcObject = stream;
          camVideoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      imageInputRef.current?.click();
    }
  };

  const handleSnapCameraPhoto = () => {
    const vid = camVideoRef.current;
    if (!vid) return;
    playSoftClick();
    const c = document.createElement('canvas');
    c.width = vid.videoWidth || 640;
    c.height = vid.videoHeight || 480;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.drawImage(vid, 0, 0, c.width, c.height);
      const dataUrl = c.toDataURL('image/jpeg', 0.85);
      const idx = dataUrl.indexOf(',');
      clearPendingImage();
      setPendingImage({
        fileName: `cam-${Date.now()}.jpg`,
        mimeType: 'image/jpeg',
        dataUrl,
        base64: idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl,
      });
    }
    if (camStreamRef.current) {
      camStreamRef.current.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
    }
    setCamCaptureOpen(false);
  };

  const handlePdfUpload = async (file: File) => {
    if (!activeRoomId || !file) return;
    setPlusMenuOpen(false);
    setErrorMsg('');
    setIsUploading(true);
    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => {
          const res = String(r.result || '');
          const i = res.indexOf(',');
          resolve(i >= 0 ? res.slice(i + 1) : res);
        };
        r.onerror = () => reject(new Error('تعذر قراءة الملف'));
        r.readAsDataURL(file);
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
        setPendingAttachment(res.attachment);
        if (!composerText.trim()) {
          setComposerText(`لخّص ملف "${file.name}" واستخرج أهم القوانين والنقاط المتوقعة.`);
        }
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'فشل رفع الملف');
    } finally {
      setIsUploading(false);
    }
  };

  const sendMessage = async (
    rawText: string,
    mode: 'normal' | 'quiz' | 'bank_question' = 'normal'
  ) => {
    if (!activeRoomId || (!rawText.trim() && !pendingImage) || isStreaming) return;
    playSoftClick();
    setErrorMsg('');
    setPlusMenuOpen(false);

    const imgToSend = pendingImage;
    const attToSend = pendingAttachment;
    const text = rawText.trim() || 'اشرح وحل السؤال الموجود في هذه الصورة خطوة بخطوة';
    lastUserPromptRef.current = text;

    setComposerText('');
    clearPendingImage();
    setPendingAttachment(null);
    setIsStreaming(true);
    setStreamingContent('');

    const tempId = Date.now();
    const optimistic: ChatMessageItem = {
      id: tempId,
      room_id: activeRoomId,
      user_id: user.id,
      sender: 'user',
      content: text,
      attachment_id: attToSend?.id || null,
      attachment_name: imgToSend?.fileName || attToSend?.file_name || '',
      attachment_type: imgToSend?.mimeType || attToSend?.mime_type || '',
      is_starred: 0,
      status: 'read',
      created_at: new Date().toISOString(),
    };
    setMessages((p) => [...p, optimistic]);

    try {
      const token = getToken();
      const resp = await fetch(`/api/v1/chats/rooms/${activeRoomId}/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          message: text,
          actionMode: mode,
          attachmentId: attToSend?.id || null,
          attachmentName: attToSend?.file_name || '',
          attachmentType: attToSend?.mime_type || '',
          imageBase64: imgToSend?.base64 || undefined,
          mimeType: imgToSend?.mimeType || undefined,
        }),
      });

      if (!resp.ok || !resp.body) {
        const errJson = await resp.json().catch(() => ({}));
        throw new Error(errJson.error || 'تعذر الاتصال بالمساعد زيكو');
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      let acc = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const evs = buf.split('\n\n');
        buf = evs.pop() || '';
        for (const ev of evs) {
          const line = ev.split('\n').find((l) => l.startsWith('data: '));
          if (!line) continue;
          try {
            const payload = JSON.parse(line.slice(6));
            if (payload.userMessage) {
              setMessages((p) => p.map((m) => (m.id === tempId ? payload.userMessage : m)));
            } else if (payload.delta) {
              acc += payload.delta;
              setStreamingContent(acc);
            } else if (payload.done && payload.aiMessage) {
              setMessages((p) => [...p, payload.aiMessage]);
              setStreamingContent('');
              if (typeof payload.dailyAiUsed === 'number') {
                onUserUpdate({ ...user, daily_ai_used: payload.dailyAiUsed });
              }
            } else if (payload.error) {
              setErrorMsg(payload.error);
            }
          } catch {
            // partial JSON
          }
        }
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'حدث خطأ أثناء الاتصال بزيكو');
    } finally {
      setIsStreaming(false);
      setStreamingContent('');
    }
  };

  const handleQuickInteractiveQuiz = async () => {
    playSoftClick();
    if (!activeRoomId || isStreaming) return;
    try {
      const res = await apiFetch('/question-bank/random');
      const q: QuestionBankItem | null = res.question || null;
      if (q) {
        const payload = JSON.stringify({
          question: q.question_text,
          options: q.options,
          correctIndex: q.correct_option,
          explanation: `${q.detailed_model_answer}${q.law_used ? ` — القانون: ${q.law_used}` : ''}`,
        });
        await sendMessage(
          `اختبرني بسؤال تفاعلي (${q.subject_id} — ${q.unit_name}):\n\n:::quiz\n${payload}\n:::`,
          'bank_question'
        );
        return;
      }
    } catch {
      // fallback
    }
    await sendMessage('اختبرني بسؤال تفاعلي على مستوى الامتحان النهائي', 'quiz');
  };

  const handleToggleSpeech = (msg: ChatMessageItem) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    playSoftClick();
    if (speakingId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const cleanText = msg.content.replace(/:::[\s\S]*?:::/g, '').replace(/[*#`$]/g, '');
    const utter = new SpeechSynthesisUtterance(cleanText);
    utter.lang = 'ar-EG';
    utter.rate = 1.02;
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    setSpeakingId(msg.id);
    window.speechSynthesis.speak(utter);
  };

  const stopRecordingInternal = (sendResult: boolean) => {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    recognitionRef.current?.stop?.();
    mediaRecorderRef.current?.stop?.();
    setIsRecording(false);
    setRecordSeconds(0);
    if (sendResult && voiceTranscriptRef.current.trim()) {
      const t = voiceTranscriptRef.current.trim();
      voiceTranscriptRef.current = '';
      sendMessage(t, 'normal');
    } else {
      voiceTranscriptRef.current = '';
    }
  };

  const startVoiceStudio = async () => {
    playSoftClick();
    setErrorMsg('');
    voiceTranscriptRef.current = '';
    setRecordSeconds(0);

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRec) {
      const rec = new SpeechRec();
      rec.lang = 'ar-EG';
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (ev: any) => {
        let full = '';
        for (let i = 0; i < ev.results.length; i++) {
          full += ev.results[i][0].transcript + ' ';
        }
        voiceTranscriptRef.current = full.trim();
      };
      rec.onerror = () => setIsRecording(false);
      recognitionRef.current = rec;
      setIsRecording(true);
      recordTimerRef.current = window.setInterval(() => setRecordSeconds((s) => s + 1), 1000);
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
            if (res.text) {
              setComposerText((p) => (p ? `${p} ${res.text}` : res.text));
            }
          } catch {
            // ignore
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = mr;
      setIsRecording(true);
      recordTimerRef.current = window.setInterval(() => setRecordSeconds((s) => s + 1), 1000);
      mr.start();
    } catch {
      setErrorMsg('الميكروفون غير متاح في هذا المتصفح.');
    }
  };

  return (
    <>
      {/* FLOATING 3D SPARKLE LAUNCHER BUTTON (Outside 5 Tabs) */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => {
            playSoftClick();
            onOpen();
          }}
          aria-label="افتح المساعد الذكي زيكو"
          className="fixed bottom-20 left-4 lg:bottom-6 lg:left-6 z-40 btn-3d btn-3d-primary px-4 py-3 rounded-full flex items-center gap-2 shadow-2xl"
        >
          <Sparkles className="w-5 h-5 text-[#22D3EE]" />
          <span className="text-xs sm:text-sm font-extrabold">اسأل زيكو AI</span>
        </button>
      )}

      {/* GEMINI-STYLE ZIKO AI STUDIO MODAL */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5"
          dir="rtl"
          onClick={onClose}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl h-[90vh] max-h-[820px] card-3d flex flex-col overflow-hidden"
          >
            {/* Minimal Gemini Studio Header */}
            <header className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#4F46E5] via-[#6366F1] to-[#06B6D4] text-white flex items-center justify-center shadow-md">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-extrabold">زيكو AI — استوديو الفهم الذكي</h2>
                  <p className="text-[11px] font-bold text-[#475569] dark:text-slate-400">
                    {track.nameAr} · {user.is_premium ? 'VIP غير محدود' : `${user.daily_ai_used || 0}/25 اليوم`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  playSoftClick();
                  onClose();
                }}
                className="btn-3d btn-3d-ghost p-2"
                aria-label="إغلاق زيكو"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            {errorMsg && (
              <div className="px-4 py-2 bg-red-500/10 border-b border-red-500/30 text-xs font-bold text-red-600 dark:text-red-300 flex items-center justify-between">
                <span>{errorMsg}</span>
                <button type="button" onClick={() => setErrorMsg('')} className="cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Chat Feed */}
            <div className="flex-1 overflow-y-auto wa-chat-bg p-4 sm:p-6 space-y-4">
              {messages.length === 0 && !isStreaming && (
                <div className="max-w-lg mx-auto my-8 text-center space-y-5">
                  <div className="w-14 h-14 mx-auto rounded-3xl bg-gradient-to-br from-[#4F46E5] to-[#06B6D4] text-white flex items-center justify-center shadow-xl">
                    <Sparkles className="w-7 h-7" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-display text-xl sm:text-2xl font-extrabold">
                      أهلاً يا {user.name.split(' ')[0]}! هنساعدك تفهم إيه النهاردة؟
                    </h3>
                    <p className="text-xs text-[#475569] dark:text-slate-400">
                      صور مسألة، ارفع PDF، سجّل سؤالك بالصوت، أو جرّب الأسئلة السريعة أدناه.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {SUGGESTION_CHIPS.map((chip, idx) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() =>
                          idx === 1 ? handleQuickInteractiveQuiz() : sendMessage(chip, 'normal')
                        }
                        className="btn-3d btn-3d-ghost px-3.5 py-2 text-xs font-extrabold"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg) => {
                const isUser = msg.sender === 'user';
                return (
                  <div key={msg.id} className={`flex ${isUser ? 'justify-start' : 'justify-end'}`}>
                    <div
                      className={`max-w-[90%] sm:max-w-[82%] rounded-2xl px-4 py-3 border ${
                        isUser
                          ? 'bg-[#4F46E5] text-white border-[#4338CA] rounded-tr-sm shadow-md'
                          : 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-slate-100 border-slate-200 dark:border-slate-700 rounded-tl-sm shadow-sm'
                      }`}
                    >
                      {msg.attachment_name && (
                        <div className="mb-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-black/15 text-[11px] font-bold">
                          {msg.attachment_type?.startsWith('image/') ? (
                            <ImageIcon className="w-3.5 h-3.5" />
                          ) : (
                            <FileText className="w-3.5 h-3.5" />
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
                          onQuizAnswered={(st) => {
                            playChime(true);
                            onUserUpdate({ ...user, xp_weekly: (user.xp_weekly || 0) + 15 });
                            void st;
                          }}
                        />
                      )}

                      {!isUser && (
                        <div className="mt-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-700/70 flex flex-wrap items-center gap-3 text-[11px] font-bold text-[#475569] dark:text-slate-400">
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(msg.content).catch(() => {});
                              setCopiedId(msg.id);
                              setTimeout(() => setCopiedId(null), 1500);
                            }}
                            className="inline-flex items-center gap-1 hover:text-[#4F46E5] dark:hover:text-[#22D3EE] cursor-pointer"
                          >
                            {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedId === msg.id ? 'تم النسخ' : 'نسخ'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleSpeech(msg)}
                            className={`inline-flex items-center gap-1 cursor-pointer ${
                              speakingId === msg.id ? 'text-[#10B981]' : 'hover:text-[#4F46E5] dark:hover:text-[#22D3EE]'
                            }`}
                          >
                            {speakingId === msg.id ? <Square className="w-3 h-3 fill-current" /> : <Volume2 className="w-3.5 h-3.5" />}
                            <span>{speakingId === msg.id ? 'إيقاف الصوت' : 'قراءة صوتية'}</span>
                          </button>

                          <button
                            type="button"
                            disabled={isStreaming || !lastUserPromptRef.current}
                            onClick={() => sendMessage(lastUserPromptRef.current, 'normal')}
                            className="inline-flex items-center gap-1 hover:text-[#4F46E5] dark:hover:text-[#22D3EE] cursor-pointer disabled:opacity-40"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>إعادة الشرح</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {isStreaming && (
                <div className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-tl-sm px-4 py-3 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 shadow-sm">
                    {streamingContent ? (
                      <RichMessageRenderer content={streamingContent} isStreaming />
                    ) : (
                      <span className="text-xs font-bold text-[#4F46E5] dark:text-[#22D3EE]">
                        زيكو يفكر ويكتب الإجابة...
                      </span>
                    )}
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Live Camera Snapshot Modal */}
            {camCaptureOpen && (
              <div className="p-4 bg-slate-950 border-t border-slate-800 space-y-3">
                <video ref={camVideoRef} muted playsInline className="w-full max-h-56 rounded-2xl object-cover bg-black" />
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleSnapCameraPhoto}
                    className="btn-3d btn-3d-emerald px-5 py-2 text-xs font-extrabold inline-flex items-center gap-1.5"
                  >
                    <Camera className="w-4 h-4" />
                    <span>التقاط المسألة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (camStreamRef.current) camStreamRef.current.getTracks().forEach((t) => t.stop());
                      setCamCaptureOpen(false);
                    }}
                    className="btn-3d btn-3d-ghost px-4 py-2 text-xs font-extrabold"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            )}

            {/* GEMINI FLOATING PILL COMPOSER BAR */}
            <footer className="p-3 sm:p-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5 shrink-0 relative">
              {/* Thumbnail / Attachment Chip Preview */}
              {(pendingImage || pendingAttachment || isUploading) && (
                <div className="flex flex-wrap items-center gap-2">
                  {isUploading && (
                    <span className="px-3 py-1 rounded-xl bg-[#EDF1F8] dark:bg-[#1E293B] text-xs font-bold">
                      جاري قراءة الملف...
                    </span>
                  )}
                  {pendingImage && (
                    <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-2xl bg-[#EDF1F8] dark:bg-[#1E293B] border border-[#4F46E5]/40 text-xs font-bold">
                      <img src={pendingImage.dataUrl} alt="صورة مرفقة" className="w-8 h-8 rounded-lg object-cover" />
                      <span className="max-w-[140px] truncate">{pendingImage.fileName}</span>
                      <button type="button" onClick={clearPendingImage} className="text-red-500 cursor-pointer">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  {pendingAttachment && (
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-[#EDF1F8] dark:bg-[#1E293B] border border-[#10B981]/40 text-xs font-bold">
                      <FileText className="w-3.5 h-3.5 text-[#10B981]" />
                      <span className="max-w-[160px] truncate">{pendingAttachment.file_name}</span>
                      <button type="button" onClick={() => setPendingAttachment(null)} className="text-red-500 cursor-pointer">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* "+" Multimodal Popover */}
              {plusMenuOpen && (
                <div className="absolute bottom-20 right-4 z-30 card-3d p-2 grid grid-cols-2 gap-2 w-64 shadow-2xl">
                  <button
                    type="button"
                    onClick={handleOpenLiveCamera}
                    className="p-2.5 rounded-xl hover:bg-[#EDF1F8] dark:hover:bg-[#1E293B] text-xs font-extrabold flex items-center gap-2 cursor-pointer"
                  >
                    <Camera className="w-4 h-4 text-[#4F46E5] dark:text-[#22D3EE]" />
                    <span>الكاميرا</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPlusMenuOpen(false);
                      imageInputRef.current?.click();
                    }}
                    className="p-2.5 rounded-xl hover:bg-[#EDF1F8] dark:hover:bg-[#1E293B] text-xs font-extrabold flex items-center gap-2 cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4 text-[#10B981]" />
                    <span>الاستوديو</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPlusMenuOpen(false);
                      pdfInputRef.current?.click();
                    }}
                    className="p-2.5 rounded-xl hover:bg-[#EDF1F8] dark:hover:bg-[#1E293B] text-xs font-extrabold flex items-center gap-2 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-[#F59E0B]" />
                    <span>ملف PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPlusMenuOpen(false);
                      setComposerText((p) => `${p}${p ? '\n' : ''}حل المعادلة التالية بالخطوات: $x^2 - 5x + 6 = 0$`);
                    }}
                    className="p-2.5 rounded-xl hover:bg-[#EDF1F8] dark:hover:bg-[#1E293B] text-xs font-extrabold flex items-center gap-2 cursor-pointer"
                  >
                    <Calculator className="w-4 h-4 text-[#06B6D4]" />
                    <span>معادلة / كود</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPlusMenuOpen(false);
                      handleQuickInteractiveQuiz();
                    }}
                    className="col-span-2 p-2.5 rounded-xl bg-[#4F46E5]/10 text-[#4F46E5] dark:text-[#22D3EE] text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <AlarmClock className="w-4 h-4" />
                    <span>اختبرني سؤال تفاعلي (+15 XP)</span>
                  </button>
                </div>
              )}

              <input
                ref={pdfInputRef}
                type="file"
                accept=".pdf,.txt,.md,.csv"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handlePdfUpload(f);
                  e.target.value = '';
                }}
              />
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImagePick(f);
                  e.target.value = '';
                }}
              />

              {/* Morphing Bar: Voice Waveform Studio OR Floating Pill Prompt Bar */}
              {isRecording ? (
                <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-full bg-[#4F46E5]/10 border border-[#4F46E5]">
                  <button
                    type="button"
                    onClick={() => stopRecordingInternal(false)}
                    className="px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 text-red-500 text-xs font-extrabold cursor-pointer"
                  >
                    إلغاء
                  </button>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 h-6">
                      {[0.1, 0.25, 0.4, 0.15, 0.35, 0.2].map((delay, i) => (
                        <span
                          key={i}
                          className="w-1 h-5 rounded-full bg-[#4F46E5] dark:bg-[#22D3EE] wave-bar"
                          style={{ animationDelay: `${delay}s` }}
                        />
                      ))}
                    </div>
                    <span className="text-xs font-extrabold tabular-nums">
                      {String(Math.floor(recordSeconds / 60)).padStart(2, '0')}:
                      {String(recordSeconds % 60).padStart(2, '0')}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => stopRecordingInternal(true)}
                    className="btn-3d btn-3d-emerald px-4 py-1.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>إرسال</span>
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendMessage(composerText, 'normal');
                  }}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-full bg-[#EDF1F8] dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 focus-within:border-[#4F46E5]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      playSoftClick();
                      setPlusMenuOpen((o) => !o);
                    }}
                    aria-label="إرفاق وسائط"
                    className="w-10 h-10 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[#4F46E5] dark:text-[#22D3EE] shrink-0 cursor-pointer"
                  >
                    <Plus className={`w-4 h-4 transition-transform ${plusMenuOpen ? 'rotate-45' : ''}`} />
                  </button>

                  <input
                    type="text"
                    value={composerText}
                    onChange={(e) => setComposerText(e.target.value)}
                    placeholder="اسأل زيكو في أي درس أو ارفع مسألة..."
                    className="flex-1 min-w-0 bg-transparent px-2 text-xs sm:text-sm outline-none placeholder:text-[#475569] dark:placeholder:text-slate-400"
                  />

                  <button
                    type="button"
                    onClick={startVoiceStudio}
                    aria-label="تسجيل صوتي"
                    className="w-10 h-10 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[#475569] dark:text-slate-300 hover:text-[#4F46E5] shrink-0 cursor-pointer"
                  >
                    <Mic className="w-4 h-4" />
                  </button>

                  <button
                    type="submit"
                    disabled={isStreaming || (!composerText.trim() && !pendingImage)}
                    className="btn-3d btn-3d-primary px-4 h-10 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">إرسال</span>
                  </button>
                </form>
              )}
            </footer>
          </div>
        </div>
      )}
    </>
  );
};
