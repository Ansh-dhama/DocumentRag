import { NavLink } from 'react-router-dom';
import { FileText, MessageSquare, Search, Sparkles } from 'lucide-react';

const navItems = [
  { to: '/documents', label: 'Documents', icon: FileText },
  { to: '/chat', label: 'Chat', icon: MessageSquare },
  { to: '/search', label: 'Search', icon: Search },
];

export default function Sidebar() {
  return (
    <aside style={{
      width: 240,
      minWidth: 240,
      height: '100vh',
      background: '#fff',
      borderRight: '1px solid #E5E7EB',
      display: 'flex',
      flexDirection: 'column',
      padding: '20px 12px',
      position: 'sticky',
      top: 0,
    }}>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 8px 24px' }}>
        <Sparkles size={20} color="#3B82F6" strokeWidth={2.5} />
        <span style={{ fontSize: 22, fontWeight: 700, color: '#111827', letterSpacing: '-0.5px' }}>
          over<span style={{ color: '#3B82F6' }}>Ai</span>
        </span>
      </div>

      {/* Nav */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1 }}>
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '9px 12px',
              borderRadius: 8,
              textDecoration: 'none',
              fontWeight: 500,
              fontSize: 14,
              color: isActive ? '#3B82F6' : '#374151',
              background: isActive ? '#EFF6FF' : 'transparent',
              borderLeft: isActive ? '3px solid #3B82F6' : '3px solid transparent',
              transition: 'all 0.15s',
            })}
          >
            {({ isActive }) => (
              <>
                <Icon size={17} color={isActive ? '#3B82F6' : '#6B7280'} />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div style={{ padding: '0 8px', fontSize: 11, color: '#9CA3AF' }}>
        overAi &copy; 2026
      </div>
    </aside>
  );
}
