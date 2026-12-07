# AURA IELTS — Neural Speaking Examiner

An ultra-modern, methodology-driven IELTS Speaking simulator powered by a reactive 3D-style neural orb canvas, Web Audio API acoustic visualization, live speech telemetry, and a Bento-grid post-response diagnostic dashboard.

## Project Structure

```text
aura-ielts-app/
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vite.config.js
└── src/
    ├── main.jsx
    ├── index.css
    ├── App.jsx
    ├── components/
    │   ├── NeuralRobotCanvas.jsx
    │   ├── TelemetryHUD.jsx
    │   ├── CueCardDrawer.jsx
    │   └── DiagnosticBento.jsx
    ├── hooks/
    │   ├── useIeltsStateMachine.js
    │   ├── useAudioVisualizer.js
    │   └── useSpeechEngine.js
    └── services/
        └── aiService.js
```

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Open the local URL shown in your terminal. Works immediately in Offline Neural Demo Mode, or click **Demo Engine** in the top-right header to link a Gemini (`AIza...`) or OpenAI (`sk-...`) API key.
# AURA-IELTSs
