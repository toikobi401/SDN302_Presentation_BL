const { Schema, model } = require('mongoose');

const studentSchema = new Schema(
  {
    studentCode: { type: String, required: [true, 'studentCode is required'], unique: true, trim: true, uppercase: true },
    fullName: { type: String, required: [true, 'fullName is required'], trim: true },
    email: { type: String, trim: true, lowercase: true, match: [/^\S+@\S+\.\S+$/, 'email is invalid'] },
    dob: { type: Date },
    tuitionFee: { type: Schema.Types.Decimal128 }, // JSON: { "$numberDecimal": "15000000" }
    // Stores only the ObjectId; populate('classId') replaces it with the Class document
    classId: { type: Schema.Types.ObjectId, ref: 'Class', required: [true, 'classId is required'] },
  },
  { timestamps: true }
);

module.exports = model('Student', studentSchema);
