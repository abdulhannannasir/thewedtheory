'use client';

import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Camera,
  Check,
  Compass,
  Copy,
  Eye,
  Flower2,
  Footprints,
  HelpCircle,
  Loader2,
  Plus,
  Redo2,
  Save,
  Shuffle,
  Sparkles,
  Sun,
  Undo2,
  X,
} from 'lucide-react';
import {
  AISLE_MARKER_OPTIONS,
  CAMERA_PRESETS,
  CENTREPIECE_OPTIONS,
  CHAIR_STYLE_OPTIONS,
  COUPLE_SEATING_OPTIONS,
  STUDIO_CEILINGS,
  STUDIO_ENTRANCES,
  STUDIO_FLOORS,
  STUDIO_PALETTES,
  STUDIO_SEATING,
  STUDIO_STAGES,
  STUDIO_VENUES,
  TABLE_LINEN_OPTIONS,
  type ColorGradeMood,
  type EventDesignState,
  type QualityTier,
} from '../../lib/studio/catalogue';
import {
  computeManifest,
  estimateProposalPkr,
  formatManifestText,
} from '../../lib/studio/studio-manifest';
import {
  useStudioStore,
  type DreamRoomAiPayload,
} from '../../lib/studio/studio-store';
import { triggerHaptic } from '../../lib/studio/haptics';
import { QUICK_TEMPLATES } from '../../lib/studio/templates-catalogue';
import { StudioCanvasR3F, type StudioCanvasHandle } from './r3f/StudioCanvasR3F';
import { StylePalettePanel } from './panels/StylePalettePanel';
import { VenueWeatherPanel } from './panels/VenueWeatherPanel';
import { MobileBottomSheet, type SheetSnap } from './MobileBottomSheet';
import { StudioPanelSkeleton } from './StudioSkeletons';
import {
  STUDIO_TOUR_SEEN_KEY,
  StudioOnboardingTour,
  StudioShortcutsModal,
} from './StudioHelpAndTour';

const SplitDuelCanvasR3F = lazy(() =>
  import('./r3f/SplitDuelCanvasR3F').then((m) => ({ default: m.SplitDuelCanvasR3F }))
);
const StudioAILab = lazy(() =>
  import('./StudioAILab').then((m) => ({ default: m.StudioAILab }))
);
const PropsLibraryPanel = lazy(() =>
  import('./panels/PropsLibraryPanel').then((m) => ({ default: m.PropsLibraryPanel }))
);
const FloorPlan2DPanel = lazy(() =>
  import('./panels/FloorPlan2DPanel').then((m) => ({ default: m.FloorPlan2DPanel }))
);
const SeatingChartPanel = lazy(() =>
  import('./panels/SeatingChartPanel').then((m) => ({ default: m.SeatingChartPanel }))
);
const TemplatesMoodboardPanel = lazy(() =>
  import('./panels/TemplatesMoodboardPanel').then((m) => ({ default: m.TemplatesMoodboardPanel }))
);
const ProjectShareVersionsPanel = lazy(() =>
  import('./panels/ProjectShareVersionsPanel').then((m) => ({ default: m.ProjectShareVersionsPanel }))
);
const ProposalV2Panel = lazy(() =>
  import('./panels/ProposalV2Panel').then((m) => ({ default: m.ProposalV2Panel }))
);
const Panorama360Modal = lazy(() =>
  import('./Panorama360Modal').then((m) => ({ default: m.Panorama360Modal }))
);

const QUICK_START_CARDS = [
  {
    templateId: 'tpl-mehndi-afternoon',
    label: 'Mehndi Afternoon',
    moodLabel: 'Traditional, vibrant floral setup',
    subtitle: 'Jhoola · Marigold & Fuchsia · 3 Props',
    icon: Sun,
    thumbnail: '/studio-assets/mehndi_afternoon_thumb_1795769852948.jpg',
  },
  {
    templateId: 'tpl-corp-awards-gala',
    label: 'Corporate Gala',
    moodLabel: 'Sleek, evening architectural stage',
    subtitle: 'LED Stage · Cobalt & Porcelain · 3 Props',
    icon: Award,
    thumbnail: '/studio-assets/corporate_gala_thumb_1795769853217.jpg',
  },
  {
    templateId: 'tpl-boho-engagement',
    label: 'Boho Engagement',
    moodLabel: 'Earthy, courtyard moon-gate romance',
    subtitle: 'Moon Gate · Sage & Terracotta · 3 Props',
    icon: Flower2,
    thumbnail: '/studio-assets/boho_engagement_thumb_1795769854115.jpg',
  },
] as const;

interface DesignStudioModalProps {
  open: boolean;
  onClose: () => void;
}

