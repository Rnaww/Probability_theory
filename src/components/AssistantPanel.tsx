import { useEffect, useRef, useState } from 'react';
import { ChevronRight, MessageSquare, Send, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useStore } from '../state/store';
import { explain, respond, nextStep, type Answer } from '../assistant/ruleEngine';
import type { CaseId } from '../state/types';
export function AssistantPanel() {
  const { state } = useStore(),
    location = useLocation();
  const caseId = location.pathname.match(/case00[123]/)?.[0] as CaseId | undefined;
  const [open, setOpen] = useState(false),
    [input, setInput] = useState(''),
    [messages, setMessages] = useState<{ role: 'user' | 'assistant'; answer: Answer }[]>([]);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setMessages([]);
    setInput('');
  }, [caseId]);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [messages]);
  const live = explain(state, caseId),
    last = messages.at(-1)?.answer;
  function ask(question: string) {
    if (!question.trim()) return;
    setMessages((m) =>
      [
        ...m,
        { role: 'user' as const, answer: { text: question, followUps: [] } },
        { role: 'assistant' as const, answer: respond(question, state, caseId) },
      ].slice(-30),
    );
    setInput('');
    setOpen(true);
  }
  return (
    <>
      <button
        className="assistant-launch"
        onClick={() => setOpen(true)}
        aria-label="展开小禾调查助理"
      >
        <img
          src={import.meta.env.BASE_URL + 'stage/xiaohe-calm.svg'}
          width="28"
          height="28"
          alt=""
        />
        <span>小禾</span>
        <i />
      </button>
      {open && (
        <button
          className="assistant-scrim"
          onClick={() => setOpen(false)}
          aria-label="关闭助理背景"
        />
      )}
      <aside className={`assistant-panel ${open ? 'open' : ''}`} aria-label="小禾调查助理">
        <div className="assistant-header">
          <span className="bot-icon">
            <img
              src={import.meta.env.BASE_URL + 'stage/xiaohe-calm.svg'}
              width="36"
              height="36"
              alt=""
            />
          </span>
          <div>
            <strong>小禾</strong>
            <small>INVESTIGATION ASSISTANT</small>
          </div>
          <span className="online">● 本地就绪</span>
          <button className="icon-button" onClick={() => setOpen(false)} aria-label="收起助理">
            <X size={18} />
          </button>
        </div>
        <div className="assistant-body">
          <div className="eyebrow">CONTEXT / {caseId?.toUpperCase() || 'CASE 052'}</div>
          <div className="live-context">
            <span>
              <i /> 实时证据解读
            </span>
            <p>{live.text}</p>
          </div>
          {messages.length === 0 && (
            <p className="muted assistant-intro">
              你负责发现，我负责解释。可以问我原理，也可以直接问当前结果。
            </p>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`message ${m.role}`}>
              <small>{m.role === 'user' ? '调查员' : '小禾'}</small>
              <p>{m.answer.text}</p>
              {m.answer.formula && <code>{m.answer.formula}</code>}
            </div>
          ))}
          <div ref={end} />
        </div>
        <div className="assistant-bottom">
          <div className="quick-questions">
            {(last?.followUps.length ? last.followUps : live.followUps).map((q) => (
              <button key={q} onClick={() => ask(q)}>
                <ChevronRight size={12} />
                {q}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
          >
            <input
              aria-label="向小禾提问"
              value={input}
              maxLength={500}
              onChange={(e) => setInput(e.target.value)}
              placeholder="询问原理或当前实验…"
            />
            <button aria-label="发送问题" disabled={!input.trim()}>
              <Send size={17} />
            </button>
          </form>
          <small>
            <MessageSquare size={11} /> 本地规则引擎 · 无需联网或 API
          </small>
        </div>
      </aside>
      <div className="sr-only" aria-live="polite">
        {nextStep(state, caseId)}
      </div>
    </>
  );
}
