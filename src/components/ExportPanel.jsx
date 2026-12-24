import { useState } from 'react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

/**
 * ExportPanel Component
 */
function ExportPanel({
  gridRef,
  grid,
  gridWidth,
  gridHeight,
  displayNames,
  clues,
  acrossWords,
  downWords,
  onLoad,
  disabled,
  pdfSettings,
  setPdfSettings
}) {
  const [showPdfSettings, setShowPdfSettings] = useState(false);
  const getDisplayName = (word) => displayNames?.[word] || word;

  // === HELPER: Rebuild placements from the grid ===
  // Note: Grid cells are plain strings (e.g., "A") or null for black squares
  const getPlacementsFromGrid = () => {
    const placementsList = [];
    const height = grid.length;
    const width = grid[0].length;

    // Across
    for (let r = 0; r < height; r++) {
      let c = 0;
      while (c < width) {
        const cell = grid[r][c];
        if (cell !== null) {
          const startCol = c;
          let word = '';
          while (c < width && grid[r][c] !== null) {
            word += grid[r][c];
            c++;
          }
          if (word.length > 1) {
            placementsList.push({
              word,
              row: r,
              col: startCol,
              isHorizontal: true
            });
          }
        } else {
          c++;
        }
      }
    }

    // Down
    for (let c = 0; c < width; c++) {
      let r = 0;
      while (r < height) {
        const cell = grid[r][c];
        if (cell !== null) {
          const startRow = r;
          let word = '';
          while (r < height && grid[r][c] !== null) {
            word += grid[r][c];
            r++;
          }
          if (word.length > 1) {
            placementsList.push({
              word,
              row: startRow,
              col: c,
              isHorizontal: false
            });
          }
        } else {
          r++;
        }
      }
    }

    return placementsList;
  };

  // === SAVE JSON ===
  const handleSave = () => {
    const filename = prompt('Enter filename:', 'crossword');
    if (!filename) return;

    const allWords = new Set();
    acrossWords?.forEach(({ word }) => allWords.add(word));
    downWords?.forEach(({ word }) => allWords.add(word));

    const updatedPlacements = getPlacementsFromGrid();

    // Update displayNames: just use the word itself
    const updatedDisplayNames = { ...displayNames };
    allWords.forEach((word) => {
      if (!updatedDisplayNames[word]) {
        updatedDisplayNames[word] = word;
      }
    });

    // Update clues: add empty strings for new words if missing
    const updatedClues = {
      across: { ...clues.across },
      down: { ...clues.down }
    };
    acrossWords?.forEach(({ word }) => {
      if (!updatedClues.across[word]) updatedClues.across[word] = '';
    });
    downWords?.forEach(({ word }) => {
      if (!updatedClues.down[word]) updatedClues.down[word] = '';
    });

    const data = {
      gridWidth,
      gridHeight,
      words: Array.from(allWords),
      displayNames: updatedDisplayNames,
      placements: updatedPlacements,
      clues: updatedClues
    };

    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.json`;
    a.click();

    URL.revokeObjectURL(url);
  };

  // === LOAD JSON ===
  const handleLoad = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';

    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target.result);
          onLoad(data);
        } catch (err) {
          alert('Failed to load file: Invalid JSON format');
        }
      };
      reader.readAsText(file);
    };

    input.click();
  };

  // === EXPORT WORDS TEXT FILE ===
  const handleExportWords = () => {
    const allWords = new Set();
    acrossWords?.forEach(({ word }) => allWords.add(getDisplayName(word)));
    downWords?.forEach(({ word }) => allWords.add(getDisplayName(word)));

    if (allWords.size === 0) {
      alert('No words to export');
      return;
    }

    const filename = prompt('Enter filename:', 'wordlist');
    if (!filename) return;

    const text = Array.from(allWords).join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.txt`;
    a.click();

    URL.revokeObjectURL(url);
  };

  // === EXPORT PDF ===
  const handleExportPDF = async () => {
    if (!gridRef?.current) {
      alert('No crossword grid to export');
      return;
    }

    const filename = prompt('Enter filename:', 'crossword');
    if (!filename) return;

    try {
      const emptyCanvas = await html2canvas(gridRef.current, {
        backgroundColor: '#ffffff',
        scale: 2,
        onclone: (clonedDoc) => {
          // Hide regular letters and pencil marks for empty puzzle
          clonedDoc.querySelectorAll('.cell-letter')
            .forEach(el => (el.style.display = 'none'));
          clonedDoc.querySelectorAll('.pencil-marks')
            .forEach(el => (el.style.display = 'none'));
        }
      });

      const filledCanvas = await html2canvas(gridRef.current, {
        backgroundColor: '#ffffff',
        scale: 2,
        onclone: (clonedDoc) => {
          // Show regular letters and hide pencil marks for answer key
          clonedDoc.querySelectorAll('.cell-letter')
            .forEach(el => (el.style.display = 'block'));
          clonedDoc.querySelectorAll('.pencil-marks')
            .forEach(el => (el.style.display = 'none'));
        }
      });

      const emptyImgData = emptyCanvas.toDataURL('image/png');
      const filledImgData = filledCanvas.toDataURL('image/png');

      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      // Get settings with defaults
      const layout = pdfSettings?.layout || 'stacked';
      const gridScale = (pdfSettings?.gridScale || 80) / 100;
      const fontSizeSetting = pdfSettings?.fontSize || 'medium';
      const numColumns = pdfSettings?.clueColumns || 3;

      // Font sizes based on setting
      const fontSizeMap = { small: 7, medium: 9, large: 11 };
      const fontSize = fontSizeMap[fontSizeSetting];
      const titleFontSize = fontSize + 2;
      const lineHeight = fontSize * 0.45;
      const titleLineHeight = titleFontSize * 0.45;

      const PAGE_MARGIN_X = 10;
      const PAGE_MARGIN_Y = 20;
      const PAGE_BOTTOM = 285;
      const COLUMN_GAP = 4;

      const isSideBySide = layout === 'side-by-side';
      const aspect = emptyCanvas.width / emptyCanvas.height;

      let imgWidth, imgHeight, imgX, clueStartX, clueAreaWidth;

      if (isSideBySide) {
        // Side-by-side: grid on left, clues on right
        const gridAreaWidth = (pageWidth - PAGE_MARGIN_X * 2) * 0.45 * gridScale;
        imgWidth = Math.min(gridAreaWidth, (pageHeight - 40) * aspect);
        imgHeight = imgWidth / aspect;
        imgX = PAGE_MARGIN_X;
        clueStartX = PAGE_MARGIN_X + imgWidth + 5;
        clueAreaWidth = pageWidth - clueStartX - PAGE_MARGIN_X;
      } else {
        // Stacked: grid centered above clues
        const maxWidth = (pageWidth - 20) * gridScale;
        const maxHeight = (pageHeight - 40) * 0.5; // Leave room for clues
        imgWidth = maxWidth;
        imgHeight = imgWidth / aspect;
        if (imgHeight > maxHeight) {
          imgHeight = maxHeight;
          imgWidth = imgHeight * aspect;
        }
        imgX = (pageWidth - imgWidth) / 2;
        clueStartX = PAGE_MARGIN_X;
        clueAreaWidth = pageWidth - PAGE_MARGIN_X * 2;
      }

      const columnWidth = (clueAreaWidth - COLUMN_GAP * (numColumns - 1)) / numColumns;

      // Filter out duplicate words, keeping the first occurrence
      const uniqueAcross = acrossWords?.filter((item, index, self) =>
        index === self.findIndex(w => w.word === item.word)
      ) || [];

      const uniqueDown = downWords?.filter((item, index, self) =>
        index === self.findIndex(w => w.word === item.word)
      ) || [];

      // Build clue items for a section
      const buildClueItems = (words, title, renderText) => {
        const items = [];
        if (words.length) {
          items.push({ type: 'title', text: title });
          words.forEach(item => items.push({ type: 'clue', text: renderText(item) }));
        }
        return items;
      };

      // Build combined clue items for both across and down
      const buildAllClues = (acrossRenderText, downRenderText) => {
        return [
          ...buildClueItems(uniqueAcross, 'Across', acrossRenderText),
          ...buildClueItems(uniqueDown, 'Down', downRenderText)
        ];
      };

      // Get height of an item
      const getItemHeight = (item) => {
        const isTitle = item.type === 'title';
        pdf.setFontSize(isTitle ? titleFontSize : fontSize);
        const lines = pdf.splitTextToSize(item.text, columnWidth - 4);
        return lines.length * (isTitle ? titleLineHeight : lineHeight) + (isTitle ? 3 : 1);
      };

      // Calculate if all clues fit in columns starting at startY
      const calculateAllCluesHeight = (allItems, startY) => {
        const columnHeights = Array(numColumns).fill(0);
        const maxColumnHeight = PAGE_BOTTOM - startY;
        let currentColumn = 0;
        let currentY = 0;

        for (const item of allItems) {
          const itemHeight = getItemHeight(item);

          if (currentY + itemHeight > maxColumnHeight) {
            // Move to next column
            columnHeights[currentColumn] = currentY;
            currentColumn++;
            if (currentColumn >= numColumns) {
              return { fits: false };
            }
            currentY = 0;
          }
          currentY += itemHeight;
        }
        columnHeights[currentColumn] = currentY;

        return { fits: true, maxHeight: Math.max(...columnHeights) };
      };

      // Render all clues in columns - guarantees all items are rendered
      const renderAllClues = (allItems, startY, startX = clueStartX) => {
        let currentColumn = 0;
        let currentY = startY;
        let pageStartY = startY;

        // Calculate x positions for columns
        const colX = Array(numColumns).fill(0).map((_, i) =>
          startX + i * (columnWidth + COLUMN_GAP)
        );

        for (let i = 0; i < allItems.length; i++) {
          const item = allItems[i];
          const isTitle = item.type === 'title';
          const isDownTitle = isTitle && item.text === 'Down';
          const itemHeight = getItemHeight(item);

          // Add extra gap before "Down" section
          const extraGap = isDownTitle ? 4 : 0;

          // Check if need to move to next column or page
          if (currentY + extraGap + itemHeight > PAGE_BOTTOM && currentY > pageStartY) {
            // Only move to next column if we've rendered something in current column
            currentColumn++;
            if (currentColumn >= numColumns) {
              // All columns used, add new page
              pdf.addPage();
              currentColumn = 0;
              pageStartY = PAGE_MARGIN_Y;
            }
            currentY = pageStartY;
          }

          // Add extra gap before "Down" section
          if (isDownTitle) {
            currentY += extraGap;
          }

          // Render the item
          pdf.setFontSize(isTitle ? titleFontSize : fontSize);
          pdf.setFont(undefined, isTitle ? 'bold' : 'normal');
          const lines = pdf.splitTextToSize(item.text, columnWidth - 2);
          pdf.text(lines, colX[currentColumn], currentY);
          currentY += itemHeight;
        }
      };

      // Calculate clue start position based on layout
      const clueStartY = isSideBySide ? 25 : (25 + imgHeight + 5);
      const acrossRenderText = ({ number, word }) => `${number}. ${clues.across[word] || ''}`;
      const downRenderText = ({ number, word }) => `${number}. ${clues.down[word] || ''}`;

      const acrossClues = buildClueItems(uniqueAcross, 'Across', acrossRenderText);
      const downClues = buildClueItems(uniqueDown, 'Down', downRenderText);
      const allClues = [...acrossClues, ...downClues];
      const cluesResult = calculateAllCluesHeight(allClues, clueStartY);

      // Puzzle page
      pdf.setFontSize(16);
      pdf.text(filename, pageWidth / 2, 12, { align: 'center' });
      pdf.addImage(emptyImgData, 'PNG', imgX, 20, imgWidth, imgHeight);

      if (cluesResult.fits) {
        // Render all clues on same page as grid
        renderAllClues(allClues, clueStartY);
      } else {
        // Render Across and Down on separate pages
        pdf.addPage();
        pdf.setFontSize(14);
        pdf.text('Across', pageWidth / 2, 12, { align: 'center' });
        renderAllClues(acrossClues.slice(1), PAGE_MARGIN_Y, PAGE_MARGIN_X);

        pdf.addPage();
        pdf.setFontSize(14);
        pdf.text('Down', pageWidth / 2, 12, { align: 'center' });
        renderAllClues(downClues.slice(1), PAGE_MARGIN_Y, PAGE_MARGIN_X);
      }

      // Answer Key page
      pdf.addPage();
      pdf.setFontSize(16);
      pdf.text(`${filename} - Answer Key`, pageWidth / 2, 12, { align: 'center' });
      pdf.addImage(filledImgData, 'PNG', imgX, 20, imgWidth, imgHeight);

      const answerAcrossRenderText = ({ number, word }) => `${number}. ${getDisplayName(word)}`;
      const answerDownRenderText = ({ number, word }) => `${number}. ${getDisplayName(word)}`;

      const answerAcrossClues = buildClueItems(uniqueAcross, 'Across', answerAcrossRenderText);
      const answerDownClues = buildClueItems(uniqueDown, 'Down', answerDownRenderText);
      const answerAllClues = [...answerAcrossClues, ...answerDownClues];
      const answerCluesResult = calculateAllCluesHeight(answerAllClues, clueStartY);

      if (answerCluesResult.fits) {
        renderAllClues(answerAllClues, clueStartY);
      } else {
        // Render Across and Down answers on separate pages
        pdf.addPage();
        pdf.setFontSize(14);
        pdf.text('Across Answers', pageWidth / 2, 12, { align: 'center' });
        renderAllClues(answerAcrossClues.slice(1), PAGE_MARGIN_Y, PAGE_MARGIN_X);

        pdf.addPage();
        pdf.setFontSize(14);
        pdf.text('Down Answers', pageWidth / 2, 12, { align: 'center' });
        renderAllClues(answerDownClues.slice(1), PAGE_MARGIN_Y, PAGE_MARGIN_X);
      }

      // Open preview in new tab instead of direct download
      const pdfBlob = pdf.output('blob');
      const pdfUrl = URL.createObjectURL(pdfBlob);
      const newWindow = window.open(pdfUrl, '_blank');

      if (!newWindow || newWindow.closed || typeof newWindow.closed === 'undefined') {
        // Popup was blocked, fall back to direct download
        alert('Popup blocked. The PDF will be downloaded instead.');
        pdf.save(`${filename}.pdf`);
        URL.revokeObjectURL(pdfUrl);
      }
    } catch (err) {
      alert('Failed to export PDF: ' + err.message);
    }
  };

  const updateSetting = (key, value) => {
    setPdfSettings(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="export-panel">
      <h3>Save / Export</h3>
      <div className="export-buttons">
        <button onClick={handleSave} disabled={disabled || !grid}>
          Save to JSON
        </button>
        <button onClick={handleLoad}>
          Load from JSON
        </button>
        <button onClick={handleExportWords} disabled={disabled || !grid}>
          Export Words
        </button>
      </div>

      <div className="pdf-export-section">
        <button
          className="pdf-settings-toggle"
          onClick={() => setShowPdfSettings(!showPdfSettings)}
        >
          {showPdfSettings ? '▼' : '▶'} PDF Settings
        </button>

        {showPdfSettings && (
          <div className="pdf-settings">
            <label>
              Layout:
              <select
                value={pdfSettings?.layout || 'stacked'}
                onChange={(e) => updateSetting('layout', e.target.value)}
              >
                <option value="stacked">Grid above clues</option>
                <option value="side-by-side">Side by side</option>
              </select>
            </label>

            <label>
              Grid Size: {pdfSettings?.gridScale || 80}%
              <input
                type="range"
                min="30"
                max="100"
                value={pdfSettings?.gridScale || 80}
                onChange={(e) => updateSetting('gridScale', parseInt(e.target.value))}
              />
            </label>

            <label>
              Font Size:
              <select
                value={pdfSettings?.fontSize || 'medium'}
                onChange={(e) => updateSetting('fontSize', e.target.value)}
              >
                <option value="small">Small</option>
                <option value="medium">Medium</option>
                <option value="large">Large</option>
              </select>
            </label>

            <label>
              Clue Columns:
              <select
                value={pdfSettings?.clueColumns || 3}
                onChange={(e) => updateSetting('clueColumns', parseInt(e.target.value))}
              >
                <option value="1">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4</option>
              </select>
            </label>
          </div>
        )}

        <button onClick={handleExportPDF} disabled={disabled || !grid}>
          Export PDF
        </button>
      </div>
    </div>
  );
}

export default ExportPanel;
