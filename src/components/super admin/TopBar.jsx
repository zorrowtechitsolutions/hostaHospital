// src/components/super-admin/TopBar.jsx
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Bell, Maximize2, Minimize2, Menu
} from 'lucide-react';
import NotificationPanel from './notification/NotificationPanel';
import { useGetNotificationsByRoleQuery } from '../../../app/service/notification';

// Get super admin ID from localStorage or auth context
const SUPER_ADMIN_ID = Number(localStorage.getItem("roleId")) || 1;

const TopBar = ({ sidebarOpen, setSidebarOpen }) => {
  const navigate = useNavigate();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  
  const notificationRef = useRef(null);

  // Fetch notifications with a higher limit to get accurate unread count
  const { data: notificationsData, refetch } = useGetNotificationsByRoleQuery(
    { 
      role: 'superadmin', 
      id: SUPER_ADMIN_ID,
      limit: 50, // Increase limit to get more notifications for accurate count
      page: 1
    },
    { pollingInterval: 30000 }
  );

  // Normalize API response: supports both array and { rows: [] }
  const notificationsDataList = notificationsData?.data;

  const notifications = Array.isArray(notificationsDataList)
    ? notificationsDataList
    : Array.isArray(notificationsDataList?.rows)
      ? notificationsDataList.rows
      : [];

  const totalUnreadCount = notificationsData?.unreadCount ?? 0;

  // Calculate unread notifications safely
  const unreadCount = notifications.filter(
    (notification) => !notification.isRead
  ).length;

  const displayUnreadCount = totalUnreadCount || unreadCount;

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const handleNotificationClick = () => {
    setShowNotifications(!showNotifications);
    if (!showNotifications) {
      refetch();
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('mousedown', handleClickOutside);
    
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <header className="bg-[#0f172a] border-b border-slate-700 px-4 md:px-6 py-3 flex items-center justify-between sticky top-0 z-20">
      {/* Left side - Menu button */}
      <div className="flex items-center gap-4 flex-1">
        {/* <button 
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 rounded-md hover:bg-slate-700 transition-colors"
          aria-label="Toggle sidebar"
        >
          <Menu size={22} className="!text-white" stroke="white" />
        </button> */}
      </div>

      {/* Right side - Fullscreen and Notifications */}
      <div className="flex items-center gap-2 md:gap-4">
        {/* Fullscreen Toggle */}
        <button 
          onClick={toggleFullscreen}
          className="p-2 rounded-full hover:bg-slate-700 transition-colors"
          aria-label="Toggle fullscreen"
        >
          {isFullscreen ? (
            <Minimize2 size={20} className="!text-white" stroke="white" />
          ) : (
            <Maximize2 size={20} className="!text-white" stroke="white" />
          )}
        </button>

        {/* Notifications */}
        <div className="relative" ref={notificationRef}>
          <button 
            onClick={handleNotificationClick}
            className="relative p-2 rounded-full hover:bg-slate-700 transition-colors"
            aria-label="Toggle notifications"
          >
            <Bell size={20} className="!text-white" stroke="white" />
            {displayUnreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[20px] h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center px-1 font-medium">
                {displayUnreadCount > 99 ? '99+' : displayUnreadCount}
              </span>
            )}
          </button>

          <NotificationPanel 
            isOpen={showNotifications}
            onClose={() => setShowNotifications(false)}
          />
        </div>
      </div>
    </header>
  );
};

export default TopBar;