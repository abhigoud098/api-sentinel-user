import { Link } from 'react-router-dom';
import { Empty } from '@/components/Monitoring';
export default function Incidents() {
  return (
    <>
      <h1>Incidents</h1>
      <Empty
        title="Incident history is unavailable"
        description="Open a monitor to review its failed checks."
      >
        <Link to="/monitors">View monitors</Link>
      </Empty>
    </>
  );
}
