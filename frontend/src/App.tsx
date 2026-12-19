import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { LoadingBlock } from "./components/ui";

// Each page loads on first visit, so the first download stays small.
const AuthScreen = lazy(() => import("./pages/authentification/authentificationpage"));
const DashboardPage = lazy(() =>
  import("./pages/dashboard/DashboardPage").then((m) => ({ default: m.DashboardPage })),
);
const ProfilePage = lazy(() =>
  import("./pages/profile/ProfilePage").then((m) => ({ default: m.ProfilePage })),
);
const TwinInsightsPage = lazy(() =>
  import("./pages/insights/twin_insights").then((m) => ({ default: m.TwinInsightsPage })),
);
const RamadanPage = lazy(() =>
  import("./pages/ramadan/RamadanPage").then((m) => ({ default: m.RamadanPage })),
);
const MealAnalysis = lazy(() => import("./pages/mealScanner/MealAnalysis"));
const LandingPage = lazy(() => import("./pages/landing/LandingPage"));

function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <Suspense fallback={<LoadingBlock />}>
            <LandingPage />
          </Suspense>
        }
      />
      <Route
        path="/auth"
        element={
          <Suspense fallback={<LoadingBlock />}>
            <AuthScreen />
          </Suspense>
        }
      />
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        <Route path="/food" element={<ProtectedRoute><MealAnalysis /></ProtectedRoute>} />
        <Route path="/insights" element={<ProtectedRoute><TwinInsightsPage /></ProtectedRoute>} />
        <Route path="/ramadan" element={<ProtectedRoute><RamadanPage /></ProtectedRoute>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
