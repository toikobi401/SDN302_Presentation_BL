import { useCallback, useEffect, useState } from 'react';
import { Container, Navbar } from 'react-bootstrap';
import { getClasses } from './api/classApi';
import ClassPanel from './components/ClassPanel';
import StudentPanel from './components/StudentPanel';
import ServerFormattedPanel from './components/ServerFormattedPanel';

export default function App() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dataVersion, setDataVersion] = useState(0); // bumps after any change so the formatted view reloads

  const loadClasses = useCallback(async () => {
    try {
      setClasses(await getClasses());
      setError('');
    } catch (err) {
      // CORS error / server down: fetch throws TypeError "Failed to fetch"
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  const bump = () => setDataVersion((v) => v + 1);

  return (
    <>
      <Navbar bg="dark" data-bs-theme="dark" className="mb-4">
        <Container>
          <Navbar.Brand>SDN302 Demo: React → Express → MongoDB</Navbar.Brand>
        </Container>
      </Navbar>
      <Container>
        <ClassPanel classes={classes} loading={loading} loadError={error} onChanged={() => { loadClasses(); bump(); }} />
        <StudentPanel classes={classes} onChanged={bump} />
        <ServerFormattedPanel refreshKey={dataVersion} />
      </Container>
    </>
  );
}
