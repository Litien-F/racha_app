import { z } from "zod";
import { PLAYER_POSITIONS } from "@/domain/player";

const attrSchema = z.coerce
  .number()
  .min(1, "As valências vão de 1 a 5.")
  .max(5, "As valências vão de 1 a 5.")
  .refine((value) => Number.isInteger(value * 2), "As valências usam passo de 0,5.");

export const createPlayerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Informe o nome do jogador.")
    .max(30, "O nome deve ter no máximo 30 caracteres."),
  position: z.enum(PLAYER_POSITIONS, { message: "Posição inválida." }),
  attack: attrSchema,
  speed: attrSchema,
  defense: attrSchema,
  technique: attrSchema,
  strength: attrSchema,
});

export const updatePresenceSchema = z.object({
  confirmed: z.boolean(),
});

export type CreatePlayerInput = z.infer<typeof createPlayerSchema>;
