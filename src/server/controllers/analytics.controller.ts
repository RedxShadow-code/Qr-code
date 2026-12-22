import { Request, Response } from 'express';
import { analyticsService } from '../services/analytics.service';

export class AnalyticsController {
  public getSummary = async (req: Request, res: Response) => {
    try {
      const tenantId = (req.query.tenantId as string) || (req.params.tenantId as string) || 'sri-harivansh';
      const summary = await analyticsService.getTenantAnalytics(tenantId);

      return res.status(200).json({
        success: true,
        data: summary
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err.message || 'Error fetching analytics'
      });
    }
  };

  public getScalabilityReport = async (_req: Request, res: Response) => {
    try {
      const report = await analyticsService.getScalabilityReport();
      return res.status(200).json({
        success: true,
        data: report
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err.message || 'Error generating scalability report'
      });
    }
  };
}

export const analyticsController = new AnalyticsController();
