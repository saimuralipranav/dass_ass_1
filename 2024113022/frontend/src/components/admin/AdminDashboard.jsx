import React, { useState, useEffect } from 'react';
import Navbar from '../common/Navbar';
import api from '../../services/api';
import { useNavigate } from 'react-router-dom';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(null);
  const [passwordResets, setPasswordResets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboard();
    fetchPasswordResets();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await api.get('/admin/dashboard');
      setDashboard(response.data.stats);
    } catch (error) {
      console.error('Error:', error);
      setError('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const fetchPasswordResets = async () => {
    try {
      const response = await api.get('/admin/password-resets');
      setPasswordResets(response.data.requests || []);
    } catch (error) {
      console.error('Error fetching password resets:', error);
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
      fetchDashboard();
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
      fetchDashboard();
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

  const pendingResets = passwordResets.filter(req => req.status === 'Pending');

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold">Admin Dashboard</h1>
            <p className="text-gray-600 mt-1">Manage system operations and oversee Felicity</p>
          </div>
          <button
            onClick={() => navigate('/admin/organizers')}
            className="bg-primary text-white px-6 py-3 rounded-lg hover:bg-blue-600 transition font-semibold"
          >
            Manage Organizers
          </button>
        </div>

        {/* Analytics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Organizers</p>
                <p className="text-3xl font-bold text-primary mt-1">
                  {dashboard?.organizers || 0}
                </p>
              </div>
              <div className="text-4xl">👥</div>
            </div>
            <button
              onClick={() => navigate('/admin/organizers')}
              className="mt-4 text-primary hover:text-blue-600 text-sm font-medium"
            >
              View All →
            </button>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Events</p>
                <p className="text-3xl font-bold text-green-600 mt-1">
                  {dashboard?.events || 0}
                </p>
              </div>
              <div className="text-4xl">📅</div>
            </div>
            <p className="mt-4 text-sm text-gray-600">
              Across all organizers
            </p>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Pending Resets</p>
                <p className="text-3xl font-bold text-orange-600 mt-1">
                  {dashboard?.pendingResets || 0}
                </p>
              </div>
              <div className="text-4xl">🔐</div>
            </div>
            {dashboard?.pendingResets > 0 && (
              <p className="mt-4 text-sm text-orange-600 font-medium">
                Requires attention
              </p>
            )}
          </div>
        </div>

        {/* Password Reset Requests Section */}
        <div className="bg-white rounded-lg shadow mb-8">
          <div className="p-6 border-b flex justify-between items-center">
            <h2 className="text-xl font-bold">Password Reset Requests</h2>
            {pendingResets.length > 0 && (
              <span className="bg-orange-100 text-orange-800 px-3 py-1 rounded-full text-sm font-semibold">
                {pendingResets.length} Pending
              </span>
            )}
          </div>

          {passwordResets.length === 0 ? (
            <div className="p-12 text-center">
              <div className="text-6xl mb-4">✅</div>
              <p className="text-gray-600">No password reset requests</p>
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
                  {passwordResets.map((request) => (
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
                        <div className="text-sm text-gray-600 max-w-xs truncate">
                          {request.reason}
                        </div>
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
        <div className="bg-blue-50 border-l-4 border-blue-400 p-4">
          <h3 className="font-bold text-blue-800 mb-2">🔐 Admin Responsibilities</h3>
          <ul className="text-sm text-blue-700 space-y-1">
            <li>• Review and approve/reject organizer password reset requests</li>
            <li>• Create and manage organizer accounts</li>
            <li>• Monitor platform activity and ensure smooth operations</li>
            <li>• Handle system-level configurations and security</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;