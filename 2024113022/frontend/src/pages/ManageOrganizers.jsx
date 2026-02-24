import React, { useState, useEffect } from 'react';
import Navbar from '../components/common/Navbar';
import api from '../services/api';

const ManageOrganizers = () => {
  const [organizers, setOrganizers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    category: 'Technical',
    description: '',
    contactEmail: '',
    contactNumber: ''
  });
  const [message, setMessage] = useState({ type: '', text: '' });
  const [credentials, setCredentials] = useState(null);

  useEffect(() => {
    fetchOrganizers();
  }, []);

  const fetchOrganizers = async () => {
    try {
      const response = await api.get('/admin/organizers');
      setOrganizers(response.data.organizers);
    } catch (error) {
      console.error('Error:', error);
      setMessage({ type: 'error', text: 'Failed to load organizers' });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });
    
    try {
      const response = await api.post('/admin/organizers', formData);
      
      setMessage({ type: 'success', text: 'Organizer created successfully!' });
      setCredentials(response.data.credentials);
      
      // Reset form
      setFormData({
        name: '',
        category: 'Technical',
        description: '',
        contactEmail: '',
        contactNumber: ''
      });
      
      // Refresh list
      fetchOrganizers();
      
      // Hide form after 5 seconds
      setTimeout(() => setShowForm(false), 5000);
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.error || 'Failed to create organizer' 
      });
    }
  };

  const handleAction = async (id, mode) => {
    const actionText = mode === 'delete' ? 'permanently delete' : mode;
    if (!window.confirm(`Are you sure you want to ${actionText} this organizer?`)) {
      return;
    }
    
    try {
      await api.delete(`/admin/organizers/${id}?mode=${mode}`);
      const successMessage = mode === 'delete'
        ? 'Organizer permanently deleted'
        : `Organizer ${mode}d successfully`;
      setMessage({ type: 'success', text: successMessage });
      fetchOrganizers();
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.error || `Failed to ${mode} organizer` });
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
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Manage Organizers</h1>
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-primary text-white px-6 py-2 rounded hover:bg-blue-600 transition"
          >
            {showForm ? 'Cancel' : 'Create New Organizer'}
          </button>
        </div>

        {/* Success/Error Messages */}
        {message.text && (
          <div className={`mb-4 p-4 rounded ${
            message.type === 'success' 
              ? 'bg-green-100 border border-green-400 text-green-700' 
              : 'bg-red-100 border border-red-400 text-red-700'
          }`}>
            {message.text}
          </div>
        )}

        {/* Display Generated Credentials */}
        {credentials && (
          <div className="mb-6 bg-yellow-50 border-l-4 border-yellow-400 p-4">
            <h3 className="text-lg font-bold mb-2">⚠️ Organizer Credentials (Share with organizer):</h3>
            <p className="mb-1"><strong>Email:</strong> {credentials.email}</p>
            <p className="mb-1"><strong>Password:</strong> <code className="bg-gray-200 px-2 py-1 rounded">{credentials.password}</code></p>
            <p className="text-sm text-gray-600 mt-2">⚠️ Save this password! It won't be shown again.</p>
          </div>
        )}

        {/* Create Form */}
        {showForm && (
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h2 className="text-xl font-bold mb-4">Create New Organizer</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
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
              </div>

              <div>
                <label className="block text-gray-700 mb-2">Description *</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows="3"
                  className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                  required
                ></textarea>
              </div>

              <div className="grid grid-cols-2 gap-4">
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
                  />
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded p-3 text-sm text-blue-800">
                Login email and temporary password are auto-generated by the system and shown after account creation.
              </div>

              <button
                type="submit"
                className="w-full bg-primary text-white py-2 rounded hover:bg-blue-600 transition"
              >
                Create Organizer
              </button>
            </form>
          </div>
        )}

        {/* Organizers List */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6">
            <h2 className="text-xl font-bold mb-4">All Organizers ({organizers.length})</h2>
            
            {organizers.length === 0 ? (
              <p className="text-gray-600 text-center py-8">
                No organizers yet. Click "Create New Organizer" to add one.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Login Email</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Contact Email</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Created</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {organizers.map((org) => (
                      <tr key={org._id}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="font-medium text-gray-900">{org.name}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="px-2 py-1 text-xs rounded bg-blue-100 text-blue-800">
                            {org.category}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {org.loginEmail || org.contactEmail}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {org.contactEmail}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs rounded ${
                            (org.accountStatus || 'Active') === 'Active'
                              ? 'bg-green-100 text-green-800'
                              : (org.accountStatus || 'Active') === 'Disabled'
                                ? 'bg-orange-100 text-orange-800'
                                : 'bg-gray-200 text-gray-800'
                          }`}>
                            {org.accountStatus || 'Active'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {new Date(org.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap space-x-3">
                          {(org.accountStatus || 'Active') !== 'Disabled' && (
                            <button
                              onClick={() => handleAction(org._id, 'disable')}
                              className="text-orange-600 hover:text-orange-800 font-medium"
                            >
                              Disable
                            </button>
                          )}
                          {(org.accountStatus || 'Active') !== 'Archived' && (
                            <button
                              onClick={() => handleAction(org._id, 'archive')}
                              className="text-gray-600 hover:text-gray-800 font-medium"
                            >
                              Archive
                            </button>
                          )}
                          {(org.accountStatus || 'Active') !== 'Active' && (
                            <button
                              onClick={() => handleAction(org._id, 'activate')}
                              className="text-green-600 hover:text-green-800 font-medium"
                            >
                              Activate
                            </button>
                          )}
                          <button
                            onClick={() => handleAction(org._id, 'delete')}
                            className="text-red-600 hover:text-red-800 font-medium"
                          >
                            Delete Permanently
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManageOrganizers;