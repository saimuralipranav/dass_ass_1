import React, { useEffect, useState } from 'react';
import Navbar from '../common/Navbar';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';

const Profile = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [organizers, setOrganizers] = useState([]);
  const [form, setForm] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    contactNumber: user?.contactNumber || '',
    college: user?.college || '',
    interests: (user?.interests || []).join(', ')
  });
  const [selectedFollowedClubs, setSelectedFollowedClubs] = useState([]);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: ''
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get('/participant/profile');
        setProfile(response.data.profile);
        setForm({
          firstName: response.data.profile.firstName || '',
          lastName: response.data.profile.lastName || '',
          contactNumber: response.data.profile.contactNumber || '',
          college: response.data.profile.college || '',
          interests: (response.data.profile.interests || []).join(', ')
        });
        setSelectedFollowedClubs((response.data.profile.followedClubs || []).map((club) => club._id || club));

        const organizerResponse = await api.get('/participant/organizers');
        setOrganizers(organizerResponse.data.organizers || []);
      } catch (error) {
        setProfile(user);
      }
    };

    fetchProfile();
  }, [user]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        interests: form.interests.split(',').map(i => i.trim()).filter(Boolean),
        followedClubs: selectedFollowedClubs
      };
      const response = await api.put('/participant/profile', payload);
      if (response.data?.profile) {
        setProfile(response.data.profile);
      }
      alert('Profile updated!');
    } catch (error) {
      alert('Update failed');
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.patch('/participant/profile/password', passwordForm);
      setPasswordForm({ currentPassword: '', newPassword: '' });
      alert('Password changed successfully');
    } catch (error) {
      alert(error.response?.data?.error || 'Password change failed');
    }
  };

  const toggleFollowedClub = (clubId) => {
    setSelectedFollowedClubs((prev) => (
      prev.includes(clubId)
        ? prev.filter((id) => id !== clubId)
        : [...prev, clubId]
    ));
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-6">My Profile</h1>

        <div className="bg-white p-6 rounded-lg shadow max-w-2xl">
          <div className="mb-4 p-3 bg-gray-50 rounded text-sm">
            <p><strong>Email:</strong> {profile?.email}</p>
            <p><strong>Participant Type:</strong> {profile?.participantType}</p>
          </div>

          <form onSubmit={handleSubmit}>
          <input
            name="firstName"
            value={form.firstName}
            onChange={handleChange}
            placeholder="First Name"
            className="w-full border p-2 mb-4 rounded"
          />
          <input
            name="lastName"
            value={form.lastName}
            onChange={handleChange}
            placeholder="Last Name"
            className="w-full border p-2 mb-4 rounded"
          />
          <input
            name="contactNumber"
            value={form.contactNumber}
            onChange={handleChange}
            placeholder="Contact Number"
            className="w-full border p-2 mb-4 rounded"
          />

          <input
            name="college"
            value={form.college}
            onChange={handleChange}
            placeholder="College / Organization"
            className="w-full border p-2 mb-4 rounded"
          />

          <input
            name="interests"
            value={form.interests}
            onChange={handleChange}
            placeholder="Interests (comma separated)"
            className="w-full border p-2 mb-4 rounded"
          />

          <div className="mb-4">
            <p className="font-semibold mb-2">Followed Clubs / Organizers</p>
            <div className="grid md:grid-cols-2 gap-2 max-h-48 overflow-y-auto border rounded p-3 bg-gray-50">
              {organizers.map((organizer) => (
                <label key={organizer._id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={selectedFollowedClubs.includes(organizer._id)}
                    onChange={() => toggleFollowedClub(organizer._id)}
                  />
                  {organizer.name}
                </label>
              ))}
            </div>
          </div>

          <button className="bg-primary text-white px-4 py-2 rounded hover:bg-blue-600 transition">
            Update Profile
          </button>
          </form>

          <form onSubmit={handlePasswordSubmit} className="mt-8 border-t pt-6">
            <h2 className="text-lg font-semibold mb-3">Security Settings</h2>
            <input
              type="password"
              placeholder="Current Password"
              value={passwordForm.currentPassword}
              onChange={(e) => setPasswordForm(prev => ({ ...prev, currentPassword: e.target.value }))}
              className="w-full border p-2 mb-3 rounded"
            />
            <input
              type="password"
              placeholder="New Password"
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm(prev => ({ ...prev, newPassword: e.target.value }))}
              className="w-full border p-2 mb-3 rounded"
            />
            <button className="bg-gray-800 text-white px-4 py-2 rounded">Change Password</button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Profile;
