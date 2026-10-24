"use client";

import { useMemo } from "react";
import { ShieldAlert } from "lucide-react";
import type { User } from "@/types";

interface ConfidentialWatermarkProps {
  currentUser: User;
  resourceType?: string;
  className?: string;
  showNotice?: boolean;
}

/**
 * ConfidentialWatermark
 *
 * Provides visible actor-attributed watermarking on confidential materials (pitch decks,
 * financial allocations, opportunity reviews, and strategic objectives).
 *
 * Security & Deterrence Guarantees:
 * 1. Attributed to the verified authenticated actor and current server/client evaluation time.
 * 2. Unobtrusive repeated background watermark pattern with pointer-events: none.
 * 3. Includes an explicit governance advisory.
 * 4. Technical honesty: operating-system level screen recording, hardware capture,
 *    and external cameras cannot be blocked by client-side web software.
 */
export function ConfidentialWatermark({
  currentUser,
  resourceType = "Confidential Workspace Material",
  className = "",
  showNotice = true,
}: ConfidentialWatermarkProps) {
  const timestamp = useMemo(() => {
    return new Date().toISOString().replace("T", " ").substring(0, 19) + " UTC";
  }, []);

  const watermarkText = useMemo(() => {
    const identifier = currentUser.email || currentUser.name;
    return `CRAB CONFIDENTIAL · ${identifier} · ${timestamp}`;
  }, [currentUser, timestamp]);

  return (
    <div className={`relative ${className}`}>
      {/* ─── Security Governance Notice ─── */}
      {showNotice && (
        <div className="mb-4 px-3.5 py-2.5 rounded-[var(--radius-md)] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] flex items-start gap-2.5 text-[12px] text-[var(--text-secondary)] select-none print:hidden">
          <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <div className="flex-1 leading-relaxed">
            <span className="font-semibold text-[var(--text-primary)]">
              {resourceType} — Confidentiality Protected:
            </span>{" "}
            Viewing is logged in the immutable audit ledger for{" "}
            <span className="font-mono text-[var(--text-primary)]">
              {currentUser.email || currentUser.name}
            </span>
            . <span className="text-[var(--text-tertiary)]">Operating-system screen captures cannot be technologically blocked; unauthorized distribution violates Crab venture governance.</span>
          </div>
        </div>
      )}

      {/* ─── Non-Invasive Diagonal Watermark Pattern ─── */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.035] dark:opacity-[0.045] select-none z-10 print:hidden"
        aria-hidden="true"
      >
        <div className="flex flex-wrap gap-x-24 gap-y-20 -rotate-12 scale-110 p-6 whitespace-nowrap text-sm font-mono tracking-widest font-semibold uppercase text-current">
          {Array.from({ length: 16 }).map((_, i) => (
            <span key={i}>{watermarkText}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
