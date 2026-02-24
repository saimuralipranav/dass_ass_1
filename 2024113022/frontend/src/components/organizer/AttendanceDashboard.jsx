import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';

const AttendanceDashboard = ({ eventId }) => {
  const [attendance, setAttendance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAttendance = useCallback(async () => {
    try {
      const response = await api.get(`/organizer/events/${eventId}/attendance`);
      setAttendance(response.data);
    } catch (err) {
      setError('Failed to load attendance data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  const exportCSV = async () => {
    try {
      const response = await api.get(`/organizer/events/${eventId}/attendance/export`, {
        responseType: 'blob'
      });

      // Create blob URL and trigger download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `attendance-${new Date().getTime()}.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (err) {
      alert('Failed to export CSV');
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading attendance data...</div>;
  }

  if (error) {
    return (
      <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
        {error}
      </div>
    );
  }

  if (!attendance) {
    return <div className="text-center py-8 text-gray-600">No data available</div>;
  }

  const { registrations = [], stats = {} } = attendance;
  const attendancePercentage = stats.total > 0 ? Math.round((stats.attended / stats.total) * 100) : 0;

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Attendance Report</h2>
        <button
          onClick={exportCSV}
          className="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700 transition font-semibold"
        >
          📥 Export CSV
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-blue-50 rounded-lg p-4 text-center">
          <p className="text-3xl font-bold text-blue-600">{stats.total || 0}</p>
          <p className="text-gray-600 text-sm">Total Registrations</p>
        </div>
        <div className="bg-green-50 rounded-lg p-4 text-center">
          <p className="text-3xl font-bold text-green-600">{stats.attended || 0}</p>
          <p className="text-gray-600 text-sm">Attended</p>
        </div>
        <div className="bg-orange-50 rounded-lg p-4 text-center">
          <p className="text-3xl font-bold text-orange-600">{stats.pending || 0}</p>
          <p className="text-gray-600 text-sm">Not Yet Scanned</p>
        </div>
        <div className="bg-purple-50 rounded-lg p-4 text-center">
          <p className="text-3xl font-bold text-purple-600">{attendancePercentage}%</p>
          <p className="text-gray-600 text-sm">Attendance Rate</p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-8">
        <div className="flex justify-between mb-2">
          <p className="font-semibold">Attendance Progress</p>
          <p className="text-sm text-gray-600">{stats.attended} / {stats.total}</p>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-4">
          <div
            className="bg-green-600 h-4 rounded-full transition-all"
            style={{ width: `${attendancePercentage}%` }}
          />
        </div>
      </div>

      {/* Detailed Attendance List */}
      <div>
        <h3 className="text-lg font-bold mb-4">Participant Details</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ticket ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {registrations.map(reg => (
                <tr key={reg._id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap font-mono text-sm">
                    {reg.ticketId ? reg.ticketId.substring(0, 12) + '...' : 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="font-medium">{reg.userId?.firstName} {reg.userId?.lastName}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {reg.userId?.email}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-3 py-1 rounded text-sm font-semibold ${
                      reg.attended 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {reg.attended ? '✓ Attended' : '○ Not Scanned'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {reg.attendanceTimestamp
                      ? new Date(reg.attendanceTimestamp).toLocaleString()
                      : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {registrations.length === 0 && (
        <div className="text-center py-8 text-gray-600">
          No attendance records yet
        </div>
      )}
    </div>
  );
};

export default AttendanceDashboard;
