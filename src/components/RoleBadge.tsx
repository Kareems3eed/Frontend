import React from 'react';
import type { UserRole } from '../types/auth.types';

interface RoleBadgeProps {
  role: UserRole;
}

export const RoleBadge: React.FC<RoleBadgeProps> = ({ role }) => {
  const styles = {
    user: 'bg-green-100 text-green-800 border-green-200',
    admin: 'bg-purple-100 text-purple-800 border-purple-200',
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${styles[role]}`}>
      {role.toUpperCase()}
    </span>
  );
};
