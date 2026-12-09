import { useEffect, useState } from 'react';
import { Alert, Badge, Card, Spinner, Table } from 'react-bootstrap';
import { getClassStats } from '../api/classApi';
import { getFormattedStudents } from '../api/studentApi';
import RawJson from './RawJson';

// Display only: every value below comes ready from the server (?view=formatted).
// No format.js helpers here; '—' is the only fallback, for fields the server sends as null.
const show = (value) => value ?? '—';

export default function ServerFormattedPanel({ refreshKey }) {
  const [students, setStudents] = useState([]);
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [studentData, statData] = await Promise.all([getFormattedStudents(), getClassStats()]);
        setStudents(studentData);
        setStats(statData);
        setError('');
      } catch (err) {
        setError(err.response?.data?.message ?? err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [refreshKey]);

  return (
    <Card className="mb-4 shadow-sm">
      <Card.Header as="h5">
        Dữ liệu đã format ở server <Badge bg="success">?view=formatted</Badge>
      </Card.Header>
      <Card.Body>
        {loading && <Spinner animation="border" size="sm" />}
        {error && <Alert variant="danger">{error}</Alert>}
        {!loading && !error && (
          <>
            <h6 className="text-muted">Thống kê lớp (MongoDB aggregation)</h6>
            <Table hover responsive className="align-middle text-nowrap mb-4">
              <thead className="table-light">
                <tr><th>Mã</th><th>Tên</th><th>Khai giảng</th><th className="text-end">Số SV</th><th className="text-end">Học phí TB</th></tr>
              </thead>
              <tbody>
                {stats.map((c) => (
                  <tr key={c.id}>
                    <td className="fw-semibold">{c.code}</td>
                    <td>{c.name}</td>
                    <td>{show(c.startDateText)}</td>
                    <td className="text-end">{c.studentCount}</td>
                    <td className="text-end font-monospace">{show(c.avgTuitionText)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>

            <h6 className="text-muted">Sinh viên (object lồng nhau, mảng điểm, field tính sẵn)</h6>
            <Table hover responsive className="align-middle text-nowrap mb-0">
              <thead className="table-light">
                <tr>
                  <th>MSSV</th><th>Họ tên</th><th>Ngày sinh</th><th className="text-end">Tuổi</th><th>Lớp</th>
                  <th>Địa chỉ</th><th>Điểm</th><th className="text-end">GPA</th><th className="text-end">Học phí</th>
                </tr>
              </thead>
              <tbody>
                {students.length === 0 && <tr><td colSpan="9" className="text-muted">Không có sinh viên</td></tr>}
                {students.map((s) => (
                  <tr key={s.id}>
                    <td className="fw-semibold">{s.studentCode}</td>
                    <td>{s.fullName}</td>
                    <td>{show(s.dobText)}</td>
                    <td className="text-end">{show(s.age)}</td>
                    <td>{show(s.className)}</td>
                    <td>{show(s.fullAddress)}</td>
                    <td>
                      {s.grades.length === 0
                        ? '—'
                        : s.grades.map((g) => (
                            <Badge key={g.subject} bg="light" text="dark" className="border me-1">
                              {g.subject} {g.score}
                            </Badge>
                          ))}
                    </td>
                    <td className="text-end">{show(s.gpa)}</td>
                    <td className="text-end font-monospace">{show(s.tuitionFeeText)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </>
        )}
        <RawJson data={students} />
      </Card.Body>
    </Card>
  );
}
