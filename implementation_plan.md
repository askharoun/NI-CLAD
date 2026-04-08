# NI CLAD Smart Quiz App — Implementation Plan

## Overview

Build a **Next.js + Node.js + React** web application that ingests the `CLAD Sample Exam.pdf` and the `images/` folder structure to generate an intelligent, adaptive quiz that guarantees memorization of all 40 questions within ~1 hour.

The app mirrors **Quizlet Learn** mode: it adapts question frequency based on correctness, uses spaced-repetition logic, and surfaces diagrams inline — both as question context and as answer choices.

---

## File Structure Understood

| Source | Contents |
|---|---|
| `CLAD Sample Exam.pdf` | 40 exam questions with text |
| `Answers.png` | Answer key image |
| `images/1/` through `images/40/` | One PNG per numbered question or question group |
| Multi-question folders | e.g. `27 & 28/`, `32 & 33/`, `38 & 39 & 40/` — single shared diagram |

---

## Proposed Architecture

```
NI CLAD Quiz App/
├── app/                         # Next.js App Router
│   ├── page.tsx                 # Landing / Study Set selection
│   ├── quiz/
│   │   └── page.tsx             # Main quiz engine UI
│   ├── results/
│   │   └── page.tsx             # Session results & heatmap
│   └── api/
│       ├── questions/route.ts   # GET all parsed questions
│       └── progress/route.ts    # POST/GET spaced repetition state
├── components/
│   ├── QuestionCard.tsx         # Renders question text + optional diagram
│   ├── AnswerChoice.tsx         # Each answer with optional diagram image
│   ├── ProgressRing.tsx         # Circular mastery progress indicator
│   ├── HeatmapGrid.tsx          # 40-question mastery heatmap
│   ├── TimerBar.tsx             # Session countdown bar
│   └── ResultsModal.tsx         # Post-answer feedback overlay
├── lib/
│   ├── questionParser.ts        # PDF → structured JSON parser
│   ├── imageMapper.ts           # Maps question numbers to image paths
│   ├── spacedRepetition.ts      # SM-2 / Leitner algorithm
│   └── sessionManager.ts       # Tracks session state in localStorage
├── data/
│   └── questions.json           # Pre-parsed questions (generated on first build)
├── public/
│   └── images/                  # Symlinked or copied from source images/
└── server/
    └── pdfParser.ts             # Node.js pdf-parse script (build-time)
```

---

## Core Algorithm — "Mastery Sprint"

### Phase 1 — Flash Exposure (0–15 min)
- Show all 40 questions once, rapid-fire
- No time pressure, just initial exposure
- Track first-attempt correct/incorrect

### Phase 2 — Adaptive Drilling (15–45 min)
- Apply **SM-2 Spaced Repetition** algorithm
- Questions missed appear **3x more frequently**
- Questions with diagrams get extra reinforcement pass
- Score tracking: 0–5 scale per question per attempt

### Phase 3 — Final Boss Round (45–60 min)
- All 40 questions again in randomized order
- Must answer all correctly once to "graduate"
- If wrong, it re-inserts that question 2 cards later
- Session ends only when 100% mastery achieved

### SM-2 Algorithm
```
new_interval = old_interval * ease_factor
ease_factor = ease_factor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
ease_factor = max(1.3, ease_factor)
```

---

## Key Features

| Feature | Description |
|---|---|
| **PDF Parsing** | `pdf-parse` extracts question text at build time; saved to `questions.json` |
| **Image Mapping** | `imageMapper.ts` reads the `images/` folder, maps question numbers (handling multi-Q folders like `27 & 28`) to PNG paths |
| **Diagram Support** | Images shown inline if question or answer choices contain diagrams |
| **Adaptive Queue** | SM-2 algorithm prioritizes weak questions dynamically |
| **Session Timer** | 60-minute countdown with phase transitions at 15min and 45min marks |
| **Answer Key** | `Answers.png` parsed to map question # → correct letter (A/B/C/D) |
| **Progress Heatmap** | 40-cell grid, color-coded by mastery (red → yellow → green) |
| **Persistent State** | localStorage saves progress across page refreshes |
| **Dark Mode** | Premium glassmorphism dark UI, Quizlet-like feel |
| **Keyboard Shortcuts** | 1/2/3/4 to select answers; Space to continue |

---

## Component Flow

```mermaid
flowchart TD
    A[Landing Page] --> B[Start Quiz Session]
    B --> C{Phase 1: Flash Exposure}
    C --> D[QuestionCard renders]
    D --> E{Has diagram?}
    E -- Yes --> F[Load image from /public/images/]
    E -- No --> G[Text-only question]
    F --> H[AnswerChoice × 4]
    G --> H
    H --> I[User selects answer]
    I --> J[Score via SM-2]
    J --> K{All 40 shown?}
    K -- No --> D
    K -- Yes --> L{Phase 2: Adaptive Drill}
    L --> M[SM-2 queue rebuilt]
    M --> D
    L --> N{Phase 3: Final Boss}
    N --> O[Results Page]
```

---

## Data Schema — `questions.json`

```json
[
  {
    "id": 1,
    "text": "Full question text here...",
    "choices": {
      "A": "Choice text or null if diagram",
      "B": "Choice text or null if diagram",
      "C": "Choice text",
      "D": "Choice text"
    },
    "correctAnswer": "B",
    "diagramPath": "/images/1/1.png",
    "choiceDiagrams": {
      "A": "/images/1/1a.png",
      "B": null
    },
    "sharedWith": [],
    "phase": 1
  }
]
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| UI | React 18 + TypeScript |
| Styling | Tailwind CSS + custom CSS variables |
| PDF Parsing | `pdf-parse` (Node.js, build-time script) |
| State | React `useReducer` + `localStorage` |
| Animations | Framer Motion |
| Icons | Lucide React |
| Fonts | Google Fonts — Inter + JetBrains Mono |

---

## Verification Plan

### Build-Time
- `npm run parse-pdf` — generates `questions.json`, logs any parse failures
- `npm run dev` — app should load with all 40 questions visible

### Manual Verification
- Navigate to quiz page, confirm all 40 questions render
- Verify multi-question folders (e.g., Q27 & Q28 share same diagram)
- Confirm SM-2 re-queues missed questions more frequently
- Complete a full 60-min session to verify phase transitions
- Check progress persists after page refresh

