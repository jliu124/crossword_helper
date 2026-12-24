import { useState } from 'react';

/**
 * GridSettings Component
 * Width and height inputs for the crossword grid
 */
function GridSettings({ width, height, onWidthChange, onHeightChange, disabled }) {
  const [widthInput, setWidthInput] = useState(String(width));
  const [heightInput, setHeightInput] = useState(String(height));

  const handleWidthChange = (e) => {
    setWidthInput(e.target.value);
    const value = parseInt(e.target.value, 10);
    if (!isNaN(value) && value >= 5 && value <= 50) {
      onWidthChange(value);
    }
  };

  const handleWidthBlur = () => {
    const value = parseInt(widthInput, 10);
    if (isNaN(value) || value < 5) {
      setWidthInput('5');
      onWidthChange(5);
    } else if (value > 50) {
      setWidthInput('50');
      onWidthChange(50);
    } else {
      setWidthInput(String(value));
    }
  };

  const handleHeightChange = (e) => {
    setHeightInput(e.target.value);
    const value = parseInt(e.target.value, 10);
    if (!isNaN(value) && value >= 5 && value <= 50) {
      onHeightChange(value);
    }
  };

  const handleHeightBlur = () => {
    const value = parseInt(heightInput, 10);
    if (isNaN(value) || value < 5) {
      setHeightInput('5');
      onHeightChange(5);
    } else if (value > 50) {
      setHeightInput('50');
      onHeightChange(50);
    } else {
      setHeightInput(String(value));
    }
  };

  return (
    <div className="grid-settings">
      <h3>Grid Size</h3>
      <div className="settings-row">
        <label>
          Width:
          <input
            type="number"
            value={widthInput}
            onChange={handleWidthChange}
            onBlur={handleWidthBlur}
            min={5}
            max={50}
            disabled={disabled}
          />
        </label>
        <label>
          Height:
          <input
            type="number"
            value={heightInput}
            onChange={handleHeightChange}
            onBlur={handleHeightBlur}
            min={5}
            max={50}
            disabled={disabled}
          />
        </label>
      </div>
    </div>
  );
}

export default GridSettings;
