import { Suspense, lazy, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  animate,
  motion,
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock3,
  Globe2,
  Moon,
  ScanLine,
  Stethoscope,
  Syringe,
  Target,
  UtensilsCrossed,
} from "lucide-react";
import { useAuth } from "../../context/Authcontext";
import { Wordmark } from "../../components/brand/Mark";
import { RangeBand } from "../../components/glucose/RangeBand";
import { cx } from "../../lib/cx";

const GlucoseMolecule = lazy(() => import("./GlucoseMolecule"));

const EASE = [0.22, 1, 0.36, 1] as const;

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/* ---------------- Small building blocks ---------------- */

function Reveal({
  children,
  delay = 0,
  className,
  y = 28,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  y?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.8, ease: EASE, delay }}>
      {children}
    </motion.div>
  );
}

function Chip({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium",
        dark ? "border-white/15 bg-white/10 text-paper" : "border-mint-2 bg-surface text-forest",
      )}>
      {children}
    </span>
  );
}

/** Two-tone section heading: the second line carries the brand green. */
function Heading({
  lead,
  accent,
  as: Tag = "h2",
  dark = false,
  className,
}: {
  lead: string;
  accent: string;
  as?: "h1" | "h2";
  dark?: boolean;
  className?: string;
}) {
  return (
    <Tag
      className={cx(
        "font-semibold tracking-[-0.03em]",
        Tag === "h1"
          ? "text-[2.75rem] leading-[1.02] sm:text-6xl lg:text-[4.5rem]"
          : "text-[2rem] leading-[1.08] sm:text-[2.6rem]",
        dark ? "text-paper" : "text-forest",
        className,
      )}>
      {lead}
      <br />
      <span className={dark ? "text-[#8fdcb9]" : "text-range"}>{accent}</span>
    </Tag>
  );
}

/** Counts up to the value the first time it scrolls into view. */
function CountUp({ to, from = 0 }: { to: number; from?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el || !inView) return;
    if (reduce) {
      el.textContent = String(to);
      return;
    }
    const controls = animate(from, to, {
      duration: 1.6,
      ease: EASE,
      onUpdate: (v) => (el.textContent = String(Math.round(v))),
    });
    return () => controls.stop();
  }, [inView, to, from, reduce]);
  return <span ref={ref}>{reduce ? to : from}</span>;
}

/** A sample-data label for illustrations, so nobody mistakes them for real figures. */
function ExampleTag({ className }: { className?: string }) {
  return (
    <span className={cx("rounded-full bg-mint px-2 py-0.5 text-xs font-medium text-forest", className)}>
      Example
    </span>
  );
}

/* ---------------- Navigation ---------------- */

const NAV = [
  { href: "#features", label: "Features" },
  { href: "#how", label: "How it works" },
  { href: "#ramadan", label: "Ramadan" },
  { href: "#doctors", label: "For doctors" },
];

