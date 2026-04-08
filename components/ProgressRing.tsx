interface ProgressRingProps {
  value: number;
  label: string;
}

export function ProgressRing({ value, label }: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(1, value));
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - clamped * circumference;

  return (
    <div className="progress-ring">
      <svg viewBox="0 0 120 120" role="img" aria-label={label}>
        <circle className="progress-ring-track" cx="60" cy="60" r={radius} />
        <circle
          className="progress-ring-fill"
          cx="60"
          cy="60"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
        />
      </svg>
      <div className="progress-ring-copy">
        <strong>{Math.round(clamped * 100)}%</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}
