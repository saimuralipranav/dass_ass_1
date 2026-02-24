import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Navbar from '../common/Navbar';
import api from '../../services/api';
import EventForum from '../common/EventForum';
import MerchandisePaymentUpload from './MerchandisePaymentUpload';

const EventDetails = () => {
  const { id } = useParams();
  const [eventData, setEventData] = useState(null);
  const [calendarData, setCalendarData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const fetchEvent = useCallback(async () => {
    try {
      const response = await api.get(`/events/${id}`);
      setEventData(response.data);

      const event = response.data.event;
      const registration = response.data.registration;
      const isRegistered = response.data.isRegistered;
      
      const canDownloadCalendar = isRegistered && (
        event.type !== 'Merchandise' || ['Approved', 'Completed'].includes(registration?.paymentStatus)
      );

      if (canDownloadCalendar) {
        try {
          const calendarResponse = await api.get(`/events/${id}/calendar`);
          setCalendarData(calendarResponse.data.calendar);
        } catch (error) {
          setCalendarData(null);
        }
      }
    } catch (error) {
      setEventData(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchEvent();
  }, [fetchEvent]);

  useEffect(() => {
    if (!eventData?.event || eventData.event.type !== 'Merchandise') return;
    const variants = eventData.event.merchandiseDetails?.variants || [];
    if (variants.length > 0 && !selectedVariantId) {
      setSelectedVariantIndex(0);
      setSelectedVariantId(variants[0]?.variantId || 'index:0');
    }
  }, [eventData, selectedVariantId]);

  const handleRegister = async () => {
    setRegistering(true);
    try {
      const payload = {};
      if (eventData.event.type === 'Merchandise') {
        payload.quantity = quantity;
        if (selectedVariantId && !selectedVariantId.startsWith('index:')) {
          payload.variantId = selectedVariantId;
        } else {
          payload.variantIndex = selectedVariantIndex;
        }
      }

      await api.post(`/events/${id}/register`, payload);
      await fetchEvent();
      alert('Registration submitted successfully');
    } catch (error) {
      alert(error.response?.data?.error || 'Registration failed');
    } finally {
      setRegistering(false);
    }
  };

  if (loading) return <div className="flex justify-center items-center min-h-screen">Loading...</div>;
  if (!eventData?.event) return <div className="flex justify-center items-center min-h-screen">Event not found</div>;

  const event = eventData.event;
  const now = new Date();
  const registrationClosed = now > new Date(event.registrationDeadline) || now >= new Date(event.startDate) || event.currentRegistrations >= event.registrationLimit;
  const isMerchandise = event.type === 'Merchandise';
  const variants = event.merchandiseDetails?.variants || [];
  const selectedVariant = variants.find(variant => variant.variantId === selectedVariantId) || variants[selectedVariantIndex];
  const minPrice = variants.length ? Math.min(...variants.map(variant => variant.price || 0)) : event.registrationFee;
  const maxPrice = variants.length ? Math.max(...variants.map(variant => variant.price || 0)) : event.registrationFee;
  const priceLabel = isMerchandise
    ? (minPrice === maxPrice ? `₹${minPrice}` : `₹${minPrice}+`)
    : `₹${event.registrationFee}`;
  const registration = eventData.registration;
  const canAccessForum = eventData.isRegistered && (!isMerchandise || ['Approved', 'Completed'].includes(registration?.paymentStatus));
  const purchaseLimit = event.merchandiseDetails?.purchaseLimit || 1;
  const allVariantsOutOfStock = isMerchandise && variants.length > 0 && variants.every((variant) => (variant.stockQuantity || 0) <= 0);
  const selectedVariantOutOfStock = isMerchandise && !!selectedVariant && (selectedVariant.stockQuantity || 0) <= 0;

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <Link to="/events" className="text-blue-600">← Back to Browse Events</Link>

        <div className="bg-white rounded-lg shadow p-6 mt-4">
          <h1 className="text-3xl font-bold mb-2">{event.name}</h1>
          <p className="text-gray-600 mb-4">{event.description}</p>

          <div className="grid md:grid-cols-2 gap-4 text-sm">
            <p><strong>Organizer:</strong> {event.organizerId?.name}</p>
            <p><strong>Type:</strong> {event.type}</p>
            <p><strong>Eligibility:</strong> {event.eligibility}</p>
            <p><strong>Status:</strong> {event.displayStatus || event.status}</p>
            <p><strong>Registration Deadline:</strong> {new Date(event.registrationDeadline).toLocaleString()}</p>
            <p><strong>Start:</strong> {new Date(event.startDate).toLocaleString()}</p>
            <p><strong>End:</strong> {new Date(event.endDate).toLocaleString()}</p>
            <p><strong>{isMerchandise ? 'Price' : 'Fee'}:</strong> {priceLabel}</p>
            <p><strong>Spots:</strong> {event.currentRegistrations}/{event.registrationLimit}</p>
          </div>

          <div className="mt-6">
            {eventData.isRegistered ? (
              isMerchandise ? (
                <div className="bg-blue-50 border border-blue-200 rounded p-4">
                  <p className="font-semibold text-blue-700">Purchase status: {registration?.paymentStatus || 'Pending'}</p>
                  {registration?.paymentStatus === 'Approved' && registration?.ticketId && (
                    <p className="text-sm mt-1">Ticket: {registration.ticketId}</p>
                  )}
                  {registration?.paymentStatus === 'Rejected' && registration?.rejectionReason && (
                    <p className="text-sm mt-1 text-red-600">Reason: {registration.rejectionReason}</p>
                  )}

                  {calendarData && (
                    <div className="mt-3 flex flex-wrap gap-3">
                      <a
                        href={`data:text/calendar;charset=utf-8,${encodeURIComponent(calendarData.icsFile)}`}
                        download={`${event.name}.ics`}
                        className="bg-blue-600 text-white px-3 py-2 rounded"
                      >
                        Download .ics
                      </a>
                      <a href={calendarData.googleCalendarURL} target="_blank" rel="noreferrer" className="bg-white border px-3 py-2 rounded">
                        Google Calendar
                      </a>
                      <a href={calendarData.outlookCalendarURL} target="_blank" rel="noreferrer" className="bg-white border px-3 py-2 rounded">
                        Outlook
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-green-50 border border-green-200 rounded p-4">
                  <p className="font-semibold text-green-700">You are registered for this event.</p>
                  {eventData.registration?.ticketId && <p className="text-sm mt-1">Ticket: {eventData.registration.ticketId}</p>}

                  {calendarData && (
                    <div className="mt-3 flex flex-wrap gap-3">
                      <a
                        href={`data:text/calendar;charset=utf-8,${encodeURIComponent(calendarData.icsFile)}`}
                        download={`${event.name}.ics`}
                        className="bg-blue-600 text-white px-3 py-2 rounded"
                      >
                        Download .ics
                      </a>
                      <a href={calendarData.googleCalendarURL} target="_blank" rel="noreferrer" className="bg-white border px-3 py-2 rounded">
                        Google Calendar
                      </a>
                      <a href={calendarData.outlookCalendarURL} target="_blank" rel="noreferrer" className="bg-white border px-3 py-2 rounded">
                        Outlook
                      </a>
                    </div>
                  )}
                </div>
              )
            ) : (
              <div className="space-y-4">
                {isMerchandise && (
                  <div className="bg-gray-50 border rounded p-4">
                    <h3 className="font-semibold text-gray-800 mb-3">Select Variant</h3>
                    {variants.length > 0 ? (
                      <div className="space-y-3">
                        <select
                          value={selectedVariantId}
                          onChange={(e) => {
                            const value = e.target.value;
                            if (value.startsWith('index:')) {
                              const index = parseInt(value.replace('index:', ''), 10);
                              setSelectedVariantIndex(Number.isNaN(index) ? 0 : index);
                              setSelectedVariantId(value);
                            } else {
                              setSelectedVariantId(value);
                              const index = variants.findIndex(variant => variant.variantId === value);
                              if (index >= 0) setSelectedVariantIndex(index);
                            }
                          }}
                          className="w-full border rounded px-3 py-2"
                        >
                          {variants.map((variant, index) => {
                            const optionValue = variant.variantId || `index:${index}`;
                            return (
                              <option key={optionValue} value={optionValue}>
                                {variant.size || 'N/A'} / {variant.color || 'N/A'} - ₹{variant.price} (Stock: {variant.stockQuantity})
                              </option>
                            );
                          })}
                        </select>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-sm text-gray-600 mb-1">Quantity</label>
                            <input
                              type="number"
                              min="1"
                              max={purchaseLimit}
                              value={quantity}
                              onChange={(e) => setQuantity(parseInt(e.target.value, 10) || 1)}
                              className="w-full border rounded px-3 py-2"
                            />
                          </div>
                          <div>
                            <label className="block text-sm text-gray-600 mb-1">Total</label>
                            <div className="w-full border rounded px-3 py-2 bg-white">
                              ₹{(selectedVariant?.price || 0) * quantity}
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-gray-600">No variants available for this merchandise.</p>
                    )}

                    {(event.merchandiseDetails?.paymentMode || event.merchandiseDetails?.upiId) && (
                      <div className="mt-3 text-sm text-gray-700">
                        {event.merchandiseDetails?.paymentMode && (
                          <p><strong>Payment Mode:</strong> {event.merchandiseDetails.paymentMode}</p>
                        )}
                        {event.merchandiseDetails?.upiId && (
                          <p><strong>UPI ID:</strong> {event.merchandiseDetails.upiId}</p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <button
                  onClick={handleRegister}
                  disabled={registering || registrationClosed || (isMerchandise && (variants.length === 0 || allVariantsOutOfStock || selectedVariantOutOfStock))}
                  className="bg-primary text-white px-6 py-2 rounded disabled:bg-gray-400"
                >
                  {registering ? 'Submitting...' : isMerchandise ? 'Purchase' : 'Register'}
                </button>

                {isMerchandise && (allVariantsOutOfStock || selectedVariantOutOfStock) && (
                  <p className="text-red-600 mt-2 text-sm">This item/variant is out of stock.</p>
                )}
              </div>
            )}

            {registrationClosed && !eventData.isRegistered && (
              <p className="text-red-600 mt-2 text-sm">Registration is closed (deadline passed or capacity reached).</p>
            )}
          </div>
        </div>

        {isMerchandise && eventData.isRegistered && registration && (
          <MerchandisePaymentUpload registration={registration} onSuccess={fetchEvent} />
        )}

        {canAccessForum && <EventForum eventId={id} />}
      </div>
    </div>
  );
};

export default EventDetails;
