/**
 * Generate iCalendar (.ics) file content for event
 * @param {Object} eventData - Event information
 * @returns {String} iCalendar file content
 */
const generateICSFile = (eventData) => {
  const formatDate = (date) => {
    return new Date(date)
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}/, '');
  };
  
  const escapeText = (text) => {
    return text
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\n/g, '\\n');
  };
  
  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Felicity Event Management//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${eventData.eventId}@felicity.com`,
    `DTSTAMP:${formatDate(new Date())}`,
    `DTSTART:${formatDate(eventData.startDate)}`,
    `DTEND:${formatDate(eventData.endDate)}`,
    `SUMMARY:${escapeText(eventData.eventName)}`,
    `DESCRIPTION:${escapeText(eventData.description || '')}`,
    `LOCATION:${escapeText(eventData.location || 'IIIT Hyderabad')}`,
    `ORGANIZER:CN=${escapeText(eventData.organizerName)}`,
    'STATUS:CONFIRMED',
    'SEQUENCE:0',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');
  
  return icsContent;
};

/**
 * Generate Google Calendar URL
 * @param {Object} eventData - Event information
 * @returns {String} Google Calendar URL
 */
const generateGoogleCalendarURL = (eventData) => {
  const baseURL = 'https://calendar.google.com/calendar/render';
  
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: eventData.eventName,
    dates: `${formatGoogleDate(eventData.startDate)}/${formatGoogleDate(eventData.endDate)}`,
    details: eventData.description || '',
    location: eventData.location || 'IIIT Hyderabad',
    sprop: 'name:Felicity 2026'
  });
  
  return `${baseURL}?${params.toString()}`;
};

/**
 * Generate Outlook Calendar URL
 * @param {Object} eventData - Event information
 * @returns {String} Outlook Calendar URL
 */
const generateOutlookCalendarURL = (eventData) => {
  const baseURL = 'https://outlook.live.com/calendar/0/deeplink/compose';
  
  const params = new URLSearchParams({
    subject: eventData.eventName,
    startdt: new Date(eventData.startDate).toISOString(),
    enddt: new Date(eventData.endDate).toISOString(),
    body: eventData.description || '',
    location: eventData.location || 'IIIT Hyderabad',
    path: '/calendar/action/compose',
    rru: 'addevent'
  });
  
  return `${baseURL}?${params.toString()}`;
};

/**
 * Format date for Google Calendar
 * @param {Date} date - Date to format
 * @returns {String} Formatted date string
 */
const formatGoogleDate = (date) => {
  return new Date(date)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
};

module.exports = {
  generateICSFile,
  generateGoogleCalendarURL,
  generateOutlookCalendarURL
};
