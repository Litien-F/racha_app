import { AppBanner } from "@/components/layout/AppBanner";
import { SelectRachaPanel } from "@/components/racha/SelectRachaPanel";
import type { Racha } from "@/domain/racha";
import { AppError } from "@/server/http/errors";
import { listRachas } from "@/server/repositories/rachaRepository";

export const dynamic = "force-dynamic";

async function loadRachas(): Promise<{ rachas: Racha[]; error?: string }> {
  try {
    return { rachas: await listRachas() };
  } catch (error) {
    const message = error instanceof AppError ? error.message : "Não foi possível carregar os rachas.";
    return { rachas: [], error: message };
  }
}

export default async function SelectRachaPage() {
  const { rachas, error } = await loadRachas();

  return (
    <>
      <AppBanner />
      <SelectRachaPanel rachas={rachas} error={error} />
    </>
  );
}
