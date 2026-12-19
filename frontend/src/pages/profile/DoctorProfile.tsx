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
  return (
    <div>
      <dt className="text-sm text-ink-2">{label}</dt>
      <dd className="mt-0.5 text-ink">{children || <span className="text-ink-3">Not set</span>}</dd>
    </div>
  );
}

export default function DoctorProfile({ doctor }: DoctorProfileProps) {
  const { logout } = useAuth();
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
      setError("Couldn't copy. Select the code and copy it by hand.");
    }
  };

  const handleRegenerateCode = async () => {
    try {
      setRegenerating(true);
      setError(null);
      const result = await doctorAPI.regenerateInviteCode();
      setInviteCode(result.invite_code);
      setNotice("New invite code created. The old code no longer works.");
      setTimeout(() => setNotice(null), 5000);
    } catch (err) {
      console.error("Error regenerating code:", err);
      setError("Couldn't create a new invite code. Try again.");
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <>
      <PageHeader title="Profile" description="Your details and the code patients use to link to you." />

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Invite code" description="Patients enter this code on their profile to link to you.">
          <p className="select-all text-4xl font-semibold tracking-[0.08em] tabular text-ink">
            {inviteCode || "None yet"}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              variant="secondary"
              onClick={handleCopyCode}
              disabled={!inviteCode}
              icon={copiedCode ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}>
              {copiedCode ? "Copied" : "Copy code"}
            </Button>
            <Button
              variant="quiet"
              onClick={handleRegenerateCode}
              busy={regenerating}
              icon={<RefreshCw size={16} aria-hidden />}>
              Create a new code
            </Button>
          </div>
          {notice && <Notice tone="success" className="mt-4">{notice}</Notice>}
          {error && <Notice tone="error" className="mt-4">{error}</Notice>}
        </Panel>

        <Panel title="About you">
          <dl className="grid gap-4 sm:grid-cols-2">
            <Detail label="Full name">Dr. {doctor.full_name}</Detail>
            <Detail label="Email">{doctor.email}</Detail>
            <Detail label="Specialty">{doctor.specialty}</Detail>
            <Detail label="Hospital">{doctor.hospital}</Detail>
            <Detail label="Phone">{doctor.phone}</Detail>
            <Detail label="Joined">
              {doctor.created_at && new Date(doctor.created_at).toLocaleDateString()}
            </Detail>
          </dl>
          <p className="mt-4 text-sm text-ink-3">
            Editing doctor details isn't available yet.
          </p>
        </Panel>

        <Panel
          title="Linked patients"
          description={loadingPatients ? undefined : `${patients.length} ${patients.length === 1 ? "patient" : "patients"}`}>
          {loadingPatients ? (
            <LoadingBlock />
          ) : patients.length === 0 ? (
            <EmptyState title="No linked patients yet">
              Share your invite code with a patient to link them.
            </EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {patients.map((p) => (
                <li key={p.id} className="flex flex-wrap items-baseline justify-between gap-x-4 py-3">
                  <span className="font-medium text-ink">{p.full_name}</span>
                  <span className="text-sm text-ink-2">
                    {p.diabetes_type?.replace("type", "Type ") || p.email}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Account">
          <Button variant="secondary" onClick={logout} icon={<LogOut size={16} aria-hidden />}>
            Log out
          </Button>
        </Panel>
      </div>
    </>
  );
}
