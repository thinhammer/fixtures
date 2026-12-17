.pragma library
// Written by scripts/ships/fleet.py.

// The screen direction every ship is heading.
var heading = [0.9408, -0.3390]

// 0 is angular, 1 is rounded. Ships are listed from the back of the formation to the front.
var styles = [{ ships: [
    { cell: 1, x: 0.19, y: 0.22, size: 0.66, toX: 0.14, toY: 0.2, toSize: 0.3, turn: 2, u: 0.2317, v: 0.6547 },
    { cell: 4, x: 0.74, y: 0.27, size: 0.62, toX: 0.86, toY: 0.18, toSize: 0.28, turn: 1, u: 0.2468, v: 0.6460 },
    { cell: 3, x: 0.17, y: 0.77, size: 0.56, toX: 0.12, toY: 0.74, toSize: 0.27, turn: 0, u: 0.2902, v: 0.6325 },
    { cell: 2, x: 0.7, y: 0.73, size: 0.8, toX: 0.85, toY: 0.78, toSize: 0.34, turn: 3, u: 0.2386, v: 0.6507 },
    { cell: 0, x: 0.43, y: 0.5, size: 0.98, toX: 0.31, toY: 0.83, toSize: 0.42, turn: 4, u: 0.2524, v: 0.6451 }
] },
{ ships: [
    { cell: 1, x: 0.19, y: 0.22, size: 0.66, toX: 0.14, toY: 0.2, toSize: 0.3, turn: 2, u: 0.2386, v: 0.6507 },
    { cell: 4, x: 0.74, y: 0.27, size: 0.62, toX: 0.86, toY: 0.18, toSize: 0.28, turn: 1, u: 0.2897, v: 0.6167 },
    { cell: 3, x: 0.17, y: 0.77, size: 0.56, toX: 0.12, toY: 0.74, toSize: 0.27, turn: 0, u: 0.2873, v: 0.6272 },
    { cell: 2, x: 0.7, y: 0.73, size: 0.8, toX: 0.85, toY: 0.78, toSize: 0.34, turn: 3, u: 0.2482, v: 0.6452 },
    { cell: 0, x: 0.43, y: 0.5, size: 0.98, toX: 0.31, toY: 0.83, toSize: 0.42, turn: 4, u: 0.2620, v: 0.6442 }
] }]
