import React from 'react';

interface ProcessingProgressProps {
  documents: any[];
}

const ProcessingProgress: React.FC<ProcessingProgressProps> = ({ documents }) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'processing': return 'bg-blue-100 text-blue-800';
      case 'error': return 'bg-red-100 text-red-800';
      case 'quality_failed': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getProgressPercentage = (stage: string) => {
    const stages: { [key: string]: number } = {
      'pending': 10,
      'processing': 30,
      'text_extracted': 50,
      'extracting_names': 70,
      'completed': 100,
      'error': 0,
      'quality_failed': 0
    };
    return stages[stage] || 0;
  };

  return (
    <div className="bg-white shadow rounded-lg">
      <div className="px-6 py-4 border-b border-gray-200">
        <h2 className="text-xl font-semibold text-gray-900">Processing Progress</h2>
        <p className="text-sm text-gray-500 mt-1">Real-time document processing status</p>
      </div>

      <div className="p-6">
        {documents.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            No documents currently being processed
          </div>
        ) : (
          <div className="space-y-4">
            {documents.map((doc) => (
              <div key={doc.documentId} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-medium text-gray-900">
                    Document #{doc.documentId}
                  </h3>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(doc.stage)}`}>
                    {doc.stage}
                  </span>
                </div>

                <div className="mb-2">
                  <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
                    <span>Progress</span>
                    <span>{getProgressPercentage(doc.stage)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-500 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${getProgressPercentage(doc.stage)}%` }}
                    />
                  </div>
                </div>

                {doc.details && (
                  <div className="mt-3 text-xs text-gray-600">
                    {Object.entries(doc.details).map(([key, value]) => (
                      <div key={key} className="flex justify-between">
                        <span className="capitalize">{key.replace(/_/g, ' ')}:</span>
                        <span className="font-medium">{String(value)}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-2 text-xs text-gray-500">
                  Last updated: {new Date(doc.timestamp).toLocaleTimeString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProcessingProgress;