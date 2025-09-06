import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import path from 'path';
import { DocumentService } from '../services/documentService';
import { CustomError } from '../middleware/errorHandler';

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.pdf', '.png', '.jpg', '.jpeg', '.txt'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, images, and text files are allowed.'));
    }
  }
});

const router = Router();
const documentService = new DocumentService();

router.post('/upload', upload.single('document'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.file) {
      const error: CustomError = new Error('No file uploaded');
      error.statusCode = 400;
      throw error;
    }

    const result = await documentService.processDocument(req.file);
    
    res.status(201).json({
      success: true,
      data: result,
      message: 'Document uploaded and queued for processing'
    });
  } catch (error) {
    next(error);
  }
});

router.post('/upload-batch', upload.array('documents', 10), async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.files || !Array.isArray(req.files)) {
      const error: CustomError = new Error('No files uploaded');
      error.statusCode = 400;
      throw error;
    }

    const results = await Promise.all(
      req.files.map(file => documentService.processDocument(file))
    );
    
    res.status(201).json({
      success: true,
      data: results,
      message: `${results.length} documents uploaded and queued for processing`
    });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const document = await documentService.getDocument(req.params.id);
    
    if (!document) {
      const error: CustomError = new Error('Document not found');
      error.statusCode = 404;
      throw error;
    }
    
    res.json({
      success: true,
      data: document
    });
  } catch (error) {
    next(error);
  }
});

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const status = req.query.status as string;
    
    const documents = await documentService.listDocuments({ page, limit, status });
    
    res.json({
      success: true,
      data: documents
    });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await documentService.deleteDocument(req.params.id);
    
    res.json({
      success: true,
      message: 'Document deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

export default router;