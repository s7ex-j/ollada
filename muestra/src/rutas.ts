export type Point = readonly [number, number];
export type Segment = readonly [Point, Point];

/** Castigo por cambiar de pasillo: la ruta prefiere seguir recto. */
const TURN_PENALTY = 14;
/** Distancia a la que dos puntos de pasillos distintos se consideran conectados. */
const JOIN_DISTANCE = 12;

export const distance = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

const projectOnSegment = (p: Point, [a, b]: Segment): Point => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const lengthSq = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lengthSq));
  return [a[0] + t * dx, a[1] + t * dy];
};

const intersect = ([a, b]: Segment, [c, d]: Segment): Point | null => {
  const r = [b[0] - a[0], b[1] - a[1]] as const;
  const s = [d[0] - c[0], d[1] - c[1]] as const;
  const den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den;
  const u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  const inside = (v: number) => v >= -0.02 && v <= 1.02;
  return inside(t) && inside(u) ? [a[0] + t * r[0], a[1] + t * r[1]] : null;
};

type Edge = { to: number; weight: number; aisle: number };

/**
 * Ruta a pie por los pasillos, de `from` a `to`.
 * Devuelve la polilínea completa, incluidos los dos extremos.
 */
export const routeThroughAisles = (from: Point, to: Point, aisles: readonly Segment[]): Point[] => {
  if (aisles.length === 0) return [from, to];

  const pointsOnAisle: Point[][] = aisles.map(([a, b]) => [a, b]);
  aisles.forEach((first, i) =>
    aisles.forEach((second, j) => {
      if (j <= i) return;
      const x = intersect(first, second);
      if (!x) return;
      pointsOnAisle[i]!.push(x);
      pointsOnAisle[j]!.push(x);
    }),
  );

  const snap = (p: Point): Point => {
    let best = { index: 0, point: projectOnSegment(p, aisles[0]!), d: Infinity };
    aisles.forEach((segment, index) => {
      const point = projectOnSegment(p, segment);
      const d = distance(p, point);
      if (d < best.d) best = { index, point, d };
    });
    pointsOnAisle[best.index]!.push(best.point);
    return best.point;
  };
  const start = snap(from);
  const end = snap(to);

  const nodes: Point[] = [];
  const adjacency: Edge[][] = [];
  const indexByKey = new Map<string, number>();
  const nodeId = (p: Point): number => {
    const key = `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
    const existing = indexByKey.get(key);
    if (existing !== undefined) return existing;
    indexByKey.set(key, nodes.length);
    nodes.push(p);
    adjacency.push([]);
    return nodes.length - 1;
  };
  const link = (u: number, v: number, weight: number, aisle: number) => {
    adjacency[u]!.push({ to: v, weight, aisle });
    adjacency[v]!.push({ to: u, weight, aisle });
  };

  aisles.forEach(([a], i) => {
    const sorted = pointsOnAisle[i]!.slice().sort((p, q) => distance(a, p) - distance(a, q));
    for (let k = 1; k < sorted.length; k++) {
      link(nodeId(sorted[k - 1]!), nodeId(sorted[k]!), distance(sorted[k - 1]!, sorted[k]!), i);
    }
  });
  const joinAisle = aisles.length;
  for (let u = 0; u < nodes.length; u++) {
    for (let v = u + 1; v < nodes.length; v++) {
      const w = distance(nodes[u]!, nodes[v]!);
      if (w > 0 && w < JOIN_DISTANCE) link(u, v, w, joinAisle);
    }
  }

  // Estado = (nodo, pasillo por el que se llegó), para poder castigar los giros.
  const groups = aisles.length + 1;
  const source = nodeId(start);
  const target = nodeId(end);
  const stateCount = nodes.length * groups;
  const dist = new Float64Array(stateCount).fill(Infinity);
  const prev = new Int32Array(stateCount).fill(-1);
  const done = new Uint8Array(stateCount);
  for (let g = 0; g < groups; g++) dist[source * groups + g] = 0;

  // Dijkstra con montículo binario (cola de prioridad).
  const heap: [number, number][] = [];
  const push = (item: [number, number]) => {
    heap.push(item);
    let i = heap.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (heap[parent]![0] <= heap[i]![0]) break;
      [heap[parent], heap[i]] = [heap[i]!, heap[parent]!];
      i = parent;
    }
  };
  const pop = (): [number, number] | undefined => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0 && last) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && heap[l]![0] < heap[m]![0]) m = l;
        if (r < heap.length && heap[r]![0] < heap[m]![0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i]!, heap[m]!];
        i = m;
      }
    }
    return top;
  };
  for (let g = 0; g < groups; g++) push([0, source * groups + g]);

  let final = -1;
  for (let item = pop(); item; item = pop()) {
    const [d, u] = item;
    if (done[u] || d > dist[u]!) continue;
    done[u] = 1;
    const node = Math.floor(u / groups);
    const arrivedBy = u % groups;
    if (node === target) {
      final = u;
      break;
    }
    for (const edge of adjacency[node]!) {
      const state = edge.to * groups + edge.aisle;
      const cost = d + edge.weight + (edge.aisle !== arrivedBy ? TURN_PENALTY : 0);
      if (cost < dist[state]!) {
        dist[state] = cost;
        prev[state] = u;
        push([cost, state]);
      }
    }
  }
  if (final < 0) return [from, start, end, to];

  const path: Point[] = [];
  for (let s = final; s >= 0; s = prev[s]!) {
    const p = nodes[Math.floor(s / groups)]!;
    if (path[0] !== p) path.unshift(p);
  }
  return [from, ...path, to];
};

export const pathLength = (path: readonly Point[]): number =>
  path.reduce((sum, p, i) => (i === 0 ? 0 : sum + distance(path[i - 1]!, p)), 0);

