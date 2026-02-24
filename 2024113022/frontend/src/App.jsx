import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/common/ProtectedRoute';

// Auth pages
import Login from './pages/Login';
import Signup from './pages/Signup';

// Participant pages
import ParticipantDashboard from './components/participant/Dashboard';
import BrowseEvents from './components/participant/BrowseEvents';
import ParticipantProfile from './components/participant/Profile';
import EventDetails from './components/participant/EventDetails';
import ClubsOrganizers from './components/participant/ClubsOrganizers';
import OrganizerDetail from './components/participant/OrganizerDetail';

// Organizer pages
import OrganizerDashboard from './components/organizer/OrganizerDashboard';
import CreateEvent from './components/organizer/CreateEvent';
import OngoingEvents from './components/organizer/OngoingEvents';
import OrganizerProfile from './pages/OrganizerProfile';
import OrganizerEventDetails from './components/organizer/OrganizerEventDetails';

// Admin pages
import AdminDashboard from './components/admin/AdminDashboard';
import ManageOrganizers from './pages/ManageOrganizers';
import PasswordResetRequests from './pages/PasswordResetRequests';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          
          {/* Participant routes */}
          <Route path="/dashboard" element={
            <ProtectedRoute allowedRoles={['participant']}>
              <ParticipantDashboard />
            </ProtectedRoute>
          } />
          
          <Route path="/events" element={
            <ProtectedRoute allowedRoles={['participant']}>
              <BrowseEvents />
            </ProtectedRoute>
          } />

          <Route path="/events/:id" element={
            <ProtectedRoute allowedRoles={['participant']}>
              <EventDetails />
            </ProtectedRoute>
          } />

          <Route path="/clubs" element={
            <ProtectedRoute allowedRoles={['participant']}>
              <ClubsOrganizers />
            </ProtectedRoute>
          } />

          <Route path="/clubs/:id" element={
            <ProtectedRoute allowedRoles={['participant']}>
              <OrganizerDetail />
            </ProtectedRoute>
          } />
          
          <Route path="/profile" element={
            <ProtectedRoute allowedRoles={['participant']}>
              <ParticipantProfile />
            </ProtectedRoute>
          } />
          
          {/* Organizer routes */}
          <Route path="/organizer/dashboard" element={
            <ProtectedRoute allowedRoles={['organizer']}>
              <OrganizerDashboard />
            </ProtectedRoute>
          } />
          
          <Route path="/organizer/events/create" element={
            <ProtectedRoute allowedRoles={['organizer']}>
              <CreateEvent />
            </ProtectedRoute>
          } />

          <Route path="/organizer/events/ongoing" element={
            <ProtectedRoute allowedRoles={['organizer']}>
              <OngoingEvents />
            </ProtectedRoute>
          } />

          <Route path="/organizer/events/:id" element={
            <ProtectedRoute allowedRoles={['organizer']}>
              <OrganizerEventDetails />
            </ProtectedRoute>
          } />
          
          <Route path="/organizer/profile" element={
            <ProtectedRoute allowedRoles={['organizer']}>
              <OrganizerProfile />
            </ProtectedRoute>
          } />
          
          {/* Admin routes */}
          <Route path="/admin/dashboard" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          } />
          
          <Route path="/admin/organizers" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <ManageOrganizers />
            </ProtectedRoute>
          } />
          
          <Route path="/admin/password-resets" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <PasswordResetRequests />
            </ProtectedRoute>
          } />
          
          {/* Default redirect */}
          <Route path="/" element={<Navigate to="/login" />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;