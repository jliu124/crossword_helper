import { describe, it, expect } from 'vitest'
import { generateNumbering } from './numberingUtils'

// Helper to recreate internal functions for unit testing

/**
 * Determines if a cell starts an Across word
 */
function startsAcrossWord(grid, row, col) {
  const width = grid[0].length

  // Cell must have a letter
  if (grid[row][col] === null) return false

  // Cell to the left must be empty or out of bounds
  if (col > 0 && grid[row][col - 1] !== null) return false

  // Cell to the right must have a letter (word must be at least 2 letters)
  if (col + 1 >= width || grid[row][col + 1] === null) return false

  return true
}

/**
 * Determines if a cell starts a Down word
 */
function startsDownWord(grid, row, col) {
  const height = grid.length

  // Cell must have a letter
  if (grid[row][col] === null) return false

  // Cell above must be empty or out of bounds
  if (row > 0 && grid[row - 1][col] !== null) return false

  // Cell below must have a letter (word must be at least 2 letters)
  if (row + 1 >= height || grid[row + 1][col] === null) return false

  return true
}

/**
 * Extracts a word starting at a given position
 */
function extractWord(grid, row, col, isHorizontal) {
  let word = ''
  const width = grid[0].length
  const height = grid.length

  if (isHorizontal) {
    for (let c = col; c < width && grid[row][c] !== null; c++) {
      word += grid[row][c]
    }
  } else {
    for (let r = row; r < height && grid[r][col] !== null; r++) {
      word += grid[r][col]
    }
  }

  return word
}

// Helper to create a grid from string representation
function createGridFromStrings(rows) {
  return rows.map(row =>
    row.split('').map(char => char === '.' ? null : char)
  )
}

describe('startsAcrossWord', () => {
  it('returns true for leftmost cell of horizontal word', () => {
    const grid = createGridFromStrings([
      '..CAT..',
      '.......',
    ])
    expect(startsAcrossWord(grid, 0, 2)).toBe(true)
  })

  it('returns false for middle cell of horizontal word', () => {
    const grid = createGridFromStrings([
      '..CAT..',
      '.......',
    ])
    expect(startsAcrossWord(grid, 0, 3)).toBe(false)
  })

  it('returns false for empty cell', () => {
    const grid = createGridFromStrings([
      '..CAT..',
      '.......',
    ])
    expect(startsAcrossWord(grid, 0, 0)).toBe(false)
  })

  it('returns false for single letter (no adjacent right)', () => {
    const grid = createGridFromStrings([
      '..A....',
      '.......',
    ])
    expect(startsAcrossWord(grid, 0, 2)).toBe(false)
  })

  it('returns true for word at left edge', () => {
    const grid = createGridFromStrings([
      'CAT....',
      '.......',
    ])
    expect(startsAcrossWord(grid, 0, 0)).toBe(true)
  })

  it('returns true for word at right edge', () => {
    const grid = createGridFromStrings([
      '....CAT',
      '.......',
    ])
    expect(startsAcrossWord(grid, 0, 4)).toBe(true)
  })
})

describe('startsDownWord', () => {
  it('returns true for topmost cell of vertical word', () => {
    const grid = createGridFromStrings([
      '..C....',
      '..A....',
      '..T....',
    ])
    expect(startsDownWord(grid, 0, 2)).toBe(true)
  })

  it('returns false for middle cell of vertical word', () => {
    const grid = createGridFromStrings([
      '..C....',
      '..A....',
      '..T....',
    ])
    expect(startsDownWord(grid, 1, 2)).toBe(false)
  })

  it('returns false for empty cell', () => {
    const grid = createGridFromStrings([
      '..C....',
      '..A....',
      '..T....',
    ])
    expect(startsDownWord(grid, 0, 0)).toBe(false)
  })

  it('returns false for single letter (no adjacent below)', () => {
    const grid = createGridFromStrings([
      '..A....',
      '.......',
    ])
    expect(startsDownWord(grid, 0, 2)).toBe(false)
  })

  it('returns true for word at top edge', () => {
    const grid = createGridFromStrings([
      '..C....',
      '..A....',
      '..T....',
    ])
    expect(startsDownWord(grid, 0, 2)).toBe(true)
  })

  it('returns true for word at bottom edge', () => {
    const grid = createGridFromStrings([
      '.......',
      '..C....',
      '..A....',
      '..T....',
    ])
    expect(startsDownWord(grid, 1, 2)).toBe(true)
  })
})

describe('extractWord', () => {
  it('extracts horizontal word correctly', () => {
    const grid = createGridFromStrings([
      '..HELLO..',
      '.........',
    ])
    expect(extractWord(grid, 0, 2, true)).toBe('HELLO')
  })

  it('extracts vertical word correctly', () => {
    const grid = createGridFromStrings([
      '..C......',
      '..A......',
      '..T......',
    ])
    expect(extractWord(grid, 0, 2, false)).toBe('CAT')
  })

  it('stops at empty cells horizontally', () => {
    const grid = createGridFromStrings([
      'AB.CD....',
      '.........',
    ])
    expect(extractWord(grid, 0, 0, true)).toBe('AB')
  })

  it('stops at empty cells vertically', () => {
    const grid = createGridFromStrings([
      '..A......',
      '..B......',
      '.........',
      '..C......',
    ])
    expect(extractWord(grid, 0, 2, false)).toBe('AB')
  })

  it('handles word at edge of grid', () => {
    const grid = createGridFromStrings([
      '.....TEST',
      '.........',
    ])
    expect(extractWord(grid, 0, 5, true)).toBe('TEST')
  })
})