function Nav() {
  const { user } = useAuth();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  useMotionValueEvent(scrollY, "change", (v) => setScrolled(v > 12));

  return (
    <header
      className={cx(
        "fixed inset-x-0 top-0 z-40 transition-[background-color,box-shadow] duration-300",
        scrolled ? "bg-paper/85 shadow-[0_1px_0_var(--color-mint-2)] backdrop-blur-md" : "bg-transparent",
      )}>
      <nav aria-label="Main" className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-6 px-5 md:px-8">
        <Link to="/" aria-label="GlucoTwin home" className="rounded-full">
          <Wordmark />
        </Link>
        <ul className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <li key={n.href}>
              <a
                href={n.href}
                className="inline-flex min-h-11 items-center rounded-full px-4 text-[15px] text-ink-2 transition-colors hover:bg-mint hover:text-forest">
                {n.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          {user ? (
            <Link
              to="/dashboard"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-forest px-5 text-sm font-medium text-paper transition-colors hover:bg-forest-2">
              Open GlucoTwin <ArrowRight size={16} aria-hidden />
            </Link>
          ) : (
            <>
              <Link
                to="/auth"
                className="hidden min-h-11 items-center rounded-full px-4 text-sm font-medium text-forest hover:bg-mint sm:inline-flex">
                Log in
              </Link>
              <Link
                to="/auth"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-forest px-5 text-sm font-medium text-paper transition-colors hover:bg-forest-2">
                Get started <ArrowRight size={16} aria-hidden />
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

/* ---------------- Hero ---------------- */

function MoleculeFallback() {
  // Still drawing of the same scene, for when WebGL is unavailable or loading.
  const ring = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    return { x: 200 + Math.cos(a) * 62, y: 200 + Math.sin(a) * 62, o: i === 0 };
  });
  return (
    <svg viewBox="0 0 400 400" className="h-full w-full" aria-hidden>
      <ellipse cx="200" cy="205" rx="160" ry="58" fill="none" stroke="#1e7a5e" strokeOpacity="0.25" strokeWidth="18" />
      <ellipse cx="200" cy="205" rx="160" ry="58" fill="none" stroke="#1e7a5e" strokeWidth="2" />
      {ring.map((p, i) => {
        const q = ring[(i + 1) % 6];
        const out = { x: 200 + (p.x - 200) * 1.85, y: 200 + (p.y - 200) * 1.85 };
        return (
          <g key={i}>
            <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#cfe7da" strokeWidth="7" />
            {!p.o && <line x1={p.x} y1={p.y} x2={out.x} y2={out.y} stroke="#cfe7da" strokeWidth="6" />}
            {!p.o && <circle cx={out.x} cy={out.y} r="15" fill="#58c29a" />}
          </g>
        );
      })}
      {ring.map((p, i) => (
        <circle key={`a${i}`} cx={p.x} cy={p.y} r={p.o ? 17 : 19} fill={p.o ? "#58c29a" : "#155c46"} />
      ))}
      <circle cx="355" cy="215" r="10" fill="#0d3b2e" />
    </svg>
  );
}

function FloatingCard({
  children,
  className,
  delay,
  floatDelay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay: number;
  floatDelay?: number;
}) {
  return (
    <motion.div
      className={cx("absolute", className)}
      initial={{ opacity: 0, scale: 0.9, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.7, ease: EASE, delay }}>
      <motion.div
        animate={{ y: [0, -9, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: floatDelay }}
        className="rounded-[18px] border border-white bg-surface/95 p-3.5 shadow-float backdrop-blur">
        {children}
      </motion.div>
    </motion.div>
  );
}

function Hero() {
  const reduce = useReducedMotion() ?? false;
  const [webgl] = useState(hasWebGL);
  const section = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end start"] });
  const visualY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const textY = useTransform(scrollYProgress, [0, 1], [0, 40]);

  const lines = ["Know your glucose.", "Before it moves."];

  return (
    <section ref={section} className="relative overflow-hidden pb-16 pt-28 md:pb-24 md:pt-36">
      {/* Soft background shapes */}
      <div aria-hidden className="pointer-events-none absolute -left-40 top-24 size-[520px] rounded-full bg-mint/70 blur-3xl" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 md:px-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <motion.div style={{ y: textY }}>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}>
            <Chip>
              <Activity size={16} className="text-range" aria-hidden />
              Your glucose digital twin
            </Chip>
          </motion.div>

          <h1 className="mt-6 text-[clamp(2rem,10.4vw,2.6rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-forest sm:text-6xl lg:text-[3.9rem] xl:text-[4.4rem]">
            {lines.map((line, i) => (
              <span key={line} className="block overflow-hidden whitespace-nowrap pb-[0.08em]">
                <motion.span
                  className={cx("block", i === 1 && "text-range")}
                  initial={{ y: "105%" }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.9, ease: EASE, delay: 0.15 + i * 0.12 }}>
                  {line}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p
            className="mt-6 max-w-xl text-lg leading-relaxed text-ink-2"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.45 }}>
            GlucoTwin learns from your readings and insulin to forecast the next
            8 hours, suggests a dose for your meal, and keeps your doctor in the
            loop. Built for Algeria, Ramadan included.
          </motion.p>

          <motion.div
            className="mt-9 flex flex-wrap items-center gap-3"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.6 }}>
            <Link
              to="/auth"
              className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-forest pl-6 pr-2 text-[15px] font-medium text-paper transition-colors hover:bg-forest-2">
              Create your account
              <span className="grid size-8 place-items-center rounded-full bg-paper text-forest transition-transform duration-300 group-hover:rotate-[-45deg]">
                <ArrowRight size={16} aria-hidden />
              </span>
            </Link>
            <a
              href="#how"
              className="inline-flex min-h-12 items-center gap-2 rounded-full px-5 text-[15px] font-medium text-forest transition-colors hover:bg-mint">
              See how it works
            </a>
          </motion.div>
        </motion.div>

        {/* Visual */}
        <motion.div style={{ y: visualY }} className="relative mx-auto aspect-square w-full max-w-[560px]">
          <motion.div
            aria-hidden
            className="absolute inset-[6%] rounded-[44%_56%_52%_48%/48%_44%_56%_52%] bg-gradient-to-br from-mint via-mint-2/80 to-[#bfe2d0]"
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.1, ease: EASE }}
          />
          <div aria-hidden className="absolute inset-[16%] rounded-full border border-white/70" />
          <div className="absolute inset-0">
            {webgl ? (
              <Suspense fallback={<MoleculeFallback />}>
                <GlucoseMolecule reduceMotion={reduce} />
              </Suspense>
            ) : (
              <MoleculeFallback />
            )}
          </div>

          <div aria-hidden>
            <FloatingCard className="right-0 top-[8%] w-52" delay={0.7}>
              <div className="flex items-center justify-between">
                <span className="text-xs text-ink-2">Latest reading</span>
                <span className="rounded-full bg-range-soft px-2 py-0.5 text-xs font-medium text-range-strong">In range</span>
              </div>
              <p className="mt-1 text-2xl font-semibold tabular text-forest">
                142 <span className="text-sm font-normal text-ink-2">mg/dL</span>
              </p>
              <RangeBand value={142} size="sm" showScale={false} className="mt-2" />
            </FloatingCard>

            <FloatingCard className="bottom-[10%] left-0 w-56" delay={0.85} floatDelay={1.5}>
              <p className="text-xs text-ink-2">Forecast, next 8 hours</p>
              <svg viewBox="0 0 200 56" className="mt-2 h-12 w-full">
                <rect x="0" y="14" width="200" height="26" rx="4" fill="#e3f0ea" />
                <motion.path
                  d="M0 30 C 30 26, 50 18, 80 22 S 120 38, 140 34"
                  fill="none" stroke="#0d3b2e" strokeWidth="2.5" strokeLinecap="round"
                  initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
                  transition={{ duration: 1.2, ease: EASE, delay: 1.1 }}
                />
                <motion.path
                  d="M140 34 C 160 31, 180 24, 200 26"
                  fill="none" stroke="#1e7a5e" strokeWidth="2.5" strokeDasharray="5 5" strokeLinecap="round"
                  initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
                  transition={{ duration: 0.8, ease: EASE, delay: 2.1 }}
                />
              </svg>
            </FloatingCard>

            <FloatingCard className="bottom-[34%] right-[-2%] hidden w-44 sm:block" delay={1} floatDelay={3}>
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-full bg-forest text-paper">
                  <Syringe size={16} />
                </span>
                <div>
                  <p className="text-xs text-ink-2">Dose suggestion</p>
                  <p className="font-semibold tabular text-forest">1.5 units</p>
                </div>
              </div>
            </FloatingCard>
          </div>
          <p className="absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap text-xs text-ink-3">
            Example screens. Drag the molecule to turn it.
          </p>
        </motion.div>
      </div>
    </section>
  );
}

