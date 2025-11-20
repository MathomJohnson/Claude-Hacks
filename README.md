# UW–Madison Interactive Campus Events Map

A one-hour hackathon MVP for an interactive campus events map combining Leaflet maps with Claude API-powered event extraction and categorization.

## Project Structure

```
├── frontend/          # React + TypeScript + Vite
│   ├── src/
│   │   └── components/
│   └── package.json
├── backend/           # Node.js + Express + TypeScript
│   ├── src/
│   └── package.json
├── .env              # Environment variables (not committed)
├── claude.md         # Project instructions for Claude Code
└── package.json      # Root package.json with convenience scripts
```

## Tech Stack

### Frontend
- React + TypeScript (Vite)
- Leaflet + react-leaflet (map visualization)
- OpenStreetMap tiles

### Backend
- Node.js + Express
- TypeScript
- Anthropic SDK (Claude API)
- better-sqlite3 (event storage)
- dotenv (environment variables)

## Setup

### Prerequisites
- Node.js >= 18
- Anthropic API key (from https://console.anthropic.com)

### Installation

1. Clone the repository
2. Install dependencies:
```bash
npm run install:all
```

3. Create `.env` file in the root with your Anthropic API key:
```env
ANTHROPIC_API_KEY=your_api_key_here
```

## Development

### Run both frontend and backend:
```bash
npm run dev
```

### Run individually:
```bash
npm run dev:frontend  # Frontend only (http://localhost:5173)
npm run dev:backend   # Backend only (http://localhost:3000)
```

## Build

```bash
npm run build
```

## API Endpoints

- `GET /api/events` - Get all events
- `POST /api/events/scrape` - Scrape events from URL
- `POST /api/events/categorize` - Categorize an event

## Environment Variables

| Variable | Description |
|----------|-------------|
| `ANTHROPIC_API_KEY` | Your Anthropic API key for Claude API calls |

## Features

- Interactive map with event pins
- Click pins to view event details
- Filter events by category (sports, academic, social, arts, food, other)
- Search events by keyword
- Automated event extraction from web pages
- Automated event categorization

## Development Notes

- Follow coding standards in `claude.md`
- Use 2-space indentation
- Use single quotes
- TypeScript strict mode enabled
- Mock mode enabled when API keys are missing
