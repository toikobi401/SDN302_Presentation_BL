// Shape database documents into the JSON the client displays as-is (?view=formatted).
// Whitelist on purpose: any field not listed here (__v, internalNote, timestamps) is never sent.

const pad = (n) => String(n).padStart(2, '0');

// Dates are stored as UTC midnight, so read UTC parts to avoid a timezone shift
const formatDate = (d) => (d ? `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}` : null);

const ageOf = (dob, now = new Date()) => {
  if (!dob) return null;
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const beforeBirthday =
    now.getUTCMonth() < dob.getUTCMonth() ||
    (now.getUTCMonth() === dob.getUTCMonth() && now.getUTCDate() < dob.getUTCDate());
  return beforeBirthday ? age - 1 : age;
};

// Decimal128 -> plain number (fine for display; keep Decimal128 for money math in the database)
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

// s: a lean student document, with classId populated or not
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

// c: a class from the stats aggregation (studentCount, avgTuition added by MongoDB)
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

module.exports = { formatStudent, formatClassStats, formatDate, ageOf };
