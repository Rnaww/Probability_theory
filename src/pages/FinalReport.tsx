import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Copy, FileText, LockKeyhole, Printer } from 'lucide-react';
import { useStore } from '../state/store';
import { caseInfo } from '../components/CaseLayout';
import { reportText } from '../analysis/report';
export function FinalReport() {
  const { state } = useStore(),
    [generated, setGenerated] = useState(false),
    [message, setMessage] = useState(''),
    [frozen, setFrozen] = useState('');
  const complete = Object.values(state.evidence).filter(Boolean).length === 3;
  async function copy() {
    try {
      await navigator.clipboard.writeText(frozen);
      setMessage('报告已复制。');
    } catch {
      setMessage('浏览器未允许剪贴板访问，请选中下方报告文字手动复制。');
    }
  }
  return (
    <main className="report-page">
      <div className="eyebrow">FINAL VERDICT / CASE 052</div>
      <h1>真相，需要三份证据。</h1>
      <p className="lead">把亲手得到的观察，整理为一份有依据的调查报告。</p>
      <div className="evidence-checklist">
        {caseInfo.map((c) => (
          <Link key={c.id} to={`/${c.id}`} className={state.evidence[c.id] ? 'collected' : ''}>
            <span>{state.evidence[c.id] ? <Check size={21} /> : <LockKeyhole size={20} />}</span>
            <div>
              <small>CASE 0{c.number}</small>
              <h3>{c.title}</h3>
              <p>
                {state.evidence[c.id]
                  ? `已归档 · ${new Date(state.evidence[c.id]!.capturedAt).toLocaleString('zh-CN')}`
                  : '尚未收录 · 返回实验完成证据收集'}
              </p>
            </div>
            <ArrowRight size={18} />
          </Link>
        ))}
      </div>
      <section className="verdict-summary">
        <div className="eyebrow">R-52 / 最终分析</div>
        <h2>随机性，藏在生成机制里。</h2>
        <p>
          普通交错洗牌展示混合过程，完美外洗展示确定周期，计算机实验展示状态空间的边界。判断随机性，需要同时理解规则、容量与分布。
        </p>
      </section>
      <div className="report-actions">
        <button
          className="button primary large"
          disabled={!complete}
          onClick={() => {
            setFrozen(reportText(state));
            setGenerated(true);
            setMessage('报告已根据当前收录证据生成。');
          }}
        >
          <FileText size={17} /> {generated ? '重新生成报告' : '生成调查报告'}
        </button>
        {generated && (
          <>
            <button className="button secondary" onClick={copy}>
              <Copy size={16} /> 复制报告
            </button>
            <button className="button secondary" onClick={() => window.print()}>
              <Printer size={16} /> 打印 / 保存 PDF
            </button>
          </>
        )}
        {!complete && <span className="small muted">请先完成三个案件的证据收录。</span>}
      </div>
      <p className="notice" role="status">
        {message}
      </p>
      {generated && (
        <article className="report-document">
          <div className="document-top">
            <span>RIB / INVESTIGATION REPORT</span>
            <span>CASE 052</span>
          </div>
          <pre>{frozen}</pre>
        </article>
      )}
    </main>
  );
}
