export default function AgentPanel() {
  return (
    <main className="page-shell">
      <div className="page-heading">
        <div><span className="eyebrow">OPERATIONS</span><h1>Agent panel</h1></div>
        <p>Tools for keeping every delivery moving.</p>
      </div>
      <section className="empty-state agent-placeholder">
        <span className="empty-icon">✳</span>
        <h2>Status updates</h2>
        <p>Parcel status update tools will appear here.</p>
      </section>
    </main>
  );
}
