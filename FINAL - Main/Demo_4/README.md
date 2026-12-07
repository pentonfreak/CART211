# The Guild Registry — CART 211

A ten-document interactive fantasy narrative inspired by Shoshana Zuboff’s *The Age of Surveillance Capitalism* (2019).

## Run

Open this folder in VS Code and use Live Server on `index.html`, or run `python -m http.server 8000` from this directory and open http://localhost:8000. Serving over HTTP is recommended for consistent local storage and redirects. Deploy the folder to any static hosting service.

## Files

- `index.html`: all ten documents, story text, choices and page structure
- `script.js`: choice handling, saved progress, navigation and ending calculations
- `style.css`: shared responsive dark-fantasy presentation
- `page2.html` ... `page10.html`: redirects to the matching section in `index.html`

The story and layout are authored in HTML; JavaScript adds the interactive behavior. No API, backend, external fonts or external image assets are needed.

## Interactions

Documents 1–2 are introductory. Documents 3–9 score humanity, Guild prosperity and surveillance intensity. Each has three choices and a distinct authored consequence; document 10 selects one of six base endings and adds specific callbacks to earlier choices, plus the seven-decision log. Choices are locked once recorded; reset to replay. The narrative is rule-based, not AI-generated. Local storage keeps only fictional choices; no real identity or device data is collected.
