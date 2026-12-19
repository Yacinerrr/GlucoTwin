import React, { useState } from "react";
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

const ROLES: { value: UserRole; label: string }[] = [
  { value: "patient", label: "Patient" },
  { value: "doctor", label: "Doctor" },
];

export default function AuthScreen() {
  const navigate = useNavigate();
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
        setError("Can't reach the GlucoTwin server. Check that it's running, then try again.");
      } else {
        setError(isLogin ? "Couldn't log in. Check your email and password." : "Couldn't create your account. Check the details and try again.");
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
          className="absolute -right-40 top-1/3 -z-10 size-[560px] rounded-full border border-white/10"
          animate={{ scale: [1, 1.06, 1] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        <div aria-hidden className="absolute -right-16 top-[45%] -z-10 size-[320px] rounded-full border border-white/10" />
        <Link to="/" aria-label="GlucoTwin home" className="self-start rounded-full">
          <Wordmark inverse />
        </Link>
        <motion.div
          className="max-w-md"
          initial="hidden"
          animate="show"
          variants={{ show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } } }}>
          <p className="text-[2.75rem] font-semibold leading-[1.05] tracking-[-0.03em]">
            {["Know your glucose.", "Before it moves."].map((line, i) => (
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
            Log readings, see where they sit in your target range, get a dose
            suggestion for a meal, and share it all with your doctor.
          </motion.p>
          <motion.div
            variants={{ hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] } } }}
            className="mt-10 rounded-panel bg-paper p-5 text-ink shadow-float">
            <p className="text-sm text-ink-2">Target range</p>
            <p className="mt-1 text-2xl font-semibold tabular">
              70 to 180 <span className="text-base font-normal text-ink-2">mg/dL</span>
            </p>
            <RangeBand value={118} size="sm" className="mt-4" showScale animate />
          </motion.div>
        </motion.div>
        <p className="text-sm text-paper/60">
          GlucoTwin supports your care plan. It doesn't replace your care team.
        </p>
      </aside>

      {/* Form */}
      <main className="flex items-start justify-center px-5 py-10 sm:items-center sm:px-8">
        <div className="w-full max-w-md">
          <Link to="/" aria-label="GlucoTwin home" className="mb-8 inline-block rounded-full lg:hidden">
            <Wordmark />
          </Link>

          <AnimatePresence mode="wait" initial={false}>
            <motion.h1
              key={isLogin ? "login" : "signup"}
              className="text-[2.25rem] font-semibold tracking-[-0.03em] text-forest"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}>
              {isLogin ? "Log in" : "Create an account"}
            </motion.h1>
          </AnimatePresence>
          <p className="mt-2 text-ink-2">
            {isLogin
              ? "Welcome back. Enter your email and password."
              : "It takes a minute. Only the starred fields are required."}
          </p>

          <form className="mt-8 grid gap-4" onSubmit={handleSubmit} noValidate={false}>
            {!isLogin && (
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-ink">I'm a</legend>
                <div className="grid grid-cols-2 rounded-full border border-mist bg-surface p-1">
                  {ROLES.map((r) => (
                    <label
                      key={r.value}
                      className={cx(
                        "relative flex min-h-10 cursor-pointer items-center justify-center rounded-full text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink",
                        role === r.value ? "bg-forest text-paper" : "text-ink-2 hover:text-ink",
                      )}>
                      <input
                        type="radio"
                        name="role"
                        value={r.value}
                        checked={role === r.value}
                        onChange={() => setRole(r.value)}
                        className="sr-only"
                      />
                      {r.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {!isLogin && (
              <TextField
                label="Full name *"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                autoComplete="name"
              />
            )}

            <TextField
              label="Email *"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
            <TextField
              label="Password *"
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
                  <TextField label="Specialty" value={specialty} onChange={(e) => setSpecialty(e.target.value)} />
                  <TextField label="Hospital or clinic" value={hospital} onChange={(e) => setHospital(e.target.value)} autoComplete="organization" />
                  <TextField label="Phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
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
                    <TextField label="Age" type="number" min={0} max={120} value={age} onChange={(e) => setAge(e.target.value)} suffix="years" />
                    <TextField label="Weight" type="number" step="0.1" min={0} value={weightKg} onChange={(e) => setWeightKg(e.target.value)} suffix="kg" />
                  </div>
                  <SelectField label="Diabetes type" value={diabetesType} onChange={(e) => setDiabetesType(e.target.value)}>
                    <option value="">Not set</option>
                    <option value="type1">Type 1</option>
                    <option value="type2">Type 2</option>
                  </SelectField>
                  <TextField
                    label="Doctor's invite code"
                    value={doctorInviteCode}
                    onChange={(e) => setDoctorInviteCode(e.target.value)}
                    autoComplete="off"
                    hint="If your doctor gave you one. You can add it later from your profile."
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {error && <Notice tone="error">{error}</Notice>}

            <Button type="submit" busy={isLoading} full className="mt-2">
              {isLogin ? "Log in" : "Create account"}
            </Button>
          </form>

          <p className="mt-6 text-ink-2">
            {isLogin ? "New to GlucoTwin?" : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={toggleAuthMode}
              disabled={isLoading}
              className="min-h-11 font-medium text-ink underline decoration-mist underline-offset-4 hover:decoration-ink disabled:opacity-50">
              {isLogin ? "Create an account" : "Log in"}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}
