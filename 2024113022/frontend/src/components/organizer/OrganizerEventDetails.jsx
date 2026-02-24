import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Navbar from '../common/Navbar';
import api from '../../services/api';
import AttendanceDashboard from './AttendanceDashboard';
import QRScanner from './QRScanner';
import MerchandisePaymentApproval from './MerchandisePaymentApproval';
import EventForum from '../common/EventForum';

const OrganizerEventDetails = () => {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [filters, setFilters] = useState({
    search: '',
    attendance: '',
    participantType: ''
  });
  const [loading, setLoading] = useState(true);

  const fetchEvent = useCallback(async () => {
    try {
      const eventResponse = await api.get(`/organizer/events/${id}`);
      setEvent(eventResponse.data.event);

      const participantResponse = await api.get(`/organizer/events/${id}/participants`, { params: filters });
      setParticipants(participantResponse.data.participants || []);
    } catch (error) {
      setEvent(null);
      setParticipants([]);
    } finally {
      setLoading(false);
    }
  }, [id, filters]);

  useEffect(() => {
    fetchEvent();
  }, [fetchEvent]);

  const applyFilters = async (e) => {
    e.preventDefault();
    try {
      const participantResponse = await api.get(`/organizer/events/${id}/participants`, { params: filters });
      setParticipants(participantResponse.data.participants || []);
    } catch (error) {
      alert('Failed to apply filters');
    }
  };

  if (loading) return <div className="flex justify-center items-center min-h-screen">Loading...</div>;
  if (!event) return <div className="flex justify-center items-center min-h-screen">Event not found</div>;

  const exportCSV = async () => {
    try {
      const response = await api.get(`/organizer/events/${id}/attendance/export`, {
        responseType: 'blob'
      });

      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `attendance-${event.name}.csv`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      alert('Failed to export CSV');
    }
  };

  const markCompleted = async () => {
    if (!window.confirm('Mark this event as completed?')) return;
    try {
      await api.put(`/organizer/events/${id}`, { status: 'Completed' });
      await fetchEvent();
    } catch (error) {
      alert('Failed to mark event as completed');
    }
  };

  const closeEvent = async () => {
    if (!window.confirm('Close this event?')) return;
    try {
      await api.patch(`/organizer/events/${id}/close`);
      await fetchEvent();
    } catch (error) {
      alert('Failed to close event');
    }
  };

  const attendedCount = participants.filter((registration) => registration.attended).length;

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <Link to="/organizer/dashboard" className="text-blue-600">← Back to Dashboard</Link>

        <div className="bg-white rounded-lg shadow p-6 mt-4">
          <h1 className="text-3xl font-bold mb-2">{event.name}</h1>
          <p className="text-gray-600 mb-4">{event.description}</p>

          <div className="mb-4 flex gap-3">
            {['Published', 'Ongoing'].includes(event.displayStatus || event.status) && (
              <button onClick={markCompleted} className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700">
                Mark Completed
              </button>
            )}
            {['Published', 'Ongoing', 'Completed'].includes(event.displayStatus || event.status) && (
              <button onClick={closeEvent} className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700">
                Close Event
              </button>
            )}
          </div>

          <div className="grid md:grid-cols-2 gap-4 text-sm">
            <p><strong>Type:</strong> {event.type}</p>
            <p><strong>Status:</strong> {event.displayStatus || event.status}</p>
            <p><strong>Eligibility:</strong> {event.eligibility}</p>
            <p><strong>Fee:</strong> ₹{event.registrationFee}</p>
            <p><strong>Registrations:</strong> {event.currentRegistrations}/{event.registrationLimit}</p>
            <p><strong>Revenue:</strong> ₹{event.totalRevenue}</p>
            <p><strong>Start:</strong> {new Date(event.startDate).toLocaleString()}</p>
            <p><strong>End:</strong> {new Date(event.endDate).toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6 mt-6">
          <h2 className="text-xl font-bold mb-3">Analytics</h2>
          <div className="grid md:grid-cols-4 gap-4 text-sm">
            <p><strong>Registrations/Sales:</strong> {event.currentRegistrations}</p>
            <p><strong>Attendance:</strong> {attendedCount}</p>
            <p><strong>Team Completion:</strong> N/A (individual event model)</p>
            <p><strong>Revenue:</strong> ₹{event.totalRevenue}</p>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6 mt-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">Participants</h2>
            <button onClick={exportCSV} className="bg-primary text-white px-4 py-2 rounded hover:bg-blue-600">
              Export CSV
            </button>
          </div>

          <form onSubmit={applyFilters} className="grid md:grid-cols-4 gap-3 mb-4">
            <input
              className="border rounded px-3 py-2"
              placeholder="Search name/email"
              value={filters.search}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
            />
            <select className="border rounded px-3 py-2" value={filters.attendance} onChange={(e) => setFilters(prev => ({ ...prev, attendance: e.target.value }))}>
              <option value="">Attendance (All)</option>
              <option value="Attended">Attended</option>
              <option value="Not Attended">Not Attended</option>
            </select>
            <select className="border rounded px-3 py-2" value={filters.participantType} onChange={(e) => setFilters(prev => ({ ...prev, participantType: e.target.value }))}>
              <option value="">Participant Type (All)</option>
              <option value="IIIT">IIIT</option>
              <option value="Non-IIIT">Non-IIIT</option>
            </select>
            <button className="bg-primary text-white rounded px-4 py-2">Apply</button>
          </form>

          <div className="overflow-x-auto">
            <table className="min-w-full border">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left p-2 border">Name</th>
                  <th className="text-left p-2 border">Email</th>
                  <th className="text-left p-2 border">Reg Date</th>
                  <th className="text-left p-2 border">Payment</th>
                  <th className="text-left p-2 border">Team</th>
                  <th className="text-left p-2 border">Attendance</th>
                </tr>
              </thead>
              <tbody>
                {participants.map((registration) => (
                  <tr key={registration._id}>
                    <td className="p-2 border">{registration.userId?.firstName} {registration.userId?.lastName}</td>
                    <td className="p-2 border">{registration.userId?.email}</td>
                    <td className="p-2 border">{new Date(registration.registrationDate).toLocaleString()}</td>
                    <td className="p-2 border">{registration.paymentStatus}</td>
                    <td className="p-2 border">{registration.teamName || 'N/A'}</td>
                    <td className="p-2 border">{registration.attended ? 'Attended' : 'Not Attended'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-6">
          <AttendanceDashboard eventId={id} />
        </div>

        <div className="mt-6">
          <QRScanner eventId={id} />
        </div>

        {event.type === 'Merchandise' && (
          <div className="mt-6">
            <MerchandisePaymentApproval eventId={id} />
          </div>
        )}

        <EventForum eventId={id} />
      </div>
    </div>
  );
};

export default OrganizerEventDetails;
