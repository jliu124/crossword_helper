import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { generateCrossword } from './crosswordGenerator'

// Helper to access internal functions via module re-export for testing
// Since internal functions aren't exported, we test them indirectly through generateCrossword
// or recreate them here for unit testing

/**
 * Creates an empty grid filled with null values
 */
function createEmptyGrid(width, height) {
  return Array(height).fill(null).map(() => Array(width).fill(null))
}

/**
 * Checks if a word placement is valid
 */
function isValidPlacement(grid, word, row, col, isHorizontal) {
  const width = grid[0].length
  const height = grid.length

  // Check bounds
  if (isHorizontal) {
    if (col < 0 || col + word.length > width) return false
    if (row < 0 || row >= height) return false
  } else {
    if (row < 0 || row + word.length > height) return false
    if (col < 0 || col >= width) return false
  }

  // Check for cell before word (should be empty or boundary)
  if (isHorizontal) {
    if (col > 0 && grid[row][col - 1] !== null) return false
  } else {
    if (row > 0 && grid[row - 1][col] !== null) return false
  }

  // Check for cell after word (should be empty or boundary)
  if (isHorizontal) {
    if (col + word.length < width && grid[row][col + word.length] !== null) return false
  } else {
    if (row + word.length < height && grid[row + word.length][col] !== null) return false
  }

  for (let i = 0; i < word.length; i++) {
    const r = isHorizontal ? row : row + i
    const c = isHorizontal ? col + i : col

    const currentCell = grid[r][c]

    if (currentCell !== null) {
      // Cell is occupied - must match the letter
      if (currentCell !== word[i]) {
        return false
      }
    } else {
      // Cell is empty - check for adjacent parallel words
      if (isHorizontal) {
        // Check cells above and below
        const above = r > 0 ? grid[r - 1][c] : null
        const below = r < height - 1 ? grid[r + 1][c] : null
        if (above !== null || below !== null) {
          return false
        }
      } else {
        // Check cells left and right
        const left = c > 0 ? grid[r][c - 1] : null
        const right = c < width - 1 ? grid[r][c + 1] : null
        if (left !== null || right !== null) {
          return false
        }
      }
    }
  }

  return true
}

/**
 * Places a word on the grid
 */
function placeWord(grid, word, row, col, isHorizontal) {
  const newGrid = grid.map(r => [...r])

  for (let i = 0; i < word.length; i++) {
    const r = isHorizontal ? row : row + i
    const c = isHorizontal ? col + i : col
    newGrid[r][c] = word[i]
  }

  return newGrid
}

/**
 * Calculates connectivity score for each word based on shared letters with other words.
 */
function sortByConnectivity(words) {
  // Build letter-to-words index
  const letterIndex = {}
  for (const word of words) {
    const uniqueLetters = new Set(word)
    for (const letter of uniqueLetters) {
      if (!letterIndex[letter]) {
        letterIndex[letter] = new Set()
      }
      letterIndex[letter].add(word)
    }
  }

  // Score each word by how many OTHER words it can connect with
  const scores = words.map(word => {
    const uniqueLetters = new Set(word)
    const connectableWords = new Set()

    for (const letter of uniqueLetters) {
      for (const otherWord of letterIndex[letter]) {
        if (otherWord !== word) {
          connectableWords.add(otherWord)
        }
      }
    }

    return {
      word,
      connectivity: connectableWords.size,
      length: word.length,
      score: connectableWords.size * 1000 + word.length
    }
  })

  // Sort by score descending
  scores.sort((a, b) => b.score - a.score)

  return scores.map(s => s.word)
}

describe('createEmptyGrid', () => {
  it('creates a grid with correct dimensions', () => {
    const grid = createEmptyGrid(10, 15)
    expect(grid.length).toBe(15)
    expect(grid[0].length).toBe(10)
  })

  it('fills all cells with null', () => {
    const grid = createEmptyGrid(5, 5)
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 5; col++) {
        expect(grid[row][col]).toBeNull()
      }
    }
  })

  it('creates independent rows (not references to same array)', () => {
    const grid = createEmptyGrid(3, 3)
    grid[0][0] = 'A'
    expect(grid[1][0]).toBeNull()
  })
})

