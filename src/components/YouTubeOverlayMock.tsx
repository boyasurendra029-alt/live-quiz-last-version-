import React from 'react';
import { ThumbsUp, MessageCircle, Share2, MoreVertical, X, Users, Volume2 } from 'lucide-react';

export const YouTubeOverlayMock: React.FC = () => {
  const fakeComments = [
    { user: 'Ravi Teja', msg: 'A' },
    { user: 'Sravani_K', msg: 'option B bro!!' },
    { user: 'Venkatesh', msg: 'A 👍' },
    { user: 'Divya Priya', msg: 'ans A' },
  ];

  return (
    <div className="pointer-events-none absolute inset-0 z-40">
      {/* Top YouTube Shorts Live Chrome (0 - 118px) */}
      <div className="absolute top-0 left-0 right-0 h-[126px] bg-gradient-to-b from-black/75 via-black/40 to-transparent px-10 pt-8 flex items-start justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-amber-400/90 text-[#1c0c00] font-black text-xl flex items-center justify-center">
            L
          </div>
          <div>
            <div className="text-[24px] font-bold text-white/90 leading-tight">@TeluguQuizLive</div>
            <div className="flex items-center gap-3 text-[20px] text-white/75">
              <span className="bg-red-600 text-white font-bold px-2.5 py-0.5 rounded text-[18px]">LIVE</span>
              <span className="flex items-center gap-1.5">
                <Users className="w-5 h-5" /> 1.4K
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-5 text-white/80 pt-2">
          <Volume2 className="w-8 h-8" />
          <X className="w-9 h-9" />
        </div>
      </div>

      {/* Right Action Rail (Lower Half) */}
      <div className="absolute right-[24px] bottom-[440px] flex flex-col items-center gap-7 text-white/65">
        <div className="flex flex-col items-center gap-1">
          <div className="w-16 h-16 rounded-full bg-black/45 border border-white/15 flex items-center justify-center">
            <ThumbsUp className="w-8 h-8" />
          </div>
          <span className="text-[19px] font-semibold">4.2K</span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <div className="w-16 h-16 rounded-full bg-black/45 border border-white/15 flex items-center justify-center">
            <MessageCircle className="w-8 h-8" />
          </div>
          <span className="text-[19px] font-semibold">Chat</span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <div className="w-16 h-16 rounded-full bg-black/45 border border-white/15 flex items-center justify-center">
            <Share2 className="w-8 h-8" />
          </div>
          <span className="text-[19px] font-semibold">Share</span>
        </div>
        <div className="w-14 h-14 rounded-full bg-black/45 border border-white/15 flex items-center justify-center">
          <MoreVertical className="w-7 h-7" />
        </div>
      </div>

      {/* Bottom Live Chat Overlay (1490 - 1920px) */}
      <div className="absolute bottom-0 left-0 right-0 h-[430px] bg-gradient-to-t from-black/88 via-black/62 to-transparent px-10 pb-10 flex flex-col justify-end gap-3.5">
        <div className="text-[20px] font-semibold text-white/55 mb-1">
          YT Shorts Live Chat Area — kept clear!
        </div>
        {fakeComments.map((c, i) => (
          <div key={i} className="flex items-center gap-3 text-[25px] text-white/80">
            <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-[18px] font-bold">
              {c.user[0]}
            </div>
            <span className="font-bold text-white/65">{c.user}</span>
            <span className="text-white/95 font-semibold">{c.msg}</span>
          </div>
        ))}
        <div className="mt-2 h-[64px] w-[820px] rounded-full bg-white/12 border border-white/20 px-6 flex items-center text-[24px] text-white/50">
          Chat publicly as viewer…
        </div>
      </div>
    </div>
  );
};
