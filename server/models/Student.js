const { Schema, model } = require('mongoose');

// Nested object: stored inside the student document (no _id of its own)
const addressSchema = new Schema(
  {
    street: { type: String, trim: true },
    city: { type: String, trim: true },
    country: { type: String, trim: true },
  },
  { _id: false }
);

// Array of objects: one entry per subject
const gradeSchema = new Schema(
  {
    subject: { type: String, required: [true, 'subject is required'], trim: true },
    score: { type: Number, required: [true, 'score is required'], min: [0, 'score must be 0-10'], max: [10, 'score must be 0-10'] },
  },
  { _id: false }
);

const studentSchema = new Schema(
  {
    studentCode: { type: String, required: [true, 'studentCode is required'], unique: true, trim: true, uppercase: true },
    fullName: { type: String, required: [true, 'fullName is required'], trim: true },
    email: { type: String, trim: true, lowercase: true, match: [/^\S+@\S+\.\S+$/, 'email is invalid'] },
    dob: { type: Date },
    tuitionFee: { type: Schema.Types.Decimal128 }, // JSON: { "$numberDecimal": "15000000" }
    // Stores only the ObjectId; populate('classId') replaces it with the Class document
    classId: { type: Schema.Types.ObjectId, ref: 'Class', required: [true, 'classId is required'] },
    address: { type: addressSchema },
    grades: { type: [gradeSchema], default: [] },
    internalNote: { type: String, trim: true }, // staff-only: never sent in the formatted view
  },
  { timestamps: true }
);

module.exports = model('Student', studentSchema);
