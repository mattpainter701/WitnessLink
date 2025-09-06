import React, { useEffect, useState } from 'react';

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<any>({
    totalDocuments: 0,
    processedDocuments: 0,
    totalWitnesses: 0,
    uniqueWitnesses: 0
  });
  const [topWitnesses, setTopWitnesses] = useState<any[]>([]);
  const [recentDocuments, setRecentDocuments] = useState<any[]>([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      // For now, use mock data since database isn't connected
      setStats({
        totalDocuments: 12,
        processedDocuments: 8,
        totalWitnesses: 45,
        uniqueWitnesses: 23
      });

      setTopWitnesses([
        { name: 'John Smith', occurrences: 8, documents: 3, category: 'witness' },
        { name: 'Jane Doe', occurrences: 6, documents: 2, category: 'victim' },
        { name: 'Robert Johnson', occurrences: 5, documents: 4, category: 'witness' },
        { name: 'Mary Wilson', occurrences: 4, documents: 2, category: 'officer' },
        { name: 'David Brown', occurrences: 3, documents: 1, category: 'suspect' }
      ]);

      setRecentDocuments([
        { id: 1, name: 'Police Report 2024-001.pdf', status: 'completed', processed: '2024-01-15' },
        { id: 2, name: 'Witness Statement.pdf', status: 'processing', processed: '2024-01-14' },
        { id: 3, name: 'Evidence Log.pdf', status: 'completed', processed: '2024-01-13' },
        { id: 4, name: 'Interview Transcript.pdf', status: 'failed', processed: '2024-01-12' }
      ]);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    }
  };

  const getStatusBadge = (status: string) => {
    const colors: { [key: string]: string } = {
      completed: 'badge-green',
      processing: 'badge-blue',
      failed: 'badge-red',
      pending: 'badge-yellow'
    };
    return colors[status] || 'badge-blue';
  };

  const getCategoryBadge = (category: string) => {
    const colors: { [key: string]: string } = {
      witness: 'badge-blue',
      victim: 'badge-green',
      suspect: 'badge-red',
      officer: 'badge-yellow'
    };
    return colors[category] || 'badge-blue';
  };

  return (
    <div>
      {/* Stats Overview */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '2rem', color: '#3b82f6' }}>{stats.totalDocuments}</h3>
          <p style={{ margin: '0.5rem 0 0 0', color: '#6b7280' }}>Total Documents</p>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '2rem', color: '#10b981' }}>{stats.processedDocuments}</h3>
          <p style={{ margin: '0.5rem 0 0 0', color: '#6b7280' }}>Processed</p>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '2rem', color: '#f59e0b' }}>{stats.totalWitnesses}</h3>
          <p style={{ margin: '0.5rem 0 0 0', color: '#6b7280' }}>Total Witnesses</p>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '2rem', color: '#8b5cf6' }}>{stats.uniqueWitnesses}</h3>
          <p style={{ margin: '0.5rem 0 0 0', color: '#6b7280' }}>Unique Witnesses</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        {/* Top Witnesses */}
        <div className="card">
          <h2 style={{ marginTop: 0, marginBottom: '1rem', fontSize: '1.25rem', fontWeight: '600' }}>Top Witnesses</h2>
          <div style={{ overflowX: 'auto' }}>
            <table className="table" style={{ fontSize: '0.875rem' }}>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Occurrences</th>
                  <th>Documents</th>
                  <th>Category</th>
                </tr>
              </thead>
              <tbody>
                {topWitnesses.map((witness, index) => (
                  <tr key={index}>
                    <td style={{ fontWeight: '500' }}>{witness.name}</td>
                    <td>
                      <span className="badge badge-blue">{witness.occurrences}</span>
                    </td>
                    <td>{witness.documents}</td>
                    <td>
                      <span className={`badge ${getCategoryBadge(witness.category)}`}>
                        {witness.category}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Documents */}
        <div className="card">
          <h2 style={{ marginTop: 0, marginBottom: '1rem', fontSize: '1.25rem', fontWeight: '600' }}>Recent Documents</h2>
          <div style={{ overflowX: 'auto' }}>
            <table className="table" style={{ fontSize: '0.875rem' }}>
              <thead>
                <tr>
                  <th>Document</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {recentDocuments.map((doc) => (
                  <tr key={doc.id}>
                    <td style={{ fontWeight: '500', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {doc.name}
                    </td>
                    <td>
                      <span className={`badge ${getStatusBadge(doc.status)}`}>
                        {doc.status}
                      </span>
                    </td>
                    <td style={{ color: '#6b7280' }}>{doc.processed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card" style={{ marginTop: '2rem' }}>
        <h2 style={{ marginTop: 0, marginBottom: '1rem', fontSize: '1.25rem', fontWeight: '600' }}>Quick Actions</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          <button className="btn btn-primary" onClick={() => window.location.hash = 'upload'}>
            📄 Upload Documents
          </button>
          <button className="btn btn-primary" onClick={() => window.location.hash = 'witnesses'}>
            👥 View All Witnesses
          </button>
          <button className="btn btn-primary" onClick={() => window.location.hash = 'progress'}>
            📊 Processing Progress
          </button>
          <button className="btn btn-primary" onClick={() => alert('Export functionality coming soon!')}>
            📁 Export Data
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;