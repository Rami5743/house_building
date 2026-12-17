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
// stub: the rough top of weak concrete that stands above the floor of the pit and is broken
// off. keep: what is left standing after that, clean concrete that will sit inside the cap.
export const PILE = { r: 0.3, depth: 11, stub: 0.5, keep: 0.12 };

/**
 * The foundation: a grid of concrete on the floor of the pit, over a thin
 * layer of lean concrete. A cap sits on every pile, and beams tie the caps
 * together under the walls and between the columns. Its top carries the
 * ground-floor slab.
 */
export const FOUND = {
  lean: 0.05,                // lean concrete on the floor of the pit
  top: B.y0 - B.slab,        // top of caps and beams = underside of the ground slab
  cap: 1.1,                  // a cap is a square of this side
  beam: 0.4,                 // width of a beam
  barsTop: B.y0 + 1.0,       // starter bars for columns and walls end here
  slabArea: { x0: -10.7, x1: 10.7, z0: -7.7, z1: 7.7 }, // the lean concrete
};

// The sewage pipes under the ground-floor slab. Where a pipe passes through a ground beam,
// a sleeve (a short wide pipe) is cast into the beam, so nothing has to be drilled later.
export const SEWER = {
  z: -2.45,            // the collecting pipe of each apartment runs along x at this z
  x: 3.8,              // and turns towards the street at this |x|
  y: FOUND.top - 0.25, // axis of the pipes: on the fill, through the top of the beams
  sleeves: [[5, -2.45, 'x'], [3.8, 0, 'z'], [3.8, 6.8, 'z']], // [|x|, z, axis of the pipe], on both sides
};

/** Ground beams, by their centre lines: [x0, z0, x1, z1]. */
export const GROUND_BEAMS = [
  [-9.8, 6.8, 9.8, 6.8], [-9.8, -6.8, 9.8, -6.8], [-9.8, -6.8, -9.8, 6.8], [9.8, -6.8, 9.8, 6.8],
  [-5, -6.8, -5, 6.8], [5, -6.8, 5, 6.8], [0, -6.8, 0, 2.3], [-6.75, 0, 6.75, 0],
  // under the walls of the protected rooms
  [-9.8, -1.55, -6.75, -1.55], [-9.8, 1.55, -6.75, 1.55], [-6.75, -1.55, -6.75, 1.55],
  [6.75, -1.55, 9.8, -1.55], [6.75, 1.55, 9.8, 1.55], [6.75, -1.55, 6.75, 1.55],
  // under the walls of the core
  [-3.1, 2.3, 2.6, 2.3], [-3.1, 2.3, -3.1, 6.8], [0.2, 2.3, 0.2, 6.8], [2.6, 2.3, 2.6, 6.8], [0.2, 4.3, 2.6, 4.3],
];
