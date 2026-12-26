import { ObjectId } from "mongodb";
import { AppError } from "@/server/http/errors";

const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/;

export function parseObjectId(value: string, label = "Identificador"): ObjectId {
  if (!OBJECT_ID_PATTERN.test(value) || !ObjectId.isValid(value)) {
    throw new AppError(`${label} inválido.`, 400);
  }

  return new ObjectId(value);
}
