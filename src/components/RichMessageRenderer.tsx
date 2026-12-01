import React, { useMemo, useState } from 'react';
import katex from 'katex';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  HelpCircle,
  Layers,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../utils/api';
import { QuizAttemptStats } from '../types';

interface RichMessageRendererProps {
  content: string;
  roomId?: number;
  subject?: string;
  isStreaming?: boolean;
  demoMode?: boolean;
  onQuizAnswered?: (stats: QuizAttemptStats) => void;
}

interface ParsedQuizData {
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

interface ParsedFlashcardData {
  front: string;
  back: string;
  hint?: string;
}

type Segment =
  | { type: 'markdown'; text: string }
  | { type: 'code'; lang: string; code: string }
  | { type: 'quiz'; raw: string }
  | { type: 'steps'; raw: string }
  | { type: 'flashcard'; raw: string };

function renderLatexToHtml(expr: string, displayMode: boolean): string {
  try {
    return katex.renderToString(expr.trim(), {
      displayMode,
      throwOnError: false,
      strict: false,
    });
  } catch {
    return expr;
  }
}

function renderInlineWithMathAndMarkdown(text: string, keyPrefix: string): React.ReactNode[] {
  // Split out inline math ($...$), inline code (`...`), bold (**...**), and italic (*...*)
  const tokenRegex = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|`[^`\n]+`|\*\*[^*\n]+?\*\*|\*[^*\n]+?\*)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (token.startsWith('$$') && token.endsWith('$$')) {
      const html = renderLatexToHtml(token.slice(2, -2), true);
      parts.push(
        <div
          key={key}
          dir="ltr"
          className="my-2 overflow-x-auto rounded-xl bg-[#F4F5F7] border border-[#E5E7EB] px-3 py-2 text-center text-[#1A1A1A]"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    } else if (token.startsWith('$') && token.endsWith('$')) {
      const html = renderLatexToHtml(token.slice(1, -1), false);
      parts.push(
        <span
          key={key}
          dir="ltr"
          className="inline-block align-middle mx-0.5 text-[#B80000]"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={key}
          dir="ltr"
          className="px-1.5 py-0.5 mx-0.5 rounded bg-[#F4F5F7] border border-[#E5E7EB] font-mono text-[12px] text-[#B80000]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={key} className="font-bold text-[#1A1A1A]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={key} className="italic text-[#666666]">
          {token.slice(1, -1)}
        </em>
      );
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

function splitContentIntoSegments(content: string): Segment[] {
  const segments: Segment[] = [];
  const blockRegex = /```(\w*)\n([\s\S]*?)```|:::(quiz|steps|flashcard)\s*\n([\s\S]*?):::/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = blockRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'markdown', text: content.slice(lastIndex, match.index) });
    }
    if (match[1] !== undefined) {
      segments.push({ type: 'code', lang: match[1] || 'text', code: match[2] });
    } else if (match[3] === 'quiz') {
      segments.push({ type: 'quiz', raw: match[4] });
    } else if (match[3] === 'steps') {
      segments.push({ type: 'steps', raw: match[4] });
    } else if (match[3] === 'flashcard') {
      segments.push({ type: 'flashcard', raw: match[4] });
    }
    lastIndex = blockRegex.lastIndex;
  }

  if (lastIndex < content.length) {
    const rest = content.slice(lastIndex);
    // Check for an unclosed :::quiz or ``` block while streaming
    const openQuizIdx = rest.indexOf(':::quiz');
    const openStepsIdx = rest.indexOf(':::steps');
    const openCodeIdx = rest.indexOf('```');
    const candidates = [
      openQuizIdx >= 0 ? { idx: openQuizIdx, type: 'quiz' as const } : null,
      openStepsIdx >= 0 ? { idx: openStepsIdx, type: 'steps' as const } : null,
      openCodeIdx >= 0 ? { idx: openCodeIdx, type: 'code' as const } : null,
    ].filter(Boolean) as Array<{ idx: number; type: 'quiz' | 'steps' | 'code' }>;

    if (candidates.length > 0) {
      candidates.sort((a, b) => a.idx - b.idx);
      const first = candidates[0];
      if (first.idx > 0) {
        segments.push({ type: 'markdown', text: rest.slice(0, first.idx) });
      }
      const tail = rest.slice(first.idx);
      if (first.type === 'code') {
        const nl = tail.indexOf('\n');
        const lang = nl > 3 ? tail.slice(3, nl).trim() : 'code';
        const codeBody = nl > -1 ? tail.slice(nl + 1) : '';
        segments.push({ type: 'code', lang, code: codeBody });
      } else {
        segments.push({ type: first.type, raw: tail.replace(/^:::(quiz|steps)\s*/, '') });
      }
    } else {
      segments.push({ type: 'markdown', text: rest });
    }
  }

  return segments;
}

