import { useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Row, Spinner, Table } from 'react-bootstrap';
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
      setError(err.message); // 409 if the class still has students
    }
  };

  return (
    <Card className="mb-4 shadow-sm">
      <Card.Header as="h5">
        Classes <Badge bg="secondary">fetch</Badge>
      </Card.Header>
      <Card.Body>
        <Form onSubmit={submit} className="mb-3">
          <Row className="g-2">
            <Col md={2}>
              <Form.Control name="code" placeholder="Mã lớp *" value={form.code} onChange={change} />
            </Col>
            <Col md={4}>
              <Form.Control name="name" placeholder="Tên lớp *" value={form.name} onChange={change} />
            </Col>
            <Col md={2}>
              <Form.Control name="room" placeholder="Phòng" value={form.room} onChange={change} />
            </Col>
            <Col md={2}>
              <Form.Control name="startDate" type="date" value={form.startDate} onChange={change} aria-label="Ngày khai giảng" />
            </Col>
            <Col md={2} className="d-flex gap-2">
              <Button type="submit" variant={editingId ? 'warning' : 'primary'} className="flex-grow-1">
                {editingId ? 'Cập nhật' : 'Thêm lớp'}
              </Button>
              {editingId && <Button variant="outline-secondary" onClick={reset}>Huỷ</Button>}
            </Col>
          </Row>
        </Form>
        {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}

        {loading && <Spinner animation="border" size="sm" />}
        {loadError && <Alert variant="danger">{loadError}</Alert>}
        {!loading && !loadError && (
          <Table hover responsive className="align-middle mb-0">
            <thead className="table-light">
              <tr><th>Mã</th><th>Tên</th><th>Phòng</th><th>Khai giảng</th><th></th></tr>
            </thead>
            <tbody>
              {classes.length === 0 && <tr><td colSpan="5" className="text-muted">Chưa có lớp nào</td></tr>}
              {classes.map((c) => (
                <tr key={c._id}>
                  <td className="fw-semibold">{c.code}</td>
                  <td>{c.name}</td>
                  <td>{c.room}</td>
                  <td>{formatDate(c.startDate)}</td>
                  <td className="text-end text-nowrap">
                    <Button size="sm" variant="outline-primary" className="me-2" onClick={() => edit(c)}>Sửa</Button>
                    <Button size="sm" variant="outline-danger" onClick={() => remove(c)}>Xoá</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <RawJson data={classes} />
      </Card.Body>
    </Card>
  );
}
