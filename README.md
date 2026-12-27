# Ollada

Sistema de pedidos para restaurantes de menú que reparten almuerzos dentro de un mercado de Lima.

![Tablero con los pedidos del día en columnas: nuevos, en cocina, listos y en camino](capturas/tablero.webp)

> **Estado:** la app funciona y está publicada en internet, pero ningún restaurante la usa todavía. Los platos, precios, puestos y pedidos de las capturas son de ejemplo.
>
> **Qué hay aquí:** la explicación del proyecto, capturas y una muestra del código. El código completo está en un repositorio privado.

## El problema

A la hora de almuerzo, los restaurantes del mercado se llenan. Los mozos anotan en papel, la cocina recibe todo junto y muchos almuerzos hay que llevarlos hasta el puesto de quien los pidió. Pasan tres cosas:

- Se pierden pedidos entre el papel y la cocina.
- Nadie sabe bien qué cocinar primero.
- Los puestos se conocen por apodo ("la señora de las frutas"), no por número. Solo quien conoce el mercado sabe a dónde ir.

## Qué hace Ollada

**Tomar el pedido.** El mozo elige entrada, segundo y destino desde el celular. Los clientes también pueden pedir desde una carta en línea, sin crear una cuenta.

![Pantalla para tomar un pedido, con fotos de los platos y el resumen de pago](capturas/pedir.webp)

**Cocinar.** La pantalla de cocina junta los platos iguales de varios pedidos en una sola tanda. También dice cuánto ir alistando según lo que se está vendiendo.

![Pantalla de cocina con las tandas por cocinar y lo que falta alistar](capturas/pantalla-cocina.webp)

**Repartir.** El destino es un punto en el croquis del mercado más un apodo. La app sugiere cuándo salir, qué cargar y por qué pasillos ir.

![Croquis del mercado con la ruta por los pasillos hasta el puesto](capturas/reparto.webp)

**Trabajar sin señal.** Si se cae el internet, el pedido queda guardado en el celular y se envía solo cuando vuelve.

| Mozo | Sin señal, con 1 pedido en cola | Cliente | Reparto |
| --- | --- | --- | --- |
| ![Pedido nuevo en el celular](capturas/pedir-celular.webp) | ![Aviso de sin señal con un pedido en cola](capturas/sin-senal-celular.webp) | ![Carta en línea](capturas/carta-celular.webp) | ![Vuelta de reparto en el celular](capturas/reparto-celular.webp) |

También lleva la caja, las compras de la noche, las recetas, los reportes de venta y los permisos de cada persona. El cobro adelantado con Yape y los pedidos por WhatsApp están programados, pero falta probarlos con un pago y un número reales.

## Cómo está hecho

```mermaid
flowchart LR
    M[Celular del mozo] -->|pedido| A[API<br>Fastify]
    C[Carta en línea] -->|pedido| A
    A <--> D[(PostgreSQL)]
    A -.->|aviso en vivo| K[Pantalla de cocina]
    A -.->|aviso en vivo| R[Celular de reparto]
    A -.->|aviso en vivo| M
```

| Parte | Tecnología |
| --- | --- |
| App web, instalable en el celular | React 19, Vite, Tailwind CSS 4, TanStack Query |
| API | Node.js 22, Fastify 5, Drizzle ORM |
| Base de datos | PostgreSQL |
| Avisos en vivo | Server-Sent Events |
| Reglas compartidas entre la app y la API | TypeScript, zod |
| Pruebas y publicación | Vitest, GitHub Actions, Docker |

El proyecto completo tiene 106 pruebas automáticas. Las decisiones principales y sus razones están en [docs/arquitectura.md](docs/arquitectura.md).

## Probarlo antes de tener clientes

Antes de ofrecer la app, simulé 40 días fuertes de unos 177 platos cada uno, con el mismo código de cocina y reparto que usa la app. Así salió un error serio: la primera versión del plan de cocina hacía esperar **más** que cocinar pedido por pedido. Lo corregí y repetí la prueba.

| Espera desde que piden hasta que reciben | Promedio | La mitad espera menos de | 9 de cada 10 esperan menos de |
| --- | ---: | ---: | ---: |
| Cocinar pedido por pedido | 91 min | 35 min | 243 min |
| Juntar en tandas, alistando por costumbre | 44 min | 19 min | 118 min |
| Plan de cocina de Ollada | **36 min** | 25 min | **87 min** |

**Son resultados simulados, no ventas reales.** La demanda y los tiempos de cocina son supuestos. El método, los supuestos y lo que todavía falla están en [docs/simulacion.md](docs/simulacion.md).

## Muestra de código

La carpeta [`muestra/`](muestra/) tiene tres piezas de la app con sus pruebas. Se pueden correr solas:

```bash
cd muestra
npm ci
npm test
```

| Archivo | Qué resuelve |
| --- | --- |
| [`cola-pedidos.ts`](muestra/src/cola-pedidos.ts) | Que un pedido no se pierda sin señal ni se duplique al reenviarlo |
| [`estados.ts`](muestra/src/estados.ts) | Por qué estados pasa un pedido y qué cambios no se permiten |
| [`rutas.ts`](muestra/src/rutas.ts) | El camino a pie por los pasillos, con pocas vueltas (Dijkstra) |

## Página web

[`index.html`](index.html) y [`pagina/`](pagina/) son la página de presentación. No necesita compilarse ni usa librerías. Para verla en tu computadora:

```bash
python3 -m http.server 8000
```

La película del mercado es una maqueta 3D ya renderizada que avanza con el scroll. Va en dos videos VP9 (`pagina/mercado/h.ivf` para pantallas anchas y `v.ivf` para celulares) con un cuadro completo cada doce. WebCodecs descomprime solo los cuadros cercanos. Los navegadores sin WebCodecs usan las mismas escenas en WebP, y con movimiento reducido o ahorro de datos queda una imagen fija por sección.

El número de WhatsApp del botón va en `CONTACTO`, dentro de `index.html`.

## Cómo se desarrolló

El recorrido, con lo que se descartó y lo que salió mal, está en [docs/desarrollo.md](docs/desarrollo.md).

## Uso y créditos

El texto, el código y el diseño se publican para verlos como portafolio. No tienen licencia de uso: si quieres usar algo, escríbeme abriendo un issue.

Las fotos de los platos son de otros autores y conservan su propia licencia. Están en [CREDITOS.md](CREDITOS.md).

## Autoría

Hecho por **Jharol**, con coautoría de Claude.
