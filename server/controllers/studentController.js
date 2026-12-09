const Student = require('../models/Student');
const Class = require('../models/Class');
const handleError = require('../utils/handleError');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const classMissing = async (classId) => classId !== undefined && !(await Class.exists({ _id: classId }));

// GET /api/students?classId=...&search=...  -> reads req.query (values are always strings)
exports.getAll = async (req, res) => {
  try {
    const { classId, search } = req.query;
    const filter = {};
    // String(): client query must not become an operator object like { $ne: ... }
    if (classId) filter.classId = String(classId);
    if (search) filter.fullName = { $regex: escapeRegex(String(search)), $options: 'i' };

    const students = await Student.find(filter)
      .populate('classId', 'code name') // ObjectId -> { _id, code, name }
      .sort({ studentCode: 1 });
    res.json(students);
  } catch (err) {
    handleError(res, err);
  }
};

// GET /api/students/:id
exports.getById = async (req, res) => {
  try {
    const found = await Student.findById(req.params.id).populate('classId', 'code name');
    if (!found) return res.status(404).json({ message: 'Student not found' });
    res.json(found);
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
