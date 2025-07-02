"use client";

import React, { createContext, useContext, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { User } from "@/lib/api";
import SettingsPage from "./SettingsPage";
import {
  ChatBubbleLeftRightIcon,
  CogIcon,
  ArrowRightOnRectangleIcon,
  ArrowUpIcon,
  ClipboardDocumentIcon,
  CheckIcon
} from "@heroicons/react/24/outline";

// 1. Sidebar Context with profile state
interface SidebarContextProps {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  animate: boolean;
  showProfile: boolean;
  setShowProfile: React.Dispatch<React.SetStateAction<boolean>>;
}

const SidebarContext = createContext<SidebarContextProps | undefined>(undefined);

export const useSidebar = () => {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider");
  }
  return context;
};

export const SidebarProvider = ({
  children,
  open: openProp,
  setOpen: setOpenProp,
  animate = true,
}: {
  children: React.ReactNode;
  open?: boolean;
  setOpen?: React.Dispatch<React.SetStateAction<boolean>>;
  animate?: boolean;
}) => {
  const [openState, setOpenState] = useState(false);
  const [showProfile, setShowProfile] = useState(false); // State for profile pop-up

  const open = openProp !== undefined ? openProp : openState;
  const setOpen = setOpenProp !== undefined ? setOpenProp : setOpenState;

  return (
    <SidebarContext.Provider value={{ open, setOpen, animate, showProfile, setShowProfile }}>
      {children}
    </SidebarContext.Provider>
  );
};

// --- Internal Sidebar Components (previously in sidebar.tsx) ---

const Sidebar = ({
  children,
  open,
  setOpen,
  animate,
}: {
  children: React.ReactNode;
  open?: boolean;
  setOpen?: React.Dispatch<React.SetStateAction<boolean>>;
  animate?: boolean;
}) => {
  return (
    <SidebarProvider open={open} setOpen={setOpen} animate={animate}>
      {children}
    </SidebarProvider>
  );
};

const DesktopSidebar = ({
  className,
  children,
  ...props
}: React.ComponentProps<typeof motion.div>) => {
  const { open, setOpen, animate, setShowProfile } = useSidebar();
  return (
    <motion.div
      className={cn(
        "h-full px-4 py-4 hidden md:flex md:flex-col bg-neutral-100 w-[300px] flex-shrink-0",
        className
      )}
      animate={{
        width: animate ? (open ? "300px" : "80px") : "300px",
      }}
      transition={{
        duration: 0.2,
        ease: "easeInOut"
      }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => {
        setOpen(false);
        setShowProfile(false); // Close profile on sidebar leave
      }}
      {...props}
    >
      {children}
    </motion.div>
  );
};

