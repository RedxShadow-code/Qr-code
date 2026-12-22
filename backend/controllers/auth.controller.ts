import { Request, Response } from 'express';
import { authService } from '../services/auth.service';
import { auditService } from '../services/audit.service';

export class AuthController {
  public register = (req: Request, res: Response) => {
    try {
      const { email, password, name, role, phone, tenantId, pin } = req.body;
      const result = authService.register({ email, password, name, role, phone, tenantId, pin });

      if (!result.success) {
        return res.status(400).json(result);
      }
      return res.status(201).json(result);
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message || 'Server error during registration' });
    }
  };

  public login = (req: Request, res: Response) => {
    try {
      const { identifier, email, password } = req.body;
      const cleanId = (identifier || email || '').trim();
      const cleanPass = (password || '').trim();

      if (!cleanId || !cleanPass) {
        return res.status(400).json({ success: false, error: 'Identifier (email/member ID) and password are required' });
      }

      const result = authService.login({ identifier: cleanId, password: cleanPass });
      if (!result.success) {
        return res.status(result.status || 401).json(result);
      }
      return res.status(200).json(result);
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message || 'Server error during authentication' });
    }
  };

  public getCredentials = (req: Request, res: Response) => {
    try {
      const { status, role } = req.query;
      const creds = auditService.getCredentials({
        status: status as string,
        role: role as string
      });
      return res.status(200).json({ success: true, count: creds.length, data: creds });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  };

  public updateCredentialStatus = (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      if (status !== 'active' && status !== 'deactivated') {
        return res.status(400).json({ success: false, error: 'Status must be active or deactivated' });
      }
      const updated = auditService.updateCredentialStatus(id, status);
      if (!updated) {
        return res.status(404).json({ success: false, error: 'Credential not found' });
      }
      return res.status(200).json({ success: true, data: updated });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  };

  public addCredential = (req: Request, res: Response) => {
    try {
      const cred = req.body;
      if (!cred.id || !cred.title || !cred.email) {
        return res.status(400).json({ success: false, error: 'Missing required credential fields' });
      }
      const created = auditService.addCredential(cred);
      return res.status(201).json({ success: true, data: created });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  };

  public deleteCredential = (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const deleted = auditService.deleteCredential(id);
      if (!deleted) {
        return res.status(404).json({ success: false, error: 'Credential not found or cannot be deleted' });
      }
      return res.status(200).json({ success: true });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  };
}

export const authController = new AuthController();
