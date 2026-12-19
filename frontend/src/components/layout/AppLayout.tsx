import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import { Suspense, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { motion } from "motion/react";
import { pageEnter } from "../../lib/motion";
import { Sidebar } from "./Sidebar";
import { MobileTabBar } from "./MobileTabBar";
import { CurrentPatientTab } from "./CurrentPatientTab";
import { PAGE_TITLES } from "./navItems";
import { Mark } from "../brand/Mark";
import { ZelligeBackdrop } from "../brand/ZelligeBackdrop";
import { ReadingChip } from "../glucose/ReadingChip";
import { LogReadingDialog } from "../glucose/LogReadingDialog";
import { Button, LoadingBlock } from "../ui";
import {
  GlucoseDataProvider,
  useGlucoseData,
} from "../../context/GlucoseDataContext";

function TopBar() {
  const { canLog, openLog } = useGlucoseData();
  const { t } = useTranslation();
  return (
    <header className="sticky top-0 z-20 border-b border-white/60 bg-paper/60 backdrop-blur-xl">
      <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3 px-4 md:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <span className="lg:hidden">
            <Mark size={26} />
          </span>
          <CurrentPatientTab />
        </div>
        <div className="flex shrink-0 items-center gap-4">
          <ReadingChip />
          {canLog && (
            <Button
              onClick={openLog}
              icon={<Plus size={16} aria-hidden />}
              className="max-sm:px-3"
              aria-label={t("shell.logAReading")}>
              <span className="max-sm:hidden">{t("shell.logReading")}</span>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}

export function AppLayout() {
  const { pathname } = useLocation();
  const { t, i18n } = useTranslation();

  useEffect(() => {
    const page = PAGE_TITLES[pathname];
    document.title = page ? `${t(page)} – GlucoTwin` : "GlucoTwin";
  }, [pathname, t, i18n.language]);

  return (
    <GlucoseDataProvider>
      <ZelligeBackdrop />
      <div className="relative isolate flex min-h-screen">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar />
          <main
            id="main"
            className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 md:px-8 md:pt-8 lg:pb-12">
            <motion.div key={pathname} variants={pageEnter} initial="hidden" animate="show">
              <Suspense fallback={<LoadingBlock />}>
                <Outlet />
              </Suspense>
            </motion.div>
          </main>
        </div>
      </div>
      <MobileTabBar />
      <LogReadingDialog />
    </GlucoseDataProvider>
  );
}
