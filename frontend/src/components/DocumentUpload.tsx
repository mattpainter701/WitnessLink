import React, { useState, useCallback } from 'react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

const DocumentUpload: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ [key: string]: number }>({});
  const [uploadResults, setUploadResults] = useState<any[]>([]);

  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const droppedFiles = Array.from(e.dataTransfer.files);
    setFiles(prev => [...prev, ...droppedFiles]);
  }, []);

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files);
      setFiles(prev => [...prev, ...selectedFiles]);
    }
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const uploadFiles = async () => {
    setUploading(true);
    setUploadResults([]);

    for (const file of files) {
      const formData = new FormData();
      formData.append('document', file);

      try {
        const response = await axios.post(`${API_URL}/api/documents/upload`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (progressEvent) => {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
            setUploadProgress(prev => ({ ...prev, [file.name]: percentCompleted }));
          }
        });

        setUploadResults(prev => [...prev, { 
          fileName: file.name, 
          status: 'success', 
          data: response.data 
        }]);
      } catch (error: any) {
        setUploadResults(prev => [...prev, { 
          fileName: file.name, 
          status: 'error', 
          error: error.response?.data?.error?.message || 'Upload failed' 
        }]);
      }
    }

    setUploading(false);
    setFiles([]);
    setUploadProgress({});
  };

  return (
    <div>
      <div className="card">
        <h2 style={{ marginTop: 0, marginBottom: '1rem', fontSize: '1.25rem', fontWeight: '600' }}>Upload Documents</h2>
        
        <div
          onDrop={onDrop}
          onDragOver={(e) => e.preventDefault()}
          className="upload-area"
          style={{ cursor: 'pointer' }}
        >
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📁</div>
          
          <p style={{ margin: '0 0 1rem 0', color: '#6b7280' }}>
            Drag and drop files here, or click to select
          </p>
          <p style={{ fontSize: '0.875rem', color: '#9ca3af', marginBottom: '1rem' }}>
            Supported: PDF, PNG, JPG, TXT (max 50MB)
          </p>
          
          <input
            type="file"
            multiple
            accept=".pdf,.png,.jpg,.jpeg,.txt"
            onChange={onFileSelect}
            style={{ display: 'none' }}
            id="file-input"
          />
          
          <label htmlFor="file-input" className="btn btn-primary" style={{ cursor: 'pointer' }}>
            Select Files
          </label>
        </div>

        {files.length > 0 && (
          <div style={{ marginTop: '1.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: '500', marginBottom: '0.75rem' }}>Selected Files</h3>
            <div style={{ border: '1px solid #e5e7eb', borderRadius: '0.5rem', overflow: 'hidden' }}>
              {files.map((file, index) => (
                <div key={index} style={{ 
                  padding: '0.75rem 1rem', 
                  borderBottom: index < files.length - 1 ? '1px solid #e5e7eb' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '0.875rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
                    <span style={{ fontWeight: '500' }}>{file.name}</span>
                    <span style={{ marginLeft: '0.5rem', color: '#6b7280' }}>
                      ({(file.size / 1024 / 1024).toFixed(2)} MB)
                    </span>
                  </div>
                  {uploadProgress[file.name] !== undefined ? (
                    <div className="progress-bar" style={{ width: '120px' }}>
                      <div 
                        className="progress-fill"
                        style={{ width: `${uploadProgress[file.name]}%` }}
                      />
                    </div>
                  ) : (
                    <button
                      onClick={() => removeFile(index)}
                      style={{ color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.875rem' }}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
            
            <button
              onClick={uploadFiles}
              disabled={uploading}
              className="btn btn-primary"
              style={{ 
                marginTop: '1rem', 
                width: '100%', 
                opacity: uploading ? 0.6 : 1,
                cursor: uploading ? 'not-allowed' : 'pointer'
              }}
            >
              {uploading ? 'Uploading...' : `Upload ${files.length} File${files.length > 1 ? 's' : ''}`}
            </button>
          </div>
        )}

        {uploadResults.length > 0 && (
          <div style={{ marginTop: '1.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: '500', marginBottom: '0.75rem' }}>Upload Results</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {uploadResults.map((result, index) => (
                <div 
                  key={index} 
                  style={{ 
                    padding: '0.75rem', 
                    borderRadius: '0.375rem',
                    backgroundColor: result.status === 'success' ? '#d1fae5' : '#fecaca',
                    color: result.status === 'success' ? '#065f46' : '#dc2626',
                    fontSize: '0.875rem'
                  }}
                >
                  <span style={{ fontWeight: '500' }}>{result.fileName}:</span>{' '}
                  {result.status === 'success' ? 'Successfully uploaded' : result.error}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DocumentUpload;