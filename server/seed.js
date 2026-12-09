require('dotenv').config({ quiet: true });

// Xoá và nạp lại dữ liệu mẫu từ db/*.json: npm run seed
// File JSON viết theo MongoDB Extended JSON ($oid, $date, $numberDecimal) để giữ đúng kiểu
// ObjectId / Date / Decimal128 khi import (cũng import được bằng Compass hoặc mongoimport --jsonArray).
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Class = require('./models/Class');
const Student = require('./models/Student');

const { EJSON } = mongoose.mongo.BSON;
const load = (file) => EJSON.parse(fs.readFileSync(path.join(__dirname, 'db', file), 'utf8'));

const run = async () => {
  await connectDB();
  await Student.deleteMany({});
  await Class.deleteMany({});

  // insertMany qua Model: chạy validator và tự thêm createdAt, updatedAt, __v
  await Class.insertMany(load('classes.json'));
  await Student.insertMany(load('students.json'));

  console.log('Seeded:', await Class.countDocuments(), 'classes,', await Student.countDocuments(), 'students');
};

run()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
