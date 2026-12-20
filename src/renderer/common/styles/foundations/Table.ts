import { tableAnatomy } from '@chakra-ui/anatomy';
import { createMultiStyleConfigHelpers } from '@chakra-ui/react';

const { definePartsStyle, defineMultiStyleConfig } =
  createMultiStyleConfigHelpers(tableAnatomy.keys);

const variantRounded = definePartsStyle({
  table: {
    bg: 'transparent',
  },
  th: {
    color: 'xinge.textMuted',
    fontSize: '11px',
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    borderColor: 'xinge.border',
    bg: 'transparent',
  },
  td: {
    color: 'xinge.text',
    borderColor: 'rgba(255,255,255,0.05)',
    bg: 'transparent',
    fontSize: '13px',
  },
  tbody: {
    tr: {
      transition: 'background 0.2s ease-out',
      _hover: {
        td: { background: 'rgba(79,209,232,0.05)' },
      },
    },
  },
});

export const tableTheme = defineMultiStyleConfig({
  variants: { variantRounded },
  defaultProps: { variant: 'variantRounded' },
});
