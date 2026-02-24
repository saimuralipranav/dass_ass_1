import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../common/Navbar';
import api from '../../services/api';

const BrowseEvents = () => {
  const [events, setEvents] = useState([]);
  const [trending, setTrending] = useState([]);
  const [filters, setFilters] = useState({
    search: '',
    type: '',
    eligibility: '',
    startDate: '',
    endDate: '',
    followedClubs: false
  });
  const [loading, setLoading] = useState(true);

  const fetchEvents = useCallback(async (customFilters = filters) => {
    try {
      const params = {
        ...(customFilters.search && { search: customFilters.search }),
        ...(customFilters.type && { type: customFilters.type }),
        ...(customFilters.eligibility && { eligibility: customFilters.eligibility }),
        ...(customFilters.startDate && { startDate: customFilters.startDate }),
        ...(customFilters.endDate && { endDate: customFilters.endDate }),
        ...(customFilters.followedClubs && { followedClubs: 'true' })
      };

      const response = await api.get('/events', { params });
      setEvents(response.data.events || []);
    } catch (error) {
      console.error('Error fetching events:', error);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const fetchTrending = useCallback(async () => {
    try {
      const response = await api.get('/events/trending');
      setTrending(response.data.events || []);
    } catch (error) {
      setTrending([]);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
    fetchTrending();
  }, [fetchEvents, fetchTrending]);

  const handleFilterChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFilters((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const applyFilters = (e) => {
    e.preventDefault();
    fetchEvents(filters);
  };

  const handleRegister = async (eventId) => {
    try {
      await api.post(`/events/${eventId}/register`);
      alert('Registered successfully!');
    } catch (error) {
      alert('Registration failed');
    }
  };

  const getPriceLabel = (event) => {
    if (event.type !== 'Merchandise') {
      return `₹${event.registrationFee}`;
    }

    const variants = event.merchandiseDetails?.variants || [];
    if (variants.length === 0) {
      return 'Varies';
    }

    const prices = variants.map(variant => variant.price).filter(price => price !== undefined && price !== null);
    if (prices.length === 0) {
      return 'Varies';
    }

    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    return minPrice === maxPrice ? `₹${minPrice}` : `₹${minPrice}+`;
  };

  if (loading) {
    return <div className="flex justify-center items-center min-h-screen">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-6">Browse Events</h1>

        <div className="bg-white rounded-lg shadow p-4 mb-6">
          <h2 className="text-lg font-semibold mb-3">Trending (Top 5 / 24h)</h2>
          {trending.length === 0 ? (
            <p className="text-sm text-gray-600">No trending events currently.</p>
          ) : (
            <div className="grid md:grid-cols-2 gap-3">
              {trending.map((event) => (
                <Link key={event._id} to={`/events/${event._id}`} className="border rounded p-3 hover:bg-gray-50">
                  <p className="font-semibold">{event.name}</p>
                  <p className="text-sm text-gray-600">{event.organizerId?.name}</p>
                </Link>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={applyFilters} className="bg-white rounded-lg shadow p-4 mb-6 grid md:grid-cols-3 gap-3">
          <input name="search" value={filters.search} onChange={handleFilterChange} placeholder="Search event / organizer" className="border rounded px-3 py-2" />
          <select name="type" value={filters.type} onChange={handleFilterChange} className="border rounded px-3 py-2">
            <option value="">All Types</option>
            <option value="Normal">Normal</option>
            <option value="Merchandise">Merchandise</option>
          </select>
          <select name="eligibility" value={filters.eligibility} onChange={handleFilterChange} className="border rounded px-3 py-2">
            <option value="">All Eligibility</option>
            <option value="IIIT">IIIT</option>
            <option value="Non-IIIT">Non-IIIT</option>
            <option value="All">All</option>
          </select>
          <input type="date" name="startDate" value={filters.startDate} onChange={handleFilterChange} className="border rounded px-3 py-2" />
          <input type="date" name="endDate" value={filters.endDate} onChange={handleFilterChange} className="border rounded px-3 py-2" />
          <label className="flex items-center gap-2 px-2">
            <input type="checkbox" name="followedClubs" checked={filters.followedClubs} onChange={handleFilterChange} />
            Followed clubs only
          </label>
          <button className="md:col-span-3 bg-primary text-white px-4 py-2 rounded">Apply Filters</button>
        </form>

        {events.length === 0 ? (
          <p className="text-gray-600">No events available.</p>
        ) : (
          <div className="grid gap-6">
            {events.map(event => (
              <div key={event._id} className="bg-white rounded-lg shadow p-6">
                <Link to={`/events/${event._id}`} className="text-xl font-bold text-blue-700">{event.name}</Link>
                <p className="text-gray-600 mb-2">{event.description}</p>
                
                {event.tags && event.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2">
                    {event.tags.map((tag, index) => (
                      <span key={index} className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                
                <p className="text-sm text-gray-500">
                  Date: {new Date(event.startDate).toLocaleDateString()}
                </p>
                <p className="text-sm text-gray-500">Organizer: {event.organizerId?.name}</p>
                <p className="text-sm text-gray-500">Status: {event.displayStatus || event.status}</p>
                <p className="text-sm text-gray-500 mb-4">
                  {event.type === 'Merchandise' ? 'Price:' : 'Fee:'} {getPriceLabel(event)}
                </p>

                <div className="flex gap-2">
                  <Link to={`/events/${event._id}`} className="bg-white border px-4 py-2 rounded">View Details</Link>
                  {event.type === 'Merchandise' ? (
                    <Link to={`/events/${event._id}`} className="bg-primary text-white px-4 py-2 rounded hover:bg-blue-600 transition">
                      Purchase
                    </Link>
                  ) : (
                    <button
                      onClick={() => handleRegister(event._id)}
                      className="bg-primary text-white px-4 py-2 rounded hover:bg-blue-600 transition"
                    >
                      Register
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default BrowseEvents;
