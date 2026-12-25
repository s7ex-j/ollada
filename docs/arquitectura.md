# Arquitectura

Un solo proceso de Node.js atiende la API y entrega la app web. Los datos están en PostgreSQL. Para un mercado, con decenas de celulares y cientos de pedidos al día, no hace falta más.

El código es un monorepo de TypeScript con tres paquetes:

| Paquete | Qué contiene |
| --- | --- |
| `shared` | Reglas que usan la API y la app por igual: validaciones, estados del pedido, croquis, rutas, plan de cocina |
| `api` | Endpoints, permisos y acceso a la base de datos |
| `web` | La app para mozos, cocina, reparto y dueño, y la carta para clientes |

## Un pedido nunca se duplica

Es el problema que más cuidado pidió. En el mercado la señal va y viene, y varios mozos trabajan a la vez.

```mermaid
sequenceDiagram
    participant M as Celular del mozo
    participant S as API
    participant DB as PostgreSQL
    participant K as Cocina

    M->>M: Crea una llave única y guarda el pedido
    M->>S: Envía el pedido con su llave
    S->>DB: Toma el turno del restaurante y busca la llave
    alt Llave nueva
        S->>DB: Guarda el pedido con su número del día
        S-->>M: Pedido n.º 12
        S-)K: Aviso en vivo
    else Llave repetida
        S-->>M: El mismo pedido n.º 12, sin avisar otra vez
    end
```

1. **La llave nace en el celular**, antes del primer envío. Si la respuesta se pierde, el reintento lleva la misma llave y el servidor devuelve el pedido que ya guardó.
2. **Los pedidos de un restaurante se guardan de uno en uno**, con un candado de PostgreSQL (`pg_advisory_xact_lock`). Así el número del día no se repite y dos mozos no venden la misma última porción.
3. **Un índice único** sobre restaurante y llave queda como última defensa en la base de datos.

La parte del celular está en [`muestra/src/cola-pedidos.ts`](../muestra/src/cola-pedidos.ts).

## Dos personas tocan el mismo pedido

Cada botón envía el estado que la persona veía. Si alguien ya movió el pedido, el servidor no lo pisa: responde "Otra persona ya lo pasó a Listo" y la pantalla se actualiza.

## Otras decisiones

| Decisión | Por qué |
| --- | --- |
| El destino es un punto en el croquis más un apodo | En el mercado casi nadie usa el número de puesto. Varios negocios comparten espacio y hay ambulantes |
| Los montos se guardan en céntimos, como enteros | Evita errores de redondeo |
| El día de servicio usa la hora de Lima | Un pedido de las 11 p. m. cuenta para ese día, aunque en UTC ya sea mañana |
| Cada línea del pedido copia el nombre y el precio del plato | El historial no cambia si después se edita la carta |
| Avisos en vivo con Server-Sent Events, no WebSockets | Los avisos van en una sola dirección, y el navegador se reconecta solo |
| Varios restaurantes en un mismo servidor | Cada consulta filtra por restaurante, y hay pruebas de que uno no puede ver los datos de otro |

## El croquis

No encontré un plano publicado del mercado. El croquis se hizo a partir de una foto satelital: se marcaron el contorno, las entradas y los pasillos, se enderezó y se volvió a dibujar como SVG. La foto no forma parte de la app.

Los pasillos funcionan como un grafo. El camino se busca con Dijkstra, y cada giro tiene un costo extra para preferir rutas fáciles de seguir. Está en [`muestra/src/rutas.ts`](../muestra/src/rutas.ts), que se prueba con un plano inventado.
