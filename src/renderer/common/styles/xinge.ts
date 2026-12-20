/** 玻璃拟态卡片：深色半透明 + 细描边 + 内高光 */
export const glassCard = {
  bg: 'rgba(20, 27, 46, 0.85)',
  backdropFilter: 'blur(14px)',
  border: '1px solid',
  borderColor: 'xinge.border',
  borderRadius: '14px',
  boxShadow:
    '0 1px 0 rgba(255,255,255,0.05) inset, 0 18px 40px rgba(0,0,0,0.35)',
  transition: 'border-color 0.22s ease-out, box-shadow 0.22s ease-out, transform 0.22s ease-out',
};

/** 卡片悬浮态（仅 transform / opacity / 颜色，避免重排） */
export const glassCardHover = {
  borderColor: 'rgba(100, 220, 255, 0.4)',
  boxShadow:
    '0 1px 0 rgba(255,255,255,0.06) inset, 0 0 24px rgba(79,209,232,0.12)',
  transform: 'translateY(-1px)',
};

/** 区块标题 */
export const sectionTitle = {
  fontSize: '15px',
  fontWeight: 600,
  letterSpacing: '0.02em',
  color: 'xinge.text',
};

/** 次级说明文字 */
export const mutedText = {
  color: 'xinge.textSecondary',
  fontSize: '12px',
};

/** 头像外圈 */
export const avatarRing = {
  border: '1px solid',
  borderColor: 'xinge.border',
  boxShadow: '0 0 0 1px rgba(0,0,0,0.4)',
};

export const selectedBar = {
  background:
    'linear-gradient(180deg, #4FD1E8 0%, #D9B26A 100%)',
  boxShadow: '0 0 14px rgba(79,209,232,0.55)',
};
