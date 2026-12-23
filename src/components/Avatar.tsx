import React, { useState } from 'react';
import { hueFromString } from '../lib/quizUtils';

interface AvatarProps {
  name: string;
  photo?: string;
  size: number;
  ringColor?: string;
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
  name,
  photo,
  size,
  ringColor = '#ffd452',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const label = (name || '?').trim();
  const initial = Array.from(label)[0]?.toUpperCase() || '?';
  const h = hueFromString(label);

  return (
    <div
      className={`relative shrink-0 rounded-full overflow-hidden flex items-center justify-center font-black text-white select-none ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: `hsl(${h} 62% 40%)`,
        border: `${Math.max(2, Math.round(size * 0.045))}px solid ${ringColor}`,
        fontSize: Math.round(size * 0.42),
        boxShadow: '0 4px 14px rgba(0,0,0,0.45)',
      }}
    >
      <span className="leading-none">{initial}</span>
      {photo && !imgFailed && (
        <img
          src={photo}
          alt={label}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
    </div>
  );
};