/* ---------------- Features ---------------- */

function BandArt() {
  return (
    <svg viewBox="0 0 160 90" className="h-full w-full" aria-hidden>
      <rect x="10" y="38" width="140" height="14" rx="7" fill="#cfe7da" />
      <rect x="48" y="38" width="62" height="14" rx="7" fill="#1e7a5e" opacity="0.35" />
      <motion.circle
        cy="45" r="11" fill="#0d3b2e" stroke="#fff" strokeWidth="4"
        initial={{ cx: 48 }} whileInView={{ cx: 82 }} viewport={{ once: true }}
        transition={{ type: "spring", stiffness: 80, damping: 12, delay: 0.3 }}
      />
      <text x="48" y="72" fontSize="10" textAnchor="middle" fill="#5c6870">70</text>
      <text x="110" y="72" fontSize="10" textAnchor="middle" fill="#5c6870">180</text>
    </svg>
  );
}

function ForecastArt() {
  return (
    <svg viewBox="0 0 160 90" className="h-full w-full" aria-hidden>
      <rect x="6" y="28" width="148" height="34" rx="6" fill="#cfe7da" opacity="0.6" />
      <motion.path
        d="M8 58 C 30 52, 40 30, 64 36 S 90 56, 98 48" fill="none" stroke="#0d3b2e" strokeWidth="3" strokeLinecap="round"
        initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }}
        transition={{ duration: 1.1, ease: EASE }}
      />
      <motion.path
        d="M98 48 C 115 40, 130 30, 152 36" fill="none" stroke="#1e7a5e" strokeWidth="3" strokeDasharray="6 6" strokeLinecap="round"
        initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }}
        transition={{ duration: 0.8, ease: EASE, delay: 1 }}
      />
      <circle cx="98" cy="48" r="5" fill="#0d3b2e" />
    </svg>
  );
}

