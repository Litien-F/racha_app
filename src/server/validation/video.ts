import { z } from "zod";
import { isVideoDate } from "@/domain/video";

export const createVideoSchema = z.object({
  title: z.string().trim().min(2, "Informe um título.").max(60, "O título deve ter no máximo 60 caracteres."),
  url: z
    .string()
    .trim()
    .url("Use um link que comece com https://")
    .refine((value) => {
      try {
        return new URL(value).protocol === "https:";
      } catch {
        return false;
      }
    }, "Use um link que comece com https://"),
  recordedAt: z
    .string()
    .trim()
    .refine((value) => isVideoDate(value), "Informe a data do vídeo."),
});

export type CreateVideoInput = z.infer<typeof createVideoSchema>;
