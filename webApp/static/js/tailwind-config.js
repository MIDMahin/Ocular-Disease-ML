/** @type {import('tailwindcss').Config} */
globalThis.tailwind = globalThis.tailwind || {};
globalThis.tailwind.config = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Clinical Doctor Theme (Medical Teal, Surgical Emerald & Sterile Mint-White)
        'light-primary': '#064E4B',              // Deep Surgical Teal
        'light-on-primary': '#FFFFFF',
        'light-primary-container': '#CCFBF1',
        'light-on-primary-container': '#042F2E',
        'light-secondary': '#0D9488',            // Clinical Medical Teal
        'light-on-secondary': '#FFFFFF',
        'light-secondary-container': '#E6F7F5',  // Soft Sterile Mint Tint
        'light-on-secondary-container': '#064E4B',
        'light-tertiary': '#0284C7',             // Diagnostic Sky Accent
        'light-on-tertiary': '#FFFFFF',
        'light-tertiary-container': '#E0F2FE',
        'light-on-tertiary-container': '#0C4A6E',
        'light-error': '#DC2626',
        'light-on-error': '#FFFFFF',
        'light-error-container': '#FEE2E2',
        'light-on-error-container': '#7F1D1D',
        'light-background': '#F4F9F9',           // Clean Hospital Lab Background
        'light-on-background': '#0F2928',
        'light-surface': '#FFFFFF',              // Sterile White Card Surface
        'light-surface-dim': '#DCECEB',
        'light-surface-bright': '#FFFFFF',
        'light-surface-container-lowest': '#FFFFFF',
        'light-surface-container-low': '#F0F9F8',
        'light-surface-container': '#E2F3F1',
        'light-surface-container-high': '#D0EBE8',
        'light-surface-container-highest': '#BCE2DE',
        'light-on-surface': '#0F2928',
        'light-surface-variant': '#DCECEB',
        'light-on-surface-variant': '#3B5E5C',
        'light-outline': '#688B88',
        'light-outline-variant': '#C5DFDD',
        'light-inverse-surface': '#133836',
        'light-inverse-on-surface': '#ECFDF5',
        'light-inverse-primary': '#5EEAD4',
        'light-shadow': '#064E4B',
        'light-scrim': '#000000',
      },
      borderRadius: {
        'sm': '6px',
        'DEFAULT': '10px',
        'md': '12px',
        'lg': '16px',
        'xl': '20px',
        'full': '9999px',
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '16px',
        'gutter-lg': '24px',
        'gutter-xl': '32px',
        'section': '40px',
        'page-margin': '24px',
      },
      fontFamily: {
        'display': ['"Wix Madefor Display"', 'sans-serif'],
        'headline': ['"Wix Madefor Display"', 'sans-serif'],
        'title': ['"Wix Madefor Display"', 'sans-serif'],
        'body': ['"Radio Canada Big"', 'sans-serif'],
        'label': ['"Radio Canada Big"', 'sans-serif'],
        'mono': ['"Source Code Pro"', 'monospace'],
      },
      fontSize: {
        'display-lg': ['36px', { lineHeight: '44px', letterSpacing: '-0.5px', fontWeight: '700' }],
        'display-lg-mobile': ['28px', { lineHeight: '36px', letterSpacing: '-0.25px', fontWeight: '700' }],
        'headline-lg': ['28px', { lineHeight: '36px', letterSpacing: '-0.25px', fontWeight: '700' }],
        'headline-md': ['22px', { lineHeight: '28px', letterSpacing: '0px', fontWeight: '600' }],
        'title-md': ['18px', { lineHeight: '24px', letterSpacing: '0px', fontWeight: '600' }],
        'body-lg': ['16px', { lineHeight: '24px', letterSpacing: '0px', fontWeight: '400' }],
        'body-md': ['14px', { lineHeight: '20px', letterSpacing: '0px', fontWeight: '400' }],
        'label-lg': ['15px', { lineHeight: '20px', letterSpacing: '0.1px', fontWeight: '600' }],
        'label-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.2px', fontWeight: '500' }],
        'mono-md': ['14px', { lineHeight: '20px', letterSpacing: '0px', fontWeight: '500' }],
      },
      transitionDuration: {
        'state-change': '150ms',
        'surface-enter': '250ms',
        'surface-exit': '150ms',
      },
      transitionDelay: {
        'state-change': '0ms',
        'surface-enter': '0ms',
        'surface-exit': '0ms',
      },
      transitionTimingFunction: {
        'state-change': 'ease-out',
        'surface-enter': 'cubic-bezier(0.2, 0, 0, 1)',
        'surface-exit': 'cubic-bezier(0.3, 0, 1, 1)',
      },
    },
  },
};
