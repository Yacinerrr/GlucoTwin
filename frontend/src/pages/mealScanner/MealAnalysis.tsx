import React, { useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Camera, ImageUp, RotateCcw } from "lucide-react";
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

const CUISINES: { value: FoodType; title: string; examples: string }[] = [
  {
    value: "algerian",
    title: "Algerian",
    examples: "Couscous, chekchoukha, rachta, tajine, lham hlou and more",
  },
  {
    value: "global",
    title: "International",
    examples: "101 common dishes, from pizza and sushi to burgers",
  },
];

function prettyLabel(label: string) {
  const s = label.replace(/[_-]+/g, " ").trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function confidenceWords(p: number) {
  if (p >= 0.8) return "Confident match";
  if (p >= 0.5) return "Likely match";
  return "Uncertain match, check the photo";
}

export default function MealAnalysis() {
  const navigate = useNavigate();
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
      setError("Choose a cuisine and add a photo first.");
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
            : `The server answered with an error (${response.status}).`,
        );
      }

      const data: PredictionResult = await response.json();
      setPrediction(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      setError(
        message === "Failed to fetch"
          ? "Can't reach the GlucoTwin server. Check that it's running, then try again."
          : `Couldn't analyse this photo. ${message}`,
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
        title="Scan a meal"
        description="Take or upload a photo and GlucoTwin names the dish. Then add its carbs to get a dose suggestion."
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Panel title="Your meal">
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-ink">Cuisine</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {CUISINES.map((c) => {
                const checked = selectedFoodType === c.value;
                return (
                  <label
                    key={c.value}
                    className={cx(
                      "relative flex min-h-11 cursor-pointer flex-col rounded-control border px-4 py-3 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink",
                      checked
                        ? "border-ink bg-paper shadow-[inset_0_0_0_1px_var(--color-ink)]"
                        : "border-mist hover:border-ink-3",
                    )}>
                    <input
                      type="radio"
                      name="cuisine"
                      value={c.value}
                      checked={checked}
                      onChange={() => {
                        setSelectedFoodType(c.value);
                        setPrediction(null);
                      }}
                      className="sr-only"
                    />
                    <span className="font-medium text-ink">{c.title}</span>
                    <span className="mt-0.5 text-sm text-ink-2">{c.examples}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="mt-5">
            <p className="mb-2 text-sm font-medium text-ink">Photo</p>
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
                <img
                  src={imagePreview}
                  alt="Your meal photo"
                  className="aspect-[16/10] max-h-72 w-full object-cover"
                />
                <div className="flex items-center justify-between gap-3 border-t border-line bg-paper px-3 py-2">
                  <span className="truncate text-sm text-ink-2">{imageFile?.name}</span>
                  <label
                    htmlFor={fileId}
                    className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-control px-2 text-sm font-medium text-ink hover:bg-line">
                    <ImageUp size={16} aria-hidden /> Change photo
                  </label>
                </div>
              </div>
            ) : (
              <label
                htmlFor={fileId}
                className="flex aspect-[16/10] max-h-72 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-panel border border-dashed border-mist bg-paper text-center transition-colors hover:border-ink-3">
                <Camera size={28} className="text-ink-2" aria-hidden />
                <span className="font-medium text-ink">Take or choose a photo</span>
                <span className="text-sm text-ink-3">JPG, PNG or WebP. A clear, top-down shot works best.</span>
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
              {isLoading ? "Analysing" : "Identify dish"}
            </Button>
            {(imageFile || prediction) && (
              <Button variant="quiet" onClick={resetAnalysis} icon={<RotateCcw size={16} aria-hidden />}>
                Start over
              </Button>
            )}
          </div>
          {!selectedFoodType && imageFile && (
            <p className="mt-2 text-sm text-ink-2">Choose a cuisine to continue.</p>
          )}
        </Panel>

        <Panel title="Result">
          <div aria-live="polite">
            <AnimatePresence mode="wait">
              {prediction ? (
                <motion.div
                  key={prediction.food_name}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
                  <p className="text-sm text-ink-2">Looks like</p>
                  <p className="mt-1 text-3xl font-semibold tracking-[-0.01em] text-ink">
                    {prettyLabel(prediction.food_name)}
                  </p>
                  <div className="mt-4">
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="text-ink-2">{confidenceWords(prediction.confidence)}</span>
                      <span className="font-medium tabular text-ink">
                        {(prediction.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
                      <div
                        className={cx(
                          "h-full rounded-full",
                          prediction.confidence >= 0.5 ? "bg-range" : "bg-high",
                        )}
                        style={{ width: `${prediction.confidence * 100}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-6 border-t border-line pt-5">
                    <TextField
                      label="Carbs in this portion"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={400}
                      value={carbs}
                      onChange={(e) => setCarbs(e.target.value)}
                      suffix="g"
                      hint="The scanner names the dish but doesn't estimate carbs yet. Use the label, your carb counting guide, or your dietitian's list."
                    />
                    <Button
                      className="mt-4"
                      disabled={!carbsValid}
                      onClick={() => navigate(`/insights?carbs=${encodeURIComponent(carbsNum)}`)}>
                      Get a dose for this meal
                    </Button>
                  </div>
                </motion.div>
              ) : isLoading ? (
                <motion.p key="loading" className="text-ink-2" role="status">
                  Looking at your photo
                </motion.p>
              ) : (
                <motion.div key="empty" className="text-ink-2">
                  <p>Nothing analysed yet.</p>
                  <p className="mt-1 text-sm">
                    Choose a cuisine and add a photo, then select Identify dish.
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
