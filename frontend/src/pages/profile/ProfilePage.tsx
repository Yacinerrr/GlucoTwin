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
          setError("User not found");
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
          axiosError.response?.data?.detail || "Failed to load profile data",
        );
      } finally {
        setIsLoading(false);
      }
    };

    if (!authLoading && user) {
      fetchProfileData();
    }
  }, [user, authLoading]);

  if (authLoading || isLoading) {
    return <LoadingBlock label="Loading your profile" />;
  }

  if (error) {
    return <Notice tone="error">Couldn't load your profile. {error}</Notice>;
  }

  if (!user) {
    return <Notice>Log in to see your profile.</Notice>;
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
