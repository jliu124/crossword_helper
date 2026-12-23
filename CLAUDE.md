# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A React-based crossword puzzle creator and editor. Users input a word list, the app generates a crossword grid, and they can edit clues, manually adjust cells, and export to PDF/JSON.

## Commands

```bash
npm run dev      # Start Vite dev server with HMR
npm run build    # Production build
npm run preview  # Preview production build
```

No test or lint configuration exists.

## Architecture

**Stack:** React 19 + Vite 7, html2canvas + jsPDF for export

**Data Flow:**
1. `WordInput.jsx` → validates/deduplicates words
2. `App.jsx` calls `generateCrossword()` from `utils/crosswordGenerator.js`
3. `numberingUtils.js` assigns cell numbers for across/down clues
4. `CrosswordGrid.jsx` renders the interactive grid
5. `ClueEditor.jsx` manages clue text
6. `ExportPanel.jsx` handles save/load JSON and PDF export

**Key Files:**
- `src/utils/crosswordGenerator.js` - Core placement algorithm
- `src/utils/numberingUtils.js` - Cell numbering logic
- `src/App.jsx` - Central state management

## Crossword Generation Algorithm

Located in `src/utils/crosswordGenerator.js`:

- **Connectivity-based ordering:** Primary strategy sorts words by how many other words they share letters with (via `sortByConnectivity()`), placing highly-connected words first to maximize intersection opportunities
- **Multi-strategy fallback:** If connectivity-based fails, falls back to length-based ordering, then random shuffles
- **Early termination:** Returns immediately when all words are placed
- **Greedy placement:** Words are placed one at a time, never moved once placed
- **Scoring:** Prioritizes intersections (×100 weight) over grid centrality
- **Two-pass retry:** Unplaced words are retried after more words create new intersection opportunities

**Known limitations:**
- O(n²) letter matching when finding placements (checks all placed words for each new word)
- Grid is fully copied on each placement
- No backtracking - early placements can block better solutions

## External API

`CrosswordGrid.jsx` fetches word suggestions from the Datamuse API (`api.datamuse.com`) for pattern matching during manual editing.
