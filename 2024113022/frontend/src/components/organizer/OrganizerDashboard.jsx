import React, { useState, useEffect } from 'react';
import Navbar from '../common/Navbar';
import api from '../../services/api';
import { useNavigate } from 'react-router-dom';

const OrganizerDashboard = () => {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await api.get('/organizer/dashboard');
      setDashboard(response.data);
    } catch (error) {
      console.error('Error:', error);
      setError('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async (eventId) => {
    if (!window.confirm('Are you sure you want to publish this event?')) return;
    
    try {
      await api.patch(`/organizer/events/${eventId}/publish`);
      fetchDashboard(); // Refresh data
      alert('Event published successfully!');
    } catch (error) {
      alert('Failed to publish event');
    }
  };

  const handleClose = async (eventId) => {
    if (!window.confirm('Are you sure you want to close this event?')) return;
    
    try {
      await api.patch(`/organizer/events/${eventId}/close`);
      fetchDashboard(); // Refresh data
      alert('Event closed successfully!');
    } catch (error) {
      alert('Failed to close event');
    }
  };

  const getStatusBadge = (status) => {
    const colors = {
      'Draft': 'bg-gray-100 text-gray-800',
      'Published': 'bg-green-100 text-green-800',
      'Ongoing': 'bg-blue-100 text-blue-800',
      'Completed': 'bg-purple-100 text-purple-800',
      'Closed': 'bg-red-100 text-red-800'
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
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold">Organizer Dashboard</h1>
            <p className="text-gray-600 mt-1">Manage your events and track performance</p>
          </div>
          <button
            onClick={() => navigate('/organizer/events/create')}
            className="bg-primary text-white px-6 py-3 rounded-lg hover:bg-blue-600 transition font-semibold"
          >
            + Create New Event
          </button>
        </div>

        {/* Analytics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Events</p>
                <p className="text-3xl font-bold text-primary mt-1">
                  {dashboard?.analytics?.totalEvents || 0}
                </p>
              </div>
              <div className="text-4xl">📅</div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Registrations</p>
                <p className="text-3xl font-bold text-green-600 mt-1">
                  {dashboard?.analytics?.totalRegistrations || 0}
                </p>
              </div>
              <div className="text-4xl">👥</div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Revenue</p>
                <p className="text-3xl font-bold text-blue-600 mt-1">
                  ₹{dashboard?.analytics?.totalRevenue || 0}
                </p>
              </div>
              <div className="text-4xl">💰</div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Attendance</p>
                <p className="text-3xl font-bold text-purple-600 mt-1">
                  {dashboard?.analytics?.totalAttendance || 0}
                </p>
              </div>
              <div className="text-4xl">✅</div>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          <div className="bg-blue-50 rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-blue-600">
              {dashboard?.analytics?.draftEvents || 0}
            </p>
            <p className="text-sm text-gray-600">Draft</p>
          </div>
          <div className="bg-green-50 rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-green-600">
              {dashboard?.analytics?.publishedEvents || 0}
            </p>
            <p className="text-sm text-gray-600">Published</p>
          </div>
          <div className="bg-orange-50 rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-orange-600">
              {dashboard?.events?.filter(e => e.displayStatus === 'Ongoing').length || 0}
            </p>
            <p className="text-sm text-gray-600">Ongoing</p>
          </div>
          <div className="bg-purple-50 rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-purple-600">
              {dashboard?.analytics?.completedEvents || 0}
            </p>
            <p className="text-sm text-gray-600">Completed</p>
          </div>
        </div>

        {/* Events Carousel */}
        <div className="mb-8">
          <h2 className="text-xl font-bold mb-4">Events Carousel</h2>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {(dashboard?.events || []).map((event) => (
              <div key={event._id} className="min-w-[280px] bg-white rounded-lg shadow p-4 border">
                <p className="font-bold text-gray-900 truncate">{event.name}</p>
                <p className="text-sm text-gray-600 mt-1">Type: {event.type}</p>
                <div className="mt-2">{getStatusBadge(event.displayStatus || event.status)}</div>
                <button
                  onClick={() => navigate(`/organizer/events/${event._id}`)}
                  className="mt-3 text-primary hover:text-blue-800 font-medium text-sm"
                >
                  View / Manage
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Events List */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b">
            <h2 className="text-xl font-bold">Your Events</h2>
          </div>

          {!dashboard?.events || dashboard.events.length === 0 ? (
            <div className="p-12 text-center">
              <div className="text-6xl mb-4">📭</div>
              <p className="text-gray-600 mb-4">No events yet</p>
              <button
                onClick={() => navigate('/organizer/events/create')}
                className="bg-primary text-white px-6 py-2 rounded hover:bg-blue-600 transition"
              >
                Create Your First Event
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
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {dashboard.events.map((event) => (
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
                        {getStatusBadge(event.displayStatus || event.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm">
                          <span className="font-semibold">
                            {event.registrationStats?.total ?? event.currentRegistrations}
                          </span>
                          <span className="text-gray-500"> / {event.registrationLimit}</span>
                        </div>
                        {event.type === 'Merchandise' && event.registrationStats?.pending > 0 && (
                          <div className="text-xs text-orange-600">
                            Pending: {event.registrationStats.pending}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        ₹{event.totalRevenue || 0}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {new Date(event.startDate).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex gap-2">
                          <button
                            onClick={() => navigate(`/organizer/events/${event._id}`)}
                            className="text-primary hover:text-blue-800 font-medium"
                          >
                            View
                          </button>
                          {event.status === 'Draft' && (
                            <button
                              onClick={() => handlePublish(event._id)}
                              className="text-green-600 hover:text-green-800 font-medium"
                            >
                              Publish
                            </button>
                          )}
                          {event.status === 'Published' && (
                            <>
                              <button
                                onClick={() => handleClose(event._id)}
                                className="text-red-600 hover:text-red-800 font-medium"
                              >
                                Close
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Help Section */}
        <div className="mt-8 bg-blue-50 border-l-4 border-blue-400 p-4">
          <h3 className="font-bold text-blue-800 mb-2">📌 Quick Guide</h3>
          <ul className="text-sm text-blue-700 space-y-1">
            <li>• Create events in <strong>Draft</strong> status and publish when ready</li>
            <li>• <strong>Published</strong> events are visible to participants</li>
            <li>• View participants and track registrations from event details</li>
            <li>• Close events when registration period ends</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default OrganizerDashboard;