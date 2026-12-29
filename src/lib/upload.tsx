import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import { api } from "./api";

export type UploadJobInput = {
  file: File;
  coverBlob?: Blob | null;
  previewUrl: string;
  coverPreviewUrl?: string;
  title: string;
  description: string;
  category: string;
  mediaType: "video" | "image";
  visibility: "everyone" | "friends";
  allowComments: boolean;
  allowReuse: boolean;
  allowVisualSearch: boolean;
  highQuality?: boolean;
  audienceControl?: boolean;
  saveToDevice?: boolean;
};

export type UploadJob = {
  id: string;
  input: UploadJobInput;
  progress: number; // 0..100
  status: "uploading" | "processing" | "publishing" | "done" | "error";
  error?: string;
  createdVideo?: Record<string, unknown>;
};

type UploadContextType = {
  jobs: UploadJob[];
  /** Incremented every time an upload finishes publishing to DB. */
  completedVersion: number;
  startUpload: (input: UploadJobInput) => string;
  retryUpload: (id: string) => void;
  dismissUpload: (id: string) => void;
};

const UploadContext = createContext<UploadContextType | null>(null);

export function UploadProvider({ children }: { children: ReactNode }) {
  const [jobs, setJobs] = useState<UploadJob[]>([]);
  const [completedVersion, setCompletedVersion] = useState(0);
  const inputMapRef = useRef<Map<string, UploadJobInput>>(new Map());

  const revokeUrls = (input: UploadJobInput | undefined) => {
    if (!input) return;
    try {
      if (input.previewUrl.startsWith("blob:")) URL.revokeObjectURL(input.previewUrl);
      if (input.coverPreviewUrl?.startsWith("blob:")) URL.revokeObjectURL(input.coverPreviewUrl);
    } catch {
      // ignore
    }
  };

  const runJob = useCallback(async (id: string, input: UploadJobInput) => {
    const update = (patch: Partial<UploadJob>) => {
      setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, ...patch } : j)));
    };

    try {
      update({ status: "uploading", progress: 2, error: undefined });

      const hasCover = input.mediaType === "video" && Boolean(input.coverBlob);
      const mainShare = hasCover ? 80 : 90;

      // 1. Upload main media file with real byte progress (raw binary stream)
      const uploadedMain = await api.uploadMediaWithProgress(
        input.file,
        input.file.name,
        (pct) => {
          const scaled = Math.max(2, Math.round((pct / 100) * mainShare));
          update({
            progress: scaled,
            status: pct >= 100 ? "processing" : "uploading",
          });
        },
      );

      // 2. Upload cover thumbnail (never let a cover failure trap the post at 82%)
      let thumbnailUrl = input.mediaType === "image" ? uploadedMain.url : "";
      if (hasCover && input.coverBlob) {
        update({ status: "processing", progress: 86 });
        try {
          const uploadedCover = await api.uploadMediaWithProgress(
            input.coverBlob,
            "cover.jpg",
            (pct) => {
              const scaled = 86 + Math.round((pct / 100) * 8);
              update({ progress: Math.min(94, scaled) });
            },
          );
          thumbnailUrl = uploadedCover.url;
        } catch (coverErr) {
          console.warn("Cover upload skipped:", coverErr);
        }
      }

      // 3. Publish database post record
      update({ status: "publishing", progress: 96 });
      const created = await api.createVideo({
        title: input.title,
        description: input.description,
        videoUrl: uploadedMain.url,
        thumbnailUrl,
        category: input.category,
        mediaType: input.mediaType,
        visibility: input.visibility,
        allowComments: input.allowComments,
        allowReuse: input.allowReuse,
        allowVisualSearch: input.allowVisualSearch,
        highQuality: input.highQuality,
        audienceControl: input.audienceControl,
      });

      // 4. Optional local copy save
      if (input.saveToDevice && input.previewUrl) {
        try {
          const a = document.createElement("a");
          a.href = input.previewUrl;
          a.download = input.file.name || "tiko-video.mp4";
          a.click();
        } catch {
          // ignore
        }
      }

      update({ status: "done", progress: 100, createdVideo: created });
      setCompletedVersion((v) => v + 1);

      // Remove completed loading card shortly after so real DB post takes its place
      setTimeout(() => {
        setJobs((prev) => prev.filter((j) => j.id !== id));
        revokeUrls(inputMapRef.current.get(id));
        inputMapRef.current.delete(id);
      }, 1200);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      update({ status: "error", error: msg });
      toast.error(msg);
    }
  }, []);

  const startUpload = useCallback(
    (input: UploadJobInput): string => {
      const id = `up_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      inputMapRef.current.set(id, input);
      const job: UploadJob = {
        id,
        input,
        progress: 0,
        status: "uploading",
      };
      setJobs((prev) => [job, ...prev]);
      void runJob(id, input);
      return id;
    },
    [runJob],
  );

  const retryUpload = useCallback(
    (id: string) => {
      const input = inputMapRef.current.get(id);
      if (!input) return;
      void runJob(id, input);
    },
    [runJob],
  );

  const dismissUpload = useCallback((id: string) => {
    setJobs((prev) => prev.filter((j) => j.id !== id));
    revokeUrls(inputMapRef.current.get(id));
    inputMapRef.current.delete(id);
  }, []);

  const value = useMemo<UploadContextType>(
    () => ({ jobs, completedVersion, startUpload, retryUpload, dismissUpload }),
    [jobs, completedVersion, startUpload, retryUpload, dismissUpload],
  );

  return <UploadContext.Provider value={value}>{children}</UploadContext.Provider>;
}

export function useUpload(): UploadContextType {
  const ctx = useContext(UploadContext);
  if (!ctx) throw new Error("useUpload must be used inside UploadProvider");
  return ctx;
}
