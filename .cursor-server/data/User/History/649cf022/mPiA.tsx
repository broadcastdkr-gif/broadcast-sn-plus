import './Monitoring.css';

export default function Monitoring() {
  // Use relative path to go through Nginx proxy (which removes X-Frame-Options)
  const grafanaUrl = '/grafana/';

  return (
    <div className="monitoring-page">
      <h1>Monitoring</h1>
      <div className="grafana-container">
        <iframe
          src={grafanaUrl}
          title="Grafana Dashboard"
          className="grafana-iframe"
          allow="fullscreen"
        />
      </div>
    </div>
  );
}

