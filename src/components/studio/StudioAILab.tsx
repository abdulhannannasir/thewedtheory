'use client';

import React, { useRef, useState } from 'react';
import { Film, Image as ImageIcon, Loader2, MessageSquare, Send, Sparkles, Upload } from 'lucide-react';
import type { EventDesignState } from '../../lib/studio/catalogue';
import { computeManifest } from '../../lib/studio/studio-manifest';

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

interface StudioAILabProps {
  design: EventDesignState;
  onApplyNotesToProposal?: (notes: string) => void;
  onCaptureViewport?: () => string | null;
}

export function StudioAILab({
  design,
  onApplyNotesToProposal,
  onCaptureViewport,
}: StudioAILabProps) {
  const [subTab, setSubTab] = useState<'chat' | 'image' | 'video'>('chat');

  // Chat state
  const [chatModel, setChatModel] = useState<'gemini-4-hydrogen' | 'gemini-3.1-flash-lite' | 'gemini-4-carbon' | 'gemini-4-neon'>('gemini-4-hydrogen');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'model',
      text: 'Welcome to The Wed Theory Concierge. Ask about Lahore venue layouts, floral pairings, candlelit timing, or how to tailor your current 3D concept.',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  // Image Studio state
  const [imagePrompt, setImagePrompt] = useState(
    'Editorial twilight view of a Lahore courtyard wedding reception with ivory linen tables, white garden roses, and brass taper candles.'
  );
  const [imageModel, setImageModel] = useState<'gemini-nano-banana-2.1' | 'gemini-3-pro-image-preview'>('gemini-nano-banana-2.1');
  const [imageSize, setImageSize] = useState<'1K' | '2K' | '4K'>('1K');
  const [imageAspect, setImageAspect] = useState<'16:9' | '4:3' | '3:4' | '1:1' | '9:16'>('16:9');
  const [editSourceUrl, setEditSourceUrl] = useState<string | null>(null);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);

  // Video Animation state
  const [videoSourceUrl, setVideoSourceUrl] = useState<string | null>(null);
  const [videoPrompt, setVideoPrompt] = useState(
    'Warm candlelight flickers softly while sheer ivory silk drapes sway gently in the evening breeze, slow editorial camera push-in.'
  );
  const [videoAspect, setVideoAspect] = useState<'16:9' | '9:16'>('16:9');
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);

  const manifest = computeManifest(design);
  const studioContext = `Event: ${design.eventName}, Venue: ${design.venueId}, Vibe: ${design.vibeId}, Palette: ${design.paletteId}, Stage: ${design.stageId}, Ceiling: ${design.ceilingId}, Floor: ${design.floorId}, Guests: ${design.guests}, Total Floral Stems: ${manifest.totalStems}`;

  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || chatLoading) return;

    setChatError(null);
    const nextHistory = [...messages];
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setChatInput('');
    setChatLoading(true);

    try {
      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory,
          model: chatModel,
          studioContext,
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not reach the studio concierge.');
      }
      setMessages((prev) => [...prev, { role: 'model', text: data.text || '' }]);
      requestAnimationFrame(() => threadEndRef.current?.scrollIntoView({ behavior: 'smooth' }));
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setChatLoading(false);
    }
  };

  const draftProposalBrief = async () => {
    if (chatLoading) return;
    setChatLoading(true);
    setChatError(null);
    try {
      const res = await fetch('/api/gemini/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'fast',
          prompt: `Write a refined 3-sentence editorial mood summary for a client proposal based on this room design: ${studioContext}`,
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'Failed to draft brief.');
      if (data.text && onApplyNotesToProposal) {
        onApplyNotesToProposal(data.text);
      }
      setMessages((prev) => [
        ...prev,
        { role: 'model', text: `Drafted proposal brief:\n\n${data.text || ''}` },
      ]);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to draft brief.');
    } finally {
      setChatLoading(false);
    }
  };

  const explainCurrentRoom = async () => {
    if (chatLoading) return;
    setChatLoading(true);
    setChatError(null);
    try {
      const res = await fetch('/api/gemini/explain-room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          designSpec: {
            venueId: design.venueId,
            vibeId: design.vibeId,
            paletteId: design.paletteId,
            stageId: design.stageId,
            ceilingId: design.ceilingId,
            floorId: design.floorId,
            seatingId: design.seatingId,
            floralDensity: design.floralDensity,
            dayToNight: design.dayToNight,
            guests: design.guests,
          },
        }),
      });
      const data = (await res.json()) as {
        lighting?: string;
        botanicals?: string;
        circulation?: string;
        summary?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Failed to explain room.');
      const formatted = [
        data.summary,
        data.lighting ? `Lighting: ${data.lighting}` : '',
        data.botanicals ? `Botanicals: ${data.botanicals}` : '',
        data.circulation ? `Guest Flow: ${data.circulation}` : '',
      ]
        .filter(Boolean)
        .join('\n\n');
      setMessages((prev) => [...prev, { role: 'model', text: formatted }]);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to analyze room.');
    } finally {
      setChatLoading(false);
    }
  };

  const handleFileUpload = (
    file: File | undefined,
    setter: (dataUrl: string | null) => void
  ) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setter(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const generateOrEditImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imagePrompt.trim() || imageLoading) return;
    setImageLoading(true);
    setImageError(null);

    try {
      const res = await fetch('/api/gemini/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: imagePrompt,
          model: imageModel,
          aspectRatio: imageAspect,
          imageSize,
          ...(editSourceUrl
            ? {
                sourceImageBase64: editSourceUrl,
                sourceMimeType: editSourceUrl.split(';')[0]?.replace('data:', '') || 'image/png',
              }
            : {}),
        }),
      });
      const data = (await res.json()) as { imageUrl?: string; error?: string };
      if (!res.ok || !data.imageUrl) {
        throw new Error(data.error || 'Image generation did not complete.');
      }
      setGeneratedImageUrl(data.imageUrl);
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Image generation failed.');
    } finally {
      setImageLoading(false);
    }
  };

  const animateToVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    const source = videoSourceUrl || generatedImageUrl;
    if (!source || videoLoading) {
      if (!source) setVideoError('Upload a photo or capture the 3D scene first.');
      return;
    }
    setVideoLoading(true);
    setVideoError(null);

    try {
      const res = await fetch('/api/gemini/video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: videoPrompt,
          aspectRatio: videoAspect,
          imageBase64: source,
          imageMimeType: source.split(';')[0]?.replace('data:', '') || 'image/png',
        }),
      });
      const data = (await res.json()) as { videoDataUrl?: string; error?: string };
      if (!res.ok || !data.videoDataUrl) {
        throw new Error(data.error || 'Video animation did not complete.');
      }
      setVideoUrl(data.videoDataUrl);
    } catch (err) {
      setVideoError(err instanceof Error ? err.message : 'Video animation failed.');
    } finally {
      setVideoLoading(false);
    }
  };

  return (
    <div className="flex h-full flex-col font-studio text-ink">
      {/* Sub-navigation */}
      <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto border-b border-line pb-3">
        <button
          type="button"
          onClick={() => setSubTab('chat')}
          className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs transition-colors ${
            subTab === 'chat' ? 'bg-forest text-cream' : 'bg-ivory text-ink-soft can-hover:hover:text-ink'
          }`}
        >
          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
          Concierge
        </button>
        <button
          type="button"
          onClick={() => setSubTab('image')}
          className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs transition-colors ${
            subTab === 'image' ? 'bg-forest text-cream' : 'bg-ivory text-ink-soft can-hover:hover:text-ink'
          }`}
        >
          <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
          Create &amp; Edit Image
        </button>
        <button
          type="button"
          onClick={() => setSubTab('video')}
          className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs transition-colors ${
            subTab === 'video' ? 'bg-forest text-cream' : 'bg-ivory text-ink-soft can-hover:hover:text-ink'
          }`}
        >
          <Film className="h-3.5 w-3.5" aria-hidden="true" />
          Animate to Video
        </button>
      </div>

      {/* 1. CONCIERGE CHAT */}
      {subTab === 'chat' && (
        <div className="mt-3 flex flex-1 flex-col min-h-0">
          <div className="mb-2 flex items-center justify-between gap-2">
            <label htmlFor="concierge-model" className="text-[11px] uppercase tracking-wider text-ink-soft">
              Intelligence
            </label>
            <div className="flex items-center gap-2">
              <select
                id="concierge-model"
                value={chatModel}
                onChange={(e) => setChatModel(e.target.value as typeof chatModel)}
                className="rounded-md border border-line bg-ivory px-2 py-1 text-xs text-ink"
              >
                <option value="gemini-4-hydrogen">Balanced (Hydrogen)</option>
                <option value="gemini-3.1-flash-lite">Fast (Flash Lite)</option>
                <option value="gemini-4-neon">Complex (Neon)</option>
                <option value="gemini-4-carbon">Deep Reasoning (Carbon)</option>
              </select>
              <button
                type="button"
                onClick={explainCurrentRoom}
                disabled={chatLoading}
                className="inline-flex items-center gap-1 rounded-md border border-line bg-ivory px-2.5 py-1 text-xs text-ink can-hover:hover:border-forest disabled:opacity-50"
              >
                Explain Room
              </button>
              <button
                type="button"
                onClick={draftProposalBrief}
                disabled={chatLoading}
                className="inline-flex items-center gap-1 rounded-md border border-line bg-ivory px-2.5 py-1 text-xs text-forest can-hover:hover:border-forest disabled:opacity-50"
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Draft Brief
              </button>
            </div>
          </div>

          <div
            aria-live="polite"
            className="flex-1 space-y-3 overflow-y-auto rounded-[var(--radius)] border border-line bg-ivory/75 p-3 min-h-[240px] max-h-[380px]"
          >
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`rounded-lg px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'ml-6 bg-forest text-cream'
                    : 'mr-4 border border-line bg-cream text-ink'
                }`}
              >
                {msg.text}
              </div>
            ))}
            {chatLoading && (
              <div className="flex items-center gap-2 text-xs text-ink-soft">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Thinking…
              </div>
            )}
            <div ref={threadEndRef} />
          </div>

          {chatError && (
            <p role="alert" className="mt-2 text-xs text-clay">
              {chatError}
            </p>
          )}

          <form onSubmit={sendChat} className="mt-3 flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask about Lahore Fort seating, floral pairings, or schedule…"
              aria-label="Message event concierge"
              className="flex-1 rounded-[var(--radius)] border border-line bg-ivory px-3 py-2 text-sm text-ink placeholder:text-ink-soft/60 focus:border-forest focus:outline-none"
            />
            <button
              type="submit"
              disabled={chatLoading || !chatInput.trim()}
              aria-label="Send message"
              className="inline-flex items-center justify-center rounded-[var(--radius)] bg-forest px-3.5 text-cream disabled:opacity-40"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      )}

      {/* 2. IMAGE GENERATION & EDITING */}
      {subTab === 'image' && (
        <form onSubmit={generateOrEditImage} className="mt-3 space-y-3 overflow-y-auto pr-1">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label htmlFor="img-model" className="block text-[11px] uppercase tracking-wider text-ink-soft">
                Model
              </label>
              <select
                id="img-model"
                value={imageModel}
                onChange={(e) => setImageModel(e.target.value as typeof imageModel)}
                className="mt-1 w-full rounded-md border border-line bg-ivory px-2 py-1.5 text-xs"
              >
                <option value="gemini-nano-banana-2.1">Nano Banana 2.1</option>
                <option value="gemini-3-pro-image-preview">Gemini 3 Pro Image</option>
              </select>
            </div>
            <div>
              <label htmlFor="img-size" className="block text-[11px] uppercase tracking-wider text-ink-soft">
                Resolution
              </label>
              <select
                id="img-size"
                value={imageSize}
                onChange={(e) => setImageSize(e.target.value as typeof imageSize)}
                className="mt-1 w-full rounded-md border border-line bg-ivory px-2 py-1.5 text-xs"
              >
                <option value="1K">1K</option>
                <option value="2K">2K</option>
                <option value="4K">4K</option>
              </select>
            </div>
            <div>
              <label htmlFor="img-aspect" className="block text-[11px] uppercase tracking-wider text-ink-soft">
                Aspect
              </label>
              <select
                id="img-aspect"
                value={imageAspect}
                onChange={(e) => setImageAspect(e.target.value as typeof imageAspect)}
                className="mt-1 w-full rounded-md border border-line bg-ivory px-2 py-1.5 text-xs"
              >
                <option value="16:9">16:9</option>
                <option value="4:3">4:3</option>
                <option value="3:4">3:4</option>
                <option value="1:1">1:1</option>
                <option value="9:16">9:16</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="img-prompt" className="block text-[11px] uppercase tracking-wider text-ink-soft">
              Concept prompt or edit instruction
            </label>
            <textarea
              id="img-prompt"
              rows={3}
              value={imagePrompt}
              onChange={(e) => setImagePrompt(e.target.value)}
              className="mt-1 w-full rounded-md border border-line bg-ivory p-2.5 text-xs text-ink"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-line bg-ivory px-2.5 py-1.5 text-xs text-ink can-hover:hover:border-forest">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              {editSourceUrl ? 'Change reference photo' : 'Upload photo to edit'}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => handleFileUpload(e.target.files?.[0], setEditSourceUrl)}
              />
            </label>
            {onCaptureViewport && (
              <button
                type="button"
                onClick={() => {
                  const snap = onCaptureViewport();
                  if (snap) setEditSourceUrl(snap);
                }}
                className="rounded-md border border-line bg-ivory px-2.5 py-1.5 text-xs text-ink can-hover:hover:border-forest"
              >
                Use 3D snapshot
              </button>
            )}
            {editSourceUrl && (
              <button
                type="button"
                onClick={() => setEditSourceUrl(null)}
                className="text-xs text-clay underline"
              >
                Clear source
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={imageLoading}
            className="pill-btn w-full justify-center disabled:opacity-50"
          >
            {imageLoading ? 'Rendering concept…' : editSourceUrl ? 'Edit image' : 'Generate concept image'}
          </button>

          {imageError && (
            <p role="alert" className="text-xs text-clay">
              {imageError}
            </p>
          )}

          {generatedImageUrl && (
            <div className="space-y-2">
              <div className="overflow-hidden rounded-[var(--radius)] border border-line bg-ivory">
                <img src={generatedImageUrl} alt="Generated event concept" className="w-full object-cover" />
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={generatedImageUrl}
                  download="twt-concept.png"
                  className="rounded-full border border-line bg-ivory px-3 py-1 text-xs text-ink can-hover:border-forest"
                >
                  Save Image
                </a>
                <button
                  type="button"
                  onClick={() => setEditSourceUrl(generatedImageUrl)}
                  className="rounded-full border border-line bg-ivory px-3 py-1 text-xs text-ink can-hover:border-forest"
                >
                  Refine this render
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVideoSourceUrl(generatedImageUrl);
                    setSubTab('video');
                  }}
                  className="rounded-full border border-forest bg-forest px-3 py-1 text-xs text-cream"
                >
                  Animate this image →
                </button>
              </div>
            </div>
          )}
        </form>
      )}

      {/* 3. ANIMATE IMAGE TO VIDEO */}
      {subTab === 'video' && (
        <form onSubmit={animateToVideo} className="mt-3 space-y-3 overflow-y-auto pr-1">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-line bg-ivory px-2.5 py-1.5 text-xs text-ink can-hover:hover:border-forest">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              {videoSourceUrl ? 'Replace photo' : 'Upload photo'}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => handleFileUpload(e.target.files?.[0], setVideoSourceUrl)}
              />
            </label>
            {onCaptureViewport && (
              <button
                type="button"
                onClick={() => {
                  const snap = onCaptureViewport();
                  if (snap) setVideoSourceUrl(snap);
                }}
                className="rounded-md border border-line bg-ivory px-2.5 py-1.5 text-xs text-ink can-hover:hover:border-forest"
              >
                Capture 3D frame
              </button>
            )}
          </div>

          <div>
            <p className="mb-1 text-[11px] uppercase tracking-wider text-ink-soft">
              Video Aspect Ratio
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['16:9', '16:9 Landscape'],
                  ['9:16', '9:16 Portrait'],
                ] as const
              ).map(([ratio, label]) => (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => setVideoAspect(ratio)}
                  className={`min-h-[36px] rounded-full border text-xs font-medium ${
                    videoAspect === ratio
                      ? 'border-forest bg-forest text-cream'
                      : 'border-line bg-ivory text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {(videoSourceUrl || generatedImageUrl) && (
            <div className="h-28 overflow-hidden rounded-md border border-line bg-ivory">
              <img
                src={videoSourceUrl || generatedImageUrl || ''}
                alt="Source frame for animation"
                className="h-full w-full object-cover"
              />
            </div>
          )}

          <div>
            <label htmlFor="video-prompt" className="block text-[11px] uppercase tracking-wider text-ink-soft">
              Motion direction (gemini-omni-1.2-flash)
            </label>
            <textarea
              id="video-prompt"
              rows={2}
              value={videoPrompt}
              onChange={(e) => setVideoPrompt(e.target.value)}
              className="mt-1 w-full rounded-md border border-line bg-ivory p-2.5 text-xs text-ink"
            />
          </div>

          <button
            type="submit"
            disabled={videoLoading}
            className="pill-btn w-full justify-center disabled:opacity-50"
          >
            {videoLoading ? 'Animating film…' : 'Animate photo to video'}
          </button>

          {videoError && (
            <p role="alert" className="text-xs text-clay">
              {videoError}
            </p>
          )}

          {videoUrl && (
            <div className="space-y-2">
              <video
                src={videoUrl}
                controls
                playsInline
                loop
                className="w-full rounded-[var(--radius)] border border-line bg-black"
              />
              <a
                href={videoUrl}
                download={`twt-animation-${videoAspect.replace(':', 'x')}.mp4`}
                className="inline-flex rounded-full border border-line bg-ivory px-3 py-1 text-xs text-ink can-hover:border-forest"
              >
                Download Video
              </a>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
