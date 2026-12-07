import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { translations } from './translations';
import { mockInventory, mockUsers } from './mockData';
import {
  checkDbHealth,
  setApiAuthToken,
  getApiAuthToken,
  fetchTicketsFromDb,
  createTicketInDb,
  updateTicketInDb,
  deleteTicketFromDb,
  bulkDeleteTicketsFromDb,
  bulkSyncTicketsToDb,
  fetchInventoryFromDb,
  createInventoryItemInDb,
  updateInventoryQtyInDb,
  addPhotoToInventoryItemInDb,
  fetchUsersFromDb,
  updateUserProfileInDb,
  createUserInDb,
  updateUserRoleInDb,
  resetUserPasswordInDb,
  deleteUserFromDb,
  fetchNotificationsFromDb,
  createNotificationInDb,
  markNotificationReadInDb,
  markAllNotificationsReadInDb,
  clearNotificationsInDb,
  resetDatabaseInDb,
  loginUserApi,
  registerUserApi,
  fetchAuthMeApi,
  changePasswordApi,
  logoutUserApi,
  markTicketReturnedByTeacherInDb,
  confirmTicketReturnInDb,
  declineTicketInDb,
  fetchRolesApi,
  saveRolesApi,
  fetchCategoriesApi,
  saveCategoriesApi
} from './api';
import {
  translateText,
  translateTicket,
  detectLanguage,
  TRANSLATOR_LANGUAGES
} from './services/translator';
import {
  playNotificationSound,
  getNotificationPermission,
  requestDeviceNotificationPermission,
  sendDeviceNotification,
  sendTestDeviceNotification,
  subscribeToWebPush,
  unsubscribeFromWebPush,
  unlockAudioContext
} from './services/deviceNotifications';
import {
  DEFAULT_ROLES,
  getRoleDefinition,
  canRoleAccessStorage,
  canRoleManageStock,
  canRoleAccessDailyDigest,
  getRoleAllowedCategories,
  isCategoryAllowedForRole
} from './roleConfig';
import {
  STORAGE_CATEGORIES,
  mergeCategories,
  getCategoryMeta,
  getCategoryLabel
} from './storageCategories';
import { filterVisibleTickets, isUserRelatedToTicket } from './utils/ticketPermissions';
import { resolveDepartment, isReturnableSubcategory } from './departments';
import {
  safeGetItem,
  safeSetItem,
  safeRemoveItem,
  cleanupObsoleteStorage,
  sanitizeTicketsForStorage
} from './utils/storage';

const AppContext = createContext();

const OLD_MOCK_IDS = new Set([
  'TCK-1001', 'TCK-1002', 'TCK-1003', 'TCK-1004', 'TCK-1005',
  'TCK-1006', 'TCK-1007', 'TCK-1008', 'TCK-1009', 'TCK-1010',
  'TCK-1011', 'TCK-1012', 'TCK-1013', 'TCK-1014'
]);

