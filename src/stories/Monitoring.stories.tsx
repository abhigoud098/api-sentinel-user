import { MemoryRouter } from 'react-router-dom';
import { Add, Badge, Empty, Missing, Skeleton } from '@/components/Monitoring';
import Analysis from '@/components/Monitoring/Analysis';
import '../App.css';
import '@fontsource-variable/inter';
export default {
  title: 'API Sentinel/States',
  decorators: [
    (Story: () => React.ReactElement) => (
      <MemoryRouter>
        <div className="sentinel shell">
          <main className="workspace">
            <Story />
          </main>
        </div>
      </MemoryRouter>
    ),
  ],
};
export const ProviderStates = () => (
  <>
    <header>
      <h1>AI panel states</h1>
      <p>The incident stays open and visible in every case.</p>
    </header>
    <div className="gallery">
      {['Pending', 'Failed', 'Unavailable', 'Not configured'].map((state) => (
        <Analysis key={state} initial={state} />
      ))}
    </div>
  </>
);
export const DataStates = () => (
  <>
    <header>
      <h1>Loading, empty and error states</h1>
      <p>Reuse these on every data screen.</p>
    </header>
    <div className="gallery">
      <Empty
        title="Add your first monitor"
        description="Enter a URL and we’ll start checking it."
      >
        <Add />
      </Empty>
      <Empty
        title="Waiting for the first check"
        description="History and response times appear after checks run."
      >
        <Badge>Pending</Badge>
      </Empty>
      <Empty
        title="No incidents in the last 30 days"
        description="An incident appears here after repeated failed checks."
      />
      <div className="panel pad">
        <Skeleton />
        <Skeleton />
      </div>
      <Empty
        title="Couldn’t load monitors"
        description="Check your connection, then try again."
      >
        <button className="btn">Try again</button>
        <code>Request ID req_8f21c4</code>
      </Empty>
      <Empty
        title="Checks are paused"
        description="No checks run while paused. Any open incident stays open."
      >
        <Badge>Paused</Badge>
        <button className="btn">Resume</button>
      </Empty>
      <Missing />
      <Empty title="Sign in again" description="Your session ended.">
        <button className="btn primary">Sign in</button>
      </Empty>
      <div className="panel empty">
        <div
          className="snack"
          style={{ position: 'static', transform: 'none' }}
        >
          Monitor created. First check is queued.
        </div>
      </div>
    </div>
  </>
);
