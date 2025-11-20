import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Anthropic from '@anthropic-ai/sdk';

dotenv.config({ path: '../.env' });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const EVENTS_FILE = path.join(__dirname, '../events.json');

app.use(cors());
app.use(express.json());

// Initialize Anthropic client
const anthropic = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  : null;

// Event type definition
interface Event {
  id: string;
  title: string;
  description: string;
  start_time: string | null;
  end_time: string | null;
  category: 'sports' | 'academic' | 'social' | 'arts' | 'food' | 'other';
  location: {
    name: string;
    address: string;
    lat: number | null;
    lng: number | null;
  };
  source_url: string;
}

// Primary event source (per claude.md)
const PRIMARY_URL = 'https://today.wisc.edu/';

// Helper functions for event storage
function readEvents(): Event[] {
  try {
    if (!fs.existsSync(EVENTS_FILE)) {
      console.log('Events file does not exist, creating empty array');
      writeEvents([]);
      return [];
    }
    const data = fs.readFileSync(EVENTS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading events file:', error);
    return [];
  }
}

function writeEvents(events: Event[]): void {
  try {
    fs.writeFileSync(EVENTS_FILE, JSON.stringify(events, null, 2));
    console.log(`Wrote ${events.length} events to ${EVENTS_FILE}`);
  } catch (error) {
    console.error('Error writing events file:', error);
  }
}

function generateEventId(): string {
  return `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Generate mock events based on URL
function generateMockEvents(url: string): any[] {
  const mockEvents = [];
  const baseDate = new Date();

  // Different mock data based on source URL
  if (url.includes('today.wisc.edu')) {
    mockEvents.push(
      {
        title: 'Badger Welcome Week: Student Organization Fair',
        description: 'Meet representatives from over 900 registered student organizations. Find your community and get involved on campus!',
        start_time: new Date(baseDate.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString(),
        end_time: new Date(baseDate.getTime() + 2 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000).toISOString(),
        location: { name: 'Memorial Union', address: '800 Langdon St, Madison, WI 53706', lat: 43.0766, lng: -89.3991 }
      },
      {
        title: 'Physics Colloquium: Quantum Computing Advances',
        description: 'Dr. Sarah Chen presents recent breakthroughs in quantum error correction and their implications for practical quantum computers.',
        start_time: new Date(baseDate.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString(),
        end_time: new Date(baseDate.getTime() + 5 * 24 * 60 * 60 * 1000 + 1 * 60 * 60 * 1000).toISOString(),
        location: { name: 'Chamberlin Hall', address: '1150 University Ave, Madison, WI 53706', lat: 43.0747, lng: -89.4059 }
      },
      {
        title: 'Art Exhibition Opening: Wisconsin Landscapes',
        description: 'Opening reception for a new exhibition featuring contemporary interpretations of Wisconsin\'s natural beauty by regional artists.',
        start_time: new Date(baseDate.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString(),
        end_time: new Date(baseDate.getTime() + 3 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000).toISOString(),
        location: { name: 'Chazen Museum of Art', address: '750 University Ave, Madison, WI 53706', lat: 43.0757, lng: -89.4009 }
      }
    );
  } else if (url.includes('union.wisc.edu')) {
    mockEvents.push(
      {
        title: 'Open Mic Night at Der Rathskeller',
        description: 'Showcase your talents! Poetry, music, comedy - all welcome. Sign up starts at 7pm.',
        start_time: new Date(baseDate.getTime() + 1 * 24 * 60 * 60 * 1000).toISOString(),
        end_time: new Date(baseDate.getTime() + 1 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000).toISOString(),
        location: { name: 'Memorial Union - Der Rathskeller', address: '800 Langdon St, Madison, WI 53706', lat: 43.0766, lng: -89.3991 }
      },
      {
        title: 'Farmers Market at Union South',
        description: 'Fresh local produce, baked goods, and artisan crafts from Wisconsin farmers and makers.',
        start_time: new Date(baseDate.getTime() + 4 * 24 * 60 * 60 * 1000).toISOString(),
        end_time: new Date(baseDate.getTime() + 4 * 24 * 60 * 60 * 1000 + 4 * 60 * 60 * 1000).toISOString(),
        location: { name: 'Union South', address: '1308 W Dayton St, Madison, WI 53715', lat: 43.0731, lng: -89.4012 }
      }
    );
  } else if (url.includes('uwbadgers.com')) {
    mockEvents.push(
      {
        title: 'Wisconsin Badgers vs Michigan - Football',
        description: 'Big Ten showdown! Come support the Badgers as they take on Michigan at Camp Randall Stadium.',
        start_time: new Date(baseDate.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        end_time: new Date(baseDate.getTime() + 7 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000).toISOString(),
        location: { name: 'Camp Randall Stadium', address: '1440 Monroe St, Madison, WI 53711', lat: 43.0701, lng: -89.4124 }
      },
      {
        title: 'Women\'s Basketball: Badgers vs Iowa',
        description: 'Watch the Badgers women\'s basketball team compete in this exciting Big Ten matchup.',
        start_time: new Date(baseDate.getTime() + 6 * 24 * 60 * 60 * 1000).toISOString(),
        end_time: new Date(baseDate.getTime() + 6 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000).toISOString(),
        location: { name: 'Kohl Center', address: '601 W Dayton St, Madison, WI 53715', lat: 43.0706, lng: -89.4001 }
      }
    );
  }

  return mockEvents;
}

// Extract events from web page using mock data
async function extractEventsFromPage(url: string, content: string): Promise<Event[]> {
  console.log('Using MOCK DATA for event extraction (Claude API disabled)');
  console.log(`Generating mock events for: ${url}`);

  try {
    // Generate mock events based on URL
    const mockData = generateMockEvents(url);

    // Add IDs and categorize each event
    const eventsWithIds = await Promise.all(
      mockData.map(async (event: any) => {
        const category = await categorizeEvent(event.title, event.description);
        return {
          id: generateEventId(),
          title: event.title || 'Untitled Event',
          description: event.description || '',
          start_time: event.start_time || null,
          end_time: event.end_time || null,
          category: category,
          location: event.location || { name: '', address: '', lat: null, lng: null },
          source_url: url
        };
      })
    );

    console.log(`Generated ${eventsWithIds.length} mock events from ${url}`);
    return eventsWithIds;
  } catch (error) {
    console.error('Error generating mock events:', error);
    return [];
  }
}

// Categorize event using simple keyword matching (mock)
async function categorizeEvent(title: string, description: string): Promise<Event['category']> {
  const text = `${title} ${description}`.toLowerCase();

  // Sports keywords
  if (text.match(/football|basketball|hockey|soccer|baseball|volleyball|sports|game|match|badgers vs|athletic/i)) {
    return 'sports';
  }

  // Academic keywords
  if (text.match(/lecture|seminar|colloquium|research|professor|dr\.|phd|symposium|conference|study|science|physics|chemistry|biology|mathematics/i)) {
    return 'academic';
  }

  // Arts keywords
  if (text.match(/art|exhibition|gallery|music|concert|theater|theatre|performance|dance|opera|museum|painting|sculpture/i)) {
    return 'arts';
  }

  // Food keywords
  if (text.match(/food|dinner|lunch|breakfast|brunch|meal|restaurant|cafe|farmers market|cooking|culinary|bake/i)) {
    return 'food';
  }

  // Social keywords
  if (text.match(/social|party|mixer|networking|meeting|club|organization|fair|welcome|open mic|gathering/i)) {
    return 'social';
  }

  return 'other';
}

// Fetch web page content
async function fetchPageContent(url: string): Promise<string | null> {
  try {
    console.log(`Fetching content from: ${url}`);
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; UW-Madison Events Bot/1.0)'
      }
    });

    if (!response.ok) {
      console.error(`Failed to fetch ${url}: ${response.status}`);
      return null;
    }

    const content = await response.text();
    console.log(`Fetched ${content.length} characters from ${url}`);
    return content;
  } catch (error) {
    console.error(`Error fetching ${url}:`, error);
    return null;
  }
}

// Main scraping function - focused on today.wisc.edu
async function scrapeEvents(): Promise<{ events: Event[], urlsScraped: number, totalEvents: number }> {
  console.log('Using MOCK DATA mode - Claude API disabled');

  const allEvents: Event[] = [];
  const MAX_EVENTS = 50;
  const TIMEOUT_MS = 3 * 60 * 1000; // 3 minutes
  const startTime = Date.now();

  let urlsScraped = 0;

  console.log('=== Starting event scraping ===');
  console.log('Primary source: today.wisc.edu');

  // Primary scraping: today.wisc.edu
  const content = await fetchPageContent(PRIMARY_URL);

  if (content) {
    console.log('Extracting events from today.wisc.edu...');
    const events = await extractEventsFromPage(PRIMARY_URL, content);
    allEvents.push(...events);
    console.log(`✓ Extracted ${events.length} events from today.wisc.edu`);
    urlsScraped++;
  } else {
    console.log('✗ Failed to fetch content from today.wisc.edu');
  }

  // If we need more events, try a few supplementary sources
  const supplementarySources = [
    'https://union.wisc.edu/events-and-activities',
    'https://uwbadgers.com/'
  ];

  if (allEvents.length < MAX_EVENTS && Date.now() - startTime < TIMEOUT_MS) {
    console.log('\nSupplementing with additional sources...');

    for (const url of supplementarySources) {
      if (allEvents.length >= MAX_EVENTS || Date.now() - startTime > TIMEOUT_MS) {
        break;
      }

      const content = await fetchPageContent(url);
      if (content) {
        const events = await extractEventsFromPage(url, content);
        allEvents.push(...events);
        console.log(`✓ Extracted ${events.length} events from ${url}`);
        urlsScraped++;
      }
    }
  }

  console.log(`\n=== Scraping complete ===`);
  console.log(`Total events found: ${allEvents.length}`);
  console.log(`URLs scraped: ${urlsScraped}`);

  return {
    events: allEvents,
    urlsScraped,
    totalEvents: allEvents.length
  };
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'UW-Madison Events Map API',
    hasApiKey: !!process.env.ANTHROPIC_API_KEY,
    eventsFile: EVENTS_FILE
  });
});

// GET all events
app.get('/api/events', (req, res) => {
  try {
    const events = readEvents();
    res.json({ events, count: events.length });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

// DELETE all events (for testing)
app.delete('/api/events', (req, res) => {
  try {
    writeEvents([]);
    res.json({ message: 'All events cleared', count: 0 });
  } catch (error) {
    res.status(500).json({ error: 'Failed to clear events' });
  }
});

// POST scrape events
app.post('/api/events/scrape', async (req, res) => {
  try {
    console.log('\n=== Starting autonomous event scraping (MOCK DATA mode) ===');
    const result = await scrapeEvents();

    // Add new events to existing events
    const existingEvents = readEvents();
    const allEvents = [...existingEvents, ...result.events];
    writeEvents(allEvents);

    console.log(`=== Scraping completed successfully ===\n`);

    res.json({
      message: 'Scraping completed',
      newEvents: result.totalEvents,
      urlsScraped: result.urlsScraped,
      totalEvents: allEvents.length
    });
  } catch (error: any) {
    console.error('Scraping error:', error);
    res.status(500).json({ error: error.message || 'Failed to scrape events' });
  }
});


app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`API Key configured: ${!!process.env.ANTHROPIC_API_KEY}`);
  console.log(`Events file: ${EVENTS_FILE}`);
});