const CodeBlockCard: React.FC<{ lang: string; code: string }> = ({ lang, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div dir="ltr" className="my-2.5 rounded-xl overflow-hidden border border-[#E5E7EB] bg-[#1A1A1A] text-white">
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#111111] border-b border-white/10 text-[11px] font-mono text-gray-300">
        <span className="uppercase tracking-wider">{lang || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 text-gray-200 hover:text-white transition cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-xs leading-relaxed font-mono text-gray-100">
        <code>{code}</code>
      </pre>
    </div>
  );
};

const StepsAccordionCard: React.FC<{ raw: string }> = ({ raw }) => {
  const [open, setOpen] = useState(true);
  const lines = raw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  let title = 'خطوات الحل النموذجي';
  const stepLines: string[] = [];
  for (const line of lines) {
    if (line.startsWith('عنوان:')) {
      title = line.replace('عنوان:', '').trim() || title;
    } else {
      stepLines.push(line);
    }
  }

  return (
    <div className="my-2.5 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-[#E60000] cursor-pointer hover:bg-white transition"
      >
        <span className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{title}</span>
        </span>
        {open ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
      </button>
      {open && (
        <div className="px-3.5 pb-3 pt-2 space-y-1.5 text-xs sm:text-[13px] text-[#1A1A1A] bg-white border-t border-[#E5E7EB]">
          {stepLines.map((step, i) => (
            <div key={i} className="leading-relaxed">
              {renderInlineWithMathAndMarkdown(step, `step-${i}`)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const InteractiveQuizCard: React.FC<{
  raw: string;
  roomId?: number;
  subject?: string;
  isStreaming?: boolean;
  demoMode?: boolean;
  onQuizAnswered?: (stats: QuizAttemptStats) => void;
}> = ({ raw, roomId, subject, isStreaming, demoMode, onQuizAnswered }) => {
  const [selected, setSelected] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const parsed = useMemo<ParsedQuizData | null>(() => {
    try {
      const cleaned = raw.trim();
      const firstBrace = cleaned.indexOf('{');
      const lastBrace = cleaned.lastIndexOf('}');
      if (firstBrace === -1 || lastBrace === -1) return null;
      const obj = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      if (!obj.question || !Array.isArray(obj.options) || obj.options.length < 2) return null;
      return {
        question: String(obj.question),
        options: obj.options.map((o: any) => String(o)),
        correctIndex: Number(obj.correctIndex ?? 0),
        explanation: obj.explanation ? String(obj.explanation) : '',
      };
    } catch {
      return null;
    }
  }, [raw]);

  if (!parsed) {
    return (
      <div className="my-2.5 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] p-3 text-xs text-[#666666]">
        {isStreaming ? 'جاري تجهيز السؤال التفاعلي...' : raw}
      </div>
    );
  }

  const handleSelect = async (idx: number) => {
    if (selected !== null || submitting) return;
    setSelected(idx);
    if (demoMode || !roomId) return;

    setSubmitting(true);
    try {
      const res = await apiFetch('/chats/quiz-attempt', {
        method: 'POST',
        body: JSON.stringify({
          roomId,
          subject: subject || 'عام',
          questionText: parsed.question,
          selectedIndex: idx,
          correctIndex: parsed.correctIndex,
          explanation: parsed.explanation || '',
        }),
      });
      if (res?.quizStats && onQuizAnswered) {
        onQuizAnswered(res.quizStats);
      }
    } catch {
      // non-fatal
    } finally {
      setSubmitting(false);
    }
  };

  const letters = ['أ', 'ب', 'ج', 'د'];

  return (
    <div className="my-3 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#E60000]">
          <HelpCircle className="w-3.5 h-3.5" />
          <span>سؤال تفاعلي</span>
        </span>
        {selected !== null && (
          <span
            className={`text-[11px] font-bold ${
              selected === parsed.correctIndex ? 'text-[#009900]' : 'text-[#CC0000]'
            }`}
          >
            {selected === parsed.correctIndex ? 'إجابة صحيحة (+10 نقاط)' : 'راجع التعليل النموذجي'}
          </span>
        )}
      </div>

      <div className="text-sm font-bold text-[#1A1A1A] leading-relaxed">
        {renderInlineWithMathAndMarkdown(parsed.question, 'quiz-q')}
      </div>

      <div className="grid grid-cols-1 gap-1.5">
        {parsed.options.map((opt, idx) => {
          const isChosen = selected === idx;
          const isCorrect = idx === parsed.correctIndex;
          const revealed = selected !== null;

          let btnStyle =
            'border-[#E5E7EB] bg-white text-[#1A1A1A] hover:border-[#E60000]';
          if (revealed) {
            if (isCorrect) {
              btnStyle = 'border-[#009900] bg-emerald-50 text-[#007A00] font-semibold';
            } else if (isChosen) {
              btnStyle = 'border-[#CC0000] bg-red-50 text-[#B80000]';
            } else {
              btnStyle = 'border-[#E5E7EB] bg-white/60 text-[#666666]';
            }
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={revealed}
              onClick={() => handleSelect(idx)}
              className={`w-full text-right px-3 py-2 rounded-lg border text-xs sm:text-[13px] flex items-center justify-between gap-2 transition ${
                revealed ? 'cursor-default' : 'cursor-pointer'
              } ${btnStyle}`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span className="w-5 h-5 rounded-md bg-[#F4F5F7] border border-[#E5E7EB] text-[11px] font-bold text-[#1A1A1A] flex items-center justify-center shrink-0">
                  {letters[idx] || idx + 1}
                </span>
                <span className="leading-snug">{renderInlineWithMathAndMarkdown(opt, `quiz-opt-${idx}`)}</span>
              </span>
              {revealed && isCorrect && <CheckCircle2 className="w-4 h-4 text-[#009900] shrink-0" />}
              {revealed && isChosen && !isCorrect && <XCircle className="w-4 h-4 text-[#CC0000] shrink-0" />}
            </button>
          );
        })}
      </div>

      {selected !== null && parsed.explanation && (
        <div className="rounded-lg bg-white border border-[#E5E7EB] p-2.5 text-xs text-[#1A1A1A] leading-relaxed">
          <span className="font-bold text-[#E60000]">تحليل الإجابة النموذجية: </span>
          {renderInlineWithMathAndMarkdown(parsed.explanation, 'quiz-exp')}
        </div>
      )}
    </div>
  );
};

const FlashcardInlineCard: React.FC<{ raw: string }> = ({ raw }) => {
  const [flipped, setFlipped] = useState(false);

  const card = useMemo<ParsedFlashcardData>(() => {
    try {
      const obj = JSON.parse(raw.trim());
      return {
        front: String(obj.front || obj.question || ''),
        back: String(obj.back || obj.answer || ''),
        hint: obj.hint ? String(obj.hint) : '',
      };
    } catch {
      const lines = raw.split('\n').map((l) => l.trim()).filter(Boolean);
      return {
        front: lines[0] || raw,
        back: lines.slice(1).join(' — ') || 'اضغط لعرض الإجابة',
      };
    }
  }, [raw]);

  return (
    <button
      type="button"
      onClick={() => setFlipped((f) => !f)}
      className="my-2.5 w-full text-right rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] p-3.5 transition hover:border-[#E60000] cursor-pointer"
    >
      <div className="flex items-center justify-between text-[11px] font-bold text-[#E60000] mb-1.5">
        <span className="inline-flex items-center gap-1">
          <Layers className="w-3.5 h-3.5" />
          <span>{flipped ? 'الإجابة والمفهوم' : 'بطاقة مراجعة — اضغط للقلب'}</span>
        </span>
      </div>
      <div className="text-sm font-semibold text-[#1A1A1A] leading-relaxed">
        {renderInlineWithMathAndMarkdown(flipped ? card.back : card.front, 'fc')}
      </div>
      {!flipped && card.hint && (
        <p className="mt-1.5 text-[11px] text-[#666666]">تلميح: {card.hint}</p>
      )}
    </button>
  );
};

function renderMarkdownBlock(block: string, blockKey: string): React.ReactNode {
  const lines = block.split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Standalone display math block $$ ... $$
    if (trimmed.startsWith('$$')) {
      let mathLines = [trimmed];
      if (!trimmed.endsWith('$$') || trimmed === '$$') {
        i++;
        while (i < lines.length) {
          mathLines.push(lines[i]);
          if (lines[i].trim().endsWith('$$')) break;
          i++;
        }
      }
      const joined = mathLines.join('\n').replace(/^\$\$/, '').replace(/\$\$$/, '');
      const html = renderLatexToHtml(joined, true);
      elements.push(
        <div
          key={`${blockKey}-math-${i}`}
          dir="ltr"
          className="my-2 overflow-x-auto rounded-xl bg-[#F4F5F7] border border-[#E5E7EB] px-3 py-2.5 text-center text-[#1A1A1A]"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
      i++;
      continue;
    }

    // Markdown table
    if (trimmed.startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|') && lines[i + 1].includes('-')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }
      const parseCells = (rowStr: string) =>
        rowStr
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());

      const headers = parseCells(tableLines[0]);
      const rows = tableLines.slice(2).map(parseCells);

      elements.push(
        <div key={`${blockKey}-tbl-${i}`} className="my-2.5 overflow-x-auto rounded-xl border border-[#E5E7EB]">
          <table className="w-full text-xs text-right border-collapse">
            <thead className="bg-[#F4F5F7] text-[#1A1A1A]">
              <tr>
                {headers.map((h, hi) => (
                  <th key={hi} className="px-3 py-2 font-bold border-b border-[#E5E7EB]">
                    {renderInlineWithMathAndMarkdown(h, `${blockKey}-th-${hi}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {rows.map((cells, ri) => (
                <tr key={ri} className="bg-white">
                  {cells.map((c, ci) => (
                    <td key={ci} className="px-3 py-2 text-[#1A1A1A] tabular-nums">
                      {renderInlineWithMathAndMarkdown(c, `${blockKey}-td-${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Headings
    if (trimmed.startsWith('### ')) {
      elements.push(
        <h4 key={`${blockKey}-h3-${i}`} className="text-sm font-bold text-[#E60000] mt-2.5 mb-1">
          {renderInlineWithMathAndMarkdown(trimmed.slice(4), `${blockKey}-h3c-${i}`)}
        </h4>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
      const text = trimmed.replace(/^#{1,2}\s+/, '');
      elements.push(
        <h3 key={`${blockKey}-h2-${i}`} className="text-[15px] font-bold text-[#1A1A1A] mt-2.5 mb-1">
          {renderInlineWithMathAndMarkdown(text, `${blockKey}-h2c-${i}`)}
        </h3>
      );
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      elements.push(
        <blockquote
          key={`${blockKey}-bq-${i}`}
          className="my-1.5 rounded-lg bg-[#F4F5F7] border border-[#E5E7EB] px-3 py-2 text-xs text-[#1A1A1A]"
        >
          {renderInlineWithMathAndMarkdown(trimmed.slice(2), `${blockKey}-bqc-${i}`)}
        </blockquote>
      );
      i++;
      continue;
    }

    // Bullet / Numbered list item
    if (/^([-*•]|\d+\.)\s+/.test(trimmed)) {
      const listItems: string[] = [];
      while (i < lines.length && /^([-*•]|\d+\.)\s+/.test(lines[i].trim())) {
        listItems.push(lines[i].trim());
        i++;
      }
      elements.push(
        <ul key={`${blockKey}-ul-${i}`} className="my-1.5 space-y-1 pr-1">
          {listItems.map((item, li) => (
            <li key={li} className="flex items-start gap-2 text-[13px] sm:text-sm leading-relaxed">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#E60000] shrink-0" />
              <span className="flex-1">{renderInlineWithMathAndMarkdown(item.replace(/^([-*•]|\d+\.)\s+/, ''), `${blockKey}-li-${li}`)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Normal paragraph
    elements.push(
      <p key={`${blockKey}-p-${i}`} className="text-[13px] sm:text-sm leading-relaxed my-1">
        {renderInlineWithMathAndMarkdown(line, `${blockKey}-pc-${i}`)}
      </p>
    );
    i++;
  }

  return <div key={blockKey}>{elements}</div>;
}

export const RichMessageRenderer: React.FC<RichMessageRendererProps> = ({
  content,
  roomId,
  subject,
  isStreaming,
  demoMode,
  onQuizAnswered,
}) => {
  const segments = useMemo(() => splitContentIntoSegments(content || ''), [content]);

  return (
    <div className="space-y-1 text-right break-words">
      {segments.map((seg, idx) => {
        if (seg.type === 'code') {
          return <CodeBlockCard key={idx} lang={seg.lang} code={seg.code} />;
        }
        if (seg.type === 'steps') {
          return <StepsAccordionCard key={idx} raw={seg.raw} />;
        }
        if (seg.type === 'quiz') {
          return (
            <InteractiveQuizCard
              key={idx}
              raw={seg.raw}
              roomId={roomId}
              subject={subject}
              isStreaming={isStreaming}
              demoMode={demoMode}
              onQuizAnswered={onQuizAnswered}
            />
          );
        }
        if (seg.type === 'flashcard') {
          return <FlashcardInlineCard key={idx} raw={seg.raw} />;
        }
        return renderMarkdownBlock(seg.text, `seg-${idx}`);
      })}
    </div>
  );
};
