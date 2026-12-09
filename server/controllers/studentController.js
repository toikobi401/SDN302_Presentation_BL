const Student = require('../models/Student');
const Class = require('../models/Class');
const handleError = require('../utils/handleError');
const { formatStudent } = require('../utils/formatters');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ?view=formatted -> shaped by the server; anything else -> raw Mongoose documents
const isFormatted = (req) => req.query.view === 'formatted';

const classMissing = async (classId) => classId !== undefined && !(await Class.exists({ _id: classId }));

// GET /api/students?classId=...&search=...&view=formatted  -> reads req.query (values are always strings)
exports.getAll = async (req, res) => {
  try {
    const { classId, search } = req.query;
    const filter = {};
    // String(): client query must not become an operator object like { $ne: ... }
    if (classId) filter.classId = String(classId);
    if (search) filter.fullName = { $regex: escapeRegex(String(search)), $options: 'i' };

    const query = Student.find(filter)
      .populate('classId', 'code name') // ObjectId -> { _id, code, name }
      .sort({ studentCode: 1 });
    if (isFormatted(req)) return res.json((await query.lean()).map((s) => formatStudent(s)));
    res.json(await query);
  } catch (err) {
    handleError(res, err);
  }
};

// GET /api/students/:id
exports.getById = async (req, res) => {
  try {
    const query = Student.findById(req.params.id).populate('classId', 'code name');
    const found = isFormatted(req) ? await query.lean() : await query;
    if (!found) return res.status(404).json({ message: 'Student not found' });
    res.json(isFormatted(req) ? formatStudent(found) : found);
  } catch (err) {
    handleError(res, err);
  }
};

// POST /api/students
exports.create = async (req, res) => {
  try {
    if (await classMissing(req.body.classId)) return res.status(400).json({ message: 'Class does not exist' });
    res.status(201).json(await Student.create(req.body));
  } catch (err) {
    handleError(res, err);
  }
};

// PUT /api/students/:id
exports.update = async (req, res) => {
  try {
    if (await classMissing(req.body.classId)) return res.status(400).json({ message: 'Class does not exist' });
    const updated = await Student.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: 'after',
      runValidators: true,
    }).populate('classId', 'code name');
    if (!updated) return res.status(404).json({ message: 'Student not found' });
    res.json(updated);
  } catch (err) {
    handleError(res, err);
  }
};

// DELETE /api/students/:id
exports.remove = async (req, res) => {
  try {
    const deleted = await Student.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Student not found' });
    res.status(204).end();
  } catch (err) {
    handleError(res, err);
  }
};
