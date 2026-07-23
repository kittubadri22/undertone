import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Image as ImageIcon, AudioLines, ShieldCheck, Zap, Eye } from "lucide-react";
import { StegoPanel } from "@/components/StegoPanel";
import { encodeImage, decodeImage } from "@/lib/stego-image";
import { encodeAudio, decodeAudio } from "@/lib/stego-audio";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Undertone — Image & Audio Steganography Toolkit" },
      {
        name: "description",
        content:
          "Hide secret messages inside images and WAV audio files, or extract concealed text from stego files. All processing runs privately in your browser.",
      },
      { property: "og:title", content: "Undertone — Image & Audio Steganography Toolkit" },
      {
        property: "og:description",
        content:
          "Hide secret messages inside images and WAV audio files, or extract concealed text from stego files. All processing runs privately in your browser.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  const [tab, setTab] = useState<"image" | "audio">("image");

  return (
    <div className="min-h-screen bg-hero relative overflow-hidden">
      <div className="absolute inset-0 bg-grid pointer-events-none" />

      {/* Nav */}
      <header className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 py-5 sm:py-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="h-8 w-8 shrink-0 rounded-md bg-primary/20 border border-primary/60 grid place-items-center glow-primary">
            <Eye className="h-4 w-4 text-primary" />
          </div>
          <span className="font-mono uppercase tracking-widest text-xs sm:text-sm truncate">
            Under<span className="text-primary">tone</span>
          </span>
        </div>
        <a
          href="#toolkit"
          className="text-[10px] sm:text-xs font-mono uppercase tracking-widest text-muted-foreground hover:text-foreground shrink-0"
        >
          Launch <span className="hidden sm:inline">toolkit</span> ↓
        </a>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 pt-8 sm:pt-12 pb-16 sm:pb-20 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/50 px-3 py-1 text-[10px] sm:text-xs font-mono uppercase tracking-widest text-muted-foreground">
          <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
          100% in-browser · no upload
        </div>
        <h1 className="mt-6 text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight leading-[1.05]">
          Hide messages{" "}
          <span className="text-gradient">where no one thinks to look</span>
        </h1>
        <p className="mt-5 sm:mt-6 max-w-2xl mx-auto text-base sm:text-lg text-muted-foreground">
          Undertone embeds secret text into the raw bits of images and audio
          files. Share the file — the message rides silently inside.
        </p>

        <div className="mt-8 sm:mt-10 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 max-w-3xl mx-auto">
          <Feature
            icon={<ShieldCheck className="h-4 w-4" />}
            title="Fully private"
            desc="Files never leave your device."
          />
          <Feature
            icon={<Zap className="h-4 w-4" />}
            title="Instant"
            desc="Encode & decode in milliseconds."
          />
          <Feature
            icon={<Eye className="h-4 w-4" />}
            title="Undetectable"
            desc="LSB tricks invisible to the eye and ear."
          />
        </div>
      </section>

      {/* Toolkit */}
      <section id="toolkit" className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6 pb-20 sm:pb-24">
        <div className="mb-6 flex items-center justify-center gap-2">
          <TabBtn active={tab === "image"} onClick={() => setTab("image")}>
            <ImageIcon className="h-4 w-4" /> Image
          </TabBtn>
          <TabBtn active={tab === "audio"} onClick={() => setTab("audio")}>
            <AudioLines className="h-4 w-4" /> Audio
          </TabBtn>
        </div>

        {tab === "image" ? (
          <StegoPanel
            kind="image"
            accept="image/png,image/bmp,image/jpeg"
            encode={encodeImage}
            decode={decodeImage}
            outputName="stego.png"
            outputMime="image/png"
            hint="PNG or BMP recommended · output is always PNG (lossless)"
          />
        ) : (
          <StegoPanel
            kind="audio"
            accept="audio/wav,.wav"
            encode={encodeAudio}
            decode={decodeAudio}
            outputName="stego.wav"
            outputMime="audio/wav"
            hint="Uncompressed .wav files only"
          />
        )}
      </section>

      <footer className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 py-6 sm:py-8 text-center text-[10px] sm:text-xs font-mono uppercase tracking-widest text-muted-foreground border-t border-border">
        Undertone · steganography demo · handle sensitive data at your own risk
      </footer>
    </div>
  );
}

function Feature({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card/40 backdrop-blur-sm p-4 text-left">
      <div className="inline-flex items-center gap-2 text-primary text-sm font-mono uppercase tracking-widest">
        {icon} {title}
      </div>
      <p className="mt-1.5 text-sm text-muted-foreground">{desc}</p>
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 px-5 py-2 rounded-lg border font-mono uppercase text-xs tracking-widest transition-all ${
        active
          ? "border-primary/70 bg-primary/10 text-foreground glow-primary"
          : "border-border bg-card/40 text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}
