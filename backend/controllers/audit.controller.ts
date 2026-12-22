import { Request, Response } from 'express';
import { auditService } from '../services/audit.service';

export class AuditController {
  public getLogs = (req: Request, res: Response) => {
    try {
      const { tenantId } = req.query;
      const logs = auditService.getAuditLogs(tenantId as string);
      return res.status(200).json({ success: true, count: logs.length, data: logs });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  };

  public getHealth = (_req: Request, res: Response) => {
    try {
      const stats = auditService.getSystemStats();
      return res.status(200).json(stats);
    } catch (err: any) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  };
}

export const auditController = new AuditController();
