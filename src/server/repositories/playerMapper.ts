import { ObjectId } from "mongodb";
import { z } from "zod";
import {
  PLAYER_POSITIONS,
  playerPhotoUrl,
  type Player,
  type PlayerPosition,
} from "@/domain/player";

const attr = z.number().min(1).max(5);

const playerDocSchema = z.object({
  _id: z.instanceof(ObjectId),
  rachaId: z.instanceof(ObjectId),
  name: z.string().trim().min(2).max(30),
  position: z.custom<PlayerPosition>((value) => PLAYER_POSITIONS.includes(value as PlayerPosition)),
  attack: attr,
  speed: attr,
  defense: attr,
  technique: attr,
  strength: attr,
  confirmed: z.boolean(),
  photoUrl: z.string().min(1),
});

export function mapPlayerDoc(doc: unknown): Player | null {
  const parsed = playerDocSchema.safeParse(doc);
  if (!parsed.success) {
    return null;
  }

  const rachaId = parsed.data.rachaId.toHexString();
  const id = parsed.data._id.toHexString();

  return {
    id,
    rachaId,
    name: parsed.data.name,
    position: parsed.data.position,
    attributes: {
      attack: parsed.data.attack,
      speed: parsed.data.speed,
      defense: parsed.data.defense,
      technique: parsed.data.technique,
      strength: parsed.data.strength,
    },
    confirmed: parsed.data.confirmed,
    photoUrl: playerPhotoUrl(rachaId, id),
  };
}
