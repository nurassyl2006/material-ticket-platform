import { resolveDepartment } from '../departments.js';

/**
 * Checks whether a given user/role is directly related to a ticket.
 * Related users include:
 * 1. School Directors and System Administrators (executive oversight)
 * 2. The author/requester of the ticket (teacher, parent, guest)
 * 3. The assigned technician/worker (e.g. designated engineer, IT tech)
 * 4. The responsible department specialists (e.g. IT support for IT tickets, Cleaning for cleaning, etc.)
 *
 * Unrelated users MUST NOT see active tickets of other people/departments.
 */
export function isUserRelatedToTicket(ticket, currentUser, role, createdTicketIds = []) {
  if (!ticket) return false;

  // 1. School Directors, Administrators, and Read-Only Observers see all tickets
  if (role === 'director' || role === 'admin' || role === 'observer') {
    return true;
  }

  const myName = (currentUser?.name || '').trim().toLowerCase();
  const myId = currentUser?.id;
  const myEmail = (currentUser?.email || '').trim().toLowerCase();
  const myPhone = (currentUser?.phone || '').trim().toLowerCase();
  const teacherName = (ticket.teacherName || '').trim().toLowerCase();
  const teacherEmail = (ticket.teacherEmail || '').trim().toLowerCase();
  const teacherPhone = (ticket.teacherPhone || '').trim().toLowerCase();
  const assignedWorker = (ticket.assignedWorker || '').trim().toLowerCase();

  // 2. Did the current user create this ticket?
  if (myId && ticket.createdById && ticket.createdById === myId) {
    return true;
  }
  if (myEmail && teacherEmail && myEmail === teacherEmail) {
    return true;
  }
  if (myPhone && teacherPhone && myPhone === teacherPhone) {
    return true;
  }
  if (Array.isArray(createdTicketIds) && createdTicketIds.includes(ticket.id)) {
    return true;
  }

  // Exact or safe name match (avoid loose matching on generic words like "teacher" matching "teacher one")
  const genericTerms = ['teacher', 'staff', 'guest', 'user', 'parent', 'admin', 'director', 'worker'];
  if (myName && teacherName) {
    if (teacherName === myName) {
      return true;
    }
    const isTeacherGeneric = genericTerms.includes(teacherName);
    const isMeGeneric = genericTerms.includes(myName);
    if (!isTeacherGeneric && !isMeGeneric && teacherName.length > 3 && myName.length > 3) {
      if (teacherName.includes(myName) || myName.includes(teacherName)) {
        return true;
      }
    }
  }

  // 3. Is the ticket assigned directly to this user or role?
  if (myName && assignedWorker) {
    if (assignedWorker === myName) {
      return true;
    }
    const isWorkerGeneric = genericTerms.includes(assignedWorker);
    const isMeGeneric = genericTerms.includes(myName);
    if (!isWorkerGeneric && !isMeGeneric && assignedWorker.length > 3 && myName.length > 3) {
      if (assignedWorker.includes(myName) || myName.includes(assignedWorker)) {
        return true;
      }
    }
  }
  if (ticket.assignedRole && ticket.assignedRole === role) {
    return true;
  }

  // 4. Responsible Department Specialists
  const resolvedDept = resolveDepartment(ticket.department)?.id || ticket.department;

  if ((role === 'it_support' || role === 'it_head') && ['it_helpdesk', 'it', 'event_prep', 'other'].includes(resolvedDept)) {
    return true;
  }
  if ((role === 'cleaning' || role === 'cleaning_head') && ['cleaning', 'grounds', 'event_prep', 'other'].includes(resolvedDept)) {
    return true;
  }
  if ((role === 'engineer' || role === 'head_engineer') && (
    ['plumbing', 'electrical', 'engineering', 'carpentry', 'facilities', 'grounds', 'event_prep', 'other'].includes(resolvedDept)
  )) {
    return true;
  }
  if (role === 'stationary_manager' && (
    resolvedDept === 'stationary' ||
    ['stationary', 'stationary_loan'].includes((ticket.category || '').toLowerCase())
  )) {
    return true;
  }
  if ((role === 'storage_manager' || role === 'workerA' || role === 'workerB') && resolvedDept !== 'stationary' && (
    resolvedDept === 'other' || 
    resolvedDept === 'storage' || 
    ticket.status === 'purchasing' || 
    ticket.status === 'issued' || 
    Number(ticket.purchaseCost) > 0 ||
    ticket.handledAction === 'purchased' ||
    ticket.handledAction === 'issued'
  )) {
    return true;
  }
  if (role === 'facilities_manager' && (
    ['carpentry', 'event_prep', 'grounds', 'facilities', 'plumbing', 'electrical', 'cleaning', 'storage', 'other'].includes(resolvedDept) || 
    ticket.moveDetails !== null
  )) {
    return true;
  }
  if ((role === 'security_head' || role === 'security') && ['security', 'other'].includes(resolvedDept)) {
    return true;
  }
  if (role === 'finance' || role === 'accountant') {
    if (
      Number(ticket.purchaseCost) > 0 ||
      ticket.status === 'purchasing' ||
      ticket.handledAction === 'purchased' ||
      resolvedDept === 'storage' ||
      resolvedDept === 'stationary' ||
      resolvedDept === 'admin'
    ) {
      return true;
    }
  }

  // 5. Teachers, Parents, and Guests:
  // Strictly restricted to tickets they authored or are assigned to (checked above).
  return false;
}

/**
 * Filters tickets based on whether the user is authorized/related to view them.
 * Active tickets (pending, in_progress, purchasing, etc.) are strictly hidden
 * if the user is not related to them.
 */
export function filterVisibleTickets(tickets, currentUser, role, createdTicketIds = []) {
  if (!Array.isArray(tickets)) return [];

  // Directors and Read-Only Observers see all tickets
  if (role === 'director' || role === 'admin' || role === 'observer') {
    return tickets;
  }

  return tickets.filter(ticket => {
    const isRelated = isUserRelatedToTicket(ticket, currentUser, role, createdTicketIds);
    if (isRelated) return true;

    // If not related, active tickets are strictly hidden!
    const isActive = ticket.status !== 'completed' && 
                     ticket.status !== 'delivered' && 
                     ticket.status !== 'cancelled' && 
                     ticket.status !== 'rejected' &&
                     ticket.status !== 'declined';

    if (isActive) {
      return false;
    }

    // Unrelated guests/parents cannot see any tickets other than their own
    if (role === 'guest' || role === 'parent') {
      return false;
    }

    // For staff roles (e.g. teacher browsing), allow seeing completed tickets as historical archive
    return false;
  });
}
