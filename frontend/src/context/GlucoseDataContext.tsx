import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "./Authcontext";
import { useCurrentPatient } from "./CurrentPatientContext";
import { glucoseAPI, type GlucoseReading } from "../services/api";
import { parseServerDate } from "../lib/glucose";

export interface Reading {
  id: number;
  value: number;
  at: Date;
}

type Status = "idle" | "loading" | "ready" | "error";

interface GlucoseDataValue {
  /** Whose readings these are: the signed-in patient, or the doctor's selected patient. */
  subjectId: number | null;
  /** Oldest first. */
  readings: Reading[];
  latest: Reading | null;
  status: Status;
  error: string | null;
  refresh: () => Promise<void>;
  /** Only patients can log their own readings (the API is patient-only). */
  canLog: boolean;
  isLogOpen: boolean;
  openLog: () => void;
  closeLog: () => void;
}

const GlucoseDataContext = createContext<GlucoseDataValue | undefined>(undefined);

function toReading(r: GlucoseReading): Reading {
  return { id: r.id, value: r.glucose_value, at: parseServerDate(r.recorded_at) };
}

export function GlucoseDataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { currentPatient } = useCurrentPatient();
  const [readings, setReadings] = useState<Reading[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [isLogOpen, setLogOpen] = useState(false);

  const isPatient = user?.role === "patient";
  const subjectId = isPatient ? (user?.id ?? null) : (currentPatient?.id ?? null);

  const refresh = useCallback(async () => {
    if (!user || subjectId === null) {
      setReadings([]);
      setStatus("idle");
      return;
    }
    setStatus("loading");
    setError(null);
    try {
      const data = isPatient
        ? await glucoseAPI.getHistory()
        : await glucoseAPI.getPatientHistory(subjectId);
      const sorted = data
        .map(toReading)
        .sort((a, b) => a.at.getTime() - b.at.getTime());
      setReadings(sorted);
      setStatus("ready");
    } catch (err) {
      console.error("Failed to load glucose history:", err);
      setReadings([]);
      setError("Couldn't load glucose readings. Check that the server is running.");
      setStatus("error");
    }
  }, [user, subjectId, isPatient]);

  // Load readings whenever the person (or selected patient) changes.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on mount
    refresh();
  }, [refresh]);

  const value = useMemo<GlucoseDataValue>(
    () => ({
      subjectId,
      readings,
      latest: readings.length ? readings[readings.length - 1] : null,
      status,
      error,
      refresh,
      canLog: isPatient,
      isLogOpen,
      openLog: () => setLogOpen(true),
      closeLog: () => setLogOpen(false),
    }),
    [subjectId, readings, status, error, refresh, isPatient, isLogOpen],
  );

  return (
    <GlucoseDataContext.Provider value={value}>
      {children}
    </GlucoseDataContext.Provider>
  );
}

// Hook lives next to its provider, like the app's other contexts.
// eslint-disable-next-line react-refresh/only-export-components
export function useGlucoseData() {
  const ctx = useContext(GlucoseDataContext);
  if (!ctx) {
    throw new Error("useGlucoseData must be used within GlucoseDataProvider");
  }
  return ctx;
}
