import type { ReactNode } from 'react';
import { ConfigProvider, Select, theme, type ThemeConfig } from 'antd';
import { ChevronDown } from 'lucide-react';
import styles from './index.module.less';

const selectTheme: ThemeConfig = {
  algorithm: theme.darkAlgorithm,
  token: {
    fontFamily: "'DM Sans Variable', 'Noto Sans SC Variable', sans-serif",
    fontSize: 14,
    controlHeight: 44,
    borderRadius: 6,
    colorPrimary: '#d5e9a0',
    colorText: '#edf2e5',
    colorTextPlaceholder: '#adb5a2',
    colorBgContainer: '#1b1e19',
    colorBgElevated: '#23281e',
    colorBorder: '#505943',
  },
  components: {
    Select: {
      selectorBg: '#1b1e19',
      optionHeight: 44,
      optionFontSize: 14,
      optionPadding: '10px 12px',
      optionActiveBg: '#303a27',
      optionSelectedBg: '#d8e7b2',
      optionSelectedColor: '#26321d',
      optionSelectedFontWeight: 600,
      hoverBorderColor: '#9fb47d',
      activeBorderColor: '#d5e9a0',
      activeOutlineColor: '#d5e9a040',
    },
  },
};

interface GallerySelectProps<T extends string> {
  label: string;
  value: T;
  defaultValue: T;
  onChange: (value: T) => void;
  options: readonly { value: T; label: string }[];
  icon: ReactNode;
  className?: string;
}

export function GallerySelect<T extends string>({
  label, value, defaultValue, onChange, options, icon, className = '',
}: GallerySelectProps<T>) {
  return <ConfigProvider theme={selectTheme}>
    <Select<T>
      aria-label={label}
      value={value}
      onChange={onChange}
      options={[...options]}
      prefix={icon}
      suffixIcon={<ChevronDown size={16} aria-hidden="true" />}
      className={`${styles.select} ${value !== defaultValue ? styles.filtered : ''} ${className}`}
      classNames={{ popup: { root: styles.popup } }}
      showSearch={false}
      virtual={false}
      listHeight={264}
    />
  </ConfigProvider>;
}
