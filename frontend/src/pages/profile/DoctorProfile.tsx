import { useTranslation } from "react-i18next";
import { currentLocale } from "../../i18n";
import { useEffect, useState, type ReactNode } from "react";
import { Check, Copy, LogOut, RefreshCw } from "lucide-react";
import { doctorAPI } from "../../services/api";
import { useAuth } from "../../context/Authcontext";
import {
  Button,
  EmptyState,
  LoadingBlock,
  Notice,
  PageHeader,
  Panel,
} from "../../components/ui";

interface DoctorData {
  id: number;
  full_name: string;
  email: string;
  specialty?: string;
  hospital?: string;
  phone?: string;
  invite_code?: string;
  created_at?: string;
}

interface ProfilePatient {
  id: number;
  full_name: string;
  email: string;
  diabetes_type?: string;
}

interface DoctorProfileProps {
  doctor: DoctorData;
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <div>
      <dt className="text-sm text-ink-2">{label}</dt>
      <dd className="mt-0.5 text-ink">{children || <span className="text-ink-3">{t("profile.notSet")}</span>}</dd>
    </div>
  );
}

export default function DoctorProfile({ doctor }: DoctorProfileProps) {
  const { logout } = useAuth();
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [inviteCode, setInviteCode] = useState(doctor.invite_code || "");
  const [patients, setPatients] = useState<ProfilePatient[]>([]);
  const [loadingPatients, setLoadingPatients] = useState(true);

  useEffect(() => {
    doctorAPI
      .getPatients()
      .then(setPatients)
      .catch((err) => console.error("Error fetching patients:", err))
      .finally(() => setLoadingPatients(false));
  }, []);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(inviteCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setError(t("profile.invite.copyError"));
    }
  };

  const handleRegenerateCode = async () => {
    try {
      setRegenerating(true);
      setError(null);
      const result = await doctorAPI.regenerateInviteCode();
      setInviteCode(result.invite_code);
      setNotice(t("profile.invite.created"));
      setTimeout(() => setNotice(null), 5000);
    } catch (err) {
      console.error("Error regenerating code:", err);
      setError(t("profile.invite.createError"));
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <>
      <PageHeader title={t("profile.title")} description={t("profile.doctorDesc")} />

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title={t("profile.invite.title")} description={t("profile.invite.desc")}>
          <p className="select-all text-4xl font-semibold tracking-[0.08em] tabular text-ink">
            {inviteCode || t("profile.invite.none")}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              variant="secondary"
              onClick={handleCopyCode}
              disabled={!inviteCode}
              icon={copiedCode ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}>
              {copiedCode ? t("profile.invite.copied") : t("profile.invite.copy")}
            </Button>
            <Button
              variant="quiet"
              onClick={handleRegenerateCode}
              busy={regenerating}
              icon={<RefreshCw size={16} aria-hidden />}>
              {t("profile.invite.regenerate")}
            </Button>
          </div>
          {notice && <Notice tone="success" className="mt-4">{notice}</Notice>}
          {error && <Notice tone="error" className="mt-4">{error}</Notice>}
        </Panel>

        <Panel title={t("profile.about")}>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Detail label={t("profile.fullName")}>{t("profile.doctor.drName", { name: doctor.full_name })}</Detail>
            <Detail label={t("profile.email")}>{doctor.email}</Detail>
            <Detail label={t("profile.doctor.specialty")}>{doctor.specialty}</Detail>
            <Detail label={t("profile.doctor.hospital")}>{doctor.hospital}</Detail>
            <Detail label={t("profile.doctor.phone")}>{doctor.phone && <span dir="ltr">{doctor.phone}</span>}</Detail>
            <Detail label={t("profile.joined")}>
              {doctor.created_at && new Date(doctor.created_at).toLocaleDateString(currentLocale())}
            </Detail>
          </dl>
          <p className="mt-4 text-sm text-ink-3">
            {t("profile.doctorEditLater")}
          </p>
        </Panel>

        <Panel
          title={t("profile.linkedPatients")}
          description={loadingPatients ? undefined : t("profile.patients", { count: patients.length })}>
          {loadingPatients ? (
            <LoadingBlock />
          ) : patients.length === 0 ? (
            <EmptyState title={t("profile.noPatients")}>
              {t("profile.noPatientsBody")}
            </EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {patients.map((p) => (
                <li key={p.id} className="flex flex-wrap items-baseline justify-between gap-x-4 py-3">
                  <span className="font-medium text-ink">{p.full_name}</span>
                  <span className="text-sm text-ink-2">
                    {p.diabetes_type ? t(`profile.type.${p.diabetes_type}`, { defaultValue: p.diabetes_type }) : p.email}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={t("profile.account")}>
          <Button variant="secondary" onClick={logout} icon={<LogOut size={16} aria-hidden />}>
            {t("shell.logOut")}
          </Button>
        </Panel>
      </div>
    </>
  );
}
