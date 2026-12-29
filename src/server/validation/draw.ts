import { z } from "zod";

const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/, "Jogador inválido.");

export const createTeamDrawSchema = z.object({
  excludedIds: z.array(objectId).max(200).optional().default([]),
});

export type CreateTeamDrawInput = z.infer<typeof createTeamDrawSchema>;
