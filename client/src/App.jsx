import { useCallback, useEffect, useState } from 'react';
import { getClasses } from './api/classApi';
import ClassPanel from './components/ClassPanel';
import StudentPanel from './components/StudentPanel';

export default function App() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadClasses = useCallback(async () => {
    try {
      setClasses(await getClasses());
      setError('');
    } catch (err) {
      // Lỗi CORS / server tắt: fetch ném TypeError "Failed to fetch"
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  return (
    <main>
      <h1>SDN302 Demo: React → Express → MongoDB</h1>
      <ClassPanel classes={classes} loading={loading} loadError={error} onChanged={loadClasses} />
      <StudentPanel classes={classes} />
    </main>
  );
}
