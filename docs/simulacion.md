# Simulación de un día fuerte

La pregunta era si el plan de cocina y el de reparto ayudan de verdad cuando el restaurante se llena. La simulación genera los pedidos de un día, los pasa por las mismas funciones que usa la app y mide cuánto espera cada cliente.

## Resultado

Promedios de 40 días fuertes, de unos 177 platos cada uno.

| Forma de cocinar | Promedio | Mediana | Percentil 90 | Pedidos que esperan más de 30 min |
| --- | ---: | ---: | ---: | ---: |
| Pedido por pedido | 91 min | 35 min | 243 min | 49 % |
| En tandas, alistando por costumbre | 44 min | 19 min | 118 min | 39 % |
| Plan de cocina de Ollada | 36 min | 25 min | 87 min | 44 % |

El plan baja el promedio y, sobre todo, las esperas más largas. Pero no gana en todo: frente a un cocinero que ya junta platos y alista bien por costumbre, la mediana es más alta y más pedidos pasan de 30 minutos.

## El error que encontró

La primera versión avisaba cada olla cuando faltaba poco para necesitarla. A media mañana, todas las ollas del almuerzo pedían las mismas 4 hornillas, y la espera promedio pasaba de 2 horas: peor que no usar la app.

La corrección cuenta hacia atrás. Parte de la hora en que cada olla hará falta, reparte las ollas entre las hornillas y los cocineros que hay, y adelanta las que no entran juntas.

## Dónde se traba la cocina

En el lomo saltado. Los demás platos ya están en la olla y solo se sirven, pero el lomo se fríe y se saltea al momento, de 4 en 4. Con el plan de Ollada, los pedidos con lomo esperan 63 minutos en promedio, y los demás, 8. La app ordena esa cola, pero no puede desaparecerla.

## Qué es dato y qué es supuesto

**Datos del mercado**

- Reparten 2 personas y cada una lleva 2 menús como máximo.
- Cruzar el mercado de esquina a esquina toma entre 3 y 4 minutos.
- El croquis y sus pasillos.

**Supuestos**

- 2 cocineros, 4 hornillas, 1 plancha y 1 freidora.
- Los tiempos y las porciones de cada plato.
- La cantidad de pedidos, a qué hora llegan y qué platos piden. El lomo saltado se pide más de lo normal y un puesto encarga 12 menús a las 12:45.
- Nadie cancela por esperar demasiado.
- "Pedido por pedido" no junta nada. Un cocinero con experiencia ya junta algo a ojo, así que la ventaja real sería menor.

Si estos supuestos cambian, cambian los minutos. El siguiente paso es medir un día real.
