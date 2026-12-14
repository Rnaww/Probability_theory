export const age = 13_800_000_000;
const people = 8_000_000_000n;
const secondsInYear = 31_557_600n;
export const yearlyAttempts = people * secondsInYear;
export const maxAttempts = BigInt(age) * yearlyAttempts;

export function ScaleBar({
  label,
  value,
  amount,
  max = 80,
  muted = false,
}: {
  label: string;
  value: number;
  amount: string;
  max?: number;
  muted?: boolean;
}) {
  return (
    <div className={`scale-row${muted ? ' reference' : ''}`}>
      <div>
        <span>{label}</span>
        <strong>{amount}</strong>
      </div>
      <div className="scale-track">
        <span style={{ width: `${(value / max) * 100}%` }} />
      </div>
    </div>
  );
}

export function exactInteger(n: bigint) {
  return n.toLocaleString('en-US');
}

export function FullNumbers({ values }: { values: { label: string; value: bigint }[] }) {
  return (
    <details className="math-note full-numbers">
      <summary>展开完整数字</summary>
      {values.map(({ label, value }) => (
        <p key={label}>
          <strong>{label}</strong>
          <code>{exactInteger(value)}</code>
        </p>
      ))}
    </details>
  );
}
