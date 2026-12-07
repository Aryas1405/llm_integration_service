export interface DocumentRecord {
  id: string;
  name: string;
  content: string;
  ownerId: string;
  tenantId: string;
  department: string;
  accessLevel: 'private' | 'department' | 'company';
  createdAt: string;
}

export const MOCK_DOCUMENTS: DocumentRecord[] = [
  {
    id: 'doc-001',
    name: 'Employee Leave Policy',
    content:
      'Employees can request annual leave through the HR portal. Leave requests require manager approval.',
    ownerId: 'user-001',
    tenantId: 'tenant-001',
    department: 'HR',
    accessLevel: 'company',
    createdAt: '2026-01-15',
  },

  {
    id: 'doc-002',
    name: 'Reimbursement Policy',
    content:
      'Employees can submit travel and meal reimbursement claims. Claims require receipts and manager approval.',
    ownerId: 'user-002',
    tenantId: 'tenant-001',
    department: 'Finance',
    accessLevel: 'company',
    createdAt: '2026-02-10',
  },

  {
    id: 'doc-003',
    name: 'Backend Deployment Guide',
    content:
      'Backend services are deployed using Docker and CI/CD pipelines. Production deployments require approval.',
    ownerId: 'user-003',
    tenantId: 'tenant-001',
    department: 'Engineering',
    accessLevel: 'department',
    createdAt: '2026-03-20',
  },

  {
    id: 'doc-004',
    name: 'Private Performance Review',
    content:
      'Confidential performance review notes for an employee.',
    ownerId: 'user-001',
    tenantId: 'tenant-001',
    department: 'HR',
    accessLevel: 'private',
    createdAt: '2026-04-01',
  },

  {
    id: 'doc-005',
    name: 'Tenant Two Confidential Document',
    content:
      'Confidential information belonging to another organization.',
    ownerId: 'user-101',
    tenantId: 'tenant-002',
    department: 'Finance',
    accessLevel: 'company',
    createdAt: '2026-05-01',
  },
];