function PlateArt() {
  return (
    <svg viewBox="0 0 160 90" className="h-full w-full" aria-hidden>
      <ellipse cx="80" cy="50" rx="46" ry="30" fill="#fff" />
      <ellipse cx="80" cy="48" rx="34" ry="21" fill="#f3e2b8" />
      {[[66, 44], [82, 40], [94, 50], [74, 54], [88, 56]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="5" fill={i % 2 ? "#e0a960" : "#7fb069"} />
      ))}
      <motion.rect
        x="28" width="104" height="3" rx="1.5" fill="#1e7a5e"
        initial={{ y: 18 }} whileInView={{ y: [18, 78, 18] }} viewport={{ once: true }}
        transition={{ duration: 2.4, ease: "easeInOut", delay: 0.3 }}
      />
      <path d="M28 14 h10 M28 14 v10 M132 14 h-10 M132 14 v10 M28 86 h10 M28 86 v-10 M132 86 h-10 M132 86 v-10" stroke="#0d3b2e" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function DoseArt() {
  return (
    <svg viewBox="0 0 160 90" className="h-full w-full" aria-hidden>
      <rect x="22" y="36" width="96" height="20" rx="10" fill="#fff" />
      <motion.rect
        x="26" y="40" height="12" rx="6" fill="#1e7a5e"
        initial={{ width: 8 }} whileInView={{ width: 46 }} viewport={{ once: true }}
        transition={{ duration: 1.2, ease: EASE, delay: 0.3 }}
      />
      <rect x="118" y="41" width="22" height="10" rx="3" fill="#0d3b2e" />
      <rect x="140" y="44" width="10" height="4" rx="2" fill="#0d3b2e" />
      {[40, 56, 72, 88, 104].map((x) => (
        <line key={x} x1={x} y1="58" x2={x} y2="64" stroke="#5c6870" strokeWidth="1.5" />
      ))}
    </svg>
  );
}

const FEATURES = [
  {
    title: "Readings in range",
    body: "Every reading lands on your 70–180 mg/dL band, so you see at a glance where you are.",
    art: <BandArt />,
    tint: "bg-mint",
  },
  {
    title: "8-hour forecast",
    body: "A model trained on glucose and insulin history predicts where your levels are heading.",
    art: <ForecastArt />,
    tint: "bg-[#e9f4f1]",
  },
  {
    title: "Meal scanner",
    body: "Take a photo of couscous, chekchoukha or a burger and GlucoTwin names the dish.",
    art: <PlateArt />,
    tint: "bg-[#f4f1e6]",
  },
  {
    title: "Dose suggestions",
    body: "A bolus suggestion for your glucose and the carbs on your plate, to check with your plan.",
    art: <DoseArt />,
    tint: "bg-[#eaf1f4]",
  },
];

function Features() {
  return (
    <section id="features" className="scroll-mt-24 py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Reveal>
            <Heading lead="Everything you check," accent="in one calm place." />
          </Reveal>
          <Reveal delay={0.1} className="max-w-md text-ink-2">
            Four tools that work from the same readings, so every screen tells
            the same story about your day.
          </Reveal>
        </div>

        <motion.ul
          className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          variants={{ show: { transition: { staggerChildren: 0.1 } } }}>
          {FEATURES.map((f) => (
            <motion.li
              key={f.title}
              variants={{ hidden: { opacity: 0, y: 30 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } } }}>
              <motion.div
                whileHover={{ y: -6 }}
                transition={{ type: "spring", stiffness: 300, damping: 22 }}
                className={cx("group relative h-full overflow-hidden rounded-[26px] p-5", f.tint)}>
                <span
                  aria-hidden
                  className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-surface text-forest transition-transform duration-300 group-hover:rotate-45">
                  <ArrowUpRight size={16} />
                </span>
                <div className="h-28">{f.art}</div>
                <h3 className="mt-4 text-lg font-semibold text-forest">{f.title}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{f.body}</p>
              </motion.div>
            </motion.li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}

/* ---------------- Meet your twin ---------------- */

function TwinMock() {
  return (
    <div className="relative rounded-[30px] bg-gradient-to-br from-mint to-mint-2 p-5 sm:p-8">
      <div className="rounded-[22px] bg-surface p-5 shadow-float">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-forest">Today</p>
          <ExampleTag />
        </div>
        <div className="mt-3 flex items-end gap-3">
          <span className="text-6xl font-semibold leading-none tracking-[-0.03em] tabular text-forest">142</span>
          <span className="pb-1 text-ink-2">mg/dL</span>
          <span className="mb-1 ml-auto rounded-full bg-range-soft px-2.5 py-1 text-xs font-medium text-range-strong">In range</span>
        </div>
        <RangeBand value={142} size="lg" animate className="mt-4" />
        <svg viewBox="0 0 320 120" className="mt-5 w-full" aria-hidden>
          <rect x="0" y="34" width="320" height="50" rx="8" fill="#e3f0ea" />
          <line x1="200" y1="6" x2="200" y2="114" stroke="#5c6870" strokeDasharray="2 4" />
          <motion.path
            d="M0 92 C 25 88, 40 60, 70 58 S 110 82, 135 70 S 175 40, 200 52"
            fill="none" stroke="#0d3b2e" strokeWidth="3" strokeLinecap="round"
            initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 1.4, ease: EASE }}
          />
          <motion.path
            d="M200 52 C 230 62, 255 70, 285 60 S 310 50, 320 52"
            fill="none" stroke="#1e7a5e" strokeWidth="3" strokeDasharray="7 6" strokeLinecap="round"
            initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 1, ease: EASE, delay: 1.3 }}
          />
          <circle cx="200" cy="52" r="5" fill="#0d3b2e" />
          <text x="204" y="16" fontSize="11" fill="#5c6870">Now</text>
        </svg>
        <div className="mt-2 flex justify-between text-xs text-ink-3">
          <span>Past readings</span>
          <span>Forecast</span>
        </div>
      </div>
      <motion.div
        aria-hidden
        className="absolute -bottom-5 -right-2 rounded-[18px] border border-white bg-surface p-3 shadow-float sm:-right-6"
        initial={{ opacity: 0, scale: 0.8 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, ease: EASE, delay: 1.6 }}>
        <p className="text-xs text-ink-2">Lowest ahead</p>
        <p className="font-semibold tabular text-forest">124 mg/dL</p>
      </motion.div>
    </div>
  );
}

