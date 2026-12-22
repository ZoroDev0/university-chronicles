import { UserRole } from '../db/schema';

/**
 * ============================================================================
 * FURNIROUTE ROLE-BASED ACCESS CONTROL (RBAC) POLICIES
 * ============================================================================
 */

export const RBAC = {
  canAccessAdmin: (role: UserRole): boolean => {
    return role === 'OWNER';
  },

  canAccessOperations: (role: UserRole): boolean => {
    return ['OWNER', 'OPERATIONS'].includes(role);
  },

  canAccessShop: (role: UserRole): boolean => {
    return ['OWNER', 'SHOP_ADMIN', 'SHOP_STAFF'].includes(role);
  },

  canAccessDriver: (role: UserRole): boolean => {
    return ['OWNER', 'OPERATIONS', 'DRIVER'].includes(role);
  },

  canAccessFinance: (role: UserRole): boolean => {
    return ['OWNER', 'FINANCE'].includes(role);
  },

  canConsolidateOrders: (role: UserRole): boolean => {
    return ['OWNER', 'OPERATIONS'].includes(role);
  },

  canCreateOrder: (role: UserRole): boolean => {
    return ['OWNER', 'OPERATIONS', 'SHOP_ADMIN', 'SHOP_STAFF'].includes(role);
  },

  canSubmitPOD: (role: UserRole): boolean => {
    return ['OWNER', 'OPERATIONS', 'DRIVER'].includes(role);
  },

  canManagePricing: (role: UserRole): boolean => {
    return ['OWNER'].includes(role);
  },
};
