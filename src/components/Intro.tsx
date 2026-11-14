import { useEffect, useState } from 'react';
import { ArrowRight, SkipForward, Volume2, VolumeX } from 'lucide-react';
const scenes = [
  {
    label: 'EXHIBIT A',
    title: '一副普通的牌。',
    text: '它的排列，可能是人类历史上第一次出现。',
    symbol: '♠',
  },
  {
    label: 'THE POSSIBILITY SPACE',
    title: '52 张牌，无数种可能。',
    text: '52! ≈ 8.0658 × 10⁶⁷',
    symbol: '52!',
  },
  {
    label: 'THE FIRST QUESTION',
    title: '看起来打乱了，',
    text: '就意味着足够随机吗？',
    symbol: '⇌',
  },
  {
    label: 'THE EIGHTH SHUFFLE',
    title: '八次之后，回到原点。',
    text: '有一种混乱，只是另一种秩序。',
    symbol: '∞',
  },
  {
    label: 'THE STATE SPACE',
    title: '计算机也有边界。',
    text: '32 bit 与 226 bit，差了多少种可能？',
    symbol: '01',
  },
  { label: 'CASE 052', title: '谁在操纵这副牌？', text: '现在，调查开始。', symbol: '⌕' },
];
export function Intro({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0),
    [muted, setMuted] = useState(true),
    [video, setVideo] = useState(__INTRO_VIDEO__);
  useEffect(() => {
    if (video) return;
    const t = setInterval(() => setStep((s) => (s < 5 ? s + 1 : s)), 5000);
    return () => clearInterval(t);
  }, [video]);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handler);
      document.body.style.overflow = previous;
    };
  }, [onClose]);
  return (
    <div className="intro-overlay" role="dialog" aria-modal="true" aria-label="案件序章">
      <div className="intro-top">
        <span>RIB / CLASSIFIED BRIEFING</span>
        <button className="text-button" autoFocus onClick={onClose}>
          跳过序章 <SkipForward size={16} />
        </button>
      </div>
      {video ? (
        <>
          <video
            className="intro-video"
            autoPlay
            playsInline
            muted={muted}
            onError={() => setVideo(false)}
            onEnded={onClose}
            src={`${import.meta.env.BASE_URL}videos/intro.mp4`}
          />
          <button className="video-audio text-button" onClick={() => setMuted((x) => !x)}>
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />} {muted ? '开启声音' : '静音'}
          </button>
        </>
      ) : (
        <>
          <div className={`intro-scene scene-${step}`} key={step}>
            <div className="intro-symbol" aria-hidden="true">
              {scenes[step].symbol}
            </div>
            <div className="eyebrow">{scenes[step].label}</div>
            <h1>{scenes[step].title}</h1>
            <p>{scenes[step].text}</p>
            {step === 5 && (
              <button className="button primary large" onClick={onClose}>
                进入调查局 <ArrowRight size={17} />
              </button>
            )}
          </div>
          <div className="intro-bottom">
            <span>程序动画序章 · {String(step + 1).padStart(2, '0')} / 06</span>
            <div>
              {scenes.map((s, i) => (
                <button
                  key={s.label}
                  className={i === step ? 'active' : ''}
                  aria-label={`播放第 ${i + 1} 幕`}
                  onClick={() => setStep(i)}
                />
              ))}
            </div>
            <button
              className="text-button"
              onClick={() => (step < 5 ? setStep((s) => s + 1) : onClose())}
            >
              {step < 5 ? '下一幕' : '开始调查'} <ArrowRight size={15} />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
