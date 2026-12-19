import { useTranslation } from "react-i18next";
import { useUnit } from "../../context/SettingsContext";
import { LanguageSwitch } from "../../components/settings/LanguageSwitch";
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { useAuth } from "../../context/Authcontext";
import { Wordmark } from "../../components/brand/Mark";
import { RangeBand } from "../../components/glucose/RangeBand";
import {
  Button,
  Notice,
  SelectField,
  TextField,
} from "../../components/ui";
import { cx } from "../../lib/cx";

type UserRole = "doctor" | "patient";

const ROLES: UserRole[] = ["patient", "doctor"];

export default function AuthScreen() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { fmt, unit } = useUnit();
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState<UserRole>("patient");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [hospital, setHospital] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [diabetesType, setDiabetesType] = useState("");
  const [doctorInviteCode, setDoctorInviteCode] = useState("");

  const { login, register } = useAuth();

  useEffect(() => {
    document.title = `${isLogin ? t("auth.logIn") : t("auth.createAccountTitle")} – GlucoTwin`;
  }, [isLogin, t]);

  const toggleAuthMode = () => {
    setIsLogin(!isLogin);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      if (isLogin) {
        await login(email, password);
        navigate("/dashboard");
      } else {
        if (role === "doctor") {
          await register(
            {
              email,
              password,
              full_name: fullName,
              specialty,
              hospital,
              phone,
            },
            "doctor",
          );
        } else {
          await register(
            {
              email,
              password,
              full_name: fullName,
              age: age ? parseInt(age) : undefined,
              weight_kg: weightKg ? parseFloat(weightKg) : undefined,
              diabetes_type: diabetesType,
              doctor_invite_code: doctorInviteCode || undefined,
            },
            "patient",
          );
        }
        navigate("/dashboard");
      }
    } catch (err: unknown) {
      console.error("Auth error:", err);
      const detail = (err as { response?: { data?: { detail?: unknown } } }).response?.data?.detail;
      if (typeof detail === "string") {
        setError(detail);
      } else if (!(err as { response?: unknown }).response) {
        setError(t("auth.unreachable"));
      } else {
        setError(isLogin ? t("auth.loginError") : t("auth.signupError"));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="grid min-h-dvh bg-paper lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* Brand panel */}
      <aside className="relative isolate hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-forest to-forest-2 p-12 text-paper lg:flex">
        {/* Rings from the home page's closing band */}
        <motion.div
          aria-hidden
          className="absolute -end-40 top-1/3 -z-10 size-[560px] rounded-full border border-white/10"
          animate={{ scale: [1, 1.06, 1] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        <div aria-hidden className="absolute -end-16 top-[45%] -z-10 size-[320px] rounded-full border border-white/10" />
        <Link to="/" aria-label={t("nav.home")} className="self-start rounded-full">
          <Wordmark inverse />
        </Link>
        <motion.div
          className="max-w-md"
          initial="hidden"
          animate="show"
          variants={{ show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } } }}>
          <p className="text-[2.75rem] font-semibold leading-[1.05] tracking-[-0.03em]">
            {(t("auth.headline", { returnObjects: true }) as string[]).map((line, i) => (
              <span key={line} className="block overflow-hidden pb-[0.06em]">
                <motion.span
                  className={i === 1 ? "block text-[#8fdcb9]" : "block"}
                  variants={{ hidden: { y: "105%" }, show: { y: 0, transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } } }}>
                  {line}
                </motion.span>
              </span>
            ))}
          </p>
          <motion.p
            variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.7 } } }}
            className="mt-4 text-lg text-paper/75">
            {t("auth.pitch")}
          </motion.p>
          <motion.div
            variants={{ hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] } } }}
            className="mt-10 rounded-panel bg-paper p-5 text-ink shadow-float">
            <p className="text-sm text-ink-2">{t("auth.targetRange")}</p>
            <p className="mt-1 text-2xl font-semibold tabular">
              {t("auth.rangeValue", { low: fmt(70), high: fmt(180) })} <span className="text-base font-normal text-ink-2">{unit}</span>
            </p>
            <RangeBand value={118} size="sm" className="mt-4" showScale animate />
          </motion.div>
        </motion.div>
        <p className="text-sm text-paper/60">
          {t("auth.disclaimer")}
        </p>
      </aside>

      {/* Form */}
      <main className="flex items-start justify-center px-5 py-10 sm:items-center sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3 lg:justify-end">
            <Link to="/" aria-label={t("nav.home")} className="inline-block rounded-full lg:hidden">
              <Wordmark />
            </Link>
            <LanguageSwitch />
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.h1
              key={isLogin ? "login" : "signup"}
              className="text-[2.25rem] font-semibold tracking-[-0.03em] text-forest"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}>
              {isLogin ? t("auth.logIn") : t("auth.createAccountTitle")}
            </motion.h1>
          </AnimatePresence>
          <p className="mt-2 text-ink-2">
            {isLogin
              ? t("auth.welcome")
              : t("auth.signupHint")}
          </p>

          <form className="mt-8 grid gap-4" onSubmit={handleSubmit} noValidate={false}>
            {!isLogin && (
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-ink">{t("auth.iAm")}</legend>
                <div className="grid grid-cols-2 rounded-full border border-mist bg-surface p-1">
                  {ROLES.map((r) => (
                    <label
                      key={r}
                      className={cx(
                        "relative flex min-h-10 cursor-pointer items-center justify-center rounded-full text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink",
                        role === r ? "bg-forest text-paper" : "text-ink-2 hover:text-ink",
                      )}>
                      <input
                        type="radio"
                        name="role"
                        value={r}
                        checked={role === r}
                        onChange={() => setRole(r)}
                        className="sr-only"
                      />
                      {t(`auth.roles.${r}`)}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {!isLogin && (
              <TextField
                label={t("auth.fullName")}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                autoComplete="name"
              />
            )}

            <TextField
              label={t("auth.email")}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
            <TextField
              label={t("auth.password")}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete={isLogin ? "current-password" : "new-password"}
            />

            <AnimatePresence initial={false} mode="popLayout">
              {!isLogin && role === "doctor" && (
                <motion.div
                  key="doctor"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="grid gap-4">
                  <TextField label={t("auth.specialty")} value={specialty} onChange={(e) => setSpecialty(e.target.value)} />
                  <TextField label={t("auth.hospital")} value={hospital} onChange={(e) => setHospital(e.target.value)} autoComplete="organization" />
                  <TextField label={t("auth.phone")} type="tel" dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
                </motion.div>
              )}
              {!isLogin && role === "patient" && (
                <motion.div
                  key="patient"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="grid gap-4">
                  <div className="grid grid-cols-2 gap-4">
                    <TextField label={t("auth.age")} type="number" min={0} max={120} value={age} onChange={(e) => setAge(e.target.value)} suffix={t("auth.years")} />
                    <TextField label={t("auth.weight")} type="number" step="0.1" min={0} value={weightKg} onChange={(e) => setWeightKg(e.target.value)} suffix="kg" />
                  </div>
                  <SelectField label={t("auth.diabetesType")} value={diabetesType} onChange={(e) => setDiabetesType(e.target.value)}>
                    <option value="">{t("auth.notSet")}</option>
                    <option value="type1">{t("auth.type1")}</option>
                    <option value="type2">{t("auth.type2")}</option>
                  </SelectField>
                  <TextField
                    label={t("auth.inviteCode")}
                    value={doctorInviteCode}
                    onChange={(e) => setDoctorInviteCode(e.target.value)}
                    autoComplete="off"
                    hint={t("auth.inviteHint")}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {error && <Notice tone="error">{error}</Notice>}

            <Button type="submit" busy={isLoading} full className="mt-2">
              {isLogin ? t("auth.logIn") : t("auth.createAccount")}
            </Button>
          </form>

          <p className="mt-6 text-ink-2">
            {isLogin ? t("auth.newHere") : t("auth.haveAccount")}{" "}
            <button
              type="button"
              onClick={toggleAuthMode}
              disabled={isLoading}
              className="min-h-11 font-medium text-ink underline decoration-mist underline-offset-4 hover:decoration-ink disabled:opacity-50">
              {isLogin ? t("auth.createAccountTitle") : t("auth.logIn")}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}
