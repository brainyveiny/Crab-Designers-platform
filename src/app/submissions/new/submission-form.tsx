"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card } from "@/components/ui/primitives";
import { createSubmissionAction } from "@/app/submissions/actions";
import {
  type SubmissionSupportCategory,
  type SubmissionOrigin,
  SUPPORT_CATEGORIES,
} from "@/types";
import {
  ShieldCheck,
  Send,
  AlertCircle,
  CheckCircle2,
  DollarSign,
  Code,
  Palette,
  Share2,
  HelpCircle,
  Scale,
  Briefcase,
} from "lucide-react";

interface SubmissionFormProps {
  userRole: string;
}

const categoryIcons: Record<SubmissionSupportCategory, React.ReactNode> = {
  funding: <DollarSign className="w-3.5 h-3.5" />,
  technical: <Code className="w-3.5 h-3.5" />,
  design: <Palette className="w-3.5 h-3.5" />,
  distribution: <Share2 className="w-3.5 h-3.5" />,
  advisory: <HelpCircle className="w-3.5 h-3.5" />,
  legal: <Scale className="w-3.5 h-3.5" />,
  operations: <Briefcase className="w-3.5 h-3.5" />,
};

const categoryDescriptions: Record<SubmissionSupportCategory, string> = {
  funding: "Pre-seed/seed capital, runway extension, or grant support",
  technical: "Architecture review, engineering support, AI/backend infrastructure",
  design: "UI/UX, product design systems, brand identity, and prototyping",
  distribution: "Go-to-market strategy, creator network reach, user acquisition",
  advisory: "Executive mentorship, product-market fit validation, roadmap guidance",
  legal: "Entity formation guidance, contract review, IP protection structure",
  operations: "Hiring frameworks, financial modeling, tooling, and ops workflows",
};

