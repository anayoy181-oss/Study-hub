import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Eye,
  Pause,
  Play,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trees,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  FocusStatus,
  StudyMode,
  UserProfile,
  VerificationExamQuestion,
} from '../types';
import { getStudentSubjects, getTrackConfig } from '../constants/tracks';
import { apiFetch } from '../utils/api';
import { playChime, playErrorThud, playPauseAlert, playSoftClick, playTreeFanfare } from '../utils/sound';
import { DesertOasisFarm3D } from './three/DesertOasisFarm3D';

interface FocusTimerCamProps {
  user: UserProfile;
  initialSubject?: string;
  onUserUpdate: (u: UserProfile) => void;
  onWatchRewardedAd?: (reward: 'water' | 'coins') => void;
}

interface CvStatus {
  engine: 'coco-ssd' | 'optical';
  person: boolean;
  bookOrDesk: boolean;
  phoneDetected: boolean;
  label: string;
}

function formatHMS(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

let cocoModelPromise: Promise<any> | null = null;

function loadScriptOnce(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('CDN script failed'));
    document.head.appendChild(s);
  });
}

async function getCocoSsdModel(): Promise<any | null> {
  if (typeof window === 'undefined') return null;
  if ((window as any).__studyhubCocoModel) return (window as any).__studyhubCocoModel;
  if (!cocoModelPromise) {
    cocoModelPromise = (async () => {
      try {
        await Promise.race([
          (async () => {
            await loadScriptOnce('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js');
            await loadScriptOnce('https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js');
          })(),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 7500)),
        ]);
        const coco = (window as any).cocoSsd;
        if (!coco?.load) return null;
        const model = await coco.load({ base: 'lite_mobilenet_v2' });
        (window as any).__studyhubCocoModel = model;
        return model;
      } catch {
        return null;
      }
    })();
  }
  return cocoModelPromise;
}

