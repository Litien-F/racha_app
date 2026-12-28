import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { userFacingError } from "./userFacingError";

describe("userFacingError", () => {
  it("mantém mensagens simples de cadastro e votação", () => {
    assert.equal(
      userFacingError("Já existe um jogador com esse nome neste racha.", "Não foi possível cadastrar o jogador."),
      "Já existe um jogador com esse nome neste racha.",
    );
    assert.equal(
      userFacingError("Informe o nome do votante ou escolha voto anônimo.", "Não foi possível registrar o voto."),
      "Informe o nome do votante ou escolha voto anônimo.",
    );
  });

  it("esconde detalhes técnicos e devolve a mensagem simples", () => {
    assert.equal(
      userFacingError("Muitas tentativas. Aguarde um momento.", "Não foi possível cadastrar o jogador."),
      "Não foi possível cadastrar o jogador.",
    );
    assert.equal(
      userFacingError("Identificador inválido.", "Não foi possível registrar o voto."),
      "Não foi possível registrar o voto.",
    );
    assert.equal(userFacingError(undefined, "Não foi possível cadastrar o jogador."), "Não foi possível cadastrar o jogador.");
  });
});
