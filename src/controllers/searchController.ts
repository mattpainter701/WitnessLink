import { Router, Request, Response, NextFunction } from 'express';
import { SearchService } from '../services/searchService';

const router = Router();
const searchService = new SearchService();

router.get('/witnesses', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { query, category, minConfidence, verified, page = 1, limit = 20 } = req.query;
    
    const results = await searchService.searchWitnesses({
      query: query as string,
      category: category as string,
      minConfidence: minConfidence ? parseFloat(minConfidence as string) : undefined,
      verified: verified === 'true',
      page: parseInt(page as string),
      limit: parseInt(limit as string)
    });
    
    res.json({
      success: true,
      data: results
    });
  } catch (error) {
    next(error);
  }
});

router.get('/witnesses/unique', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const uniqueWitnesses = await searchService.getUniqueWitnesses();
    
    res.json({
      success: true,
      data: uniqueWitnesses
    });
  } catch (error) {
    next(error);
  }
});

router.get('/witnesses/:name/documents', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name } = req.params;
    const documents = await searchService.getDocumentsByWitnessName(name);
    
    res.json({
      success: true,
      data: documents
    });
  } catch (error) {
    next(error);
  }
});

router.post('/export', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { format = 'json', filters } = req.body;
    const exportData = await searchService.exportWitnessData(format, filters);
    
    const contentType = format === 'csv' ? 'text/csv' : 'application/json';
    const fileName = `witness-export-${Date.now()}.${format}`;
    
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.send(exportData);
  } catch (error) {
    next(error);
  }
});

export default router;