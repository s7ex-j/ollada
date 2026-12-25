import { describe, expect, it } from "vitest";
import { canTransition, nextStatus } from "../src/estados.js";

describe("estados de pedido", () => {
  it("el reparto pasa por 'en camino'", () => {
    expect(nextStatus("listo", "reparto")).toBe("en_camino");
    expect(nextStatus("listo", "mesa")).toBe("entregado");
  });

  it("permite retroceder un paso y cancelar, pero no revivir un cancelado", () => {
    expect(canTransition("preparando", "pendiente", "mesa")).toBe(true);
    expect(canTransition("pendiente", "listo", "mesa")).toBe(false);
    expect(canTransition("listo", "cancelado", "reparto")).toBe(true);
    expect(canTransition("cancelado", "pendiente", "reparto")).toBe(false);
    expect(canTransition("entregado", "cancelado", "reparto")).toBe(false);
  });
});
