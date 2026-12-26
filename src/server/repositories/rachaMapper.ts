import { ObjectId } from "mongodb";
import { z } from "zod";
import { RACHA_FORMATS, type Racha, type RachaFormat } from "@/domain/racha";

const rachaDocSchema = z.object({
  _id: z.instanceof(ObjectId),
  name: z.string().trim().min(1).max(40),
  format: z.custom<RachaFormat>((value) => RACHA_FORMATS.includes(value as RachaFormat)),
});

export function mapRachaDoc(doc: unknown): Racha | null {
  const parsed = rachaDocSchema.safeParse(doc);
  if (!parsed.success) {
    return null;
  }

  return {
    id: parsed.data._id.toHexString(),
    name: parsed.data.name,
    format: parsed.data.format,
  };
}
