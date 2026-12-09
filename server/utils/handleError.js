// Map Mongoose errors to a status code + a consistent JSON { message } for the client
module.exports = (res, err) => {
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid ${err.path}: ${err.value}` });
  }
  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join(', ') });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: `Duplicate value: ${JSON.stringify(err.keyValue)}` });
  }
  console.error(err);
  return res.status(500).json({ message: 'Internal server error' });
};
