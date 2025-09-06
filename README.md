# WitnessLink

Criminal Investigation Witness Connection Platform - AI-powered document processing system for law enforcement with intelligent name extraction, evidence linking, and real-time progress tracking.

## Features

### Core Functionality
- **Document Processing**: PDF, image (PNG, JPG), and text file support with OCR capabilities
- **AI-Powered Extraction**: OpenAI GPT-4 integration for intelligent name extraction with reasoning
- **Real-time Progress**: WebSocket-based live progress updates during processing
- **File Management**: Hash-based duplicate detection and organized folder structure
- **Quality Assessment**: Automated document quality scoring and assessment
- **Data Compression**: Gzip compression for efficient API transfers

### Witness Management
- **Smart Categorization**: Automatic classification (witness, suspect, victim, officer, etc.)
- **Context Analysis**: AI-powered relevance scoring and context understanding
- **Duplicate Detection**: SHA-256 file hash tracking prevents duplicate processing
- **Rankings & Analytics**: Comprehensive witness occurrence tracking and statistics

### Technical Stack
- **Backend**: Node.js + TypeScript + Express + Socket.IO
- **Frontend**: React + TypeScript with custom CSS styling
- **Database**: PostgreSQL with full-text search capabilities
- **AI Integration**: OpenAI GPT-4 API with intelligent prompting
- **File Processing**: Tesseract.js OCR, pdf-parse, Sharp image processing

## Project Status

✅ **Currently Running**: Both backend (port 3001) and frontend (port 3000) are operational  
✅ **Dashboard**: Functional UI with stats overview, witness tables, and quick actions  
✅ **File Upload**: Drag-and-drop interface with progress tracking  
⚠️ **Database**: PostgreSQL connection optional for development (uses graceful fallback)  

## Quick Start

### 1. Backend Setup
```bash
# Install dependencies
npm install

# Start backend server (port 3001)
npm run dev
```

### 2. Frontend Setup
```bash
# Navigate to frontend directory
cd frontend

# Install frontend dependencies
npm install

# Start React development server (port 3000)
npm start
```

### 3. Access the Application
- **Web Interface**: http://localhost:3000
- **Backend API**: http://localhost:3001

## Environment Configuration

### Backend (.env)
```env
NODE_ENV=development
PORT=3001
OPENAI_API_KEY=your_openai_api_key_here
FRONTEND_URL=http://localhost:3000

# Database (optional for development)
DB_HOST=localhost
DB_PORT=5432
DB_NAME=witness_collector
DB_USER=postgres
DB_PASS=your_password
```

### Frontend (.env)
```env
PORT=3000
REACT_APP_API_URL=http://localhost:3001
```

## Database Setup (Optional)

For full functionality with persistent data:

```bash
# Create PostgreSQL database
createdb witness_collector

# Database schema is automatically initialized on first connection
```

## API Endpoints

### Documents
- `POST /api/documents/upload` - Upload single document with progress tracking
- `POST /api/documents/upload-batch` - Batch upload multiple documents  
- `GET /api/documents` - List all processed documents
- `GET /api/documents/:id` - Get document details and extraction results
- `DELETE /api/documents/:id` - Remove document and associated data

### Extraction & Processing
- `POST /api/extraction/process/:documentId` - Process document for name extraction
- `GET /api/extraction/names/:documentId` - Get extracted names with reasoning
- `PUT /api/extraction/names/:nameId` - Update/verify extracted name
- `GET /api/extraction/context/:nameId` - Get contextual information
- `POST /api/extraction/analyze-context/:nameId` - AI context analysis

### Search & Analytics  
- `GET /api/search/witnesses` - Search and filter witnesses
- `GET /api/search/witnesses/unique` - Get unique witness list
- `GET /api/search/witnesses/:name/documents` - Documents containing specific witness
- `POST /api/search/export` - Export witness data (JSON/CSV)

### Real-time Events (WebSocket)
- `processing-progress` - Live document processing updates
- `witness-rankings` - Updated witness occurrence rankings
- `extraction-complete` - Completion notifications

## File Organization

```
documents/
├── pending/          # Uploaded files awaiting processing
├── processing/       # Files currently being processed  
├── completed/        # Successfully processed documents
└── failed/          # Documents that failed processing
```

## Development Features

- **Hot Reload**: Both frontend and backend support live reloading
- **Error Handling**: Graceful fallbacks when database is unavailable
- **Mock Data**: Dashboard displays sample data for immediate testing
- **TypeScript**: Full type safety across the entire application
- **Responsive Design**: Mobile-friendly interface with clean styling

## Security & Compliance

⚠️ **Law Enforcement Use Only**: This system is designed specifically for criminal investigation purposes.

- Implement proper access controls before production deployment
- Enable data encryption for sensitive information
- Configure secure API authentication
- Ensure compliance with law enforcement data handling protocols

## Troubleshooting

### Common Issues
- **Port conflicts**: Ensure ports 3000 and 3001 are available
- **Database connection**: System works without PostgreSQL using graceful fallbacks
- **OpenAI API**: Valid API key required for name extraction features
- **File uploads**: Check file permissions in documents folder

## License

Proprietary - Law Enforcement Use Only