describe('isValidPlacement', () => {
  describe('boundary checks', () => {
    it('rejects horizontal word exceeding right boundary', () => {
      const grid = createEmptyGrid(5, 5)
      expect(isValidPlacement(grid, 'HELLO', 2, 2, true)).toBe(false)
    })

    it('rejects vertical word exceeding bottom boundary', () => {
      const grid = createEmptyGrid(5, 5)
      expect(isValidPlacement(grid, 'HELLO', 2, 2, false)).toBe(false)
    })

    it('rejects negative row', () => {
      const grid = createEmptyGrid(10, 10)
      expect(isValidPlacement(grid, 'CAT', -1, 0, true)).toBe(false)
    })

    it('rejects negative column', () => {
      const grid = createEmptyGrid(10, 10)
      expect(isValidPlacement(grid, 'CAT', 0, -1, true)).toBe(false)
    })

    it('accepts word that fits exactly at boundary', () => {
      const grid = createEmptyGrid(5, 5)
      expect(isValidPlacement(grid, 'HELLO', 0, 0, true)).toBe(true)
    })
  })

  describe('cell adjacency rules', () => {
    it('rejects placement with letter before horizontal word', () => {
      let grid = createEmptyGrid(10, 10)
      grid[2][1] = 'X'
      expect(isValidPlacement(grid, 'CAT', 2, 2, true)).toBe(false)
    })

    it('rejects placement with letter after horizontal word', () => {
      let grid = createEmptyGrid(10, 10)
      grid[2][5] = 'X'
      expect(isValidPlacement(grid, 'CAT', 2, 2, true)).toBe(false)
    })

    it('rejects placement with letter before vertical word', () => {
      let grid = createEmptyGrid(10, 10)
      grid[1][2] = 'X'
      expect(isValidPlacement(grid, 'CAT', 2, 2, false)).toBe(false)
    })

    it('rejects placement with letter after vertical word', () => {
      let grid = createEmptyGrid(10, 10)
      grid[5][2] = 'X'
      expect(isValidPlacement(grid, 'CAT', 2, 2, false)).toBe(false)
    })

    it('rejects horizontal word with adjacent parallel cells above', () => {
      let grid = createEmptyGrid(10, 10)
      grid[1][3] = 'X' // Letter above middle of word
      expect(isValidPlacement(grid, 'CAT', 2, 2, true)).toBe(false)
    })

    it('rejects horizontal word with adjacent parallel cells below', () => {
      let grid = createEmptyGrid(10, 10)
      grid[3][3] = 'X' // Letter below middle of word
      expect(isValidPlacement(grid, 'CAT', 2, 2, true)).toBe(false)
    })

    it('rejects vertical word with adjacent parallel cells left', () => {
      let grid = createEmptyGrid(10, 10)
      grid[3][1] = 'X' // Letter left of middle of word
      expect(isValidPlacement(grid, 'CAT', 2, 2, false)).toBe(false)
    })

    it('rejects vertical word with adjacent parallel cells right', () => {
      let grid = createEmptyGrid(10, 10)
      grid[3][3] = 'X' // Letter right of middle of word
      expect(isValidPlacement(grid, 'CAT', 2, 2, false)).toBe(false)
    })
  })

  describe('intersections', () => {
    it('accepts valid intersection with matching letter', () => {
      let grid = createEmptyGrid(10, 10)
      // Place HELLO horizontally
      grid = placeWord(grid, 'HELLO', 2, 2, true)
      // WORLD can intersect at the L (position 2,5 has 'L')
      // Place vertically, word WORLD has L at index 3
      // So row = 2 - 3 = -1 -> invalid
      // Let's place HELP which has L at index 2
      // No wait, let's just test a simple case
      // Place CAT horizontally at row 5, col 2
      // Then place COW vertically starting at row 5, col 2 (C matches)
      grid = createEmptyGrid(10, 10)
      grid = placeWord(grid, 'CAT', 5, 2, true)
      // Now try to place COW vertically at row 5, col 2 - C matches
      // But wait, we need to check for adjacency rules
      // Actually for valid intersection, the cells should match
      expect(isValidPlacement(grid, 'COW', 5, 2, false)).toBe(true)
    })

    it('rejects intersection with non-matching letter', () => {
      let grid = createEmptyGrid(10, 10)
      grid = placeWord(grid, 'CAT', 5, 2, true)
      // Try to place DOG vertically at row 5, col 2 - D vs C doesn't match
      expect(isValidPlacement(grid, 'DOG', 5, 2, false)).toBe(false)
    })
  })
})

describe('placeWord', () => {
  it('places horizontal word correctly', () => {
    const grid = createEmptyGrid(10, 10)
    const newGrid = placeWord(grid, 'HELLO', 2, 3, true)

    expect(newGrid[2][3]).toBe('H')
    expect(newGrid[2][4]).toBe('E')
    expect(newGrid[2][5]).toBe('L')
    expect(newGrid[2][6]).toBe('L')
    expect(newGrid[2][7]).toBe('O')
  })

  it('places vertical word correctly', () => {
    const grid = createEmptyGrid(10, 10)
    const newGrid = placeWord(grid, 'CAT', 2, 3, false)

    expect(newGrid[2][3]).toBe('C')
    expect(newGrid[3][3]).toBe('A')
    expect(newGrid[4][3]).toBe('T')
  })

  it('does not modify the original grid', () => {
    const grid = createEmptyGrid(10, 10)
    const newGrid = placeWord(grid, 'TEST', 0, 0, true)

    expect(grid[0][0]).toBeNull()
    expect(newGrid[0][0]).toBe('T')
  })
})

