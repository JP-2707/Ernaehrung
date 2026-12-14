# Ernährungs-Tracker (PWA)

React + Vite + TypeScript. Offline-fähig, Daten lokal in IndexedDB, Barcode-Scan mit @zxing/browser und Open Food Facts.

```bash
npm install
npm run dev      # Entwicklung, http://localhost:5173
npm run build    # fertige App in dist/
npm run preview  # dist/ lokal testen
```

Die App nutzt relative Pfade (`base: './'`), `dist/` läuft also auf jeder HTTPS-Adresse, auch in einem Unterordner (z. B. GitHub Pages).
Kamera und Installation brauchen HTTPS (oder localhost).
