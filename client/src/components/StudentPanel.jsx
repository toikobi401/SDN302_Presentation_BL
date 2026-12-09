import { useEffect, useState } from 'react';
import { getStudents, createStudent, updateStudent, deleteStudent } from '../api/studentApi';
import { decimalToNumber, errorMessage, formatDate, formatMoney, toDateInput } from '../utils/format';
import RawJson from './RawJson';

const emptyForm = { studentCode: '', fullName: '', email: '', dob: '', tuitionFee: '', classId: '' };

export default function StudentPanel({ classes }) {
  const [students, setStudents] = useState([]);
  const [filter, setFilter] = useState({ classId: '', search: '' });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      // Bỏ field rỗng để query string gọn: /students?classId=...&search=...
      const params = Object.fromEntries(Object.entries(filter).filter(([, v]) => v));
      setStudents(await getStudents(params));
      setLoadError('');
    } catch (err) {
      setLoadError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Tải lại khi đổi bộ lọc hoặc khi danh sách lớp thay đổi (mã lớp đã populate có thể đổi)
  useEffect(() => {
    load();
  }, [filter, classes]); // eslint-disable-line react-hooks/exhaustive-deps

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const reset = () => {
    setForm(emptyForm);
    setEditingId(null);
    setError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    // Chuỗi rỗng không cast được sang Decimal128/Date -> gửi null
    const body = { ...form, tuitionFee: form.tuitionFee || null, dob: form.dob || null };
    try {
      if (editingId) await updateStudent(editingId, body); // PUT /students/:id
      else await createStudent(body); // POST /students
      reset();
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const edit = (s) => {
    setEditingId(s._id);
    setForm({
      studentCode: s.studentCode,
      fullName: s.fullName,
      email: s.email ?? '',
      dob: toDateInput(s.dob),
      tuitionFee: decimalToNumber(s.tuitionFee) ?? '',
      classId: s.classId?._id ?? s.classId, // đã populate: object; chưa populate: chuỗi id
    });
    setError('');
  };

  const remove = async (s) => {
    if (!window.confirm(`Xoá sinh viên ${s.fullName}?`)) return;
    try {
      await deleteStudent(s._id); // DELETE /students/:id -> 204
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <section>
      <h2>Students <small>(axios)</small></h2>

      <div className="form">
        <select value={filter.classId} onChange={(e) => setFilter({ ...filter, classId: e.target.value })}>
          <option value="">Tất cả lớp</option>
          {classes.map((c) => <option key={c._id} value={c._id}>{c.code}</option>)}
        </select>
        <input
          placeholder="Tìm theo tên..."
          value={filter.search}
          onChange={(e) => setFilter({ ...filter, search: e.target.value })}
        />
      </div>

      <form onSubmit={submit} className="form">
        <input name="studentCode" placeholder="MSSV *" value={form.studentCode} onChange={change} />
        <input name="fullName" placeholder="Họ tên *" value={form.fullName} onChange={change} />
        <input name="email" placeholder="Email" value={form.email} onChange={change} />
        <input name="dob" type="date" value={form.dob} onChange={change} />
        <input name="tuitionFee" type="number" step="any" placeholder="Học phí" value={form.tuitionFee} onChange={change} />
        <select name="classId" value={form.classId} onChange={change}>
          <option value="">-- Chọn lớp * --</option>
          {classes.map((c) => <option key={c._id} value={c._id}>{c.code}</option>)}
        </select>
        <button type="submit">{editingId ? 'Cập nhật' : 'Thêm sinh viên'}</button>
        {editingId && <button type="button" onClick={reset}>Huỷ</button>}
      </form>
      {error && <p className="error">{error}</p>}

      {loading && <p>Đang tải...</p>}
      {loadError && <p className="error">{loadError}</p>}
      {!loading && !loadError && (
        <table>
          <thead>
            <tr><th>MSSV</th><th>Họ tên</th><th>Email</th><th>Ngày sinh</th><th>Học phí</th><th>Lớp</th><th></th></tr>
          </thead>
          <tbody>
            {students.length === 0 && <tr><td colSpan="7">Không có sinh viên</td></tr>}
            {students.map((s) => (
              <tr key={s._id}>
                <td>{s.studentCode}</td>
                <td>{s.fullName}</td>
                <td>{s.email}</td>
                <td>{formatDate(s.dob)}</td>
                <td className="num">{formatMoney(s.tuitionFee)}</td>
                <td>{s.classId?.code}</td>
                <td className="actions">
                  <button onClick={() => edit(s)}>Sửa</button>
                  <button onClick={() => remove(s)}>Xoá</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <RawJson data={students} />
    </section>
  );
}
