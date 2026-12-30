interface MenuIllustrationProps {
  menuId: string;
  name: string;
  category: string;
  selected?: boolean;
  className?: string;
}

export const MENU_PHOTO_ASSETS = {
  grapeAde: '/assets/aistudio/image_69dd145f.png',
  shrimpRice: '/assets/aistudio/image_3475906c.png',
  jagalchi: '/assets/aistudio/image_fddd8025.png',
  honeyTwist: '/assets/aistudio/image_a07b65c5.png',
  kimchiRice: '/assets/aistudio/image_52577543.png',
  lemonAde: '/assets/aistudio/image_f184c3f1.png',
  spicyShrimp: '/assets/aistudio/image_f8f37dc9.png',
  squidHouse: '/assets/aistudio/image_1c636b9f.png',
  postick: '/assets/aistudio/________0d379c3d.jpeg',
} as const;

interface SinglePhotoSpec {
  src: string;
  fit: 'contain' | 'cover';
  positionClass?: string;
  jumboBadgeColor?: string;
}

function resolveSinglePhoto(menuId: string, name: string): SinglePhotoSpec | null {
  const key = `${menuId} ${name}`.toLowerCase();

  if (key.includes('청포도') || key.includes('grape')) {
    return {
      src: MENU_PHOTO_ASSETS.grapeAde,
      fit: 'contain',
      jumboBadgeColor: 'bg-[#0EA5E9]',
    };
  }
  if (key.includes('레몬') || key.includes('lemon')) {
    return {
      src: MENU_PHOTO_ASSETS.lemonAde,
      fit: 'contain',
      jumboBadgeColor: 'bg-[#0EA5E9]',
    };
  }
  if (key.includes('새우볶음밥') || key.includes('shrimp_s') || key.includes('shrimp_j')) {
    return {
      src: MENU_PHOTO_ASSETS.shrimpRice,
      fit: 'cover',
      positionClass: 'object-[41%_52%] scale-[1.22]',
      jumboBadgeColor: 'bg-[#F97316]',
    };
  }
  if (key.includes('김치볶음밥') || key.includes('kimchi')) {
    return {
      src: MENU_PHOTO_ASSETS.kimchiRice,
      fit: 'cover',
      positionClass: 'object-[43%_54%] scale-[1.22]',
      jumboBadgeColor: 'bg-[#F97316]',
    };
  }
  if (key.includes('포스틱') || key.includes('postick')) {
    return {
      src: MENU_PHOTO_ASSETS.postick,
      fit: 'contain',
    };
  }
  if (key.includes('쌰갈치') || key.includes('자갈치')) {
    return {
      src: MENU_PHOTO_ASSETS.jagalchi,
      fit: 'contain',
    };
  }
  if (key.includes('꿀꽈배기') || key.includes('honey')) {
    return {
      src: MENU_PHOTO_ASSETS.honeyTwist,
      fit: 'contain',
    };
  }
  if (key.includes('맵새우') || key.includes('새우깡') || key.includes('snack_shrimp')) {
    return {
      src: MENU_PHOTO_ASSETS.spicyShrimp,
      fit: 'contain',
    };
  }
  if (key.includes('오징어') || key.includes('squid')) {
    return {
      src: MENU_PHOTO_ASSETS.squidHouse,
      fit: 'contain',
    };
  }

  return null;
}

