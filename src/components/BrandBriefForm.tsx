"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

import { briefSchema as formSchema, personalityTraits, type Brief as FormValues } from "@/lib/brief";
import { clearLastBrief, readLastBrief, saveBrief, saveLastBrief } from "@/lib/brief-storage";

const AUTOSAVE_DEBOUNCE_MS = 500;

const DEFAULT_VALUES: FormValues = {
  brandName: "",
  industry: "",
  description: "",
  audience: "",
  goals: "",
  competitors: "",
  personalityTraits: [],
  keywords: "",
  colors: "",
};

function isBriefEmpty(values: Partial<FormValues>): boolean {
  if (Array.isArray(values.personalityTraits) && values.personalityTraits.length > 0) {
    return false;
  }

  return (
    !values.brandName?.trim() &&
    !values.industry?.trim() &&
    !values.description?.trim() &&
    !values.audience?.trim() &&
    !values.goals?.trim() &&
    !values.competitors?.trim() &&
    !values.keywords?.trim() &&
    !values.colors?.trim()
  );
}

export default function BrandBriefForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [boardId, setBoardId] = useState<string | null>(null);
  const [showRestoredNotice, setShowRestoredNotice] = useState(false);
  const firstErrorRef = useRef<HTMLInputElement | HTMLTextAreaElement | HTMLFieldSetElement | null>(null);
  const autosaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSnapshotRef = useRef<Partial<FormValues> | null>(null);
  const isResettingRef = useRef(false);

  const cancelPendingAutosave = useCallback(() => {
    if (autosaveTimeoutRef.current) {
      clearTimeout(autosaveTimeoutRef.current);
      autosaveTimeoutRef.current = null;
    }
    pendingSnapshotRef.current = null;
  }, []);

  const flushPendingAutosave = useCallback(() => {
    if (!autosaveTimeoutRef.current || !pendingSnapshotRef.current) return;

    clearTimeout(autosaveTimeoutRef.current);
    autosaveTimeoutRef.current = null;

    const snapshot = pendingSnapshotRef.current;
    pendingSnapshotRef.current = null;

    if (isBriefEmpty(snapshot)) {
      clearLastBrief();
    } else {
      saveLastBrief(snapshot);
    }
  }, []);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
    clearErrors,
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const descriptionValue = watch("description") ?? "";
  const keywordsValue = watch("keywords") ?? "";
  const selectedTraits = watch("personalityTraits") ?? [];

  const descriptionCount = descriptionValue.length;
  const keywordCount = keywordsValue.split(/\s+/).filter(Boolean).length;

  useEffect(() => {
    const saved = readLastBrief();
    if (!saved) return;

    isResettingRef.current = true;
    reset({ ...DEFAULT_VALUES, ...saved });
    isResettingRef.current = false;
    setShowRestoredNotice(true);
  }, [reset]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/incompatible-library
    const subscription = watch((values) => {
      if (isResettingRef.current) return;

      if (autosaveTimeoutRef.current) {
        clearTimeout(autosaveTimeoutRef.current);
      }

      pendingSnapshotRef.current = {
        ...values,
        personalityTraits: values.personalityTraits?.filter(
          (trait): trait is (typeof personalityTraits)[number] => Boolean(trait),
        ),
      };

      autosaveTimeoutRef.current = setTimeout(flushPendingAutosave, AUTOSAVE_DEBOUNCE_MS);
    });

    window.addEventListener("pagehide", flushPendingAutosave);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener("pagehide", flushPendingAutosave);
      flushPendingAutosave();
    };
  }, [watch, flushPendingAutosave]);

  useEffect(() => {
    if (errors.brandName) {
      firstErrorRef.current = document.getElementById("brandName") as HTMLInputElement | null;
      firstErrorRef.current?.focus();
      return;
    }
    if (errors.industry) {
      firstErrorRef.current = document.getElementById("industry") as HTMLInputElement | null;
      firstErrorRef.current?.focus();
      return;
    }
    if (errors.description) {
      firstErrorRef.current = document.getElementById("description") as HTMLTextAreaElement | null;
      firstErrorRef.current?.focus();
      return;
    }
    if (errors.audience) {
      firstErrorRef.current = document.getElementById("audience") as HTMLInputElement | null;
      firstErrorRef.current?.focus();
      return;
    }
    if (errors.goals) {
      firstErrorRef.current = document.getElementById("goals") as HTMLTextAreaElement | null;
      firstErrorRef.current?.focus();
      return;
    }
    if (errors.personalityTraits) {
      firstErrorRef.current = document.getElementById("personality-traits") as HTMLFieldSetElement | null;
      firstErrorRef.current?.focus();
      return;
    }
    if (errors.keywords) {
      firstErrorRef.current = document.getElementById("keywords") as HTMLInputElement | null;
      firstErrorRef.current?.focus();
      return;
    }
  }, [errors]);

  const onSubmit = async (values: FormValues) => {
    setIsSubmitting(true);
    setIsSuccess(false);
    clearErrors();

    const parsed = formSchema.safeParse(values);
    if (!parsed.success) {
      setIsSubmitting(false);
      return;
    }

    cancelPendingAutosave();

    console.log("Brand brief data:", parsed.data);
  const newBoardId = crypto.randomUUID();
  saveBrief(newBoardId, parsed.data);
  saveLastBrief(parsed.data);
  setBoardId(newBoardId);
    setIsSubmitting(false);
    setIsSuccess(true);
  };

  const handleStartFresh = () => {
    cancelPendingAutosave();
    clearLastBrief();
    isResettingRef.current = true;
    reset(DEFAULT_VALUES);
    isResettingRef.current = false;
    clearErrors();
    setIsSuccess(false);
    setBoardId(null);
    setShowRestoredNotice(false);
    (document.getElementById("brandName") as HTMLInputElement | null)?.focus();
  };

  const toggleTrait = (trait: (typeof personalityTraits)[number]) => {
    const next = selectedTraits.includes(trait)
      ? selectedTraits.filter((item) => item !== trait)
      : [...selectedTraits, trait];
    setValue("personalityTraits", next, { shouldValidate: true, shouldDirty: true });
  };

  const getErrorId = (field: keyof FormValues) => `${field}-error`;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mx-auto flex w-full max-w-3xl flex-col gap-6 rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm" noValidate>
      <div className="space-y-2">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-zinc-500">Brand brief</p>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-950">Create a concise brand brief</h1>
        <p className="text-sm text-zinc-600">Shape your brand story with the essentials before you start the AI workflow.</p>
      </div>

      <div
        className={
          showRestoredNotice
            ? "flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-700"
            : "sr-only"
        }
      >
        <p role="status">{showRestoredNotice ? "Restored your last brief." : null}</p>
        {showRestoredNotice ? (
          <Button type="button" variant="outline" size="sm" onClick={handleStartFresh}>
            Start fresh
          </Button>
        ) : null}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="brandName">Brand name</Label>
          <Input id="brandName" {...register("brandName")} aria-invalid={Boolean(errors.brandName)} aria-describedby={errors.brandName ? getErrorId("brandName") : undefined} />
          {errors.brandName ? <p id={getErrorId("brandName")} role="alert" className="text-sm text-red-600">{errors.brandName.message}</p> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="industry">Industry/niche</Label>
          <Input id="industry" {...register("industry")} aria-invalid={Boolean(errors.industry)} aria-describedby={errors.industry ? getErrorId("industry") : undefined} />
          {errors.industry ? <p id={getErrorId("industry")} role="alert" className="text-sm text-red-600">{errors.industry.message}</p> : null}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">One-sentence description</Label>
        <Textarea id="description" {...register("description")} maxLength={150} aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? `${getErrorId("description")} description-count` : "description-count"} />
        <div className="flex items-center justify-between text-sm">
          <span className="text-zinc-500">Describe the brand in one sentence.</span>
          <span id="description-count" className={descriptionCount > 150 ? "text-red-600" : "text-zinc-500"}>{descriptionCount}/150</span>
        </div>
        {errors.description ? <p id={getErrorId("description")} role="alert" className="text-sm text-red-600">{errors.description.message}</p> : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="audience">Target audience</Label>
        <Input id="audience" {...register("audience")} aria-invalid={Boolean(errors.audience)} aria-describedby={errors.audience ? getErrorId("audience") : undefined} />
        {errors.audience ? <p id={getErrorId("audience")} role="alert" className="text-sm text-red-600">{errors.audience.message}</p> : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="goals">Brand goals</Label>
        <Textarea id="goals" {...register("goals")} maxLength={150} aria-invalid={Boolean(errors.goals)} aria-describedby={errors.goals ? getErrorId("goals") : undefined} />
        {errors.goals ? <p id={getErrorId("goals")} role="alert" className="text-sm text-red-600">{errors.goals.message}</p> : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="competitors">Competitors</Label>
        <Input id="competitors" {...register("competitors")} aria-invalid={Boolean(errors.competitors)} aria-describedby={errors.competitors ? getErrorId("competitors") : undefined} />
        {errors.competitors ? <p id={getErrorId("competitors")} role="alert" className="text-sm text-red-600">{errors.competitors.message}</p> : null}
      </div>

      <div className="space-y-3">
        <fieldset id="personality-traits" tabIndex={-1} className="space-y-3" aria-invalid={Boolean(errors.personalityTraits)} aria-describedby={errors.personalityTraits ? getErrorId("personalityTraits") : undefined}>
          <legend className="text-sm font-medium text-zinc-900">Personality traits</legend>
          <div className="flex flex-wrap gap-2">
            {personalityTraits.map((trait) => {
              const checked = selectedTraits.includes(trait);
              return (
                <label key={trait} className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-2 text-sm transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 ${checked ? "border-zinc-950 bg-zinc-950 text-white" : "border-zinc-300 bg-white text-zinc-700"}`}>
                  <input type="checkbox" className="sr-only" checked={checked} onChange={() => toggleTrait(trait)} />
                  {checked ? <Check aria-hidden="true" className="size-3.5" /> : null}
                  <span>{trait}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
        {errors.personalityTraits ? <p id={getErrorId("personalityTraits")} role="alert" className="text-sm text-red-600">{errors.personalityTraits.message}</p> : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="keywords">Keywords</Label>
        <Input id="keywords" {...register("keywords")} placeholder="3 words that make you different, not just modern/bold/etc." aria-invalid={Boolean(errors.keywords)} aria-describedby={errors.keywords ? `${getErrorId("keywords")} keywords-helper` : "keywords-helper"} />
        <p id="keywords-helper" className="text-sm text-zinc-500">Avoid repeating your personality traits here — aim for something more specific to your brand.</p>
        <p className="text-sm text-zinc-500">{keywordCount}/3 keywords</p>
        {errors.keywords ? <p id={getErrorId("keywords")} role="alert" className="text-sm text-red-600">{errors.keywords.message}</p> : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="colors">Colors you like/dislike</Label>
        <Input id="colors" {...register("colors")} aria-invalid={Boolean(errors.colors)} aria-describedby={errors.colors ? getErrorId("colors") : undefined} />
        {errors.colors ? <p id={getErrorId("colors")} role="alert" className="text-sm text-red-600">{errors.colors.message}</p> : null}
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-zinc-200 pt-4">
        <div className="text-sm text-zinc-600">
          {isSuccess ? <span className="font-medium text-green-600">Brand brief submitted successfully.</span> : null}
          {isSuccess && boardId ? (
            <Link href={`/results/${boardId}`} className="ml-3 font-medium text-primary underline-offset-4 hover:underline">
              Continue to your chat
            </Link>
          ) : null}
        </div>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Submitting..." : "Submit brand brief"}
        </Button>
      </div>
    </form>
  );
}
