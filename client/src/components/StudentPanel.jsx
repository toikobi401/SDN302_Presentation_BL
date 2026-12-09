import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Row, Spinner, Table } from 'react-bootstrap';
import { getStudents, createStudent, updateStudent, deleteStudent } from '../api/studentApi';
import { decimalToNumber, errorMessage, formatDate, formatMoney, toDateInput } from '../utils/format';
import RawJson from './RawJson';

const emptyForm = { studentCode: '', fullName: '', email: '', dob: '', tuitionFee: '', classId: '', street: '', city: '', country: '' };

export default function StudentPanel({ classes, onChanged }) {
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
      // Drop empty fields to keep the query string clean: /students?classId=...&search=...
      const params = Object.fromEntries(Object.entries(filter).filter(([, v]) => v));
      setStudents(await getStudents(params));
      setLoadError('');
    } catch (err) {
      setLoadError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Reload when the filter or the class list changes (populated class codes may change)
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
    // Flat inputs -> nested address object; empty strings cannot be cast to Decimal128/Date -> send null
    const { street, city, country, ...rest } = form;
    const body = { ...rest, tuitionFee: rest.tuitionFee || null, dob: rest.dob || null, address: { street, city, country } };
    try {
      if (editingId) await updateStudent(editingId, body); // PUT /students/:id
      else await createStudent(body); // POST /students
      reset();
      load();
      onChanged?.();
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
      classId: s.classId?._id ?? s.classId, // populated: object; not populated: id string
      street: s.address?.street ?? '',
      city: s.address?.city ?? '',
      country: s.address?.country ?? '',
    });
    setError('');
  };

  const remove = async (s) => {
    if (!window.confirm(`Xoá sinh viên ${s.fullName}?`)) return;
    try {
      await deleteStudent(s._id); // DELETE /students/:id -> 204
      load();
      onChanged?.();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const classOptions = classes.map((c) => <option key={c._id} value={c._id}>{c.code}</option>);

  return (
    <Card className="mb-4 shadow-sm">
      <Card.Header as="h5">
        Students <Badge bg="info">axios</Badge>
      </Card.Header>
      <Card.Body>
        <Row className="g-2 mb-3">
          <Col md={3}>
            <Form.Select
              aria-label="Lọc theo lớp"
              value={filter.classId}
              onChange={(e) => setFilter({ ...filter, classId: e.target.value })}
            >
              <option value="">Tất cả lớp</option>
              {classOptions}
            </Form.Select>
          </Col>
          <Col md={5}>
            <Form.Control
              placeholder="Tìm theo tên..."
              value={filter.search}
              onChange={(e) => setFilter({ ...filter, search: e.target.value })}
            />
          </Col>
        </Row>

        <Form onSubmit={submit} className="mb-3 p-3 bg-light rounded">
          <Row className="g-2">
            <Col md={2}>
              <Form.Control name="studentCode" placeholder="MSSV *" value={form.studentCode} onChange={change} />
            </Col>
            <Col md={3}>
              <Form.Control name="fullName" placeholder="Họ tên *" value={form.fullName} onChange={change} />
            </Col>
            <Col md={3}>
              <Form.Control name="email" placeholder="Email" value={form.email} onChange={change} />
            </Col>
            <Col md={2}>
              <Form.Control name="dob" type="date" value={form.dob} onChange={change} aria-label="Ngày sinh" />
            </Col>
            <Col md={2}>
              <Form.Control name="tuitionFee" type="number" step="any" placeholder="Học phí" value={form.tuitionFee} onChange={change} />
            </Col>
            <Col md={4}>
              <Form.Control name="street" placeholder="Số nhà, đường" value={form.street} onChange={change} />
            </Col>
            <Col md={2}>
              <Form.Control name="city" placeholder="Thành phố" value={form.city} onChange={change} />
            </Col>
            <Col md={2}>
              <Form.Control name="country" placeholder="Quốc gia" value={form.country} onChange={change} />
            </Col>
            <Col md={4}>
              <Form.Select name="classId" value={form.classId} onChange={change} aria-label="Lớp">
                <option value="">-- Chọn lớp * --</option>
                {classOptions}
              </Form.Select>
            </Col>
            <Col md={3} className="d-flex gap-2">
              <Button type="submit" variant={editingId ? 'warning' : 'primary'} className="flex-grow-1">
                {editingId ? 'Cập nhật' : 'Thêm sinh viên'}
              </Button>
              {editingId && <Button variant="outline-secondary" onClick={reset}>Huỷ</Button>}
            </Col>
          </Row>
        </Form>
        {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}

        {loading && <Spinner animation="border" size="sm" />}
        {loadError && <Alert variant="danger">{loadError}</Alert>}
        {!loading && !loadError && (
          <Table hover responsive className="align-middle text-nowrap mb-0">
            <thead className="table-light">
              <tr>
                <th>MSSV</th><th>Họ tên</th><th>Email</th><th>Ngày sinh</th>
                <th className="text-end">Học phí</th><th>Lớp</th><th></th>
              </tr>
            </thead>
            <tbody>
              {students.length === 0 && <tr><td colSpan="7" className="text-muted">Không có sinh viên</td></tr>}
              {students.map((s) => (
                <tr key={s._id}>
                  <td className="fw-semibold">{s.studentCode}</td>
                  <td>{s.fullName}</td>
                  <td>{s.email}</td>
                  <td>{formatDate(s.dob)}</td>
                  <td className="text-end font-monospace">{formatMoney(s.tuitionFee)}</td>
                  <td><Badge bg="light" text="dark" className="border">{s.classId?.code}</Badge></td>
                  <td className="text-end text-nowrap">
                    <Button size="sm" variant="outline-primary" className="me-2" onClick={() => edit(s)}>Sửa</Button>
                    <Button size="sm" variant="outline-danger" onClick={() => remove(s)}>Xoá</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <RawJson data={students} />
      </Card.Body>
    </Card>
  );
}
