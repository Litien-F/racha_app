import { z } from "zod";
import { PLAYER_POSITIONS } from "@/domain/player";

const attrSchema = z.coerce
  .number()
  .min(1, "As valências vão de 1 a 5.")
  .max(5, "As valências vão de 1 a 5.")
  .refine((value) => Number.isInteger(value * 2), "As valências usam passo de 0,5.");

const voteAttrSchema = z.coerce
  .number()
  .int("O voto usa notas inteiras de 1 a 5.")
  .min(1, "O voto vai de 1 a 5.")
  .max(5, "O voto vai de 1 a 5.");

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

export const createVoteSchema = z
  .object({
    anonymous: z.boolean(),
    voterName: z.string().trim().max(30, "O nome deve ter no máximo 30 caracteres.").optional().nullable(),
    attack: voteAttrSchema,
    speed: voteAttrSchema,
    defense: voteAttrSchema,
    technique: voteAttrSchema,
    strength: voteAttrSchema,
  })
  .superRefine((value, ctx) => {
    if (value.anonymous) return;
    const name = value.voterName?.trim() ?? "";
    if (name.length < 2) {
      ctx.addIssue({
        code: "custom",
        path: ["voterName"],
        message: "Informe o nome do votante ou escolha voto anônimo.",
      });
    }
  });

export type CreatePlayerInput = z.infer<typeof createPlayerSchema>;
export type CreateVoteInput = z.infer<typeof createVoteSchema>;
