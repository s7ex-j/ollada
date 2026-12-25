/**
 * Cola de pedidos del celular.
 *
 * Cada pedido recibe una llave (clientId) al momento de armarlo y se guarda aquí antes de enviarse.
 * Si no hay señal, queda en la cola y se reenvía solo. Como la llave viaja con cada intento,
 * el servidor reconoce los reenvíos y nunca crea el mismo pedido dos veces.
 *
 * En la app, `storage` es localStorage y `post` es la llamada a la API. Aquí se reciben como
 * parámetros para poder probar cortes de señal sin navegador ni servidor.
 */

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export type QueuedOrder<Input> = {
  clientId: string;
  input: Input;
  queuedAt: string;
  attempts: number;
  /** "rechazado": el servidor no lo aceptó (se acabó un plato, etc.). Hay que corregirlo o descartarlo. */
  state: "en_cola" | "enviando" | "rechazado";
  error?: string;
};

export type SubmitResult<Order> = { status: "enviado"; order: Order } | { status: "en_cola" };

type Options<Input, Order> = {
  storage: Pick<Storage, "getItem" | "setItem">;
  post: (body: Input & { clientId: string }) => Promise<Order>;
  onChange?: (queue: readonly QueuedOrder<Input>[]) => void;
};

const STORAGE_KEY = "cola-pedidos";

/** Sin conexión o el servidor no respondió: vale la pena reintentar. */
const isRetryable = (e: unknown) => !(e instanceof ApiError) || e.status === 0 || e.status >= 500 || e.status === 429;

export const createOutbox = <Input extends object, Order>({ storage, post, onChange }: Options<Input, Order>) => {
  type Item = QueuedOrder<Input>;

  const load = (): Item[] => {
    try {
      const raw = storage.getItem(STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as Item[]) : [];
      // Si la app se cerró a mitad de un envío, ese pedido vuelve a la cola: la llave evita duplicarlo.
      return parsed.map((q) => (q.state === "enviando" ? { ...q, state: "en_cola" } : q));
    } catch {
      return [];
    }
  };

  let queue = load();
  let flushing: Promise<void> | null = null;

  const save = (next: Item[]) => {
    queue = next;
    storage.setItem(STORAGE_KEY, JSON.stringify(next));
    onChange?.(queue);
  };
  const update = (clientId: string, patch: Partial<Item>) =>
    save(queue.map((q) => (q.clientId === clientId ? { ...q, ...patch } : q)));
  const remove = (clientId: string) => save(queue.filter((q) => q.clientId !== clientId));

  const send = async (item: Item): Promise<Order> => {
    update(item.clientId, { state: "enviando", attempts: item.attempts + 1 });
    try {
      const order = await post({ ...item.input, clientId: item.clientId });
      remove(item.clientId);
      return order;
    } catch (e) {
      if (isRetryable(e)) update(item.clientId, { state: "en_cola", error: undefined });
      else update(item.clientId, { state: "rechazado", error: e instanceof Error ? e.message : "No se pudo guardar" });
      throw e;
    }
  };

  const flush = (): Promise<void> => {
    flushing ??= (async () => {
      for (const item of queue.filter((q) => q.state === "en_cola")) {
        try {
          await send(item);
        } catch (e) {
          if (isRetryable(e)) break; // Sigue sin señal: se intenta más tarde.
        }
      }
    })().finally(() => {
      flushing = null;
    });
    return flushing;
  };

  return {
    pending: (): readonly Item[] => queue,

    /** Guarda el pedido en la cola y trata de enviarlo de inmediato. */
    async submit(input: Input): Promise<SubmitResult<Order>> {
      const item: Item = {
        clientId: crypto.randomUUID(),
        input,
        queuedAt: new Date().toISOString(),
        attempts: 0,
        state: "en_cola",
      };
      save([...queue, item]);
      try {
        return { status: "enviado", order: await send(item) };
      } catch (e) {
        if (isRetryable(e)) return { status: "en_cola" };
        // El servidor lo rechazó en el momento: se avisa al mozo y no queda en la cola.
        remove(item.clientId);
        throw e;
      }
    },

    /** Reenvía en orden todo lo que está en cola. Nunca corre dos veces a la vez. */
    flush,

    discard: remove,
  };
};
