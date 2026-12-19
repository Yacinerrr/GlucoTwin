import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/Authcontext";
import { useCurrentPatient } from "../../context/CurrentPatientContext";

/** Doctors only: choose which linked patient the app is showing. */
export function CurrentPatientTab() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { currentPatient, patients, setCurrentPatient, isLoadingPatients } =
    useCurrentPatient();

  if (user?.role !== "doctor") {
    return null;
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      <label htmlFor="current-patient" className="shrink-0 text-sm text-ink-2">
        {t("shell.patient")}
      </label>
      <select
        id="current-patient"
        value={currentPatient?.id ?? ""}
        disabled={isLoadingPatients || patients.length === 0}
        onChange={(e) => {
          const next = patients.find((p) => p.id === Number(e.target.value));
          setCurrentPatient(next ?? null);
        }}
        className="min-h-11 min-w-0 max-w-[14rem] truncate rounded-control border border-mist bg-surface px-3 text-[15px] font-medium text-ink hover:border-ink-3 focus:border-ink focus:outline-none">
        {isLoadingPatients ? (
          <option value="">{t("shell.loadingPatients")}</option>
        ) : patients.length === 0 ? (
          <option value="">{t("shell.noLinkedPatients")}</option>
        ) : (
          <>
            <option value="">{t("shell.choosePatient")}</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name}
              </option>
            ))}
          </>
        )}
      </select>
    </div>
  );
}
