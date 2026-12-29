import { ObjectId } from "mongodb";
import { z } from "zod";
import {
  DEFAULT_PHOTO_X,
  DEFAULT_PHOTO_Y,
  PLAYER_POSITIONS,
  clampPhotoFocus,
  playerPhotoUrl,
  type Player,
  type PlayerPosition,
  type PlayerVoteAverage,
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
  photoUrl: z.string().min(1).nullable().optional(),
  photoX: z.number().min(0).max(100).optional(),
  photoY: z.number().min(0).max(100).optional(),
});

export function mapPlayerDoc(
  doc: unknown,
  voteAverage: PlayerVoteAverage | null = null,
  hasPhoto = false,
): Player | null {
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
    photoUrl: hasPhoto ? playerPhotoUrl(rachaId, id) : null,
    photoX: clampPhotoFocus(parsed.data.photoX ?? DEFAULT_PHOTO_X),
    photoY: clampPhotoFocus(parsed.data.photoY ?? DEFAULT_PHOTO_Y),
    voteAverage,
  };
}
