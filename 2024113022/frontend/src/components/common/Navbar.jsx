import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const Navbar = () => {
  const { user, role, logout } = useAuth();

  const participantLinks = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/events', label: 'Browse Events' },
    { to: '/clubs', label: 'Clubs/Organizers' },
    { to: '/profile', label: 'Profile' }
  ];

  const organizerLinks = [
    { to: '/organizer/dashboard', label: 'Dashboard' },
    { to: '/organizer/events/create', label: 'Create Event' },
    { to: '/organizer/events/ongoing', label: 'Ongoing Events' },
    { to: '/organizer/profile', label: 'Profile' }
  ];

  const adminLinks = [
    { to: '/admin/dashboard', label: 'Dashboard' },
    { to: '/admin/organizers', label: 'Manage Clubs/Organizers' },
    { to: '/admin/password-resets', label: 'Password Reset Requests' }
  ];

  const links = role === 'participant' ? participantLinks 
    : role === 'organizer' ? organizerLinks 
    : adminLinks;

  return (
    <nav className="bg-primary text-white shadow-lg">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-8">
            <Link to="/" className="text-xl font-bold">Felicity 2026</Link>
            <div className="hidden md:flex space-x-4">
              {links.map(link => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="hover:bg-blue-600 px-3 py-2 rounded transition"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-sm">
              {user?.firstName || user?.name} ({role})
            </span>
            <button
              onClick={logout}
              className="bg-red-500 hover:bg-red-600 px-4 py-2 rounded transition"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;