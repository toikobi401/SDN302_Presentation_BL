require('dotenv').config({ quiet: true }); // nạp .env vào process.env (phải chạy trước mọi thứ)
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const Class = require('./models/Class');
const Student = require('./models/Student');

// =====================================================
// PHẦN CÓ SẴN (không cần sửa)
// =====================================================
const PORT = process.env.PORT || 5000;

const app = express();

// DEMO CORS: comment dòng này -> trình duyệt chặn React (localhost:3000), Postman vẫn gọi được
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000' }));

// Đọc body JSON -> req.body. Thiếu dòng này thì req.body là undefined
app.use(express.json());

// Đổi lỗi Mongoose thành status code + JSON { message } thống nhất cho client
const handleError = (res, err) => {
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

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ?view=formatted -> server định dạng sẵn; còn lại -> trả document Mongoose gốc
const isFormatted = (req) => req.query.view === 'formatted';

const classMissing = async (classId) => classId !== undefined && !(await Class.exists({ _id: classId }));

// -----------------------------------------------------
// FORMATTERS: document trong DB -> JSON client hiển thị luôn (?view=formatted)
// Cố ý liệt kê từng field: field không có ở đây (__v, internalNote, timestamps) sẽ không bao giờ bị gửi đi.
// -----------------------------------------------------
const pad = (n) => String(n).padStart(2, '0');

// Ngày lưu ở 0h UTC nên đọc theo UTC để không bị lệch múi giờ
const formatDate = (d) => (d ? `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}` : null);

const ageOf = (dob, now = new Date()) => {
  if (!dob) return null;
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const beforeBirthday =
    now.getUTCMonth() < dob.getUTCMonth() ||
    (now.getUTCMonth() === dob.getUTCMonth() && now.getUTCDate() < dob.getUTCDate());
  return beforeBirthday ? age - 1 : age;
};

// Decimal128 -> number thường (đủ để hiển thị; tính tiền thì vẫn giữ Decimal128 trong DB)
const toNumber = (dec) => (dec == null ? null : Number(dec.toString()));

const formatMoney = (n) => (n == null ? null : `${n.toLocaleString('vi-VN')} ₫`);

const round = (n, digits) => Math.round(n * 10 ** digits) / 10 ** digits;

const formatAddress = (a) => ({
  street: a?.street ?? null,
  city: a?.city ?? null,
  country: a?.country ?? null,
});

const joinAddress = (a) => {
  const parts = [a?.street, a?.city, a?.country].filter(Boolean);
  return parts.length ? parts.join(', ') : null;
};

// s: document sinh viên dạng lean, classId đã populate hoặc chưa
const formatStudent = (s, now = new Date()) => {
  const grades = [...(s.grades ?? [])]
    .map(({ subject, score }) => ({ subject, score }))
    .sort((a, b) => b.score - a.score);
  const tuitionFee = toNumber(s.tuitionFee);
  const cls = s.classId && s.classId._id ? s.classId : null;

  return {
    id: String(s._id),
    studentCode: s.studentCode,
    fullName: s.fullName,
    email: s.email ?? null,
    dobText: formatDate(s.dob),
    age: ageOf(s.dob, now),
    tuitionFee,
    tuitionFeeText: formatMoney(tuitionFee),
    classId: cls ? String(cls._id) : s.classId ? String(s.classId) : null,
    className: cls ? cls.code : null,
    address: formatAddress(s.address),
    fullAddress: joinAddress(s.address),
    grades,
    gpa: grades.length ? round(grades.reduce((sum, g) => sum + g.score, 0) / grades.length, 2) : null,
  };
};

// c: một lớp từ aggregation thống kê (studentCount, avgTuition do MongoDB tính)
const formatClassStats = (c) => {
  const avgTuition = c.avgTuition == null ? null : Math.round(toNumber(c.avgTuition));
  return {
    id: String(c._id),
    code: c.code,
    name: c.name,
    room: c.room ?? null,
    startDateText: formatDate(c.startDate),
    studentCount: c.studentCount,
    avgTuition,
    avgTuitionText: formatMoney(avgTuition),
  };
};

// =====================================================
// PHẦN 1: LỚP HỌC  /api/classes
// =====================================================

// GET /api/classes, hoặc /api/classes?view=formatted để lấy thống kê từng lớp do MongoDB tính
app.get('/api/classes', async (req, res) => {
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
          avgTuition: { $avg: '$students.tuitionFee' }, // null khi lớp chưa có sinh viên
        },
      },
    ]);
    res.json(stats.map(formatClassStats));
  } catch (err) {
    handleError(res, err);
  }
});

