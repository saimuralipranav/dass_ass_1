import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';

const MerchandisePaymentApproval = ({ eventId }) => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [filter, setFilter] = useState('all'); // all, pending, approved, rejected

  const fetchPayments = useCallback(async () => {
    if (!eventId) {
      setLoading(false);
      return;
    }
    try {
      const response = await api.get(`/organizer/events/${eventId}/registrations`);
      setPayments(response.data.registrations || []);
    } catch (err) {
      setError('Failed to load payments');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const handleApprove = async (registrationId) => {
    try {
      await api.patch(`/organizer/registrations/${registrationId}/approve`);
      alert('Payment approved! QR code generated and email sent.');
      fetchPayments();
    } catch (err) {
      alert('Failed to approve payment');
    }
  };

  const handleReject = async (registrationId) => {
    const reason = prompt('Enter rejection reason:');
    if (!reason) return;

    try {
      await api.patch(`/organizer/registrations/${registrationId}/reject`, { reason });
      alert('Payment rejected. User has been notified.');
      fetchPayments();
    } catch (err) {
      alert('Failed to reject payment');
    }
  };

  const getFilteredPayments = () => {
    if (filter === 'pending') return payments.filter(p => p.paymentStatus === 'Pending');
    if (filter === 'approved') return payments.filter(p => p.paymentStatus === 'Approved');
    if (filter === 'rejected') return payments.filter(p => p.paymentStatus === 'Rejected');
    return payments;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-primary"></div>
      </div>
    );
  }

  const filteredPayments = getFilteredPayments();

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2">Merchandise Payment Approvals</h1>
          <p className="text-gray-600">Review and approve user payment proofs</p>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        {/* Filter Tabs */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="flex border-b">
            {['all', 'pending', 'approved', 'rejected'].map(tab => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`flex-1 py-3 px-4 font-semibold transition ${
                  filter === tab
                    ? 'border-b-4 border-primary text-primary'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)} ({
                  tab === 'all' 
                    ? payments.length 
                    : payments.filter(p => p.paymentStatus === tab.charAt(0).toUpperCase() + tab.slice(1)).length
                })
              </button>
            ))}
          </div>
        </div>

        {/* Payments List */}
        {filteredPayments.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <p className="text-gray-600 text-lg">No payments to review</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredPayments.map(payment => (
              <div key={payment._id} className="bg-white rounded-lg shadow hover:shadow-lg transition">
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                    <div>
                      <p className="text-sm text-gray-500">User</p>
                      <p className="font-semibold">{payment.userId?.firstName} {payment.userId?.lastName}</p>
                      <p className="text-sm text-gray-600">{payment.userId?.email}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Event</p>
                      <p className="font-semibold">{payment.eventId?.name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Status</p>
                      <span className={`px-3 py-1 rounded text-sm font-semibold ${
                        payment.paymentStatus === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
                        payment.paymentStatus === 'Approved' ? 'bg-green-100 text-green-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {payment.paymentStatus}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Amount</p>
                      <p className="font-semibold">₹{payment.merchandisePurchase?.totalAmount || 0}</p>
                    </div>
                  </div>

                  {/* Payment Proof Image */}
                  {payment.paymentProof && (
                    <div className="mb-4">
                      <p className="text-sm text-gray-500 mb-2">Payment Proof:</p>
                      <div className="relative inline-block">
                        <img 
                          src={payment.paymentProof} 
                          alt="Payment proof" 
                          className="max-h-40 rounded cursor-pointer hover:opacity-75"
                          onClick={() => setSelectedImage(payment.paymentProof)}
                        />
                        <button
                          onClick={() => setSelectedImage(payment.paymentProof)}
                          className="absolute top-2 right-2 bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600"
                        >
                          View Full
                        </button>
                      </div>
                    </div>
                  )}

                  {payment.rejectionReason && (
                    <div className="mb-4 bg-red-50 border border-red-200 p-3 rounded">
                      <p className="text-sm text-red-700">
                        <strong>Rejection Reason:</strong> {payment.rejectionReason}
                      </p>
                    </div>
                  )}

                  {/* Actions */}
                  {payment.paymentStatus === 'Pending' && (
                    <div className="flex gap-3 pt-4 border-t">
                      <button
                        onClick={() => handleApprove(payment._id)}
                        className="flex-1 bg-green-600 text-white py-2 rounded hover:bg-green-700 transition font-semibold"
                      >
                        ✓ Approve
                      </button>
                      <button
                        onClick={() => handleReject(payment._id)}
                        className="flex-1 bg-red-600 text-white py-2 rounded hover:bg-red-700 transition font-semibold"
                      >
                        ✕ Reject
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Full Image Modal */}
      {selectedImage && (
        <div
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50"
          onClick={() => setSelectedImage(null)}
        >
          <div className="bg-white rounded-lg max-w-2xl max-h-screen overflow-auto" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-4 right-4 text-gray-600 hover:text-gray-900 text-2xl"
            >
              ✕
            </button>
            <img src={selectedImage} alt="Full payment proof" className="w-full" />
          </div>
        </div>
      )}
    </div>
  );
};

export default MerchandisePaymentApproval;
