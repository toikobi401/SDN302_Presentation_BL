const Class = require('../models/Class');
const Student = require('../models/Student');
const handleError = require('../utils/handleError');
const { formatClassStats } = require('../utils/formatters');

// GET /api/classes, or /api/classes?view=formatted for per-class stats computed by MongoDB
exports.getAll = async (req, res) => {
  try {
    if (req.query.view !== 'formatted') return res.json(await Class.find().sort({ code: 1 }));

    const stats = await Class.aggregate([
      { $sort: { code: 1 } },
      { $lookup: { from: 'students', localField: '_id', foreignField: 'classId', as: 'students' } },
      {
        $project: {
          code: 1,
          name: 1,
          room: 1,
          startDate: 1,
          studentCount: { $size: '$students' },
          avgTuition: { $avg: '$students.tuitionFee' }, // null when the class is empty
        },
      },
    ]);
    res.json(stats.map(formatClassStats));
  } catch (err) {
    handleError(res, err);
  }
};

// GET /api/classes/:id  -> reads req.params
exports.getById = async (req, res) => {
  try {
    const found = await Class.findById(req.params.id);
    if (!found) return res.status(404).json({ message: 'Class not found' });
    res.json(found);
  } catch (err) {
    handleError(res, err);
  }
};

// POST /api/classes  -> reads req.body (needs app.use(express.json()))
exports.create = async (req, res) => {
  try {
    res.status(201).json(await Class.create(req.body));
  } catch (err) {
    handleError(res, err);
  }
};

// PUT /api/classes/:id  -> req.params + req.body
exports.update = async (req, res) => {
  try {
    const updated = await Class.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: 'after', // return the document AFTER the update (older Mongoose: new: true)
      runValidators: true, // updates skip validators by default
    });
    if (!updated) return res.status(404).json({ message: 'Class not found' });
    res.json(updated);
  } catch (err) {
    handleError(res, err);
  }
};

// DELETE /api/classes/:id  -> 204, no body
exports.remove = async (req, res) => {
  try {
    const count = await Student.countDocuments({ classId: req.params.id });
    if (count > 0) {
      return res.status(409).json({ message: `Class still has ${count} student(s)` });
    }
    const deleted = await Class.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Class not found' });
    res.status(204).end();
  } catch (err) {
    handleError(res, err);
  }
};
