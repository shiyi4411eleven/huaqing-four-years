import { View } from '@/platform/ui';

/**
 * 顶部状态栏安全区占位：在移动端刘海屏/Android 沉浸栏留出安全间距，桌面端保持紧凑美观。
 */
export function CustomNavSpace() {
  return (
    <View
      className="w-full shrink-0"
      style={{ height: 'max(env(safe-area-inset-top, 0px), 10px)' }}
    />
  );
}
