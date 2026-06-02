"use client";

import { useRef, useState } from "react";
import { API_BASE, authHeaders } from "@/lib/api";
import { HiPhoto, HiLink } from "react-icons/hi2";

type ImageUploadProps = {
  value: string;
  onChange: (url: string) => void;
};

export default function ImageUpload({ value, onChange }: ImageUploadProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"upload" | "url">("upload");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleFile(file: File) {
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file (JPEG, PNG, WebP, GIF).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be under 5 MB.");
      return;
    }

    setError("");
    setUploading(true);

    try {
      const dataUrl = await readFileAsDataUrl(file);
      const res = await fetch(`${API_BASE}/api/upload/image`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ image: dataUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      onChange(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setMode("upload")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
            mode === "upload"
              ? "bg-[var(--accent)] text-white"
              : "btn-ghost"
          }`}
        >
          <HiPhoto className="w-4 h-4" />
          Upload file
        </button>
        <button
          type="button"
          onClick={() => setMode("url")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
            mode === "url"
              ? "bg-[var(--accent)] text-white"
              : "btn-ghost"
          }`}
        >
          <HiLink className="w-4 h-4" />
          Image URL
        </button>
      </div>

      {mode === "upload" ? (
        <div
          className="border-2 border-dashed border-[var(--border-strong)] rounded-xl p-6 text-center hover:border-[var(--accent)]/50 transition cursor-pointer"
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files?.[0];
            if (file) handleFile(file);
          }}
        >
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
          <HiPhoto className="w-10 h-10 mx-auto text-[var(--text-muted)] mb-2" />
          <p className="text-sm text-[var(--text-secondary)]">
            {uploading ? "Uploading…" : "Click or drag an image here"}
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-1">JPEG, PNG, WebP, GIF · max 5 MB</p>
        </div>
      ) : (
        <input
          type="url"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://example.com/photo.jpg"
          className="input-field"
        />
      )}

      {error && <p className="text-red-400 text-sm">{error}</p>}

      {value && (
        <div className="relative rounded-xl overflow-hidden border border-[var(--border)] aspect-video max-h-48">
          <img src={value} alt="Preview" className="w-full h-full object-cover" />
          <button
            type="button"
            onClick={() => onChange("")}
            className="absolute top-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded-lg cursor-pointer"
          >
            Remove
          </button>
        </div>
      )}
    </div>
  );
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}