const MobileSidebar = ({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) => {
  const { open, setOpen } = useSidebar();
  return (
    <>
      <div
        className={cn(
          "h-10 px-4 py-4 flex flex-row md:hidden items-center justify-between bg-neutral-100 w-full"
        )}
        {...props}
      >
        <div className="flex justify-end z-20 w-full">
          <button
            onClick={() => setOpen(!open)}
            className="text-neutral-800"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>
        </div>
        {open && (
          <motion.div
            initial={{ x: "-100%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "-100%", opacity: 0 }}
            transition={{
              duration: 0.3,
              ease: "easeInOut",
            }}
            className={cn(
              "fixed h-full w-full inset-0 bg-white p-10 z-[100] flex flex-col justify-between",
              className
            )}
          >
            <div
              className="absolute right-10 top-10 z-50 text-neutral-800"
              onClick={() => setOpen(!open)}
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </div>
            {children}
          </motion.div>
        )}
      </div>
    </>
  );
};


const SidebarBody = (props: React.ComponentProps<typeof motion.div>) => {
  return (
    <>
      <DesktopSidebar {...props} />
      <MobileSidebar {...(props as React.ComponentProps<"div">)} />
    </>
  );
};

const SidebarLink = ({
  link,
  className,
  ...props
}: {
  link: {
    label: string;
    href: string;
    icon: React.JSX.Element | React.ReactNode;
  };
  className?: string;
  props?: any;
}) => {
  const { open, animate } = useSidebar();
  return (
    <a
      href={link.href}
      className={cn(
        "flex items-center justify-start gap-2 group/sidebar py-2",
        className
      )}
      {...props}
    >
      {link.icon}
      <motion.span
        animate={{
          display: animate ? (open ? "inline-block" : "none") : "inline-block",
          opacity: animate ? (open ? 1 : 0) : 1,
        }}
        className="text-neutral-700 text-sm group-hover/sidebar:translate-x-1 transition duration-150 whitespace-pre inline-block !p-0 !m-0"
      >
        {link.label}
      </motion.span>
    </a>
  );
};


// --- Components from SidebarDemo.tsx ---

const LogoUnified = ({ currentUser }: { currentUser?: User | null }) => {
  const { open, animate, showProfile, setShowProfile } = useSidebar();
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (currentUser?.email) {
      navigator.clipboard.writeText(currentUser.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };
  
  return (
    <div className="relative">
      <div
        onClick={() => setShowProfile(prev => !prev)}
        className="relative z-20 flex items-center py-1 cursor-pointer hover:bg-gray-100 rounded-lg p-2 transition-colors"
      >
        <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-sm shrink-0">
          {currentUser?.profilePicture ? (
            <img 
              src={currentUser.profilePicture} 
              alt={currentUser.username}
              className="w-full h-full rounded-full object-cover"
            />
          ) : (
            <span className="text-sm">{currentUser?.username?.charAt(0).toUpperCase() || '👤'}</span>
          )}
        </div>
        <motion.span
          initial={{ opacity: 0 }}
          animate={{
            opacity: animate ? (open ? 1 : 0) : 1,
          }}
          transition={{ duration: 0.2 }}
          className={cn(
            "ml-2 font-medium whitespace-pre text-black",
            open ? "inline-block" : "hidden"
          )}
        >
          {currentUser?.username || '訪客'}
        </motion.span>
      </div>
      
      <AnimatePresence>
        {showProfile && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="absolute top-full mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 p-4 z-30"
          >
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-lg overflow-hidden">
                {currentUser?.profilePicture ? (
                  <img 
                    src={currentUser.profilePicture} 
                    alt={currentUser.username}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <span className="text-lg">{currentUser?.username?.charAt(0).toUpperCase() || '👤'}</span>
                )}
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">{currentUser?.username || '訪客'}</h3>
                <p className="text-sm text-green-600 flex items-center">
                  <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                  在線
                </p>
              </div>
            </div>
            <div className="space-y-2 text-sm text-gray-600">
              <div className="flex items-center justify-between">
                 <p><span className="font-medium">電子郵件：</span>{currentUser?.email || '未提供'}</p>
                 {currentUser?.email && (
                    <button onClick={handleCopy} className="p-1 -m-1 rounded-md hover:bg-gray-200 transition-colors">
                      {copied ? <CheckIcon className="h-4 w-4 text-green-500" /> : <ClipboardDocumentIcon className="h-4 w-4 text-gray-500" />}
                    </button>
                 )}
              </div>
              <p><span className="font-medium">加入時間：</span>{currentUser?.createdAt ? new Date(currentUser.createdAt).toLocaleDateString('zh-TW') : '未知'}</p>
              <p><span className="font-medium">狀態：</span>在線</p>
            </div>

            <div className="mt-4 pt-4 border-t border-gray-200 flex justify-center">
              <button
                onClick={() => setShowProfile(false)}
                className="p-2 rounded-full hover:bg-gray-100 transition-colors"
                aria-label="收起個人資料"
              >
                <ArrowUpIcon className="h-5 w-5 text-gray-600" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- Main Exported Component (previously SidebarDemo) ---

interface SidebarDemoProps {
  currentView: 'chat' | 'settings';
  setCurrentView: (view: 'chat' | 'settings') => void;
  zoomLevel: number;
  setZoomLevel: (zoom: number) => void;
  children?: React.ReactNode;
  currentUser?: User | null;
}

export function SidebarDemo({ 
  currentView, 
  setCurrentView, 
  zoomLevel, 
  setZoomLevel,
  children,
  currentUser 
}: SidebarDemoProps) {
  const links = [
    {
      label: "聊天",
      href: "#",
      icon: <ChatBubbleLeftRightIcon className="h-6 w-6 shrink-0 text-neutral-700" />,
      key: 'chat' as const,
    },
    {
      label: "設定",
      href: "#",
      icon: <CogIcon className="h-6 w-6 shrink-0 text-neutral-700" />,
      key: 'settings' as const,
    },
  ];
  
  const [open, setOpen] = useState(false);
  
  const handleLinkClick = (key: 'chat' | 'settings') => {
    setCurrentView(key);
  };
  
  return (
    <div
      className={cn(
        "mx-auto flex w-full flex-1 flex-col overflow-hidden bg-gray-100 md:flex-row",
        "h-screen"
      )}
    >
      <Sidebar open={open} setOpen={setOpen}>
        <SidebarBody className="justify-between gap-10">
          <div className="flex flex-1 flex-col overflow-x-hidden overflow-y-auto">
            <LogoUnified currentUser={currentUser} />
            <div className="mt-8 flex flex-col gap-2">
              {links.map((link, idx) => (
                <div
                  key={idx}
                  onClick={() => handleLinkClick(link.key)}
                  className={cn(
                    "cursor-pointer rounded-lg p-2 transition-colors",
                    currentView === link.key
                      ? "bg-blue-100 text-blue-600"
                      : "hover:bg-gray-100"
                  )}
                >
                  <SidebarLink link={link} />
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <div
              onClick={() => {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                window.location.href = '/login';
              }}
              className="cursor-pointer rounded-lg p-2 transition-colors hover:bg-red-50 text-red-600"
            >
              <SidebarLink
                link={{
                  label: "登出",
                  href: "#",
                  icon: <ArrowRightOnRectangleIcon className="h-8 w-8 shrink-0 text-red-600" />,
                }}
              />
            </div>
          </div>
        </SidebarBody>
      </Sidebar>
      
      <div className="flex-1 overflow-hidden bg-white">
        <div 
          className="w-full h-full transition-all duration-200"
          style={{ 
            zoom: `${zoomLevel}%`
          }}
        >
          {currentView === 'chat' ? (
            children
          ) : (
            <SettingsPage 
              zoomLevel={zoomLevel} 
              setZoomLevel={setZoomLevel} 
            />
          )}
        </div>
      </div>
    </div>
  );
}