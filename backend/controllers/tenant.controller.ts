import { Request, Response } from 'express';
import { tenantService } from '../services/tenant.service';

export class TenantController {
  public getAll = (_req: Request, res: Response) => {
    try {
      const tenants = tenantService.getAllTenants();
      return res.status(200).json({ success: true, count: tenants.length, data: tenants });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  };

  public getByIdOrSlug = (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const tenant = tenantService.getTenant(id);
      if (!tenant) {
        return res.status(404).json({ success: false, error: 'Tenant not found' });
      }
      return res.status(200).json({ success: true, data: tenant });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  };

  public create = (req: Request, res: Response) => {
    try {
      const { name, slug, tagline, plan, ownerName, ownerEmail, phone, tableCount, categories, dishes } = req.body;
      if (!name || !slug) {
        return res.status(400).json({ success: false, error: 'Restaurant name and slug are required' });
      }

      const tenant = tenantService.createTenant({
        name,
        slug,
        tagline,
        plan,
        ownerName,
        ownerEmail,
        phone,
        tableCount,
        categories,
        dishes
      });

      return res.status(201).json({ success: true, data: tenant });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  };

  public updateStatus = (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      if (!['active', 'suspended', 'provisioning'].includes(status)) {
        return res.status(400).json({ success: false, error: 'Invalid status value' });
      }

      const updated = tenantService.updateStatus(id, status);
      if (!updated) {
        return res.status(404).json({ success: false, error: 'Tenant not found' });
      }
      return res.status(200).json({ success: true, data: updated });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  };
}

export const tenantController = new TenantController();
