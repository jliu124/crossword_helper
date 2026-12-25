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
  const [isSaving, setIsSaving] = useState(false);
  const [filename, setFilename] = useState('crossword');
  const [cachedCanvases, setCachedCanvases] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  const getDisplayName = (word) => displayNames?.[word] || word;

  // Helper to download a blob with multiple fallback methods
  const downloadBlob = (blob, downloadFilename) => {
    // Method 1: Use anchor tag with blob URL (most reliable)
    try {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = downloadFilename;
      a.style.display = 'none';
      document.body.appendChild(a);

      // Use setTimeout to ensure the click registers in all browsers
      setTimeout(() => {
        a.click();
        document.body.removeChild(a);
        // Clean up after a delay
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      }, 100);

      return true;
    } catch (err) {
      console.error('Blob download method failed:', err);
    }

    // Method 2: Try using navigator.msSaveBlob for older IE/Edge
    if (navigator.msSaveBlob) {
      try {
        navigator.msSaveBlob(blob, downloadFilename);
        return true;
      } catch (err) {
        console.error('msSaveBlob method failed:', err);
      }
    }

    return false;
  };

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
  const handleSave = async () => {
    if (isSaving) return;

    setIsSaving(true);
    setErrorMessage(null);

    try {
      // Use prompt, but fall back to default if blocked
      let fname;
      try {
        fname = prompt('Enter filename:', 'crossword');
      } catch {
        fname = 'crossword';
      }

      // If user cancelled, abort save
      if (fname === null) {
        setIsSaving(false);
        return;
      }

      // If empty, use default
      if (!fname || fname.trim() === '') {
        fname = 'crossword';
      }

      // Build data object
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

      // Use setTimeout to allow UI to update before potentially heavy operations
      await new Promise(resolve => setTimeout(resolve, 50));

      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: 'application/json' });

      const success = downloadBlob(blob, `${fname}.json`);

      if (!success) {
        // Last resort: show data in a new window for manual copy
        const dataUrl = `data:application/json;charset=utf-8,${encodeURIComponent(json)}`;
        const newWindow = window.open(dataUrl, '_blank');
        if (!newWindow) {
          throw new Error('Could not download file. Please check if popups are blocked.');
        }
      }
    } catch (err) {
      console.error('Save error:', err);
      setErrorMessage('Failed to save: ' + (err.message || 'Unknown error'));
      alert('Failed to save: ' + (err.message || 'Unknown error. Please try again or use a different browser.'));
    } finally {
      setIsSaving(false);
    }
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
  const handleExportWords = async () => {
    if (isSaving) return;

    setIsSaving(true);
    setErrorMessage(null);

    try {
      const allWords = new Set();
      acrossWords?.forEach(({ word }) => allWords.add(getDisplayName(word)));
      downWords?.forEach(({ word }) => allWords.add(getDisplayName(word)));

      if (allWords.size === 0) {
        alert('No words to export');
        setIsSaving(false);
        return;
      }

      let fname;
      try {
        fname = prompt('Enter filename:', 'wordlist');
      } catch {
        fname = 'wordlist';
      }

      // If user cancelled, abort
      if (fname === null) {
        setIsSaving(false);
        return;
      }

      if (!fname || fname.trim() === '') {
        fname = 'wordlist';
      }

      const text = Array.from(allWords).join('\n');
      const blob = new Blob([text], { type: 'text/plain' });

      const success = downloadBlob(blob, `${fname}.txt`);

      if (!success) {
        // Last resort: show data in a new window for manual copy
        const dataUrl = `data:text/plain;charset=utf-8,${encodeURIComponent(text)}`;
        const newWindow = window.open(dataUrl, '_blank');
        if (!newWindow) {
          throw new Error('Could not download file. Please check if popups are blocked.');
        }
      }
    } catch (err) {
      console.error('Export words error:', err);
      setErrorMessage('Failed to export: ' + (err.message || 'Unknown error'));
      alert('Failed to export: ' + (err.message || 'Unknown error'));
    } finally {
      setIsSaving(false);
    }
  };

  // === GENERATE PDF (returns blob URL) ===
  const generatePDF = useCallback(async (emptyImgData, filledImgData, emptyCanvas) => {
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    // Get settings with defaults
    const layout = pdfSettings?.layout || 'same-page';
    const gridScale = (pdfSettings?.gridScale || 80) / 100;
    const fontSizeSetting = pdfSettings?.fontSize || 'medium';
    const numColumns = pdfSettings?.clueColumns || 3;
    const cluesOnSamePage = layout === 'same-page';

    // Font sizes based on setting (in points)
    const fontSizeMap = { small: 8, medium: 10, large: 12 };
    const fontSize = fontSizeMap[fontSizeSetting];
    const titleFontSize = fontSize + 2;
    // Line height in mm (font size in pt * 0.35 converts to mm, then add spacing)
    const lineHeight = fontSize * 0.4;
    const titleLineHeight = titleFontSize * 0.5;

    const PAGE_MARGIN_X = 10;
    const PAGE_MARGIN_Y = 20;
    const PAGE_BOTTOM = 285;
    const COLUMN_GAP = 4;

    const aspect = emptyCanvas.width / emptyCanvas.height;

    // Grid sizing - larger when clues are on separate page
    const maxWidth = (pageWidth - 20) * gridScale;
    const maxHeight = cluesOnSamePage ? (pageHeight - 40) * 0.55 : (pageHeight - 40) * 0.9;

    let imgWidth = maxWidth;
    let imgHeight = imgWidth / aspect;
    if (imgHeight > maxHeight) {
      imgHeight = maxHeight;
      imgWidth = imgHeight * aspect;
    }

    const imgX = (pageWidth - imgWidth) / 2;
    const clueStartX = PAGE_MARGIN_X;
    const clueAreaWidth = pageWidth - PAGE_MARGIN_X * 2;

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
      return lines.length * (isTitle ? titleLineHeight : lineHeight) + (isTitle ? 4 : 2);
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

    // Clues start below the grid
    const clueStartY = 20 + imgHeight + 5;

    // Build clue text with word length in parentheses
    const acrossRenderText = ({ number, word }) => `${number}. ${clues.across[word] || ''} (${word.length})`;
    const downRenderText = ({ number, word }) => `${number}. ${clues.down[word] || ''} (${word.length})`;

    const acrossClues = buildClueItems(uniqueAcross, 'Across', acrossRenderText);
    const downClues = buildClueItems(uniqueDown, 'Down', downRenderText);
    const allClues = [...acrossClues, ...downClues];

    // Puzzle page
    pdf.setFontSize(16);
    pdf.text(filename, pageWidth / 2, 12, { align: 'center' });
    pdf.addImage(emptyImgData, 'PNG', imgX, 20, imgWidth, imgHeight);

    if (cluesOnSamePage) {
      // Start clues on same page as grid (will overflow to new pages if needed)
      renderAllClues(allClues, clueStartY, clueStartX, clueAreaWidth);
    } else {
      // Render all clues on a separate full-width page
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

    if (cluesOnSamePage) {
      // Start answers on same page as grid (will overflow to new pages if needed)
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

    // Calculate appropriate scale based on grid size to prevent memory issues
    // Large grids (>30 cells) use lower scale to prevent crashes
    const gridCells = (gridWidth || 15) * (gridHeight || 15);
    let scale = 2;
    if (gridCells > 900) {
      scale = 1; // Very large grids
    } else if (gridCells > 400) {
      scale = 1.5; // Medium-large grids
    }

    const canvasOptions = {
      backgroundColor: '#ffffff',
      scale,
      useCORS: true,
      allowTaint: false,
      logging: false,
      // Increase timeout for slower devices
      timeout: 30000,
    };

    try {
      // Add a small delay to let UI update
      await new Promise(resolve => setTimeout(resolve, 100));

      const emptyCanvas = await html2canvas(gridRef.current, {
        ...canvasOptions,
        onclone: (clonedDoc) => {
          clonedDoc.querySelectorAll('.cell-letter')
            .forEach(el => (el.style.display = 'none'));
          clonedDoc.querySelectorAll('.pencil-marks')
            .forEach(el => (el.style.display = 'none'));
        }
      });

      // Small delay between captures to prevent memory pressure
      await new Promise(resolve => setTimeout(resolve, 100));

      const filledCanvas = await html2canvas(gridRef.current, {
        ...canvasOptions,
        onclone: (clonedDoc) => {
          clonedDoc.querySelectorAll('.cell-letter')
            .forEach(el => (el.style.display = 'block'));
          clonedDoc.querySelectorAll('.pencil-marks')
            .forEach(el => (el.style.display = 'none'));
        }
      });

      if (!emptyCanvas || !filledCanvas) {
        throw new Error('Canvas capture returned empty result');
      }

      // Convert to data URLs with error handling
      let emptyImgData, filledImgData;
      try {
        emptyImgData = emptyCanvas.toDataURL('image/png');
        filledImgData = filledCanvas.toDataURL('image/png');
      } catch (dataUrlErr) {
        // Some browsers may have security restrictions on toDataURL
        console.error('toDataURL error:', dataUrlErr);
        throw new Error('Could not convert grid to image. This may be a browser security restriction.');
      }

      return {
        emptyCanvas,
        filledCanvas,
        emptyImgData,
        filledImgData
      };
    } catch (err) {
      console.error('html2canvas error:', err);

      // Provide more helpful error messages
      let errorMsg = 'Failed to capture grid image';
      if (err.message?.includes('SecurityError') || err.message?.includes('security')) {
        errorMsg = 'Browser security prevented image capture. Try using Chrome or Firefox.';
      } else if (err.message?.includes('memory') || err.message?.includes('Memory')) {
        errorMsg = 'Not enough memory to capture large grid. Try reducing grid size.';
      } else if (err.message) {
        errorMsg += ': ' + err.message;
      }

      throw new Error(errorMsg);
    }
  }, [gridRef, gridWidth, gridHeight]);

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

      const blob = pdf.output('blob');
      const url = URL.createObjectURL(blob);

      // Clean up old URL and set new one
      setPreviewUrl(oldUrl => {
        if (oldUrl) URL.revokeObjectURL(oldUrl);
        return url;
      });
    } catch (err) {
      console.error('Failed to generate preview:', err);
      // Don't show alert for preview failures, just log them
      // The download button will still work
    }
    setIsGenerating(false);
  }, [cachedCanvases, generatePDF]);

  // Open modal and capture canvases
  const handleOpenModal = async () => {
    if (!gridRef?.current) {
      alert('No crossword grid to export');
      return;
    }

    setShowModal(true);
    setIsGenerating(true);
    setErrorMessage(null);

    try {
      // Create a timeout promise
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Operation timed out. The grid may be too large.')), 60000);
      });

      // Race between capture and timeout
      const canvases = await Promise.race([
        captureCanvases(),
        timeoutPromise
      ]);

      if (!canvases) {
        throw new Error('Could not capture grid image');
      }
      setCachedCanvases(canvases);
    } catch (err) {
      console.error('Failed to capture grid:', err);

      const errorMsg = err.message || 'Unknown error';
      setErrorMessage(errorMsg);

      // Show a more helpful alert
      let alertMsg = 'Failed to capture grid for PDF export.\n\n';
      if (errorMsg.includes('timeout') || errorMsg.includes('timed out')) {
        alertMsg += 'The operation took too long. Try:\n- Using a smaller grid\n- Closing other browser tabs\n- Using Chrome browser';
      } else if (errorMsg.includes('memory')) {
        alertMsg += 'Not enough memory available. Try:\n- Using a smaller grid\n- Closing other browser tabs\n- Refreshing the page';
      } else if (errorMsg.includes('security')) {
        alertMsg += 'Browser security restriction. Try:\n- Using Chrome or Firefox\n- Disabling browser extensions';
      } else {
        alertMsg += 'Error: ' + errorMsg + '\n\nTry refreshing the page or using a different browser.';
      }

      alert(alertMsg);
      setShowModal(false);
    }
    setIsGenerating(false);
  };

  // Generate preview when canvases are ready or settings change
  useEffect(() => {
    if (showModal && cachedCanvases) {
      generatePreview();
    }
  }, [showModal, cachedCanvases, generatePreview]);

  // Cleanup on modal close
  const handleCloseModal = () => {
    setShowModal(false);
    setErrorMessage(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    setCachedCanvases(null);
  };

  // Download PDF
  const handleDownload = async () => {
    if (!cachedCanvases || isGenerating) return;

    setIsGenerating(true);
    setErrorMessage(null);

    try {
      // Small delay to let UI update
      await new Promise(resolve => setTimeout(resolve, 50));

      const pdf = await generatePDF(
        cachedCanvases.emptyImgData,
        cachedCanvases.filledImgData,
        cachedCanvases.emptyCanvas
      );

      // Try multiple download methods for browser compatibility
      const pdfFilename = `${filename || 'crossword'}.pdf`;

      let downloadSuccess = false;

      // Method 1: Create blob and use anchor tag (most reliable)
      try {
        const blob = pdf.output('blob');
        downloadSuccess = downloadBlob(blob, pdfFilename);
      } catch (blobErr) {
        console.error('Blob method failed:', blobErr);
      }

      // Method 2: Fallback to pdf.save() if blob method fails
      if (!downloadSuccess) {
        try {
          pdf.save(pdfFilename);
          downloadSuccess = true;
        } catch (saveErr) {
          console.error('pdf.save() method failed:', saveErr);
        }
      }

      // Method 3: Last resort - open in new tab
      if (!downloadSuccess) {
        try {
          const dataUri = pdf.output('datauristring');
          const newWindow = window.open();
          if (newWindow) {
            newWindow.document.write(`
              <!DOCTYPE html>
              <html>
              <head><title>${pdfFilename}</title></head>
              <body style="margin:0;padding:0;">
                <iframe src="${dataUri}" frameborder="0" style="border:0; position:absolute; top:0; left:0; width:100%; height:100%;" allowfullscreen></iframe>
              </body>
              </html>
            `);
            newWindow.document.close();
            downloadSuccess = true;
          }
        } catch (windowErr) {
          console.error('New window method failed:', windowErr);
        }
      }

      if (!downloadSuccess) {
        throw new Error('All download methods failed. Please try a different browser or disable popup blockers.');
      }
    } catch (err) {
      console.error('PDF export error:', err);
      const errorMsg = 'Failed to export PDF: ' + (err.message || 'Unknown error');
      setErrorMessage(errorMsg);
      alert(errorMsg + '\n\nTry using Chrome browser or disabling browser extensions.');
    } finally {
      setIsGenerating(false);
    }
  };

  const updateSetting = (key, value) => {
    setPdfSettings(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="export-panel">
      <h3>Save / Export</h3>
      <div className="export-buttons">
        <button onClick={handleSave} disabled={disabled || !grid || isSaving}>
          {isSaving ? 'Saving...' : 'Save to JSON'}
        </button>
        <button onClick={handleLoad} disabled={isSaving}>
          Load from JSON
        </button>
        <button onClick={handleOpenModal} disabled={disabled || !grid || isSaving}>
          Export PDF
        </button>
        <button onClick={handleExportWords} disabled={disabled || !grid || isSaving}>
          Export Words
        </button>
      </div>
      {errorMessage && (
        <p className="export-error" style={{ color: '#c00', fontSize: '0.85em', marginTop: '0.5em' }}>
          {errorMessage}
        </p>
      )}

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
                    value={pdfSettings?.layout || 'same-page'}
                    onChange={(e) => updateSetting('layout', e.target.value)}
                  >
                    <option value="same-page">Grid + clues together</option>
                    <option value="separate">Separate pages</option>
                  </select>
                </label>

                <label>
                  Grid Size (%):
                  <input
                    type="number"
                    min="30"
                    max="100"
                    value={pdfSettings?.gridScale || 80}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 30;
                      updateSetting('gridScale', Math.min(100, Math.max(30, val)));
                    }}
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
                  <div className="pdf-preview-loading">
                    <div>Generating preview...</div>
                    <div style={{ fontSize: '0.85em', marginTop: '0.5em', opacity: 0.7 }}>
                      This may take a moment for large grids
                    </div>
                  </div>
                ) : errorMessage ? (
                  <div className="pdf-preview-loading" style={{ color: '#c00' }}>
                    {errorMessage}
                  </div>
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