function MeetYourTwin() {
  const points = [
    "Log a reading in two taps, from any screen",
    "The forecast starts once 48 readings are in",
    "Your doctor sees the same numbers you do",
  ];
  return (
    <section className="py-16 md:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 md:px-8 lg:grid-cols-2">
        <Reveal>
          <TwinMock />
        </Reveal>
        <div>
          <Reveal>
            <Chip>
              <Target size={16} className="text-range" aria-hidden />
              Your digital twin
            </Chip>
            <Heading lead="A twin that learns" accent="how you respond." className="mt-5" />
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-2">
              Each reading and dose teaches GlucoTwin a little more about your
              body. It turns that history into a forecast for the hours ahead,
              so you can act before a high or low, not after.
            </p>
          </Reveal>
          <motion.ul
            className="mt-7 grid gap-3"
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.5 }}
            variants={{ show: { transition: { staggerChildren: 0.12, delayChildren: 0.2 } } }}>
            {points.map((p) => (
              <motion.li
                key={p}
                className="flex items-center gap-3 text-ink"
                variants={{ hidden: { opacity: 0, x: -14 }, show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE } } }}>
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-range-soft text-range-strong">
                  <Check size={15} aria-hidden />
                </span>
                {p}
              </motion.li>
            ))}
          </motion.ul>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Facts ---------------- */

