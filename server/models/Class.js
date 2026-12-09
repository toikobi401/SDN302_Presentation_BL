const { Schema, model } = require('mongoose');

const classSchema = new Schema(
  {
    code: { type: String, required: [true, 'code is required'], unique: true, trim: true, uppercase: true },
    name: { type: String, required: [true, 'name is required'], trim: true },
    room: { type: String, trim: true },
    startDate: { type: Date }, // JSON: ISO string "2026-09-07T00:00:00.000Z"
  },
  { timestamps: true } // adds createdAt, updatedAt automatically
);

module.exports = model('Class', classSchema);
