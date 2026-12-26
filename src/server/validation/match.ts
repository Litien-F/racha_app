import { z } from "zod";

export const createMatchSchema = z.object({
  playedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data da partida.")
    .refine((value) => !Number.isNaN(Date.parse(`${value}T12:00:00`)), "Data inválida."),
  goals: z
    .array(
      z.object({
        playerId: z.string().regex(/^[a-fA-F0-9]{24}$/, "Jogador inválido."),
        goals: z.coerce.number().int().min(0).max(20),
      }),
    )
    .min(1, "Informe os gols da partida."),
});

export type CreateMatchInput = z.infer<typeof createMatchSchema>;
