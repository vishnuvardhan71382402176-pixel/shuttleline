import React from 'react';

interface TopBarProps {
  onOpenUmpire: () => void;
  activeSection: string;
  onNavigate: (sectionId: string) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  onOpenUmpire,
  activeSection,
  onNavigate,
}) => {
  const navItems = [
    { id: 'live-courts', label: 'Live Courts' },
    { id: 'tournaments', label: 'Tournaments' },
    { id: 'players', label: 'Players' },
    { id: 'register', label: 'Register' },
    { id: 'book-court', label: 'Book Court' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#F7F8F7]/95 dark:bg-[#09110D]/95 backdrop-blur-md border-b border-[#E2E6E3] dark:border-[#1E3328]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('top');
          }}
          className="font-display text-2xl font-bold tracking-tight text-[#0E1A14] dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7652] rounded-sm"
        >
          ShuttleLine
        </a>

        {/* Zone 2: 5 single-line text links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4A5951] dark:text-[#9EB0A6]"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.id);
                }}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7652] ${
                  isActive
                    ? 'text-[#0E1A14] dark:text-white border-[#0F7652] dark:border-[#4ADE80]'
                    : 'border-transparent hover:text-[#0E1A14] dark:hover:text-white hover:border-[#C5CEC8] dark:hover:border-[#2B4739]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenUmpire}
            className="min-h-[40px] px-4 py-2 bg-[#0F7652] hover:bg-[#0B5D40] text-white text-sm font-semibold rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0F7652] cursor-pointer"
          >
            Umpire Pad
          </button>
        </div>
      </div>
    </header>
  );
};
