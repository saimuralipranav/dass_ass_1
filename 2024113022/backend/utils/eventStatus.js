const deriveDisplayStatus = (event, now = new Date()) => {
  if (!event) return 'Draft';

  if (event.status === 'Draft' || event.status === 'Closed' || event.status === 'Completed') {
    return event.status;
  }

  if (event.startDate && event.endDate) {
    if (now >= new Date(event.endDate)) return 'Completed';
    if (now >= new Date(event.startDate)) return 'Ongoing';
  }

  return 'Published';
};

const withDisplayStatus = (event, now = new Date()) => {
  const plain = event.toObject ? event.toObject() : event;
  return {
    ...plain,
    displayStatus: deriveDisplayStatus(plain, now)
  };
};

module.exports = {
  deriveDisplayStatus,
  withDisplayStatus
};
