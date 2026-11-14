import { ArrowLeft, ArrowRight, Check, FilePlus2, Fingerprint } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../state/store';
import type { CaseId } from '../state/types';
import type { ReactNode } from 'react';
export const caseInfo = [
  {
    id: 'case001' as const,
    number: '01',
    title: '七次洗牌真的够吗？',
    en: 'THE SEVEN-SHUFFLE QUESTION',
    question: '看起来打乱了，就足够随机吗？',
    tag: '混合程度',
    description: '追踪原有顺序如何消散，亲手检验经典的七次洗牌结论。',
    color: 'mint',
  },
  {
    id: 'case002' as const,
    number: '02',
    title: '消失的第八次洗牌',
    en: 'THE EIGHTH SHUFFLE',
    question: '为什么越洗，反而回到了原点？',
    tag: '确定性与周期',
    description: '跟随一张牌的轨迹，发现完美洗牌背后的八次循环。',
    color: 'purple',
  },
  {
    id: 'case003' as const,
    number: '03',
    title: '计算机真的会随机吗？',
    en: 'THE LIMITS OF RANDOMNESS',
    question: '计算机能走遍所有牌序吗？',
    tag: '状态空间',
    description: '把 32 bit 放进 52! 的宇宙，调查伪随机数的能力边界。',
    color: 'orange',
  },
];
export function CaseLayout({ id, children }: { id: CaseId; children: ReactNode }) {
  const info = caseInfo.find((x) => x.id === id)!,
    { state } = useStore();
  return (
    <main className="case-page">
      <div className="case-nav">
        <Link to="/hall">
          <ArrowLeft size={15} /> 案件大厅
        </Link>
        <span>调查档案 / CASE 0{info.number}</span>
        <span className="status-label">
          {state.evidence[id] ? (
            <>
              <Check size={13} /> 已收录证据
            </>
          ) : (
            <>
              <Fingerprint size={13} /> 调查中
            </>
          )}
        </span>
      </div>
      <div className="case-heading">
        <div className="eyebrow">
          CASE 0{info.number} <span> / {info.en}</span>
        </div>
        <h1>{info.title}</h1>
        <p>{info.question}</p>
      </div>
      {children}
    </main>
  );
}
export function CaptureEvidence({
  id,
  ready,
  hint,
  next,
}: {
  id: CaseId;
  ready: boolean;
  hint: string;
  next: string;
}) {
  const { state, capture } = useStore();
  return (
    <section className="capture-bar">
      <div>
        <span className="eyebrow">EVIDENCE COLLECTION</span>
        <h3>{state.evidence[id] ? '证据已归档，可更新本次发现' : '让观察成为证据'}</h3>
        <p>{hint}</p>
      </div>
      <div className="capture-actions">
        <button className="button primary" disabled={!ready} onClick={() => capture(id)}>
          {state.evidence[id] ? <Check size={16} /> : <FilePlus2 size={16} />}{' '}
          {state.evidence[id] ? '更新证据' : '收录证据'}
        </button>
        <Link className="button secondary" to={next}>
          下一站 <ArrowRight size={15} />
        </Link>
      </div>
    </section>
  );
}
