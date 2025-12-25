import { useQuery } from '@tanstack/react-query';
import { streamsApi, Stream } from '../api/streams';
import StreamCard from '../components/StreamCard';
import './Dashboard.css';

export default function Dashboard() {
  const { data: streams, isLoading } = useQuery({
    queryKey: ['streams'],
    queryFn: streamsApi.getAll,
  });

  if (isLoading) {
    return <div className="loading">Chargement...</div>;
  }

  const runningStreams = streams?.filter((s) => s.status === 'RUNNING') || [];
  const totalStreams = streams?.length || 0;

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Dashboard</h1>
        <div className="stats">
          <div className="stat-card">
            <div className="stat-value">{totalStreams}</div>
            <div className="stat-label">Streams Total</div>
          </div>
          <div className="stat-card">
            <div className="stat-value running">{runningStreams.length}</div>
            <div className="stat-label">En Direct</div>
          </div>
        </div>
      </div>

      <div className="streams-grid">
        {streams?.map((stream) => (
          <StreamCard key={stream.id} stream={stream} />
        ))}
        {(!streams || streams.length === 0) && (
          <div className="empty-state">
            <p>Aucun stream configuré</p>
            <p className="empty-hint">Créez votre premier stream dans la section Streams</p>
          </div>
        )}
      </div>
    </div>
  );
}