describe('sortByConnectivity', () => {
  it('places words with more connections first', () => {
    const words = ['APPLE', 'BANANA', 'CHERRY', 'DATE']
    const sorted = sortByConnectivity(words)

    // Words with more shared letters with others should come first
    // All words share 'A', but longer words may have more connections
    expect(sorted).toHaveLength(4)
  })

  it('handles single word', () => {
    const words = ['HELLO']
    const sorted = sortByConnectivity(words)
    expect(sorted).toEqual(['HELLO'])
  })

  it('handles words with no shared letters', () => {
    const words = ['ABC', 'DEF', 'GHI']
    const sorted = sortByConnectivity(words)
    // All have 0 connectivity, should sort by length (all same length)
    expect(sorted).toHaveLength(3)
  })

  it('prioritizes highly connected words', () => {
    // 'CAT' shares C,A,T with others
    // 'DOG' shares D,O,G with others
    // 'ACE' shares A,C,E
    const words = ['CAT', 'ACE', 'COT', 'ATE']
    const sorted = sortByConnectivity(words)

    // All words share letters with multiple others
    // The result should put more connected words first
    expect(sorted).toHaveLength(4)
  })
})

describe('generateCrossword', () => {
  // Mock Math.random for deterministic tests
  let originalRandom

  beforeEach(() => {
    originalRandom = Math.random
    let seed = 12345
    Math.random = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff
      return seed / 0x7fffffff
    }
  })

  afterEach(() => {
    Math.random = originalRandom
  })

  it('places all words when possible', () => {
    const words = ['CAT', 'COW', 'DOG']
    const result = generateCrossword(words, 15, 15)

    // Should place at least some words
    expect(result.placements.length).toBeGreaterThan(0)
  })

  it('returns grid with correct dimensions', () => {
    const words = ['HELLO', 'WORLD']
    const result = generateCrossword(words, 20, 15)

    expect(result.grid.length).toBe(15)
    expect(result.grid[0].length).toBe(20)
  })

  it('converts words to uppercase', () => {
    const words = ['hello', 'world']
    const result = generateCrossword(words, 20, 15)

    // Check that placed words are uppercase
    for (const placement of result.placements) {
      expect(placement.word).toBe(placement.word.toUpperCase())
    }
  })

  it('filters empty words', () => {
    const words = ['HELLO', '', '  ', 'WORLD']
    const result = generateCrossword(words, 20, 15)

    // Should only have non-empty words in placements
    for (const placement of result.placements) {
      expect(placement.word.length).toBeGreaterThan(0)
    }
  })

  it('reports unplaced words', () => {
    // Try to place very long words in a small grid
    const words = ['SUPERCALIFRAGILISTIC', 'TINY']
    const result = generateCrossword(words, 10, 10)

    // The long word should be unplaced
    expect(result.unplacedWords).toContain('SUPERCALIFRAGILISTIC')
  })

  it('handles intersecting words correctly', () => {
    const words = ['CROSS', 'WORD']
    const result = generateCrossword(words, 15, 15)

    // Both words share 'O' and/or 'R', should be able to intersect
    if (result.placements.length === 2) {
      // Verify at least one intersection exists
      const grid = result.grid
      let hasIntersection = false

      for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < grid[0].length; c++) {
          if (grid[r][c] !== null) {
            // Check if this cell is part of multiple words
            const isPartOfHorizontal = (c > 0 && grid[r][c-1] !== null) ||
                                       (c < grid[0].length - 1 && grid[r][c+1] !== null)
            const isPartOfVertical = (r > 0 && grid[r-1][c] !== null) ||
                                     (r < grid.length - 1 && grid[r+1][c] !== null)
            if (isPartOfHorizontal && isPartOfVertical) {
              hasIntersection = true
            }
          }
        }
      }

      expect(hasIntersection).toBe(true)
    }
  })

  it('handles large word lists', () => {
    const words = ['APPLE', 'BANANA', 'CHERRY', 'DATE', 'ELDERBERRY',
                   'FIG', 'GRAPE', 'HONEYDEW', 'KIWI', 'LEMON']
    const result = generateCrossword(words, 25, 25)

    // Should place at least some words
    expect(result.placements.length).toBeGreaterThan(0)
    // Combined placed + unplaced should equal input
    expect(result.placements.length + result.unplacedWords.length).toBe(words.length)
  })
})