export function DesignStudioModal({ open, onClose }: DesignStudioModalProps) {
  const [view, setView] = useState<'studio' | 'proposal'>('studio');
  const [viewportMode, setViewportMode] = useState<'3d' | '2d'>('3d');
  const [rightTab, setRightTab] = useState<
    'design' | 'inspire' | 'props' | 'seating' | 'manifest' | 'share' | 'ai'
  >('design');
  const [layerTab, setLayerTab] = useState<'vibes' | 'venue' | 'layers' | 'dials'>('vibes');
  const [beforeAfter, setBeforeAfter] = useState(false);
  const [showDuel, setShowDuel] = useState(false);
  const [duelAId, setDuelAId] = useState('');
  const [duelBId, setDuelBId] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [panoramaUrl, setPanoramaUrl] = useState<string | null>(null);
  const [isRecordingTour, setIsRecordingTour] = useState(false);
  const [sheetSnap, setSheetSnap] = useState<SheetSnap>('half');
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [tourOpen, setTourOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (window.location.search.includes('autostart=1')) return false;
    try {
      return !localStorage.getItem(STUDIO_TOUR_SEEN_KEY);
    } catch {
      return false;
    }
  });

  // Dream Room AI state
  const [dreamPrompt, setDreamPrompt] = useState('');
  const [dreamLoading, setDreamLoading] = useState(false);
  const [dreamError, setDreamError] = useState<string | null>(null);
  const [dreamExplanation, setDreamExplanation] = useState<string | null>(null);

  // Fit to budget target input
  const [targetBudgetInput, setTargetBudgetInput] = useState('1800000');

  const viewportRef = useRef<StudioCanvasHandle | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const {
    events,
    activeEventIdx,
    history,
    redoStack,
    savedConcepts,
    namedVersions,
    proposal,
    plannerMode,
    isReadOnlyPreview,
    hasRestoredBanner,
    signatureNotice,
    selectedLayer,
    selectedPropId,
    favoritePropIds,
    recentPropIds,
    cameraMode,
    cameraPreset,
    cameraPresetNonce,
    qualityTier,
    photoMode,
    setQualityTier,
    setPhotoMode,
    setActiveEventIdx,
    updateActiveDesign,
    applyEventType,
    setStyleVariation,
    setCustomPalette,
    setCustomHall,
    applyVibe,
    newLookWithinVibe,
    fitToBudget,
    applyDreamRoomSpec,
    undo,
    redo,
    addEvent,
    removeEvent,
    renameEvent,
    planMehndiBaraatWalima,
    setSelectedLayer,
    setSelectedPropId,
    toggleFavoriteProp,
    addProp,
    moveProp,
    rotateProp,
    scaleProp,
    toggleLockProp,
    toggleHideProp,
    setPropCustomHex,
    applyPropToAllSimilar,
    autoArrangePlacedProps,
    mirrorPlacedProps,
    setMonogram,
    applyTemplate,
    applyRemixLook,
    setTableGuests,
    importSeatingAssignments,
    saveNamedVersion,
    restoreNamedVersion,
    deleteNamedVersion,
    unlockPlannerMode,
    lockPlannerMode,
    setPlannerConfig,
    importProjectData,
    forkSharedPreviewToEditable,
    duplicateProp,
    removeProp,
    saveConcept,
    deleteSavedConcept,
    loadConceptIntoActive,
    updateProposalField,
    dismissSignatureNotice,
    setCameraMode,
    triggerCameraPreset,
    dismissRestoredBanner,
    resetStudioWorkspace,
  } = useStudioStore();

  const activeDesign = events[activeEventIdx] ?? events[0];

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3400);
  };

  // Focus & keyboard shortcuts (Escape, ?, Undo/Redo)
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    // The modal is portaled to <body>, so make the rest of the page inert while it is open
    // (keeps keyboard focus and assistive tech inside the dialog).
    const dialogEl = dialogRef.current;
    const inerted: HTMLElement[] = [];
    if (dialogEl) {
      for (const child of Array.from(document.body.children)) {
        if (child === dialogEl || !(child instanceof HTMLElement)) continue;
        if (child.tagName === 'SCRIPT' || child.hasAttribute('inert')) continue;
        child.setAttribute('inert', '');
        inerted.push(child);
      }
    }

    const onKeyDown = (e: KeyboardEvent) => {
      // Contain Tab / Shift+Tab inside the dialog.
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => el.offsetParent !== null || el === document.activeElement);
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;
        if (!dialogRef.current.contains(active)) {
          e.preventDefault();
          first.focus();
        } else if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
        return;
      }

      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';

      if (!isInput && e.key === '?') {
        e.preventDefault();
        setShowShortcuts((s) => !s);
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        if (showShortcuts) {
          setShowShortcuts(false);
          return;
        }
        if (tourOpen) {
          setTourOpen(false);
          return;
        }
        if (panoramaUrl) {
          setPanoramaUrl(null);
          return;
        }
        if (showDuel) {
          setShowDuel(false);
          return;
        }
        if (useStudioStore.getState().cameraMode !== 'orbit') {
          useStudioStore.getState().setCameraMode('orbit');
          return;
        }
        onClose();
        return;
      }

      if (!isInput && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          useStudioStore.getState().redo();
          showToast('Redid last change.');
        } else {
          useStudioStore.getState().undo();
          showToast('Undid last change.');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      for (const el of inerted) el.removeAttribute('inert');
      if (previouslyFocused && document.contains(previouslyFocused)) previouslyFocused.focus();
    };
  }, [open, onClose, showDuel, showShortcuts, tourOpen, panoramaUrl]);

  // If user clicks an item directly in 3D canvas, surface its inspector cleanly
  useEffect(() => {
    if (selectedPropId) {
      setRightTab('props');
    } else if (selectedLayer) {
      setRightTab('design');
      setLayerTab('layers');
    }
  }, [selectedPropId, selectedLayer]);

  const manifest = useMemo(() => computeManifest(activeDesign), [activeDesign]);
  const proposalEstimate = useMemo(
    () => estimateProposalPkr(events, proposal.tierId),
    [events, proposal.tierId]
  );

  const selectedProp = useMemo(
    () => activeDesign.placedProps.find((p) => p.instanceId === selectedPropId) ?? null,
    [activeDesign.placedProps, selectedPropId]
  );

  const handleSaveConcept = () => {
    const thumb = viewportRef.current?.captureScreenshot() ?? null;
    const snap = saveConcept(`${activeDesign.eventName} #${savedConcepts.length + 1}`, thumb);
    if (!duelAId) setDuelAId(snap.id);
    else if (!duelBId) setDuelBId(snap.id);
    showToast(`Saved "${snap.name}" thumbnail & spec.`);
  };

  const handleScreenshot = (width?: number, forceWatermark?: boolean) => {
    const dataUrl = viewportRef.current?.captureScreenshot({
      width,
      watermark: forceWatermark ?? photoMode.showWatermark,
      title: activeDesign.eventName,
    });
    if (!dataUrl) {
      showToast('PNG capture unavailable when WebGL is off.');
      return;
    }
    const suffix = width === 3840 ? '-4k' : width === 2048 ? '-2k' : '';
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `twt-${activeDesign.eventName.toLowerCase().replace(/\s+/g, '-')}${suffix}.png`;
    a.click();
    showToast(width ? `Downloaded ${width === 3840 ? '4K' : '2K'} render PNG.` : 'Downloaded room render PNG.');
  };

  const handleDreamRoomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = dreamPrompt.trim();
    if (!cleaned || dreamLoading) return;
    const requestedEventId = activeDesign.id;
    setDreamLoading(true);
    setDreamError(null);
    setDreamExplanation(null);

    try {
      // Security: Never send client name, phone, email, or signature to Gemini.
      const res = await fetch('/api/gemini/dream-room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: cleaned }),
      });
      const data = (await res.json()) as DreamRoomAiPayload & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not interpret room description.');
      }
      if (events[activeEventIdx]?.id !== requestedEventId) {
        showToast('Switched events before the AI reply arrived — discarded to avoid overwriting the wrong design.');
        return;
      }
      applyDreamRoomSpec(data);
      if (data.explanation) setDreamExplanation(data.explanation);
      showToast('Room updated from your description (Ctrl/Cmd+Z to undo).');
    } catch (err) {
      setDreamError(err instanceof Error ? err.message : 'Unable to apply dream room.');
    } finally {
      setDreamLoading(false);
    }
  };

  const handleRefineRoom = async (instruction: string) => {
    if (dreamLoading) return;
    const requestedEventId = activeDesign.id;
    setDreamLoading(true);
    setDreamError(null);
    setDreamExplanation(null);
    try {
      // Strictly non-PII architectural fields only
      const res = await fetch('/api/gemini/refine-room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instruction,
          designSpec: {
            vibeId: activeDesign.vibeId,
            paletteId: activeDesign.paletteId,
            stageId: activeDesign.stageId,
            ceilingId: activeDesign.ceilingId,
            floorId: activeDesign.floorId,
            seatingId: activeDesign.seatingId,
            entranceId: activeDesign.entranceId,
            floralDensity: activeDesign.floralDensity,
            dayToNight: activeDesign.dayToNight,
            guests: activeDesign.guests,
          },
        }),
      });
      const data = (await res.json()) as DreamRoomAiPayload & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not refine room.');
      if (events[activeEventIdx]?.id !== requestedEventId) {
        showToast('Switched events before the AI reply arrived — discarded to avoid overwriting the wrong design.');
        return;
      }
      applyDreamRoomSpec(data);
      if (data.explanation) setDreamExplanation(data.explanation);
      showToast(`Refined room: ${instruction}`);
    } catch (err) {
      setDreamError(err instanceof Error ? err.message : 'Unable to refine room.');
    } finally {
      setDreamLoading(false);
    }
  };

  const handleFitBudgetClick = () => {
    const numeric = Number(targetBudgetInput.replace(/[^0-9]/g, '')) || 1500000;
    const { fittedPkr, didFit } = fitToBudget(numeric);
    showToast(
      didFit
        ? `Streamlined design to PKR ${fittedPkr.toLocaleString()} (Undo to revert).`
        : `Streamlined to minimum specification: PKR ${fittedPkr.toLocaleString()}.`
    );
  };

  const stopTourRecording = () => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    }
    mediaRecorderRef.current = null;
    setIsRecordingTour(false);
  };

  const handleToggleTourRecording = () => {
    if (isRecordingTour) {
      stopTourRecording();
      setCameraMode('orbit');
      return;
    }
    const canvas = viewportRef.current?.getCanvasElement();
    if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      showToast('WebM video recording is not supported in this browser.');
      return;
    }
    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(stream, { mimeType });
      recordedChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        if (recordedChunksRef.current.length === 0) return;
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `twt-tour-${activeDesign.eventName.toLowerCase().replace(/\s+/g, '-')}.webm`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Saved WebM guided room tour video.');
      };
      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecordingTour(true);
      if (viewportMode !== '3d') setViewportMode('3d');
      setCameraMode('tour');
      showToast('Recording 3D guided tour…');
    } catch {
      showToast('Unable to start canvas WebM recording.');
      setIsRecordingTour(false);
    }
  };

  const handleOpenPanorama = () => {
    if (viewportMode !== '3d') {
      showToast('Switch to 3D View to render a 360° panorama.');
      return;
    }
    const pano = viewportRef.current?.capturePanorama() ?? null;
    if (!pano) {
      showToast('360° panorama capture unavailable when WebGL is inactive.');
      return;
    }
    setPanoramaUrl(pano);
  };

  const handleCaptureProposalCover = () => {
    const cover = viewportRef.current?.captureScreenshot({
      width: 1280,
      watermark: true,
      title: activeDesign.eventName,
    });
    if (cover) {
      updateProposalField('heroCoverUrl', cover);
      showToast('Captured 3D still as Proposal Hero Cover.');
    } else {
      showToast('Hero cover capture unavailable without active WebGL.');
    }
  };

  const openProposalView = () => {
    if (!proposal.heroCoverUrl && viewportMode === '3d') {
      const cover = viewportRef.current?.captureScreenshot({
        width: 1280,
        watermark: true,
        title: activeDesign.eventName,
      });
      if (cover) {
        updateProposalField('heroCoverUrl', cover);
      }
    }
    setView('proposal');
  };

  const buildProposalText = (adjustedTotalPkr?: number) => {
    const venueName =
      STUDIO_VENUES.find((v) => v.id === activeDesign.venueId)?.name ?? proposal.venue;
    const lines = [
      'The Wed Theory Events — Design Studio Proposal',
      proposal.clientName ? `Prepared for: ${proposal.clientName}` : '',
      `Event Type: ${proposal.eventType} | Package: ${proposalEstimate.tier.name} (${proposalEstimate.tier.markupLabel})`,
      proposal.date ? `Date: ${proposal.date}` : '',
      `Venue: ${proposal.venue || venueName}`,
      `Events (${events.length}): ${events
        .map((e) => `${e.eventName} (${e.guests} guests)`)
        .join(', ')}`,
      `Estimated Investment Bracket: PKR ${proposalEstimate.bracket}`,
      `Indicative Range: PKR ${proposalEstimate.lowEstimate.toLocaleString()} – ${proposalEstimate.highEstimate.toLocaleString()}`,
      adjustedTotalPkr && adjustedTotalPkr !== proposalEstimate.rawTotal
        ? `Studio Adjusted Quote: PKR ${adjustedTotalPkr.toLocaleString()}`
        : '',
      proposal.notes ? `Notes: ${proposal.notes}` : '',
      proposal.signatureDataUrl ? 'Approved & signed digitally by client.' : '',
    ].filter(Boolean);
    return lines.join('\n');
  };

  const duelA = savedConcepts.find((c) => c.id === duelAId) ?? savedConcepts[0];
  const duelB = savedConcepts.find((c) => c.id === duelBId) ?? savedConcepts[1];

  if (!open) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="The Wed Theory Design Studio"
      className="fixed inset-0 z-50 flex flex-col bg-ivory text-ink"
    >
      {/* Top Studio Header */}
      <header className="no-print flex items-start justify-between gap-2 border-b border-line bg-ivory px-4 py-2 sm:items-center sm:px-6 sm:py-2.5">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2">
          <div className="min-w-0">
            <p className="font-studio text-[10px] uppercase tracking-[0.2em] text-ink-soft sm:text-[11px]">
              See the room before it exists
            </p>
            <h2 className="truncate text-base font-light text-ink sm:text-xl">
              The Wed Theory · Design Studio
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Studio workspace views"
            className="flex items-center gap-1 rounded-full border border-line bg-cream p-1 font-studio text-xs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={view === 'studio'}
              onClick={() => setView('studio')}
              className={`min-h-[44px] rounded-full px-4 py-1.5 sm:px-5 sm:py-2 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                view === 'studio'
                  ? 'bg-forest text-cream'
                  : 'text-ink-soft can-hover:hover:text-ink'
              }`}
            >
              Studio
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'proposal'}
              onClick={openProposalView}
              className={`min-h-[44px] rounded-full px-4 py-1.5 sm:px-5 sm:py-2 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                view === 'proposal'
                  ? 'bg-forest text-cream'
                  : 'text-ink-soft can-hover:hover:text-ink'
              }`}
            >
              Proposal
            </button>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {toast && (
            <span
              role="status"
              className="hidden md:inline-block rounded-full border border-gold bg-cream px-3.5 py-1.5 font-studio text-xs text-ink"
            >
              {toast}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowShortcuts(true)}
            aria-label="Keyboard shortcuts and tour guide"
            title="Keyboard shortcuts (?)"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-cream text-ink transition-colors can-hover:hover:border-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
          >
            <HelpCircle className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close Design Studio"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-forest text-cream transition-colors can-hover:hover:bg-forest-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* READ-ONLY SHARED PREVIEW BANNER (#share= fragment) */}
      {isReadOnlyPreview && (
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-gold bg-cream px-4 py-2 font-studio text-xs text-ink sm:px-5">
          <span>
            Viewing a shared read-only room preview. Edits stay local until cloned.
          </span>
          <button
            type="button"
            onClick={() => {
              forkSharedPreviewToEditable();
              showToast('Cloned shared design into your editable Studio workspace.');
            }}
            className="min-h-[36px] rounded-full bg-forest px-3.5 py-1 font-medium text-cream can-hover:hover:bg-forest-hover"
          >
            Clone &amp; Edit Copy
          </button>
        </div>
      )}

      {/* DISCREET PREVIOUS SESSION RESTORE PROMPT */}
      {hasRestoredBanner && !isReadOnlyPreview && (
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-line bg-cream/70 px-4 py-1.5 font-studio text-xs text-ink-soft sm:px-5">
          <span>Previous studio session restored automatically.</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                resetStudioWorkspace();
                showToast('Started a fresh studio workspace.');
              }}
              className="min-h-[32px] rounded-full border border-line bg-ivory px-3 py-0.5 text-ink can-hover:border-forest"
            >
              Start fresh
            </button>
            <button
              type="button"
              onClick={dismissRestoredBanner}
              aria-label="Dismiss session restore notice"
              className="min-h-[32px] px-2 text-ink-soft underline underline-offset-2 can-hover:text-ink"
            >
              Keep
            </button>
          </div>
        </div>
      )}

      {/* STUDIO WORKSPACE (Desktop ~70% left 3D viewport + ~30% right panel; Mobile 3-snap sheet + short landscape side drawer) */}
      {view === 'studio' && (
        <div className="flex flex-1 flex-col overflow-hidden short:flex-row lg:flex-row">
          {/* LEFT 70% 3D VIEWPORT COLUMN (100% when Photo Mode active) */}
          <div
            className={`flex min-h-0 min-w-0 flex-col border-b border-line short:border-b-0 lg:h-auto lg:border-b-0 ${
              photoMode.active
                ? 'h-full flex-1 lg:w-full'
                : 'flex-1 short:border-r lg:w-[70%] lg:border-r'
            }`}
          >
            {/* Multi-Event Switcher Strip (hidden in Photo Mode for clean composition) */}
            {!photoMode.active && (
            <div className="flex items-center justify-between gap-2 overflow-x-auto border-b border-line bg-cream px-3 py-1.5 font-studio text-xs lg:flex-wrap">
              <div className="flex shrink-0 items-center gap-1.5 lg:flex-wrap">
                {events.map((ev, idx) => (
                  <div
                    key={ev.id}
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 ${
                      idx === activeEventIdx
                        ? 'border-forest bg-forest text-cream'
                        : 'border-line bg-ivory text-ink'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveEventIdx(idx)}
                      onDoubleClick={() => {
                        const next = window.prompt('Rename event tab', ev.eventName);
                        if (next && next.trim()) renameEvent(idx, next.trim());
                      }}
                      className="min-h-[28px] whitespace-nowrap font-medium"
                      title="Click to switch, double-click to rename"
                    >
                      {ev.eventName}
                    </button>
                    {events.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remove ${ev.eventName}`}
                        onClick={() => removeEvent(idx)}
                        className="ml-1 opacity-80 hover:opacity-100"
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addEvent}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-dashed border-forest/50 bg-ivory px-3 py-1 text-forest can-hover:hover:border-forest"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  Event
                </button>
                <button
                  type="button"
                  onClick={() => {
                    planMehndiBaraatWalima();
                    showToast('Created Mehndi, Baraat & Walima event suite.');
                  }}
                  className="min-h-[32px] rounded-full border border-line bg-ivory px-3 py-1 text-ink-soft can-hover:hover:border-forest can-hover:hover:text-ink"
                >
                  Plan mehndi, baraat &amp; walima
                </button>
              </div>

              <span className="hidden xl:inline font-studio text-[11px] text-ink-soft tabular-nums">
                Est. PKR {manifest.estimatedBasePkr.toLocaleString()} ·{' '}
                {manifest.totalStems.toLocaleString()} stems
              </span>
            </div>
            )}

            {/* R3F 3D Canvas OR Interactive 2D Floor Plan */}
            <div className="relative flex-1 min-h-0">
              {viewportMode === '2d' ? (
                <Suspense fallback={<StudioPanelSkeleton label="Loading 2D floor plan…" />}>
                  <FloorPlan2DPanel
                    design={activeDesign}
                    selectedPropId={selectedPropId}
                    onSelectProp={setSelectedPropId}
                    onMoveProp={moveProp}
                    onAutoArrangeProps={autoArrangePlacedProps}
                    onMirrorProps={mirrorPlacedProps}
                    onToast={showToast}
                  />
                </Suspense>
              ) : (
                <StudioCanvasR3F
                  ref={viewportRef}
                  design={activeDesign}
                  beforeAfterHideDecor={beforeAfter}
                  cameraMode={cameraMode}
                  cameraPreset={cameraPreset}
                  cameraPresetNonce={cameraPresetNonce}
                  selectedLayer={selectedLayer}
                  selectedPropId={selectedPropId}
                  qualityTier={qualityTier}
                  photoMode={photoMode}
                  onSelectLayer={setSelectedLayer}
                  onSelectProp={setSelectedPropId}
                  onMoveProp={(id, x, z) => moveProp(id, x, z, false)}
                  onExitWalkMode={() => setCameraMode('orbit')}
                  onTourComplete={() => {
                    if (isRecordingTour) stopTourRecording();
                    setCameraMode('orbit');
                    showToast('Guided tour complete.');
                  }}
                  onTapFocusDistance={(dist) => {
                    setPhotoMode({ focusDistance: dist });
                    showToast(`Focus locked at ${dist.toFixed(1)} m`);
                  }}
                  onLowerQuality={() => {
                    setQualityTier('low');
                    showToast('Switched to Low graphics tier for smoother performance.');
                  }}
                  onResetView={() => triggerCameraPreset('overview')}
                  paused={showDuel || Boolean(panoramaUrl)}
                />
              )}

              {/* PHOTO MODE EDITORIAL HUD OVERLAY */}
              {photoMode.active && (
                <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-col items-center gap-2">
                  <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-gold bg-ivory/95 px-3.5 py-2.5 font-studio text-xs text-ink shadow-xl">
                    <span className="font-medium text-forest">Photo Mode</span>
                    <div className="flex items-center gap-1 rounded-full border border-line bg-cream p-0.5">
                      {([24, 35, 50, 85] as const).map((mm) => (
                        <button
                          key={mm}
                          type="button"
                          onClick={() => setPhotoMode({ lensMm: mm })}
                          className={`min-h-[32px] rounded-full px-2.5 py-1 text-[11px] ${
                            photoMode.lensMm === mm
                              ? 'bg-forest text-cream'
                              : 'text-ink-soft can-hover:hover:text-ink'
                          }`}
                        >
                          {mm}mm
                        </button>
                      ))}
                    </div>

                    <label className="flex items-center gap-1.5 text-[11px] text-ink-soft">
                      Bokeh
                      <input
                        aria-label="Aperture blur"
                        type="range"
                        min={0}
                        max={7}
                        step={0.2}
                        value={photoMode.apertureBokeh}
                        onChange={(e) => setPhotoMode({ apertureBokeh: Number(e.target.value) })}
                        className="w-16 accent-forest"
                      />
                    </label>

                    <label className="flex items-center gap-1.5 text-[11px] text-ink-soft">
                      Exp
                      <input
                        aria-label="Camera exposure"
                        type="range"
                        min={0.7}
                        max={1.45}
                        step={0.02}
                        value={photoMode.exposure}
                        onChange={(e) => setPhotoMode({ exposure: Number(e.target.value) })}
                        className="w-16 accent-forest"
                      />
                    </label>

                    <span className="rounded-full bg-cream px-2.5 py-1 text-[11px] tabular-nums text-ink-soft">
                      Focus: {photoMode.focusDistance.toFixed(1)}m (tap scene)
                    </span>

                    <label className="inline-flex items-center gap-1 text-[11px] text-ink">
                      <input
                        type="checkbox"
                        checked={photoMode.showWatermark}
                        onChange={(e) => setPhotoMode({ showWatermark: e.target.checked })}
                        className="h-3.5 w-3.5 accent-forest"
                      />
                      Watermark
                    </label>

                    <button
                      type="button"
                      onClick={handleCaptureProposalCover}
                      className="min-h-[34px] rounded-full border border-gold bg-cream px-3 py-1 font-medium text-forest can-hover:hover:bg-ivory"
                    >
                      Set Proposal Cover
                    </button>
                    <button
                      type="button"
                      onClick={() => handleScreenshot(2048)}
                      className="min-h-[34px] rounded-full border border-forest bg-ivory px-3 py-1 font-medium text-forest can-hover:hover:bg-cream"
                    >
                      2K PNG
                    </button>
                    <button
                      type="button"
                      onClick={() => handleScreenshot(3840)}
                      className="min-h-[34px] rounded-full bg-forest px-3 py-1 font-medium text-cream can-hover:hover:bg-forest-hover"
                    >
                      4K PNG
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhotoMode({ active: false })}
                      className="min-h-[34px] rounded-full border border-line bg-cream px-3 py-1 text-ink"
                    >
                      Exit
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Camera & Utility Bar */}
            {!photoMode.active && (
            <div className="flex items-center justify-between gap-2 overflow-x-auto border-t border-line bg-cream px-3 py-2 font-studio text-xs lg:flex-wrap">
              {/* Camera Presets & Walk/Tour */}
              <div className="flex shrink-0 items-center gap-1 lg:flex-wrap">
                {CAMERA_PRESETS.map((cp) => (
                  <button
                    key={cp.id}
                    type="button"
                    onClick={() => triggerCameraPreset(cp.id)}
                    className={`min-h-[36px] rounded-full border px-3 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                      cameraMode === 'orbit' && cameraPreset === cp.id
                        ? 'border-forest bg-forest text-cream'
                        : 'border-line bg-ivory text-ink can-hover:hover:border-forest'
                    }`}
                  >
                    {cp.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setCameraMode(cameraMode === 'walk' ? 'orbit' : 'walk')}
                  className={`inline-flex min-h-[36px] items-center gap-1 rounded-full border px-3 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                    cameraMode === 'walk'
                      ? 'border-gold bg-forest text-cream'
                      : 'border-line bg-ivory text-ink can-hover:hover:border-forest'
                  }`}
                >
                  <Footprints className="h-3.5 w-3.5" aria-hidden="true" />
                  Walk
                </button>
                <button
                  type="button"
                  onClick={() => setCameraMode(cameraMode === 'tour' ? 'orbit' : 'tour')}
                  className={`inline-flex min-h-[36px] items-center gap-1 rounded-full border px-3 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                    cameraMode === 'tour'
                      ? 'border-gold bg-forest text-cream'
                      : 'border-line bg-ivory text-ink can-hover:hover:border-forest'
                  }`}
                >
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  Tour
                </button>
                <button
                  type="button"
                  onClick={() => setViewportMode((m) => (m === '3d' ? '2d' : '3d'))}
                  aria-pressed={viewportMode === '2d'}
                  className={`inline-flex min-h-[36px] items-center gap-1 rounded-full border px-3 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                    viewportMode === '2d'
                      ? 'border-gold bg-forest text-cream font-medium'
                      : 'border-line bg-ivory text-ink can-hover:hover:border-forest'
                  }`}
                >
                  {viewportMode === '2d' ? '3D View' : '2D Plan'}
                </button>
              </div>

              {/* Action Controls */}
              <div className="flex shrink-0 items-center gap-1 lg:flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(8);
                    undo();
                    showToast('Undid last change.');
                  }}
                  disabled={history.length === 0}
                  aria-label="Undo"
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-line bg-ivory px-3 py-1 disabled:opacity-40"
                >
                  <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Undo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(8);
                    redo();
                    showToast('Redid last change.');
                  }}
                  disabled={redoStack.length === 0}
                  aria-label="Redo"
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-line bg-ivory px-3 py-1 disabled:opacity-40"
                >
                  <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Redo
                </button>
                <button
                  type="button"
                  onClick={() => setBeforeAfter((b) => !b)}
                  aria-pressed={beforeAfter}
                  className={`inline-flex min-h-[36px] items-center gap-1 rounded-full border px-3 py-1 ${
                    beforeAfter ? 'border-forest bg-forest text-cream' : 'border-line bg-ivory'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  {beforeAfter ? 'After' : 'Before'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(10);
                    newLookWithinVibe();
                    showToast('Styled a fresh palette & focal arrangement.');
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-line bg-ivory px-3 py-1 can-hover:hover:border-forest"
                >
                  <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                  New look
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(12);
                    handleSaveConcept();
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-line bg-ivory px-3 py-1 can-hover:hover:border-forest"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  Save ({savedConcepts.length})
                </button>
                {savedConcepts.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => setShowDuel(true)}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-gold bg-ivory px-3 py-1 font-medium text-forest"
                  >
                    A/B Duel
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPhotoMode({ active: true })}
                  aria-label="Photo Mode"
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-gold bg-ivory px-3 py-1 font-medium text-forest can-hover:hover:bg-cream"
                >
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  Photo Mode
                </button>
                <button
                  type="button"
                  onClick={() => handleScreenshot(undefined, false)}
                  aria-label="Screenshot PNG"
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-line bg-ivory px-3 py-1 can-hover:hover:border-forest"
                >
                  PNG
                </button>
              </div>
            </div>
            )}
          </div>

          {/* RIGHT 30% CONTROL PANEL / 3-SNAP MOBILE BOTTOM SHEET / LANDSCAPE SIDE DRAWER */}
          {!photoMode.active && (
          <MobileBottomSheet
            snap={sheetSnap}
            onSnapChange={setSheetSnap}
            tabBar={
              <div
                role="tablist"
                aria-label="Studio control panels"
                className="flex overflow-x-auto border-b border-line bg-ivory px-2 pt-1 font-studio text-xs"
              >
                {(
                  [
                    ['design', 'Design'],
                    ['inspire', 'Inspire'],
                    ['props', `Props (${activeDesign.placedProps.length})`],
                    ['seating', 'Seating'],
                    ['manifest', 'Manifest'],
                    ['share', 'Share'],
                    ['ai', 'AI'],
                  ] as const
                ).map(([tabId, label]) => (
                  <button
                    key={tabId}
                    type="button"
                    role="tab"
                    aria-selected={rightTab === tabId}
                    onClick={() => {
                      setRightTab(tabId);
                      if (sheetSnap === 'peek') setSheetSnap('half');
                    }}
                    className={`min-h-[44px] shrink-0 border-b-2 px-2.5 py-2 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                      rightTab === tabId
                        ? 'border-forest font-medium text-ink'
                        : 'border-transparent text-ink-soft can-hover:hover:text-ink'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            }
            stickyCta={
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(12);
                  openProposalView();
                }}
                className="flex min-h-[48px] w-full items-center justify-between rounded-full bg-forest px-5 font-studio text-xs font-medium text-cream shadow-sm can-hover:bg-forest-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
              >
                <span>Open Proposal &amp; Milestones</span>
                <span className="tabular-nums text-gold">
                  PKR {proposalEstimate.bracket}
                </span>
              </button>
            }
          >
              {/* TAB 1: DESIGN */}
              {rightTab === 'design' && (
                <div className="space-y-4">
                  {/* QUICK START PRESETS (horizontal snap rail on phones, 3-col grid on sm+) */}
                  <section aria-label="Quick Start event templates" className="rounded-[var(--radius)] border border-line bg-ivory p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-forest">
                        Quick Start
                      </p>
                      <span className="text-[10px] text-ink-soft">
                        Sets stage, palette &amp; key props
                      </span>
                    </div>
                    <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 sm:overflow-visible sm:pb-0">
                      {QUICK_START_CARDS.map((card) => {
                        const tpl = QUICK_TEMPLATES.find((t) => t.id === card.templateId);
                        const pal = tpl
                          ? STUDIO_PALETTES.find((p) => p.id === tpl.paletteId)
                          : undefined;
                        const isActive =
                          tpl !== undefined &&
                          activeDesign.stageId === tpl.stageId &&
                          activeDesign.paletteId === tpl.paletteId &&
                          activeDesign.eventTypeId === tpl.eventTypeId;
                        const Icon = card.icon;
                        return (
                          <button
                            key={card.templateId}
                            type="button"
                            onClick={() => {
                              if (!tpl) return;
                              triggerHaptic(12);
                              applyTemplate(tpl.id);
                              showToast(
                                `Quick Start "${card.label}" applied (${tpl.propIds.length} props).`
                              );
                            }}
                            title={`${card.label}: ${card.moodLabel}`}
                            aria-label={`${card.label}: ${card.moodLabel}`}
                            aria-pressed={isActive}
                            className={`group flex w-[152px] shrink-0 snap-start flex-col overflow-hidden rounded-[var(--radius)] border text-left transition-colors sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                              isActive
                                ? 'border-forest bg-cream ring-1 ring-forest'
                                : 'border-line bg-cream/60 can-hover:hover:border-forest'
                            }`}
                          >
                            {/* Generated editorial preview thumbnail + icon badge */}
                            <div className="relative h-14 w-full shrink-0 overflow-hidden border-b border-line/60 bg-cream">
                              <img
                                src={card.thumbnail}
                                alt={`${card.label} — ${card.moodLabel}`}
                                referrerPolicy="no-referrer"
                                loading="lazy"
                                className="h-full w-full object-cover object-center transition-transform duration-300 motion-reduce:transition-none can-hover:group-hover:scale-105"
                              />
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-black/10"
                              />
                              <span className="absolute top-1.5 left-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/70 bg-ivory/95 text-forest shadow-xs">
                                <Icon className="h-3 w-3" aria-hidden="true" />
                              </span>
                            </div>

                            <div className="flex flex-1 flex-col justify-between gap-1.5 p-2">
                              <div className="space-y-0.5">
                                <span className="block text-[11px] font-medium leading-tight text-ink">
                                  {card.label}
                                </span>
                                <span className="block text-[10px] leading-[1.3] text-ink-soft">
                                  {card.moodLabel}
                                </span>
                              </div>
                              {pal && (
                                <div className="flex items-center gap-0.5 pt-0.5" aria-hidden="true">
                                  {pal.swatches.map((hex, i) => (
                                    <span
                                      key={i}
                                      className="h-2 w-2 rounded-full border border-black/15"
                                      style={{ backgroundColor: hex }}
                                    />
                                  ))}
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                  {/* Describe your dream room (Gemini structured schema §8) */}
                  <form
                    onSubmit={handleDreamRoomSubmit}
                    className="rounded-[var(--radius)] border border-line bg-ivory p-3.5 space-y-2"
                  >
                    <label
                      htmlFor="dream-room-input"
                      className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-forest"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                      Describe your dream room
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="dream-room-input"
                        type="text"
                        value={dreamPrompt}
                        onChange={(e) => setDreamPrompt(e.target.value)}
                        placeholder="e.g. Moonlight Lahore Fort walima, emerald velvet & jasmine..."
                        className="min-h-[44px] flex-1 rounded-full border border-line bg-cream px-3.5 text-xs text-ink placeholder:text-ink-soft/70 focus:border-forest focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={dreamLoading || !dreamPrompt.trim()}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-forest px-4 text-xs font-medium text-cream disabled:opacity-40 can-hover:hover:bg-forest-hover"
                      >
                        {dreamLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : (
                          'Build'
                        )}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {[
                        'More romantic & candlelit',
                        'More dramatic royal evening',
                        'More budget-friendly',
                      ].map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          disabled={dreamLoading}
                          onClick={() => handleRefineRoom(chip)}
                          className="rounded-full border border-line bg-cream px-2.5 py-1 text-[10px] text-ink-soft can-hover:border-forest can-hover:text-ink disabled:opacity-45"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                    {dreamExplanation && (
                      <p className="text-xs italic text-forest">{dreamExplanation}</p>
                    )}
                    {dreamError && (
                      <p role="alert" className="text-xs text-clay">
                        {dreamError}
                      </p>
                    )}
                  </form>

                  {/* Sub-section Pill Navigation */}
                  <div className="grid grid-cols-4 gap-1 rounded-full border border-line bg-ivory p-1 text-xs">
                    {(
                      [
                        ['vibes', 'Vibe'],
                        ['venue', 'Venue'],
                        ['layers', 'Layers'],
                        ['dials', 'Dials'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setLayerTab(id)}
                        className={`min-h-[40px] rounded-full py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                          layerTab === id
                            ? 'bg-forest text-cream font-medium'
                            : 'text-ink-soft can-hover:hover:text-ink'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* VIBE, EVENT TYPE, STYLE INTENSITY & 5-SWATCH PALETTES */}
                  {layerTab === 'vibes' && (
                    <StylePalettePanel
                      design={activeDesign}
                      onApplyEventType={applyEventType}
                      onApplyVibe={(vibeId) => applyVibe(vibeId)}
                      onSetStyleVariation={setStyleVariation}
                      onSelectPresetPalette={(paletteId) =>
                        updateActiveDesign((p) => {
                          const pal = STUDIO_PALETTES.find((x) => x.id === paletteId);
                          return {
                            ...p,
                            paletteId,
                            useCustomPalette: false,
                            ...(pal
                              ? {
                                  customPalette: {
                                    ...p.customPalette,
                                    swatches: pal.swatches,
                                    metal: pal.metal,
                                  },
                                }
                              : {}),
                          };
                        })
                      }
                      onSetCustomPalette={setCustomPalette}
                      onToast={showToast}
                    />
                  )}

                  {/* VENUES, CUSTOM ROOM BUILDER, PHOTO UPLOAD & WEATHER/SEASONS */}
                  {layerTab === 'venue' && (
                    <VenueWeatherPanel
                      design={activeDesign}
                      onSelectVenue={(venueId, defaultNight) =>
                        updateActiveDesign((p) => ({
                          ...p,
                          venueId,
                          dayToNight: defaultNight,
                        }))
                      }
                      onToggleMarquee={(checked) =>
                        updateActiveDesign((p) => ({
                          ...p,
                          farmhouseMarquee: checked,
                        }))
                      }
                      onSetWeather={(weather) =>
                        updateActiveDesign((p) => ({ ...p, weather }))
                      }
                      onSetSeason={(season) =>
                        updateActiveDesign((p) => ({ ...p, season }))
                      }
                      onSetCustomHall={setCustomHall}
                      onUpdateCustomPhoto={(patch) =>
                        updateActiveDesign((p) => ({
                          ...p,
                          venueId: 'custom-photo',
                          customPhoto: { ...p.customPhoto, ...patch },
                        }))
                      }
                      onToast={showToast}
                    />
                  )}

                  {/* ARCHITECTURAL LAYERS & DETAILS */}
                  {layerTab === 'layers' && (
                    <div className="space-y-3.5 text-xs">
                      {selectedLayer && (
                        <div className="flex items-center justify-between rounded-full border border-gold bg-ivory px-3 py-1.5 text-xs text-forest">
                          <span>Selected in 3D: {selectedLayer}</span>
                          <button
                            type="button"
                            onClick={() => setSelectedLayer(null)}
                            className="underline"
                          >
                            Clear
                          </button>
                        </div>
                      )}

                      <LayerSelectBlock
                        id="layer-stage"
                        label="Stage"
                        enabled={activeDesign.layerEnabled.stage}
                        onToggle={(val) =>
                          updateActiveDesign((p) => ({
                            ...p,
                            layerEnabled: { ...p.layerEnabled, stage: val },
                          }))
                        }
                        value={activeDesign.stageId}
                        onChange={(val) => updateActiveDesign((p) => ({ ...p, stageId: val }))}
                        options={STUDIO_STAGES}
                      />

                      <LayerSelectBlock
                        id="layer-ceiling"
                        label="Ceiling"
                        enabled={activeDesign.layerEnabled.ceiling}
                        onToggle={(val) =>
                          updateActiveDesign((p) => ({
                            ...p,
                            layerEnabled: { ...p.layerEnabled, ceiling: val },
                          }))
                        }
                        value={activeDesign.ceilingId}
                        onChange={(val) => updateActiveDesign((p) => ({ ...p, ceilingId: val }))}
                        options={STUDIO_CEILINGS}
                      />

                      <LayerSelectBlock
                        id="layer-floor"
                        label="Floor & Aisle"
                        enabled={activeDesign.layerEnabled.floor}
                        onToggle={(val) =>
                          updateActiveDesign((p) => ({
                            ...p,
                            layerEnabled: { ...p.layerEnabled, floor: val },
                          }))
                        }
                        value={activeDesign.floorId}
                        onChange={(val) => updateActiveDesign((p) => ({ ...p, floorId: val }))}
                        options={STUDIO_FLOORS}
                      />

                      <LayerSelectBlock
                        id="layer-seating"
                        label="Seating Layout"
                        enabled={activeDesign.layerEnabled.seating}
                        onToggle={(val) =>
                          updateActiveDesign((p) => ({
                            ...p,
                            layerEnabled: { ...p.layerEnabled, seating: val },
                          }))
                        }
                        value={activeDesign.seatingId}
                        onChange={(val) => updateActiveDesign((p) => ({ ...p, seatingId: val }))}
                        options={STUDIO_SEATING}
                      />

                      <LayerSelectBlock
                        id="layer-entrance"
                        label="Entrance Portal"
                        enabled={activeDesign.layerEnabled.entrance}
                        onToggle={(val) =>
                          updateActiveDesign((p) => ({
                            ...p,
                            layerEnabled: { ...p.layerEnabled, entrance: val },
                          }))
                        }
                        value={activeDesign.entranceId}
                        onChange={(val) => updateActiveDesign((p) => ({ ...p, entranceId: val }))}
                        options={STUDIO_ENTRANCES}
                      />

                      <div className="grid grid-cols-1 gap-3 border-t border-line pt-3">
                        <DetailSelect
                          id="el-couple"
                          label="Couple seating"
                          value={activeDesign.coupleSeating}
                          options={COUPLE_SEATING_OPTIONS.map((o) => ({ id: o.id, name: o.label }))}
                          onChange={(v) =>
                            updateActiveDesign((p) => ({
                              ...p,
                              coupleSeating: v as EventDesignState['coupleSeating'],
                            }))
                          }
                        />
                        <DetailSelect
                          id="el-aisle"
                          label="Aisle markers"
                          value={activeDesign.aisleMarkers}
                          options={AISLE_MARKER_OPTIONS.map((o) => ({ id: o.id, name: o.label }))}
                          onChange={(v) =>
                            updateActiveDesign((p) => ({
                              ...p,
                              aisleMarkers: v as EventDesignState['aisleMarkers'],
                            }))
                          }
                        />
                        <DetailSelect
                          id="el-cp"
                          label="Centrepieces"
                          value={activeDesign.centrepieces}
                          options={CENTREPIECE_OPTIONS.map((o) => ({ id: o.id, name: o.label }))}
                          onChange={(v) =>
                            updateActiveDesign((p) => ({
                              ...p,
                              centrepieces: v as EventDesignState['centrepieces'],
                            }))
                          }
                        />
                        <DetailSelect
                          id="el-chair"
                          label="Chair style"
                          value={activeDesign.chairStyle}
                          options={CHAIR_STYLE_OPTIONS.map((o) => ({ id: o.id, name: o.label }))}
                          onChange={(v) =>
                            updateActiveDesign((p) => ({
                              ...p,
                              chairStyle: v as EventDesignState['chairStyle'],
                            }))
                          }
                        />
                        <DetailSelect
                          id="el-linen"
                          label="Table linen"
                          value={activeDesign.tableLinen}
                          options={TABLE_LINEN_OPTIONS.map((o) => ({ id: o.id, name: o.label }))}
                          onChange={(v) =>
                            updateActiveDesign((p) => ({
                              ...p,
                              tableLinen: v as EventDesignState['tableLinen'],
                            }))
                          }
                        />
                      </div>
                    </div>
                  )}

                  {/* DIALS: LIGHTING, FLORALS, GUESTS & ALL 4 EFFECTS */}
                  {layerTab === 'dials' && (
                    <div className="space-y-5 text-xs">
                      <div>
                        <div className="flex justify-between">
                          <label
                            htmlFor="dial-night"
                            className="uppercase tracking-wider text-ink-soft"
                          >
                            Day to night
                          </label>
                          <span className="font-medium tabular-nums text-ink">
                            {activeDesign.dayToNight === 0
                              ? 'Daylight'
                              : activeDesign.dayToNight <= 55
                                ? `Golden hour (${activeDesign.dayToNight}%)`
                                : `Night (${activeDesign.dayToNight}%)`}
                          </span>
                        </div>
                        <input
                          id="dial-night"
                          type="range"
                          min={0}
                          max={100}
                          value={activeDesign.dayToNight}
                          onChange={(e) =>
                            updateActiveDesign((p) => ({
                              ...p,
                              dayToNight: Number(e.target.value),
                            }))
                          }
                          className="mt-2 w-full accent-forest"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between">
                          <label
                            htmlFor="dial-floral"
                            className="uppercase tracking-wider text-ink-soft"
                          >
                            Floral density
                          </label>
                          <span className="font-medium text-ink">
                            {manifest.densityLabel} ({activeDesign.floralDensity}%)
                          </span>
                        </div>
                        <input
                          id="dial-floral"
                          type="range"
                          min={0}
                          max={100}
                          value={activeDesign.floralDensity}
                          onChange={(e) =>
                            updateActiveDesign((p) => ({
                              ...p,
                              floralDensity: Number(e.target.value),
                            }))
                          }
                          className="mt-2 w-full accent-forest"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between">
                          <label
                            htmlFor="dial-guests"
                            className="uppercase tracking-wider text-ink-soft"
                          >
                            Guests
                          </label>
                          <span className="font-medium tabular-nums text-ink">
                            {activeDesign.guests} guests · {manifest.tableCount} tables
                          </span>
                        </div>
                        <input
                          id="dial-guests"
                          type="range"
                          min={50}
                          max={1500}
                          step={10}
                          value={activeDesign.guests}
                          onChange={(e) =>
                            updateActiveDesign((p) => ({
                              ...p,
                              guests: Number(e.target.value),
                            }))
                          }
                          className="mt-2 w-full accent-forest"
                        />
                      </div>

                      <div className="space-y-2 border-t border-line pt-4">
                        <p className="uppercase tracking-wider text-ink-soft">
                          Atmosphere &amp; Effects
                        </p>
                        {(
                          [
                            ['backdropFabric', 'Stage silk drapery', activeDesign.backdropFabric],
                            ['candlelight', 'Candlelight & warm glow', activeDesign.candlelight],
                            ['petalDrop', 'Rose petal drop effect', activeDesign.petalDrop],
                            ['coldSparklers', 'Cold sparkler fountains', activeDesign.coldSparklers],
                            ['lowFog', 'Low dry-ice floor mist', activeDesign.lowFog],
                            ['confetti', 'Gold & ivory confetti', activeDesign.confetti],
                          ] as const
                        ).map(([key, label, checked]) => (
                          <label
                            key={key}
                            className="flex min-h-[44px] items-center justify-between rounded-[var(--radius)] border border-line bg-ivory px-3.5 py-2"
                          >
                            <span>{label}</span>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                updateActiveDesign((p) => ({
                                  ...p,
                                  [key]: e.target.checked,
                                }))
                              }
                              className="h-4 w-4 accent-forest"
                            />
                          </label>
                        ))}
                      </div>

                      <div className="space-y-3 border-t border-line pt-4">
                        <div>
                          <div className="flex justify-between">
                            <label htmlFor="dial-tempk" className="uppercase tracking-wider text-ink-soft">
                              Light colour warmth
                            </label>
                            <span className="font-medium tabular-nums text-ink">
                              {activeDesign.lightingTempK} K
                            </span>
                          </div>
                          <input
                            id="dial-tempk"
                            type="range"
                            min={2600}
                            max={5600}
                            step={100}
                            value={activeDesign.lightingTempK}
                            onChange={(e) =>
                              updateActiveDesign((p) => ({
                                ...p,
                                lightingTempK: Number(e.target.value),
                              }))
                            }
                            className="mt-1.5 w-full accent-forest"
                          />
                        </div>

                        <div>
                          <p className="mb-1.5 uppercase tracking-wider text-ink-soft">
                            Colour Grade Mood
                          </p>
                          <div className="grid grid-cols-4 gap-1">
                            {(['warm', 'neutral', 'cool', 'rich'] as ColorGradeMood[]).map((m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() =>
                                  updateActiveDesign((p) => ({ ...p, colorMood: m }))
                                }
                                className={`min-h-[36px] rounded-full border capitalize ${
                                  activeDesign.colorMood === m
                                    ? 'border-forest bg-forest text-cream'
                                    : 'border-line bg-ivory text-ink'
                                }`}
                              >
                                {m}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <p className="mb-1.5 uppercase tracking-wider text-ink-soft">
                            Rendering Quality Tier
                          </p>
                          <div className="grid grid-cols-4 gap-1">
                            {(['low', 'medium', 'high', 'ultra'] as QualityTier[]).map((tier) => (
                              <button
                                key={tier}
                                type="button"
                                onClick={() => {
                                  setQualityTier(tier);
                                  showToast(`Graphics tier set to ${tier}.`);
                                }}
                                className={`min-h-[36px] rounded-full border capitalize ${
                                  qualityTier === tier
                                    ? 'border-forest bg-forest text-cream'
                                    : 'border-line bg-ivory text-ink'
                                }`}
                              >
                                {tier}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB: INSPIRE (42 TEMPLATES, 4-LOOK REMIX, AUTO-MOODBOARD & MONOGRAM) */}
              {rightTab === 'inspire' && (
                <Suspense fallback={<StudioPanelSkeleton label="Loading Inspire & Moodboards…" />}>
                  <TemplatesMoodboardPanel
                    design={activeDesign}
                    onApplyTemplate={applyTemplate}
                    onApplyRemixLook={applyRemixLook}
                    onSetMonogram={setMonogram}
                    onToast={showToast}
                  />
                </Suspense>
              )}

              {/* TAB 2: PROPS LIBRARY & SAVED CONCEPTS */}
              {rightTab === 'props' && (
                <Suspense fallback={<StudioPanelSkeleton label="Loading 150-Prop Library…" />}>
                  <PropsLibraryPanel
                    placedProps={activeDesign.placedProps}
                    selectedProp={selectedProp}
                    favoritePropIds={favoritePropIds}
                    recentPropIds={recentPropIds}
                    savedConcepts={savedConcepts}
                    onSelectProp={setSelectedPropId}
                    onAddProp={addProp}
                    onRotateProp={rotateProp}
                    onScaleProp={scaleProp}
                    onToggleLockProp={toggleLockProp}
                    onToggleHideProp={toggleHideProp}
                    onSetPropCustomHex={setPropCustomHex}
                    onApplyToAllSimilar={applyPropToAllSimilar}
                    onDuplicateProp={duplicateProp}
                    onRemoveProp={removeProp}
                    onToggleFavoriteProp={toggleFavoriteProp}
                    onLoadConcept={loadConceptIntoActive}
                    onDeleteConcept={deleteSavedConcept}
                    onToast={showToast}
                  />
                </Suspense>
              )}

              {/* TAB: GUEST SEATING CHART */}
              {rightTab === 'seating' && (
                <Suspense fallback={<StudioPanelSkeleton label="Loading Guest Seating Chart…" />}>
                  <SeatingChartPanel
                    design={activeDesign}
                    onSetTableGuests={setTableGuests}
                    onImportSeating={importSeatingAssignments}
                    onToast={showToast}
                  />
                </Suspense>
              )}

              {/* TAB 3: BOTANICAL & PRODUCTION MANIFEST */}
              {rightTab === 'manifest' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-ink-soft">
                        Botanical &amp; Production Manifest
                      </p>
                      <h3 className="font-serif text-xl font-light text-ink">
                        {activeDesign.eventName}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(formatManifestText(activeDesign));
                        showToast('Manifest copied to clipboard.');
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-line bg-ivory px-3.5 py-1.5 text-xs can-hover:hover:border-forest"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy manifest
                    </button>
                  </div>

                  <div className="rounded-[var(--radius)] border border-line bg-ivory p-3.5">
                    <div className="flex items-baseline justify-between">
                      <span className="text-[11px] uppercase tracking-wider text-ink-soft">
                        Flowers ({manifest.densityLabel})
                      </span>
                      <span className="text-sm font-medium tabular-nums text-forest">
                        {manifest.totalStems.toLocaleString()} stems
                      </span>
                    </div>
                    <ul className="mt-2.5 divide-y divide-line text-xs">
                      {manifest.flowers.map((f) => (
                        <li key={f.variety} className="flex justify-between py-2">
                          <span>{f.variety}</span>
                          <span className="tabular-nums font-medium">
                            {f.stems.toLocaleString()} stems
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {manifest.specialItems.length > 0 && (
                    <div className="rounded-[var(--radius)] border border-line bg-ivory p-3.5">
                      <p className="text-[11px] uppercase tracking-wider text-ink-soft">
                        Special Botanical, Candles &amp; FX
                      </p>
                      <ul className="mt-2 divide-y divide-line text-xs">
                        {manifest.specialItems.map((item) => (
                          <li key={item.name} className="flex justify-between py-2">
                            <span>{item.name}</span>
                            <span className="tabular-nums font-medium">{item.quantity}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="rounded-[var(--radius)] border border-line bg-ivory p-3.5">
                    <p className="text-[11px] uppercase tracking-wider text-ink-soft">
                      Structures &amp; Seating Build
                    </p>
                    <ul className="mt-2 space-y-2 text-xs text-ink">
                      {manifest.structures.map((s) => (
                        <li key={s} className="border-b border-line/70 pb-1.5 last:border-b-0">
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={openProposalView}
                    className="pill-btn w-full justify-center"
                  >
                    Open Proposal &amp; PKR Bracket
                  </button>
                </div>
              )}

              {/* TAB: SHARE, NAMED VERSIONS & PLANNER MODE */}
              {rightTab === 'share' && (
                <Suspense fallback={<StudioPanelSkeleton label="Loading Share & Versions…" />}>
                  <ProjectShareVersionsPanel
                    events={events}
                    activeDesign={activeDesign}
                    namedVersions={namedVersions}
                    plannerMode={plannerMode}
                    isRecordingTour={isRecordingTour}
                    onSaveNamedVersion={saveNamedVersion}
                    onRestoreNamedVersion={restoreNamedVersion}
                    onDeleteNamedVersion={deleteNamedVersion}
                    onUnlockPlanner={unlockPlannerMode}
                    onLockPlanner={lockPlannerMode}
                    onSetPlannerConfig={setPlannerConfig}
                    onImportProject={importProjectData}
                    onOpenPanorama={handleOpenPanorama}
                    onToggleTourRecording={handleToggleTourRecording}
                    onToast={showToast}
                  />
                </Suspense>
              )}

              {/* TAB 4: AI STUDIO CONCIERGE & IMAGE/VIDEO LAB */}
              {rightTab === 'ai' && (
                <Suspense fallback={<StudioPanelSkeleton label="Loading AI Studio Lab…" />}>
                  <StudioAILab
                    design={activeDesign}
                    onCaptureViewport={() => viewportRef.current?.captureScreenshot() ?? null}
                    onApplyNotesToProposal={(text) => {
                      updateProposalField('notes', text);
                      showToast('Added concierge brief to your proposal.');
                    }}
                  />
                </Suspense>
              )}
          </MobileBottomSheet>
          )}
        </div>
      )}

      {/* A/B DESIGN DUEL SPLIT-SCREEN MODAL */}
      {showDuel && duelA && duelB && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="A/B design duel"
          className="fixed inset-4 z-50 flex flex-col overflow-hidden rounded-[var(--radius)] border border-forest bg-ivory shadow-2xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-cream px-5 py-3.5">
            <div>
              <p className="eyebrow">A/B Design Duel</p>
              <h3 className="text-xl font-light sm:text-2xl">
                Synchronized side-by-side 3D comparison
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowDuel(false)}
              className="min-h-[44px] rounded-full border border-line bg-ivory px-4 py-1.5 font-studio text-xs"
            >
              Close comparison
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            <Suspense fallback={<StudioPanelSkeleton label="Rendering split 3D comparison…" />}>
              <SplitDuelCanvasR3F
                designA={duelA.design}
                designB={duelB.design}
                thumbnailA={duelA.thumbnail}
                thumbnailB={duelB.thumbnail}
              />
            </Suspense>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {[
                { label: 'Concept A', entry: duelA, other: duelB, setter: setDuelAId },
                { label: 'Concept B', entry: duelB, other: duelA, setter: setDuelBId },
              ].map(({ label, entry, other, setter }) => {
                const manA = computeManifest(entry.design);
                const rows: Array<[string, string, boolean]> = [
                  ['Venue', entry.design.venueId, entry.design.venueId !== other.design.venueId],
                  ['Vibe', entry.design.vibeId, entry.design.vibeId !== other.design.vibeId],
                  ['Palette', entry.design.paletteId, entry.design.paletteId !== other.design.paletteId],
                  ['Stage', entry.design.stageId, entry.design.stageId !== other.design.stageId],
                  ['Ceiling', entry.design.ceilingId, entry.design.ceilingId !== other.design.ceilingId],
                  ['Seating', entry.design.seatingId, entry.design.seatingId !== other.design.seatingId],
                  [
                    'Floral Stems',
                    `${manA.totalStems.toLocaleString()} (${entry.design.floralDensity}%)`,
                    entry.design.floralDensity !== other.design.floralDensity,
                  ],
                  [
                    'Est. Base',
                    `PKR ${manA.estimatedBasePkr.toLocaleString()}`,
                    manA.estimatedBasePkr !== computeManifest(other.design).estimatedBasePkr,
                  ],
                ];
                return (
                  <div key={label} className="rounded-[var(--radius)] border border-line bg-cream p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="eyebrow">{label}</span>
                      <select
                        aria-label={`Select ${label}`}
                        value={entry.id}
                        onChange={(e) => setter(e.target.value)}
                        className="rounded-full border border-line bg-ivory px-3 py-1.5 font-studio text-xs"
                      >
                        {savedConcepts.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <ul className="mt-3 divide-y divide-line text-sm">
                      {rows.map(([k, val, diff]) => (
                        <li
                          key={k}
                          className={`flex justify-between py-2 ${
                            diff ? 'font-semibold text-forest' : 'text-ink-soft'
                          }`}
                        >
                          <span>{k}</span>
                          <span className="tabular-nums">{val}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={() => {
                        loadConceptIntoActive(entry.id);
                        setShowDuel(false);
                        setView('proposal');
                        showToast(`Selected ${label} ("${entry.name}") for proposal.`);
                      }}
                      className="pill-btn mt-4 w-full justify-center"
                    >
                      Choose {label.slice(-1)}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 360 INTERACTIVE PANORAMA MODAL */}
      {panoramaUrl && (
        <Suspense fallback={null}>
          <Panorama360Modal
            panoramaUrl={panoramaUrl}
            title={activeDesign.eventName}
            onClose={() => setPanoramaUrl(null)}
          />
        </Suspense>
      )}

      {/* PROPOSAL WORKSPACE VIEW */}
      {view === 'proposal' && (
        <Suspense fallback={<StudioPanelSkeleton label="Preparing Proposal & Milestones…" />}>
          <ProposalV2Panel
            events={events}
            activeDesign={activeDesign}
            savedConcepts={savedConcepts}
            proposal={proposal}
            proposalEstimate={proposalEstimate}
            plannerMode={plannerMode}
            signatureNotice={signatureNotice}
            targetBudgetInput={targetBudgetInput}
            onTargetBudgetChange={setTargetBudgetInput}
            onFitBudget={handleFitBudgetClick}
            onUpdateProposalField={updateProposalField}
            onDismissSignatureNotice={dismissSignatureNotice}
            onReturnToStudioForCover={() => {
              setView('studio');
              setPhotoMode({ active: true });
              showToast('Frame your 3D view and tap "Set Proposal Cover".');
            }}
            buildProposalText={buildProposalText}
            onToast={showToast}
          />
        </Suspense>
      )}

      {/* 5-STEP ONBOARDING TOUR & ? KEYBOARD SHORTCUTS */}
      <StudioOnboardingTour
        open={tourOpen && view === 'studio' && !photoMode.active}
        onClose={() => setTourOpen(false)}
        onSwitchTab={(tab) => {
          if (tab) setRightTab(tab);
        }}
      />
      <StudioShortcutsModal
        open={showShortcuts}
        onClose={() => setShowShortcuts(false)}
        onRestartTour={() => {
          setView('studio');
          setTourOpen(true);
        }}
      />
    </div>
  );
}

function LayerSelectBlock({
  id,
  label,
  enabled,
  onToggle,
  value,
  onChange,
  options,
}: {
  id: string;
  label: string;
  enabled: boolean;
  onToggle: (v: boolean) => void;
  value: string;
  onChange: (v: string) => void;
  options: ReadonlyArray<{ id: string; name: string }>;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <label htmlFor={id} className="uppercase tracking-wider text-ink-soft">
          {label}
        </label>
        <label className="inline-flex min-h-[32px] items-center gap-1.5 text-ink">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => onToggle(e.target.checked)}
            className="h-4 w-4 accent-forest"
          />
          Visible
        </label>
      </div>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-[44px] w-full rounded-[var(--radius)] border border-line bg-ivory px-3 py-2 text-ink"
      >
        {options.map((opt) => (
          <option key={opt.id} value={opt.id}>
            {opt.name}
          </option>
        ))}
      </select>
    </div>
  );
}

function DetailSelect({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: ReadonlyArray<{ id: string; name: string }>;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="block uppercase tracking-wider text-ink-soft">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 min-h-[44px] w-full rounded-[var(--radius)] border border-line bg-ivory px-3 py-1.5 text-ink"
      >
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
    </div>
  );
}
