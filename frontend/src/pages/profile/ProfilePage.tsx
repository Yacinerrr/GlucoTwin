import { useTranslation } from "react-i18next";
import { PreferencesPanel } from "../../components/settings/PreferencesPanel";
import { useEffect, useState } from "react";
import { useAuth } from "../../context/Authcontext";
import { patientAPI, doctorAPI } from "../../services/api";
import PatientProfile from "./PatientProfile";
import DoctorProfile from "./DoctorProfile";
import { LoadingBlock, Notice } from "../../components/ui";
import { AxiosError } from "axios";

interface ProfileData {
  id: number;
  full_name: string;
  email: string;
  role?: string;
}

export function ProfilePage() {
  const { t } = useTranslation();
  const { user, isLoading: authLoading } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profileData, setProfileData] = useState<ProfileData | null>(null);

  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        if (!user) {
          setError(t("profile.notFound"));
          return;
        }

        let data;
        if (user.role === "doctor") {
          data = await doctorAPI.getProfile();
        } else {
          data = await patientAPI.getProfile();
        }

        setProfileData(data);
      } catch (err) {
        console.error("Error fetching profile:", err);
        const axiosError = err as AxiosError<{ detail: string }>;
        setError(
          axiosError.response?.data?.detail || t("profile.loadFallback"),
        );
      } finally {
        setIsLoading(false);
      }
    };

    if (!authLoading && user) {
      fetchProfileData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading]);

  if (authLoading || isLoading) {
    return <LoadingBlock label={t("profile.loading")} />;
  }

  if (error) {
    return <Notice tone="error">{t("profile.loadError", { error })}</Notice>;
  }

  if (!user) {
    return <Notice>{t("profile.logIn")}</Notice>;
  }

  return (
    <section>
      {user.role === "doctor" && profileData ? (
        <DoctorProfile doctor={profileData} />
      ) : profileData ? (
        <PatientProfile patient={profileData} />
      ) : null}
      <div className="mt-5">
        <PreferencesPanel />
      </div>
    </section>
  );
}
