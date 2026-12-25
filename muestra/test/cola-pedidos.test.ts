import { describe, expect, it } from "vitest";
import { ApiError, createOutbox } from "../src/cola-pedidos.js";

type Input = { destino: string };
type Order = { number: number; destino: string };

const memory = () => {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
};

/** Servidor de mentira con la misma regla que el real: una llave repetida devuelve el pedido ya guardado. */
const fakeServer = () => {
  const saved = new Map<string, Order>();
  const server = {
    saved,
    /** "sin-senal": el pedido no llega. "respuesta-perdida": llega y se guarda, pero el celular no se entera. */
    network: "ok" as "ok" | "sin-senal" | "respuesta-perdida",
    post: async (body: Input & { clientId: string }): Promise<Order> => {
      if (server.network === "sin-senal") throw new ApiError(0, "Sin conexión");
      if (body.destino === "agotado") throw new ApiError(409, "Se acabó: Lomo saltado");
      const order = saved.get(body.clientId) ?? { number: saved.size + 1, destino: body.destino };
      saved.set(body.clientId, order);
      if (server.network === "respuesta-perdida") throw new ApiError(0, "Sin conexión");
      return order;
    },
  };
  return server;
};

describe("cola de pedidos del celular", () => {
  it("con señal, envía al momento y no deja nada en cola", async () => {
    const server = fakeServer();
    const outbox = createOutbox<Input, Order>({ storage: memory(), post: server.post });
    expect(await outbox.submit({ destino: "Mesa 1" })).toEqual({
      status: "enviado",
      order: { number: 1, destino: "Mesa 1" },
    });
    expect(outbox.pending()).toHaveLength(0);
  });

  it("sin señal, guarda los pedidos y los envía en orden cuando vuelve", async () => {
    const server = fakeServer();
    const outbox = createOutbox<Input, Order>({ storage: memory(), post: server.post });
    server.network = "sin-senal";
    expect((await outbox.submit({ destino: "Mesa 1" })).status).toBe("en_cola");
    expect((await outbox.submit({ destino: "Mesa 2" })).status).toBe("en_cola");
    expect(server.saved.size).toBe(0);

    server.network = "ok";
    await outbox.flush();
    expect(outbox.pending()).toHaveLength(0);
    expect([...server.saved.values()].map((o) => o.destino)).toEqual(["Mesa 1", "Mesa 2"]);
  });

  it("si se pierde la respuesta, el reintento no duplica el pedido", async () => {
    const server = fakeServer();
    const outbox = createOutbox<Input, Order>({ storage: memory(), post: server.post });
    server.network = "respuesta-perdida";
    expect((await outbox.submit({ destino: "Mesa 1" })).status).toBe("en_cola");
    expect(server.saved.size).toBe(1);

    server.network = "ok";
    await Promise.all([outbox.flush(), outbox.flush()]);
    expect(server.saved.size).toBe(1);
    expect(outbox.pending()).toHaveLength(0);
  });

  it("si la app se cierra a mitad de un envío, al abrirla el pedido sigue ahí", async () => {
    const server = fakeServer();
    const storage = memory();
    const beforeClosing = createOutbox<Input, Order>({ storage, post: () => new Promise(() => {}) });
    void beforeClosing.submit({ destino: "Mesa 1" });

    const reopened = createOutbox<Input, Order>({ storage, post: server.post });
    expect(reopened.pending()).toMatchObject([{ state: "en_cola", attempts: 1 }]);
    await reopened.flush();
    expect(server.saved.size).toBe(1);
  });

  it("un rechazo en el momento se avisa; uno que estaba en cola queda marcado y no traba a los demás", async () => {
    const server = fakeServer();
    const outbox = createOutbox<Input, Order>({ storage: memory(), post: server.post });
    await expect(outbox.submit({ destino: "agotado" })).rejects.toThrow("Se acabó");
    expect(outbox.pending()).toHaveLength(0);

    server.network = "sin-senal";
    await outbox.submit({ destino: "agotado" });
    await outbox.submit({ destino: "Mesa 2" });
    server.network = "ok";
    await outbox.flush();
    expect(outbox.pending()).toMatchObject([{ state: "rechazado", error: "Se acabó: Lomo saltado" }]);
    expect([...server.saved.values()].map((o) => o.destino)).toEqual(["Mesa 2"]);
  });
});
