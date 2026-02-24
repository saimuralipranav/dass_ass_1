import React, { useState, useEffect } from 'react';
import Navbar from '../common/Navbar';
import api from '../../services/api';
import { useNavigate } from 'react-router-dom';

const OngoingEvents = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchOngoingEvents();
  }, []);

  const fetchOngoingEvents = async () => {
    try {
      const response = await api.get('/organizer/dashboard');
      // Filter only ongoing events
      const ongoingEvents = response.data.events?.filter(event => 
        event.status === 'Ongoing' || event.status === 'Published'
      ) || [];
      setEvents(ongoingEvents);
    } catch (error) {
      console.error('Error:', error);
      setError('Failed to load ongoing events');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = async (eventId) => {
    if (!window.confirm('Are you sure you want to close this event?')) return;
    
    try {
      await api.patch(`/organizer/events/${eventId}/close`);
      fetchOngoingEvents(); // Refresh data
      alert('Event closed successfully!');
    } catch (error) {
      alert('Failed to close event');
    }
  };

  const getStatusBadge = (status) => {
    const colors = {
      'Published': 'bg-green-100 text-green-800',
      'Ongoing': 'bg-blue-100 text-blue-800'
    };
    
    return (
      <span className={`px-3 py-1 rounded text-sm font-medium ${colors[status] || 'bg-gray-100'}`}>
        {status}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Navbar />
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-primary"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Ongoing Events</h1>
          <p className="text-gray-600 mt-1">Manage your currently active events</p>
        </div>

        {/* Events List */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b">
            <h2 className="text-xl font-bold">Active Events ({events.length})</h2>
          </div>

          {events.length === 0 ? (
            <div className="p-12 text-center">
              <div className="text-6xl mb-4">📭</div>
              <p className="text-gray-600 mb-4">No ongoing events at the moment</p>
              <button
                onClick={() => navigate('/organizer/events/create')}
                className="bg-primary text-white px-6 py-2 rounded hover:bg-blue-600 transition"
              >
                Create New Event
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Event Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Registrations</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Revenue</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Start Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">End Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {events.map((event) => (
                    <tr key={event._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{event.name}</div>
                        <div className="text-sm text-gray-500 truncate max-w-xs">
                          {event.description}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs rounded ${
                          event.type === 'Normal' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                        }`}>
                          {event.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(event.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm">
                          <span className="font-semibold">{event.currentRegistrations}</span>
                          <span className="text-gray-500"> / {event.registrationLimit}</span>
                        </div>
                        <div className="text-xs text-gray-400">
                          {Math.round((event.currentRegistrations / event.registrationLimit) * 100)}% filled
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        ₹{event.totalRevenue || 0}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {new Date(event.startDate).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {new Date(event.endDate).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex gap-2">
                          <button
                            onClick={() => navigate(`/organizer/events/${event._id}`)}
                            className="text-primary hover:text-blue-800 font-medium"
                          >
                            Manage
                          </button>
                          <button
                            onClick={() => handleClose(event._id)}
                            className="text-red-600 hover:text-red-800 font-medium"
                          >
                            Close
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Info Section */}
        <div className="mt-8 bg-blue-50 border-l-4 border-blue-400 p-4">
          <h3 className="font-bold text-blue-800 mb-2">ℹ️ About Ongoing Events</h3>
          <ul className="text-sm text-blue-700 space-y-1">
            <li>• <strong>Published</strong>: Events that are open for registration</li>
            <li>• <strong>Ongoing</strong>: Events that have started but not yet completed</li>
            <li>• Click <strong>Manage</strong> to view participants, track attendance, and access the forum</li>
            <li>• Use <strong>Close</strong> to manually close an event before its end date</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default OngoingEvents;
