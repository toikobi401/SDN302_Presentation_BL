// Runs CRUD over HTTP to check the API before the demo: npm run dev (another terminal), then npm run smoke
// Only creates/deletes SMOKE* records, never touches the seed data.
const assert = require('node:assert/strict');
const { ageOf } = require('./utils/formatters');

const API = process.env.API_URL || 'http://localhost:5000/api';

const call = async (method, path, body) => {
  const res = await fetch(API + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json();
  return { status: res.status, data };
};

const main = async () => {
  let r = await call('POST', '/classes', { code: 'smoke01', name: 'Smoke class', startDate: '2026-12-01' });
  assert.equal(r.status, 201);
  assert.equal(r.data.code, 'SMOKE01'); // uppercase
  assert.equal(typeof r.data._id, 'string'); // ObjectId -> string
  assert.equal(r.data.startDate, '2026-12-01T00:00:00.000Z'); // Date -> ISO string
  const classId = r.data._id;

  assert.equal((await call('POST', '/classes', { code: 'SMOKE01', name: 'dup' })).status, 409);
  assert.equal((await call('POST', '/classes', { code: 'SMOKE02' })).status, 400);
  assert.equal((await call('GET', '/classes/abc')).status, 400); // CastError

  r = await call('POST', '/students', {
    studentCode: 'smoke001',
    fullName: 'Smoke Student',
    tuitionFee: '1000.50',
    dob: '2000-06-15',
    classId,
    address: { street: '1 Test St', city: 'Huế', country: 'Việt Nam' },
    grades: [{ subject: 'A', score: 7 }, { subject: 'B', score: 9 }],
    internalNote: 'staff only',
  });
  assert.equal(r.status, 201);
  assert.deepEqual(r.data.tuitionFee, { $numberDecimal: '1000.50' }); // Decimal128 -> object
  assert.equal(r.data.classId, classId); // not populated: just the id
  const studentId = r.data._id;

  r = await call('GET', `/students?classId=${classId}&search=smoke`);
  assert.equal(r.status, 200);
  assert.equal(r.data.length, 1);
  assert.equal(r.data[0].classId.code, 'SMOKE01'); // populated: object

  // Server-formatted view: shaped JSON, internal fields hidden
  r = await call('GET', `/students/${studentId}?view=formatted`);
  assert.equal(r.status, 200);
  const f = r.data;
  assert.equal(f.id, studentId);
  assert.equal(f._id, undefined);
  assert.equal(f.__v, undefined);
  assert.equal(f.internalNote, undefined);
  assert.equal(f.tuitionFee, 1000.5); // Decimal128 -> number
  assert.equal(f.tuitionFeeText, '1.000,5 ₫');
  assert.equal(f.dobText, '15/06/2000');
  assert.equal(typeof f.age, 'number');
  assert.deepEqual(f.address, { street: '1 Test St', city: 'Huế', country: 'Việt Nam' });
  assert.equal(f.fullAddress, '1 Test St, Huế, Việt Nam');
  assert.deepEqual(f.grades.map((g) => g.subject), ['B', 'A']); // sorted by score
  assert.equal(f.gpa, 8);
  assert.equal(f.className, 'SMOKE01'); // populated class flattened

  r = await call('GET', `/students?view=formatted&search=smoke`);
  assert.equal(r.data.length, 1);
  assert.equal(r.data[0].id, studentId);

  r = await call('GET', '/classes?view=formatted');
  const stats = r.data.find((c) => c.code === 'SMOKE01');
  assert.equal(stats.studentCount, 1);
  assert.equal(stats.avgTuition, 1001); // MongoDB $avg, rounded by the server
  assert.equal(stats._id, undefined);

  assert.equal((await call('PUT', `/students/${studentId}`, { grades: [{ subject: 'X', score: 11 }] })).status, 400);

  r = await call('PUT', `/students/${studentId}`, { fullName: 'Smoke Updated', email: 'not-an-email' });
  assert.equal(r.status, 400); // runValidators
  r = await call('PUT', `/students/${studentId}`, { fullName: 'Smoke Updated' });
  assert.equal(r.status, 200);
  assert.equal(r.data.fullName, 'Smoke Updated');

  assert.equal((await call('DELETE', `/classes/${classId}`)).status, 409); // class still has students
  assert.equal((await call('DELETE', `/students/${studentId}`)).status, 204);
  assert.equal((await call('GET', `/students/${studentId}`)).status, 404);
  assert.equal((await call('DELETE', `/classes/${classId}`)).status, 204);
  assert.equal((await call('GET', '/nope')).status, 404);

  // age boundary: the day before and on the birthday
  assert.equal(ageOf(new Date('2004-03-12'), new Date('2026-03-11')), 21);
  assert.equal(ageOf(new Date('2004-03-12'), new Date('2026-03-12')), 22);

  console.log('Smoke test passed');
};

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
