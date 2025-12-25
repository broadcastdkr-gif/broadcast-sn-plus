import './Monitoring.css';

export default function Monitoring() {
  const grafanaUrl = import.meta.env.VITE_GRAFANA_URL || '/grafana';

  return (
    <div className="monitoring-page">
      <h1>Monitoring</h1>
      <div className="grafana-container">
        <iframe
          src={grafanaUrl}
          title="Grafana Dashboard"
          className="grafana-iframe"
        />
      </div>
    </div>
  );
}

