import { z } from "zod";
import { RACHA_FORMATS } from "@/domain/racha";

export const createRachaSchema = z.object({
  name: z.string().trim().min(3, "Informe um nome com ao menos 3 caracteres.").max(40, "O nome deve ter no máximo 40 caracteres."),
  format: z.coerce
    .number()
    .refine((value): value is (typeof RACHA_FORMATS)[number] => RACHA_FORMATS.includes(value as (typeof RACHA_FORMATS)[number]), "Formato inválido."),
});