export const AppProvider = ({ children }) => {
  // Purge obsolete and legacy caches on startup to protect browser quota
  useEffect(() => {
    cleanupObsoleteStorage();
  }, []);

  // Theme state ('dark' | 'light') - Defaults to light theme for a clean, accessible school platform
  const [theme, setThemeState] = useState(() => {
    return safeGetItem('app_theme', 'light');
  });

  const setTheme = useCallback((newTheme) => {
    setThemeState(newTheme);
    safeSetItem('app_theme', newTheme);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', newTheme);
      document.body.setAttribute('data-theme', newTheme);
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState(prev => {
      const next = prev === 'light' ? 'dark' : 'light';
      safeSetItem('app_theme', next);
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-theme', next);
        document.body.setAttribute('data-theme', next);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', theme);
      document.body.setAttribute('data-theme', theme);
    }
  }, [theme]);

  // Track ticket IDs authored in this browser session
  const [myCreatedTicketIds, setMyCreatedTicketIds] = useState(() => {
    try {
      const saved = safeGetItem('app_my_created_ticket_ids');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    safeSetItem('app_my_created_ticket_ids', myCreatedTicketIds);
  }, [myCreatedTicketIds]);

  // Language state
  const [lang, setLang] = useState(() => safeGetItem('app_lang', 'en'));

  // Auto-translate state (Engineers have auto-translation active by default for English tickets)
  const [autoTranslateTickets, setAutoTranslateTicketsState] = useState(() => {
    const saved = safeGetItem('app_auto_translate_tickets', null);
    if (saved !== null) return saved === 'true';
    return true; // Default ON to immediately help engineers
  });

  const setAutoTranslateTickets = useCallback((val) => {
    setAutoTranslateTicketsState(prev => {
      const next = typeof val === 'function' ? val(prev) : val;
      safeSetItem('app_auto_translate_tickets', String(next));
      return next;
    });
  }, []);

  // Translator target language (default 'ru' for engineers, can be toggled to 'kk' or 'en')
  const [translatorTargetLang, setTranslatorTargetLangState] = useState(() => {
    return safeGetItem('app_translator_target_lang', null) || (lang === 'kk' ? 'kk' : 'ru');
  });

  const setTranslatorTargetLang = useCallback((val) => {
    setTranslatorTargetLangState(val);
    safeSetItem('app_translator_target_lang', val);
  }, []);

  // Role state with legacy mapping and guest/parent unregistered defaults
  const [role, setRoleState] = useState(() => {
    const isAuth = safeGetItem('app_auth', 'false') === 'true';
    if (isAuth) {
      const saved = safeGetItem('app_role', null);
      if (saved === 'workerA') return 'storage_manager';
      if (saved === 'admin') return 'director';
      return saved || 'teacher';
    }
    const unreg = safeGetItem('app_unregistered_role', null);
    return unreg === 'parent' ? 'parent' : 'guest';
  });

  const setRole = useCallback((newRole) => {
    setRoleState(newRole);
    const isAuth = safeGetItem('app_auth', 'false') === 'true';
    if (!isAuth) {
      safeSetItem('app_unregistered_role', newRole);
    } else {
      safeSetItem('app_role', newRole);
    }
  }, []);

  // Authentication session state
  const [authToken, setAuthToken] = useState(() => {
    const initial = safeGetItem('app_auth_token', '');
    if (initial) setApiAuthToken(initial);
    return initial;
  });
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return safeGetItem('app_auth', 'false') === 'true';
  });

  // Active authenticated user object
  const [activeUser, setActiveUser] = useState(() => {
    const saved = safeGetItem('app_active_user', null);
    if (saved) {
      try { return JSON.parse(saved); } catch {}
    }
    return null;
  });

  // Full list of all registered staff users
  const [usersList, setUsersList] = useState([]);

  // Roles & Tasks Matrix Configuration (Director controls roles, tasks, and category access)
  const [rolesConfig, setRolesConfig] = useState(() => {
    const saved = safeGetItem('app_roles_config_v1', null);
    if (saved) {
      try {
        return { ...DEFAULT_ROLES, ...JSON.parse(saved) };
      } catch {}
    }
    return DEFAULT_ROLES;
  });

  // Storage Categories Configuration (Director controls categories, returnable policy, shelf locations)
  const [customCategories, setCustomCategories] = useState(() => {
    const saved = safeGetItem('app_storage_categories_v1', null);
    if (saved) {
      try {
        return mergeCategories(JSON.parse(saved));
      } catch {}
    }
    return STORAGE_CATEGORIES;
  });

  // Native Device Push Notifications state & tracking
  const [devicePermission, setDevicePermission] = useState(() => getNotificationPermission());
  const [webPushSubscribed, setWebPushSubscribed] = useState(false);
  const seenNotifIdsRef = React.useRef(new Set());
  const isInitialNotifLoadRef = React.useRef(true);

  // Register service worker on mount for native background push & click actions
  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const swPath = `${import.meta.env.BASE_URL || '/'}sw.js`;
      navigator.serviceWorker.register(swPath).catch(() => {});
    }
  }, []);

  // Inventory state (Goods storage)
  const [inventory, setInventory] = useState(() => {
    const saved = safeGetItem('app_inventory_v3', null);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return mockInventory;
      }
    }
    return mockInventory;
  });

  // Tickets state
  const [tickets, setTickets] = useState(() => {
    const saved = safeGetItem('app_tickets_v3', null) || safeGetItem('app_tickets_v2', null);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter(t => !OLD_MOCK_IDS.has(t.id));
        }
      } catch {
        return [];
      }
    }
    return [];
  });

  // Users state
  const [users, setUsers] = useState(() => {
    const saved = safeGetItem('app_users_v3', null);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const cleanUsers = { ...mockUsers };
        for (const k of Object.keys(parsed)) {
          if (cleanUsers[k]) {
            cleanUsers[k] = {
              ...cleanUsers[k],
              name: (parsed[k]?.name === 'Aigul Nurlan' || parsed[k]?.name === 'Dias Saparov' || parsed[k]?.name === 'Gulnara Akhmetova' || parsed[k]?.name === 'Kairat Smagulov' || parsed[k]?.name === 'Nurassyl (Facilities Manager)' || parsed[k]?.name === 'Erlan Kozhakhmetov' || parsed[k]?.name === 'Bauyrzhan Akhmetov')
                ? cleanUsers[k].name
                : (parsed[k]?.name || cleanUsers[k].name),
              phone: parsed[k]?.phone?.includes('777') ? '' : (parsed[k]?.phone || ''),
              avatar: parsed[k]?.avatar?.includes('unsplash') ? '' : (parsed[k]?.avatar || '')
            };
          }
        }
        return cleanUsers;
      } catch {
        return mockUsers;
      }
    }
    return mockUsers;
  });

  // Notifications state
  const [notifications, setNotifications] = useState(() => {
    const saved = safeGetItem('app_notifications_v3', null);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return [];
      }
    }
    return [];
  });

  // Database Connection Status: 'connected' | 'syncing' | 'offline'
  const [dbStatus, setDbStatus] = useState('syncing');

  // Persistence to localStorage for instant startup and offline resilience (with quota protection)
  useEffect(() => {
    safeSetItem('app_notifications_v3', notifications);
  }, [notifications]);

  useEffect(() => {
    safeSetItem('app_lang', lang);
  }, [lang]);

  useEffect(() => {
    safeSetItem('app_role', role);
  }, [role]);

  useEffect(() => {
    safeSetItem('app_auth', isAuthenticated ? 'true' : 'false');
  }, [isAuthenticated]);

  useEffect(() => {
    if (authToken) {
      safeSetItem('app_auth_token', authToken);
    } else {
      safeRemoveItem('app_auth_token');
    }
  }, [authToken]);

  useEffect(() => {
    if (activeUser) {
      safeSetItem('app_active_user', activeUser);
    } else {
      safeRemoveItem('app_active_user');
    }
  }, [activeUser]);

  useEffect(() => {
    safeSetItem('app_inventory_v3', inventory);
  }, [inventory]);

  useEffect(() => {
    safeSetItem('app_tickets_v3', sanitizeTicketsForStorage(tickets));
  }, [tickets]);

  useEffect(() => {
    safeSetItem('app_users_v3', users);
  }, [users]);

  // Keep fresh references for background DB synchronization without re-triggering effects
  const activeUserRef = React.useRef(activeUser);
  activeUserRef.current = activeUser;
  const roleRef = React.useRef(role);
  roleRef.current = role;
  const ticketsRef = React.useRef(tickets);
  ticketsRef.current = tickets;
  const myCreatedTicketIdsRef = React.useRef(myCreatedTicketIds);
  myCreatedTicketIdsRef.current = myCreatedTicketIds;
  const usersRef = React.useRef(users);
  usersRef.current = users;
  const deletedTicketIdsRef = React.useRef(new Set());
  const recentTicketMutationsRef = React.useRef(new Map());
  const syncInFlightRef = React.useRef(false);
  const lastConfigSyncRef = React.useRef(0);
  const lastFocusSyncRef = React.useRef(0);

  const recordLocalTicketMutation = (ticketId, fields) => {
    if (!ticketId || !fields) return;
    const prevEntry = recentTicketMutationsRef.current.get(ticketId);
    recentTicketMutationsRef.current.set(ticketId, {
      fields: { ...(prevEntry?.fields || {}), ...fields },
      timestamp: Date.now()
    });
  };

  // Synchronize state with SQLite database (authenticated endpoints called only with active session token)
  const syncWithDb = useCallback(async () => {
    if (syncInFlightRef.current) return;
    syncInFlightRef.current = true;
    try {
      setDbStatus(prev => prev === 'connected' ? 'connected' : 'syncing');

      const token = getApiAuthToken() || safeGetItem('app_auth_token', '');
      if (!token) {
        try {
          await checkDbHealth();
          setDbStatus('connected');
        } catch {
          setDbStatus('offline');
        }
        return;
      }

      // Refetch static config (roles & categories) on initial sync or every 60s to cut poll traffic
      const shouldSyncConfig = Date.now() - lastConfigSyncRef.current > 60000;

      // Fetch live entities concurrently for authenticated user
      const [ticketsResult, invResult, usersResult, notifsResult, rolesResult, catsResult] = await Promise.allSettled([
        fetchTicketsFromDb(),
        fetchInventoryFromDb(),
        fetchUsersFromDb(),
        fetchNotificationsFromDb(),
        shouldSyncConfig ? fetchRolesApi() : Promise.resolve(null),
        shouldSyncConfig ? fetchCategoriesApi() : Promise.resolve(null)
      ]);
      if (shouldSyncConfig && (rolesResult.status === 'fulfilled' || catsResult.status === 'fulfilled')) {
        lastConfigSyncRef.current = Date.now();
      }

      let reachedServer = false;

      // 1. Process Tickets from DB
      let freshTickets = ticketsRef.current || [];
      if (ticketsResult.status === 'fulfilled' && Array.isArray(ticketsResult.value)) {
        reachedServer = true;
        const deletedSet = deletedTicketIdsRef.current;
        const nowMs = Date.now();
        const recentMap = recentTicketMutationsRef.current;

        // Clean up expired mutation locks (> 10 seconds old)
        for (const [mId, mVal] of recentMap.entries()) {
          if (nowMs - mVal.timestamp > 10000) {
            recentMap.delete(mId);
          }
        }

        const dbTickets = ticketsResult.value
          .filter(t => !OLD_MOCK_IDS.has(t.id) && !deletedSet.has(t.id))
          .map(t => {
            const recent = recentMap.get(t.id);
            if (recent && nowMs - recent.timestamp <= 10000) {
              return { ...t, ...recent.fields };
            }
            return t;
          });
        freshTickets = dbTickets;
        ticketsRef.current = dbTickets;

        // If DB is empty but local storage has user tickets, migrate them to DB (excluding intentionally deleted tickets)
        setTickets(currentLocalTickets => {
          const validLocal = currentLocalTickets.filter(t => !deletedSet.has(t.id));
          if (dbTickets.length === 0 && validLocal.length > 0 && deletedSet.size === 0) {
            bulkSyncTicketsToDb(validLocal).catch(() => {});
            return validLocal;
          }
          return dbTickets;
        });
      }

      // 2. Process Goods Inventory from DB
      if (invResult.status === 'fulfilled' && Array.isArray(invResult.value) && invResult.value.length > 0) {
        reachedServer = true;
        setInventory(invResult.value);
      }

      // 3. Process Users from DB
      if (usersResult.status === 'fulfilled' && usersResult.value) {
        reachedServer = true;
        if (Array.isArray(usersResult.value.list)) {
          setUsersList(usersResult.value.list);
        }
        if (usersResult.value.map) {
          setUsers(usersResult.value.map);
        }
        // Keep active logged-in user synchronized if role/details were updated in DB
        setActiveUser(currentAct => {
          if (!currentAct) return currentAct;
          const fresh = (usersResult.value.list || []).find(u => u.id === currentAct.id || u.email === currentAct.email || u.roleKey === currentAct.roleKey);
          if (fresh && (fresh.role !== currentAct.role || fresh.name !== currentAct.name || fresh.department !== currentAct.department)) {
            setRole(fresh.role || fresh.roleKey);
            safeSetItem('app_active_user', fresh);
            return fresh;
          }
          return currentAct;
        });
      }

      // 4. Process Notifications from DB
      if (notifsResult.status === 'fulfilled' && Array.isArray(notifsResult.value)) {
        reachedServer = true;
        const deletedSet = deletedTicketIdsRef.current;
        const incomingNotifs = notifsResult.value.filter(n => !n.ticketId || !deletedSet.has(n.ticketId));
        setNotifications(incomingNotifs);

        if (isInitialNotifLoadRef.current) {
          for (const n of incomingNotifs) {
            seenNotifIdsRef.current.add(n.id);
          }
          isInitialNotifLoadRef.current = false;
        } else {
          // Detect brand new notifications and trigger native device alert
          const curRole = roleRef.current;
          const curUser = activeUserRef.current;
          const curUsers = usersRef.current;
          const curTickets = freshTickets.length > 0 ? freshTickets : (ticketsRef.current || []);
          const curCreatedIds = myCreatedTicketIdsRef.current || [];

          const myName = (curUser?.name || curUsers[curRole]?.name || '').trim().toLowerCase();
          const myId = curUser?.id;
          const myEmail = (curUser?.email || '').trim().toLowerCase();

          for (const n of incomingNotifs) {
            if (!seenNotifIdsRef.current.has(n.id)) {
              seenNotifIdsRef.current.add(n.id);

              const recip = (n.recipientName || '').trim().toLowerCase();
              const notifTitle = (n.title || '').toLowerCase();
              const notifMsg = (n.message || '').toLowerCase();
              const isBroadCast = recip.includes('all') || recip.includes('staff') || recip.includes('everyone') || recip === '';

              let isForMe = false;

              // Leadership and Read-Only Observers receive all campus operational alerts
              if (curRole === 'director' || curRole === 'admin' || curRole === 'observer') {
                isForMe = true;
              } else if (n.ticketId) {
                // If this is a ticket the current user created
                if (Array.isArray(curCreatedIds) && curCreatedIds.includes(n.ticketId)) {
                  isForMe = true;
                } else {
                  const relatedTicket = (curTickets || []).find(t => t.id === n.ticketId);
                  if (relatedTicket) {
                    const tTeacher = (relatedTicket.teacherName || '').trim().toLowerCase();
                    const tEmail = (relatedTicket.teacherEmail || '').trim().toLowerCase();
                    const tWorker = (relatedTicket.assignedWorker || '').trim().toLowerCase();
                    const deptId = resolveDepartment(relatedTicket.department)?.id || relatedTicket.department;
                    const catId = (relatedTicket.category || '').toLowerCase();

                    // Creator check
                    if ((myId && relatedTicket.createdById === myId) || (myEmail && tEmail === myEmail) || (myName && (tTeacher === myName || tTeacher.includes(myName) || myName.includes(tTeacher)))) {
                      isForMe = true;
                    }
                    // Assigned worker check
                    else if (myName && tWorker && (tWorker === myName || tWorker.includes(myName) || myName.includes(tWorker))) {
                      isForMe = true;
                    }
                    // Department specialist checks
                    else if (curRole === 'cleaning' && deptId === 'cleaning') {
                      isForMe = true;
                    } else if (curRole === 'it_support' && (deptId === 'it_helpdesk' || deptId === 'it')) {
                      isForMe = true;
                    } else if (curRole === 'engineer' && ['plumbing', 'electrical', 'engineering', 'facilities', 'carpentry'].includes(deptId)) {
                      isForMe = true;
                    } else if (curRole === 'facilities_manager' && ['carpentry', 'event_prep', 'grounds', 'facilities', 'cleaning', 'plumbing', 'electrical'].includes(deptId)) {
                      isForMe = true;
                    } else if (curRole === 'stationary_manager' && (deptId === 'stationary' || ['stationary', 'stationary_loan'].includes(catId))) {
                      isForMe = true;
                    } else if ((curRole === 'storage_manager' || curRole === 'workerA' || curRole === 'workerB') && deptId !== 'stationary' && (['storage', 'other', 'furniture', 'marketing'].includes(deptId) || ['furniture', 'marketing'].includes(catId))) {
                      isForMe = true;
                    }
                  } else if (isBroadCast) {
                    // Related ticket not loaded yet but broadcast to all staff
                    if (curRole === 'storage_manager' || curRole === 'workerA' || curRole === 'facilities_manager') {
                      isForMe = true;
                    }
                  }
                }
              }

              // Fallback role/keyword matching if no ticketId or broadcast
              if (!isForMe) {
                if (curRole === 'it_support' && (recip.includes('it') || recip.includes('helpdesk') || notifTitle.includes('it ') || notifMsg.includes('laptop') || notifMsg.includes('wifi') || notifMsg.includes('projector'))) {
                  isForMe = true;
                } else if (curRole === 'cleaning' && (recip.includes('clean') || notifTitle.includes('clean') || notifMsg.includes('clean') || notifMsg.includes('trash') || notifMsg.includes('spill'))) {
                  isForMe = true;
                } else if (curRole === 'engineer' && (recip.includes('engineer') || recip.includes('maintenance') || notifMsg.includes('leak') || notifMsg.includes('pipe') || notifMsg.includes('socket') || notifMsg.includes('light'))) {
                  isForMe = true;
                } else if (curRole === 'stationary_manager' && (recip.includes('station') || recip.includes('канцеляр') || notifMsg.includes('paper') || notifMsg.includes('station') || notifMsg.includes('marker'))) {
                  isForMe = true;
                } else if ((curRole === 'storage_manager' || curRole === 'workerA' || curRole === 'workerB') && (recip.includes('storage') || recip.includes('warehouse') || isBroadCast)) {
                  isForMe = true;
                } else if (curRole === 'facilities_manager' && (recip.includes('facilities') || isBroadCast)) {
                  isForMe = true;
                } else if (recip && myName) {
                  if (recip === myName || recip.includes(myName) || myName.includes(recip)) {
                    isForMe = true;
                  }
                }
              }

              if (isForMe && !n.read) {
                sendDeviceNotification({
                  title: n.title || 'EduOps Request Update',
                  message: n.message || '',
                  ticketId: n.ticketId,
                  tag: n.id
                });
              }
            }
          }
        }
      }

      // 5. Process Roles Configuration from DB (Director permissions matrix)
      if (rolesResult.status === 'fulfilled' && rolesResult.value?.roles) {
        reachedServer = true;
        const merged = { ...DEFAULT_ROLES, ...rolesResult.value.roles };
        setRolesConfig(merged);
        safeSetItem('app_roles_config_v1', merged);
      }

      // 6. Process Storage Categories from DB
      if (catsResult.status === 'fulfilled' && Array.isArray(catsResult.value?.categories)) {
        reachedServer = true;
        const merged = mergeCategories(catsResult.value.categories);
        setCustomCategories(merged);
        safeSetItem('app_storage_categories_v1', merged);
      }

      if (reachedServer) {
        setDbStatus('connected');
      } else {
        const allResults = [ticketsResult, invResult, usersResult, notifsResult, rolesResult, catsResult];
        const sawRateLimit = allResults.some(r => r.status === 'rejected' && r.reason?.status === 429);
        const sawUnauthorized = allResults.some(
          r => r.status === 'rejected' && (
            r.reason?.status === 401 ||
            String(r.reason?.message || '').toLowerCase().includes('authentication required')
          )
        );
        if (sawRateLimit) {
          setDbStatus('connected');
        } else {
          // Verify whether the DB server itself is reachable before claiming Offline
          try {
            await checkDbHealth();
            setDbStatus('connected');
            if (sawUnauthorized) {
              setApiAuthToken('');
              setAuthToken('');
              setActiveUser(null);
              safeRemoveItem('app_auth_token');
              safeRemoveItem('app_active_user');
              safeSetItem('app_auth', 'false');
              setIsAuthenticated(false);
            }
          } catch {
            setDbStatus('offline');
          }
        }
      }
    } catch {
      setDbStatus('offline');
    } finally {
      syncInFlightRef.current = false;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await unsubscribeFromWebPush();
    } catch {
      // ignore push unsubscribe errors
    }
    try {
      await logoutUserApi();
    } catch {
      // ignore offline logout errors
    }
    setWebPushSubscribed(false);
    setApiAuthToken('');
    setAuthToken('');
    setActiveUser(null);
    setTickets([]);
    setUsersList([]);
    setNotifications([]);
    safeRemoveItem('app_my_created_ticket_ids');
    safeRemoveItem('app_auth_token');
    safeRemoveItem('app_active_user');
    safeRemoveItem('app_tickets_v3');
    safeRemoveItem('app_tickets_v2');
    safeRemoveItem('app_inventory_v3');
    safeRemoveItem('app_users_v3');
    safeRemoveItem('app_notifications_v3');
    safeSetItem('app_auth', 'false');
    setIsAuthenticated(false);
    const fallbackRole = safeGetItem('app_unregistered_role') === 'parent' ? 'parent' : 'guest';
    setRoleState(fallbackRole);
  }, []);

  // Validate active auth token with database on initial mount
  useEffect(() => {
    const token = safeGetItem('app_auth_token', '');
    if (token) {
      fetchAuthMeApi()
        .then(res => {
          if (res && res.user) {
            setActiveUser(res.user);
            setRole(res.user.role || res.user.roleKey);
            setIsAuthenticated(true);
          }
        })
        .catch(err => {
          const msg = (err?.message || '').toLowerCase();
          if (msg.includes('unauthorized') || msg.includes('authentication required') || msg.includes('401')) {
            logout();
          }
        });
    }
  }, [logout]);

  // Periodic DB synchronization & sync on window focus/tab switch
  useEffect(() => {
    syncWithDb();

    // Poll every 10 seconds while tab is visible (pause polling when hidden to save server & NAT bandwidth)
    const interval = setInterval(() => {
      if (!document.hidden) {
        syncWithDb();
      }
    }, 10000);

    const onActive = () => {
      if (!document.hidden && Date.now() - lastFocusSyncRef.current > 2000) {
        lastFocusSyncRef.current = Date.now();
        syncWithDb();
      }
    };

    window.addEventListener('focus', onActive);
    document.addEventListener('visibilitychange', onActive);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onActive);
      document.removeEventListener('visibilitychange', onActive);
    };
  }, [syncWithDb]);

  // Notifications helper
  const addNotification = (recipientName, ticketId, title, message, status) => {
    if (!recipientName) return;
    const newNotif = {
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      recipientName,
      ticketId,
      title,
      message,
      status: status || 'info',
      read: false,
      createdAt: new Date().toISOString()
    };
    setNotifications(prev => [newNotif, ...prev]);
    seenNotifIdsRef.current.add(newNotif.id);

    // Send native device push notification + sound chime only if current client is the intended recipient
    const myName = (activeUser?.name || users[role]?.name || '').trim().toLowerCase();
    const recip = (recipientName || '').trim().toLowerCase();
    const notifTitle = (title || '').toLowerCase();
    const notifMsg = (message || '').toLowerCase();
    const isBroadCast = recip.includes('all') || recip.includes('staff') || recip.includes('everyone') || recip === '';
    const isMyTicket = ticketId && Array.isArray(myCreatedTicketIds) && myCreatedTicketIds.includes(ticketId);

    const isDirectedToMe = (role === 'director' || role === 'admin' || role === 'observer') ||
      isMyTicket ||
      (myName && (recip === myName || recip.includes(myName) || myName.includes(recip))) ||
      (role === 'it_support' && (recip.includes('it') || recip.includes('helpdesk') || notifTitle.includes('it') || notifMsg.includes('wifi') || notifMsg.includes('laptop'))) ||
      (role === 'cleaning' && (recip.includes('clean') || notifTitle.includes('clean') || notifMsg.includes('clean'))) ||
      (role === 'engineer' && (recip.includes('engineer') || recip.includes('maintenance') || notifMsg.includes('leak') || notifMsg.includes('pipe') || notifMsg.includes('electric') || notifMsg.includes('carpentr') || notifMsg.includes('furnitur'))) ||
      (role === 'stationary_manager' && (recip.includes('station') || recip.includes('канцеляр') || notifMsg.includes('paper') || notifMsg.includes('marker'))) ||
      ((role === 'storage_manager' || role === 'workerA' || role === 'workerB') && (recip.includes('storage') || recip.includes('warehouse') || isBroadCast)) ||
      (role === 'facilities_manager' && (recip.includes('facilities') || isBroadCast));

    if (isDirectedToMe) {
      sendDeviceNotification({
        title,
        message,
        ticketId,
        tag: newNotif.id
      });
    }

    // Save to DB in background
    createNotificationInDb(newNotif).catch(() => {});
  };

  // Keep background Web Push subscription registered whenever user is authenticated & permission is granted
  useEffect(() => {
    if (!isAuthenticated || !activeUser?.id || devicePermission !== 'granted') {
      return;
    }
    let cancelled = false;
    subscribeToWebPush()
      .then((res) => {
        if (!cancelled) {
          setWebPushSubscribed(Boolean(res?.subscribed));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, activeUser?.id, devicePermission]);

  const enableDeviceNotifications = async () => {
    unlockAudioContext();
    const perm = await requestDeviceNotificationPermission();
    setDevicePermission(perm);
    if (perm === 'granted') {
      const subRes = await subscribeToWebPush();
      setWebPushSubscribed(Boolean(subRes?.subscribed));
      await sendDeviceNotification({
        title: '🔔 Push Notifications Active',
        message: subRes?.subscribed
          ? 'Background push alerts enabled — you will be notified even when this tab is closed!'
          : 'Instant sound, vibration and popups enabled on this device!'
      });
    }
    return perm;
  };

  const disableDeviceNotifications = async () => {
    await unsubscribeFromWebPush();
    setWebPushSubscribed(false);
  };

  const markNotificationAsRead = (id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    markNotificationReadInDb(id).catch(() => {});
  };

  const markAllNotificationsAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    markAllNotificationsReadInDb().catch(() => {});
  };

  const clearNotifications = () => {
    setNotifications([]);
    clearNotificationsInDb().catch(() => {});
  };

  const login = async (credentials, optionalPassword) => {
    let identifier = '';
    let password = '';

    if (typeof credentials === 'object' && credentials !== null) {
      identifier = credentials.identifier || credentials.email || credentials.roleKey || '';
      password = credentials.password || '';
    } else if (typeof credentials === 'string') {
      identifier = credentials;
      password = optionalPassword || '';
    }

    const res = await loginUserApi({ identifier, password });
    if (res && res.token && res.user) {
      setApiAuthToken(res.token);
      setAuthToken(res.token);
      safeSetItem('app_auth_token', res.token);
      setActiveUser(res.user);
      safeSetItem('app_active_user', res.user);
      setRole(res.user.role || res.user.roleKey);
      setUsers(prev => ({
        ...prev,
        [res.user.roleKey || res.user.id]: {
          ...(prev[res.user.roleKey || res.user.id] || {}),
          ...res.user
        }
      }));
      setIsAuthenticated(true);
      syncWithDb();
      return { success: true, user: res.user };
    }
    throw new Error(res?.error || 'Login failed');
  };

  const register = async (userData) => {
    const res = await registerUserApi(userData);
    if (res && res.token && res.user) {
      setApiAuthToken(res.token);
      setAuthToken(res.token);
      safeSetItem('app_auth_token', res.token);
      setActiveUser(res.user);
      safeSetItem('app_active_user', res.user);
      setRole(res.user.role || res.user.roleKey);
      setIsAuthenticated(true);
      syncWithDb();
      return { success: true, user: res.user, message: res.message };
    }
    throw new Error(res?.error || 'Registration failed');
  };

  const createUser = async (userData) => {
    const created = await createUserInDb(userData);
    await syncWithDb();
    return created;
  };

  const updateUserRole = async (userId, newRole) => {
    const updated = await updateUserRoleInDb(userId, newRole);
    await syncWithDb();
    return updated;
  };

  const resetUserPassword = async (userId, newPassword) => {
    const res = await resetUserPasswordInDb(userId, newPassword);
    return res;
  };

  const deleteUser = async (userId) => {
    const res = await deleteUserFromDb(userId);
    setUsersList(prev => prev.filter(u => u.id !== userId && u.roleKey !== userId));
    setUsers(prev => {
      const next = { ...prev };
      for (const k of Object.keys(next)) {
        if (k === userId || next[k]?.id === userId || next[k]?.roleKey === userId) {
          delete next[k];
        }
      }
      return next;
    });
    await syncWithDb();
    return res;
  };

  const changePassword = async (currentPassword, newPassword) => {
    const targetKey = activeUser?.id || activeUser?.roleKey || role;
    const res = await changePasswordApi({
      currentPassword,
      newPassword,
      roleKey: targetKey
    });
    return res;
  };

  const t = translations[lang] || translations.en;
  
  // Resolve current active user profile
  const currentUser = React.useMemo(() => {
    if (isAuthenticated) {
      return activeUser || users[role] || (role === 'workerA' ? users.storage_manager : (role === 'admin' ? users.director : (users[role] || users.teacher)));
    }
    const isParent = role === 'parent';
    return {
      id: isParent ? 'parent-session' : 'guest-session',
      name: isParent 
        ? (lang === 'ru' ? 'Родитель' : lang === 'kk' ? 'Ата-ана' : 'Parent')
        : (lang === 'ru' ? 'Гость' : lang === 'kk' ? 'Қонақ' : 'Guest'),
      role: role,
      department: isParent 
        ? (lang === 'ru' ? 'Родительский комитет' : lang === 'kk' ? 'Ата-аналар қауымдастығы' : 'Parent / Family')
        : (lang === 'ru' ? 'Посетитель' : lang === 'kk' ? 'Келуші' : 'Campus Visitor'),
      email: '',
      phone: '',
      avatar: '',
      isUnregistered: true,
      isGuest: !isParent,
      isParent: isParent
    };
  }, [isAuthenticated, activeUser, users, role, lang]);

  const updateUserProfile = (updatedProfileData) => {
    if (currentUser?.id) {
      const merged = { ...currentUser, ...updatedProfileData };
      setActiveUser(merged);
      safeSetItem('app_active_user', merged);
      updateUserProfileInDb(currentUser.id, updatedProfileData).catch(() => {});
    }
    setUsers(prev => ({
      ...prev,
      [role]: {
        ...(prev[role] || {}),
        ...updatedProfileData
      }
    }));
  };

  // Reset demo tickets & temporary inventory state without wiping registered users
  const resetDemoData = async () => {
    try {
      await resetDatabaseInDb();
    } catch {
      // offline fallback
    }
    setInventory(mockInventory);
    setTickets([]);
    setNotifications([]);
    safeRemoveItem('app_inventory_v3');
    safeRemoveItem('app_tickets_v3');
    safeRemoveItem('app_notifications_v3');
    // Ensure all real registered staff members are re-synchronized from database
    syncWithDb();
  };

  // Ticket Management
  const addTicket = (ticketData) => {
    const authorName = ticketData.senderName || currentUser.name || (role === 'parent' ? 'Parent' : (role === 'guest' ? 'Guest' : (t.roles[role] || 'Teacher')));
    const authorPhone = ticketData.senderPhone || currentUser.phone || '';

    const isReturnable = Boolean(
      ticketData.isReturnable ||
      ticketData.category === 'stationary_loan' ||
      isReturnableSubcategory(ticketData.subcategory || ticketData.itemTitle) ||
      (Array.isArray(inventory) && inventory.some(i => i.isReturnable && (
        i.name.toLowerCase() === (ticketData.itemTitle || '').toLowerCase() ||
        (ticketData.itemTitle || '').toLowerCase().includes(i.name.toLowerCase())
      )))
    );

    const newTicket = {
      id: `TCK-${Math.floor(1000 + Math.random() * 9000)}`,
      department: ticketData.department || 'other',
      itemTitle: ticketData.itemTitle,
      subcategory: ticketData.subcategory || '',
      category: ticketData.category || (isReturnable ? 'stationary_loan' : (ticketData.department === 'stationary' ? 'stationary' : 'other')),
      quantity: Number(ticketData.quantity) || 1,
      unit: ticketData.unit || 'pcs',
      urgency: ticketData.urgency || 'medium',
      roomNumber: ticketData.roomNumber,
      moveDetails: ticketData.moveDetails || null,
      description: ticketData.description || '',
      photos: ticketData.photos || [],
      completionPhotos: [],
      isReturnable,
      returnStatus: isReturnable ? 'pending_issue' : 'none',
      borrowedAt: null,
      returnedAt: null,
      returnConfirmedAt: null,
      returnConfirmedBy: null,
      teacherName: ticketData.teacherName || authorName,
      teacherPhone: ticketData.teacherPhone || authorPhone,
      teacherEmail: ticketData.teacherEmail || activeUser?.email || currentUser?.email || '',
      createdById: ticketData.createdById !== undefined ? ticketData.createdById : (activeUser?.id || null),
      createdByRole: ticketData.createdByRole || role,
      status: ticketData.status || 'pending',
      assignedWorker: ticketData.assignedWorker !== undefined ? ticketData.assignedWorker : null,
      assignedRole: ticketData.assignedRole !== undefined ? ticketData.assignedRole : null,
      handledAction: ticketData.handledAction !== undefined ? ticketData.handledAction : null,
      notes: ticketData.notes || '',
      createdAt: ticketData.createdAt || new Date().toISOString(),
      updatedAt: ticketData.updatedAt || new Date().toISOString(),
      completedAt: ticketData.completedAt || (['completed', 'delivered', 'issued'].includes(ticketData.status) ? (ticketData.updatedAt || new Date().toISOString()) : null)
    };

    setTickets(prev => [newTicket, ...prev]);
    setMyCreatedTicketIds(prev => prev.includes(newTicket.id) ? prev : [newTicket.id, ...prev]);

    // Automatically trigger notification for staff and directors
    const targetDept = newTicket.department === 'it' || newTicket.department === 'it_helpdesk' ? 'IT Specialist'
      : newTicket.department === 'cleaning' ? 'Cleaning Staff'
      : newTicket.department === 'facilities' || newTicket.department === 'carpentry' ? 'Facilities Manager'
      : newTicket.department === 'stationary' ? 'Stationery Manager'
      : newTicket.department === 'storage' ? 'Storage Manager'
      : newTicket.department === 'engineering' || newTicket.department === 'electrical' || newTicket.department === 'plumbing' ? 'Maintenance Engineer'
      : 'All';

    addNotification(
      targetDept,
      newTicket.id,
      `New Request: ${newTicket.itemTitle}`,
      `${newTicket.teacherName} requested "${newTicket.itemTitle}" (${newTicket.roomNumber || 'General'})`,
      'pending'
    );

    // Persist ticket in DB
    createTicketInDb(newTicket).catch(() => {});

    return newTicket;
  };

  // Generic status updater
  const updateTicket = (ticketId, updates) => {
    const updatedAt = new Date().toISOString();
    const existing = (ticketsRef.current || tickets || []).find(t => t.id === ticketId);
    const isFinished = updates?.status && ['completed', 'delivered', 'issued'].includes(updates.status);
    const completionExtra = isFinished ? { completedAt: updates.completedAt || existing?.completedAt || updatedAt } : {};
    const payload = { ...updates, ...completionExtra, updatedAt };

    recordLocalTicketMutation(ticketId, payload);
    ticketsRef.current = (ticketsRef.current || []).map(t => t.id === ticketId ? { ...t, ...payload } : t);
    setTickets(prev => prev.map(ticket => ticket.id === ticketId ? { ...ticket, ...payload } : ticket));

    // Persist in DB immediately
    updateTicketInDb(ticketId, payload).catch(() => {});

    // If status changed, notify teacher and director
    if (updates && updates.status && existing) {
      addNotification(
        existing.teacherName || 'All',
        ticketId,
        `Request Status: ${updates.status.toUpperCase()}`,
        `Ticket "${existing.itemTitle}" has been updated to ${updates.status}.`,
        updates.status
      );
    }
  };

  // Silently delete a single ticket and its associated notifications without triggering any alerts
  const deleteTicketSilently = (ticketId) => {
    if (!ticketId) return;
    deletedTicketIdsRef.current.add(ticketId);
    ticketsRef.current = (ticketsRef.current || []).filter(t => t.id !== ticketId);
    setTickets(prev => prev.filter(t => t.id !== ticketId));
    setMyCreatedTicketIds(prev => prev.filter(id => id !== ticketId));
    setNotifications(prev => prev.filter(n => n.ticketId !== ticketId));
    deleteTicketFromDb(ticketId).catch(() => {});
  };

  // Silently delete multiple tickets at once without triggering any alerts
  const bulkDeleteTicketsSilently = (ticketIds = []) => {
    if (!Array.isArray(ticketIds) || ticketIds.length === 0) return;
    const idSet = new Set(ticketIds);
    ticketIds.forEach(id => deletedTicketIdsRef.current.add(id));
    ticketsRef.current = (ticketsRef.current || []).filter(t => !idSet.has(t.id));
    setTickets(prev => prev.filter(t => !idSet.has(t.id)));
    setMyCreatedTicketIds(prev => prev.filter(id => !idSet.has(id)));
    setNotifications(prev => prev.filter(n => !idSet.has(n.ticketId)));
    bulkDeleteTicketsFromDb(ticketIds).catch(() => {});
  };

  // Start working on ticket (used by IT, Cleaning, Facilities, Engineer)
  const startTicketWork = (ticketId, notes = '', customWorker = null) => {
    const existing = (ticketsRef.current || tickets || []).find(t => t.id === ticketId);
    const updatedAt = new Date().toISOString();
    const workerName = (customWorker && customWorker.trim()) || currentUser.name;
    const payload = {
      status: 'in_progress',
      handledAction: 'in_progress',
      assignedWorker: workerName,
      assignedRole: role,
      notes: notes || existing?.notes || 'Staff member started working on this request.',
      updatedAt
    };

    recordLocalTicketMutation(ticketId, payload);
    ticketsRef.current = (ticketsRef.current || []).map(t => t.id === ticketId ? { ...t, ...payload } : t);
    setTickets(prev => prev.map(ticket => ticket.id === ticketId ? { ...ticket, ...payload } : ticket));

    updateTicketInDb(ticketId, payload).catch(() => {});

    if (existing && existing.teacherName) {
      addNotification(
        existing.teacherName,
        existing.id,
        t.notifications?.ticketAssigned || 'Request In Progress',
        `${workerName} (${t.roles?.[role] || role}) started working on: "${existing.itemTitle}".`,
        'in_progress'
      );
    }
  };

  // Storage Manager: Issue item directly from stock
  const issueTicketFromStock = (ticketId, notes = '', andDeliver = false) => {
    const updatedAt = new Date().toISOString();
    const existing = (ticketsRef.current || tickets || []).find(t => t.id === ticketId);
    const isReturnable = existing ? Boolean(existing.isReturnable) : false;
    const finalStatus = (andDeliver && !isReturnable) ? 'completed' : 'issued';

    const payload = {
      status: finalStatus,
      handledAction: finalStatus,
      assignedWorker: currentUser.name,
      assignedRole: role === 'stationary_manager' ? 'stationary_manager' : 'storage_manager',
      isReturnable: isReturnable ? 1 : 0,
      returnStatus: isReturnable ? 'borrowed' : 'none',
      borrowedAt: isReturnable ? updatedAt : null,
      completedAt: updatedAt,
      notes: notes || (isReturnable ? 'Issued for temporary lesson use (must be returned).' : 'Issued directly from warehouse inventory stock.'),
      updatedAt
    };

    recordLocalTicketMutation(ticketId, payload);
    ticketsRef.current = (ticketsRef.current || []).map(t => t.id === ticketId ? { ...t, ...payload } : t);
    setTickets(prev => prev.map(ticket => ticket.id === ticketId ? { ...ticket, ...payload } : ticket));

    updateTicketInDb(ticketId, payload).catch(() => {});

    if (existing && existing.teacherName) {
      addNotification(
        existing.teacherName,
        existing.id,
        isReturnable ? (t.tickets?.status?.on_loan || 'Item Issued for Lesson') : (t.notifications?.ticketIssued || 'Item Issued'),
        isReturnable
          ? `Item "${existing.itemTitle}" issued for 1-2 lessons. Please return it to the warehouse when your lesson finishes.`
          : `Item "${existing.itemTitle}" has been prepared and issued from stock.`,
        finalStatus
      );
    }

    // Deduct stock quantity in inventory and in DB if matching item exists
    if (existing) {
      setInventory(prev => prev.map(item => {
        if ((item.name || '').toLowerCase() === (existing.itemTitle || '').toLowerCase()) {
          const newQty = Math.max(0, item.quantity - (existing.quantity || 1));
          updateInventoryQtyInDb(item.id, { quantity: newQty }).catch(() => {});
          return { ...item, quantity: newQty };
        }
        return item;
      }));
    }
  };

  // Teacher: Report item returned to warehouse
  const markTicketReturnedByTeacher = async (ticketId, notes = '') => {
    const updatedAt = new Date().toISOString();
    const existing = (ticketsRef.current || tickets || []).find(t => t.id === ticketId);
    const newNotes = notes
      ? (existing?.notes ? `${existing.notes} | Teacher: ${notes}` : `Teacher: ${notes}`)
      : (existing?.notes || '');
    const payload = {
      returnStatus: 'returned_by_teacher',
      returnedAt: updatedAt,
      notes: newNotes,
      updatedAt
    };

    recordLocalTicketMutation(ticketId, payload);
    ticketsRef.current = (ticketsRef.current || []).map(t => t.id === ticketId ? { ...t, ...payload } : t);
    setTickets(prev => prev.map(t => t.id === ticketId ? { ...t, ...payload } : t));

    try {
      await markTicketReturnedByTeacherInDb(ticketId, notes);
    } catch {
      updateTicketInDb(ticketId, payload).catch(() => {});
    }

    const returnRecipient = (existing?.department === 'stationary' || existing?.category === 'stationary' || existing?.category === 'stationary_loan')
      ? 'Stationery Manager'
      : 'Storage Manager';

    addNotification(
      returnRecipient,
      ticketId,
      'Equipment Return Awaiting Confirmation',
      `${existing?.teacherName || currentUser.name} has returned "${existing?.itemTitle || 'item'}". Please inspect and confirm receipt.`,
      'returned_by_teacher'
    );
  };

  // Storage Manager / Admin: Confirm item returned and restore warehouse stock
  const confirmTicketReturn = async (ticketId, notes = '') => {
    const updatedAt = new Date().toISOString();
    const existing = (ticketsRef.current || tickets || []).find(t => t.id === ticketId);
    const who = currentUser.name || 'Storage Manager';
    const newNotes = notes
      ? (existing?.notes ? `${existing.notes} | Return confirmed by ${who}: ${notes}` : `Return confirmed by ${who}: ${notes}`)
      : (existing?.notes ? `${existing.notes} | Return confirmed by ${who}.` : `Return confirmed by ${who} - item received back in warehouse.`);
    const payload = {
      returnStatus: 'returned',
      status: 'completed',
      completedAt: existing?.completedAt || updatedAt,
      returnConfirmedAt: updatedAt,
      returnConfirmedBy: who,
      notes: newNotes,
      updatedAt
    };

    recordLocalTicketMutation(ticketId, payload);
    ticketsRef.current = (ticketsRef.current || []).map(t => t.id === ticketId ? { ...t, ...payload } : t);
    setTickets(prev => prev.map(t => t.id === ticketId ? { ...t, ...payload } : t));

    // Restore stock in inventory state
    if (existing) {
      setInventory(prev => prev.map(item => {
        const iName = (item.name || '').toLowerCase();
        const tTitle = (existing.itemTitle || '').toLowerCase();
        if (iName === tTitle || iName.includes(tTitle) || tTitle.includes(iName)) {
          const restoredQty = (Number(item.quantity) || 0) + (Number(existing.quantity) || 1);
          updateInventoryQtyInDb(item.id, { quantity: restoredQty }).catch(() => {});
          return { ...item, quantity: restoredQty };
        }
        return item;
      }));
    }

    try {
      await confirmTicketReturnInDb(ticketId, { confirmedBy: who, notes });
    } catch {
      updateTicketInDb(ticketId, payload).catch(() => {});
    }

    if (existing && existing.teacherName) {
      addNotification(
        existing.teacherName,
        ticketId,
        'Return Confirmed by Storage Manager',
        `Return of "${existing.itemTitle}" has been inspected and confirmed in warehouse. Stock restored. Thank you!`,
        'completed'
      );
    }
  };

  // Decline ticket with required reason
  const declineTicket = async (ticketId, reason) => {
    if (!reason || !reason.trim()) {
      throw new Error('Decline reason is required');
    }
    const cleanReason = reason.trim();
    const updatedAt = new Date().toISOString();
    const who = currentUser?.name || 'Staff Specialist';
    const existing = (ticketsRef.current || tickets || []).find(t => t.id === ticketId);
    const newNotes = existing?.notes
      ? `${existing.notes} | Declined by ${who}: ${cleanReason}`
      : `Declined by ${who}: ${cleanReason}`;
    const payload = {
      status: 'rejected',
      declineReason: cleanReason,
      declinedBy: who,
      declinedAt: updatedAt,
      notes: newNotes,
      updatedAt
    };

    recordLocalTicketMutation(ticketId, payload);
    ticketsRef.current = (ticketsRef.current || []).map(t => t.id === ticketId ? { ...t, ...payload } : t);
    setTickets(prev => prev.map(t => t.id === ticketId ? { ...t, ...payload } : t));

    try {
      await declineTicketInDb(ticketId, { reason: cleanReason, declinedBy: who });
    } catch {
      updateTicketInDb(ticketId, payload).catch(() => {});
    }

    if (existing && existing.teacherName) {
      addNotification(
        existing.teacherName,
        ticketId,
        t.notifications?.ticketDeclined || 'Request Declined',
        `Request "${existing.itemTitle}" was declined by ${who}. Reason: ${cleanReason}`,
        'rejected'
      );
    }
  };

  // Storage Manager: Mark item to be purchased
  const markTicketToPurchase = (ticketId, purchaseCost, supplier, notes) => {
    const existing = (ticketsRef.current || tickets || []).find(t => t.id === ticketId);
    const updatedAt = new Date().toISOString();
    const payload = {
      status: 'purchasing',
      handledAction: 'purchased',
      assignedWorker: currentUser.name,
      assignedRole: role === 'stationary_manager' ? 'stationary_manager' : 'storage_manager',
      purchaseCost: Number(purchaseCost) || 0,
      supplier: supplier || 'Official Supplier / Vendor',
      notes: notes || 'Item not in stock. Storage manager initiated procurement order.',
      updatedAt
    };

    recordLocalTicketMutation(ticketId, payload);
    ticketsRef.current = (ticketsRef.current || []).map(t => t.id === ticketId ? { ...t, ...payload } : t);
    setTickets(prev => prev.map(ticket => ticket.id === ticketId ? { ...ticket, ...payload } : ticket));

    updateTicketInDb(ticketId, payload).catch(() => {});

    if (existing && existing.teacherName) {
      addNotification(
        existing.teacherName,
        existing.id,
        t.notifications?.ticketPurchasing || 'Procurement Initiated',
        `Item "${existing.itemTitle}" is not in stock. Order procurement placed with ${supplier || 'supplier'}.`,
        'purchasing'
      );
    }
  };

  // Complete ticket / Deliver / Resolve
  const completeTicketDelivery = (ticketId, notes = '', customWorker = null) => {
    const existing = (ticketsRef.current || tickets || []).find(t => t.id === ticketId);
    const updatedAt = new Date().toISOString();
    const workerName = (customWorker && customWorker.trim()) || existing?.assignedWorker || currentUser.name;
    const updatedFields = {
      status: 'completed',
      handledAction: 'completed',
      assignedWorker: workerName,
      assignedRole: existing?.assignedRole || role,
      completedAt: existing?.completedAt || updatedAt,
      notes: notes || existing?.notes || 'Job confirmed as completed and resolved.',
      updatedAt
    };

    recordLocalTicketMutation(ticketId, updatedFields);
    ticketsRef.current = (ticketsRef.current || []).map(t => t.id === ticketId ? { ...t, ...updatedFields } : t);
    setTickets(prev => prev.map(ticket => ticket.id === ticketId ? { ...ticket, ...updatedFields } : ticket));

    updateTicketInDb(ticketId, updatedFields).catch(() => {});

    if (existing && existing.teacherName) {
      addNotification(
        existing.teacherName,
        existing.id,
        t.notifications?.ticketResolved || 'Request Completed',
        `Request "${existing.itemTitle}" has been resolved & completed by ${workerName}.`,
        'completed'
      );
    }
  };

  // Add photos to an existing ticket
  const addPhotosToTicket = (ticketId, photosArray, isCompletion = false) => {
    if (!ticketId || !Array.isArray(photosArray) || photosArray.length === 0) return;
    const updatedAt = new Date().toISOString();
    const existing = (ticketsRef.current || tickets || []).find(t => t.id === ticketId);
    const payload = isCompletion
      ? { completionPhotos: [...(existing?.completionPhotos || []), ...photosArray], updatedAt }
      : { photos: [...(existing?.photos || []), ...photosArray], updatedAt };

    recordLocalTicketMutation(ticketId, payload);
    ticketsRef.current = (ticketsRef.current || []).map(t => t.id === ticketId ? { ...t, ...payload } : t);
    setTickets(prev => prev.map(ticket => ticket.id === ticketId ? { ...ticket, ...payload } : ticket));
    updateTicketInDb(ticketId, payload).catch(() => {});
  };

  // Facilities Manager: Update moving details / dispatch
  const updateFacilitiesMove = (ticketId, moveDetails, notes = '', markCompleted = false, customWorker = null) => {
    const updatedAt = new Date().toISOString();
    const existing = (ticketsRef.current || tickets || []).find(t => t.id === ticketId);
    const fullMoveDetails = {
      ...(existing?.moveDetails || {}),
      ...moveDetails
    };
    const finalStatus = markCompleted ? 'completed' : 'in_progress';
    const workerName = (customWorker && customWorker.trim()) || existing?.assignedWorker || currentUser.name;
    const payload = {
      status: finalStatus,
      handledAction: finalStatus,
      assignedWorker: workerName,
      assignedRole: existing?.assignedRole || role || 'facilities_manager',
      moveDetails: fullMoveDetails,
      notes: notes || (markCompleted ? 'Furniture relocation and setup completed.' : 'Facilities moving crew active.'),
      ...(markCompleted ? { completedAt: existing?.completedAt || updatedAt } : {}),
      updatedAt
    };

    recordLocalTicketMutation(ticketId, payload);
    ticketsRef.current = (ticketsRef.current || []).map(t => t.id === ticketId ? { ...t, ...payload } : t);
    setTickets(prev => prev.map(ticket => ticket.id === ticketId ? { ...ticket, ...payload } : ticket));
    updateTicketInDb(ticketId, payload).catch(() => {});

    if (existing && existing.teacherName) {
      addNotification(
        existing.teacherName,
        existing.id,
        markCompleted ? (t.notifications?.ticketResolved || 'Request Completed') : (t.notifications?.ticketAssigned || 'Request In Progress'),
        markCompleted
          ? `Request "${existing.itemTitle}" has been completed by ${workerName}.`
          : `${workerName} started working on: "${existing.itemTitle}".`,
        finalStatus
      );
    }
  };

  // Storage list of goods (Inventory updates)
  const addInventoryItem = (newItem) => {
    const item = {
      id: `inv-${Date.now()}`,
      ...newItem,
      quantity: Number(newItem.quantity) || 0,
      minLevel: Number(newItem.minLevel) || 5,
      photos: Array.isArray(newItem.photos) ? newItem.photos : []
    };
    setInventory(prev => [item, ...prev]);
    createInventoryItemInDb(item).catch(() => {});
  };

  const addPhotosToInventoryItem = (id, photosArray) => {
    if (!id || !photosArray || photosArray.length === 0) return;
    setInventory(prev => prev.map(item => {
      if (item.id === id) {
        const currentPhotos = Array.isArray(item.photos) ? item.photos : [];
        return { ...item, photos: [...currentPhotos, ...photosArray] };
      }
      return item;
    }));
    addPhotoToInventoryItemInDb(id, photosArray).catch(() => {});
  };

  const updateInventoryQty = (id, newQty) => {
    const clampedQty = Math.max(0, newQty);
    setInventory(prev => prev.map(item => item.id === id ? { ...item, quantity: clampedQty } : item));
    updateInventoryQtyInDb(id, { quantity: clampedQty }).catch(() => {});
  };

  // -------------------------------------------------------------
  // Role & Permissions Matrix Management (Director Controls)
  // -------------------------------------------------------------
  const updateRoleConfig = useCallback(async (roleKey, updates) => {
    setRolesConfig(prev => {
      const existing = prev[roleKey] || DEFAULT_ROLES[roleKey] || {};
      const updated = {
        ...prev,
        [roleKey]: {
          ...existing,
          ...updates,
          key: roleKey
        }
      };
      safeSetItem('app_roles_config_v1', updated);
      saveRolesApi(updated).catch(() => {});
      return updated;
    });
  }, []);

  const createRole = useCallback(async (newRoleData) => {
    if (!newRoleData || !newRoleData.key) return false;
    const cleanKey = newRoleData.key.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    setRolesConfig(prev => {
      const updated = {
        ...prev,
        [cleanKey]: {
          key: cleanKey,
          label: newRoleData.label || cleanKey,
          labelRu: newRoleData.labelRu || newRoleData.label || cleanKey,
          labelKk: newRoleData.labelKk || newRoleData.label || cleanKey,
          color: newRoleData.color || '#6366f1',
          bg: newRoleData.bg || 'rgba(99, 102, 241, 0.15)',
          border: newRoleData.border || 'rgba(99, 102, 241, 0.35)',
          icon: newRoleData.icon || 'Users',
          scope: newRoleData.scope || 'Custom operational tasks',
          scopeRu: newRoleData.scopeRu || newRoleData.scope || 'Пользовательские задачи',
          scopeKk: newRoleData.scopeKk || newRoleData.scope || 'Арнайы міндеттер',
          canViewStorage: Boolean(newRoleData.canViewStorage),
          canManageStock: Boolean(newRoleData.canManageStock),
          canViewDailyDigest: Boolean(newRoleData.canViewDailyDigest),
          allowedCategories: Array.isArray(newRoleData.allowedCategories) ? newRoleData.allowedCategories : ['all']
        }
      };
      safeSetItem('app_roles_config_v1', updated);
      saveRolesApi(updated).catch(() => {});
      return updated;
    });
    return true;
  }, []);

  const deleteRole = useCallback(async (roleKey) => {
    if (!roleKey) return false;
    if (['director', 'observer', 'teacher', 'admin', 'engineer', 'it_support', 'cleaning', 'storage_manager', 'stationary_manager', 'facilities_manager', 'finance', 'accountant'].includes(roleKey)) {
      throw new Error('Default system roles cannot be deleted.');
    }
    setRolesConfig(prev => {
      const updated = { ...prev };
      delete updated[roleKey];
      safeSetItem('app_roles_config_v1', updated);
      saveRolesApi(updated).catch(() => {});
      return updated;
    });
    return true;
  }, []);

  // -------------------------------------------------------------
  // Storage Categories Matrix Management (Director Controls)
  // -------------------------------------------------------------
  const createStorageCategory = useCallback(async (newCatData) => {
    if (!newCatData || (!newCatData.id && !newCatData.key && !newCatData.nameEn)) return false;
    const rawId = newCatData.id || newCatData.key || newCatData.nameEn;
    const cleanId = rawId.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');

    const catObj = {
      id: cleanId,
      key: cleanId,
      icon: newCatData.icon || '📦',
      color: newCatData.color || '#94a3b8',
      bgColor: newCatData.bgColor || 'rgba(148, 163, 184, 0.12)',
      borderColor: newCatData.borderColor || 'rgba(148, 163, 184, 0.3)',
      defaultLocation: newCatData.defaultLocation || 'Main Warehouse',
      isReturnable: Boolean(newCatData.isReturnable),
      translations: {
        en: newCatData.nameEn || cleanId,
        ru: newCatData.nameRu || newCatData.nameEn || cleanId,
        kk: newCatData.nameKk || newCatData.nameEn || cleanId
      },
      shortTranslations: {
        en: newCatData.shortEn || newCatData.nameEn || cleanId,
        ru: newCatData.shortRu || newCatData.nameRu || cleanId,
        kk: newCatData.shortKk || newCatData.nameKk || cleanId
      },
      description: {
        en: newCatData.descEn || '',
        ru: newCatData.descRu || '',
        kk: newCatData.descKk || ''
      }
    };

    setCustomCategories(prev => {
      const merged = mergeCategories([...prev, catObj]);
      safeSetItem('app_storage_categories_v1', merged);
      saveCategoriesApi(merged).catch(() => {});
      return merged;
    });
    return true;
  }, []);

  const updateStorageCategory = useCallback(async (catId, updates) => {
    setCustomCategories(prev => {
      const updated = prev.map(c => {
        if (c.id === catId) {
          return {
            ...c,
            ...updates,
            translations: {
              ...(c.translations || {}),
              ...(updates.translations || {})
            },
            shortTranslations: {
              ...(c.shortTranslations || {}),
              ...(updates.shortTranslations || {})
            }
          };
        }
        return c;
      });
      safeSetItem('app_storage_categories_v1', updated);
      saveCategoriesApi(updated).catch(() => {});
      return updated;
    });
  }, []);


  // Notifications strictly visible to the current user (only connected users see them)
  const userNotifications = React.useMemo(() => {
    if (!currentUser?.name) return [];
    if (role === 'director' || role === 'admin' || role === 'observer') return notifications;

    const myName = (currentUser?.name || '').trim().toLowerCase();
    const myId = currentUser?.id;
    const myEmail = (currentUser?.email || '').trim().toLowerCase();
    const genericRoles = ['teacher', 'staff', 'guest', 'user', 'parent', 'all', 'admin', 'director'];

    return notifications.filter(n => {
      const recip = (n.recipientName || '').trim().toLowerCase();

      // 1. If notification is tied to a specific ticket, verify direct connection
      if (n.ticketId) {
        if (Array.isArray(myCreatedTicketIds) && myCreatedTicketIds.includes(n.ticketId)) {
          return true;
        }
        const relatedTicket = (tickets || []).find(t => t.id === n.ticketId);
        if (relatedTicket) {
          const tTeacher = (relatedTicket.teacherName || '').trim().toLowerCase();
          const tEmail = (relatedTicket.teacherEmail || '').trim().toLowerCase();
          const tWorker = (relatedTicket.assignedWorker || '').trim().toLowerCase();
          const deptId = resolveDepartment(relatedTicket.department)?.id || relatedTicket.department;

          // Ticket creator / author
          if (myId && relatedTicket.createdById && relatedTicket.createdById === myId) return true;
          if (myEmail && tEmail && myEmail === tEmail) return true;
          if (myName && tTeacher && myName === tTeacher) return true;

          // Assigned technician
          if (myName && tWorker && (tWorker === myName || tWorker.includes(myName))) return true;
          if (relatedTicket.assignedRole && relatedTicket.assignedRole === role) return true;

          // Responsible department specialists
          if (role === 'cleaning' && deptId === 'cleaning') return true;
          if (role === 'it_support' && (deptId === 'it_helpdesk' || deptId === 'it')) return true;
          if (role === 'engineer' && ['plumbing', 'electrical', 'engineering', 'carpentry', 'facilities'].includes(deptId)) return true;
          if (role === 'facilities_manager' && ['carpentry', 'event_prep', 'grounds', 'facilities', 'cleaning', 'plumbing', 'electrical'].includes(deptId)) return true;
          if (role === 'stationary_manager' && (deptId === 'stationary' || ['stationary', 'stationary_loan'].includes((relatedTicket.category || '').toLowerCase()))) return true;
          if ((role === 'storage_manager' || role === 'workerA' || role === 'workerB') && deptId !== 'stationary' && ['storage', 'other'].includes(deptId)) return true;

          return false;
        }
      }

      // 2. Department-level notifications
      if (role === 'it_support' && (recip.includes('it') || recip.includes('helpdesk'))) return true;
      if ((role === 'cleaning' || role === 'cleaning_head') && (recip.includes('clean') || recip.includes('айнур') || recip.includes('акилова'))) return true;
      if ((role === 'engineer' || role === 'head_engineer') && (recip.includes('engineer') || recip.includes('инженер') || recip.includes('василий') || recip.includes('maintenance') || recip.includes('electric') || recip.includes('plumb') || recip.includes('carpentr') || recip.includes('furnitur'))) return true;
      if (role === 'stationary_manager' && (recip.includes('station') || recip.includes('канцеляр'))) return true;
      if ((role === 'storage_manager' || role === 'workerA' || role === 'workerB') && (recip.includes('storage') || recip.includes('warehouse') || recip.includes('склад'))) return true;
      if (role === 'facilities_manager' && (recip.includes('facilities') || recip.includes('deputy') || recip.includes('carpentry') || recip.includes('ахч'))) return true;

      // 3. User name direct match
      if (recip && myName) {
        if (recip === myName) return true;
        if (!genericRoles.includes(recip) && !genericRoles.includes(myName) && recip.length > 3 && myName.length > 3) {
          if (recip.includes(myName) || myName.includes(recip)) return true;
        }
      }

      return false;
    });
  }, [notifications, currentUser, role, myCreatedTicketIds, tickets]);

  const unreadCount = React.useMemo(() => {
    return userNotifications.filter(n => !n.read).length;
  }, [userNotifications]);

  // Filter tickets: active tickets are NOT visible to users who are not related
  const scopedTickets = React.useMemo(() => {
    return filterVisibleTickets(tickets, activeUser || currentUser, role, myCreatedTicketIds);
  }, [tickets, activeUser, currentUser, role, myCreatedTicketIds]);

  return (
    <AppContext.Provider value={{
      theme,
      setTheme,
      toggleTheme,
      scopedTickets,
      myCreatedTicketIds,
      isUserRelatedToTicket,
      filterVisibleTickets,
      lang,
      setLang,
      role,
      setRole,
      isAuthenticated,
      authToken,
      login,
      logout,
      register,
      usersList,
      createUser,
      updateUserRole,
      resetUserPassword,
      deleteUser,
      changePassword,
      t,
      users,
      currentUser,
      updateUserProfile,
      inventory,
      tickets,
      dbStatus,
      cloudStatus: dbStatus === 'connected' ? 'synced' : dbStatus, // Backward-compatibility
      syncWithDb,
      syncWithCloud: syncWithDb, // Backward-compatibility
      notifications: userNotifications,
      allNotifications: notifications,
      unreadCount,
      addNotification,
      markNotificationAsRead,
      markAllNotificationsAsRead,
      clearNotifications,
      // Device Native Push & Sound Suite
      devicePermission,
      webPushSubscribed,
      enableDeviceNotifications,
      disableDeviceNotifications,
      sendDeviceNotification,
      sendTestDeviceNotification,
      playNotificationSound,
      addTicket,
      updateTicket,
      deleteTicketSilently,
      bulkDeleteTicketsSilently,
      startTicketWork,
      issueTicketFromStock,
      markTicketReturnedByTeacher,
      confirmTicketReturn,
      declineTicket,
      markTicketToPurchase,
      completeTicketDelivery,
      updateFacilitiesMove,
      addInventoryItem,
      updateInventoryQty,
      addPhotosToInventoryItem,
      addPhotosToTicket,
      // Director Role & Storage Category Matrix Controls
      rolesConfig,
      customCategories,
      updateRoleConfig,
      createRole,
      deleteRole,
      createStorageCategory,
      updateStorageCategory,
      canAccessStorage: (r = role) => canRoleAccessStorage(r, rolesConfig),
      canManageStorageStock: (r = role) => canRoleManageStock(r, rolesConfig),
      canAccessDailyDigest: (r = role) => canRoleAccessDailyDigest(r, rolesConfig),
      getAllowedCategoriesForRole: (r = role) => getRoleAllowedCategories(r, rolesConfig, customCategories),
      isCategoryAllowed: (catId, r = role) => isCategoryAllowedForRole(catId, r, rolesConfig, customCategories),
      resetDemoData,
      // Ticket Translation Suite for Engineers & Teachers
      autoTranslateTickets,
      setAutoTranslateTickets,
      translatorTargetLang,
      setTranslatorTargetLang,
      translateText,
      translateTicket,
      detectLanguage,
      TRANSLATOR_LANGUAGES
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