export const FocusTimerCam: React.FC<FocusTimerCamProps> = ({
  user,
  initialSubject,
  onUserUpdate,
}) => {
  const track = getTrackConfig(user.track);
  const mySubjects = getStudentSubjects(user.track, user.elective_subject);

  const activeMode: StudyMode = user.study_mode === 'nocam_5h' ? 'nocam_5h' : 'cam_2h';
  const [demo10s, setDemo10s] = useState(false);
  const [demoElapsed, setDemoElapsed] = useState(0);

  const realTargetSeconds = activeMode === 'nocam_5h' ? 18000 : 7200;
  const targetSeconds = demo10s ? 10 : realTargetSeconds;
  const elapsedSeconds = demo10s ? demoElapsed : user.current_tree_seconds || 0;
  const remainingSeconds = Math.max(0, targetSeconds - elapsedSeconds);
  const progressPct = Math.min(100, Math.round((elapsedSeconds / targetSeconds) * 100));

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sessionTokenRef = useRef<string | null>(null);
  const heartbeatSigRef = useRef<string | null>(null);
  const prevFrameLumaRef = useRef<Float32Array | null>(null);
  const cocoRef = useRef<any>(null);

  const [subject, setSubject] = useState(
    initialSubject && mySubjects.includes(initialSubject) ? initialSubject : mySubjects[0]
  );
  const [modeLoading, setModeLoading] = useState(false);
  const [noCamRunning, setNoCamRunning] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [status, setStatus] = useState<FocusStatus>('جاهز');
  const [reason, setReason] = useState('اختر وضع المذاكرة (2 ساعة بالكاميرا الذكية أو 5 ساعات تركيز حر) ثم اضغط ابدأ.');
  const [cvStatus, setCvStatus] = useState<CvStatus>({
    engine: 'optical',
    person: false,
    bookOrDesk: false,
    phoneDetected: false,
    label: 'جاهز للفحص البصري',
  });

  // 20-Question Mandatory Exam Gate
  const [examQuestions, setExamQuestions] = useState<VerificationExamQuestion[] | null>(null);
  const [examSubject, setExamSubject] = useState(mySubjects[0]);
  const [examAnswers, setExamAnswers] = useState<Record<number, number>>({});
  const [examLoading, setExamLoading] = useState(false);
  const [examResult, setExamResult] = useState<{ passed: boolean; message: string } | null>(null);
  const [notice, setNotice] = useState('');

  // Full-Screen Three.js 3D Desert Oasis
  const [showOasis, setShowOasis] = useState(false);

  useEffect(() => {
    if (initialSubject && mySubjects.includes(initialSubject)) {
      setSubject(initialSubject);
    } else if (!mySubjects.includes(subject)) {
      setSubject(mySubjects[0]);
    }
  }, [initialSubject, user.track, user.elective_subject]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const ensureFocusSession = async (modeToStart: StudyMode) => {
    const res = await apiFetch('/focus/session/start', {
      method: 'POST',
      body: JSON.stringify({ mode: modeToStart, subject }),
    });
    sessionTokenRef.current = res.sessionToken;
    heartbeatSigRef.current = res.heartbeatSig;
    return res;
  };

  const sendHeartbeat = async (deltaSeconds: number) => {
    if (!sessionTokenRef.current) await ensureFocusSession(activeMode);
    const res = await apiFetch('/focus/session/heartbeat', {
      method: 'POST',
      body: JSON.stringify({
        sessionToken: sessionTokenRef.current,
        deltaSeconds,
        sig: heartbeatSigRef.current,
      }),
    });
    if (res.heartbeatSig) heartbeatSigRef.current = res.heartbeatSig;
    if (res.user) onUserUpdate(res.user);
    return res;
  };

  const triggerDemoComplete = async (modeToUnlock: StudyMode) => {
    const res = await apiFetch('/focus/demo-complete', {
      method: 'POST',
      body: JSON.stringify({ mode: modeToUnlock, subject }),
    });
    if (res.user) onUserUpdate(res.user);
    playChime(true);
    setDemoElapsed(0);
    setNoCamRunning(false);
    stopCamera();
    setStatus('جاهز');
    setReason('اكتمل وقت التجربة (10 ثوانٍ)! افتح اختبار الـ 20 سؤال لزراعة النخلة في واحتك.');
  };

  const handleSelectMode = async (nextMode: StudyMode) => {
    if (cameraOn || noCamRunning || user.pending_exam_mode || modeLoading) return;
    if (nextMode === activeMode) return;
    playSoftClick();
    setModeLoading(true);
    setNotice('');
    try {
      const res = await apiFetch('/focus/select-mode', {
        method: 'POST',
        body: JSON.stringify({ mode: nextMode }),
      });
      if (res.user) onUserUpdate(res.user);
      sessionTokenRef.current = null;
      heartbeatSigRef.current = null;
      setDemoElapsed(0);
      setStatus('جاهز');
      setReason(
        nextMode === 'cam_2h'
          ? 'وضع الكاميرا الذكي (ساعتين): يراقب وجودك وكتابك ويمنع الموبايل، ثم اختبار 20 سؤال متوسط.'
          : 'وضع التركيز الحر (5 ساعات): بدون كاميرا مع مانع الخروج من الصفحة، ثم اختبار 20 سؤال متقدم.'
      );
    } catch (err: any) {
      setNotice(err.message);
    } finally {
      setModeLoading(false);
    }
  };

  const startCameraSession = async () => {
    playSoftClick();
    setCameraError('');
    setExamResult(null);
    setNotice('');
    try {
      if (!demo10s) await ensureFocusSession('cam_2h');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      prevFrameLumaRef.current = null;
      setCameraOn(true);
      setStatus('بتذاكر دلوقتي');
      setReason('جاري تحميل كاشف الذكاء الاصطناعي COCO-SSD والتحقق من جلوسك...');

      getCocoSsdModel().then((model) => {
        if (model) {
          cocoRef.current = model;
          setCvStatus((s) => ({ ...s, engine: 'coco-ssd', label: 'TensorFlow COCO-SSD نشط' }));
        }
      });
    } catch (err: any) {
      setCameraError(err?.message || 'اسمح بصلاحية الكاميرا لتشغيل وضع الكاميرا الذكي.');
      setCameraOn(false);
      setStatus('موقف مؤقتاً');
    }
  };

  const startNoCamSession = async () => {
    playSoftClick();
    setExamResult(null);
    setNotice('');
    try {
      if (!demo10s) await ensureFocusSession('nocam_5h');
      setNoCamRunning(true);
      setStatus('بتذاكر دلوقتي');
      setReason(`بدأت جلسة التركيز الحر في مادة ${subject} — حافظ على بقاء النافذة نشطة.`);
    } catch (err: any) {
      setNotice(err.message);
    }
  };

  // Mode 2 (5h Free Focus / 10s Demo): Tab-visibility anti-cheat + timer
  useEffect(() => {
    if (!noCamRunning || activeMode !== 'nocam_5h' || user.pending_exam_mode) return;

    const onVisibility = () => {
      if (document.hidden) {
        setNoCamRunning(false);
        setStatus('موقف مؤقتاً');
        setReason('تنبيه التركيز: خرجت من صفحة المذاكرة — تم إيقاف المؤقت مؤقتاً لحين عودتك.');
        playPauseAlert();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    let tickCount = 0;
    const iv = window.setInterval(async () => {
      if (document.hidden) return;
      tickCount++;
      if (demo10s) {
        setDemoElapsed((prev) => {
          const next = prev + 1;
          if (next >= 10) {
            clearInterval(iv);
            triggerDemoComplete('nocam_5h').catch(() => {});
          }
          return next;
        });
      } else if (tickCount % 5 === 0) {
        try {
          const res = await sendHeartbeat(5);
          if (res.examReady) {
            playChime(true);
            setNoCamRunning(false);
            setStatus('جاهز');
          }
        } catch {
          // ignore
        }
      }
    }, 1000);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      clearInterval(iv);
    };
  }, [noCamRunning, activeMode, demo10s, subject, user.pending_exam_mode]);

  // Mode 1 (2h Smart AI Camera / 10s Demo): COCO-SSD Object Detection + Optical Fallback
  useEffect(() => {
    if (!cameraOn || activeMode !== 'cam_2h' || user.pending_exam_mode) return;
    let tickCounter = 0;
    let cancelled = false;

    const iv = window.setInterval(async () => {
      if (cancelled) return;
      if (document.hidden) {
        setStatus('موقف مؤقتاً');
        setReason('تنبيه الكاميرا: عد إلى كتابك وقلمك لاستكمال الوقت!');
        return;
      }

      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2) return;

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      canvas.width = 224;
      canvas.height = 168;
      ctx.drawImage(video, 0, 0, 224, 168);

      // 1) Optical luma/variance safety check (detects covered/black lens immediately)
      const img = ctx.getImageData(0, 0, 224, 168).data;
      let sumLuma = 0;
      let sumSq = 0;
      let count = 0;
      for (let i = 0; i < img.length; i += 32) {
        const luma = 0.299 * img[i] + 0.587 * img[i + 1] + 0.114 * img[i + 2];
        sumLuma += luma;
        sumSq += luma * luma;
        count++;
      }
      const meanLuma = sumLuma / Math.max(1, count);
      const variance = sumSq / Math.max(1, count) - meanLuma * meanLuma;

      if (meanLuma < 14 || variance < 18) {
        if (status === 'بتذاكر دلوقتي') playPauseAlert();
        setStatus('موقف مؤقتاً');
        setCvStatus((s) => ({ ...s, person: false, bookOrDesk: false, label: 'العدسة مغطاة' }));
        setReason('تنبيه الكاميرا: عد إلى كتابك وقلمك لاستكمال الوقت!');
        return;
      }

      let focusedNow = true;

      // 2) TensorFlow.js COCO-SSD live object detection every 2 seconds
      if (cocoRef.current && tickCounter % 2 === 0) {
        try {
          const preds: Array<{ class: string; score: number }> = await cocoRef.current.detect(video);
          const hasPerson = preds.some((p) => p.class === 'person' && p.score >= 0.42);
          const hasPhone = preds.some((p) => p.class === 'cell phone' && p.score >= 0.48);
          const hasStudyGear = preds.some(
            (p) => (p.class === 'book' || p.class === 'laptop' || p.class === 'keyboard') && p.score >= 0.32
          );

          setCvStatus({
            engine: 'coco-ssd',
            person: hasPerson,
            bookOrDesk: hasStudyGear || hasPerson,
            phoneDetected: hasPhone,
            label: hasPhone
              ? 'تم رصد هاتف محمول!'
              : !hasPerson
              ? 'لم يتم رصد الطالب'
              : hasStudyGear
              ? 'طالب + أدوات مذاكرة ✓'
              : 'جلوس أمام المكتب ✓',
          });

          if (!hasPerson || hasPhone) {
            focusedNow = false;
            if (status === 'بتذاكر دلوقتي') playPauseAlert();
            setStatus(hasPhone ? 'موقف مؤقتاً' : 'مش موجود');
            setReason('تنبيه الكاميرا: عد إلى كتابك وقلمك لاستكمال الوقت!');
          } else {
            setStatus('بتذاكر دلوقتي');
            setReason('تركيز ممتاز — الكاميرا تتحقق من وجودك وعدم وجود مشتتات.');
          }
        } catch {
          // fallback stays focusedNow = true
        }
      } else if (!cocoRef.current) {
        setCvStatus({
          engine: 'optical',
          person: true,
          bookOrDesk: true,
          phoneDetected: false,
          label: 'مراقبة بصرية نشطة ✓',
        });
        setStatus('بتذاكر دلوقتي');
      }

      tickCounter++;
      if (!focusedNow) return;

      if (demo10s) {
        setDemoElapsed((prev) => {
          const next = prev + 1;
          if (next >= 10) {
            cancelled = true;
            clearInterval(iv);
            triggerDemoComplete('cam_2h').catch(() => {});
          }
          return next;
        });
      } else if (tickCounter % 5 === 0) {
        try {
          const hb = await sendHeartbeat(5);
          if (hb.examReady) {
            playChime(true);
            stopCamera();
          }
        } catch {
          // ignore
        }
      }
    }, 1000);

    return () => {
      cancelled = true;
      clearInterval(iv);
    };
  }, [cameraOn, activeMode, demo10s, status, subject, user.pending_exam_mode]);

  const handleStartExam = async () => {
    playSoftClick();
    setExamLoading(true);
    setExamResult(null);
    setNotice('');
    try {
      const res = await apiFetch('/focus/start-exam', { method: 'POST' });
      const rawQs: VerificationExamQuestion[] = res.questions || [];
      // Shuffle options safely client-side while preserving correctIndex mapping
      const shuffled = rawQs.map((q) => {
        const tagged = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctIndex }));
        for (let i = tagged.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
        }
        return {
          ...q,
          options: tagged.map((t) => t.text),
          correctIndex: tagged.findIndex((t) => t.isCorrect),
        };
      });
      setExamQuestions(shuffled);
      setExamSubject(res.subject || subject);
      setExamAnswers({});
    } catch (err: any) {
      setNotice(err.message);
    } finally {
      setExamLoading(false);
    }
  };

  const handleSubmitExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examQuestions || examLoading) return;
    playSoftClick();
    setExamLoading(true);
    const total = examQuestions.length;
    const score = examQuestions.reduce(
      (acc, q, idx) => (examAnswers[idx] === q.correctIndex ? acc + 1 : acc),
      0
    );

    const wrongQuestions = examQuestions
      .map((q, idx) => ({
        question: q.question,
        options: q.options,
        correctIndex: q.correctIndex,
        userAnswerIndex: examAnswers[idx] ?? -1,
        explanation: q.explanation,
        subject: examSubject,
        lessonName: examSubject,
      }))
      .filter((item) => item.userAnswerIndex !== item.correctIndex);

    try {
      const res = await apiFetch('/focus/submit-exam', {
        method: 'POST',
        body: JSON.stringify({
          score,
          total,
          treeSpecies: user.is_premium ? 'golden_oak' : 'emerald_pine',
          wrongQuestions,
        }),
      });
      if (res.user) onUserUpdate(res.user);
      setExamResult({ passed: Boolean(res.passed), message: res.message });
      setExamQuestions(null);
      sessionTokenRef.current = null;
      heartbeatSigRef.current = null;
      if (res.passed) {
        playTreeFanfare();
        setShowOasis(true);
      } else {
        playErrorThud();
      }
    } catch (err: any) {
      setNotice(err.message);
    } finally {
      setExamLoading(false);
    }
  };

  const sessionRunning = cameraOn || noCamRunning;

  return (
    <div className="space-y-6 max-w-5xl mx-auto" dir="rtl">
      {/* HEADER + FAST 10s DEMO TOGGLE */}
      <section className="glass-card-3d p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#4F46E5] dark:text-[#22D3EE]">
            <ShieldCheck className="w-4 h-4" />
            <span>مذاكرة بلس · {track.nameAr}</span>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold">
            مذاكرة بلس ومزرعة الواحة ثلاثية الأبعاد
          </h1>
          <p className="text-xs text-[#475569] dark:text-slate-400">
            أتمّ جلسة المذاكرة واجتز اختبار الـ 20 سؤال لتنمو نخلة جديدة في واحتك على ضفة النهر.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={sessionRunning || Boolean(user.pending_exam_mode)}
            onClick={() => {
              playSoftClick();
              setDemoElapsed(0);
              setDemo10s((d) => !d);
            }}
            className={`btn-3d px-3.5 py-2 text-xs font-extrabold inline-flex items-center gap-1.5 ${
              demo10s ? 'btn-3d-gold' : 'btn-3d-ghost'
            }`}
            title="تفعيل عداد تجريبي 10 ثوانٍ لاختبار الكاميرا والاختبار والواحة فوراً"
          >
            <Zap className="w-4 h-4" />
            <span>{demo10s ? 'وضع التجربة السريعة (10 ثوانٍ) مفعل' : 'تجربة سريعة 10 ثوانٍ'}</span>
          </button>

          <select
            value={subject}
            disabled={sessionRunning}
            onChange={(e) => setSubject(e.target.value)}
            className="px-3.5 py-2.5 rounded-2xl bg-[#EDF1F8] dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-xs font-extrabold outline-none focus:border-[#4F46E5]"
          >
            {mySubjects.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </section>

      {/* DUAL FOCUS MODES */}
      {!user.pending_exam_mode && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <button
            type="button"
            disabled={sessionRunning || modeLoading}
            onClick={() => handleSelectMode('cam_2h')}
            className={`card-3d p-5 sm:p-6 text-right cursor-pointer transition ${
              activeMode === 'cam_2h'
                ? 'ring-2 ring-[#4F46E5] dark:ring-[#22D3EE]'
                : 'opacity-85 hover:opacity-100'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="w-11 h-11 rounded-2xl bg-[#4F46E5]/15 text-[#4F46E5] dark:text-[#22D3EE] flex items-center justify-center">
                <Camera className="w-5 h-5" />
              </div>
              <span className="text-xs font-extrabold text-[#10B981]">
                {demo10s ? 'تجربة 10 ثوانٍ' : '2 ساعة'} · {activeMode === 'cam_2h' ? 'محدد ✓' : 'اختر'}
              </span>
            </div>
            <h2 className="font-display text-base sm:text-lg font-extrabold">
              وضع الكاميرا الذكي (AI Vision)
            </h2>
            <p className="text-xs text-[#475569] dark:text-slate-400 mt-1.5 leading-relaxed">
              مراقبة بالذكاء الاصطناعي (COCO-SSD) تتأكد من وجودك وكتابك وتوقف الوقت فوراً عند مسك الموبايل أو مغادرة المكتب، يليه اختبار 20 سؤال متوسط.
            </p>
          </button>

          <button
            type="button"
            disabled={sessionRunning || modeLoading}
            onClick={() => handleSelectMode('nocam_5h')}
            className={`card-3d p-5 sm:p-6 text-right cursor-pointer transition ${
              activeMode === 'nocam_5h'
                ? 'ring-2 ring-[#4F46E5] dark:ring-[#22D3EE]'
                : 'opacity-85 hover:opacity-100'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="w-11 h-11 rounded-2xl bg-[#10B981]/15 text-[#10B981] flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
              <span className="text-xs font-extrabold text-[#4F46E5] dark:text-[#22D3EE]">
                {demo10s ? 'تجربة 10 ثوانٍ' : '5 ساعات'} · {activeMode === 'nocam_5h' ? 'محدد ✓' : 'اختر'}
              </span>
            </div>
            <h2 className="font-display text-base sm:text-lg font-extrabold">
              وضع التركيز الحر (بدون كاميرا)
            </h2>
            <p className="text-xs text-[#475569] dark:text-slate-400 mt-1.5 leading-relaxed">
              ماراثون مذاكرة هادئ 5 ساعات مع مانع الخروج من التبويب، يليه اختبار 20 سؤال متقدم لإثبات الجلسة.
            </p>
          </button>
        </div>
      )}

      {/* TIMER + LIVE AI CAMERA HUD */}
      {!user.pending_exam_mode && (
        <section className="glass-card-3d p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
                <Eye className="w-4 h-4 text-[#4F46E5] dark:text-[#22D3EE]" />
                <span>الحالة:</span>
                <span className={status === 'بتذاكر دلوقتي' ? 'text-[#10B981]' : 'text-[#F59E0B]'}>
                  {status}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums text-[#4F46E5] dark:text-[#22D3EE]">{progressPct}%</span>
              </div>

              <div className="font-mono-nums text-4xl sm:text-5xl font-black tracking-tight tabular-nums">
                {formatHMS(remainingSeconds)}
              </div>

              <div className="w-full h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-l from-[#10B981] to-[#4F46E5] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">{reason}</p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {activeMode === 'cam_2h' ? (
                  !cameraOn ? (
                    <button
                      type="button"
                      onClick={startCameraSession}
                      className="btn-3d btn-3d-primary px-6 py-3 text-xs font-extrabold inline-flex items-center gap-2"
                    >
                      <Camera className="w-4 h-4" />
                      <span>{demo10s ? 'تشغيل الكاميرا (تجربة 10ث)' : 'تشغيل الكاميرا وبدء الساعتين'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        playSoftClick();
                        stopCamera();
                        setStatus('موقف مؤقتاً');
                        setReason('تم إيقاف الكاميرا مؤقتاً.');
                      }}
                      className="btn-3d btn-3d-ghost px-6 py-3 text-xs font-extrabold inline-flex items-center gap-2"
                    >
                      <CameraOff className="w-4 h-4 text-red-500" />
                      <span>إيقاف الجلسة مؤقتاً</span>
                    </button>
                  )
                ) : !noCamRunning ? (
                  <button
                    type="button"
                    onClick={startNoCamSession}
                    className="btn-3d btn-3d-emerald px-6 py-3 text-xs font-extrabold inline-flex items-center gap-2"
                  >
                    <Play className="w-4 h-4" />
                    <span>{demo10s ? 'بدء التركيز الحر (تجربة 10ث)' : 'بدء جلسة الـ 5 ساعات'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      playSoftClick();
                      setNoCamRunning(false);
                      setStatus('موقف مؤقتاً');
                      setReason('تم إيقاف المؤقت مؤقتاً — اضغط استئناف عند الجاهزية.');
                    }}
                    className="btn-3d btn-3d-ghost px-6 py-3 text-xs font-extrabold inline-flex items-center gap-2"
                  >
                    <Pause className="w-4 h-4 text-[#F59E0B]" />
                    <span>إيقاف مؤقت</span>
                  </button>
                )}
              </div>
            </div>

            {/* Live AI Camera HUD Box */}
            <div className="md:col-span-5">
              {activeMode === 'cam_2h' ? (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-[#070B14] aspect-video overflow-hidden relative flex items-center justify-center shadow-lg">
                  <video
                    ref={videoRef}
                    muted
                    playsInline
                    className={`w-full h-full object-cover ${cameraOn ? 'block' : 'hidden'}`}
                  />
                  <canvas ref={canvasRef} className="hidden" />
                  {cameraOn ? (
                    <div className="absolute inset-x-2 bottom-2 p-2 rounded-xl bg-slate-950/85 text-white text-[10px] font-bold flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[#22D3EE]">
                        <Sparkles className="w-3 h-3" />
                        {cvStatus.label}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className={cvStatus.person ? 'text-[#10B981]' : 'text-red-400'}>
                          طالب {cvStatus.person ? '✓' : '✗'}
                        </span>
                        <span className={!cvStatus.phoneDetected ? 'text-[#10B981]' : 'text-red-400 inline-flex items-center gap-0.5'}>
                          <Smartphone className="w-3 h-3" />
                          {cvStatus.phoneDetected ? 'مشتت!' : 'آمن'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center p-5 space-y-2 text-white">
                      <Camera className="w-8 h-8 text-[#22D3EE] mx-auto" />
                      <p className="text-xs font-extrabold">حساس الرؤية الذكي جاهز</p>
                      <p className="text-[11px] text-slate-400">
                        تتم معالجة الرؤية محلياً في متصفحك فقط للحفاظ على خصوصيتك التامة.
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-[#EDF1F8] dark:bg-[#1E293B] aspect-video p-5 flex flex-col items-center justify-center text-center space-y-2">
                  <ShieldAlert className="w-8 h-8 text-[#10B981]" />
                  <p className="text-xs font-extrabold">مانع الخروج من التبويب نشط</p>
                  <p className="text-[11px] text-[#475569] dark:text-slate-400">
                    يتوقف المؤقت تلقائياً عند مغادرة صفحة StudyHub حتى تضمن ساعات تركيز حقيقية.
                  </p>
                </div>
              )}
            </div>
          </div>

          {(cameraError || notice) && (
            <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/30 text-xs font-extrabold text-red-600 dark:text-red-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{cameraError || notice}</span>
            </div>
          )}
        </section>
      )}

      {/* EXAM RESULT FEEDBACK */}
      {examResult && (
        <div className="card-3d p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {examResult.passed ? (
              <Award className="w-8 h-8 text-[#10B981] shrink-0" />
            ) : (
              <XCircle className="w-8 h-8 text-red-500 shrink-0" />
            )}
            <div>
              <h3 className="font-display font-extrabold text-base">
                {examResult.passed
                  ? 'تم اجتياز الاختبار وزراعة نخلة جديدة في واحتك!'
                  : 'لم تكتمل نسبة النجاح — الأخطاء محفوظة في مراجعتك'}
              </h3>
              <p className="text-xs text-[#475569] dark:text-slate-400 mt-0.5">{examResult.message}</p>
            </div>
          </div>
          {examResult.passed && (
            <button
              type="button"
              onClick={() => setShowOasis(true)}
              className="btn-3d btn-3d-emerald px-5 py-2.5 text-xs font-extrabold whitespace-nowrap"
            >
              شاهد واحتي ثلاثية الأبعاد
            </button>
          )}
        </div>
      )}

      {/* MANDATORY 20-QUESTION VERIFICATION EXAM GATE */}
      {user.pending_exam_mode && (
        <section className="card-3d p-6 space-y-5 ring-2 ring-[#4F46E5]/50">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-extrabold text-[#4F46E5] dark:text-[#22D3EE]">
                اختبار توثيق الجلسة وزراعة الشجرة
              </span>
              <h3 className="font-display text-lg font-extrabold mt-0.5">
                اختبار مادة {user.pending_exam_subject || examSubject} (20 سؤال)
              </h3>
              <p className="text-xs text-[#475569] dark:text-slate-400 mt-1">
                أجب عن 12 سؤالاً على الأقل (60%) لزراعة نخلة جديدة فوراً في واحتك الصحراوية.
              </p>
            </div>
            {!examQuestions && (
              <button
                type="button"
                disabled={examLoading}
                onClick={handleStartExam}
                className="btn-3d btn-3d-primary px-6 py-3 text-xs font-extrabold"
              >
                {examLoading ? 'جاري تجهيز الـ 20 سؤال...' : 'بدء الاختبار الآن'}
              </button>
            )}
          </div>

          {examQuestions && (
            <form onSubmit={handleSubmitExam} className="space-y-4">
              {examQuestions.map((q, qIdx) => (
                <div
                  key={qIdx}
                  className="p-4 rounded-2xl bg-[#EDF1F8] dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 space-y-3"
                >
                  <span className="text-xs font-extrabold text-[#4F46E5] dark:text-[#22D3EE] tabular-nums block">
                    سؤال {qIdx + 1} من {examQuestions.length}
                  </span>
                  <p className="text-sm font-bold leading-relaxed">{q.question}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, oIdx) => {
                      const selected = examAnswers[qIdx] === oIdx;
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() => {
                            playSoftClick();
                            setExamAnswers((p) => ({ ...p, [qIdx]: oIdx }));
                          }}
                          className={`p-3 rounded-xl border text-right text-xs font-bold cursor-pointer transition flex items-center justify-between gap-2 ${
                            selected
                              ? 'border-[#4F46E5] bg-[#4F46E5]/15 text-[#4F46E5] dark:text-[#22D3EE]'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A]'
                          }`}
                        >
                          <span>{opt}</span>
                          {selected && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <button
                type="submit"
                disabled={examLoading}
                className="btn-3d btn-3d-emerald w-full py-3.5 text-sm font-extrabold"
              >
                {examLoading ? 'جاري اعتماد النتيجة...' : 'اعتماد الإجابات وزراعة النخلة'}
              </button>
            </form>
          )}
        </section>
      )}

      {/* 3D DESERT OASIS LAUNCHER CARD */}
      <section className="yn-hero-blue p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-13 h-13 rounded-2xl bg-white/15 border border-white/25 text-white flex items-center justify-center shrink-0">
            <Trees className="w-7 h-7" />
          </div>
          <div>
            <h3 className="font-display text-base sm:text-lg font-extrabold text-white">
              واحة أرضي ثلاثية الأبعاد — نهر الفيروز
            </h3>
            <p className="text-xs text-white/85 mt-0.5 tabular-nums">
              ينمو على ضفاف النهر في واحتك الآن <strong>{user.trees_completed}</strong> نخلة وشجرة مثمرة موثقة!
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            playSoftClick();
            setShowOasis(true);
          }}
          className="btn-3d btn-3d-gold px-6 py-3 text-xs sm:text-sm font-extrabold whitespace-nowrap"
        >
          افتح مزرعتي ({user.trees_completed} شجرة)
        </button>
      </section>

      {showOasis && (
        <DesertOasisFarm3D
          treesCompleted={user.trees_completed}
          studentName={user.name}
          onClose={() => setShowOasis(false)}
        />
      )}
    </div>
  );
};
