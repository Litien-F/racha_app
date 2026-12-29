import { z } from "zod";
import { parseInitialPlayerAttr, PLAYER_POSITIONS } from "@/domain/player";
import { parseVoteAttr } from "@/domain/vote";

const attrSchema = z.unknown().transform((value, ctx) => {
  const parsed = parseInitialPlayerAttr(value);
  if (parsed === null) {
    ctx.addIssue({
      code: "custom",
      message: "Confira as notas do jogador.",
    });
    return z.NEVER;
  }
  return parsed;
});

const voteAttrSchema = z.unknown().transform((value, ctx) => {
  const parsed = parseVoteAttr(value);
  if (parsed === null) {
    ctx.addIssue({
      code: "custom",
      message: "As notas do voto vão de 1 a 5, só em números inteiros.",
    });
    return z.NEVER;
  }
  return parsed;
});

const photoFocusSchema = z.coerce.number().min(0).max(100);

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
  photoX: photoFocusSchema.optional(),
  photoY: photoFocusSchema.optional(),
});

export const updatePresenceSchema = z.object({
  confirmed: z.boolean(),
});

export const updatePhotoFocusSchema = z.object({
  photoX: photoFocusSchema,
  photoY: photoFocusSchema,
});

export const updatePlayerProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Informe o nome do jogador.")
    .max(30, "O nome deve ter no máximo 30 caracteres."),
  position: z.enum(PLAYER_POSITIONS, { message: "Posição inválida." }),
});

export const createVoteSchema = z.object({
  voterPlayerId: z
    .string({ error: "Selecione o seu nome na lista de jogadores." })
    .trim()
    .regex(/^[a-fA-F0-9]{24}$/, "Selecione o seu nome na lista de jogadores."),
  attack: voteAttrSchema,
  speed: voteAttrSchema,
  defense: voteAttrSchema,
  technique: voteAttrSchema,
  strength: voteAttrSchema,
});

export type CreatePlayerInput = z.infer<typeof createPlayerSchema>;
export type CreateVoteInput = z.infer<typeof createVoteSchema>;
export type UpdatePlayerProfileInput = z.infer<typeof updatePlayerProfileSchema>;
