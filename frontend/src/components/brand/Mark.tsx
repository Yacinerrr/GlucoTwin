/** GlucoTwin mark: the target range as a band, with a reading inside it. */
export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="7" fill="#15222c" />
      <rect x="5" y="12" width="22" height="8" rx="4" fill="#1e7a5e" />
      <circle cx="19" cy="16" r="5" fill="#f5f6f3" />
      <circle cx="19" cy="16" r="2.2" fill="#15222c" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Mark />
      <span className="text-[17px] font-semibold tracking-[-0.01em] text-ink">
        GlucoTwin
      </span>
    </span>
  );
}
