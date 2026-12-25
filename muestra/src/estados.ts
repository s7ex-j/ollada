export const ORDER_STATUSES = ["pendiente", "preparando", "listo", "en_camino", "entregado", "cancelado"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/**
 * Botón que lleva un pedido a cada estado. Es el mismo verbo en el tablero, la cocina y el reparto,
 * para que nadie dude de qué hace cada botón.
 */
export const ORDER_ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  preparando: "Cocinar",
  listo: "Listo",
  en_camino: "Salió",
  entregado: "Entregado",
};

/** Cómo llega el pedido al cliente. */
export const FULFILLMENTS = ["reparto", "mesa", "recoge"] as const;
export type Fulfillment = (typeof FULFILLMENTS)[number];

/** Siguiente estado normal. Los pedidos en mesa o para recoger no pasan por "en camino". */
export const nextStatus = (status: OrderStatus, fulfillment: Fulfillment): OrderStatus | null => {
  switch (status) {
    case "pendiente":
      return "preparando";
    case "preparando":
      return "listo";
    case "listo":
      return fulfillment === "reparto" ? "en_camino" : "entregado";
    case "en_camino":
      return "entregado";
    case "entregado":
    case "cancelado":
      return null;
  }
};

export const isActive = (status: OrderStatus): boolean => status !== "entregado" && status !== "cancelado";

/** Transiciones permitidas (incluye retroceder un paso por si se tocó por error). */
export const canTransition = (from: OrderStatus, to: OrderStatus, fulfillment: Fulfillment): boolean => {
  if (from === to) return false;
  if (to === "cancelado") return from !== "entregado";
  if (from === "cancelado") return false;
  if (nextStatus(from, fulfillment) === to) return true;
  return nextStatus(to, fulfillment) === from;
};
