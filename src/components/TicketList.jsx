import React, { useState } from 'react';
import { useApp } from '../AppContext';
import { 
  Search, 
  Filter, 
  Clock, 
  CheckCircle2, 
  ShoppingBag, 
  Truck, 
  AlertTriangle, 
  User, 
  Building, 
  Plus, 
  MessageSquare, 
  PhoneCall,
  Laptop,
  Sparkles,
  Shield,
  Package,
  CheckCircle,
  Layers,
  Wrench,
  MapPin,
  Droplets,
  Footprints,
  DoorOpen,
  Globe,
  RotateCcw,
  XCircle,
  Trash2,
  BellOff
} from 'lucide-react';
import { DepartmentActionModal } from './DepartmentActionModal';
import { TicketCard } from './TicketCard';
import { DEPARTMENTS, resolveDepartment } from '../departments';

export const TicketList = ({ onOpenNewTicket, initialSearchTerm = '' }) => {
  const { 
    t, 
    tickets, 
    scopedTickets,
    role, 
    currentUser, 
    startTicketWork,
    completeTicketDelivery, 
    bulkDeleteTicketsSilently,
    lang,
    autoTranslateTickets,
    setAutoTranslateTickets,
    translatorTargetLang,
    setTranslatorTargetLang
  } = useApp();

  const canSilentDelete = role === 'director' || role === 'admin';
  const [selectedIds, setSelectedIds] = useState([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  const toggleSelectTicket = (ticketId) => {
    setSelectedIds(prev => prev.includes(ticketId) ? prev.filter(id => id !== ticketId) : [...prev, ticketId]);
    setConfirmBulkDelete(false);
  };
  
  // Available departments based on DEPARTMENTS core specification
  const allDepartments = React.useMemo(() => [
    { id: 'all', label: t.departments.all || 'All Facilities', emoji: '🏢', color: '#94a3b8' },
    ...Object.values(DEPARTMENTS).map(d => ({
      id: d.id,
      label: d.translations?.[lang] || d.name,
      emoji: d.emoji,
      color: d.color
    }))
  ], [lang, t]);

  // Determine authorized department filter options and default filter
  const departments = React.useMemo(() => {
    if (role === 'director' || role === 'admin' || role === 'observer') {
      return allDepartments;
    }
    if (role === 'it_support' || role === 'it_head') {
      return allDepartments.filter(d => d.id === 'all' || d.id === 'it_helpdesk');
    }
    if (role === 'cleaning' || role === 'cleaning_head') {
      return allDepartments.filter(d => d.id === 'all' || d.id === 'cleaning');
    }
    if (role === 'engineer' || role === 'head_engineer') {
      return allDepartments.filter(d => d.id === 'all' || d.id === 'plumbing' || d.id === 'electrical' || d.id === 'carpentry');
    }
    if (role === 'stationary_manager') {
      return allDepartments.filter(d => d.id === 'all' || d.id === 'stationary');
    }
    if (role === 'storage_manager' || role === 'workerA' || role === 'workerB') {
      return allDepartments.filter(d => d.id === 'all' || d.id === 'storage' || d.id === 'other');
    }
    if (role === 'facilities_manager') {
      return allDepartments.filter(d => d.id === 'all' || d.id === 'carpentry' || d.id === 'event_prep' || d.id === 'grounds');
    }
    if (role === 'finance' || role === 'accountant') {
      return allDepartments.filter(d => d.id === 'all' || d.id === 'storage' || d.id === 'stationary' || d.id === 'admin' || d.id === 'other');
    }
    if (role === 'teacher') {
      return allDepartments;
    }
    return allDepartments;
  }, [allDepartments, role]);

  const [searchTerm, setSearchTerm] = useState(initialSearchTerm);
  const [statusFilter, setStatusFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState(() => {
    if (role === 'it_support' || role === 'it_head') return 'it_helpdesk';
    if (role === 'cleaning' || role === 'cleaning_head') return 'cleaning';
    if (role === 'engineer' || role === 'head_engineer') return 'plumbing';
    if (role === 'facilities_manager') return 'carpentry';
    if (role === 'stationary_manager') return 'stationary';
    if (role === 'storage_manager' || role === 'workerA' || role === 'workerB') return 'storage';
    if (role === 'finance' || role === 'accountant') return 'storage';
    return 'all';
  });
  const [selectedTicket, setSelectedTicket] = useState(null);

  React.useEffect(() => {
    if (initialSearchTerm) {
      setSearchTerm(initialSearchTerm);
      setStatusFilter('all');
      setDeptFilter('all');
    }
  }, [initialSearchTerm]);

  // Synchronize dept filter if role changes
  React.useEffect(() => {
    if (role === 'it_support' || role === 'it_head') setDeptFilter('it_helpdesk');
    else if (role === 'cleaning' || role === 'cleaning_head') setDeptFilter('cleaning');
    else if (role === 'engineer' || role === 'head_engineer') setDeptFilter('plumbing');
    else if (role === 'facilities_manager') setDeptFilter('carpentry');
    else if (role === 'stationary_manager') setDeptFilter('stationary');
    else if (role === 'storage_manager' || role === 'workerA' || role === 'workerB') setDeptFilter('storage');
    else if (role === 'finance' || role === 'accountant') setDeptFilter('storage');
    else setDeptFilter('all');
  }, [role]);

  // Scoped tickets that this user is authorized/related to view
  // Active tickets are strictly hidden for users who are not related
  const authorizedTickets = React.useMemo(() => {
    return scopedTickets || [];
  }, [scopedTickets]);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return (
          <span className="ticket-badge-status ticket-badge-status-pending">
            <Clock size={12} /> {t.tickets.status.pending}
          </span>
        );
      case 'in_progress':
        return (
          <span className="ticket-badge-status ticket-badge-status-in_progress">
            <Clock size={12} /> {t.tickets.status.in_progress}
          </span>
        );
      case 'issued':
        return (
          <span className="ticket-badge-status ticket-badge-status-issued">
            <CheckCircle2 size={12} /> {t.tickets.status.issued}
          </span>
        );
      case 'purchasing':
        return (
          <span className="ticket-badge-status ticket-badge-status-purchasing">
            <ShoppingBag size={12} /> {t.tickets.status.purchasing}
          </span>
        );
      case 'completed':
      case 'delivered':
        return (
          <span className="ticket-badge-status ticket-badge-status-completed">
            <CheckCircle size={12} /> {t.tickets.status.completed}
          </span>
        );
      case 'borrowed':
      case 'on_loan':
        return (
          <span className="ticket-badge-status" style={{ background: 'rgba(249, 115, 22, 0.18)', border: '1px solid #f97316', color: '#fb923c' }}>
            <Clock size={12} /> {t.tickets?.status?.on_loan || 'On Loan (1-2 Lessons)'}
          </span>
        );
      case 'returned_by_teacher':
        return (
          <span className="ticket-badge-status" style={{ background: 'rgba(14, 165, 233, 0.18)', border: '1px solid #0284c7', color: '#38bdf8' }}>
            <RotateCcw size={12} /> {t.tickets?.status?.returned_by_teacher || 'Returned • Awaiting Warehouse'}
          </span>
        );
      case 'returned':
        return (
          <span className="ticket-badge-status ticket-badge-status-completed">
            <CheckCircle size={12} /> {t.tickets?.status?.returned || 'Returned to Warehouse'}
          </span>
        );
      case 'rejected':
      case 'declined':
        return (
          <span className="ticket-badge-status ticket-badge-status-rejected">
            <XCircle size={12} /> {t.tickets?.status?.rejected || 'Declined'}
          </span>
        );
      default:
        return (
          <span className="ticket-badge-status ticket-badge-status-default">
            {status}
          </span>
        );
    }
  };

  const getDepartmentBadge = (ticket) => {
    const rawDept = typeof ticket === 'string' ? ticket : ticket?.department;
    const subcat = typeof ticket === 'object' ? ticket?.subcategory : null;
    const d = resolveDepartment(rawDept);
    return (
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
        <span className="ticket-badge-dept">
          <span>{d.emoji}</span>
          <span>{d.translations?.[lang] || d.name}</span>
        </span>
        {subcat && (
          <span className="ticket-badge-subcat">
            {subcat}
          </span>
        )}
      </div>
    );
  };

  const filteredTickets = authorizedTickets.filter(ticket => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = (ticket.itemTitle || '').toLowerCase().includes(term) ||
                          (ticket.teacherName || '').toLowerCase().includes(term) ||
                          (ticket.teacherPhone || '').toLowerCase().includes(term) ||
                          (ticket.roomNumber || '').toLowerCase().includes(term) ||
                          (ticket.assignedWorker || '').toLowerCase().includes(term);
    const matchesStatus = statusFilter === 'all' || 
      ticket.status === statusFilter ||
      (statusFilter === 'rejected' && (ticket.status === 'rejected' || ticket.status === 'declined')) ||
      (statusFilter === 'on_loan' && (ticket.returnStatus === 'borrowed' || ticket.status === 'borrowed')) ||
      (statusFilter === 'returned_by_teacher' && ticket.returnStatus === 'returned_by_teacher');
    const resolvedDeptId = resolveDepartment(ticket.department).id;
    const matchesDept = deptFilter === 'all' || resolvedDeptId === deptFilter;

    const matchesLocation = locationFilter === 'all' || (() => {
      const loc = (ticket.roomNumber || '').toLowerCase();
      if (locationFilter === 'restroom') {
        return loc.includes('restroom') || loc.includes('wc') || loc.includes('туалет') || loc.includes('санузел') || loc.includes('әжетхана');
      }
      if (locationFilter === 'corridor') {
        return loc.includes('corridor') || loc.includes('hallway') || loc.includes('коридор') || loc.includes('рекреация') || loc.includes('дәліз');
      }
      if (locationFilter === 'classroom') {
        return loc.includes('room') || loc.includes('кабинет') || loc.includes('lab') || loc.includes('зертхана');
      }
      return true;
    })();

    return matchesSearch && matchesStatus && matchesDept && matchesLocation;
  });

  const renderLocationBadge = (locStr = '') => {
    const lower = locStr.toLowerCase();
    let LocIcon = MapPin;
    let locType = 'default';

    if (lower.includes('restroom') || lower.includes('wc') || lower.includes('санузел') || lower.includes('туалет') || lower.includes('әжетхана')) {
      LocIcon = Droplets;
      locType = 'restroom';
    } else if (lower.includes('corridor') || lower.includes('hallway') || lower.includes('коридор') || lower.includes('дәліз')) {
      LocIcon = Footprints;
      locType = 'corridor';
    } else if (lower.includes('room') || lower.includes('кабинет') || lower.includes('lab') || lower.includes('класс')) {
      LocIcon = DoorOpen;
      locType = 'classroom';
    }

    return (
      <span className={`ticket-badge-location ticket-badge-location-${locType}`}>
        <LocIcon size={13} />
        <strong className="loc-text">{locStr || 'Main Campus'}</strong>
      </span>
    );
  };

  // Calculate counts per department within authorized scope
  const getDeptCount = (deptId) => {
    if (deptId === 'all') return authorizedTickets.length;
    return authorizedTickets.filter(tk => resolveDepartment(tk.department).id === deptId).length;
  };

  // Determine if current user can process ticket
  const canProcessTicket = (ticket) => {
    if (!ticket) return false;
    if (role === 'observer') return false;
    if (role === 'director' || role === 'admin') return true;
    const myName = (currentUser?.name || '').trim().toLowerCase();
    const worker = (ticket.assignedWorker || '').trim().toLowerCase();
    if (myName && worker && (worker === myName || worker.includes(myName) || myName.includes(worker))) {
      return true;
    }
    if (ticket.assignedRole && ticket.assignedRole === role) {
      return true;
    }
    const dept = resolveDepartment(ticket.department).id;
    if (role === 'it_support' || role === 'it_head') return ['it_helpdesk', 'it', 'event_prep', 'other'].includes(dept);
    if (role === 'cleaning' || role === 'cleaning_head') return ['cleaning', 'grounds', 'event_prep', 'other'].includes(dept);
    if (role === 'engineer' || role === 'head_engineer') return ['plumbing', 'electrical', 'carpentry', 'engineering', 'facilities', 'grounds', 'event_prep', 'other'].includes(dept);
    if (role === 'facilities_manager') return ['carpentry', 'event_prep', 'grounds', 'facilities', 'plumbing', 'electrical', 'cleaning', 'storage', 'other'].includes(dept);
    if (role === 'stationary_manager') return dept === 'stationary';
    if (role === 'storage_manager' || role === 'workerA' || role === 'workerB') return ['storage', 'other', 'event_prep', 'facilities'].includes(dept);
    if (role === 'security_head' || role === 'security') return ['security', 'other'].includes(dept);
    if (role === 'finance' || role === 'accountant') return ['storage', 'stationary', 'admin', 'other'].includes(dept);
    // Any custom operational staff role (non-requester, non-observer)
    if (!['teacher', 'parent', 'guest', 'observer'].includes(role)) return true;
    return false;
  };

  const getProcessButtonLabel = (ticket) => {
    const deptId = resolveDepartment(ticket.department).id;
    if (deptId === 'stationary') {
      return lang === 'ru' ? '✏️ Выдать канцелярию' : lang === 'kk' ? '✏️ Кеңсе тауарларын беру' : '✏️ Issue Stationery';
    }
    if (deptId === 'storage') {
      return lang === 'ru' ? '📦 Выдать / Доставить' : lang === 'kk' ? '📦 Қоймадан беру' : '📦 Issue / Deliver';
    }
    if (ticket.status === 'pending') {
      return lang === 'ru' ? '⚡ Принять / Выполнить' : lang === 'kk' ? '⚡ Қабылдау / Орындау' : '⚡ Accept & Process';
    }
    return lang === 'ru' ? '⚙️ Управление заявкой' : lang === 'kk' ? '⚙️ Өтінімді басқару' : '⚙️ Update / Complete';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      
      {/* Header Toolbar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: '800', margin: 0, letterSpacing: '-0.02em' }}>
            {role === 'teacher' ? (t.nav.myTickets || 'My Requests') : t.tickets.title}
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Showing {filteredTickets.length} of {authorizedTickets.length} requests
            </span>
            <span style={{
              fontSize: '11px',
              padding: '3px 8px',
              borderRadius: '6px',
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-muted)',
              fontWeight: '600'
            }}>
              🔒 {t.auth.scopeLabel} {role === 'teacher' ? t.auth.onlyMyTickets : (role === 'observer' ? (t.auth.onlyObserver || 'All school requests (Read-only)') : (role === 'it_support' ? t.auth.onlyIT : (role === 'cleaning' || role === 'cleaning_head' ? t.auth.onlyCleaning : (role === 'engineer' || role === 'head_engineer' ? t.auth.onlyEngineering : ((role === 'finance' || role === 'accountant') ? (t.auth.onlyFinance || 'Finance & Procurement') : (role === 'stationary_manager' ? (t.auth.onlyStationery || 'Stationery & Lesson Supplies') : (role === 'storage_manager' || role === 'workerA' || role === 'workerB' ? t.auth.onlyStorage : (role === 'facilities_manager' ? t.auth.onlyFacilities : t.auth.allOperations))))))))}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', width: '100%', maxWidth: 'max-content' }}>
          
          {/* Search */}
          <div style={{ position: 'relative', minWidth: '220px', flex: '1' }}>
            <Search size={14} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder={t.tickets.searchPlaceholder}
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                background: 'var(--bg-card, rgba(15, 23, 42, 0.75))',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                padding: '7px 12px 7px 34px',
                color: 'var(--text-main)',
                fontSize: '12px',
                height: '36px',
                outline: 'none',
                transition: 'all 0.15s ease'
              }}
            />
          </div>

          {/* Status Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'var(--bg-card)', padding: '0 10px', borderRadius: '8px', border: '1px solid var(--border-color)', height: '36px' }}>
            <Filter size={14} color="var(--text-muted)" />
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              style={{
                background: 'transparent',
                color: 'var(--text-main)',
                border: 'none',
                fontSize: '12px',
                cursor: 'pointer',
                outline: 'none'
              }}
            >
              <option value="all" style={{ background: 'var(--bg-card)', color: 'var(--text-main)' }}>{t.tickets.filterAll}</option>
              <option value="pending" style={{ background: 'var(--bg-card)', color: 'var(--text-main)' }}>{t.tickets.status.pending}</option>
              <option value="in_progress" style={{ background: 'var(--bg-card)', color: 'var(--text-main)' }}>{t.tickets.status.in_progress}</option>
              <option value="issued" style={{ background: 'var(--bg-card)', color: 'var(--text-main)' }}>{t.tickets.status.issued}</option>
              <option value="on_loan" style={{ background: 'var(--bg-card)', color: 'var(--text-main)' }}>⏱️ {t.tickets?.status?.on_loan || 'On Loan (1-2 Lessons)'}</option>
              <option value="returned_by_teacher" style={{ background: 'var(--bg-card)', color: 'var(--text-main)' }}>⏳ {t.tickets?.status?.returned_by_teacher || 'Returned • Awaiting Warehouse'}</option>
              <option value="purchasing" style={{ background: 'var(--bg-card)', color: 'var(--text-main)' }}>{t.tickets.status.purchasing}</option>
              <option value="completed" style={{ background: 'var(--bg-card)', color: 'var(--text-main)' }}>{t.tickets.status.completed}</option>
              <option value="rejected" style={{ background: 'var(--bg-card)', color: 'var(--text-main)' }}>🚫 {t.tickets.status.rejected || 'Declined'}</option>
            </select>
          </div>

          {/* Ticket Translator Toolbar Pill */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            background: autoTranslateTickets ? 'var(--primary-tint, rgba(99, 102, 241, 0.12))' : 'var(--bg-card)',
            border: autoTranslateTickets ? '1px solid var(--primary, #6366f1)' : '1px solid var(--border-color)',
            padding: '2px 8px',
            borderRadius: '8px',
            height: '36px'
          }}>
            <button
              type="button"
              onClick={() => setAutoTranslateTickets(prev => !prev)}
              style={{
                background: 'transparent',
                border: 'none',
                color: autoTranslateTickets ? 'var(--primary, #4f46e5)' : 'var(--text-muted)',
                fontSize: '12px',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px'
              }}
              title={t.translator?.autoTranslateHelp || 'Auto-translates English teacher requests to Russian/Kazakh'}
            >
              <Globe size={13} color={autoTranslateTickets ? 'var(--primary, #4f46e5)' : 'var(--text-muted)'} />
              <span>{autoTranslateTickets ? 'Auto-Translate: ON' : 'Auto-Translate: OFF'}</span>
            </button>

            {/* Target language selector */}
            <div style={{ display: 'flex', gap: '2px', background: 'var(--bg-subtle)', borderRadius: '6px', padding: '2px', border: '1px solid var(--border-subtle, transparent)' }}>
              <button
                type="button"
                onClick={() => setTranslatorTargetLang('ru')}
                style={{
                  background: translatorTargetLang === 'ru' ? 'var(--accent-primary)' : 'transparent',
                  border: 'none',
                  color: translatorTargetLang === 'ru' ? '#fff' : 'var(--text-muted)',
                  borderRadius: '4px',
                  padding: '2px 6px',
                  fontSize: '10px',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
                title="Translate to Russian"
              >
                RU
              </button>
              <button
                type="button"
                onClick={() => setTranslatorTargetLang('kk')}
                style={{
                  background: translatorTargetLang === 'kk' ? 'var(--accent-primary)' : 'transparent',
                  border: 'none',
                  color: translatorTargetLang === 'kk' ? '#fff' : 'var(--text-muted)',
                  borderRadius: '4px',
                  padding: '2px 6px',
                  fontSize: '10px',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
                title="Translate to Kazakh"
              >
                KK
              </button>
              <button
                type="button"
                onClick={() => setTranslatorTargetLang('en')}
                style={{
                  background: translatorTargetLang === 'en' ? 'var(--accent-primary)' : 'transparent',
                  border: 'none',
                  color: translatorTargetLang === 'en' ? '#fff' : 'var(--text-muted)',
                  borderRadius: '4px',
                  padding: '2px 6px',
                  fontSize: '10px',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
                title="Keep Original English"
              >
                EN
              </button>
            </div>
          </div>

          {/* New Request Button */}
          {onOpenNewTicket && (
            <button
              onClick={onOpenNewTicket}
              className="fluent-btn-primary"
              style={{
                height: '36px',
                padding: '0 16px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: '600'
              }}
            >
              <Plus size={15} /> {t.nav.newTicket}
            </button>
          )}

        </div>
      </div>

      {/* Department Filter Tabs */}
      <div className="mobile-overflow-x" style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '4px' }}>
              {departments.map(dept => {
                const isActive = deptFilter === dept.id;
                const count = getDeptCount(dept.id);
                return (
                  <button
                    key={dept.id}
                    onClick={() => setDeptFilter(dept.id)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      fontSize: '12px',
                      fontWeight: isActive ? '600' : '500',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      whiteSpace: 'nowrap',
                      border: isActive ? `1px solid ${dept.color}` : '1px solid var(--border-color)',
                      background: isActive ? `${dept.color}22` : 'var(--bg-card, rgba(15, 23, 42, 0.6))',
                      color: isActive ? 'var(--text-main, #ffffff)' : 'var(--text-muted)',
                      cursor: 'pointer',
                      transition: 'all 0.12s ease'
                    }}
                  >
                    <span style={{ fontSize: '13px', lineHeight: 1 }}>{dept.emoji}</span>
                    {dept.label}
                    <span style={{ 
                      background: isActive ? dept.color : 'var(--bg-subtle, rgba(255, 255, 255, 0.08))', 
                      color: isActive ? '#ffffff' : 'var(--text-main)', 
                      padding: '1px 6px', 
                      borderRadius: '6px', 
                      fontSize: '11px',
                      fontWeight: '700' 
                    }}>
                      {count}
                    </span>
                  </button>
                );
              })}
      </div>

      {/* Location Area Quick-Filters */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', padding: '2px 0' }}>
        <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginRight: '4px' }}>
          <MapPin size={12} color="var(--accent-primary)" />
          {t?.tickets?.areaType || 'Location'}:
        </span>
        {[
          { id: 'all', label: t?.tickets?.locationFilters?.all || 'All Areas', icon: MapPin },
          { id: 'restroom', label: t?.tickets?.locationFilters?.restrooms || 'Restrooms', icon: Droplets, color: '#5b5fc7' },
          { id: 'corridor', label: t?.tickets?.locationFilters?.corridors || 'Corridors', icon: Footprints, color: '#107c41' },
          { id: 'classroom', label: t?.tickets?.locationFilters?.classrooms || 'Classrooms', icon: DoorOpen, color: '#0f6cbd' }
        ].map(locItem => {
          const isSelected = locationFilter === locItem.id;
          const LocIcon = locItem.icon;
          return (
            <button
              key={locItem.id}
              onClick={() => setLocationFilter(locItem.id)}
              style={{
                padding: '4px 10px',
                borderRadius: '6px',
                fontSize: '11px',
                fontWeight: isSelected ? '600' : '500',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                border: isSelected ? '1px solid var(--primary)' : '1px solid var(--border-color)',
                background: isSelected ? 'var(--primary-tint, rgba(99, 102, 241, 0.15))' : 'var(--bg-card)',
                color: isSelected ? 'var(--primary)' : 'var(--text-muted)',
                cursor: 'pointer',
                transition: 'all 0.12s ease'
              }}
            >
              <LocIcon size={12} color={isSelected ? 'var(--accent-primary)' : 'var(--text-muted)'} />
              {locItem.label}
            </button>
          );
        })}
        {canSilentDelete && filteredTickets.length > 0 && (
          <button
            type="button"
            onClick={() => {
              const allShownIds = filteredTickets.map(tk => tk.id);
              const allSelected = allShownIds.every(id => selectedIds.includes(id));
              if (allSelected) {
                setSelectedIds(prev => prev.filter(id => !allShownIds.includes(id)));
              } else {
                setSelectedIds(Array.from(new Set([...selectedIds, ...allShownIds])));
              }
              setConfirmBulkDelete(false);
            }}
            style={{
              marginLeft: 'auto',
              padding: '4px 10px',
              borderRadius: '6px',
              fontSize: '11px',
              fontWeight: '600',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-card)',
              color: 'var(--text-muted)',
              cursor: 'pointer'
            }}
          >
            <Trash2 size={12} color="var(--danger, #dc2626)" />
            <span>
              {filteredTickets.every(tk => selectedIds.includes(tk.id))
                ? (lang === 'ru' ? 'Снять выделение' : lang === 'kk' ? 'Таңдауды алу' : 'Deselect All')
                : (lang === 'ru' ? 'Выбрать все для удаления' : lang === 'kk' ? 'Барлығын таңдау' : 'Select All to Delete')}
            </span>
          </button>
        )}
      </div>

      {/* Silent Bulk Delete Action Bar for Director / Admin */}
      {canSilentDelete && selectedIds.length > 0 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            padding: '10px 16px',
            borderRadius: '10px',
            background: 'rgba(220, 38, 38, 0.08)',
            border: '1px solid rgba(220, 38, 38, 0.3)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', color: 'var(--text-main)' }}>
            <BellOff size={15} color="var(--danger, #dc2626)" />
            <span>
              <strong>{selectedIds.length}</strong>{' '}
              {lang === 'ru'
                ? 'выбрано — удаление произойдёт полностью без уведомлений (ни в портале, ни в Telegram).'
                : lang === 'kk'
                ? 'таңдалды — ешқандай хабарламасыз толығымен өшіріледі.'
                : 'selected — will be permanently deleted with zero notifications.'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {!confirmBulkDelete ? (
              <button
                type="button"
                onClick={() => setConfirmBulkDelete(true)}
                style={{
                  height: '32px',
                  padding: '0 14px',
                  fontSize: '12px',
                  fontWeight: '700',
                  background: 'var(--danger, #dc2626)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer'
                }}
              >
                <Trash2 size={13} />
                <span>
                  {lang === 'ru'
                    ? `Удалить выбранные (${selectedIds.length}) без уведомлений`
                    : lang === 'kk'
                    ? `Таңдалғанды өшіру (${selectedIds.length})`
                    : `Delete Selected (${selectedIds.length}) Silently`}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  bulkDeleteTicketsSilently(selectedIds);
                  setSelectedIds([]);
                  setConfirmBulkDelete(false);
                }}
                style={{
                  height: '32px',
                  padding: '0 14px',
                  fontSize: '12px',
                  fontWeight: '800',
                  background: '#991b1b',
                  color: '#ffffff',
                  border: '1px solid #f87171',
                  borderRadius: '8px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer'
                }}
              >
                <Trash2 size={13} />
                <span>
                  {lang === 'ru'
                    ? `Подтвердить тихое удаление (${selectedIds.length})`
                    : lang === 'kk'
                    ? `Растау (${selectedIds.length})`
                    : `Confirm Silent Delete (${selectedIds.length})`}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setSelectedIds([]);
                setConfirmBulkDelete(false);
              }}
              style={{
                height: '32px',
                padding: '0 12px',
                fontSize: '12px',
                fontWeight: '600',
                background: 'var(--bg-card)',
                color: 'var(--text-muted)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                cursor: 'pointer'
              }}
            >
              {lang === 'ru' ? 'Отмена' : lang === 'kk' ? 'Болдырмау' : 'Cancel'}
            </button>
          </div>
        </div>
      )}

      {/* Ticket List Grid */}
      {filteredTickets.length === 0 ? (
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
          <AlertTriangle size={36} style={{ marginBottom: '12px', opacity: 0.5 }} />
          <p>{t.tickets.noTickets}</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '12px' }}>
          {filteredTickets.map(ticket => (
            <TicketCard
              key={ticket.id}
              ticket={ticket}
              targetLang={translatorTargetLang}
              autoTranslate={autoTranslateTickets}
              t={t}
              lang={lang}
              role={role}
              currentUser={currentUser}
              canProcessTicket={canProcessTicket}
              getProcessButtonLabel={getProcessButtonLabel}
              getStatusBadge={getStatusBadge}
              getDepartmentBadge={getDepartmentBadge}
              renderLocationBadge={renderLocationBadge}
              onSelectTicket={setSelectedTicket}
              onStartTicket={startTicketWork}
              onCompleteTicket={completeTicketDelivery}
              isSelected={selectedIds.includes(ticket.id)}
              onToggleSelect={canSilentDelete ? toggleSelectTicket : null}
            />
          ))}
        </div>
      )}

      {/* Action Modal */}
      <DepartmentActionModal
        ticket={selectedTicket}
        isOpen={!!selectedTicket}
        onClose={() => setSelectedTicket(null)}
      />

    </div>
  );
};
