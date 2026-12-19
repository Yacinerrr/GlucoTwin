import { useTranslation } from "react-i18next";
import {
  forwardRef,
  useId,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";
import { LoaderCircle } from "lucide-react";
import { motion } from "motion/react";
import { EASE, rise } from "../../lib/motion";

import { cx } from "../../lib/cx";

/* ---------- Button ---------- */

type ButtonVariant = "primary" | "secondary" | "quiet" | "danger";

const BUTTON_VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-forest text-paper hover:bg-forest-2 disabled:bg-forest/50",
  secondary:
    "border border-mint-2 bg-surface text-forest hover:border-forest-2 hover:bg-mint disabled:text-ink-3",
  quiet: "text-ink-2 hover:bg-mint hover:text-forest disabled:text-ink-3",
  danger: "bg-low text-white hover:bg-low-ink disabled:bg-low/50",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  icon?: ReactNode;
  busy?: boolean;
  full?: boolean;
}

export function Button({
  variant = "primary",
  icon,
  busy,
  full,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={cx(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100",
        BUTTON_VARIANT[variant],
        full && "w-full",
        className,
      )}
      {...rest}>
      {busy ? (
        <LoaderCircle size={16} className="animate-spin" aria-hidden />
      ) : (
        icon
      )}
      {children}
    </button>
  );
}

/* ---------- Panel ---------- */

interface PanelProps {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
  as?: "section" | "article" | "div";
  labelledBy?: string;
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
  as: Tag = "section",
}: PanelProps) {
  const headingId = useId();
  const M = motion[Tag];
  return (
    <M
      variants={rise}
      aria-labelledby={title ? headingId : undefined}
      className={cx(
        "rounded-panel border border-white/70 bg-white/65 p-5 shadow-card backdrop-blur-md md:p-6",
        className,
      )}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h2 id={headingId} className="text-base font-semibold text-ink">
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-1 text-sm text-ink-2">{description}</p>
            )}
          </div>
          {action}
        </div>
      )}
      {children}
    </M>
  );
}

/* ---------- Form fields ---------- */

export const inputClass =
  "block w-full min-h-11 rounded-control border border-mist bg-surface px-3 text-[15px] text-ink placeholder:text-ink-3 transition-colors hover:border-ink-3 focus:border-ink focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-0 disabled:bg-paper disabled:text-ink-2";

interface FieldShellProps {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  id: string;
  children: ReactNode;
  className?: string;
}

function FieldShell({ label, hint, error, id, children, className }: FieldShellProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-msg`} className="mt-1.5 text-sm text-low-ink">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-msg`} className="mt-1.5 text-sm text-ink-3">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  suffix?: ReactNode;
  containerClassName?: string;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  function TextField(
    { label, hint, error, suffix, id, containerClassName, className, ...rest },
    ref,
  ) {
    const autoId = useId();
    const fieldId = id ?? autoId;
    return (
      <FieldShell
        label={label}
        hint={hint}
        error={error}
        id={fieldId}
        className={containerClassName}>
        <div className="relative">
          <input
            ref={ref}
            id={fieldId}
            aria-invalid={error ? true : undefined}
            aria-describedby={error || hint ? `${fieldId}-msg` : undefined}
            className={cx(inputClass, suffix ? "pe-16" : null, "tabular", className)}
            {...rest}
          />
          {suffix && (
            <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-sm text-ink-3">
              {suffix}
            </span>
          )}
        </div>
      </FieldShell>
    );
  },
);

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: ReactNode;
  hint?: ReactNode;
  containerClassName?: string;
}

export function SelectField({
  label,
  hint,
  id,
  containerClassName,
  className,
  children,
  ...rest
}: SelectFieldProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <FieldShell label={label} hint={hint} id={fieldId} className={containerClassName}>
      <select id={fieldId} className={cx(inputClass, className)} {...rest}>
        {children}
      </select>
    </FieldShell>
  );
}

/* ---------- Messages and states ---------- */

type Tone = "neutral" | "error" | "success" | "warning";

const TONE: Record<Tone, string> = {
  neutral: "border-line bg-paper text-ink-2",
  error: "border-low/30 bg-low-soft text-low-ink",
  success: "border-range/30 bg-range-soft text-range-strong",
  warning: "border-high/30 bg-high-soft text-high-ink",
};

export function Notice({
  tone = "neutral",
  icon,
  children,
  className,
}: {
  tone?: Tone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cx(
        "flex items-start gap-2.5 rounded-control border px-3.5 py-3 text-sm",
        TONE[tone],
        className,
      )}>
      {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function EmptyState({
  title,
  children,
  action,
  className,
}: {
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cx(
        "rounded-panel border border-dashed border-mist px-5 py-8 text-center",
        className,
      )}>
      <p className="font-medium text-ink">{title}</p>
      {children && (
        <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-2">{children}</p>
      )}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cx("animate-pulse rounded-control bg-line", className)}
    />
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 max-w-2xl">
        <h1 className="overflow-hidden pb-[0.06em] text-[2rem] font-semibold leading-[1.1] tracking-[-0.03em] text-forest md:text-[2.5rem]">
          <motion.span
            className="block"
            variants={{
              hidden: { y: "105%" },
              show: { y: 0, transition: { duration: 0.8, ease: EASE } },
            }}>
            {title}
          </motion.span>
        </h1>
        {description && (
          <motion.p variants={rise} className="mt-2 text-ink-2">
            {description}
          </motion.p>
        )}
      </div>
      {action && <motion.div variants={rise}>{action}</motion.div>}
    </header>
  );
}

export function LoadingBlock({ label }: { label?: string }) {
  const { t } = useTranslation();
  label ??= t("shell.loading");
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 py-12 text-sm text-ink-2">
      <LoaderCircle size={18} className="animate-spin" aria-hidden />
      {label}
    </div>
  );
}
