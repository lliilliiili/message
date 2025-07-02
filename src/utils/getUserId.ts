import { User } from '@/lib/api';
 
// 統一獲取用戶 ID 的工具函數
export function getUserId(user: User | { _id?: string; id?: string } | null | undefined): string {
  if (!user) return '';
  return (user as User)._id ?? (user as { id?: string }).id ?? '';
} 