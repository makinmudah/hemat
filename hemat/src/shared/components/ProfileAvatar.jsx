import { useState } from 'react';
import { theme } from 'antd';

export function ProfileAvatar({ avatar, size = 40, style }) {
  const { token } = theme.useToken();
  const [imgError, setImgError] = useState(false);
  const isUrl = avatar?.startsWith('https://') && !imgError;

  if (isUrl) {
    return (
      <img
        src={avatar}
        alt="Profile avatar"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          objectFit: 'cover',
          ...style,
        }}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label="Profile avatar"
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: token.colorPrimary,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size * 0.5,
        flexShrink: 0,
        ...style,
      }}
    >
      {avatar || '\u{1F464}'}
    </div>
  );
}

export default ProfileAvatar;
