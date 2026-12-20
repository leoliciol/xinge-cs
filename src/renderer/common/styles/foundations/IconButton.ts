import { defineStyle, defineStyleConfig } from '@chakra-ui/react';

const base = defineStyle({
  borderRadius: '10px',
  color: 'xinge.textSecondary',
  transition: 'all 0.2s ease-out',
  _hover: {
    color: 'xinge.primary',
    background: 'rgba(79,209,232,0.1)',
  },
});

const borderless = defineStyle({
  ...base,
  background: 'rgba(255,255,255,0.04)',
  border: '1px solid',
  borderColor: 'xinge.border',
  height: '38px',
  width: '38px',
});

const outline = defineStyle({
  ...base,
  color: 'xinge.primary',
  border: '1px solid',
  borderColor: 'rgba(100,220,255,0.35)',
  background: 'transparent',
  _hover: {
    background: 'rgba(79,209,232,0.12)',
    borderColor: 'xinge.primary',
    boxShadow: '0 0 14px rgba(79,209,232,0.25)',
  },
});

const solid = defineStyle({
  ...base,
  background: 'rgba(255,255,255,0.06)',
  border: '1px solid',
  borderColor: 'xinge.border',
});

const ghost = defineStyle({
  ...base,
  background: 'transparent',
});

const link = defineStyle({
  ...base,
  background: 'transparent',
  _hover: { color: 'xinge.primary', transform: 'translateY(-1px)' },
});

const xl = defineStyle({
  fontSize: 'xl',
  px: '6',
  h: '16',
  borderRadius: '12px',
});

export const iconButtonTheme = defineStyleConfig({
  variants: { outline, solid, ghost, link, borderless },
  sizes: { xl },
  defaultProps: { variant: 'ghost' },
});
