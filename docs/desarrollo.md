# Cómo se desarrolló

La primera versión completa se hizo entre el 20 y el 24 de diciembre de 2026.

## 20 de diciembre: la base

- Croquis del mercado, dibujado a partir de una foto satelital y después pasado a SVG.
- Estructura de la app: base de datos, API y web, con pedidos, cocina, reparto, menú, compras y reportes.

## 21 de diciembre: varios mozos a la vez

- Cola de pedidos sin señal, llave única por pedido, historial de cambios y caja.
- Tres rediseños. El primero no convenció por los colores y la letra. El segundo se veía mejor, pero desordenado. Para el tercero se compararon tres maquetas y se combinaron dos: el tablero de pedidos y la caja de tres columnas.
- Revisión de contraste, tamaño de botones y nombres de las acciones.
- Revisión de seguridad de la app.
- Primera versión del cobro con Yape y de los pedidos por WhatsApp.

## 24 de diciembre: publicación y algoritmos

- Todo se unió en una sola versión y se publicó en internet.
- Plan de cocina por tandas y plan de vueltas para el reparto.
- 39 platos peruanos más, con fotos de licencia libre.
- Simulación de días fuertes. Mostró que el plan de cocina empeoraba la espera, y se corrigió antes de publicarlo ([detalle](simulacion.md)).
- La app pasó a llamarse Ollada.

## Ideas descartadas

| Idea | Por qué no |
| --- | --- |
| Números de puesto | La gente del mercado usa apodos |
| Dividir el croquis en puestos | Varios negocios comparten espacio. Un punto exacto funciona mejor |
| Cuentas para clientes | La mayoría pide de forma espontánea, y con varios restaurantes los perfiles se repetirían |

## Lo que falta

- Probarla en un restaurante, con su carta y sus precios.
- Medir los tiempos reales de cocina para reemplazar los supuestos.
- Probar el cobro con un pago real de Yape y conectar un número de WhatsApp.
- Usar el historial de ventas para predecir las compras.
