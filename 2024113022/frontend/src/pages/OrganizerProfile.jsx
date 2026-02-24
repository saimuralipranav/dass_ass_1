import React, { useState, useEffect } from 'react';
import Navbar from '../components/common/Navbar';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const OrganizerProfile = () => {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    description: '',
    contactEmail: '',
    contactNumber: '',
    discordWebhook: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    // Load current profile data
    if (user) {
      setFormData({
        name: user.name || '',
        category: user.category || '',
        description: user.description || '',
        contactEmail: user.contactEmail || '',
        contactNumber: user.contactNumber || '',
        discordWebhook: user.discordWebhook || ''
      });
      setLoading(false);
    }
  }, [user]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: '', text: '' });

    try {
      await api.put('/organizer/profile', formData);
      setMessage({ type: 'success', text: 'Profile updated successfully!' });
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.error || 'Failed to update profile' 
      });
    } finally {
      setSaving(false);
    }
  };

  const requestPasswordReset = async () => {
    const reason = window.prompt('Enter reason for password reset request:');
    if (!reason) return;

    try {
      await api.post('/organizer/password-reset/request', { reason });
      setMessage({ type: 'success', text: 'Password reset request submitted to admin.' });
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.error || 'Failed to submit reset request' });
    }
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

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-3xl font-bold mb-6">Organizer Profile</h1>

          {message.text && (
            <div className={`mb-4 p-4 rounded ${
              message.type === 'success' 
                ? 'bg-green-100 border border-green-400 text-green-700' 
                : 'bg-red-100 border border-red-400 text-red-700'
            }`}>
              {message.text}
            </div>
          )}

          <div className="bg-white rounded-lg shadow p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Non-editable Fields */}
              <div className="bg-gray-50 p-4 rounded">
                <h2 className="text-lg font-semibold mb-3">Account Information</h2>
                <div className="space-y-2 text-sm">
                  <p><strong>Login Email:</strong> {user?.loginEmail || user?.contactEmail || 'N/A'}</p>
                  <p className="text-gray-600">Login email is system-generated and cannot be changed.</p>
                </div>
              </div>

              {/* Editable Fields */}
              <div>
                <label className="block text-gray-700 mb-2">Organizer Name *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                  required
                />
              </div>

              <div>
                <label className="block text-gray-700 mb-2">Category *</label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                  required
                >
                  <option value="Technical">Technical</option>
                  <option value="Cultural">Cultural</option>
                  <option value="Sports">Sports</option>
                  <option value="Literary">Literary</option>
                  <option value="Gaming">Gaming</option>
                  <option value="Management">Management</option>
                  <option value="Design">Design</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-700 mb-2">Description *</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows="4"
                  className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                  required
                ></textarea>
              </div>

              <div>
                <label className="block text-gray-700 mb-2">Contact Email *</label>
                <input
                  type="email"
                  name="contactEmail"
                  value={formData.contactEmail}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                  required
                />
              </div>

              <div>
                <label className="block text-gray-700 mb-2">Contact Number</label>
                <input
                  type="tel"
                  name="contactNumber"
                  value={formData.contactNumber}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="+91-9876543210"
                />
              </div>

              <div>
                <label className="block text-gray-700 mb-2">Discord Webhook URL (Optional)</label>
                <input
                  type="url"
                  name="discordWebhook"
                  value={formData.discordWebhook}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="https://discord.com/api/webhooks/..."
                />
                <p className="text-sm text-gray-500 mt-1">
                  Auto-post new events to your Discord server
                </p>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full bg-primary text-white py-3 rounded hover:bg-blue-600 transition disabled:opacity-50 font-semibold"
              >
                {saving ? 'Saving...' : 'Update Profile'}
              </button>
            </form>
          </div>

          <div className="mt-4 bg-yellow-50 border-l-4 border-yellow-400 p-4">
            <p className="text-sm text-yellow-700">
              <strong>Password Reset:</strong> If you need to reset your password, 
              use the "Request Password Reset" feature from your dashboard.
            </p>
            <button
              onClick={requestPasswordReset}
              className="mt-3 bg-yellow-600 text-white px-4 py-2 rounded hover:bg-yellow-700"
            >
              Request Password Reset
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrganizerProfile;