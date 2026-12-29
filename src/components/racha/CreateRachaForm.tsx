"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { RACHA_FORMATS } from "@/domain/racha";
import styles from "./SelectRachaPanel.module.css";
import formStyles from "./CreateRachaForm.module.css";

export function CreateRachaForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [format, setFormat] = useState<(typeof RACHA_FORMATS)[number]>(7);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 3) {
      setError("Informe um nome com ao menos 3 caracteres.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const response = await fetch("/api/rachas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed, format }),
      });
      const data = (await response.json()) as { racha?: { id: string }; error?: string };
      if (!response.ok || !data.racha) {
        setError(data.error || "Não foi possível criar o racha.");
        return;
      }
      router.push(`/rachas/${data.racha.id}`);
      router.refresh();
    } catch {
      setError("Não foi possível criar o racha.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className={styles.center}>
      <form className={styles.panel} onSubmit={onSubmit} noValidate>
        <div>
          <p className={styles.brand}>Nosso Racha</p>
          <h1>Criar racha</h1>
          <p className={styles.muted}>Defina o nome e o formato. O formato é a quantidade de jogadores na linha, sem contar o goleiro.</p>
        </div>
        <div>
          <label className={formStyles.label} htmlFor="rn">
            Nome do racha
          </label>
          <input
            className={formStyles.input}
            id="rn"
            maxLength={40}
            autoComplete="off"
            placeholder="Ex: Pelada de Quarta - Society"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <div className={styles.error} role="alert">
            {error}
          </div>
        </div>
        <fieldset className={formStyles.fieldset}>
          <legend className={styles.muted}>Formato do jogo</legend>
          <div className={formStyles.formats}>
            {RACHA_FORMATS.map((value) => (
              <label key={value} className={formStyles.format}>
                <input type="radio" name="fmt" value={value} checked={format === value} onChange={() => setFormat(value)} />
                <span>
                  {value}x{value}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className={formStyles.row}>
          <Link href="/" className={formStyles.back}>
            Voltar
          </Link>
          <button className={styles.primary} type="submit" disabled={saving}>
            {saving ? "Criando..." : "Criar e entrar"}
          </button>
        </div>
      </form>
    </main>
  );
}
