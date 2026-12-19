import { useTranslation } from "react-i18next";
import i18n from "../../i18n";
import React, { useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Camera, ImageUp, RotateCcw, ScanLine } from "lucide-react";
import {
  Button,
  Notice,
  PageHeader,
  Panel,
  TextField,
} from "../../components/ui";
import { cx } from "../../lib/cx";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

type FoodType = "algerian" | "global";

interface PredictionResult {
  food_name: string;
  confidence: number;
  food_type?: string;
}

const CUISINES: FoodType[] = ["algerian", "global"];

function prettyLabel(label: string) {
  const s = label.replace(/[_-]+/g, " ").trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function confidenceWords(p: number) {
  if (p >= 0.8) return i18n.t("meals.confidence.high");
  if (p >= 0.5) return i18n.t("meals.confidence.mid");
  return i18n.t("meals.confidence.low");
}

export default function MealAnalysis() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const fileId = useId();
  const [selectedFoodType, setSelectedFoodType] = useState<FoodType | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [carbs, setCarbs] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Release the preview URL when it changes or the page closes.
  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setPrediction(null);
    setError(null);
  };

  const handleAnalyze = async () => {
    if (!imageFile || !selectedFoodType) {
      setError(t("meals.chooseFirst"));
      return;
    }

    setIsLoading(true);
    setError(null);
    setPrediction(null);

    try {
      const formData = new FormData();
      formData.append("file", imageFile);
      formData.append("food_type", selectedFoodType);

      const response = await fetch(`${API_BASE_URL}/predict`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(
          typeof errData?.detail === "string"
            ? errData.detail
            : t("meals.serverError", { status: response.status }),
        );
      }

      const data: PredictionResult = await response.json();
      setPrediction(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      setError(
        message === "Failed to fetch"
          ? t("meals.unreachable")
          : t("meals.analyseError", { message }),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const resetAnalysis = () => {
    setImageFile(null);
    setImagePreview(null);
    setPrediction(null);
    setError(null);
    setCarbs("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const carbsNum = Number(carbs);
  const carbsValid = carbs !== "" && carbsNum >= 0 && carbsNum <= 400;

  return (
    <>
      <PageHeader
        title={t("meals.title")}
        description={t("meals.desc")}
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Panel title={t("meals.yourMeal")}>
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-ink">{t("meals.cuisine")}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {CUISINES.map((c) => {
                const checked = selectedFoodType === c;
                return (
                  <label
                    key={c}
                    className={cx(
                      "relative flex min-h-11 cursor-pointer flex-col rounded-[18px] border px-4 py-3 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-forest",
                      checked
                        ? "border-forest bg-mint shadow-[inset_0_0_0_1px_var(--color-forest)]"
                        : "border-mist hover:border-range hover:bg-mint/50",
                    )}>
                    <input
                      type="radio"
                      name="cuisine"
                      value={c}
                      checked={checked}
                      onChange={() => {
                        setSelectedFoodType(c);
                        setPrediction(null);
                      }}
                      className="sr-only"
                    />
                    <span className="font-medium text-ink">{t(`meals.cuisines.${c}.title`)}</span>
                    <span className="mt-0.5 text-sm text-ink-2">{t(`meals.cuisines.${c}.examples`)}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="mt-5">
            <p className="mb-2 text-sm font-medium text-ink">{t("meals.photo")}</p>
            <input
              ref={fileInputRef}
              id={fileId}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleImageChange}
              className="sr-only"
            />
            {imagePreview ? (
              <div className="overflow-hidden rounded-panel border border-line">
                <div className="relative">
                  <motion.img
                    key={imagePreview}
                    src={imagePreview}
                    alt={t("meals.photoAlt")}
                    className="aspect-[16/10] max-h-72 w-full object-cover"
                    initial={{ opacity: 0, scale: 1.04 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  />
                  {/* While the model looks at the photo, a scan frame sweeps it. */}
                  <AnimatePresence>
                    {isLoading && (
                      <motion.div
                        aria-hidden
                        className="absolute inset-0 bg-forest/25"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}>
                        <div className="absolute inset-4 rounded-[14px] border-2 border-dashed border-white/70" />
                        <motion.div
                          className="absolute inset-x-4 h-0.5 rounded-full bg-[#8fdcb9] shadow-[0_0_16px_4px_rgb(143_220_185/0.6)]"
                          initial={{ top: "8%" }}
                          animate={{ top: ["8%", "92%", "8%"] }}
                          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-line bg-paper px-3 py-2">
                  <span className="truncate text-sm text-ink-2">{imageFile?.name}</span>
                  <label
                    htmlFor={fileId}
                    className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-control px-2 text-sm font-medium text-ink hover:bg-line">
                    <ImageUp size={16} aria-hidden /> {t("meals.changePhoto")}
                  </label>
                </div>
              </div>
            ) : (
              <label
                htmlFor={fileId}
                className="group flex aspect-[16/10] max-h-72 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-panel border border-dashed border-mint-2 bg-mint/60 text-center transition-colors hover:border-range hover:bg-mint">
                <span className="mb-1 grid size-14 place-items-center rounded-full bg-surface text-forest shadow-card transition-transform duration-300 group-hover:-translate-y-1">
                  <Camera size={24} aria-hidden />
                </span>
                <span className="font-medium text-ink">{t("meals.takePhoto")}</span>
                <span className="text-sm text-ink-3">{t("meals.photoHint")}</span>
              </label>
            )}
          </div>

          {error && (
            <Notice tone="error" className="mt-4">
              {error}
            </Notice>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              onClick={handleAnalyze}
              busy={isLoading}
              disabled={!imageFile || !selectedFoodType}>
              {isLoading ? t("meals.analysing") : t("meals.identify")}
            </Button>
            {(imageFile || prediction) && (
              <Button variant="quiet" onClick={resetAnalysis} icon={<RotateCcw size={16} aria-hidden />}>
                {t("meals.startOver")}
              </Button>
            )}
          </div>
          {!selectedFoodType && imageFile && (
            <p className="mt-2 text-sm text-ink-2">{t("meals.chooseCuisine")}</p>
          )}
        </Panel>

        <Panel title={t("meals.result")}>
          <div aria-live="polite">
            <AnimatePresence mode="wait">
              {prediction ? (
                <motion.div
                  key={prediction.food_name}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
                  <p className="text-sm text-ink-2">{t("meals.looksLike")}</p>
                  <p className="mt-1 text-3xl font-semibold tracking-[-0.02em] text-forest">
                    {prettyLabel(prediction.food_name)}
                  </p>
                  <div className="mt-4">
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="text-ink-2">{confidenceWords(prediction.confidence)}</span>
                      <span className="font-medium tabular text-ink">
                        {(prediction.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line" aria-hidden>
                      <motion.div
                        className={cx(
                          "h-full rounded-full",
                          prediction.confidence >= 0.5 ? "bg-range" : "bg-high",
                        )}
                        initial={{ width: 0 }}
                        animate={{ width: `${prediction.confidence * 100}%` }}
                        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
                      />
                    </div>
                  </div>

                  <div className="mt-6 border-t border-line pt-5">
                    <TextField
                      label={t("meals.carbs")}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={400}
                      value={carbs}
                      onChange={(e) => setCarbs(e.target.value)}
                      suffix="g"
                      hint={t("meals.carbsHint")}
                    />
                    <Button
                      className="mt-4"
                      disabled={!carbsValid}
                      onClick={() => navigate(`/insights?carbs=${encodeURIComponent(carbsNum)}`)}>
                      {t("meals.getDose")}
                    </Button>
                  </div>
                </motion.div>
              ) : isLoading ? (
                <motion.p key="loading" className="text-ink-2" role="status">
                  {t("meals.looking")}
                </motion.p>
              ) : (
                <motion.div key="empty" className="flex flex-col items-center py-6 text-center text-ink-2">
                  <span className="grid size-14 place-items-center rounded-full bg-mint text-range">
                    <ScanLine size={24} aria-hidden />
                  </span>
                  <p className="mt-3 font-medium text-ink">{t("meals.nothing")}</p>
                  <p className="mt-1 max-w-xs text-sm">
                    {t("meals.nothingBody")}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </Panel>
      </div>
    </>
  );
}
