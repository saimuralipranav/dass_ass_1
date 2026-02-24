import React, { useState, useRef } from 'react';
import jsQR from 'jsqr';
import api from '../../services/api';

const QRScanner = ({ eventId }) => {
  const [scannedData, setScannedData] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const fileInputRef = useRef(null);

  const handleScanResult = async (qrData) => {
    try {
      setError('');
      setSuccess('');

      // Validate QR data is valid JSON
      let parsedData;
      try {
        parsedData = JSON.parse(qrData);
        if (!parsedData.ticketId || !parsedData.eventId || !parsedData.userId) {
          throw new Error('Invalid QR structure');
        }
      } catch (e) {
        setError('Invalid QR code format. Please scan a valid ticket QR code.');
        return;
      }

      // Call backend to verify QR
      const response = await api.post(`/organizer/events/${eventId}/scan-qr`, {
        qrData: qrData
      });

      if (response.data.success) {
        setScannedData(response.data.registration);
        setSuccess('✓ QR verified! Ready to mark attendance.');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid QR code');
      setScannedData(null);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setError('');
    setSuccess('');

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // Create canvas to process image
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);

        // Get image data
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

        // Decode QR code
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert',
        });

        if (code) {
          handleScanResult(code.data);
        } else {
          setError('❌ No QR code found in image. Please ensure the QR code is clear and try again.');
        }
      };
      img.onerror = () => {
        setError('Failed to load image. Please try another file.');
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleMarkAttendance = async () => {
    if (!scannedData) return;

    try {
      setError('');
      await api.patch(`/organizer/registrations/${scannedData._id}/attendance`);
      setSuccess('✅ Attendance marked successfully!');
      setScannedData(null);
      
      // Refresh page to update attendance stats
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to mark attendance');
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6 max-w-md mx-auto">
      <h2 className="text-2xl font-bold mb-4">QR Code Scanner</h2>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
          {success}
        </div>
      )}

      <div className="space-y-4">
        {/* Manual QR Data Input */}
        <div>
          <label className="block text-gray-700 font-semibold mb-2">Paste QR Code Data:</label>
          <textarea
            placeholder="Paste the scanned QR code JSON data here...&#10;Example: {&quot;ticketId&quot;:&quot;...&quot;,&quot;eventId&quot;:&quot;...&quot;,&quot;userId&quot;:&quot;...&quot;}"
            className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary font-mono text-sm"
            rows="6"
            onChange={(e) => {
              if (e.target.value.trim().startsWith('{')) {
                handleScanResult(e.target.value.trim());
              }
            }}
          />
          <p className="text-xs text-gray-500 mt-1">
            💡 Tip: The QR data should be valid JSON starting with &#123;
          </p>
        </div>

        {/* File Upload */}
        <div className="border-t pt-4">
          <label className="block text-gray-700 font-semibold mb-2">Alternative: Upload QR Image</label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
          <p className="text-xs text-gray-500 mt-1">
            ⚠️ Note: QR image decoding requires additional setup
          </p>
        </div>

        {/* Scanned Data */}
        {scannedData && (
          <div className="bg-green-50 border-2 border-green-300 p-4 rounded">
            <h3 className="font-bold text-green-800 mb-3 text-lg">✓ Ticket Verified</h3>
            <div className="space-y-1 text-sm">
              <p><strong>Name:</strong> {scannedData.userId?.firstName} {scannedData.userId?.lastName}</p>
              <p><strong>Email:</strong> {scannedData.userId?.email}</p>
              <p><strong>Ticket ID:</strong> <span className="font-mono text-xs">{scannedData.ticketId}</span></p>
              <p><strong>Event:</strong> {scannedData.eventId?.name}</p>
              {scannedData.paymentStatus && (
                <p><strong>Payment:</strong> <span className={`px-2 py-1 rounded text-xs font-semibold ${
                  scannedData.paymentStatus === 'Approved' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                }`}>{scannedData.paymentStatus}</span></p>
              )}
              <p className={scannedData.attended ? 'text-red-600 font-semibold' : 'text-green-600 font-semibold'}>
                <strong>Attendance:</strong> {scannedData.attended ? '✓ Already Marked' : '○ Not Yet Marked'}
              </p>
            </div>

            {!scannedData.attended && (
              <button
                onClick={handleMarkAttendance}
                className="mt-4 w-full bg-green-600 text-white py-3 rounded hover:bg-green-700 transition font-bold text-lg"
              >
                ✓ Mark Attendance Now
              </button>
            )}
            
            {scannedData.attended && scannedData.attendanceTimestamp && (
              <p className="mt-3 text-xs text-gray-600">
                Marked at: {new Date(scannedData.attendanceTimestamp).toLocaleString()}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="mt-6 pt-4 border-t">
        <p className="text-xs text-gray-500 text-center">
          🔒 Secure QR verification • Real-time attendance tracking
        </p>
      </div>
    </div>
  );
};

export default QRScanner;
