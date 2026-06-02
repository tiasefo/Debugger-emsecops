'use client';

import { useState, useEffect } from 'react';
import {
  Box,
  Flex,
  Heading,
  Text,
  VStack,
  HStack,
  Icon,
  useColorMode,
  IconButton,
  useColorModeValue,
  Avatar,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  MenuDivider,
  Badge,
  Spinner,
} from '@chakra-ui/react';
import {
  FiHome,
  FiUsers,
  FiFolder,
  FiSearch,
  FiBell,
  FiSettings,
  FiLogOut,
  FiSun,
  FiMoon,
  FiChevronDown,
  FiActivity,
  FiShield,
  FiDatabase,
  FiAlertTriangle,
  FiCheckCircle,
} from 'react-icons/fi';
import { useRouter, usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Sidebar } from '@/components/Sidebar';
import { Header } from '@/components/Header';

const SentinelLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isClient, setIsClient] = useState(false);
  const { colorMode, toggleColorMode } = useColorMode();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Fetch system health
  const { data: healthData, isLoading: healthLoading } = useQuery({
    queryKey: ['system-health'],
    queryFn: () => api.get('/health'),
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Fetch notifications
  const { data: notifications } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get('/api/v1/notifications?limit=5'),
    refetchInterval: 60000, // Refresh every minute
  });

  const unreadNotifications = notifications?.notifications?.filter(n => n.status === 'unread') || [];

  const sidebarBg = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  const textColor = useColorModeValue('gray.700', 'gray.200');

  if (!isClient) {
    return (
      <Flex minH="100vh" align="center" justify="center">
        <Spinner size="xl" />
      </Flex>
    );
  }

  return (
    <Flex minH="100vh" bg={useColorModeValue('gray.50', 'gray.900')}>
      {/* Sidebar */}
      <Box
        as="nav"
        w={sidebarOpen ? 280 : 80}
        bg={sidebarBg}
        borderRight="1px"
        borderColor={borderColor}
        transition="width 0.3s ease"
        position="relative"
        overflow="hidden"
      >
        <Sidebar 
          isOpen={sidebarOpen} 
          onToggle={() => setSidebarOpen(!sidebarOpen)}
          pathname={pathname}
        />
      </Box>

      {/* Main Content */}
      <Flex flex="1" direction="column">
        {/* Header */}
        <Header
          sidebarOpen={sidebarOpen}
          onSidebarToggle={() => setSidebarOpen(!sidebarOpen)}
          healthData={healthData}
          healthLoading={healthLoading}
          unreadNotifications={unreadNotifications}
          toggleColorMode={toggleColorMode}
          colorMode={colorMode}
        />

        {/* Page Content */}
        <Box flex="1" p={6} overflow="auto">
          {children}
        </Box>
      </Flex>
    </Flex>
  );
};

export default SentinelLayout;
