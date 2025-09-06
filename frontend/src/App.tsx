import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import Dashboard from './components/Dashboard';
import DocumentUpload from './components/DocumentUpload';
import WitnessRankings from './components/WitnessRankings';
import ProcessingProgress from './components/ProcessingProgress';
import './App.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';
const socket = io(API_URL);

function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'upload' | 'witnesses' | 'progress'>('dashboard');
  const [processingDocuments, setProcessingDocuments] = useState<any[]>([]);
  const [witnessRankings, setWitnessRankings] = useState<any[]>([]);

  useEffect(() => {
    socket.on('processing-progress', (data) => {
      setProcessingDocuments(prev => {
        const existing = prev.find(d => d.documentId === data.documentId);
        if (existing) {
          return prev.map(d => d.documentId === data.documentId ? { ...d, ...data } : d);
        }
        return [...prev, data];
      });
    });

    socket.on('witness-rankings', (rankings) => {
      setWitnessRankings(rankings);
    });

    return () => {
      socket.off('processing-progress');
      socket.off('witness-rankings');
    };
  }, []);

  return (
    <div style={{ minHeight: '100vh' }}>
      <header className="header">
        <div className="container">
          <h1 style={{ fontSize: '2rem', fontWeight: 'bold', margin: 0 }}>WitnessLink</h1>
          <p style={{ opacity: 0.8, marginTop: '0.5rem' }}>Criminal Investigation Witness Connection Platform</p>
        </div>
      </header>

      <nav className="nav">
        <div className="container">
          <div style={{ display: 'flex' }}>
            {[
              { id: 'dashboard', label: 'Dashboard' },
              { id: 'upload', label: 'Upload Documents' },
              { id: 'witnesses', label: 'Witness Rankings' },
              { id: 'progress', label: 'Processing Progress' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`nav-button ${activeTab === tab.id ? 'active' : ''}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      <main className="container">
        {activeTab === 'dashboard' && <Dashboard />}
        {activeTab === 'upload' && <DocumentUpload />}
        {activeTab === 'witnesses' && <WitnessRankings rankings={witnessRankings} />}
        {activeTab === 'progress' && <ProcessingProgress documents={processingDocuments} />}
      </main>
    </div>
  );
}

export default App;