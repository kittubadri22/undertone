import { useRef, useState } from "react";
import { Download, FileUp, Lock, Unlock, Loader2, Copy, Check } from "lucide-react";

type Mode = "encode" | "decode";

interface Props {
  kind: "image" | "audio";
  accept: string;
  encode: (file: File, message: string) => Promise<Blob>;
  decode: (file: File) => Promise<string>;
  outputName: string;
  outputMime: string;
  hint: string;
}

export function StegoPanel({
  kind,
  accept,
  encode,
  decode,
  outputName,
  outputMime,
  hint,
}: Props) {
  const [mode, setMode] = useState<Mode>("encode");
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [decoded, setDecoded] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setError(null);
    setOutputUrl(null);
    setDecoded(null);
  };

  const onFile = (f: File | null) => {
    setFile(f);
    reset();
  };

  const run = async () => {
    if (!file) {
      setError("Choose a file first.");
      return;
    }
    reset();
    setBusy(true);
    try {
      if (mode === "encode") {
        if (!message.trim()) throw new Error("Type a message to hide.");
        const blob = await encode(file, message);
        setOutputUrl(URL.createObjectURL(blob));
      } else {
        setDecoded(await decode(file));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const copyDecoded = async () => {
    if (!decoded) return;
    await navigator.clipboard.writeText(decoded);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="rounded-2xl border border-border bg-card/60 backdrop-blur-sm p-4 sm:p-6 md:p-8">
      {/* Tabs */}
      <div className="inline-flex rounded-lg border border-border bg-background/50 p-1 mb-6">
        {(["encode", "decode"] as Mode[]).map((m) => (
          <button
            key={m}
            onClick={() => {
              setMode(m);
              reset();
            }}
            className={`px-4 py-1.5 rounded-md text-sm font-medium font-mono uppercase tracking-wider transition-all ${
              mode === m
                ? "bg-primary text-primary-foreground glow-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {m === "encode" ? (
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5" /> Hide
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <Unlock className="h-3.5 w-3.5" /> Reveal
              </span>
            )}
          </button>
        ))}
      </div>

      {/* File input */}
      <label
        htmlFor={`${kind}-file`}
        className="block cursor-pointer rounded-xl border-2 border-dashed border-border hover:border-primary/60 transition-colors p-6 text-center bg-background/40"
      >
        <input
          ref={inputRef}
          id={`${kind}-file`}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => onFile(e.target.files?.[0] ?? null)}
        />
        <FileUp className="mx-auto h-6 w-6 text-primary" />
        <div className="mt-2 text-sm">
          {file ? (
            <span className="font-mono text-foreground">{file.name}</span>
          ) : (
            <span className="text-muted-foreground">
              Click to upload {kind === "image" ? "an image" : "a WAV file"}
            </span>
          )}
        </div>
        <div className="mt-1 text-xs text-muted-foreground">{hint}</div>
      </label>

      {/* Message input */}
      {mode === "encode" && (
        <div className="mt-5">
          <label className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
            Secret message
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            placeholder="Type the text you want to hide…"
            className="mt-2 w-full rounded-lg border border-border bg-input/60 px-3 py-2 text-sm font-mono outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 resize-none"
          />
          <div className="mt-1 text-xs text-muted-foreground text-right">
            {message.length} chars
          </div>
        </div>
      )}

      {/* Action */}
      <button
        onClick={run}
        disabled={busy}
        className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground font-medium font-mono uppercase tracking-widest text-sm px-4 py-3 hover:brightness-110 disabled:opacity-60 disabled:cursor-not-allowed transition-all glow-primary"
      >
        {busy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Working…
          </>
        ) : mode === "encode" ? (
          "Encrypt & Embed"
        ) : (
          "Extract Message"
        )}
      </button>

      {error && (
        <div className="mt-4 rounded-lg border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive-foreground">
          {error}
        </div>
      )}

      {/* Encode output */}
      {outputUrl && (
        <div className="mt-6 rounded-xl border border-primary/40 bg-primary/5 p-4">
          <div className="text-xs font-mono uppercase tracking-widest text-primary mb-3">
            ✓ Payload embedded
          </div>
          {kind === "image" ? (
            <img
              src={outputUrl}
              alt="Stego output"
              className="max-h-64 rounded-md border border-border mx-auto"
            />
          ) : (
            <audio controls src={outputUrl} className="w-full" />
          )}
          <a
            href={outputUrl}
            download={outputName}
            type={outputMime}
            className="mt-3 inline-flex items-center gap-2 rounded-lg border border-primary/60 bg-background/60 px-3 py-2 text-sm font-mono hover:bg-primary/10 transition"
          >
            <Download className="h-4 w-4" /> Download {outputName}
          </a>
        </div>
      )}

      {/* Decode output */}
      {decoded !== null && (
        <div className="mt-6 rounded-xl border border-accent/50 bg-accent/5 p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-xs font-mono uppercase tracking-widest text-accent">
              ✓ Hidden message revealed
            </div>
            <button
              onClick={copyDecoded}
              className="inline-flex items-center gap-1 text-xs font-mono text-muted-foreground hover:text-foreground"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" /> copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> copy
                </>
              )}
            </button>
          </div>
          <pre className="whitespace-pre-wrap break-words font-mono text-sm text-foreground bg-background/60 rounded-md p-3 border border-border max-h-64 overflow-auto">
            {decoded || "(empty)"}
          </pre>
        </div>
      )}
    </div>
  );
}
