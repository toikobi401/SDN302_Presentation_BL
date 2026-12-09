// Xoá và tạo lại dữ liệu mẫu: npm run seed
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Class = require('./models/Class');
const Student = require('./models/Student');

const run = async () => {
  await connectDB();
  await Student.deleteMany({});
  await Class.deleteMany({});

  const [se1801, se1802, ai1801] = await Class.create([
    { code: 'SE1801', name: 'Software Engineering 1', room: 'BE-301', startDate: '2026-09-07' },
    { code: 'SE1802', name: 'Software Engineering 2', room: 'BE-302', startDate: '2026-09-07' },
    { code: 'AI1801', name: 'Artificial Intelligence', room: 'AL-205', startDate: '2026-09-14' },
  ]);

  await Student.create([
    { studentCode: 'HE180001', fullName: 'Nguyễn Văn An', email: 'an.nv@example.com', dob: '2004-03-12', tuitionFee: '28500000', classId: se1801._id },
    { studentCode: 'HE180002', fullName: 'Trần Thị Bình', email: 'binh.tt@example.com', dob: '2004-07-25', tuitionFee: '28500000', classId: se1801._id },
    { studentCode: 'HE180003', fullName: 'Lê Hoàng Cường', email: 'cuong.lh@example.com', dob: '2004-11-02', tuitionFee: '14250000.50', classId: se1801._id },
    { studentCode: 'HE180004', fullName: 'Phạm Minh Dũng', email: 'dung.pm@example.com', dob: '2004-01-30', tuitionFee: '28500000', classId: se1802._id },
    { studentCode: 'HE180005', fullName: 'Hoàng Thu Hà', email: 'ha.ht@example.com', dob: '2004-05-18', tuitionFee: '28500000', classId: se1802._id },
    { studentCode: 'HE180006', fullName: 'Vũ Đức Khang', email: 'khang.vd@example.com', dob: '2004-09-09', tuitionFee: '30000000', classId: ai1801._id },
    { studentCode: 'HE180007', fullName: 'Đỗ Ngọc Lan', email: 'lan.dn@example.com', dob: '2004-12-21', tuitionFee: '30000000', classId: ai1801._id },
  ]);

  console.log('Seeded:', await Class.countDocuments(), 'classes,', await Student.countDocuments(), 'students');
};

run()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
