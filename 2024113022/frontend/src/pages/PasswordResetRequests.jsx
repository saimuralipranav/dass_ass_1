import React, { useState, useEffect } from 'react';
import Navbar from '../components/common/Navbar';
import api from '../services/api';

const PasswordResetRequests = () => {
  const [passwordResets, setPasswordResets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('All'); // All, Pending, Approved, Rejected

  useEffect(() => {
    fetchPasswordResets();
  }, []);

  const fetchPasswordResets = async () => {
    try {
      const response = await api.get('/admin/password-resets');
      setPasswordResets(response.data.requests || []);
    } catch (error) {
      console.error('Error fetching password resets:', error);
      setError('Failed to load password reset requests');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveReset = async (resetId) => {
    const newPassword = prompt('Enter new password for the organizer (minimum 6 characters):');
    if (!newPassword) {
      alert('Password is required to approve the reset request');
      return;
    }
    
    if (newPassword.length < 6) {
      alert('Password must be at least 6 characters long');
      return;
    }
    
    const comments = prompt('Enter admin comments (optional):');
    if (comments === null) return; // User cancelled
    
    try {
      await api.patch(`/admin/password-resets/${resetId}/approve`, { newPassword, comments });
      alert('Password reset approved successfully! New password has been sent to the organizer.');
      fetchPasswordResets();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to approve password reset');
    }
  };

  const handleRejectReset = async (resetId) => {
    const comments = prompt('Enter reason for rejection:');
    if (!comments) {
      alert('Please provide a reason for rejection');
      return;
    }
    
    try {
      await api.patch(`/admin/password-resets/${resetId}/reject`, { comments });
      alert('Password reset request rejected');
      fetchPasswordResets();
    } catch (error) {
      alert('Failed to reject password reset');
    }
  };

  const getStatusBadge = (status) => {
    const colors = {
      'Pending': 'bg-yellow-100 text-yellow-800',
      'Approved': 'bg-green-100 text-green-800',
      'Rejected': 'bg-red-100 text-red-800'
    };
    
    return (
      <span className={`px-3 py-1 rounded text-sm font-medium ${colors[status] || 'bg-gray-100'}`}>
        {status}
      </span>
    );
  };

  const filteredRequests = filter === 'All' 
    ? passwordResets 
    : passwordResets.filter(req => req.status === filter);

  const pendingCount = passwordResets.filter(req => req.status === 'Pending').length;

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
          <h1 className="text-3xl font-bold">Password Reset Requests</h1>
          <p className="text-gray-600 mt-1">Review and manage organizer password reset requests</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Requests</p>
                <p className="text-3xl font-bold text-primary mt-1">
                  {passwordResets.length}
                </p>
              </div>
              <div className="text-4xl">📋</div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Pending</p>
                <p className="text-3xl font-bold text-orange-600 mt-1">
                  {pendingCount}
                </p>
              </div>
              <div className="text-4xl">⏳</div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Approved</p>
                <p className="text-3xl font-bold text-green-600 mt-1">
                  {passwordResets.filter(r => r.status === 'Approved').length}
                </p>
              </div>
              <div className="text-4xl">✅</div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Rejected</p>
                <p className="text-3xl font-bold text-red-600 mt-1">
                  {passwordResets.filter(r => r.status === 'Rejected').length}
                </p>
              </div>
              <div className="text-4xl">❌</div>
            </div>
          </div>
        </div>

        {/* Filter Buttons */}
        <div className="bg-white rounded-lg shadow p-4 mb-6">
          <div className="flex gap-3">
            {['All', 'Pending', 'Approved', 'Rejected'].map(status => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-4 py-2 rounded transition ${
                  filter === status
                    ? 'bg-primary text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {status}
                {status === 'Pending' && pendingCount > 0 && (
                  <span className="ml-2 bg-orange-500 text-white text-xs px-2 py-1 rounded-full">
                    {pendingCount}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Requests Table */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b">
            <h2 className="text-xl font-bold">
              {filter} Requests ({filteredRequests.length})
            </h2>
          </div>

          {filteredRequests.length === 0 ? (
            <div className="p-12 text-center">
              <div className="text-6xl mb-4">
                {filter === 'Pending' && '⏳'}
                {filter === 'Approved' && '✅'}
                {filter === 'Rejected' && '❌'}
                {filter === 'All' && '📋'}
              </div>
              <p className="text-gray-600">
                {filter === 'Pending' 
                  ? 'No pending password reset requests' 
                  : `No ${filter.toLowerCase()} requests`}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Organizer</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Reason</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Requested</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredRequests.map((request) => (
                    <tr key={request._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="font-medium text-gray-900">
                          {request.organizerId?.name || 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {request.organizerId?.contactEmail || 'N/A'}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-600 max-w-xs">
                          {request.reason}
                        </div>
                        {request.adminComments && (
                          <div className="text-xs text-gray-500 mt-1 italic">
                            Admin: {request.adminComments}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(request.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {new Date(request.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {request.status === 'Pending' ? (
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleApproveReset(request._id)}
                              className="text-green-600 hover:text-green-800 font-medium"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleRejectReset(request._id)}
                              className="text-red-600 hover:text-red-800 font-medium"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-gray-500">Processed</span>
                        )}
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
          <h3 className="font-bold text-blue-800 mb-2">🔐 Password Reset Process</h3>
          <ul className="text-sm text-blue-700 space-y-1">
            <li>• <strong>Approve:</strong> Admin manually sets a new password for the organizer (minimum 6 characters)</li>
            <li>• <strong>Reject:</strong> Denies the request with a reason (organizer will be notified)</li>
            <li>• Review the organizer's reason carefully before making a decision</li>
            <li>• The new password will be sent to the organizer's email automatically</li>
            <li>• All actions are logged for security and audit purposes</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default PasswordResetRequests;
