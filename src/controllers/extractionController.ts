import { Router, Request, Response, NextFunction } from 'express';
import { ExtractionService } from '../services/extractionService';
import { CustomError } from '../middleware/errorHandler';

const router = Router();
const extractionService = new ExtractionService();

router.post('/process/:documentId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { documentId } = req.params;
    const { forceReprocess } = req.body;
    
    const result = await extractionService.extractNamesFromDocument(documentId, forceReprocess);
    
    res.json({
      success: true,
      data: result,
      message: 'Document processing initiated'
    });
  } catch (error) {
    next(error);
  }
});

router.get('/names/:documentId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { documentId } = req.params;
    const names = await extractionService.getExtractedNames(documentId);
    
    res.json({
      success: true,
      data: names
    });
  } catch (error) {
    next(error);
  }
});

router.put('/names/:nameId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { nameId } = req.params;
    const { category, confidence, verified } = req.body;
    
    const updatedName = await extractionService.updateExtractedName(nameId, {
      name_category: category,
      confidence_score: confidence,
      verified
    });
    
    res.json({
      success: true,
      data: updatedName
    });
  } catch (error) {
    next(error);
  }
});

router.get('/context/:nameId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { nameId } = req.params;
    const context = await extractionService.getNameContext(nameId);
    
    res.json({
      success: true,
      data: context
    });
  } catch (error) {
    next(error);
  }
});

router.post('/analyze-context/:nameId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { nameId } = req.params;
    const analysis = await extractionService.analyzeNameContext(nameId);
    
    res.json({
      success: true,
      data: analysis
    });
  } catch (error) {
    next(error);
  }
});

export default router;