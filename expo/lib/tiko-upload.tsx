import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

import { tikoApi } from "./tiko-api";

export type UploadJob = {
  id: string;
  uri: string;
  mimeType: string;
  mediaType: "video" | "image";
  caption: string;
  category: string;
  progress: number;
  status: "uploading" | "publishing" | "done" | "error";
  error?: string;
};

type UploadCtx = {
  jobs: UploadJob[];
  completedVersion: number;
  startUpload: (input: {
    uri: string;
    mimeType: string;
    mediaType: "video" | "image";
    caption: string;
    category: string;
    visibility?: "everyone" | "friends";
    allowComments?: boolean;
    highQuality?: boolean;
    allowReuse?: boolean;
    allowVisualSearch?: boolean;
    allowDownloads?: boolean;
    audienceControl?: boolean;
    targetedCountries?: string[];
  }) => void;
  dismissJob: (id: string) => void;
};

const Ctx = createContext<UploadCtx | null>(null);

export function TikoUploadProvider({ children }: { children: ReactNode }) {
  const [jobs, setJobs] = useState<UploadJob[]>([]);
  const [completedVersion, setCompletedVersion] = useState(0);

  const startUpload = useCallback(
    (input: {
      uri: string;
      mimeType: string;
      mediaType: "video" | "image";
      caption: string;
      category: string;
      visibility?: "everyone" | "friends";
      allowComments?: boolean;
      highQuality?: boolean;
      allowReuse?: boolean;
      allowVisualSearch?: boolean;
      allowDownloads?: boolean;
      audienceControl?: boolean;
      targetedCountries?: string[];
    }) => {
      const id = `up_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setJobs((prev) => [
        {
          id,
          uri: input.uri,
          mimeType: input.mimeType,
          mediaType: input.mediaType,
          caption: input.caption,
          category: input.category,
          progress: 1,
          status: "uploading",
        },
        ...prev,
      ]);

      const patch = (p: Partial<UploadJob>) =>
        setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, ...p } : j)));

      void (async () => {
        try {
          const uploaded = await tikoApi.uploadLocalMedia(
            input.uri,
            input.mimeType,
            (pct) => patch({ progress: Math.min(95, pct) }),
          );
          patch({ status: "publishing", progress: 97 });
          await tikoApi.createVideo({
            title: input.caption.trim(),
            description: input.caption.trim(),
            videoUrl: uploaded.url,
            thumbnailUrl: input.mediaType === "image" ? uploaded.url : "",
            category: input.category,
            mediaType: input.mediaType,
            visibility: input.visibility ?? "everyone",
            allowComments: input.allowComments !== false,
            highQuality: input.highQuality !== false,
            allowReuse: input.allowReuse !== false,
            allowVisualSearch: input.allowVisualSearch !== false,
            allowDownloads: input.allowDownloads !== false,
            audienceControl: Boolean(input.audienceControl),
            targetedCountries: input.targetedCountries ?? [],
          });
          patch({ status: "done", progress: 100 });
          setCompletedVersion((v) => v + 1);
          setTimeout(() => {
            setJobs((prev) => prev.filter((j) => j.id !== id));
          }, 1200);
        } catch (err) {
          patch({
            status: "error",
            error: err instanceof Error ? err.message : "Upload failed",
          });
        }
      })();
    },
    [],
  );

  const dismissJob = useCallback((id: string) => {
    setJobs((prev) => prev.filter((j) => j.id !== id));
  }, []);

  return (
    <Ctx.Provider value={{ jobs, completedVersion, startUpload, dismissJob }}>
      {children}
    </Ctx.Provider>
  );
}

export function useTikoUpload() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useTikoUpload must be used inside TikoUploadProvider");
  return ctx;
}