// POST /api/classes  -> đọc req.body (cần app.use(express.json()))
app.post('/api/classes', async (req, res) => {
  try {
    res.status(201).json(await Class.create(req.body));
  } catch (err) {
    handleError(res, err);
  }
});

// GET /api/classes/:className

// GET /api/classes/:id  -> đọc req.params
app.get('/api/classes/:id', async (req, res) => {
  try {
    const found = await Class.findById(req.params.id);
    if (!found) return res.status(404).json({ message: 'Class not found' });
    res.json(found);
  } catch (err) {
    handleError(res, err);
  }
});

// PUT /api/classes/:id  -> req.params + req.body
app.put('/api/classes/:id', async (req, res) => {
  try {
    const updated = await Class.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: 'after', // trả document SAU khi cập nhật (Mongoose cũ: new: true)
      runValidators: true, // mặc định update bỏ qua validator
    });
    if (!updated) return res.status(404).json({ message: 'Class not found' });
    res.json(updated);
  } catch (err) {
    handleError(res, err);
  }
});

// DELETE /api/classes/:id  -> 204, không có body
app.delete('/api/classes/:id', async (req, res) => {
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
});

// =====================================================
// PHẦN 2: SINH VIÊN  /api/students
// =====================================================

// GET /api/students?classId=...&search=...&view=formatted  -> đọc req.query (giá trị luôn là chuỗi)
app.get('/api/students', async (req, res) => {
  try {
    const { classId, search } = req.query;
    const filter = {};
    // String(): không để query của client thành object toán tử kiểu { $ne: ... }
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
});

// POST /api/students
app.post('/api/students', async (req, res) => {
  try {
    if (await classMissing(req.body.classId)) return res.status(400).json({ message: 'Class does not exist' });
    res.status(201).json(await Student.create(req.body));
  } catch (err) {
    handleError(res, err);
  }
});

// GET /api/students/:id
app.get('/api/students/:id', async (req, res) => {
  try {
    const query = Student.findById(req.params.id).populate('classId', 'code name');
    const found = isFormatted(req) ? await query.lean() : await query;
    if (!found) return res.status(404).json({ message: 'Student not found' });
    res.json(isFormatted(req) ? formatStudent(found) : found);
  } catch (err) {
    handleError(res, err);
  }
});

// PUT /api/students/:id
app.put('/api/students/:id', async (req, res) => {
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
});

// DELETE /api/students/:id
app.delete('/api/students/:id', async (req, res) => {
  try {
    const deleted = await Student.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Student not found' });
    res.status(204).end();
  } catch (err) {
    handleError(res, err);
  }
});

// =====================================================
// LIVE CODING (TODO 1 -> 4): mỗi route trả dữ liệu giả cho tới khi viết code thật
// =====================================================

// TODO 1: GET /api/classes/search?name=soft  -> tìm lớp theo tên
app.get('/api/classes/search', (req, res) => {
  res.json([{ _id: 'placeholder', code: 'TODO1', name: 'Placeholder class' }]);
});

// TODO 2: GET /api/classes/:id/students  -> một lớp kèm danh sách sinh viên
app.get('/api/classes/:id/students', (req, res) => {
  res.json({
    class: { _id: req.params.id, code: 'TODO2', name: 'Placeholder class' },
    count: 1,
    students: [{ _id: 'placeholder', studentCode: 'TODO2', fullName: 'Placeholder student', email: 'todo@example.com' }],
  });
});

// TODO 3: GET /api/students/top?limit=3  -> top sinh viên theo GPA (aggregation của MongoDB)
app.get('/api/students/top', (req, res) => {
  res.json([{ studentCode: 'TODO3', fullName: 'Placeholder student', gpa: 0, className: 'TODO3' }]);
});

// TODO 4: POST /api/students/:id/grades   body: { subject, score }  -> thêm một điểm
app.post('/api/students/:id/grades', (req, res) => {
  res.status(201).json([{ subject: 'TODO4', score: 0 }]);
});

// =====================================================
// 404 + KHỞI ĐỘNG (không cần sửa)
// =====================================================

// 404 cũng trả JSON để client luôn đọc được { message }
app.use((req, res) => res.status(404).json({ message: `Not found: ${req.method} ${req.originalUrl}` }));

// Chỉ khởi động khi chạy trực tiếp (node app.js); smoke-test.js chỉ import ageOf
if (require.main === module) {
  connectDB()
    .then(() => app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`)))
    .catch((err) => {
      console.error('Cannot connect MongoDB:', err.message);
      process.exit(1);
    });
}

module.exports = { ageOf };
