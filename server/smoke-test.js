// Chạy CRUD qua HTTP để kiểm tra API trước khi demo: npm run dev (terminal khác) rồi npm run smoke
// Chỉ tạo/xoá dữ liệu có mã SMOKE*, không đụng dữ liệu seed.
const assert = require('node:assert/strict');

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

  r = await call('POST', '/students', { studentCode: 'smoke001', fullName: 'Smoke Student', tuitionFee: '1000.50', classId });
  assert.equal(r.status, 201);
  assert.deepEqual(r.data.tuitionFee, { $numberDecimal: '1000.50' }); // Decimal128 -> object
  assert.equal(r.data.classId, classId); // chưa populate: chỉ là id
  const studentId = r.data._id;

  r = await call('GET', `/students?classId=${classId}&search=smoke`);
  assert.equal(r.status, 200);
  assert.equal(r.data.length, 1);
  assert.equal(r.data[0].classId.code, 'SMOKE01'); // đã populate: object

  r = await call('PUT', `/students/${studentId}`, { fullName: 'Smoke Updated', email: 'not-an-email' });
  assert.equal(r.status, 400); // runValidators
  r = await call('PUT', `/students/${studentId}`, { fullName: 'Smoke Updated' });
  assert.equal(r.status, 200);
  assert.equal(r.data.fullName, 'Smoke Updated');

  assert.equal((await call('DELETE', `/classes/${classId}`)).status, 409); // còn sinh viên
  assert.equal((await call('DELETE', `/students/${studentId}`)).status, 204);
  assert.equal((await call('GET', `/students/${studentId}`)).status, 404);
  assert.equal((await call('DELETE', `/classes/${classId}`)).status, 204);
  assert.equal((await call('GET', '/nope')).status, 404);

  console.log('Smoke test passed');
};

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
