import { describe, expect, it } from "vitest";
import { pathLength, routeThroughAisles, type Point, type Segment } from "../src/rutas.js";

/** Plano inventado: tres pasillos largos y tres cruzados, cada 100 unidades. */
const AISLES: Segment[] = [0, 100, 200].flatMap((v): Segment[] => [
  [
    [v, 0],
    [v, 200],
  ],
  [
    [0, v],
    [200, v],
  ],
]);

const turns = (path: Point[]) =>
  path.slice(2).filter((c, i) => {
    const [a, b] = [path[i]!, path[i + 1]!];
    return Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) > 1e-6;
  }).length;

describe("rutas por los pasillos", () => {
  it("camina por los pasillos, no en línea recta a través de los puestos", () => {
    const path = routeThroughAisles([0, 0], [200, 200], AISLES);
    expect(path[0]).toEqual([0, 0]);
    expect(path.at(-1)).toEqual([200, 200]);
    expect(pathLength(path)).toBeCloseTo(400);
  });

  it("entre rutas igual de largas, elige la que tiene menos vueltas", () => {
    expect(turns(routeThroughAisles([0, 0], [200, 200], AISLES))).toBe(1);
  });

  it("si el puesto está a un lado del pasillo, entra desde el punto más cercano", () => {
    const path = routeThroughAisles([0, 0], [110, 150], AISLES);
    expect(path.at(-2)).toEqual([100, 150]);
    expect(pathLength(path)).toBeCloseTo(260);
  });
});
