import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ClueEditor from './ClueEditor'

describe('ClueEditor', () => {
  const createDefaultProps = (overrides = {}) => ({
    acrossWords: [
      { number: 1, word: 'CAT', row: 0, col: 0 },
      { number: 3, word: 'DOG', row: 2, col: 0 },
    ],
    downWords: [
      { number: 1, word: 'COW', row: 0, col: 0 },
      { number: 2, word: 'ATE', row: 0, col: 1 },
    ],
    clues: {
      across: {},
      down: {},
    },
    displayNames: {},
    onClueChange: vi.fn(),
    onDisplayNameChange: vi.fn(),
    onWordClick: vi.fn(),
    ...overrides,
  })

  describe('rendering', () => {
    it('renders Across and Down sections', () => {
      render(<ClueEditor {...createDefaultProps()} />)

      expect(screen.getByText('Across')).toBeInTheDocument()
      expect(screen.getByText('Down')).toBeInTheDocument()
    })

    it('renders clue numbers for across words', () => {
      render(<ClueEditor {...createDefaultProps()} />)

      // "1." appears twice (once in across, once in down)
      const ones = screen.getAllByText('1.')
      expect(ones.length).toBeGreaterThanOrEqual(1)
      expect(screen.getByText('3.')).toBeInTheDocument()
    })

    it('renders clue numbers for down words', () => {
      render(<ClueEditor {...createDefaultProps()} />)

      // Note: There are two "1." elements (across and down)
      const ones = screen.getAllByText('1.')
      expect(ones).toHaveLength(2)
      expect(screen.getByText('2.')).toBeInTheDocument()
    })

    it('renders clue input fields for each word', () => {
      render(<ClueEditor {...createDefaultProps()} />)

      const clueInputs = screen.getAllByPlaceholderText('Enter clue...')
      // 2 across + 2 down = 4 clue inputs
      expect(clueInputs).toHaveLength(4)
    })

    it('renders display name inputs for each word', () => {
      render(<ClueEditor {...createDefaultProps()} />)

      // Each word has a display name input
      const displayNameInputs = screen.getAllByTitle('Edit display name')
      expect(displayNameInputs).toHaveLength(4)
    })

    it('returns null when no words provided', () => {
      const props = createDefaultProps({
        acrossWords: [],
        downWords: [],
      })
      const { container } = render(<ClueEditor {...props} />)

      expect(container.firstChild).toBeNull()
    })

    it('returns null when words arrays are undefined', () => {
      const props = createDefaultProps({
        acrossWords: undefined,
        downWords: undefined,
      })
      const { container } = render(<ClueEditor {...props} />)

      expect(container.firstChild).toBeNull()
    })
  })

  describe('display names', () => {
    it('shows word as display name when no custom name set', () => {
      render(<ClueEditor {...createDefaultProps()} />)

      const displayNameInputs = screen.getAllByTitle('Edit display name')
      // Check that at least one shows the word
      expect(displayNameInputs[0]).toHaveValue('CAT')
    })

    it('shows custom display name when set', () => {
      const props = createDefaultProps({
        displayNames: {
          'CAT': 'CAT FISH',
          'DOG': 'HOT DOG',
        },
      })
      render(<ClueEditor {...props} />)

      const displayNameInputs = screen.getAllByTitle('Edit display name')
      expect(displayNameInputs[0]).toHaveValue('CAT FISH')
    })

    it('calls onDisplayNameChange when editing display name', async () => {
      const user = userEvent.setup()
      const onDisplayNameChange = vi.fn()
      const props = createDefaultProps({ onDisplayNameChange })

      render(<ClueEditor {...props} />)

      const displayNameInputs = screen.getAllByTitle('Edit display name')
      await user.clear(displayNameInputs[0])
      await user.type(displayNameInputs[0], 'KITTY')

      expect(onDisplayNameChange).toHaveBeenCalled()
      // Last call should be with the word and new value
      const lastCall = onDisplayNameChange.mock.calls[onDisplayNameChange.mock.calls.length - 1]
      expect(lastCall[0]).toBe('CAT')
    })
  })

  describe('clue editing', () => {
    it('displays existing clue values', () => {
      const props = createDefaultProps({
        clues: {
          across: { 'CAT': 'A feline pet' },
          down: { 'COW': 'Says moo' },
        },
      })
      render(<ClueEditor {...props} />)

      expect(screen.getByDisplayValue('A feline pet')).toBeInTheDocument()
      expect(screen.getByDisplayValue('Says moo')).toBeInTheDocument()
    })

    it('calls onClueChange when editing across clue', async () => {
      const user = userEvent.setup()
      const onClueChange = vi.fn()
      const props = createDefaultProps({ onClueChange })

      render(<ClueEditor {...props} />)

      const clueInputs = screen.getAllByPlaceholderText('Enter clue...')
      await user.type(clueInputs[0], 'A small pet')

      expect(onClueChange).toHaveBeenCalledWith('across', 'CAT', expect.any(String))
    })

    it('calls onClueChange when editing down clue', async () => {
      const user = userEvent.setup()
      const onClueChange = vi.fn()
      const props = createDefaultProps({ onClueChange })

      render(<ClueEditor {...props} />)

      // Down clues are after across clues
      const clueInputs = screen.getAllByPlaceholderText('Enter clue...')
      // First 2 are across, next 2 are down
      await user.type(clueInputs[2], 'Farm animal')

      expect(onClueChange).toHaveBeenCalledWith('down', 'COW', expect.any(String))
    })
  })

  describe('word click handling', () => {
    it('calls onWordClick when clicking across clue number', async () => {
      const user = userEvent.setup()
      const onWordClick = vi.fn()
      const props = createDefaultProps({ onWordClick })

      render(<ClueEditor {...props} />)

      const clueNumbers = screen.getAllByTitle('Click to highlight in grid')
      await user.click(clueNumbers[0])

      expect(onWordClick).toHaveBeenCalledWith('CAT', 'across', 0, 0)
    })

    it('calls onWordClick when clicking down clue number', async () => {
      const user = userEvent.setup()
      const onWordClick = vi.fn()
      const props = createDefaultProps({ onWordClick })

      render(<ClueEditor {...props} />)

      // Down clue numbers come after across ones
      const clueNumbers = screen.getAllByTitle('Click to highlight in grid')
      // First 2 are across, next 2 are down
      await user.click(clueNumbers[2])

      expect(onWordClick).toHaveBeenCalledWith('COW', 'down', 0, 0)
    })

    it('handles missing onWordClick gracefully', async () => {
      const user = userEvent.setup()
      const props = createDefaultProps({ onWordClick: undefined })

      render(<ClueEditor {...props} />)

      const clueNumbers = screen.getAllByTitle('Click to highlight in grid')
      // Should not throw when clicking
      await user.click(clueNumbers[0])
    })
  })

  describe('duplicate filtering', () => {
    it('filters duplicate across words', () => {
      const props = createDefaultProps({
        acrossWords: [
          { number: 1, word: 'CAT', row: 0, col: 0 },
          { number: 2, word: 'CAT', row: 2, col: 0 }, // Duplicate
          { number: 3, word: 'DOG', row: 4, col: 0 },
        ],
      })
      render(<ClueEditor {...props} />)

      // Should only show CAT once in across section
      const acrossSection = screen.getByText('Across').parentElement
      const catInputs = acrossSection.querySelectorAll('input[value="CAT"]')
      expect(catInputs).toHaveLength(1)
    })

    it('filters duplicate down words', () => {
      const props = createDefaultProps({
        downWords: [
          { number: 1, word: 'COW', row: 0, col: 0 },
          { number: 2, word: 'COW', row: 0, col: 2 }, // Duplicate
          { number: 3, word: 'PIG', row: 0, col: 4 },
        ],
      })
      render(<ClueEditor {...props} />)

      // Should only show COW once in down section
      const downSection = screen.getByText('Down').parentElement
      const cowInputs = downSection.querySelectorAll('input[value="COW"]')
      expect(cowInputs).toHaveLength(1)
    })

    it('keeps first occurrence when filtering duplicates', () => {
      const props = createDefaultProps({
        acrossWords: [
          { number: 1, word: 'CAT', row: 0, col: 0 },
          { number: 5, word: 'CAT', row: 2, col: 0 }, // Duplicate with different number
        ],
        downWords: [],
      })
      render(<ClueEditor {...props} />)

      // Should show number 1 (first occurrence)
      expect(screen.getByText('1.')).toBeInTheDocument()
      // Should not show number 5
      expect(screen.queryByText('5.')).not.toBeInTheDocument()
    })
  })

  describe('rendering with only across words', () => {
    it('renders only across section when no down words', () => {
      const props = createDefaultProps({
        downWords: [],
      })
      render(<ClueEditor {...props} />)

      expect(screen.getByText('Across')).toBeInTheDocument()
      // Down section header should still render (empty section)
      expect(screen.getByText('Down')).toBeInTheDocument()
    })
  })

  describe('rendering with only down words', () => {
    it('renders only down section when no across words', () => {
      const props = createDefaultProps({
        acrossWords: [],
      })
      render(<ClueEditor {...props} />)

      // Across section header should still render (empty section)
      expect(screen.getByText('Across')).toBeInTheDocument()
      expect(screen.getByText('Down')).toBeInTheDocument()
    })
  })
})
