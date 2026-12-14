'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  ClipboardList,
  ImageOff,
  Printer,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import {
  SERVICE_TIERS,
  type EventDesignState,
  type SavedConcept,
} from '../../../lib/studio/catalogue';
import { computeManifest, estimateProposalPkr } from '../../../lib/studio/studio-manifest';
import type { PlannerModeState, ProposalState } from '../../../lib/studio/studio-store';
import {
  applyPlannerPricing,
  computePaymentMilestones,
  computeRiggingLoadKg,
} from '../../../lib/studio/studio-export-utils';
const WHATSAPP_NUMBER = '923137027761';
function whatsapp(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
import { SignaturePad } from '../SignaturePad';

interface ProposalV2PanelProps {
  events: EventDesignState[];
  activeDesign: EventDesignState;
  savedConcepts: SavedConcept[];
  proposal: ProposalState;
  proposalEstimate: ReturnType<typeof estimateProposalPkr>;
  plannerMode: PlannerModeState;
  signatureNotice: string | null;
  targetBudgetInput: string;
  onTargetBudgetChange: (v: string) => void;
  onFitBudget: () => void;
  onUpdateProposalField: <K extends keyof ProposalState>(key: K, val: ProposalState[K]) => void;
  onDismissSignatureNotice: () => void;
  onReturnToStudioForCover: () => void;
  buildProposalText: (adjustedTotalPkr?: number) => string;
  onToast: (msg: string) => void;
}

export function ProposalV2Panel({
  events,
  activeDesign,
  savedConcepts,
  proposal,
  proposalEstimate,
  plannerMode,
  signatureNotice,
  targetBudgetInput,
  onTargetBudgetChange,
  onFitBudget,
  onUpdateProposalField,
  onDismissSignatureNotice,
  onReturnToStudioForCover,
  buildProposalText,
  onToast,
}: ProposalV2PanelProps) {
  const [showProductionSheet, setShowProductionSheet] = useState(true);

  const hasPlannerOverride =
    plannerMode.marginPercent !== 0 || plannerMode.customAdjustmentPkr !== 0;
  const adjustedTotalPkr = applyPlannerPricing(
    proposalEstimate.rawTotal,
    plannerMode.marginPercent,
    plannerMode.customAdjustmentPkr
  );
  const milestones = computePaymentMilestones(adjustedTotalPkr);
  const activeManifest = computeManifest(activeDesign);
  const riggingAudit = computeRiggingLoadKg(activeDesign);
  const proposalText = buildProposalText(adjustedTotalPkr);

  return (
    <div className="flex-1 overflow-y-auto bg-ivory px-5 py-8 lg:px-12 print-shell">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Hero Cover, Client Inputs, Tier Packages & Fit-to-Budget */}
        <div className="lg:col-span-7 space-y-6">
          <div className="print-only border-b border-line pb-3">
            <p className="eyebrow">The Wed Theory Events · Lahore</p>
            <p className="font-studio text-xs text-ink-soft">
              Architectural &amp; Botanical Concept Proposal
            </p>
          </div>

          <div>
            <p className="eyebrow">Preliminary concept proposal</p>
            <h3 className="mt-1.5 text-3xl font-light text-ink sm:text-4xl">
              {proposal.clientName.trim()
                ? `Prepared for ${proposal.clientName.trim()}`
                : 'Tailored concept & PKR proposal'}
            </h3>
          </div>

          {/* HERO COVER IMAGE */}
          <div className="print-card overflow-hidden rounded-[var(--radius)] border border-line bg-cream">
            {proposal.heroCoverUrl ? (
              <div className="relative">
                <img
                  src={proposal.heroCoverUrl}
                  alt={`${activeDesign.eventName} 3D hero cover`}
                  className="h-52 w-full object-cover sm:h-64"
                />
                <div className="no-print absolute right-3 bottom-3 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={onReturnToStudioForCover}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-gold bg-ivory/95 px-3 py-1 font-studio text-xs font-medium text-forest shadow"
                  >
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    Re-shoot in Studio
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateProposalField('heroCoverUrl', null)}
                    aria-label="Clear hero cover"
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-line bg-ivory/95 px-3 py-1 font-studio text-xs text-ink shadow"
                  >
                    <ImageOff className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <div className="no-print flex flex-wrap items-center justify-between gap-3 p-4 font-studio text-xs">
                <div>
                  <p className="uppercase tracking-wider text-ink-soft">Proposal Hero Cover</p>
                  <p className="mt-0.5 text-ink">
                    Capture a Photo Mode 3D still from Studio to headline the printed cover.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onReturnToStudioForCover}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-forest bg-ivory px-3.5 py-1.5 font-medium text-forest can-hover:hover:bg-forest can-hover:hover:text-cream"
                >
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  Frame Hero Shot in 3D
                </button>
              </div>
            )}
          </div>

          {signatureNotice && (
            <div
              role="status"
              className="no-print flex items-center justify-between gap-2 rounded-[var(--radius)] border border-gold bg-cream px-4 py-2.5 font-studio text-xs text-ink"
            >
              <span>{signatureNotice}</span>
              <button
                type="button"
                onClick={onDismissSignatureNotice}
                className="underline text-forest"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* CLIENT DETAILS */}
          <div className="print-card grid grid-cols-1 gap-4 rounded-[var(--radius)] border border-line bg-cream/80 p-5 sm:grid-cols-2 font-studio text-sm">
            <div>
              <label htmlFor="prop-name" className="block text-xs uppercase tracking-wider text-ink-soft">
                Client name
              </label>
              <input
                id="prop-name"
                type="text"
                value={proposal.clientName}
                onChange={(e) => onUpdateProposalField('clientName', e.target.value)}
                placeholder="Your full name"
                className="mt-1.5 min-h-[44px] w-full rounded-[var(--radius)] border border-line bg-ivory px-3 py-2 text-ink"
              />
            </div>
            <div>
              <label htmlFor="prop-phone" className="block text-xs uppercase tracking-wider text-ink-soft">
                WhatsApp / Phone
              </label>
              <input
                id="prop-phone"
                type="tel"
                value={proposal.phone}
                onChange={(e) => onUpdateProposalField('phone', e.target.value)}
                placeholder="+92 3xx xxxxxxx"
                className="mt-1.5 min-h-[44px] w-full rounded-[var(--radius)] border border-line bg-ivory px-3 py-2 text-ink"
              />
            </div>
            <div>
              <label htmlFor="prop-email" className="block text-xs uppercase tracking-wider text-ink-soft">
                Email
              </label>
              <input
                id="prop-email"
                type="email"
                value={proposal.email}
                onChange={(e) => onUpdateProposalField('email', e.target.value)}
                placeholder="name@example.com"
                className="mt-1.5 min-h-[44px] w-full rounded-[var(--radius)] border border-line bg-ivory px-3 py-2 text-ink"
              />
            </div>
            <div>
              <label htmlFor="prop-event" className="block text-xs uppercase tracking-wider text-ink-soft">
                Event type
              </label>
              <input
                id="prop-event"
                type="text"
                value={proposal.eventType}
                onChange={(e) => onUpdateProposalField('eventType', e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-[var(--radius)] border border-line bg-ivory px-3 py-2 text-ink"
              />
            </div>
            <div>
              <label htmlFor="prop-date" className="block text-xs uppercase tracking-wider text-ink-soft">
                Event date
              </label>
              <input
                id="prop-date"
                type="text"
                value={proposal.date}
                onChange={(e) => onUpdateProposalField('date', e.target.value)}
                placeholder="e.g. December 2026"
                className="mt-1.5 min-h-[44px] w-full rounded-[var(--radius)] border border-line bg-ivory px-3 py-2 text-ink"
              />
            </div>
            <div>
              <label htmlFor="prop-venue" className="block text-xs uppercase tracking-wider text-ink-soft">
                Venue
              </label>
              <input
                id="prop-venue"
                type="text"
                value={proposal.venue}
                onChange={(e) => onUpdateProposalField('venue', e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-[var(--radius)] border border-line bg-ivory px-3 py-2 text-ink"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="prop-notes" className="block text-xs uppercase tracking-wider text-ink-soft">
                Notes
              </label>
              <textarea
                id="prop-notes"
                rows={3}
                value={proposal.notes}
                onChange={(e) => onUpdateProposalField('notes', e.target.value)}
                placeholder="Ceremony notes, preferred florals, or timing"
                className="mt-1.5 w-full rounded-[var(--radius)] border border-line bg-ivory px-3 py-2 text-ink"
              />
            </div>
          </div>

          {/* SERVICE TIERS */}
          <div className="print-card">
            <p className="eyebrow mb-3">Package tier</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {SERVICE_TIERS.map((tier) => {
                const selected = proposal.tierId === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => onUpdateProposalField('tierId', tier.id)}
                    className={`rounded-[var(--radius)] border p-4 text-left transition-colors ${
                      selected
                        ? 'border-forest bg-cream ring-1 ring-forest'
                        : 'border-line bg-ivory can-hover:hover:border-forest/50'
                    }`}
                  >
                    <div className="flex items-baseline justify-between">
                      <span className="text-xl font-light text-ink">{tier.name}</span>
                      <span className="font-studio text-xs font-medium text-forest">
                        {tier.markupLabel}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-ink-soft">{tier.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* FIT TO TARGET BUDGET */}
          <div className="no-print rounded-[var(--radius)] border border-line bg-cream/80 p-5 font-studio text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="uppercase tracking-wider text-ink-soft">
                  Fit active room to target PKR budget
                </p>
                <p className="mt-0.5 text-ink">
                  Iteratively dials back floral density &amp; swaps high-cost structural layers in one undoable step.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  aria-label="Target budget in PKR"
                  value={targetBudgetInput}
                  onChange={(e) => onTargetBudgetChange(e.target.value)}
                  className="min-h-[44px] w-36 rounded-full border border-line bg-ivory px-3.5 tabular-nums text-ink"
                />
                <button
                  type="button"
                  onClick={onFitBudget}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-forest px-4 py-2 font-medium text-cream can-hover:hover:bg-forest-hover"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  Fit to budget
                </button>
              </div>
            </div>
          </div>

          {/* ATTACH SAVED CONCEPT RENDERS */}
          {savedConcepts.length > 0 && (
            <div className="print-card">
              <p className="eyebrow mb-3">Attach saved studio renders (tap to attach or set cover)</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {savedConcepts.map((c) => {
                  const attached = proposal.attachedConceptIds.includes(c.id);
                  return (
                    <div
                      key={c.id}
                      className={`overflow-hidden rounded-[var(--radius)] border p-2 text-left text-xs font-studio ${
                        attached
                          ? 'border-forest bg-cream ring-1 ring-forest'
                          : 'border-line bg-ivory'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateProposalField(
                            'attachedConceptIds',
                            attached
                              ? proposal.attachedConceptIds.filter((x) => x !== c.id)
                              : [...proposal.attachedConceptIds, c.id]
                          )
                        }
                        className="w-full text-left"
                      >
                        {c.thumbnail && (
                          <img
                            src={c.thumbnail}
                            alt={c.name}
                            className="mb-1.5 h-20 w-full rounded object-cover"
                          />
                        )}
                        <p className="truncate font-medium text-ink">{c.name}</p>
                      </button>
                      {c.thumbnail && (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateProposalField('heroCoverUrl', c.thumbnail);
                            onToast(`Set "${c.name}" as Hero Cover.`);
                          }}
                          className="no-print mt-1 text-[10px] text-forest underline"
                        >
                          Use as Hero Cover
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* PRODUCTION SETUP SHEET & RIGGING AUDIT */}
          <div className="print-card rounded-[var(--radius)] border border-line bg-cream p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="inline-flex items-center gap-2 eyebrow">
                <ClipboardList className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                Production Setup &amp; Rigging Sheet ({activeDesign.eventName})
              </p>
              <button
                type="button"
                onClick={() => setShowProductionSheet((v) => !v)}
                className="no-print font-studio text-xs text-forest underline"
              >
                {showProductionSheet ? 'Collapse' : 'Expand'}
              </button>
            </div>

            {showProductionSheet && (
              <div className="space-y-3 font-studio text-xs">
                <div
                  className={`flex items-center justify-between gap-2 rounded-[var(--radius)] border px-3.5 py-2.5 ${
                    riggingAudit.status === 'overload'
                      ? 'border-clay bg-ivory text-clay'
                      : riggingAudit.status === 'caution'
                        ? 'border-gold bg-ivory text-ink'
                        : 'border-line bg-ivory text-ink'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    {riggingAudit.status === 'safe' ? (
                      <ShieldCheck className="h-4 w-4 text-forest" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    )}
                    Ceiling Rigging Load
                  </span>
                  <span className="tabular-nums font-medium">
                    {riggingAudit.totalKg} / {riggingAudit.maxRecommendedKg} kg
                  </span>
                </div>
                {riggingAudit.warning && (
                  <p className="text-[11px] text-clay">{riggingAudit.warning}</p>
                )}

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-[var(--radius)] border border-line bg-ivory px-3 py-2">
                    <span className="block uppercase text-ink-soft">Total Botanicals</span>
                    <span className="text-sm font-medium tabular-nums text-ink">
                      {activeManifest.totalStems.toLocaleString()} stems
                    </span>
                  </div>
                  <div className="rounded-[var(--radius)] border border-line bg-ivory px-3 py-2">
                    <span className="block uppercase text-ink-soft">Candle &amp; Wax Points</span>
                    <span className="text-sm font-medium tabular-nums text-ink">
                      {activeManifest.candleCount.toLocaleString()} units
                    </span>
                  </div>
                </div>

                <ul className="divide-y divide-line rounded-[var(--radius)] border border-line bg-ivory px-3.5 py-1 text-ink">
                  {activeManifest.structures.map((s) => (
                    <li key={s} className="py-2">
                      {s}
                    </li>
                  ))}
                </ul>

                {plannerMode.unlocked && plannerMode.vendorNotes.trim() && (
                  <div className="no-print rounded-[var(--radius)] border border-gold bg-ivory p-3">
                    <p className="text-[10px] uppercase tracking-wider text-forest">
                      Internal Studio Vendor &amp; Crew Notes
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-ink">
                      {plannerMode.vendorNotes}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Live PKR Summary, 50/40/10 Milestones, Signature & Export */}
        <div className="lg:col-span-5 space-y-6">
          <div className="print-card rounded-[var(--radius)] border border-line bg-cream p-6">
            <p className="eyebrow">Estimated Investment (PKR)</p>
            <p className="mt-2 text-3xl font-light text-ink tabular-nums">
              PKR {proposalEstimate.bracket}
            </p>
            <p className="mt-1 font-studio text-xs text-ink-soft tabular-nums">
              Indicative band: PKR {proposalEstimate.lowEstimate.toLocaleString()} –{' '}
              {proposalEstimate.highEstimate.toLocaleString()} ({proposalEstimate.tier.name})
            </p>

            {hasPlannerOverride && (
              <div className="mt-3 rounded-[var(--radius)] border border-gold bg-ivory px-3.5 py-2 font-studio text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-ink-soft">Studio Adjusted Quote</span>
                  <span className="font-medium tabular-nums text-forest">
                    PKR {adjustedTotalPkr.toLocaleString()}
                  </span>
                </div>
              </div>
            )}

            <div className="mt-5 border-t border-line pt-4">
              <p className="eyebrow mb-2">Included Events ({events.length})</p>
              <ul className="space-y-1.5 text-sm text-ink">
                {events.map((ev) => (
                  <li key={ev.id} className="flex justify-between">
                    <span>{ev.eventName}</span>
                    <span className="tabular-nums text-ink-soft">{ev.guests} guests</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* 50% / 40% / 10% PAYMENT MILESTONES */}
            <div className="mt-5 border-t border-line pt-4">
              <p className="eyebrow mb-2">Payment Milestone Schedule</p>
              <ul className="divide-y divide-line font-studio text-xs">
                {milestones.map((m) => (
                  <li key={m.label} className="flex items-center justify-between py-2">
                    <span className="text-ink-soft">{m.label}</span>
                    <span className="tabular-nums font-medium text-ink">
                      PKR {m.amountPkr.toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 border-t border-line pt-5">
              <SignaturePad
                signatureDataUrl={proposal.signatureDataUrl}
                onChange={(sig) => onUpdateProposalField('signatureDataUrl', sig)}
              />
            </div>

            <div className="no-print mt-6 flex flex-col gap-2.5">
              <a
                href={whatsapp(proposalText)}
                target="_blank"
                rel="noopener noreferrer"
                className="pill-btn min-h-[44px] w-full justify-center"
              >
                Send on WhatsApp
              </a>
              <div className="grid grid-cols-2 gap-2 font-studio text-xs">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-line bg-ivory py-2 text-ink can-hover:hover:border-forest"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(proposalText);
                    onToast('Proposal summary copied.');
                  }}
                  className="min-h-[44px] rounded-full border border-line bg-ivory py-2 text-ink can-hover:hover:border-forest"
                >
                  Copy brief
                </button>
              </div>
            </div>

            {/* Single handwritten studio sign-off in Mrs Saint Delafield */}
            <p className="mt-6 text-right font-[family-name:var(--font-script)] text-3xl text-ink-soft">
              With warmth, The Wed Theory
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
