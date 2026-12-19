import { useUnit } from "../../context/SettingsContext";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Check, LogOut, Pencil } from "lucide-react";
import { AxiosError } from "axios";
import { patientAPI } from "../../services/api";
import { useAuth } from "../../context/Authcontext";
import {
  Button,
  Notice,
  PageHeader,
  Panel,
  SelectField,
  TextField,
} from "../../components/ui";

interface PatientData {
  id: number;
  full_name: string;
  email: string;
  age?: number;
  weight_kg?: number;
  diabetes_type?: string;
  is_ramadan_mode?: boolean;
  insulin_ratio?: number;
  sensitivity?: number;
  target_glucose?: number;
  doctor_id?: number | null;
  created_at?: string;
}

interface PatientProfileProps {
  patient: PatientData;
}

interface DoctorInfo {
  full_name: string;
  specialty?: string;
  hospital?: string;
  phone?: string;
}

const DIABETES_LABEL: Record<string, string> = {
  type1: "Type 1",
  type2: "Type 2",
};

function errorDetail(err: unknown, fallback: string) {
  const detail = (err as AxiosError<{ detail?: unknown }>).response?.data?.detail;
  return typeof detail === "string" ? detail : fallback;
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-ink-2">{label}</dt>
      <dd className="mt-0.5 text-ink">{children || <span className="text-ink-3">Not set</span>}</dd>
    </div>
  );
}

function initialForm(p: PatientData) {
  return {
    full_name: p.full_name || "",
    age: p.age?.toString() || "",
    weight_kg: p.weight_kg?.toString() || "",
    diabetes_type: p.diabetes_type || "",
    insulin_ratio: p.insulin_ratio?.toString() || "10.0",
    sensitivity: p.sensitivity?.toString() || "42.0",
    target_glucose: p.target_glucose?.toString() || "110.0",
  };
}

/* ---------------- Doctor link ---------------- */

