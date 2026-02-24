import React, { useState } from 'react';
import api from '../../services/api';

const MerchandisePaymentUpload = ({ registration, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result);
      };
      reader.readAsDataURL(selectedFile);
      setError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!file) {
      setError('Please select a file');
      return;
    }

    const formData = new FormData();
    formData.append('paymentProof', file);

    setLoading(true);
    try {
      await api.post(
        `/participant/registrations/${registration._id}/upload-payment`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        }
      );

      setError('');
      setFile(null);
      setPreview(null);
      onSuccess();
      alert('Payment proof uploaded successfully! Waiting for organizer approval.');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to upload payment proof');
    } finally {
      setLoading(false);
    }
  };

  if (registration.paymentStatus === 'Approved' || registration.paymentStatus === 'Completed') {
    return null;
  }

  return (
    <div className="bg-white rounded-lg shadow p-6 mb-6">
      <h2 className="text-2xl font-bold mb-4">Payment Verification</h2>
      
      {registration.paymentStatus === 'Pending' && (
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-4">
          <p className="text-yellow-700">
            <strong>Status:</strong> Pending Organizer Approval
          </p>
          <p className="text-sm text-yellow-600 mt-2">
            Your payment proof has been submitted and is awaiting organizer verification.
          </p>
        </div>
      )}

      {registration.paymentStatus === 'Rejected' && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-4">
          <p className="text-red-700">
            <strong>Status:</strong> Payment Rejected
          </p>
          <p className="text-sm text-red-600 mt-2">
            Reason: {registration.rejectionReason}
          </p>
          <p className="text-sm text-red-600 mt-2">Please upload a new payment proof.</p>
        </div>
      )}

      {(registration.paymentStatus === 'Rejected' || !registration.paymentProof) && (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          <div>
            <label className="block text-gray-700 font-semibold mb-2">Upload Payment Proof</label>
            <p className="text-sm text-gray-600 mb-3">
              Accepted formats: JPG, PNG (Max 5MB)
            </p>
            
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />
          </div>

          {preview && (
            <div>
              <p className="text-sm text-gray-600 mb-2">Preview:</p>
              <img src={preview} alt="Preview" className="max-h-48 rounded border" />
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !file}
            className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:bg-gray-400 transition font-semibold"
          >
            {loading ? 'Uploading...' : 'Upload Payment Proof'}
          </button>
        </form>
      )}
    </div>
  );
};

export default MerchandisePaymentUpload;