export function SubmissionForm({ userRole }: SubmissionFormProps) {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [problem, setProblem] = useState("");
  const [solution, setSolution] = useState("");
  const [selectedSupport, setSelectedSupport] = useState<SubmissionSupportCategory[]>([]);
  const [origin, setOrigin] = useState<SubmissionOrigin>(
    userRole === "creator" ? "external" : "internal"
  );
  const [ipAcknowledged, setIpAcknowledged] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const toggleCategory = (cat: SubmissionSupportCategory) => {
    setSelectedSupport((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Please provide an opportunity or project title.");
      return;
    }
    if (!description.trim()) {
      setError("Please provide a description of your project or idea.");
      return;
    }
    if (!ipAcknowledged) {
      setError("Please acknowledge the Crab creator intellectual property terms.");
      return;
    }

    setLoading(true);

    try {
      const res = await createSubmissionAction({
        title: title.trim(),
        description: description.trim(),
        problem: problem.trim(),
        solution: solution.trim(),
        requestedSupport: selectedSupport,
        origin: userRole === "creator" ? "external" : origin,
      });

      if (!res.success || !res.data) {
        setError(res.error || "Failed to create submission.");
        setLoading(false);
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        router.push(`/submissions/${res.data!.id}`);
      }, 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
      setLoading(false);
    }
  };

  if (success) {
    return (
      <Card variant="elevated" padding="lg" className="text-center py-12 space-y-4 max-w-xl mx-auto my-8">
        <div className="w-12 h-12 rounded-full bg-[var(--success-subtle)] border border-[var(--border-success)] flex items-center justify-center mx-auto text-[var(--success)]">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h2 className="text-[18px] font-semibold text-[var(--text-primary)]">
          Opportunity Submitted Successfully
        </h2>
        <p className="text-[13px] text-[var(--text-secondary)] max-w-md mx-auto">
          Your submission has been queued for review by Crab. You can track status, receive reviewer feedback, and retain full ownership of your project.
        </p>
        <p className="text-[11px] text-[var(--text-tertiary)] animate-pulse">
          Redirecting to your submission dashboard...
        </p>
      </Card>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl mx-auto space-y-6 pb-12">
      {/* Legal & IP Non-Transfer Banner */}
      <div className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2">
        <div className="flex items-center gap-2 text-[var(--brand)]">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span className="text-[13px] font-semibold">Crab Creator Ownership Agreement</span>
        </div>
        <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
          Crab provides strategic incubation, infrastructure, mentorship, and resources to help creators build successful businesses. Submitting this opportunity <strong>does not transfer intellectual property rights</strong>, equity, or proprietary algorithms to Crab. Acceptance into our review pipeline creates no automatic financial or equity obligations.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-[var(--radius-sm)] bg-[var(--danger-subtle)] border border-[var(--border-danger)] flex items-start gap-2.5 text-[12px] text-[var(--danger)]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="flex-1 font-medium">{error}</div>
        </div>
      )}

      {/* Basic Opportunity Information */}
      <Card variant="default" padding="lg" className="space-y-4">
        <h3 className="text-[14px] font-semibold text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-2">
          1. Opportunity Overview
        </h3>

        {/* Internal vs External origin toggle for Crab internal staff */}
        {userRole !== "creator" && (
          <div className="space-y-1.5">
            <label className="block text-[12px] font-medium text-[var(--text-secondary)]">
              Intake Origin
            </label>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-[12px] text-[var(--text-primary)] cursor-pointer">
                <input
                  type="radio"
                  name="origin"
                  value="internal"
                  checked={origin === "internal"}
                  onChange={() => setOrigin("internal")}
                  className="accent-[var(--brand)]"
                />
                <span>Internal Crab Opportunity (Crab team initiative)</span>
              </label>
              <label className="flex items-center gap-2 text-[12px] text-[var(--text-primary)] cursor-pointer">
                <input
                  type="radio"
                  name="origin"
                  value="external"
                  checked={origin === "external"}
                  onChange={() => setOrigin("external")}
                  className="accent-[var(--brand)]"
                />
                <span>External Creator Submission</span>
              </label>
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-[12px] font-medium text-[var(--text-primary)]">
            Opportunity / Project Title <span className="text-[var(--danger)]">*</span>
          </label>
          <input
            type="text"
            required
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Autonomous Design System Generator"
            className="w-full px-3 py-2 text-[13px] rounded-[var(--radius-sm)] bg-[var(--bg-base)] border border-[var(--border-subtle)] focus:border-[var(--brand)] focus:outline-none transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-[12px] font-medium text-[var(--text-primary)]">
            Project Description <span className="text-[var(--danger)]">*</span>
          </label>
          <textarea
            required
            rows={3}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="A concise summary of what this project is, its target market, and its core value proposition..."
            className="w-full px-3 py-2 text-[13px] rounded-[var(--radius-sm)] bg-[var(--bg-base)] border border-[var(--border-subtle)] focus:border-[var(--brand)] focus:outline-none transition-colors resize-y"
          />
          <div className="text-right text-[10px] text-[var(--text-tertiary)]">
            {description.length}/2000
          </div>
        </div>
      </Card>

      {/* Problem & Solution Deep Dive */}
      <Card variant="default" padding="lg" className="space-y-4">
        <h3 className="text-[14px] font-semibold text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-2">
          2. Problem & Proposed Solution
        </h3>

        <div className="space-y-1.5">
          <label className="block text-[12px] font-medium text-[var(--text-primary)]">
            Problem Being Solved
          </label>
          <textarea
            rows={3}
            maxLength={2000}
            value={problem}
            onChange={(e) => setProblem(e.target.value)}
            placeholder="What specific friction, inefficiency, or unmet need does this address? Who suffers from this problem?"
            className="w-full px-3 py-2 text-[13px] rounded-[var(--radius-sm)] bg-[var(--bg-base)] border border-[var(--border-subtle)] focus:border-[var(--brand)] focus:outline-none transition-colors resize-y"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-[12px] font-medium text-[var(--text-primary)]">
            Proposed Solution & Technical Approach
          </label>
          <textarea
            rows={3}
            maxLength={2000}
            value={solution}
            onChange={(e) => setSolution(e.target.value)}
            placeholder="How does your solution uniquely resolve the problem? What makes it defensible or scalable?"
            className="w-full px-3 py-2 text-[13px] rounded-[var(--radius-sm)] bg-[var(--bg-base)] border border-[var(--border-subtle)] focus:border-[var(--brand)] focus:outline-none transition-colors resize-y"
          />
        </div>
      </Card>

      {/* Requested Crab Support Categories */}
      <Card variant="default" padding="lg" className="space-y-3">
        <div className="border-b border-[var(--border-subtle)] pb-2">
          <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
            3. Requested Crab Support & Collaboration
          </h3>
          <p className="text-[12px] text-[var(--text-tertiary)] mt-0.5">
            Select the categories of support you are seeking from Crab to accelerate your project.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          {SUPPORT_CATEGORIES.map((cat) => {
            const isSelected = selectedSupport.includes(cat);
            return (
              <div
                key={cat}
                onClick={() => toggleCategory(cat)}
                className={`p-3 rounded-[var(--radius-sm)] border cursor-pointer select-none transition-all ${
                  isSelected
                    ? "bg-[var(--brand-subtle)] border-[var(--border-brand)] text-[var(--text-primary)]"
                    : "bg-[var(--bg-base)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-default)] hover:bg-[var(--bg-hover)]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => {}} // handled by div onClick
                    className="accent-[var(--brand)]"
                  />
                  <span className="shrink-0 text-[var(--brand)]">{categoryIcons[cat]}</span>
                  <span className="text-[13px] font-medium capitalize">{cat}</span>
                </div>
                <p className="text-[11px] text-[var(--text-tertiary)] mt-1.5 pl-5 leading-normal">
                  {categoryDescriptions[cat]}
                </p>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Final Confirmation and IP Acknowledgment */}
      <Card variant="default" padding="md" className="space-y-3">
        <label className="flex items-start gap-2.5 cursor-pointer select-none">
          <input
            type="checkbox"
            required
            checked={ipAcknowledged}
            onChange={(e) => setIpAcknowledged(e.target.checked)}
            className="mt-0.5 accent-[var(--brand)]"
          />
          <div className="text-[12px] text-[var(--text-secondary)] leading-snug">
            <span className="text-[var(--text-primary)] font-medium">
              I acknowledge the Crab Creator Venture Model.
            </span>{" "}
            I retain complete ownership of my intellectual property. Submitting this opportunity creates no contract, equity grant, or guaranteed funding.
          </div>
        </label>
      </Card>

      {/* Action Buttons */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <Button
          type="button"
          variant="secondary"
          onClick={() => router.back()}
          disabled={loading}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="brand"
          loading={loading}
          icon={<Send className="w-3.5 h-3.5" />}
        >
          Submit Opportunity
        </Button>
      </div>
    </form>
  );
}
