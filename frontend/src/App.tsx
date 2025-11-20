import { useEffect, useState, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import './App.css';
import L from 'leaflet';

// Fix for default marker icons in react-leaflet
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

// UW-Madison campus center coordinates
const UW_MADISON_CENTER: [number, number] = [43.0731, -89.4012];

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

type Category = 'all' | 'sports' | 'academic' | 'social' | 'arts' | 'food' | 'other';

function App() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<Category>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [scraping, setScraping] = useState(false);
  const [scrapeResult, setScrapeResult] = useState<string | null>(null);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('http://localhost:3000/api/events');

      if (!response.ok) {
        throw new Error('Failed to fetch events');
      }

      const data = await response.json();
      setEvents(data.events || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      console.error('Error fetching events:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleScrapeEvents = async () => {
    try {
      setScraping(true);
      setScrapeResult(null);
      setError(null);

      const response = await fetch('http://localhost:3000/api/events/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to scrape events');
      }

      const data = await response.json();
      setScrapeResult(`Found ${data.newEvents} new events from ${data.urlsScraped} sources!`);

      // Refresh events list
      await fetchEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scraping failed');
      console.error('Scraping error:', err);
    } finally {
      setScraping(false);
    }
  };

  const handleClearEvents = async () => {
    if (!confirm('Are you sure you want to clear all events?')) {
      return;
    }

    try {
      const response = await fetch('http://localhost:3000/api/events', {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error('Failed to clear events');
      }

      await fetchEvents();
      setScrapeResult('All events cleared');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear events');
    }
  };

  // Filter events based on category and search query
  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      // Category filter
      const categoryMatch = selectedCategory === 'all' || event.category === selectedCategory;

      // Search filter
      const searchLower = searchQuery.toLowerCase();
      const searchMatch = searchQuery === '' ||
        event.title.toLowerCase().includes(searchLower) ||
        event.description.toLowerCase().includes(searchLower) ||
        event.location.name.toLowerCase().includes(searchLower);

      return categoryMatch && searchMatch;
    });
  }, [events, selectedCategory, searchQuery]);

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'TBA';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      });
    } catch {
      return dateString;
    }
  };

  const getEventPosition = (event: Event): [number, number] => {
    if (event.location.lat && event.location.lng) {
      return [event.location.lat, event.location.lng];
    }
    return UW_MADISON_CENTER;
  };

  const categories: Category[] = ['all', 'sports', 'academic', 'social', 'arts', 'food', 'other'];

  return (
    <div className="app">
      <header className="header">
        <div className="header-content">
          <h1>UW-Madison Campus Events Map</h1>
          <div className="header-actions">
            <button
              onClick={handleScrapeEvents}
              disabled={scraping}
              className="scrape-button"
            >
              {scraping ? 'Scraping...' : 'Load Events'}
            </button>
            {events.length > 0 && (
              <button
                onClick={handleClearEvents}
                disabled={scraping}
                className="clear-button"
              >
                Clear All
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="controls">
        <div className="search-container">
          <input
            type="text"
            placeholder="Search events..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="filter-container">
          {categories.map((category) => (
            <button
              key={category}
              className={`filter-button ${selectedCategory === category ? 'active' : ''} category-${category}`}
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      <div className="map-container">
        {loading && (
          <div className="overlay-message">
            Loading events...
          </div>
        )}

        {scraping && (
          <div className="overlay-message scraping">
            <div className="spinner"></div>
            <div>Scraping UW-Madison events...</div>
            <div className="scraping-info">This may take up to 3 minutes</div>
          </div>
        )}

        {error && (
          <div className="overlay-message error">
            Error: {error}
          </div>
        )}

        {scrapeResult && !scraping && (
          <div className="overlay-message success">
            {scrapeResult}
          </div>
        )}

        <MapContainer
          center={UW_MADISON_CENTER}
          zoom={14}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {filteredEvents.map((event) => (
            <Marker key={event.id} position={getEventPosition(event)}>
              <Popup>
                <div className="event-popup">
                  <h3>{event.title}</h3>

                  <div className={`category-badge category-${event.category}`}>
                    {event.category}
                  </div>

                  {event.start_time && (
                    <div className="time">
                      {formatDate(event.start_time)}
                      {event.end_time && ` - ${formatDate(event.end_time)}`}
                    </div>
                  )}

                  {event.location.name && (
                    <div className="location">
                      📍 {event.location.name}
                      {event.location.address && <div>{event.location.address}</div>}
                    </div>
                  )}

                  {event.description && (
                    <div className="description">
                      {event.description.substring(0, 150)}
                      {event.description.length > 150 && '...'}
                    </div>
                  )}

                  {event.source_url && (
                    <a
                      href={event.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="source-link"
                    >
                      View Details →
                    </a>
                  )}
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>

        {!loading && !scraping && events.length === 0 && (
          <div className="overlay-message centered">
            <h2>No events found</h2>
            <p>Click "Load Events" to scrape UW-Madison event sources</p>
          </div>
        )}

        {!loading && !scraping && filteredEvents.length === 0 && events.length > 0 && (
          <div className="overlay-message centered">
            <h2>No events match your filters</h2>
            <p>Try adjusting your search or category filter</p>
          </div>
        )}

        {!loading && filteredEvents.length > 0 && (
          <div className="event-count">
            {filteredEvents.length} event{filteredEvents.length !== 1 ? 's' : ''}
            {selectedCategory !== 'all' || searchQuery !== '' ? ' (filtered)' : ''}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