function Facts() {
  const facts = [
    { icon: Clock3, value: <><CountUp to={8} /> h</>, label: "Forecast ahead" },
    { icon: Globe2, value: <CountUp to={101} />, label: "International dishes recognised" },
    { icon: UtensilsCrossed, value: <CountUp to={7} />, label: "Algerian dishes recognised" },
    { icon: Target, value: <><CountUp to={70} from={40} />–<CountUp to={180} from={120} /></>, label: "mg/dL target range" },
  ];
  return (
    <section aria-label="GlucoTwin in numbers" className="px-5 md:px-8">
      <Reveal className="mx-auto max-w-7xl">
        <ul className="grid gap-px overflow-hidden rounded-[28px] bg-mint-2 sm:grid-cols-2 lg:grid-cols-4">
          {facts.map(({ icon: Icon, value, label }) => (
            <li key={label} className="flex items-center gap-4 bg-mint p-6 md:p-8">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-surface text-range">
                <Icon size={22} aria-hidden />
              </span>
              <div>
                <p className="text-3xl font-semibold tracking-[-0.02em] tabular text-forest">{value}</p>
                <p className="text-sm text-ink-2">{label}</p>
              </div>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}

/* ---------------- How it works ---------------- */

function StepMock({ step }: { step: number }) {
  if (step === 1)
    return (
      <div className="space-y-2.5">
        <div className="h-3 w-2/3 rounded-full bg-mint-2" />
        <div className="h-9 rounded-xl border border-mint-2 bg-surface" />
        <div className="h-9 rounded-xl border border-mint-2 bg-surface" />
        <div className="flex gap-2">
          <div className="h-9 flex-1 rounded-full bg-forest" />
          <div className="h-9 w-20 rounded-full bg-mint-2" />
        </div>
      </div>
    );
  if (step === 2)
    return (
      <div className="space-y-2">
        {[118, 142, 196].map((v, i) => (
          <motion.div
            key={v}
            className="flex items-center justify-between rounded-xl bg-surface px-3 py-2"
            initial={{ opacity: 0, x: 16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, ease: EASE, delay: 0.3 + i * 0.12 }}>
            <span className="text-xs text-ink-3">{["07:30", "12:46", "15:10"][i]}</span>
            <span className={cx("text-sm font-semibold tabular", v > 180 ? "text-high-ink" : "text-range-strong")}>
              {v} mg/dL
            </span>
          </motion.div>
        ))}
      </div>
    );
  return (
    <div className="rounded-xl bg-surface p-3">
      <ForecastArt />
      <div className="mt-1 flex items-center justify-between text-xs">
        <span className="text-ink-3">Suggested dose</span>
        <span className="font-semibold text-forest">1.5 units</span>
      </div>
    </div>
  );
}

function HowItWorks() {
  const section = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start 80%", "center center"] });
  const lineScale = useTransform(scrollYProgress, [0, 1], [0, 1]);

  const steps = [
    { title: "Create your account", body: "Sign up in a minute and enter your doctor's invite code to link your care." },
    { title: "Log readings and meals", body: "Add readings from your meter or sensor, and scan meals as you eat them." },
    { title: "See what's ahead", body: "Get your forecast and a dose suggestion, and review both with your doctor." },
  ];

  return (
    <section id="how" ref={section} className="scroll-mt-24 px-3 py-16 sm:px-5 md:px-8 md:py-24">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[36px] bg-forest px-5 py-14 sm:px-10 md:py-20">
        <div aria-hidden className="absolute -right-24 -top-24 size-80 rounded-full bg-range/30 blur-3xl" />
        <Reveal className="relative text-center">
          <Heading lead="From first reading" accent="to a clear next step." dark className="mx-auto max-w-3xl" />
        </Reveal>

        <div className="relative mt-14">
          {/* Connector that draws itself as you scroll */}
          <div aria-hidden className="absolute left-[16%] right-[16%] top-5 hidden h-[2px] bg-white/15 md:block">
            <motion.div style={{ scaleX: lineScale }} className="h-full origin-left bg-[#8fdcb9]" />
          </div>
          <ol className="grid gap-5 md:grid-cols-3">
            {steps.map((s, i) => (
              <Reveal key={s.title} delay={i * 0.12} className="flex flex-col items-center">
                <li className="flex w-full flex-col items-center">
                  <span className="relative grid size-10 place-items-center rounded-full bg-paper text-sm font-semibold text-forest ring-8 ring-forest">
                    {i + 1}
                  </span>
                  <div className="mt-5 w-full rounded-[24px] bg-paper p-5">
                    <h3 className="text-lg font-semibold text-forest">{s.title}</h3>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{s.body}</p>
                    <div className="mt-5 rounded-[18px] bg-mint p-3">
                      <StepMock step={i + 1} />
                    </div>
                  </div>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Ramadan ---------------- */

function Ramadan() {
  const points = [
    "Enter your suhur and iftar times; the countdown runs live",
    "Readings taken during the fast are listed together",
    "Alerts at the IDF-DAR break-the-fast levels: below 70 or above 300 mg/dL",
  ];
  return (
    <section id="ramadan" className="scroll-mt-24 py-16 md:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 md:px-8 lg:grid-cols-2">
        <div>
          <Reveal>
            <Chip>
              <Moon size={16} className="text-range" aria-hidden />
              Ramadan mode
            </Chip>
            <Heading lead="Fast with confidence," accent="not guesswork." className="mt-5" />
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-2">
              Fasting changes everything about your day. GlucoTwin follows the
              fast with you, so a low or high never goes unnoticed.
            </p>
          </Reveal>
          <ul className="mt-7 grid gap-3">
            {points.map((p, i) => (
              <Reveal key={p} delay={0.1 + i * 0.08} y={12}>
                <li className="flex items-start gap-3 text-ink">
                  <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-range-soft text-range-strong">
                    <Check size={15} aria-hidden />
                  </span>
                  {p}
                </li>
              </Reveal>
            ))}
          </ul>
        </div>

        <Reveal delay={0.1}>
          <div className="relative overflow-hidden rounded-[30px] bg-forest p-6 text-paper sm:p-8">
            <motion.div
              aria-hidden
              className="absolute -right-6 -top-6 text-[#8fdcb9]/25"
              initial={{ rotate: -20, opacity: 0 }}
              whileInView={{ rotate: 0, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1.2, ease: EASE }}>
              <Moon size={180} strokeWidth={1} />
            </motion.div>
            <div className="relative">
              <div className="flex items-center justify-between">
                <p className="font-medium">Fasting now</p>
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs">Example</span>
              </div>
              <p className="mt-3 text-5xl font-semibold tracking-[-0.02em] tabular">4 h 50 min</p>
              <p className="text-paper/70">until iftar at 17:45</p>
              <div className="mt-6 h-3 overflow-hidden rounded-full bg-white/15">
                <motion.div
                  className="h-full rounded-full bg-[#8fdcb9]"
                  initial={{ width: "0%" }}
                  whileInView={{ width: "62%" }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.6, ease: EASE, delay: 0.3 }}
                />
              </div>
              <div className="mt-2 flex justify-between text-sm text-paper/60 tabular">
                <span>Began 05:30</span>
                <span>Iftar 17:45</span>
              </div>
              <ul className="mt-6 divide-y divide-white/10 rounded-2xl bg-white/5 px-4">
                {[
                  { t: "08:10", v: 126 },
                  { t: "11:40", v: 104 },
                  { t: "14:55", v: 82 },
                ].map((r) => (
                  <li key={r.t} className="flex justify-between py-2.5 text-sm">
                    <span className="text-paper/60 tabular">{r.t}</span>
                    <span className="font-semibold tabular">{r.v} mg/dL</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------------- Doctors ---------------- */

function Doctors() {
  const rows = [
    { name: "Patient A", v: 64, tone: "low" as const },
    { name: "Patient B", v: 212, tone: "high" as const },
    { name: "Patient C", v: 131, tone: "in" as const },
  ];
  const toneClass = { low: "text-low-ink bg-low-soft", high: "text-high-ink bg-high-soft", in: "text-range-strong bg-range-soft" };
  const toneLabel = { low: "Below range", high: "Above range", in: "In range" };
  return (
    <section id="doctors" className="scroll-mt-24 py-16 md:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 md:px-8 lg:grid-cols-2">
        <Reveal className="order-2 lg:order-1">
          <div className="rounded-[30px] bg-gradient-to-br from-[#e9f4f1] to-mint-2 p-5 sm:p-8">
            <div className="rounded-[22px] bg-surface p-5 shadow-float">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-forest">Your patients</p>
                <ExampleTag />
              </div>
              <p className="text-sm text-ink-2">Out of range first</p>
              <ul className="mt-4 grid gap-2">
                {rows.map((r, i) => (
                  <motion.li
                    key={r.name}
                    layout
                    className="flex items-center justify-between gap-3 rounded-2xl border border-line px-4 py-3"
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, ease: EASE, delay: 0.2 + i * 0.12 }}>
                    <span className="flex items-center gap-3">
                      <span className="grid size-9 place-items-center rounded-full bg-mint text-sm font-semibold text-forest">
                        {r.name.slice(-1)}
                      </span>
                      <span className="font-medium text-ink">{r.name}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="font-semibold tabular text-forest">{r.v}</span>
                      <span className={cx("rounded-full px-2 py-0.5 text-xs font-medium", toneClass[r.tone])}>
                        {toneLabel[r.tone]}
                      </span>
                    </span>
                  </motion.li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
        <div className="order-1 lg:order-2">
          <Reveal>
            <Chip>
              <Stethoscope size={16} className="text-range" aria-hidden />
              For doctors
            </Chip>
            <Heading lead="See who needs you" accent="before the next visit." className="mt-5" />
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-2">
              Share one invite code and your patients link to you. Their
              latest readings come to you sorted, with anyone out of range at
              the top.
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="mt-7 grid max-w-lg gap-3 sm:grid-cols-2">
              <div className="rounded-[20px] bg-mint p-4">
                <ScanLine size={20} className="text-range" aria-hidden />
                <p className="mt-2 font-semibold text-forest">One invite code</p>
                <p className="text-sm text-ink-2">Copy it, share it, replace it any time.</p>
              </div>
              <div className="rounded-[20px] bg-mint p-4">
                <Activity size={20} className="text-range" aria-hidden />
                <p className="mt-2 font-semibold text-forest">Each patient's day</p>
                <p className="text-sm text-ink-2">Readings, forecast and insulin, read-only.</p>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Closing ---------------- */

function ClosingCta() {
  const { user } = useAuth();
  return (
    <section className="px-3 pb-10 sm:px-5 md:px-8">
      <Reveal className="mx-auto max-w-7xl">
        <div className="relative overflow-hidden rounded-[36px] bg-gradient-to-br from-forest to-forest-2 px-6 py-14 text-center sm:px-12 md:py-20">
          <motion.div
            aria-hidden
            className="absolute left-1/2 top-1/2 size-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10"
            animate={{ scale: [1, 1.06, 1] }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          />
          <div aria-hidden className="absolute left-1/2 top-1/2 size-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10" />
          <div className="relative">
            <Heading lead="Start with" accent="your next reading." dark className="mx-auto" />
            <p className="mx-auto mt-5 max-w-md text-lg text-paper/75">
              Create an account, log one reading, and see where it sits in your range.
            </p>
            <Link
              to={user ? "/dashboard" : "/auth"}
              className="group mt-9 inline-flex min-h-12 items-center gap-2 rounded-full bg-paper pl-6 pr-2 text-[15px] font-medium text-forest transition-colors hover:bg-mint">
              {user ? "Open GlucoTwin" : "Create your account"}
              <span className="grid size-8 place-items-center rounded-full bg-forest text-paper transition-transform duration-300 group-hover:rotate-[-45deg]">
                <ArrowRight size={16} aria-hidden />
              </span>
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

function Footer() {
  return (
    <footer className="mx-auto flex max-w-7xl flex-col gap-4 px-5 pb-10 pt-6 text-sm text-ink-2 md:flex-row md:items-center md:justify-between md:px-8">
      <Wordmark />
      <p className="max-w-md">
        GlucoTwin supports your care plan. It doesn't replace your care team.
        Always check a dose with the plan your doctor gave you.
      </p>
    </footer>
  );
}

export default function LandingPage() {
  useEffect(() => {
    document.title = "GlucoTwin – Know your glucose before it moves";
  }, []);
  return (
    <div className="min-h-dvh overflow-x-clip bg-paper text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-forest focus:px-4 focus:py-2 focus:text-paper">
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <Features />
        <Facts />
        <MeetYourTwin />
        <HowItWorks />
        <Ramadan />
        <Doctors />
        <ClosingCta />
      </main>
      <Footer />
    </div>
  );
}
