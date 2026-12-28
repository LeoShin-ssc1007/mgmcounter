interface MenuIllustrationProps {
  menuId: string;
  name: string;
  category: string;
  selected?: boolean;
  className?: string;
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

  // 청포도에이드 (S / J)
  if (key.includes('청포도') || key.includes('grape')) {
    return (
      <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
        <ellipse cx="40" cy="70" rx="22" ry="5" fill={selected ? 'rgba(255,255,255,0.22)' : '#DCE6F7'} />
        {/* Straw */}
        <path d="M46 11 L43 32" stroke="#10B981" strokeWidth="4.5" strokeLinecap="round" />
        {/* Cup body */}
        <path
          d={isJumbo ? 'M21 23 L59 23 L54 67 Q40 70 26 67 Z' : 'M24 27 L56 27 L52 67 Q40 70 28 67 Z'}
          fill="#ECFDF5"
          stroke={ringStroke}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Green ade liquid */}
        <path
          d={isJumbo ? 'M23 32 L57 32 L53 65 Q40 68 27 65 Z' : 'M26 35 L54 35 L51 65 Q40 68 29 65 Z'}
          fill="#34D399"
        />
        {/* Liquid highlight */}
        <path
          d={isJumbo ? 'M25 36 L31 36 L30 62 L27 62 Z' : 'M28 38 L33 38 L32 62 L29 62 Z'}
          fill="#A7F3D0"
          opacity="0.7"
        />
        {/* Ice cubes */}
        <rect x="33" y="37" width="9" height="9" rx="2" fill="#FFFFFF" opacity="0.88" transform="rotate(-10 37 41)" />
        <rect x="44" y="42" width="8" height="8" rx="2" fill="#FFFFFF" opacity="0.8" transform="rotate(14 48 46)" />
        {/* Green grapes */}
        <circle cx="34" cy="54" r="4.5" fill="#10B981" stroke="#047857" strokeWidth="1" />
        <circle cx="43" cy="56" r="4.5" fill="#10B981" stroke="#047857" strokeWidth="1" />
        <circle cx="39" cy="49" r="4" fill="#6EE7B7" stroke="#059669" strokeWidth="1" />
        {/* Lid */}
        <path
          d={isJumbo ? 'M19 23 Q40 16 61 23' : 'M22 27 Q40 20 58 27'}
          fill="#FFFFFF"
          stroke={ringStroke}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {isJumbo && (
          <g>
            <circle cx="62" cy="18" r="8" fill="#0EA5E9" stroke="#FFFFFF" strokeWidth="1.5" />
            <text x="62" y="21.5" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="900">J</text>
          </g>
        )}
      </svg>
    );
  }

  // 레몬에이드 (S / J)
  if (key.includes('레몬') || key.includes('lemon')) {
    return (
      <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
        <ellipse cx="40" cy="70" rx="22" ry="5" fill={selected ? 'rgba(255,255,255,0.22)' : '#DCE6F7'} />
        {/* Straw */}
        <path d="M47 11 L43 32" stroke="#0EA5E9" strokeWidth="4.5" strokeLinecap="round" />
        {/* Cup body */}
        <path
          d={isJumbo ? 'M21 23 L59 23 L54 67 Q40 70 26 67 Z' : 'M24 27 L56 27 L52 67 Q40 70 28 67 Z'}
          fill="#FEFCE8"
          stroke={ringStroke}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Yellow ade liquid */}
        <path
          d={isJumbo ? 'M23 32 L57 32 L53 65 Q40 68 27 65 Z' : 'M26 35 L54 35 L51 65 Q40 68 29 65 Z'}
          fill="#FACC15"
        />
        <path
          d={isJumbo ? 'M25 36 L31 36 L30 62 L27 62 Z' : 'M28 38 L33 38 L32 62 L29 62 Z'}
          fill="#FEF08A"
          opacity="0.75"
        />
        {/* Ice cubes */}
        <rect x="42" y="38" width="9" height="9" rx="2" fill="#FFFFFF" opacity="0.88" transform="rotate(10 46 42)" />
        {/* Lemon slice */}
        <circle cx="36" cy="52" r="8" fill="#FEF9C3" stroke="#EAB308" strokeWidth="2" />
        <path d="M36 45 V59 M29 52 H43 M31 47 L41 57 M41 47 L31 57" stroke="#EAB308" strokeWidth="1.2" />
        {/* Lid */}
        <path
          d={isJumbo ? 'M19 23 Q40 16 61 23' : 'M22 27 Q40 20 58 27'}
          fill="#FFFFFF"
          stroke={ringStroke}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {isJumbo && (
          <g>
            <circle cx="62" cy="18" r="8" fill="#0EA5E9" stroke="#FFFFFF" strokeWidth="1.5" />
            <text x="62" y="21.5" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="900">J</text>
          </g>
        )}
      </svg>
    );
  }

  // 새우볶음밥 (S / J)
  if (key.includes('새우볶음밥') || key.includes('shrimp_s') || key.includes('shrimp_j')) {
    return (
      <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
        <ellipse cx="40" cy="69" rx="28" ry="5.5" fill={selected ? 'rgba(255,255,255,0.22)' : '#DCE6F7'} />
        {/* Steam */}
        <path d="M31 20 Q28 15 31 11" stroke={selected ? '#FFFFFF' : '#93B5FB'} strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M41 18 Q38 13 41 9" stroke={selected ? '#FFFFFF' : '#93B5FB'} strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M51 20 Q48 15 51 11" stroke={selected ? '#FFFFFF' : '#93B5FB'} strokeWidth="2.2" fill="none" strokeLinecap="round" />
        {/* Golden fried rice dome */}
        <path
          d={isJumbo ? 'M14 42 Q40 16 66 42 Z' : 'M17 44 Q40 22 63 44 Z'}
          fill="#FDE68A"
          stroke="#D97706"
          strokeWidth="2"
        />
        {/* Rice grains & scallions */}
        <circle cx="29" cy="36" r="2" fill="#16A34A" />
        <circle cx="52" cy="37" r="2" fill="#16A34A" />
        <circle cx="42" cy="30" r="1.8" fill="#16A34A" />
        <circle cx="35" cy="31" r="1.6" fill="#F59E0B" />
        {/* Plump shrimp */}
        <path d="M26 39 Q29 29 37 33 Q34 39 30 40 Z" fill="#FB7185" stroke="#BE123C" strokeWidth="1.5" />
        <path d="M42 38 Q48 28 55 34 Q51 40 46 40 Z" fill="#FB7185" stroke="#BE123C" strokeWidth="1.5" />
        {/* Bowl */}
        <path
          d={isJumbo ? 'M11 41 L69 41 Q66 66 40 67 Q14 66 11 41 Z' : 'M14 43 L66 43 Q63 66 40 67 Q17 66 14 43 Z'}
          fill="#FFFFFF"
          stroke={ringStroke}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path d="M19 52 Q40 57 61 52" stroke="#0038A8" strokeWidth="3" fill="none" opacity="0.85" />
        {isJumbo && (
          <g>
            <circle cx="64" cy="21" r="8" fill="#F97316" stroke="#FFFFFF" strokeWidth="1.5" />
            <text x="64" y="24.5" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="900">J</text>
          </g>
        )}
      </svg>
    );
  }

  // 김치볶음밥 (S / J)
  if (key.includes('김치볶음밥') || key.includes('kimchi')) {
    return (
      <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
        <ellipse cx="40" cy="69" rx="28" ry="5.5" fill={selected ? 'rgba(255,255,255,0.22)' : '#DCE6F7'} />
        {/* Steam */}
        <path d="M31 20 Q28 15 31 11" stroke={selected ? '#FFFFFF' : '#FCA5A5'} strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M41 18 Q38 13 41 9" stroke={selected ? '#FFFFFF' : '#FCA5A5'} strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M51 20 Q48 15 51 11" stroke={selected ? '#FFFFFF' : '#FCA5A5'} strokeWidth="2.2" fill="none" strokeLinecap="round" />
        {/* Kimchi rice dome */}
        <path
          d={isJumbo ? 'M14 42 Q40 16 66 42 Z' : 'M17 44 Q40 22 63 44 Z'}
          fill="#EF4444"
          stroke="#B91C1C"
          strokeWidth="2"
        />
        {/* Sunny side up egg */}
        <ellipse cx="41" cy="34" rx="11" ry="6.5" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1.2" />
        <circle cx="41" cy="33" r="4.5" fill="#FACC15" stroke="#EAB308" strokeWidth="1" />
        {/* Seaweed specks */}
        <rect x="27" y="36" width="3.5" height="2" rx="0.5" fill="#1F2937" />
        <rect x="52" y="37" width="3.5" height="2" rx="0.5" fill="#1F2937" />
        {/* Bowl */}
        <path
          d={isJumbo ? 'M11 41 L69 41 Q66 66 40 67 Q14 66 11 41 Z' : 'M14 43 L66 43 Q63 66 40 67 Q17 66 14 43 Z'}
          fill="#FFFFFF"
          stroke={ringStroke}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path d="M19 52 Q40 57 61 52" stroke="#E11D48" strokeWidth="3" fill="none" opacity="0.85" />
        {isJumbo && (
          <g>
            <circle cx="64" cy="21" r="8" fill="#F97316" stroke="#FFFFFF" strokeWidth="1.5" />
            <text x="64" y="24.5" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="900">J</text>
          </g>
        )}
      </svg>
    );
  }

  // 포스틱
  if (key.includes('포스틱') || key.includes('postick')) {
    return (
      <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
        <ellipse cx="40" cy="70" rx="22" ry="5" fill={selected ? 'rgba(255,255,255,0.22)' : '#DCE6F7'} />
        {/* Potato sticks peeking out */}
        <rect x="29" y="12" width="5.5" height="19" rx="2.5" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.5" transform="rotate(-12 31 20)" />
        <rect x="38" y="10" width="5.5" height="20" rx="2.5" fill="#FDE047" stroke="#CA8A04" strokeWidth="1.5" />
        <rect x="46" y="13" width="5.5" height="19" rx="2.5" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.5" transform="rotate(11 49 21)" />
        {/* Bag */}
        <rect x="20" y="24" width="40" height="44" rx="8" fill="#1D4ED8" stroke={ringStroke} strokeWidth="2.5" />
        <rect x="20" y="24" width="40" height="8" rx="4" fill="#1E3A8A" />
        <ellipse cx="40" cy="48" rx="14" ry="10" fill="#FEF08A" />
        <path d="M32 45 L48 51 M32 51 L48 45" stroke="#CA8A04" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  // 오징어집
  if (key.includes('오징어') || key.includes('squid')) {
    return (
      <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
        <ellipse cx="40" cy="70" rx="22" ry="5" fill={selected ? 'rgba(255,255,255,0.22)' : '#DCE6F7'} />
        <path d="M21 16 L59 16 L56 23 L60 64 L56 68 L24 68 L20 64 L24 23 Z" fill="#0EA5E9" stroke={ringStroke} strokeWidth="2.5" strokeLinejoin="round" />
        <rect x="24" y="23" width="32" height="5" fill="#0369A1" opacity="0.45" />
        {/* Cute squid rings */}
        <circle cx="34" cy="45" r="7" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
        <circle cx="34" cy="45" r="3" fill="#0EA5E9" />
        <circle cx="47" cy="49" r="6.5" fill="#FDE68A" stroke="#D97706" strokeWidth="2" />
        <circle cx="47" cy="49" r="2.6" fill="#0EA5E9" />
      </svg>
    );
  }

  // 맵새우
  if (key.includes('맵새우') || key.includes('snack_shrimp')) {
    return (
      <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
        <ellipse cx="40" cy="70" rx="22" ry="5" fill={selected ? 'rgba(255,255,255,0.22)' : '#DCE6F7'} />
        <path d="M21 16 L59 16 L56 23 L60 64 L56 68 L24 68 L20 64 L24 23 Z" fill="#F97316" stroke={ringStroke} strokeWidth="2.5" strokeLinejoin="round" />
        <rect x="24" y="23" width="32" height="5" fill="#C2410C" opacity="0.45" />
        <circle cx="40" cy="46" r="13" fill="#FFFFFF" opacity="0.95" />
        <path d="M33 48 Q38 37 47 41 Q44 50 38 51 Z" fill="#E11D48" stroke="#9F1239" strokeWidth="1.5" />
        <path d="M47 41 L51 37" stroke="#E11D48" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  // 꿀꽈배기
  if (key.includes('꿀꽈배기') || key.includes('honey')) {
    return (
      <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
        <ellipse cx="40" cy="70" rx="22" ry="5" fill={selected ? 'rgba(255,255,255,0.22)' : '#DCE6F7'} />
        <path d="M21 16 L59 16 L56 23 L60 64 L56 68 L24 68 L20 64 L24 23 Z" fill="#F59E0B" stroke={ringStroke} strokeWidth="2.5" strokeLinejoin="round" />
        <rect x="24" y="23" width="32" height="5" fill="#B45309" opacity="0.4" />
        {/* Honey twist */}
        <path
          d="M29 50 Q33 38 40 46 Q47 54 51 42"
          fill="none"
          stroke="#FEF3C7"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M29 50 Q33 38 40 46 Q47 54 51 42"
          fill="none"
          stroke="#D97706"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // 세트 메뉴 (트레이 + 볶음밥 + 음료 + 간식)
  if (category === '세트' || key.includes('set')) {
    const isTopSet = key.includes('wonder') || key.includes('사랑받기') || key.includes('loved');
    const accentCup = key.includes('t1') ? '#34D399' : key.includes('azas') ? '#0EA5E9' : '#FACC15';
    const accentBowl = key.includes('yoyi') ? '#FB923C' : '#EF4444';
    return (
      <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
        <ellipse cx="40" cy="70" rx="30" ry="5.5" fill={selected ? 'rgba(255,255,255,0.22)' : '#DCE6F7'} />
        {/* Serving Tray */}
        <rect x="8" y="48" width="64" height="19" rx="7" fill={selected ? '#E0EAFF' : '#0038A8'} stroke={ringStroke} strokeWidth="2" />
        <rect x="13" y="51" width="54" height="10" rx="4" fill="#FFFFFF" opacity="0.95" />
        {/* Drink cup */}
        <path d="M51 19 L50 28" stroke="#0EA5E9" strokeWidth="3" strokeLinecap="round" />
        <path d="M44 25 L62 25 L60 54 L46 54 Z" fill={accentCup} stroke={ringStroke} strokeWidth="2" strokeLinejoin="round" />
        <path d="M43 25 Q53 20 63 25" fill="#FFFFFF" stroke={ringStroke} strokeWidth="2" />
        {/* Rice bowl */}
        <path d="M16 40 Q31 24 46 40 Z" fill={accentBowl} stroke="#B91C1C" strokeWidth="1.5" />
        <path d="M14 40 L48 40 Q46 55 31 55 Q16 55 14 40 Z" fill="#FFFFFF" stroke={ringStroke} strokeWidth="2.2" />
        <circle cx="31" cy="34" r="4" fill="#FACC15" stroke="#FFFFFF" strokeWidth="1.5" />
        {isTopSet && (
          <g>
            <rect x="24" y="13" width="22" height="16" rx="4" fill="#F59E0B" stroke={ringStroke} strokeWidth="1.8" />
            <text x="35" y="24" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="900">SET</text>
          </g>
        )}
      </svg>
    );
  }

  // 기본 Fallback (음료/음식/간식 일반)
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
