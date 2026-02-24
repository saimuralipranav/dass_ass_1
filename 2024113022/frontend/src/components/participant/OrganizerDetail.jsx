import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Navbar from '../common/Navbar';
import api from '../../services/api';

const OrganizerDetail = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const response = await api.get(`/participant/organizers/${id}`);
        setData(response.data);
      } catch (error) {
        setData(null);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [id]);

  if (loading) return <div className="flex justify-center items-center min-h-screen">Loading...</div>;
  if (!data?.organizer) return <div className="flex justify-center items-center min-h-screen">Organizer not found</div>;

  const { organizer, events } = data;

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <Link to="/clubs" className="text-blue-600">← Back to Clubs</Link>

        <div className="bg-white rounded-lg shadow p-6 mt-4">
          <h1 className="text-3xl font-bold">{organizer.name}</h1>
          <p className="text-gray-600 mt-1">{organizer.category}</p>
          <p className="mt-3">{organizer.description}</p>
          <p className="mt-2 text-sm text-gray-700"><strong>Contact:</strong> {organizer.contactEmail}</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mt-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold mb-3">Upcoming Events</h2>
            {(events?.upcoming || []).length === 0 ? (
              <p className="text-gray-500">No upcoming events</p>
            ) : (
              <div className="space-y-3">
                {events.upcoming.map((event) => (
                  <Link key={event._id} className="block border rounded p-3 hover:bg-gray-50" to={`/events/${event._id}`}>
                    <p className="font-semibold">{event.name}</p>
                    <p className="text-sm text-gray-500">{new Date(event.startDate).toLocaleString()}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold mb-3">Past Events</h2>
            {(events?.past || []).length === 0 ? (
              <p className="text-gray-500">No past events</p>
            ) : (
              <div className="space-y-3">
                {events.past.map((event) => (
                  <Link key={event._id} className="block border rounded p-3 hover:bg-gray-50" to={`/events/${event._id}`}>
                    <p className="font-semibold">{event.name}</p>
                    <p className="text-sm text-gray-500">{new Date(event.endDate).toLocaleString()}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrganizerDetail;
