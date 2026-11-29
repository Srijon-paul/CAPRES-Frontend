import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Loader2,
  Moon,
  Sun,
} from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { apiClient, ApiClientError } from "@/lib/apiClient";
import type { InstitutionRegistrationPayload } from "@/types/api";

const institutionRegistrationSchema = z.object({
  name: z.string().trim().min(1, "Institution name is required"),
  email: z.string().email("Valid institutional email is required"),
  website: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || z.string().url().safeParse(val).success,
      "Website must be a valid URL (e.g., https://university.edu)"
    ),
  phoneNumber: z.string().trim().min(1, "Phone number is required"),
  addressLine1: z.string().trim().min(1, "Address line 1 is required"),
  addressLine2: z.string().trim(),
  district: z.string().trim().min(1, "District is required"),
  state: z.string().trim().min(1, "State is required"),
  postalCode: z.string().trim().min(1, "Postal code is required"),
});

type RegistrationFormValues = z.infer<typeof institutionRegistrationSchema>;

export function RegisterInstitutionPage() {
  const { theme, toggleTheme } = useTheme();
  const [apiError, setApiError] = useState<string | null>(null);
  const [submittedInstitution, setSubmittedInstitution] = useState<string | null>(
    null
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegistrationFormValues>({
    resolver: zodResolver(institutionRegistrationSchema),
    defaultValues: {
      name: "",
      email: "",
      website: "",
      phoneNumber: "",
      addressLine1: "",
      addressLine2: "",
      district: "",
      state: "",
      postalCode: "",
    },
  });

  const onSubmit = async (values: RegistrationFormValues) => {
    setApiError(null);
    const payload: InstitutionRegistrationPayload = {
      name: values.name,
      email: values.email,
      phoneNumber: values.phoneNumber,
      addressLine1: values.addressLine1,
      district: values.district,
      state: values.state,
      postalCode: values.postalCode,
      ...(values.website ? { website: values.website } : {}),
      ...(values.addressLine2 ? { addressLine2: values.addressLine2 } : {}),
    };

    try {
      await apiClient.post("/institutions/registrations", payload);
      setSubmittedInstitution(values.name);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setApiError(err.message);
      } else {
        setApiError("Failed to submit institution registration.");
      }
    }
  };

  if (submittedInstitution) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] px-4 py-12">
        <div className="animate-scale-in w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-[var(--text-primary)]">
            Registration Submitted
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
            Your registration for{" "}
            <strong className="text-[var(--text-primary)]">
              {submittedInstitution}
            </strong>{" "}
            has been received. A{" "}
            <strong className="text-[var(--text-primary)]">Super Admin</strong>{" "}
            will review and verify your institution before provisioning your
            administrator account.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              Go to Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl animate-fade-in-up">
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              Already registered? Sign In →
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              {theme === "light" ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[var(--text-primary)]">
                Register Institution
              </h1>
              <p className="text-sm text-[var(--text-secondary)]">
                Submit your academic institution for Super Admin verification.
              </p>
            </div>
          </div>

          {apiError && (
            <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{apiError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                  Institution Name *
                </label>
                <input
                  type="text"
                  placeholder="The Neotia University"
                  {...register("name")}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                  Official Email *
                </label>
                <input
                  type="email"
                  placeholder="admin@university.edu"
                  {...register("email")}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  placeholder="+91 9876543210"
                  {...register("phoneNumber")}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                />
                {errors.phoneNumber && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {errors.phoneNumber.message}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                  Website (optional)
                </label>
                <input
                  type="url"
                  placeholder="https://www.university.edu"
                  {...register("website")}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                />
                {errors.website && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {errors.website.message}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                  Address Line 1 *
                </label>
                <input
                  type="text"
                  placeholder="Campus Road, Sarisa"
                  {...register("addressLine1")}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                />
                {errors.addressLine1 && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {errors.addressLine1.message}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                  Address Line 2 (optional)
                </label>
                <input
                  type="text"
                  placeholder="Block A, Academic Wing"
                  {...register("addressLine2")}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                  District *
                </label>
                <input
                  type="text"
                  placeholder="South 24 Parganas"
                  {...register("district")}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                />
                {errors.district && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {errors.district.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                  State *
                </label>
                <input
                  type="text"
                  placeholder="West Bengal"
                  {...register("state")}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                />
                {errors.state && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {errors.state.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                  Postal Code *
                </label>
                <input
                  type="text"
                  placeholder="743368"
                  {...register("postalCode")}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                />
                {errors.postalCode && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {errors.postalCode.message}
                  </p>
                )}
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <Link
                to="/login"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {isSubmitting ? "Submitting..." : "Submit Registration"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
