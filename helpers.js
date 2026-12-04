export function fail(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export function run(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

export function isDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function days(start, end) {
  return (Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86400000;
}

export function validTier(value) {
  return value === 'Standard' || value === 'Premium';
}

export function validStatus(value) {
  return ['available', 'maintenance', 'unavailable'].includes(value);
}
