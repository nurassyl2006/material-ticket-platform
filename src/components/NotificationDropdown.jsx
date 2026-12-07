import React, { useRef, useEffect, useState } from 'react';
import { useApp } from '../AppContext';
import { 
  Bell, 
  Check, 
  CheckCheck, 
  Clock, 
  Package, 
  ShoppingBag, 
  CheckCircle2, 
  Wrench, 
  Sparkles, 
  Laptop, 
  Truck, 
  X, 
  Smartphone, 
  Volume2, 
  VolumeX, 
  Send,
  MessageCircle
} from 'lucide-react';
import { TelegramNotificationModal } from './TelegramNotificationModal';

export const NotificationDropdown = ({ isOpen, onClose, onSelectTicket }) => {
  const { 
    t, 
    lang,
    notifications, 
    unreadCount, 
    markNotificationAsRead, 
    markAllNotificationsAsRead, 
    clearNotifications,
    devicePermission,
    webPushSubscribed,
    enableDeviceNotifications,
    sendDeviceNotification,
    sendTestDeviceNotification,
    playNotificationSound
  } = useApp();

  const dropdownRef = useRef(null);
  const [isMuted, setIsMuted] = useState(() => {
    try {
      return localStorage.getItem('app_notification_sound_muted') === 'true';
    } catch {
      return false;
    }
  });
  const [testSent, setTestSent] = useState(false);
  const [showTelegramModal, setShowTelegramModal] = useState(false);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside, { passive: true });
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isOpen, onClose]);

  const toggleSound = () => {
    setIsMuted(prev => {
      const next = !prev;
      try {
        localStorage.setItem('app_notification_sound_muted', String(next));
      } catch {}
      if (!next) {
        playNotificationSound();
      }
      return next;
    });
  };

  const handleTestNotification = async () => {
    setTestSent(true);
    if (sendTestDeviceNotification) {
      await sendTestDeviceNotification();
    } else {
      await sendDeviceNotification({
        title: '🔔 EduOps Test Alert',
        message: 'Device push notifications and audio alerts are working properly!',
        tag: 'test-alert'
      });
    }
    setTimeout(() => setTestSent(false), 2500);
  };

  if (!isOpen) return null;

  const getStatusIcon = (status) => {
    switch (status) {
      case 'in_progress':
        return <Clock size={16} color="#38bdf8" />;
      case 'issued':
        return <Package size={16} color="var(--success)" />;
      case 'purchasing':
        return <ShoppingBag size={16} color="#fbbf24" />;
      case 'completed':
        return <CheckCircle2 size={16} color="#34d399" />;
      default:
        return <Bell size={16} color="var(--primary)" />;
    }
  };

  return (
    <div 
      ref={dropdownRef}
      className="fluent-card animate-fade-in notification-dropdown-panel"
      style={{
        position: 'absolute',
        top: 'calc(100% + 6px)',
        right: '0',
        width: '380px',
        maxWidth: '92vw',
        maxHeight: '520px',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 1000,
        boxShadow: 'var(--shadow-depth-16)',
        border: '1px solid var(--border-color)',
        borderRadius: '12px',
        overflow: 'hidden',
        background: 'var(--bg-card)'
      }}
    >
      {/* Header */}
      <div style={{
        padding: '14px 18px',
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: 'var(--bg-subtle)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Bell size={16} color="var(--primary)" />
          <strong style={{ fontSize: '14px', color: 'var(--text-main)' }}>{t.notifications?.title || 'Notifications'}</strong>
          {unreadCount > 0 && (
            <span style={{
              background: 'var(--danger)',
              color: '#fff',
              fontSize: '11px',
              fontWeight: '800',
              padding: '1px 6px',
              borderRadius: '10px'
            }}>
              {unreadCount}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Mute / Unmute Chime */}
          <button
            type="button"
            onClick={toggleSound}
            title={isMuted ? 'Unmute alert sound' : 'Mute alert sound'}
            style={{
              background: 'transparent',
              border: 'none',
              color: isMuted ? 'var(--text-muted)' : '#818cf8',
              cursor: 'pointer',
              padding: '4px',
              display: 'flex',
              alignItems: 'center'
            }}
          >
            {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>

          {unreadCount > 0 && (
            <button
              onClick={markAllNotificationsAsRead}
              title={t.notifications?.markAllRead || 'Mark all as read'}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                fontSize: '11px',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '3px'
              }}
            >
              <CheckCheck size={13} /> {t.notifications?.markAllRead || 'Mark all read'}
            </button>
          )}

          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: '2px',
              display: 'flex',
              alignItems: 'center'
            }}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Device Notifications Enable Banner */}
      <div style={{
        padding: '10px 16px',
        background: 'var(--bg-subtle)',
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '10px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Smartphone size={15} color={devicePermission === 'granted' ? '#107c41' : devicePermission === 'denied' ? '#ef4444' : 'var(--primary)'} />
          <div style={{ fontSize: '11px', lineHeight: 1.2 }}>
            <div style={{ fontWeight: '600', color: 'var(--text-main)' }}>
              {devicePermission === 'granted'
                ? (lang === 'ru' ? 'Уведомления на устройстве активны' : lang === 'kk' ? 'Құрылғы хабарландырулары белсенді' : 'Device Push Active')
                : devicePermission === 'denied'
                ? (lang === 'ru' ? 'Уведомления заблокированы браузером' : 'Browser Blocked Alerts')
                : (lang === 'ru' ? 'Уведомления на устройство' : lang === 'kk' ? 'Құрылғыға хабарландырулар' : 'Device Push Alerts')}
            </div>
            <div style={{ color: 'var(--text-muted)', fontSize: '10px' }}>
              {devicePermission === 'granted'
                ? (webPushSubscribed
                  ? (lang === 'ru' ? 'Фоновые пуш-уведомления работают даже при закрытой вкладке' : 'Background push active (works even when tab is closed)')
                  : (lang === 'ru' ? 'Звук, вибрация и пуши на экран' : 'Chime, vibration & popups active'))
                : devicePermission === 'denied'
                ? (lang === 'ru' ? 'Разрешите в настройках сайта или подключите TG' : 'Allow in browser URL bar or use Telegram')
                : (lang === 'ru' ? 'Включите пуши для телефона и ПК' : lang === 'kk' ? 'Телефон мен компьютерге пуш қосыңыз' : 'Allow notifications for phone & laptop')}
            </div>
          </div>
        </div>

        {devicePermission === 'granted' ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              onClick={handleTestNotification}
              style={{
                padding: '3px 8px',
                borderRadius: '6px',
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                color: '#059669',
                fontSize: '11px',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <Send size={11} />
              <span>{testSent ? 'Sent!' : 'Test'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowTelegramModal(true)}
              title="Configure Telegram Phone Alerts"
              style={{
                padding: '3px 8px',
                borderRadius: '6px',
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                color: 'var(--primary)',
                fontSize: '11px',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '3px'
              }}
            >
              <MessageCircle size={12} />
              <span>TG</span>
            </button>
          </div>
        ) : devicePermission === 'denied' ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              onClick={() => setShowTelegramModal(true)}
              title="Use Telegram for Guaranteed Delivery"
              style={{
                padding: '4px 10px',
                borderRadius: '3px',
                background: 'rgba(2, 132, 199, 0.25)',
                border: '1px solid rgba(56, 189, 248, 0.4)',
                color: '#38bdf8',
                fontSize: '11px',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <MessageCircle size={12} />
              <span>{lang === 'ru' ? 'Telegram' : 'Use TG'}</span>
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              onClick={() => enableDeviceNotifications()}
              className="fluent-btn-primary"
              style={{
                padding: '4px 10px',
                borderRadius: '3px',
                fontSize: '11px'
              }}
            >
              {lang === 'ru' ? 'Включить' : lang === 'kk' ? 'Қосу' : 'Enable'}
            </button>
            <button
              type="button"
              onClick={() => setShowTelegramModal(true)}
              title="Configure Telegram Phone Alerts"
              style={{
                padding: '4px 8px',
                borderRadius: '3px',
                background: 'rgba(2, 132, 199, 0.2)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                color: '#38bdf8',
                fontSize: '11px',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '3px'
              }}
            >
              <MessageCircle size={12} />
              <span>TG</span>
            </button>
          </div>
        )}
      </div>

      {/* Notifications List */}
      <div style={{
        overflowY: 'auto',
        flex: 1,
        display: 'flex',
        flexDirection: 'column'
      }}>
        {notifications.length === 0 ? (
          <div style={{
            padding: '36px 16px',
            textAlign: 'center',
            color: 'var(--text-muted)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '8px'
          }}>
            <Bell size={28} style={{ opacity: 0.3 }} />
            <span style={{ fontSize: '13px' }}>{t.notifications?.empty || 'No notifications yet'}</span>
          </div>
        ) : (
          notifications.map(notif => (
            <div
              key={notif.id}
              onClick={() => {
                markNotificationAsRead(notif.id);
                if (onSelectTicket && notif.ticketId) {
                  onSelectTicket(notif.ticketId);
                  onClose();
                }
              }}
              style={{
                padding: '12px 16px',
                borderBottom: '1px solid var(--border-subtle)',
                background: notif.read ? 'transparent' : 'var(--primary-tint)',
                cursor: 'pointer',
                display: 'flex',
                gap: '12px',
                transition: 'background 0.15s ease'
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-subtle)'}
              onMouseLeave={e => e.currentTarget.style.background = notif.read ? 'transparent' : 'var(--primary-tint)'}
            >
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: 'var(--bg-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                {getStatusIcon(notif.status)}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '4px' }}>
                  <span style={{ fontSize: '13px', fontWeight: '700', color: notif.read ? 'var(--text-muted)' : 'var(--text-main)' }}>
                    {notif.title}
                  </span>
                  {!notif.read && (
                    <span style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      background: 'var(--primary)',
                      flexShrink: 0,
                      marginTop: '4px'
                    }} />
                  )}
                </div>

                <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '3px 0 5px 0', lineHeight: 1.4 }}>
                  {notif.message}
                </p>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', color: 'var(--text-muted)' }}>
                  <span>{notif.ticketId}</span>
                  <span>{new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      {notifications.length > 0 && (
        <div style={{
          padding: '10px 16px',
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'center',
          background: 'rgba(255, 255, 255, 0.02)'
        }}>
          <button
            onClick={clearNotifications}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              fontSize: '11px',
              cursor: 'pointer'
            }}
          >
            Clear History
          </button>
        </div>
      )}

      {/* Telegram Mobile Alerts Modal */}
      <TelegramNotificationModal
        isOpen={showTelegramModal}
        onClose={() => setShowTelegramModal(false)}
        lang={lang}
      />
    </div>
  );
};
