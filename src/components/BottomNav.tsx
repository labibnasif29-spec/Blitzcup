import { Home, Trophy, User } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

export function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();

  const tabs = [
    {
      path: '/my-matches',
      label: 'My Match',
      icon: Trophy,
      isActive: location.pathname.startsWith('/my-matches'),
    },
    {
      path: '/',
      label: 'Home',
      icon: Home,
      isActive:
        location.pathname === '/' || location.pathname.startsWith('/category'),
    },
    {
      path: '/profile',
      label: 'Profile',
      icon: User,
      isActive: location.pathname.startsWith('/profile'),
    },
  ];

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80 shadow-[0_-4px_20px_rgba(15,23,42,0.05)]"
    >
      <div className="grid grid-cols-3 items-center h-16 px-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.path}
              type="button"
              onClick={() => navigate(tab.path)}
              className="flex items-center justify-center h-12 cursor-pointer focus-visible:outline-none"
            >
              <div
                className={`flex items-center justify-center gap-1.5 px-4 py-2 rounded-full transition-all duration-150 ${
                  tab.isActive
                    ? 'bg-blue-50 text-blue-600 font-bold'
                    : 'text-slate-500 hover:text-slate-800 font-medium'
                }`}
              >
                <Icon
                  className={`w-[19px] h-[19px] shrink-0 ${
                    tab.isActive ? 'stroke-[2.4]' : 'stroke-[2]'
                  }`}
                />
                <span className="text-xs whitespace-nowrap">{tab.label}</span>
              </div>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