function PhotoFrame({
  selected,
  className,
  children,
}: {
  selected: boolean;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`relative rounded-xl overflow-hidden bg-white flex items-center justify-center ${
        selected ? 'ring-2 ring-white/90 shadow-sm' : 'border border-[#EEF3FB]'
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function MenuIllustration({
  menuId,
  name,
  category,
  selected = false,
  className = 'w-14 h-14',
}: MenuIllustrationProps) {
  const key = `${menuId} ${name}`.toLowerCase();
  const isJumbo = key.includes('(j)') || key.includes('_j');
  const ringStroke = selected ? '#FFFFFF' : '#0038A8';

  // 세트 메뉴 (실제 첨부 사진 조합 콜라주)
  if (category === '세트' || key.includes('set')) {
    if (key.includes('t1')) {
      return (
        <PhotoFrame selected={selected} className={className}>
          <div className="grid grid-cols-2 w-full h-full bg-white">
            <img
              src={MENU_PHOTO_ASSETS.kimchiRice}
              alt=""
              loading="lazy"
              className="w-full h-full object-cover object-[43%_54%] scale-[1.25]"
            />
            <img
              src={MENU_PHOTO_ASSETS.grapeAde}
              alt=""
              loading="lazy"
              className="w-full h-full object-contain scale-[1.08] brightness-[1.03] contrast-[1.02] bg-white"
            />
          </div>
        </PhotoFrame>
      );
    }

    if (key.includes('yoyi')) {
      return (
        <PhotoFrame selected={selected} className={className}>
          <div className="grid grid-cols-2 w-full h-full bg-white">
            <img
              src={MENU_PHOTO_ASSETS.shrimpRice}
              alt=""
              loading="lazy"
              className="w-full h-full object-cover object-[41%_52%] scale-[1.25]"
            />
            <img
              src={MENU_PHOTO_ASSETS.spicyShrimp}
              alt=""
              loading="lazy"
              className="w-full h-full object-contain scale-[1.06] brightness-[1.04] contrast-[1.04] bg-white"
            />
          </div>
        </PhotoFrame>
      );
    }

    if (key.includes('azas')) {
      return (
        <PhotoFrame selected={selected} className={className}>
          <div className="grid grid-cols-2 w-full h-full bg-white">
            <img
              src={MENU_PHOTO_ASSETS.squidHouse}
              alt=""
              loading="lazy"
              className="w-full h-full object-contain scale-[1.08] brightness-[1.03] contrast-[1.03] bg-white"
            />
            <img
              src={MENU_PHOTO_ASSETS.lemonAde}
              alt=""
              loading="lazy"
              className="w-full h-full object-contain scale-[1.08] brightness-[1.03] contrast-[1.02] bg-white"
            />
          </div>
        </PhotoFrame>
      );
    }

    if (key.includes('wonder')) {
      return (
        <PhotoFrame selected={selected} className={className}>
          <div className="grid grid-cols-2 grid-rows-2 w-full h-full bg-white gap-[1px]">
            <img
              src={MENU_PHOTO_ASSETS.shrimpRice}
              alt=""
              loading="lazy"
              className="col-span-2 w-full h-full object-cover object-[41%_52%]"
            />
            <img
              src={MENU_PHOTO_ASSETS.grapeAde}
              alt=""
              loading="lazy"
              className="w-full h-full object-contain scale-[1.1] brightness-[1.03] bg-white"
            />
            <img
              src={MENU_PHOTO_ASSETS.honeyTwist}
              alt=""
              loading="lazy"
              className="w-full h-full object-contain scale-[1.1] brightness-[1.04] contrast-[1.04] bg-white"
            />
          </div>
        </PhotoFrame>
      );
    }

    if (key.includes('사랑받기') || key.includes('loved')) {
      return (
        <PhotoFrame selected={selected} className={className}>
          <div className="grid grid-cols-2 grid-rows-2 w-full h-full bg-white gap-[1px]">
            <img
              src={MENU_PHOTO_ASSETS.kimchiRice}
              alt=""
              loading="lazy"
              className="w-full h-full object-cover object-[43%_54%]"
            />
            <img
              src={MENU_PHOTO_ASSETS.shrimpRice}
              alt=""
              loading="lazy"
              className="w-full h-full object-cover object-[41%_52%]"
            />
            <img
              src={MENU_PHOTO_ASSETS.grapeAde}
              alt=""
              loading="lazy"
              className="w-full h-full object-contain bg-white"
            />
            <img
              src={MENU_PHOTO_ASSETS.squidHouse}
              alt=""
              loading="lazy"
              className="w-full h-full object-contain bg-white"
            />
          </div>
        </PhotoFrame>
      );
    }
  }

  // 단일 메뉴 (첨부 사진 직접 매핑)
  const photo = resolveSinglePhoto(menuId, name);
  if (photo) {
    return (
      <div className={`relative shrink-0 ${className}`}>
        <div
          className={`w-full h-full rounded-xl overflow-hidden bg-white flex items-center justify-center ${
            selected ? 'ring-2 ring-white/90 shadow-sm' : 'border border-[#EEF3FB]'
          }`}
        >
          <img
            src={photo.src}
            alt={name}
            loading="lazy"
            className={
              photo.fit === 'cover'
                ? `w-full h-full object-cover ${photo.positionClass ?? 'object-center'}`
                : 'w-full h-full object-contain scale-[1.08] brightness-[1.04] contrast-[1.04]'
            }
          />
        </div>
        {isJumbo && photo.jumboBadgeColor && (
          <span
            aria-hidden="true"
            className={`absolute -top-1 -right-1 w-4 h-4 rounded-full ${photo.jumboBadgeColor} border-[1.5px] border-white text-white text-[8.5px] font-black flex items-center justify-center shadow-sm`}
          >
            J
          </span>
        )}
      </div>
    );
  }

  // 커스텀 세트 Fallback
  if (category === '세트' || key.includes('set')) {
    return (
      <PhotoFrame selected={selected} className={className}>
        <div className="grid grid-cols-2 grid-rows-2 w-full h-full bg-white gap-[1px]">
          <img src={MENU_PHOTO_ASSETS.kimchiRice} alt="" className="w-full h-full object-cover" />
          <img src={MENU_PHOTO_ASSETS.grapeAde} alt="" className="w-full h-full object-contain" />
          <img src={MENU_PHOTO_ASSETS.lemonAde} alt="" className="w-full h-full object-contain" />
          <img src={MENU_PHOTO_ASSETS.jagalchi} alt="" className="w-full h-full object-contain" />
        </div>
      </PhotoFrame>
    );
  }

  // 기타 커스텀 메뉴 SVG Fallback
  if (category === '음료') {
    return (
      <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
        <ellipse cx="40" cy="70" rx="22" ry="5" fill={selected ? 'rgba(255,255,255,0.22)' : '#DCE6F7'} />
        <path d="M45 11 L42 32" stroke="#0038A8" strokeWidth="4" strokeLinecap="round" />
        <path d="M24 27 L56 27 L52 66 Q40 69 28 66 Z" fill="#EFF6FF" stroke={ringStroke} strokeWidth="2.5" />
        <path d="M26 37 L54 37 L51 64 Q40 67 29 64 Z" fill="#3B82F6" />
        <path d="M22 27 Q40 20 58 27" fill="#FFFFFF" stroke={ringStroke} strokeWidth="2.5" />
      </svg>
    );
  }

  if (category === '음식') {
    return (
      <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
        <ellipse cx="40" cy="69" rx="28" ry="5.5" fill={selected ? 'rgba(255,255,255,0.22)' : '#DCE6F7'} />
        <path d="M17 44 Q40 22 63 44 Z" fill="#FDE68A" stroke="#D97706" strokeWidth="2" />
        <path d="M14 43 L66 43 Q63 66 40 67 Q17 66 14 43 Z" fill="#FFFFFF" stroke={ringStroke} strokeWidth="2.8" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      <ellipse cx="40" cy="70" rx="22" ry="5" fill={selected ? 'rgba(255,255,255,0.22)' : '#DCE6F7'} />
      <rect x="20" y="20" width="40" height="48" rx="8" fill="#60A5FA" stroke={ringStroke} strokeWidth="2.5" />
      <circle cx="40" cy="44" r="10" fill="#FFFFFF" />
      <circle cx="40" cy="44" r="5" fill="#0038A8" />
    </svg>
  );
}
