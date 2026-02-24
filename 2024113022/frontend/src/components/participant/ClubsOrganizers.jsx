import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../common/Navbar';
import api from '../../services/api';

const ClubsOrganizers = () => {
  const [organizers, setOrganizers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOrganizers = async () => {
    try {
      const response = await api.get('/participant/organizers');
      setOrganizers(response.data.organizers || []);
    } catch (error) {
      setOrganizers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrganizers();
  }, []);

  const toggleFollow = async (organizerId) => {
    try {
      await api.post(`/participant/follow/${organizerId}`);
      fetchOrganizers();
    } catch (error) {
      alert('Failed to update follow status');
    }
  };

  if (loading) return <div className="flex justify-center items-center min-h-screen">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-6">Clubs / Organizers</h1>

        {organizers.length === 0 ? (
          <p className="text-gray-600">No organizers available.</p>
        ) : (
          <div className="grid gap-4">
            {organizers.map((organizer) => (
              <div key={organizer._id} className="bg-white rounded-lg shadow p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Link className="text-xl font-semibold text-blue-700" to={`/clubs/${organizer._id}`}>
                      {organizer.name}
                    </Link>
                    <p className="text-sm text-gray-500">{organizer.category}</p>
                    <p className="mt-2 text-gray-700">{organizer.description}</p>
                  </div>
                  <button
                    onClick={() => toggleFollow(organizer._id)}
                    className={`px-4 py-2 rounded ${organizer.isFollowing ? 'bg-gray-200 text-gray-800' : 'bg-primary text-white'}`}
                  >
                    {organizer.isFollowing ? 'Unfollow' : 'Follow'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ClubsOrganizers;
