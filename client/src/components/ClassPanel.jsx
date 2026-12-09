import { useState } from 'react';
import { createClass, updateClass, deleteClass } from '../api/classApi';
import { formatDate, toDateInput } from '../utils/format';
import RawJson from './RawJson';

const emptyForm = { code: '', name: '', room: '', startDate: '' };

export default function ClassPanel({ classes, loading, loadError, onChanged }) {
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const reset = () => {
    setForm(emptyForm);
    setEditingId(null);
    setError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) await updateClass(editingId, form); // PUT /classes/:id
      else await createClass(form); // POST /classes
      reset();
      onChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  const edit = (c) => {
    setEditingId(c._id);
    setForm({ code: c.code, name: c.name, room: c.room ?? '', startDate: toDateInput(c.startDate) });
    setError('');
  };

  const remove = async (c) => {
    if (!window.confirm(`Xoá lớp ${c.code}?`)) return;
    try {
      await deleteClass(c._id); // DELETE /classes/:id -> 204
      onChanged();
    } catch (err) {
      setError(err.message); // 409 nếu lớp còn sinh viên
    }
  };

  return (
    <section>
      <h2>Classes <small>(fetch)</small></h2>

      <form onSubmit={submit} className="form">
        <input name="code" placeholder="Mã lớp *" value={form.code} onChange={change} />
        <input name="name" placeholder="Tên lớp *" value={form.name} onChange={change} />
        <input name="room" placeholder="Phòng" value={form.room} onChange={change} />
        <input name="startDate" type="date" value={form.startDate} onChange={change} />
        <button type="submit">{editingId ? 'Cập nhật' : 'Thêm lớp'}</button>
        {editingId && <button type="button" onClick={reset}>Huỷ</button>}
      </form>
      {error && <p className="error">{error}</p>}

      {loading && <p>Đang tải...</p>}
      {loadError && <p className="error">{loadError}</p>}
      {!loading && !loadError && (
        <table>
          <thead>
            <tr><th>Mã</th><th>Tên</th><th>Phòng</th><th>Khai giảng</th><th></th></tr>
          </thead>
          <tbody>
            {classes.length === 0 && <tr><td colSpan="5">Chưa có lớp nào</td></tr>}
            {classes.map((c) => (
              <tr key={c._id}>
                <td>{c.code}</td>
                <td>{c.name}</td>
                <td>{c.room}</td>
                <td>{formatDate(c.startDate)}</td>
                <td className="actions">
                  <button onClick={() => edit(c)}>Sửa</button>
                  <button onClick={() => remove(c)}>Xoá</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <RawJson data={classes} />
    </section>
  );
}
