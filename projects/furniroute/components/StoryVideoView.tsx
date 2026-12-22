'use client';

import React, { useState, useEffect } from 'react';
import { CustomerValueCallout } from './CustomerValueCallout';
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  SkipBack,
  Copy,
  Check,
  Sparkles,
  Volume2,
} from 'lucide-react';

interface StoryScene {
  number: number;
  title: string;
  visualDescription: string;
  onScreenText: string;
  voiceoverScript: string;
  subtitleScript: string;
  aiVideoPrompt: string;
  bgGradient: string;
}

const STORY_SCENES: StoryScene[] = [
  {
    number: 1,
    title: 'The Busy Furniture Store',
    visualDescription:
      'Warm sunlight glints through the glass facade of a bustling suburban furniture showroom. Customers browse handcrafted teak sofas and dining sets. Sales slips pile up on the counter.',
    onScreenText: 'Saturday evening in a bustling furniture market...',
    voiceoverScript:
      'Every weekend, independent furniture shops celebrate great sales. But the moment the customer pays, a massive logistical headache begins.',
    subtitleScript:
      'Every weekend, furniture shops celebrate great sales. But then the delivery headache begins.',
    aiVideoPrompt:
      'Cinematic 4k video, photorealistic, handheld slow tracking shot inside a modern Indian furniture showroom, warm golden hour sunlight, craftsman timber dining tables and fabric sofas, showroom staff writing customer receipts, high quality cinematic lighting, 24fps --ar 16:9',
    bgGradient: 'from-amber-900/60 to-slate-950',
  },
  {
    number: 2,
    title: 'The Fragmented Orders',
    visualDescription:
      'Close-up of a thoughtful shop owner holding multiple paper delivery slips for different nearby suburbs (Kharghar, Belapur, Nerul). Phone ringing relentlessly on the desk.',
    onScreenText: 'Multiple destinations. Fragmented requests.',
    voiceoverScript:
      'One sofa to Kharghar. A dining set to Belapur. A study desk to Nerul. All needing delivery tomorrow morning.',
    subtitleScript:
      'One sofa to Kharghar. A dining table to Belapur. All needing delivery tomorrow morning.',
    aiVideoPrompt:
      'Close-up over-the-shoulder cinematic shot of an Indian shop owner in a timber studio looking at delivery dispatch slips marked Kharghar and Belapur, desk with phone and tape measure, shallow depth of field, natural lighting --ar 16:9',
    bgGradient: 'from-blue-900/60 to-slate-950',
  },
  {
    number: 3,
    title: 'The Solo Tempo Trap',
    visualDescription:
      'Split-screen aerial shot showing three separate small tempo trucks driving down the highway, each carrying only one piece of furniture with 70% empty truck beds.',
    onScreenText: 'Multiple orders. Multiple trips. Higher cost.',
    voiceoverScript:
      'Historically, each shop calls a separate on-demand tempo. Paying fifteen hundred rupees each time for half-empty trucks and empty return journeys.',
    subtitleScript:
      'Multiple orders. Multiple trips. Paying ₹1,500 each for half-empty trucks.',
    aiVideoPrompt:
      'Aerial drone shot of Indian highway showing three separate small delivery open tempo trucks driving half empty, carrying one single sofa each, high contrast modern commercial film aesthetic --ar 16:9',
    bgGradient: 'from-rose-950/80 to-slate-950',
  },
  {
    number: 4,
    title: 'The FurniRoute Revelation',
    visualDescription:
      'A sleek animated 3D graphic pulses onto screen. A vibrant green logo unlocks a unified regional delivery grid.',
    onScreenText: 'Why not share the route?',
    voiceoverScript:
      'Why pay for three separate tempos when all three customers live along the exact same highway corridor?',
    subtitleScript:
      'Why pay for separate vehicles when customers live along the exact same corridor?',
    aiVideoPrompt:
      'Sleek modern startup commercial sequence, minimalist 3D motion graphics transitioning into clean logistics command dashboard, vibrant emerald green glowing nodes connecting regional destinations --ar 16:9',
    bgGradient: 'from-emerald-950/80 to-slate-950',
  },
  {
    number: 5,
    title: 'Smart Corridor Grouping',
    visualDescription:
      'An interactive map clusters destination points into a sleek sequence: Sion-Panvel Highway Spine (Kharghar → Belapur → Nerul).',
    onScreenText: 'Nearby destinations automatically clustered.',
    voiceoverScript:
      'FurniRoute automatically pools nearby deliveries from non-competing shops into a single high-efficiency delivery corridor.',
    subtitleScript:
      'FurniRoute pools nearby orders into a single high-efficiency corridor.',
    aiVideoPrompt:
      'Futuristic yet realistic clean UI animation showing Navi Mumbai highway map with delivery pins connecting smoothly in green pulse, Kharghar to Belapur to Nerul, Apple key-note style --ar 16:9',
    bgGradient: 'from-teal-950/80 to-slate-950',
  },
  {
    number: 6,
    title: 'The Shared 14-ft Vehicle',
    visualDescription:
      'A pristine, branded white 14-foot closed container truck with dual roll-up doors. Two uniformed helpers load protected furniture using padded blankets and ratchet straps.',
    onScreenText: 'One 14-foot vehicle. Up to 8 medium orders.',
    voiceoverScript:
      'One fourteen-foot container vehicle. Space for up to eight medium orders. Driving freight costs down to as low as four hundred rupees per order.',
    subtitleScript:
      'One 14-foot vehicle. Up to 8 orders. Cost drops to ₹400 per order.',
    aiVideoPrompt:
      'Side profile 4k shot of modern 14-foot commercial white logistics truck, clean branded exterior, professional delivery movers in teal uniforms gently securing wooden furniture with protective quilts, bright clean daylight --ar 16:9',
    bgGradient: 'from-indigo-950/80 to-slate-950',
  },
  {
    number: 7,
    title: 'Sequential Route Execution',
    visualDescription:
      'Dynamic montage of the truck stopping smoothly in residential apartment gates. Drivers navigate using the turn-by-turn mobile interface.',
    onScreenText: 'Predictable delivery windows. Zero guesswork.',
    voiceoverScript:
      'Predictable morning and afternoon delivery windows. Customers know exactly when to expect their furniture.',
    subtitleScript:
      'Predictable delivery windows. Customers know exactly when to expect their order.',
    aiVideoPrompt:
      'Smooth tracking shot of white delivery truck arriving at high-rise apartment complex gate, driver checking mobile navigation phone mount, modern urban Mumbai architecture --ar 16:9',
    bgGradient: 'from-blue-950/80 to-slate-950',
  },
  {
    number: 8,
    title: 'Proof of Delivery & Delighted Customer',
    visualDescription:
      'Inside a modern apartment, customer smiles approvingly as driver holds out mobile tablet for digital signature and unboxing photo verification.',
    onScreenText: 'Instant Proof of Delivery. Zero disputes.',
    voiceoverScript:
      'Digital proof of delivery with unboxing photos and customer signatures sent in real-time to the shop owner.',
    subtitleScript:
      'Digital proof of delivery: photos & signatures sent instantly to the retailer.',
    aiVideoPrompt:
      'Interior shot of bright modern apartment, happy customer signing digital signature on smartphone held by polite delivery crew, living room with newly installed couch in pristine condition --ar 16:9',
    bgGradient: 'from-emerald-950/80 to-slate-950',
  },
  {
    number: 9,
    title: 'The FurniRoute Promise',
    visualDescription:
      'Epic closing shot of the truck crossing a suspension bridge at twilight. The FurniRoute logo and tagline materialize with clean modern typography.',
    onScreenText: 'FurniRoute · Smarter furniture deliveries. One route, multiple orders.',
    voiceoverScript:
      'FurniRoute. Smarter furniture deliveries. One route, multiple orders. Start saving today.',
    subtitleScript:
      'FurniRoute: Smarter furniture deliveries. One route, multiple orders.',
    aiVideoPrompt:
      'Wide cinematic twilight drone shot of branded 14-ft delivery truck driving on iconic highway bridge, city skyline in background, subtle lens flare, typography overlay FurniRoute --ar 16:9',
    bgGradient: 'from-slate-950 to-emerald-950',
  },
];