function DoctorLink({ linked }: { linked: boolean }) {
  const [doctor, setDoctor] = useState<DoctorInfo | null>(null);
  const [isLinked, setIsLinked] = useState(linked);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isLinked) return;
    patientAPI
      .getMyDoctor()
      .then((d) => setDoctor(d?.full_name ? d : null))
      .catch((err) => console.error("Couldn't load doctor:", err));
  }, [isLinked]);

  const link = async (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await patientAPI.linkToDoctor(code.trim());
      setMessage(res?.message ?? "Linked to your doctor.");
      setIsLinked(true);
    } catch (err) {
      setError(errorDetail(err, "Couldn't link with this code. Check it with your doctor."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title="Your doctor">
      {message && (
        <Notice tone="success" icon={<Check size={16} />} className="mb-4">
          {message}
        </Notice>
      )}
      {isLinked ? (
        doctor ? (
          <dl className="grid gap-4 sm:grid-cols-2">
            <Detail label="Name">Dr. {doctor.full_name}</Detail>
            <Detail label="Specialty">{doctor.specialty}</Detail>
            <Detail label="Hospital">{doctor.hospital}</Detail>
            <Detail label="Phone">{doctor.phone}</Detail>
          </dl>
        ) : (
          <p className="text-ink-2">You're linked to a doctor, who can see your readings and doses.</p>
        )
      ) : (
        <form onSubmit={link}>
          <p className="mb-4 text-ink-2">
            Link to your doctor so they can follow your readings and doses. Ask
            them for their invite code.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <TextField
              label="Invite code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              autoComplete="off"
              containerClassName="sm:w-64"
            />
            <Button type="submit" busy={busy} disabled={!code.trim()}>
              Link doctor
            </Button>
          </div>
          {error && (
            <Notice tone="error" className="mt-4">
              {error}
            </Notice>
          )}
        </form>
      )}
    </Panel>
  );
}

/* ---------------- Profile ---------------- */

export default function PatientProfile({ patient }: PatientProfileProps) {
  const { unit, fmt, toUnit, fromUnit } = useUnit();
  const { logout } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [saved, setSaved] = useState(() => initialForm(patient));
  const [formData, setFormData] = useState(() => initialForm(patient));

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      setError(null);
      const updateData = {
        full_name: formData.full_name,
        age: formData.age ? parseInt(formData.age) : undefined,
        weight_kg: formData.weight_kg ? parseFloat(formData.weight_kg) : undefined,
        diabetes_type: formData.diabetes_type || undefined,
        insulin_ratio: formData.insulin_ratio ? parseFloat(formData.insulin_ratio) : undefined,
        sensitivity: formData.sensitivity ? fromUnit(parseFloat(formData.sensitivity)) : undefined,
        target_glucose: formData.target_glucose ? fromUnit(parseFloat(formData.target_glucose)) : undefined,
      };
      await patientAPI.updateProfile(updateData);
      setSaved({
        ...formData,
        sensitivity: updateData.sensitivity?.toString() ?? "",
        target_glucose: updateData.target_glucose?.toString() ?? "",
      });
      setSuccess(true);
      setIsEditing(false);
      setTimeout(() => setSuccess(false), 4000);
    } catch (err) {
      console.error("Error updating profile:", err);
      setError(errorDetail(err, "Couldn't save your changes. Try again."));
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setFormData(saved);
    setIsEditing(false);
    setError(null);
  };

  const view = saved;

  return (
    <>
      <PageHeader
        title="Profile"
        description="Your details and the insulin settings GlucoTwin uses."
        action={
          !isEditing && (
            <Button variant="secondary" onClick={() => {
              // Insulin settings are stored in mg/dL; edit them in the chosen unit.
              setFormData({
                ...saved,
                sensitivity: saved.sensitivity ? String(+toUnit(parseFloat(saved.sensitivity)).toFixed(3)) : "",
                target_glucose: saved.target_glucose ? String(+toUnit(parseFloat(saved.target_glucose)).toFixed(3)) : "",
              });
              setIsEditing(true);
            }} icon={<Pencil size={15} aria-hidden />}>
              Edit details
            </Button>
          )
        }
      />

      {success && (
        <Notice tone="success" icon={<Check size={16} />} className="mb-5">
          Changes saved.
        </Notice>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {isEditing ? (
          <form onSubmit={handleSave} className="grid gap-5 lg:col-span-2 lg:grid-cols-2">
            <Panel title="About you">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  label="Full name"
                  name="full_name"
                  value={formData.full_name}
                  onChange={handleChange}
                  autoComplete="name"
                  containerClassName="sm:col-span-2"
                />
                <TextField label="Age" name="age" type="number" min={0} max={120} value={formData.age} onChange={handleChange} suffix="years" />
                <TextField label="Weight" name="weight_kg" type="number" step="0.1" min={0} value={formData.weight_kg} onChange={handleChange} suffix="kg" />
                <SelectField
                  label="Diabetes type"
                  name="diabetes_type"
                  value={formData.diabetes_type}
                  onChange={handleChange}
                  containerClassName="sm:col-span-2">
                  <option value="">Not set</option>
                  <option value="type1">Type 1</option>
                  <option value="type2">Type 2</option>
                </SelectField>
              </div>
            </Panel>
            <Panel title="Insulin settings" description="Agree these values with your care team.">
              <div className="grid gap-4">
                <TextField label="Insulin-to-carb ratio" name="insulin_ratio" type="number" step="0.1" value={formData.insulin_ratio} onChange={handleChange} hint="1 unit covers this many grams of carbs" suffix="g/unit" />
                <TextField label="Correction factor" name="sensitivity" type="number" step="any" value={formData.sensitivity} onChange={handleChange} hint="How much 1 unit lowers glucose" suffix={unit} />
                <TextField label="Target glucose" name="target_glucose" type="number" step="any" value={formData.target_glucose} onChange={handleChange} suffix={unit} />
              </div>
            </Panel>
            <div className="sticky bottom-[4.5rem] z-10 flex flex-col-reverse gap-2 rounded-panel border border-line bg-surface p-3 sm:flex-row sm:justify-end lg:bottom-4 lg:col-span-2">
              {error && <Notice tone="error" className="sm:mr-auto">{error}</Notice>}
              <Button variant="secondary" onClick={handleCancel} disabled={isSaving}>
                Cancel
              </Button>
              <Button type="submit" busy={isSaving}>
                Save changes
              </Button>
            </div>
          </form>
        ) : (
          <>
            <Panel title="About you">
              <dl className="grid gap-4 sm:grid-cols-2">
                <Detail label="Full name">{view.full_name}</Detail>
                <Detail label="Email">{patient.email}</Detail>
                <Detail label="Age">{view.age && `${view.age} years`}</Detail>
                <Detail label="Weight">{view.weight_kg && `${view.weight_kg} kg`}</Detail>
                <Detail label="Diabetes type">
                  {DIABETES_LABEL[view.diabetes_type] ?? view.diabetes_type}
                </Detail>
              </dl>
            </Panel>
            <Panel title="Insulin settings">
              <dl className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                <Detail label="Insulin-to-carb ratio">
                  <span className="tabular">1 unit : {view.insulin_ratio} g</span>
                </Detail>
                <Detail label="Correction factor">
                  <span className="tabular">{fmt(Number(view.sensitivity))} {unit} per unit</span>
                </Detail>
                <Detail label="Target glucose">
                  <span className="tabular">{fmt(Number(view.target_glucose))} {unit}</span>
                </Detail>
              </dl>
            </Panel>
          </>
        )}

        <DoctorLink linked={Boolean(patient.doctor_id)} />

        <Panel title="Account">
          <dl className="grid gap-4 sm:grid-cols-2">
            <Detail label="Account number">
              <span className="tabular">{patient.id}</span>
            </Detail>
            <Detail label="Joined">
              {patient.created_at && new Date(patient.created_at).toLocaleDateString()}
            </Detail>
            {patient.is_ramadan_mode && <Detail label="Ramadan mode">On</Detail>}
          </dl>
          <Button variant="secondary" onClick={logout} icon={<LogOut size={16} aria-hidden />} className="mt-5">
            Log out
          </Button>
        </Panel>
      </div>
    </>
  );
}
