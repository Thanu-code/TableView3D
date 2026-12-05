type TablePosition = [number, number]

const FIXED_POSITIONS: Record<number, TablePosition> = {
  1: [-5, -2.5],
  2: [0, -2.5],
  3: [5, -2.5],
  4: [-5, 2.5],
  5: [0, 2.5],
  6: [5, 2.5],
  7: [0, 6.5],
}

export function tablePosition(tableNumber: number): TablePosition {
  const fixed = FIXED_POSITIONS[tableNumber]
  if (fixed) return fixed

  const index = Math.max(0, tableNumber - 1)
  const column = index % 4
  const row = Math.floor(index / 4)
  return [(column - 1.5) * 3.8, 10 + row * 3.8]
}