export function StoryVideoView() {
  const [currentSceneIndex, setCurrentSceneIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [copiedPromptIndex, setCopiedPromptIndex] = useState<number | null>(null);

  const scene = STORY_SCENES[currentSceneIndex];

  useEffect(() => {
    let timer: any;
    if (isPlaying) {
      timer = setInterval(() => {
        setCurrentSceneIndex((prev) => {
          if (prev >= STORY_SCENES.length - 1) {
            setIsPlaying(false);
            return 0;
          }
          return prev + 1;
        });
      }, 5500);
    }
    return () => clearInterval(timer);
  }, [isPlaying]);

  const handleCopyPrompt = (promptText: string, index: number) => {
    navigator.clipboard.writeText(promptText);
    setCopiedPromptIndex(index);
    setTimeout(() => setCopiedPromptIndex(null), 2500);
  };

  return (
    <div className="space-y-6">
      <CustomerValueCallout
        headline="FurniRoute Story & Commercial Storyboard: Explaining the Vision in 60 Seconds"
        subtext="Investors, merchants, and operations partners need to immediately grasp why shared delivery pools make economic sense. This interactive visual commercial storyboard breaks down the narrative arc, scene descriptions, voiceover scripts, and production prompts for AI video generation (Runway Gen-3 / Sora / Midjourney)."
        metric="9 Scenes (60s)"
        badge="GTM BRAND STORY"
        variant="purple"
      />

      <div className="bg-slate-950 rounded-3xl border border-slate-800 shadow-2xl overflow-hidden">
        <div
          className={`relative aspect-[16/9] w-full bg-gradient-to-br ${scene.bgGradient} flex flex-col justify-between p-6 sm:p-10 transition-all duration-700`}
        >
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
              <span className="font-mono font-bold tracking-wider text-slate-300 uppercase">
                SCENE {scene.number} OF {STORY_SCENES.length} · COMMERCIAL STORYBOARD
              </span>
            </div>
            <span className="px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-white font-bold text-[11px] border border-white/20">
              {scene.title}
            </span>
          </div>

          <div className="text-center max-w-2xl mx-auto space-y-4 my-auto">
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-400 bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-500/30">
              Visual Direction
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-tight">
              "{scene.onScreenText}"
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl mx-auto italic">
              {scene.visualDescription}
            </p>
          </div>

          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-black/60 backdrop-blur-md border border-white/10 flex items-center gap-3">
              <Volume2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="text-xs text-left">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                  Voiceover Audio Script:
                </span>
                <span className="text-slate-200 font-medium">"{scene.voiceoverScript}"</span>
              </div>
            </div>

            <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                style={{
                  width: `${((currentSceneIndex + 1) / STORY_SCENES.length) * 100}%`,
                }}
              />
            </div>
          </div>
        </div>

        <div className="p-4 bg-slate-900 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentSceneIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentSceneIndex === 0}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white disabled:opacity-40 transition"
              title="Previous Scene"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-md transition"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{isPlaying ? 'Pause Auto-Play' : 'Play Commercial'}</span>
            </button>

            <button
              onClick={() =>
                setCurrentSceneIndex((prev) => Math.min(STORY_SCENES.length - 1, prev + 1))
              }
              disabled={currentSceneIndex === STORY_SCENES.length - 1}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white disabled:opacity-40 transition"
              title="Next Scene"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                setIsPlaying(false);
                setCurrentSceneIndex(0);
              }}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
              title="Restart"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            {STORY_SCENES.map((s, idx) => (
              <button
                key={s.number}
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentSceneIndex(idx);
                }}
                className={`w-7 h-7 rounded-lg text-xs font-bold transition ${
                  currentSceneIndex === idx
                    ? 'bg-emerald-500 text-slate-950 font-black'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {s.number}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-500" />
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Scene {scene.number} AI Generation Prompt (Runway Gen-3 / Sora / Midjourney)
              </h3>
              <p className="text-xs text-slate-500">
                Ready-to-use production prompt optimized for photorealistic cinematic rendering.
              </p>
            </div>
          </div>

          <button
            onClick={() => handleCopyPrompt(scene.aiVideoPrompt, currentSceneIndex)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition shrink-0"
          >
            {copiedPromptIndex === currentSceneIndex ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy AI Prompt</span>
              </>
            )}
          </button>
        </div>

        <div className="p-4 rounded-xl bg-slate-950 text-slate-200 font-mono text-xs leading-relaxed border border-slate-800 overflow-x-auto">
          {scene.aiVideoPrompt}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-1">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Pacing & Duration:</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">5 – 6 seconds (Cinematic 24fps)</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Color Grade / LUT:</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">Arri Alexa warm commercial tint</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Sound Design:</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">Ambient showroom murmurs + upbeat bass</span>
          </div>
        </div>
      </div>
    </div>
  );
}

