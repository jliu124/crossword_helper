import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import GridSettings from './GridSettings'

describe('GridSettings', () => {
  const defaultProps = {
    width: 15,
    height: 15,
    onWidthChange: vi.fn(),
    onHeightChange: vi.fn(),
  }

  describe('rendering', () => {
    it('renders width and height inputs', () => {
      render(<GridSettings {...defaultProps} />)

      expect(screen.getByLabelText(/width/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/height/i)).toBeInTheDocument()
    })

    it('renders heading', () => {
      render(<GridSettings {...defaultProps} />)

      expect(screen.getByText('Grid Size')).toBeInTheDocument()
    })

    it('displays initial width value', () => {
      render(<GridSettings {...defaultProps} width={20} />)

      expect(screen.getByLabelText(/width/i)).toHaveValue(20)
    })

    it('displays initial height value', () => {
      render(<GridSettings {...defaultProps} height={25} />)

      expect(screen.getByLabelText(/height/i)).toHaveValue(25)
    })

    it('sets min and max attributes', () => {
      render(<GridSettings {...defaultProps} />)

      const widthInput = screen.getByLabelText(/width/i)
      const heightInput = screen.getByLabelText(/height/i)

      expect(widthInput).toHaveAttribute('min', '5')
      expect(widthInput).toHaveAttribute('max', '50')
      expect(heightInput).toHaveAttribute('min', '5')
      expect(heightInput).toHaveAttribute('max', '50')
    })
  })

  describe('disabled state', () => {
    it('disables inputs when disabled prop is true', () => {
      render(<GridSettings {...defaultProps} disabled={true} />)

      expect(screen.getByLabelText(/width/i)).toBeDisabled()
      expect(screen.getByLabelText(/height/i)).toBeDisabled()
    })

    it('enables inputs when disabled prop is false', () => {
      render(<GridSettings {...defaultProps} disabled={false} />)

      expect(screen.getByLabelText(/width/i)).not.toBeDisabled()
      expect(screen.getByLabelText(/height/i)).not.toBeDisabled()
    })
  })

  describe('width change handling', () => {
    it('calls onWidthChange for valid values', () => {
      const onWidthChange = vi.fn()
      render(<GridSettings {...defaultProps} onWidthChange={onWidthChange} />)

      const widthInput = screen.getByLabelText(/width/i)
      fireEvent.change(widthInput, { target: { value: '20' } })

      expect(onWidthChange).toHaveBeenCalledWith(20)
    })

    it('does not call onWidthChange for values below minimum', () => {
      const onWidthChange = vi.fn()
      render(<GridSettings {...defaultProps} onWidthChange={onWidthChange} />)

      const widthInput = screen.getByLabelText(/width/i)
      fireEvent.change(widthInput, { target: { value: '3' } })

      expect(onWidthChange).not.toHaveBeenCalled()
    })

    it('does not call onWidthChange for values above maximum', () => {
      const onWidthChange = vi.fn()
      render(<GridSettings {...defaultProps} onWidthChange={onWidthChange} />)

      const widthInput = screen.getByLabelText(/width/i)
      fireEvent.change(widthInput, { target: { value: '100' } })

      expect(onWidthChange).not.toHaveBeenCalled()
    })

    it('clamps to minimum on blur for invalid low value', () => {
      const onWidthChange = vi.fn()
      render(<GridSettings {...defaultProps} onWidthChange={onWidthChange} />)

      const widthInput = screen.getByLabelText(/width/i)
      fireEvent.change(widthInput, { target: { value: '2' } })
      fireEvent.blur(widthInput)

      expect(onWidthChange).toHaveBeenCalledWith(5)
      expect(widthInput).toHaveValue(5)
    })

    it('clamps to maximum on blur for invalid high value', () => {
      const onWidthChange = vi.fn()
      render(<GridSettings {...defaultProps} onWidthChange={onWidthChange} />)

      const widthInput = screen.getByLabelText(/width/i)
      fireEvent.change(widthInput, { target: { value: '100' } })
      fireEvent.blur(widthInput)

      expect(onWidthChange).toHaveBeenCalledWith(50)
      expect(widthInput).toHaveValue(50)
    })

    it('handles NaN input gracefully on blur', () => {
      const onWidthChange = vi.fn()
      render(<GridSettings {...defaultProps} onWidthChange={onWidthChange} />)

      const widthInput = screen.getByLabelText(/width/i)
      fireEvent.change(widthInput, { target: { value: 'abc' } })
      fireEvent.blur(widthInput)

      expect(onWidthChange).toHaveBeenCalledWith(5)
      expect(widthInput).toHaveValue(5)
    })
  })

  describe('height change handling', () => {
    it('calls onHeightChange for valid values', () => {
      const onHeightChange = vi.fn()
      render(<GridSettings {...defaultProps} onHeightChange={onHeightChange} />)

      const heightInput = screen.getByLabelText(/height/i)
      fireEvent.change(heightInput, { target: { value: '25' } })

      expect(onHeightChange).toHaveBeenCalledWith(25)
    })

    it('does not call onHeightChange for values below minimum', () => {
      const onHeightChange = vi.fn()
      render(<GridSettings {...defaultProps} onHeightChange={onHeightChange} />)

      const heightInput = screen.getByLabelText(/height/i)
      fireEvent.change(heightInput, { target: { value: '3' } })

      expect(onHeightChange).not.toHaveBeenCalled()
    })

    it('does not call onHeightChange for values above maximum', () => {
      const onHeightChange = vi.fn()
      render(<GridSettings {...defaultProps} onHeightChange={onHeightChange} />)

      const heightInput = screen.getByLabelText(/height/i)
      fireEvent.change(heightInput, { target: { value: '100' } })

      expect(onHeightChange).not.toHaveBeenCalled()
    })

    it('clamps to minimum on blur for invalid low value', () => {
      const onHeightChange = vi.fn()
      render(<GridSettings {...defaultProps} onHeightChange={onHeightChange} />)

      const heightInput = screen.getByLabelText(/height/i)
      fireEvent.change(heightInput, { target: { value: '2' } })
      fireEvent.blur(heightInput)

      expect(onHeightChange).toHaveBeenCalledWith(5)
      expect(heightInput).toHaveValue(5)
    })

    it('clamps to maximum on blur for invalid high value', () => {
      const onHeightChange = vi.fn()
      render(<GridSettings {...defaultProps} onHeightChange={onHeightChange} />)

      const heightInput = screen.getByLabelText(/height/i)
      fireEvent.change(heightInput, { target: { value: '100' } })
      fireEvent.blur(heightInput)

      expect(onHeightChange).toHaveBeenCalledWith(50)
      expect(heightInput).toHaveValue(50)
    })

    it('handles NaN input gracefully on blur', () => {
      const onHeightChange = vi.fn()
      render(<GridSettings {...defaultProps} onHeightChange={onHeightChange} />)

      const heightInput = screen.getByLabelText(/height/i)
      fireEvent.change(heightInput, { target: { value: 'xyz' } })
      fireEvent.blur(heightInput)

      expect(onHeightChange).toHaveBeenCalledWith(5)
      expect(heightInput).toHaveValue(5)
    })
  })

  describe('edge values', () => {
    it('accepts minimum value of 5', () => {
      const onWidthChange = vi.fn()
      render(<GridSettings {...defaultProps} onWidthChange={onWidthChange} />)

      const widthInput = screen.getByLabelText(/width/i)
      fireEvent.change(widthInput, { target: { value: '5' } })

      expect(onWidthChange).toHaveBeenCalledWith(5)
    })

    it('accepts maximum value of 50', () => {
      const onHeightChange = vi.fn()
      render(<GridSettings {...defaultProps} onHeightChange={onHeightChange} />)

      const heightInput = screen.getByLabelText(/height/i)
      fireEvent.change(heightInput, { target: { value: '50' } })

      expect(onHeightChange).toHaveBeenCalledWith(50)
    })
  })
})
