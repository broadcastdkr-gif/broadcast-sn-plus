import './Monitoring.css';

export default function Monitoring() {
  // Use relative path to go through Nginx proxy (which removes X-Frame-Options)
  // Point directly to a dashboard to avoid login attempts
  // If no dashboard exists, Grafana will show the home page with anonymous access
  const grafanaUrl = '/grafana/?orgId=1';

  return (
    <div className="monitoring-page">
      <h1>Monitoring</h1>
      <div className="grafana-container">
        <iframe
          src={grafanaUrl}
          title="Grafana Dashboard"
          className="grafana-iframe"
          allow="fullscreen"
          sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
        />
      </div>
    </div>
  );
}

