import React from 'react';
import { NavLink } from 'react-router-dom';
import { useI18n } from '../../contexts/I18nContext';
import {
  Flower2, Compass, ScanLine, Stethoscope, Calculator,
  HeartPulse, Sprout, History
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/flower-intelligence', end: true, icon: Flower2, key: 'flowerIntel.navExplore', fallback: 'Explore' },
  { to: '/flower-intelligence/recommendations', icon: Compass, key: 'flowerIntel.navRecommend', fallback: 'Recommend' },
  { to: '/flower-intelligence/identify', icon: ScanLine, key: 'flowerIntel.navIdentify', fallback: 'Identify' },
  { to: '/flower-intelligence/diagnose', icon: Stethoscope, key: 'flowerIntel.navDiagnose', fallback: 'Diagnose' },
  { to: '/flower-intelligence/calculator', icon: Calculator, key: 'flowerIntel.navCalculator', fallback: 'Fertilizer Calc' },
  { to: '/flower-intelligence/recovery', icon: HeartPulse, key: 'flowerIntel.navRecovery', fallback: 'Recovery' },
  { to: '/flower-intelligence/farms', icon: Sprout, key: 'flowerIntel.navFarms', fallback: 'My Farms' },
  { to: '/flower-intelligence/history', icon: History, key: 'flowerIntel.navHistory', fallback: 'History' }
];

export default function FlowerIntelNav() {
  const { t } = useI18n();
  return (
    <nav
      aria-label={t('flowerIntel.title', 'Flower & Plant Intelligence')}
      className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none w-full min-w-0"
    >
      {NAV_ITEMS.map(({ to, end, icon: Icon, key, fallback }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-colors min-h-[38px] whitespace-nowrap ${
              isActive
                ? 'bg-[#2E7D32] text-white border-[#2E7D32] shadow-sm'
                : 'bg-white text-[#1B4332] border-[#E5E7EB] hover:bg-[#E8F5E9] hover:border-[#C8E6C9]'
            }`
          }
        >
          <Icon className="w-3.5 h-3.5 shrink-0" />
          <span>{t(key, fallback)}</span>
        </NavLink>
      ))}
    </nav>
  );
}
