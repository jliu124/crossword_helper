import { useState, useEffect, useCallback } from 'react';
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
  const [showModal, setShowModal] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [filename, setFilename] = useState('crossword');
  const [cachedCanvases, setCachedCanvases] = useState(null);

  const getDisplayName = (word) => displayNames?.[word] || word;

  // === HELPER: Rebuild placements from the grid ===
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
    const fname = prompt('Enter filename:', 'crossword');
    if (!fname) return;

    const allWords = new Set();
    acrossWords?.forEach(({ word }) => allWords.add(word));
    downWords?.forEach(({ word }) => allWords.add(word));

    const updatedPlacements = getPlacementsFromGrid();

    const updatedDisplayNames = { ...displayNames };
    allWords.forEach((word) => {
      if (!updatedDisplayNames[word]) {
        updatedDisplayNames[word] = word;
      }
    });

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
    a.download = `${fname}.json`;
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

    const fname = prompt('Enter filename:', 'wordlist');
    if (!fname) return;

    const text = Array.from(allWords).join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `${fname}.txt`;
    a.click();

    URL.revokeObjectURL(url);
  };

  // === GENERATE PDF (returns blob URL) ===
  const generatePDF = useCallback(async (emptyImgData, filledImgData, emptyCanvas) => {
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    // Get settings with defaults
    const layout = pdfSettings?.layout || 'stacked';
    const gridScale = (pdfSettings?.gridScale || 80) / 100;
    const fontSizeSetting = pdfSettings?.fontSize || 'medium';
    const numColumns = pdfSettings?.clueColumns || 3;
    const cluesOnSamePage = pdfSettings?.cluesOnSamePage !== false;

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
      const gridAreaWidth = (pageWidth - PAGE_MARGIN_X * 2) * 0.5 * gridScale;
      imgWidth = Math.min(gridAreaWidth, (pageHeight - 40) * aspect);
      imgHeight = imgWidth / aspect;
      imgX = PAGE_MARGIN_X;
      clueStartX = PAGE_MARGIN_X + imgWidth + 5;
      clueAreaWidth = pageWidth - clueStartX - PAGE_MARGIN_X;
    } else {
      const maxWidth = (pageWidth - 20) * gridScale;
      // If clues on same page, limit grid height to leave room; otherwise use more space
      const maxHeight = cluesOnSamePage ? (pageHeight - 40) * 0.55 : (pageHeight - 40) * 0.85;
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

    // Full page width for clue-only pages
    const fullPageClueWidth = pageWidth - PAGE_MARGIN_X * 2;

    // Calculate column width for a given area width
    const getColumnWidth = (areaWidth) =>
      (areaWidth - COLUMN_GAP * (numColumns - 1)) / numColumns;

    const columnWidth = getColumnWidth(clueAreaWidth);

    const uniqueAcross = acrossWords?.filter((item, index, self) =>
      index === self.findIndex(w => w.word === item.word)
    ) || [];

    const uniqueDown = downWords?.filter((item, index, self) =>
      index === self.findIndex(w => w.word === item.word)
    ) || [];

    const buildClueItems = (words, title, renderText) => {
      const items = [];
      if (words.length) {
        items.push({ type: 'title', text: title });
        words.forEach(item => items.push({ type: 'clue', text: renderText(item) }));
      }
      return items;
    };

    const getItemHeight = (item, colWidth = columnWidth) => {
      const isTitle = item.type === 'title';
      pdf.setFontSize(isTitle ? titleFontSize : fontSize);
      const lines = pdf.splitTextToSize(item.text, colWidth - 4);
      return lines.length * (isTitle ? titleLineHeight : lineHeight) + (isTitle ? 3 : 1);
    };

    const calculateAllCluesHeight = (allItems, startY, areaWidth = clueAreaWidth) => {
      const colWidth = getColumnWidth(areaWidth);
      const columnHeights = Array(numColumns).fill(0);
      const maxColumnHeight = PAGE_BOTTOM - startY;
      let currentColumn = 0;
      let currentY = 0;

      for (const item of allItems) {
        const itemHeight = getItemHeight(item, colWidth);
        if (currentY + itemHeight > maxColumnHeight) {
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

    const renderAllClues = (allItems, startY, startX = clueStartX, areaWidth = clueAreaWidth) => {
      const colWidth = getColumnWidth(areaWidth);
      let currentColumn = 0;
      let currentY = startY;
      let pageStartY = startY;

      const colX = Array(numColumns).fill(0).map((_, i) =>
        startX + i * (colWidth + COLUMN_GAP)
      );

      for (let i = 0; i < allItems.length; i++) {
        const item = allItems[i];
        const isTitle = item.type === 'title';
        const isDownTitle = isTitle && item.text === 'Down';
        const itemHeight = getItemHeight(item, colWidth);
        const extraGap = isDownTitle ? 4 : 0;

        if (currentY + extraGap + itemHeight > PAGE_BOTTOM && currentY > pageStartY) {
          currentColumn++;
          if (currentColumn >= numColumns) {
            pdf.addPage();
            currentColumn = 0;
            pageStartY = PAGE_MARGIN_Y;
          }
          currentY = pageStartY;
        }

        if (isDownTitle) {
          currentY += extraGap;
        }

        pdf.setFontSize(isTitle ? titleFontSize : fontSize);
        pdf.setFont(undefined, isTitle ? 'bold' : 'normal');
        const lines = pdf.splitTextToSize(item.text, colWidth - 2);
        pdf.text(lines, colX[currentColumn], currentY);
        currentY += itemHeight;
      }
    };

    // For stacked layout, clues go below grid using full width
    // For side-by-side, clues go next to grid using remaining width
    const clueStartY = isSideBySide ? 25 : (20 + imgHeight + 5);

    // Build clue text
    const acrossRenderText = ({ number, word }) => `${number}. ${clues.across[word] || ''}`;
    const downRenderText = ({ number, word }) => `${number}. ${clues.down[word] || ''}`;

    const acrossClues = buildClueItems(uniqueAcross, 'Across', acrossRenderText);
    const downClues = buildClueItems(uniqueDown, 'Down', downRenderText);
    const allClues = [...acrossClues, ...downClues];

    // Check if clues fit on same page as grid (only if setting enabled)
    const cluesResult = cluesOnSamePage
      ? calculateAllCluesHeight(allClues, clueStartY, clueAreaWidth)
      : { fits: false };

    // Puzzle page
    pdf.setFontSize(16);
    pdf.text(filename, pageWidth / 2, 12, { align: 'center' });
    pdf.addImage(emptyImgData, 'PNG', imgX, 20, imgWidth, imgHeight);

    if (cluesOnSamePage && cluesResult.fits) {
      // Render clues on same page as grid
      renderAllClues(allClues, clueStartY, clueStartX, clueAreaWidth);
    } else {
      // Render all clues together on a new full-width page
      pdf.addPage();
      pdf.setFontSize(14);
      pdf.text('Clues', pageWidth / 2, 12, { align: 'center' });
      renderAllClues(allClues, PAGE_MARGIN_Y + 5, PAGE_MARGIN_X, fullPageClueWidth);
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
    const answerCluesResult = cluesOnSamePage
      ? calculateAllCluesHeight(answerAllClues, clueStartY, clueAreaWidth)
      : { fits: false };

    if (cluesOnSamePage && answerCluesResult.fits) {
      // Render answers on same page as grid
      renderAllClues(answerAllClues, clueStartY, clueStartX, clueAreaWidth);
    } else {
      // Render all answers together on a new full-width page
      pdf.addPage();
      pdf.setFontSize(14);
      pdf.text('Answers', pageWidth / 2, 12, { align: 'center' });
      renderAllClues(answerAllClues, PAGE_MARGIN_Y + 5, PAGE_MARGIN_X, fullPageClueWidth);
    }

    return pdf;
  }, [pdfSettings, filename, acrossWords, downWords, clues, displayNames, getDisplayName]);

  // Capture canvases when modal opens
  const captureCanvases = useCallback(async () => {
    if (!gridRef?.current) return null;

    const emptyCanvas = await html2canvas(gridRef.current, {
      backgroundColor: '#ffffff',
      scale: 2,
      onclone: (clonedDoc) => {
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
        clonedDoc.querySelectorAll('.cell-letter')
          .forEach(el => (el.style.display = 'block'));
        clonedDoc.querySelectorAll('.pencil-marks')
          .forEach(el => (el.style.display = 'none'));
      }
    });

    return {
      emptyCanvas,
      filledCanvas,
      emptyImgData: emptyCanvas.toDataURL('image/png'),
      filledImgData: filledCanvas.toDataURL('image/png')
    };
  }, [gridRef]);

  // Generate preview
  const generatePreview = useCallback(async () => {
    if (!cachedCanvases) return;

    setIsGenerating(true);
    try {
      const pdf = await generatePDF(
        cachedCanvases.emptyImgData,
        cachedCanvases.filledImgData,
        cachedCanvases.emptyCanvas
      );

      // Clean up old URL
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }

      const blob = pdf.output('blob');
      const url = URL.createObjectURL(blob);
      setPreviewUrl(url);
    } catch (err) {
      console.error('Failed to generate preview:', err);
    }
    setIsGenerating(false);
  }, [cachedCanvases, generatePDF, previewUrl]);

  // Open modal and capture canvases
  const handleOpenModal = async () => {
    if (!gridRef?.current) {
      alert('No crossword grid to export');
      return;
    }

    setShowModal(true);
    setIsGenerating(true);

    try {
      const canvases = await captureCanvases();
      setCachedCanvases(canvases);
    } catch (err) {
      alert('Failed to capture grid: ' + err.message);
      setShowModal(false);
    }
    setIsGenerating(false);
  };

  // Generate preview when canvases are ready or settings change
  useEffect(() => {
    if (showModal && cachedCanvases) {
      generatePreview();
    }
  }, [showModal, cachedCanvases, pdfSettings, filename]);

  // Cleanup on modal close
  const handleCloseModal = () => {
    setShowModal(false);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    setCachedCanvases(null);
  };

  // Download PDF
  const handleDownload = async () => {
    if (!cachedCanvases) return;

    try {
      const pdf = await generatePDF(
        cachedCanvases.emptyImgData,
        cachedCanvases.filledImgData,
        cachedCanvases.emptyCanvas
      );
      pdf.save(`${filename}.pdf`);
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
        <button onClick={handleOpenModal} disabled={disabled || !grid}>
          Export PDF
        </button>
        <button onClick={handleExportWords} disabled={disabled || !grid}>
          Export Words
        </button>
      </div>

      {showModal && (
        <div className="pdf-modal-overlay" onClick={handleCloseModal}>
          <div className="pdf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="pdf-modal-header">
              <h3>Export PDF</h3>
              <button className="close-btn" onClick={handleCloseModal}>×</button>
            </div>

            <div className="pdf-modal-content">
              <div className="pdf-settings-panel">
                <label>
                  Filename:
                  <input
                    type="text"
                    value={filename}
                    onChange={(e) => setFilename(e.target.value)}
                  />
                </label>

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

                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={pdfSettings?.cluesOnSamePage !== false}
                    onChange={(e) => updateSetting('cluesOnSamePage', e.target.checked)}
                  />
                  Clues on same page
                </label>

                <button
                  className="download-btn"
                  onClick={handleDownload}
                  disabled={isGenerating}
                >
                  {isGenerating ? 'Generating...' : 'Download PDF'}
                </button>
              </div>

              <div className="pdf-preview-panel">
                {isGenerating && !previewUrl ? (
                  <div className="pdf-preview-loading">Generating preview...</div>
                ) : previewUrl ? (
                  <iframe
                    src={previewUrl}
                    title="PDF Preview"
                    className="pdf-preview-iframe"
                  />
                ) : (
                  <div className="pdf-preview-loading">No preview available</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ExportPanel;
