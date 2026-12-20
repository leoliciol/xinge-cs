import { extendTheme } from '@chakra-ui/react';
import colors from './colors';
import { tableTheme } from './foundations/Table';
import { iconButtonTheme } from './foundations/IconButton';

const theme = extendTheme({
  config: {
    initialColorMode: 'dark',
    useSystemColorMode: false,
  },
  styles: {
    global: {
      'html, body, #root': {
        bg: 'xinge.bg',
        color: 'xinge.text',
        fontSize: '14px',
        fontWeight: 400,
        height: '100%',
        fontFamily:
          'Inter, "Segoe UI", "Microsoft YaHei", "PingFang SC", system-ui, sans-serif',
        WebkitFontSmoothing: 'antialiased',
      },
      '*': {
        scrollbarWidth: 'thin',
        scrollbarColor: 'rgba(255,255,255,0.15) #0B1020',
      },
      '*::-webkit-scrollbar': {
        width: '8px',
        height: '8px',
      },
      '*::-webkit-scrollbar-track': {
        background: '#0B1020',
      },
      '*::-webkit-scrollbar-thumb': {
        background: 'rgba(255,255,255,0.15)',
        borderRadius: '9999px',
      },
      '*::-webkit-scrollbar-thumb:hover': {
        background: 'rgba(79,209,232,0.45)',
      },
      '::selection': {
        background: 'rgba(79,209,232,0.3)',
        color: '#FFFFFF',
      },
      a: {
        color: 'xinge.primary',
        padding: '0',
      },
      'input::placeholder, textarea::placeholder': {
        color: 'xinge.textMuted',
      },
    },
  },
  borders: {
    base: '1px solid rgba(255,255,255,0.08)',
  },
  colors: {
    myPrimary: {
      50: '#E6C4A8',
      100: '#4FD1E8',
      200: '#2A9DBF',
      300: '#9FB0CC',
      400: '#6B7C99',
      500: '#141B2E',
      600: '#101728',
      700: '#0B1020',
      800: '#0B1020',
      900: '#0B1020',
    },
  },
  components: {
    Table: tableTheme,
    IconButton: iconButtonTheme,
    Button: {
      baseStyle: {
        borderRadius: '10px',
        fontWeight: 600,
        transition: 'all 0.2s ease-out',
        _focusVisible: {
          boxShadow: '0 0 0 3px rgba(79,209,232,0.35)',
        },
      },
      variants: {
        solid: {
          bg: 'xinge.primary',
          color: '#06121F',
          _hover: { bg: '#6FE0F2', boxShadow: '0 0 18px rgba(79,209,232,0.35)' },
          _active: { bg: 'xinge.primaryDark' },
        },
        outline: {
          borderColor: 'rgba(100,220,255,0.35)',
          color: 'xinge.primary',
          _hover: {
            bg: 'rgba(79,209,232,0.08)',
            borderColor: 'xinge.primary',
          },
        },
        ghost: {
          color: 'xinge.textSecondary',
          _hover: { bg: 'whiteAlpha.100', color: 'xinge.text' },
        },
      },
    },
    Input: {
      variants: {
        outline: {
          field: {
            bg: 'rgba(255,255,255,0.04)',
            borderColor: 'xinge.border',
            color: 'xinge.text',
            borderRadius: '10px',
            _hover: { borderColor: 'rgba(100,220,255,0.35)' },
            _focusVisible: {
              borderColor: 'xinge.primary',
              boxShadow: '0 0 0 1px rgba(79,209,232,0.55)',
            },
          },
        },
      },
    },
    Select: {
      variants: {
        outline: {
          field: {
            bg: 'rgba(255,255,255,0.04)',
            borderColor: 'xinge.border',
            color: 'xinge.text',
            borderRadius: '10px',
            _hover: { borderColor: 'rgba(100,220,255,0.35)' },
            _focusVisible: {
              borderColor: 'xinge.primary',
              boxShadow: '0 0 0 1px rgba(79,209,232,0.55)',
            },
          },
        },
      },
    },
    Textarea: {
      variants: {
        outline: {
          bg: 'rgba(255,255,255,0.04)',
          borderColor: 'xinge.border',
          color: 'xinge.text',
          borderRadius: '10px',
          _hover: { borderColor: 'rgba(100,220,255,0.35)' },
          _focusVisible: {
            borderColor: 'xinge.primary',
            boxShadow: '0 0 0 1px rgba(79,209,232,0.55)',
          },
        },
      },
    },
    Modal: {
      baseStyle: {
        dialog: {
          bg: 'xinge.surface',
          border: '1px solid',
          borderColor: 'xinge.border',
          borderRadius: '16px',
          boxShadow: '0 24px 80px rgba(0,0,0,0.55)',
        },
        header: { color: 'xinge.text' },
        closeButton: { color: 'xinge.textSecondary' },
      },
    },
    Tooltip: {
      baseStyle: {
        bg: 'xinge.elevated',
        color: 'xinge.text',
        border: '1px solid',
        borderColor: 'xinge.border',
        borderRadius: '8px',
        fontSize: '12px',
      },
    },
    Tabs: {
      variants: {
        enclosed: {
          tab: {
            color: 'xinge.textSecondary',
            _selected: { color: 'xinge.primary', bg: 'rgba(79,209,232,0.08)' },
          },
        },
      },
    },
    Divider: {
      baseStyle: { borderColor: 'xinge.border' },
    },
  },
});

theme.colors = {
  ...theme.colors,
  ...colors,
};

export default theme;
