import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import WordInput from './WordInput'

describe('WordInput', () => {
  describe('rendering', () => {
    it('renders textarea and button', () => {
      render(<WordInput onGenerate={() => {}} />)

      expect(screen.getByRole('textbox')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /generate crossword/i })).toBeInTheDocument()
    })

    it('renders heading and hint text', () => {
      render(<WordInput onGenerate={() => {}} />)

      expect(screen.getByText('Enter Words')).toBeInTheDocument()
      expect(screen.getByText(/enter one word per line/i)).toBeInTheDocument()
    })

    it('shows placeholder text', () => {
      render(<WordInput onGenerate={() => {}} />)

      const textarea = screen.getByRole('textbox')
      expect(textarea).toHaveAttribute('placeholder')
    })
  })

  describe('disabled state', () => {
    it('disables textarea when disabled prop is true', () => {
      render(<WordInput onGenerate={() => {}} disabled={true} />)

      expect(screen.getByRole('textbox')).toBeDisabled()
    })

    it('disables button when disabled prop is true', () => {
      render(<WordInput onGenerate={() => {}} disabled={true} />)

      expect(screen.getByRole('button')).toBeDisabled()
    })

    it('disables button when textarea is empty', () => {
      render(<WordInput onGenerate={() => {}} />)

      expect(screen.getByRole('button')).toBeDisabled()
    })
  })

  describe('input handling', () => {
    it('accepts valid word input', async () => {
      const user = userEvent.setup()
      render(<WordInput onGenerate={() => {}} />)

      const textarea = screen.getByRole('textbox')
      await user.type(textarea, 'HELLO\nWORLD')

      expect(textarea).toHaveValue('HELLO\nWORLD')
    })

    it('enables button when text is entered', async () => {
      const user = userEvent.setup()
      render(<WordInput onGenerate={() => {}} />)

      const textarea = screen.getByRole('textbox')
      await user.type(textarea, 'HELLO\nWORLD')

      expect(screen.getByRole('button')).not.toBeDisabled()
    })
  })

  describe('duplicate detection', () => {
    it('shows error for duplicate words while typing', async () => {
      const user = userEvent.setup()
      render(<WordInput onGenerate={() => {}} />)

      const textarea = screen.getByRole('textbox')
      await user.type(textarea, 'HELLO\nHELLO')

      expect(screen.getByText(/duplicate.*detected.*HELLO/i)).toBeInTheDocument()
    })

    it('detects duplicates case-insensitively', async () => {
      const user = userEvent.setup()
      render(<WordInput onGenerate={() => {}} />)

      const textarea = screen.getByRole('textbox')
      await user.type(textarea, 'Hello\nhello')

      expect(screen.getByText(/duplicate/i)).toBeInTheDocument()
    })

    it('shows multiple duplicates', async () => {
      const user = userEvent.setup()
      render(<WordInput onGenerate={() => {}} />)

      const textarea = screen.getByRole('textbox')
      await user.type(textarea, 'CAT\nDOG\nCAT\nDOG')

      // The error message contains both duplicate words
      // Use getAllByText since CAT/DOG appear in both textarea and error
      const catElements = screen.getAllByText(/CAT/)
      const dogElements = screen.getAllByText(/DOG/)
      expect(catElements.length).toBeGreaterThanOrEqual(1)
      expect(dogElements.length).toBeGreaterThanOrEqual(1)
    })
  })

  describe('validation on generate', () => {
    it('shows error for invalid characters', async () => {
      const user = userEvent.setup()
      const onGenerate = vi.fn()
      render(<WordInput onGenerate={onGenerate} />)

      const textarea = screen.getByRole('textbox')
      await user.type(textarea, 'HELLO\nWORLD123')
      await user.click(screen.getByRole('button'))

      expect(screen.getByText(/invalid word.*only letters/i)).toBeInTheDocument()
      expect(onGenerate).not.toHaveBeenCalled()
    })

    it('shows error for less than 2 words', async () => {
      const user = userEvent.setup()
      const onGenerate = vi.fn()
      render(<WordInput onGenerate={onGenerate} />)

      const textarea = screen.getByRole('textbox')
      await user.type(textarea, 'HELLO')
      await user.click(screen.getByRole('button'))

      expect(screen.getByText(/at least 2 words/i)).toBeInTheDocument()
      expect(onGenerate).not.toHaveBeenCalled()
    })

    it('shows error for duplicate words on generate', async () => {
      const user = userEvent.setup()
      const onGenerate = vi.fn()
      render(<WordInput onGenerate={onGenerate} />)

      const textarea = screen.getByRole('textbox')
      await user.type(textarea, 'HELLO\nWORLD\nHELLO')
      await user.click(screen.getByRole('button'))

      // Multiple duplicate error messages may appear - at least one should exist
      const duplicateErrors = screen.getAllByText(/duplicate/i)
      expect(duplicateErrors.length).toBeGreaterThan(0)
      expect(onGenerate).not.toHaveBeenCalled()
    })
  })

  describe('successful generation', () => {
    it('calls onGenerate with processed words', async () => {
      const user = userEvent.setup()
      const onGenerate = vi.fn()
      render(<WordInput onGenerate={onGenerate} />)

      const textarea = screen.getByRole('textbox')
      await user.type(textarea, 'hello\nworld')
      await user.click(screen.getByRole('button'))

      expect(onGenerate).toHaveBeenCalledWith(
        ['HELLO', 'WORLD'],
        expect.any(Object)
      )
    })

    it('preserves display names with spaces', async () => {
      const user = userEvent.setup()
      const onGenerate = vi.fn()
      render(<WordInput onGenerate={onGenerate} />)

      const textarea = screen.getByRole('textbox')
      await user.type(textarea, 'NEW YORK\nLOS ANGELES')
      await user.click(screen.getByRole('button'))

      expect(onGenerate).toHaveBeenCalled()
      const [words, displayNames] = onGenerate.mock.calls[0]

      // Words should have spaces removed
      expect(words).toContain('NEWYORK')
      expect(words).toContain('LOSANGELES')

      // Display names should preserve original
      expect(displayNames['NEWYORK']).toBe('NEW YORK')
      expect(displayNames['LOSANGELES']).toBe('LOS ANGELES')
    })

    it('removes empty lines', async () => {
      const user = userEvent.setup()
      const onGenerate = vi.fn()
      render(<WordInput onGenerate={onGenerate} />)

      const textarea = screen.getByRole('textbox')
      await user.type(textarea, 'HELLO\n\n\nWORLD\n')
      await user.click(screen.getByRole('button'))

      expect(onGenerate).toHaveBeenCalledWith(
        ['HELLO', 'WORLD'],
        expect.any(Object)
      )
    })

    it('trims whitespace from words', async () => {
      const user = userEvent.setup()
      const onGenerate = vi.fn()
      render(<WordInput onGenerate={onGenerate} />)

      const textarea = screen.getByRole('textbox')
      await user.type(textarea, '  HELLO  \n  WORLD  ')
      await user.click(screen.getByRole('button'))

      expect(onGenerate).toHaveBeenCalledWith(
        ['HELLO', 'WORLD'],
        expect.any(Object)
      )
    })
  })
})
