/** GlucoTwin mark: the target range as a band, with a reading inside it. */
export function Mark({ size = 28, inverse = false }: { size?: number; inverse?: boolean }) {
  const base = inverse ? "#f5f6f3" : "#15222c";
  const dot = inverse ? "#15222c" : "#f5f6f3";
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="7" fill={base} />
      <rect x="5" y="12" width="22" height="8" rx="4" fill="#1e7a5e" />
      <circle cx="19" cy="16" r="5" fill={dot} />
      <circle cx="19" cy="16" r="2.2" fill={base} />
    </svg>
  );
}

export function Wordmark({ inverse = false }: { inverse?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Mark inverse={inverse} />
      <span
        className={`text-[17px] font-semibold tracking-[-0.01em] ${inverse ? "text-paper" : "text-ink"}`}>
        GlucoTwin
      </span>
    </span>
  );
}
