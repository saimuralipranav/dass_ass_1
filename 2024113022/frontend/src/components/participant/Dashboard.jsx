import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../common/Navbar';
import api from '../../services/api';

const Dashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [activeTab, setActiveTab] = useState('normal');
  const [loading, setLoading] = useState(true);
  const [selectedQR, setSelectedQR] = useState(null);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await api.get('/participant/dashboard');
      setDashboard(response.data.dashboard);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center min-h-screen">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-8">My Dashboard</h1>
        
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-2xl font-bold mb-4">Statistics</h2>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <p className="text-3xl font-bold text-primary">{dashboard?.stats.totalRegistrations || 0}</p>
              <p className="text-gray-600">Total Registrations</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-green-600">{dashboard?.stats.upcomingCount || 0}</p>
              <p className="text-gray-600">Upcoming Events</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-blue-600">{dashboard?.stats.completedCount || 0}</p>
              <p className="text-gray-600">Completed</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-2xl font-bold mb-4">Upcoming Events</h2>
          {dashboard?.upcomingEvents?.length === 0 ? (
            <p className="text-gray-600">No upcoming events. Browse events to register!</p>
          ) : (
            <div className="space-y-4">
              {dashboard?.upcomingEvents?.map(reg => (
                <div key={reg._id} className="border-l-4 border-blue-500 pl-4 py-3 bg-blue-50 rounded">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <Link to={`/events/${reg.eventId?._id}`}>
                        <h3 className="font-bold text-lg text-gray-900 hover:text-blue-600 cursor-pointer">{reg.eventId?.name}</h3>
                      </Link>
                      <p className="text-sm text-gray-600 mt-1">{reg.eventId?.description}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3 text-sm">
                    <div>
                      <p className="text-gray-500 text-xs uppercase">Date</p>
                      <p className="font-semibold text-gray-900">{new Date(reg.eventId?.startDate).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="text-gray-500 text-xs uppercase">Type</p>
                      <p className="font-semibold text-gray-900">{reg.eventId?.type}</p>
                    </div>
                    <div>
                      <p className="text-gray-500 text-xs uppercase">Status</p>
                      <p className="font-semibold text-blue-600">{reg.eventId?.displayStatus || reg.eventId?.status}</p>
                    </div>
                    <div>
                      <p className="text-gray-500 text-xs uppercase">Organizer</p>
                      <p className="font-semibold text-gray-900">{reg.eventId?.organizerId?.name || 'N/A'}</p>
                    </div>
                    {reg.ticketId && (
                      <div>
                        <p className="text-gray-500 text-xs uppercase">Ticket ID</p>
                        <Link to={`/events/${reg.eventId?._id}`} className="font-semibold text-blue-700 font-mono text-xs hover:underline">
                          {reg.ticketId}
                        </Link>
                      </div>
                    )}
                    {reg.eventId?.type === 'Normal' && reg.eventId?.registrationFee !== undefined && (
                      <div>
                        <p className="text-gray-500 text-xs uppercase">Fee</p>
                        <p className="font-semibold text-gray-900">₹{reg.eventId.registrationFee}</p>
                      </div>
                    )}
                  </div>
                  
                  {/* Action Buttons */}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {/* QR Code Button */}
                    {reg.qrCode && reg.ticketId && (
                      <button
                        onClick={() => setSelectedQR({ qrCode: reg.qrCode, ticketId: reg.ticketId, eventName: reg.eventId?.name })}
                        className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition text-sm font-semibold"
                      >
                        📱 Show QR Code
                      </button>
                    )}
                    
                    {/* View Event Button */}
                    <Link
                      to={`/events/${reg.eventId?._id}`}
                      className="bg-white border border-blue-600 text-blue-600 px-4 py-2 rounded hover:bg-blue-50 transition text-sm font-semibold"
                    >
                      View Event Details
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg shadow p-6 mt-6">
          <h2 className="text-2xl font-bold mb-4">Participation History</h2>
          <div className="flex flex-wrap gap-2 mb-4">
            {['normal', 'merchandise', 'completed', 'cancelled'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1 rounded ${activeTab === tab ? 'bg-primary text-white' : 'bg-gray-100 text-gray-700'}`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {(dashboard?.history?.[activeTab] || []).length === 0 ? (
              <p className="text-gray-600">No records in this category.</p>
            ) : (
              (dashboard?.history?.[activeTab] || []).map(reg => (
                <div key={reg._id} className="border rounded p-3 bg-gray-50">
                  <Link to={`/events/${reg.eventId?._id}`}>
                    <p className="font-semibold hover:text-blue-600">{reg.eventId?.name}</p>
                  </Link>
                  <p className="text-sm text-gray-600">Type: {reg.eventId?.type}</p>
                  <p className="text-sm text-gray-600">Organizer: {reg.eventId?.organizerId?.name}</p>
                  <p className="text-sm text-gray-600">Schedule: {new Date(reg.eventId?.startDate).toLocaleString()} - {new Date(reg.eventId?.endDate).toLocaleString()}</p>
                  <p className="text-sm text-gray-600">Team: {reg.teamName || 'N/A'}</p>
                  <p className="text-sm text-gray-600">
                    {reg.eventId?.type === 'Merchandise'
                      ? `Payment: ${reg.paymentStatus || 'Pending'}`
                      : `Status: ${reg.eventId?.displayStatus || reg.eventId?.status || reg.status}`}
                  </p>
                  {reg.ticketId && (
                    <p className="text-sm text-blue-700">
                      Ticket ID:{' '}
                      <Link to={`/events/${reg.eventId?._id}`} className="font-mono hover:underline">{reg.ticketId}</Link>
                    </p>
                  )}
                  {reg.qrCode && reg.ticketId && (
                    <button
                      onClick={() => setSelectedQR({ qrCode: reg.qrCode, ticketId: reg.ticketId, eventName: reg.eventId?.name })}
                      className="mt-2 bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 transition text-sm"
                    >
                      📱 Show QR Code
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* QR Code Modal */}
      {selectedQR && (
        <div
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50"
          onClick={() => setSelectedQR(null)}
        >
          <div className="bg-white rounded-lg p-6 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">Your Event Ticket</h3>
              <button
                onClick={() => setSelectedQR(null)}
                className="text-gray-600 hover:text-gray-900 text-2xl"
              >
                ×
              </button>
            </div>
            
            <div className="text-center">
              <p className="text-lg font-semibold mb-2">{selectedQR.eventName}</p>
              <p className="text-sm text-gray-600 mb-4">Ticket ID: <span className="font-mono">{selectedQR.ticketId}</span></p>
              
              <div className="bg-white p-4 rounded inline-block border-4 border-blue-500">
                <img src={selectedQR.qrCode} alt="QR Code" className="w-64 h-64" />
              </div>
              
              <p className="text-sm text-gray-600 mt-4">
                📱 Show this QR code to the organizer for attendance
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;