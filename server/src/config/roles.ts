import { Permission } from '@maharaja-brands/shared';

/**
 * Approved family/staff RBAC permission mapping per BRD.md §6.1 & BD-11.
 *
 * - super-admin (Father / Owner): Complete business control including staff account management.
 * - admin (Brother / Co-owner): Same operational permissions as Father, NO family/staff account management.
 * - manager (Mother / Operations): Orders, order status, inventory, and viewing business reports ONLY.
 *   No product/price edits, customer record management, payment verification, or refund approvals.
 * - staff: Narrow order-handling and read-only product/inventory access.
 */
export const APPROVED_ROLE_PERMISSIONS: Record<'super-admin' | 'admin' | 'manager' | 'staff', Permission[]> = {
  'super-admin': [
    'products:read', 'products:write', 'products:delete',
    'orders:read', 'orders:write', 'orders:verify-payment', 'orders:contact-customer',
    'orders:verify-address', 'orders:confirm', 'orders:dispatch', 'orders:deliver', 'orders:cancel',
    'inventory:read', 'inventory:write',
    'users:read', 'users:write',
    'settings:read', 'settings:write',
    'reports:read', 'analytics:read',
  ],
  admin: [
    'products:read', 'products:write', 'products:delete',
    'orders:read', 'orders:write', 'orders:verify-payment', 'orders:contact-customer',
    'orders:verify-address', 'orders:confirm', 'orders:dispatch', 'orders:deliver', 'orders:cancel',
    'inventory:read', 'inventory:write',
    'users:read', 'users:write', // Customer records allowed; staff/family account admin blocked by requireOwner()
    'settings:read', 'settings:write',
    'reports:read', 'analytics:read',
  ],
  manager: [
    'products:read',
    'orders:read', 'orders:write', 'orders:contact-customer',
    'orders:verify-address', 'orders:dispatch', 'orders:deliver',
    'inventory:read', 'inventory:write',
    'reports:read', 'analytics:read',
  ],
  staff: [
    'products:read',
    'orders:read', 'orders:contact-customer', 'orders:verify-address',
    'orders:dispatch', 'orders:deliver',
    'inventory:read',
  ],
};