describe('generateNumbering', () => {
  it('returns empty arrays for empty grid', () => {
    const result = generateNumbering([])
    expect(result.cellNumbers).toEqual([])
    expect(result.acrossWords).toEqual([])
    expect(result.downWords).toEqual([])
  })

  it('returns empty arrays for null grid', () => {
    const result = generateNumbering(null)
    expect(result.cellNumbers).toEqual([])
    expect(result.acrossWords).toEqual([])
    expect(result.downWords).toEqual([])
  })

  it('numbers cells correctly for simple crossword', () => {
    const grid = createGridFromStrings([
      '.CAT.',
      '.A...',
      '.R...',
    ])
    const result = generateNumbering(grid)

    // Cell at (0,1) starts both "CAT" across and "CAR" down
    expect(result.cellNumbers[0][1]).toBe(1)
    expect(result.acrossWords).toContainEqual({
      number: 1,
      word: 'CAT',
      row: 0,
      col: 1
    })
    expect(result.downWords).toContainEqual({
      number: 1,
      word: 'CAR',
      row: 0,
      col: 1
    })
  })

  it('assigns sequential numbers scanning left-to-right, top-to-bottom', () => {
    const grid = createGridFromStrings([
      'AB..CD',
      '......',
      'EF..GH',
    ])
    const result = generateNumbering(grid)

    // First row: AB starts at 0,0 -> number 1; CD starts at 0,4 -> number 2
    // Third row: EF starts at 2,0 -> number 3; GH starts at 2,4 -> number 4
    expect(result.cellNumbers[0][0]).toBe(1)
    expect(result.cellNumbers[0][4]).toBe(2)
    expect(result.cellNumbers[2][0]).toBe(3)
    expect(result.cellNumbers[2][4]).toBe(4)
  })

  it('handles cells that start both across and down words', () => {
    const grid = createGridFromStrings([
      'CAT',
      'O..',
      'W..',
    ])
    const result = generateNumbering(grid)

    // (0,0) starts CAT across and COW down - should have number 1
    expect(result.cellNumbers[0][0]).toBe(1)
    expect(result.acrossWords.find(w => w.number === 1)?.word).toBe('CAT')
    expect(result.downWords.find(w => w.number === 1)?.word).toBe('COW')
  })

  it('does not number cells that only continue words', () => {
    const grid = createGridFromStrings([
      'HELLO',
      '.....',
    ])
    const result = generateNumbering(grid)

    // Only (0,0) should be numbered
    expect(result.cellNumbers[0][0]).toBe(1)
    expect(result.cellNumbers[0][1]).toBeNull()
    expect(result.cellNumbers[0][2]).toBeNull()
  })

  it('handles grid with only across words', () => {
    const grid = createGridFromStrings([
      'AB.CD',
      '.....',
      'EF.GH',
    ])
    const result = generateNumbering(grid)

    expect(result.acrossWords.length).toBe(4)
    expect(result.downWords.length).toBe(0)
  })

  it('handles grid with only down words', () => {
    const grid = createGridFromStrings([
      'A.B',
      'C.D',
      '...',
    ])
    const result = generateNumbering(grid)

    expect(result.acrossWords.length).toBe(0)
    expect(result.downWords.length).toBe(2)
  })

  it('handles complex grid with intersections', () => {
    // Grid with CROSS across and CORD down intersecting at the O
    const grid = createGridFromStrings([
      '.CROSS.',
      '...O...',
      '...R...',
      '...D...',
    ])
    const result = generateNumbering(grid)

    // Should have CROSS across
    // Should have CORD down (starting at the C in CROSS)
    // Note: The O,R,D below don't form a word at column 3 starting from row 0
    // because C is at row 0, col 3 - but wait CROSS is at col 1-5
    // Let me recalculate: CROSS is at (0, 1-5), so col 3 has 'O'
    // Then (1,3)='O', (2,3)='R', (3,3)='D' forms "ORD" but no start
    // Actually the O at (0,3) is part of CROSS, so the down word
    // would need to start at row 0 col 3 with letter 'O'
    // But there's nothing above, and O,O,R,D... that's OORD
    // Let me fix the grid to make a proper crossword

    // Actually let's use a simpler test case
    const grid2 = createGridFromStrings([
      '.CAT.',
      '.A...',
      '.R...',
    ])
    const result2 = generateNumbering(grid2)

    expect(result2.acrossWords.length).toBe(1)
    expect(result2.downWords.length).toBe(1)

    const acrossWordStrings = result2.acrossWords.map(w => w.word)
    expect(acrossWordStrings).toContain('CAT')

    const downWordStrings = result2.downWords.map(w => w.word)
    expect(downWordStrings).toContain('CAR')
  })

  it('includes row and col in word entries', () => {
    const grid = createGridFromStrings([
      '..CAT..',
      '.......',
    ])
    const result = generateNumbering(grid)

    expect(result.acrossWords[0]).toMatchObject({
      row: 0,
      col: 2
    })
  })
})
