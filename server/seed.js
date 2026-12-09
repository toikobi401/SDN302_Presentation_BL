require('dotenv').config({ quiet: true });

// Wipe and reload sample data from db/*.json: npm run seed
// The JSON files use MongoDB Extended JSON ($oid, $date, $numberDecimal) to keep the
// ObjectId / Date / Decimal128 types on import (Compass or mongoimport --jsonArray work too).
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

  // insertMany through the Model: runs validators and adds createdAt, updatedAt, __v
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
