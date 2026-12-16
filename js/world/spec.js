// The dimensions of the site and of the building, in metres.
// x runs along the street, z towards the street (+z is the front), y is up.

export const LOT = { x0: -16, x1: 24, z0: -13, z1: 13 };

export const STREET = {
  walk0: 13, // the near sidewalk starts at the lot line
  road0: 16.5,
  road1: 24.5,
  walk1: 27.5, // the far sidewalk ends here
  x0: -170,
  x1: 170,
};

export const GATE = { x0: 14.5, x1: 20.5, z: 13 };

// East of this line the lot is the working yard: gravel, the office, storage.
export const YARD_X = 14.5;

// The excavation: sloped sides from `top` at ground level down to `floor`.
export const PIT = {
  depth: 1.5,
  top: { x0: -12, x1: 12, z0: -9, z1: 9 },
  floor: { x0: -11.1, x1: 11.1, z0: -8.1, z1: 8.1 },
  ramp: { x0: 11.1, x1: 16.1, z0: -2.5, z1: 2.5 }, // rises from the floor at x0 to the ground at x1
};

export const B = {
  x0: -10, x1: 10, z0: -7, z1: 7,
  floors: 5,
  H: 3.0,       // floor to floor
  slab: 0.25,   // slab thickness
  y0: 0.3,      // top of the ground-floor slab
};

/** Top of the slab that is the floor of storey k (k = 0 is the ground floor, k = 5 the roof). */
export const floorY = (k) => B.y0 + k * B.H;

export const CRANE = { x: 15.5, z: -10 };

// ---- the structure ---------------------------------------------------------------

/** Columns: [x, z, size along x, size along z]. */
export const COLUMNS = [
  [-9.8, 6.8, 0.4, 0.4], [-5, 6.85, 0.6, 0.3], [5.4, 6.85, 0.6, 0.3], [9.8, 6.8, 0.4, 0.4],
  [-5, 0, 0.3, 0.6], [0, -0.4, 0.3, 0.6], [5, 0, 0.3, 0.6],
  [-9.8, -6.8, 0.4, 0.4], [-5, -6.85, 0.6, 0.3], [0, -6.85, 0.6, 0.3], [5, -6.85, 0.6, 0.3], [9.8, -6.8, 0.4, 0.4],
];

/** The two stacks of protected rooms (mamad): outer box and wall thickness. */
export const MAMAD = {
  t: 0.3,
  boxes: [
    { x0: -10, x1: -6.6, z0: -1.7, z1: 1.7, side: -1 },
    { x0: 6.6, x1: 10, z0: -1.7, z1: 1.7, side: 1 },
  ],
};

/**
 * The core: stairwell and lift shaft. Concrete walls 0.2 m thick, as plan
 * rectangles [x0, x1, z0, z1], some with one opening:
 * { a0, a1 } along the wall, { y0, y1 } above the floor.
 */
export const CORE = {
  x0: -3.2, x1: 2.7, z0: 2.2, z1: 7,
  walls: [
    { id: 'left', r: [-3.2, -3.0, 2.2, 7] },
    { id: 'back', r: [-3.0, 0.3, 2.2, 2.4] },
    { id: 'mid', r: [0.1, 0.3, 3.5, 7] },
    { id: 'right', r: [2.5, 2.7, 2.2, 7] },
    { id: 'liftDoor', r: [0.3, 2.5, 4.2, 4.4], open: { a0: 0.95, a1: 1.85, y0: 0, y1: 2.1 } },
    { id: 'stairFront', r: [-3.0, 0.1, 6.8, 7], open: { a0: -2.3, a1: -0.6, y0: 1.0, y1: 2.4 } },
    { id: 'liftFront', r: [0.3, 2.5, 6.8, 7] },
  ],
  stair: { x0: -3.0, x1: 0.1, z0: 2.4, z1: 6.8, landing: 3.5, mid: 5.7, flightA: [-1.25, 0.05], flightB: [-2.95, -1.65], risers: 9 },
  shaft: { x0: 0.3, x1: 2.5, z0: 4.4, z1: 6.8 },
};

/** Openings in every slab: the stairs, the lift shaft, and two pipe shafts. */
export const SLAB_HOLES = [
  [-3.0, 0.1, 3.5, 6.8],
  [0.3, 2.5, 4.4, 6.8],
  [-4.1, -3.5, -2.7, -2.2],
  [3.5, 4.1, -2.7, -2.2],
];

/** Balconies on the front, on every storey above the ground floor: [x0, x1, z0, z1]. */
export const BALCONIES = [
  [-9.4, -3.9, 7, 8.8],
  [3.4, 9.4, 7, 8.8],
];

export const ROOF = { parapet: 1.1, bulkhead: 2.7 };

/** Piles: [x, z]. One under each column, four under each mamad, six under the core. */
export const PILES = [
  ...COLUMNS.map(([x, z]) => [x, z]),
  [-9.7, -1.4], [-6.9, -1.4], [-9.7, 1.4], [-6.9, 1.4],
  [9.7, -1.4], [6.9, -1.4], [9.7, 1.4], [6.9, 1.4],
  [-2.9, 2.5], [-0.2, 2.5], [2.4, 2.5], [-2.9, 6.7], [-0.2, 6.7], [2.4, 6.7],
];
export const PILE = { r: 0.3, depth: 11 };
