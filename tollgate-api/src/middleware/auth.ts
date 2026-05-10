import type { Request, Response, NextFunction } from 'express'

export function adminAuth(req: Request, res: Response, next: NextFunction): void {
  const key = req.headers['x-admin-key'] ?? req.headers['authorization']?.replace('Bearer ', '')
  const expected = process.env.ADMIN_KEY ?? 'tollgate-admin-secret'
  if (key !== expected) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }
  next()
}
