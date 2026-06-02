'use client';

import {
  Box,
  VStack,
  HStack,
  Text,
  Icon,
  Button,
  useColorMode,
  useColorModeValue,
  Tooltip,
  Badge,
} from '@chakra-ui/react';
import {
  FiHome,
  FiUsers,
  FiFolder,
  FiSearch,
  FiShield,
  FiActivity,
  FiBell,
  FiSettings,
  FiChevronLeft,
  FiChevronRight,
  FiDatabase,
  FiKey,
  FiFileText,
  FiBarChart2,
  FiCpu,
  FiMail,
  FiSlack,
  FiMessageSquare,
} from 'react-icons/fi';
import { useRouter, usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

const Sidebar = ({ isOpen, onToggle, pathname }) => {
  const router = useRouter();
  const { colorMode } = useColorMode();
  
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  const textColor = useColorModeValue('gray.700', 'gray.200');
  const hoverBg = useColorModeValue('gray.50', 'gray.700');
  const activeBg = useColorModeValue('blue.50', 'blue.900');
  const activeColor = useColorModeValue('blue.600', 'blue.300');

  // Fetch notifications count
  const { data: notifications } = useQuery({
    queryKey: ['notifications-count'],
    queryFn: () => api.get('/api/v1/notifications?status=unread&limit=1'),
    refetchInterval: 60000,
  });

  const unreadCount = notifications?.notifications?.length || 0;

  const menuItems = [
    {
      icon: FiHome,
      label: 'Dashboard',
      href: '/sentinel',
      badge: null,
    },
    {
      icon: FiUsers,
      label: 'Tenants',
      href: '/sentinel/tenants',
      badge: null,
    },
    {
      icon: FiFolder,
      label: 'Projects',
      href: '/sentinel/projects',
      badge: null,
    },
    {
      icon: FiSearch,
      label: 'Scans',
      href: '/sentinel/scans',
      badge: null,
    },
    {
      icon: FiShield,
      label: 'Findings',
      href: '/sentinel/findings',
      badge: null,
    },
    {
      icon: FiActivity,
      label: 'Incidents',
      href: '/sentinel/incidents',
      badge: null,
    },
    {
      icon: FiBell,
      label: 'Notifications',
      href: '/sentinel/notifications',
      badge: unreadCount > 0 ? unreadCount : null,
    },
  ];

  const settingsItems = [
    {
      icon: FiDatabase,
      label: 'System Health',
      href: '/sentinel/system',
    },
    {
      icon: FiKey,
      label: 'API Keys',
      href: '/sentinel/api-keys',
    },
    {
      icon: FiFileText,
      label: 'Reports',
      href: '/sentinel/reports',
    },
    {
      icon: FiBarChart2,
      label: 'Analytics',
      href: '/sentinel/analytics',
    },
    {
      icon: FiSettings,
      label: 'Settings',
      href: '/sentinel/settings',
    },
  ];

  const isActive = (href) => {
    if (href === '/sentinel') {
      return pathname === href || pathname === '/';
    }
    return pathname.startsWith(href);
  };

  const handleNavigation = (href) => {
    router.push(href);
  };

  return (
    <Box
      h="100%"
      bg={bgColor}
      borderRight="1px"
      borderColor={borderColor}
      transition="all 0.3s ease"
      position="relative"
    >
      {/* Logo and Toggle */}
      <VStack spacing={4} p={4} align="stretch">
        <HStack justify="space-between" align="center">
          {isOpen && (
            <VStack align="start" spacing={1}>
              <HStack spacing={2}>
                <Box
                  w="8px"
                  h="8px"
                  bg="blue.500"
                  borderRadius="sm"
                />
                <Box
                  w="8px"
                  h="8px"
                  bg="purple.500"
                  borderRadius="sm"
                />
              </HStack>
              <Text
                fontWeight="bold"
                fontSize="lg"
                bgGradient="linear(135deg, #667eea 0%, #764ba2 100%)"
                bgClip="text"
                textFillColor="transparent"
              >
                Sentinel
              </Text>
            </VStack>
          )}
          
          <Button
            onClick={onToggle}
            variant="ghost"
            size="sm"
            p={2}
            borderRadius="md"
          >
            <Icon
              as={isOpen ? FiChevronLeft : FiChevronRight}
              color={textColor}
            />
          </Button>
        </HStack>

        {/* Main Navigation */}
        {isOpen && (
          <VStack spacing={2} align="stretch">
            <Text
              fontSize="xs"
              fontWeight="semibold"
              color={textColor}
              textTransform="uppercase"
              letterSpacing="wider"
              px={2}
            >
              Main
            </Text>
            
            {menuItems.map((item) => (
              <Button
                key={item.href}
                onClick={() => handleNavigation(item.href)}
                variant="ghost"
                justifyContent="flex-start"
                w="full"
                h="10"
                borderRadius="md"
                bg={isActive(item.href) ? activeBg : 'transparent'}
                _hover={{ bg: isActive(item.href) ? activeBg : hoverBg }}
                position="relative"
              >
                <HStack spacing={3} w="full" justify="space-between">
                  <HStack spacing={3}>
                    <Icon
                      as={item.icon}
                      color={isActive(item.href) ? activeColor : textColor}
                      fontSize="16"
                    />
                    {isOpen && (
                      <Text
                        fontSize="sm"
                        fontWeight="medium"
                        color={isActive(item.href) ? activeColor : textColor}
                      >
                        {item.label}
                      </Text>
                    )}
                  </HStack>
                  
                  {item.badge && isOpen && (
                    <Badge
                      colorScheme="red"
                      variant="solid"
                      fontSize="xs"
                      minW="18px"
                      h="18px"
                      borderRadius="full"
                      display="flex"
                      alignItems="center"
                      justifyContent="center"
                    >
                      {item.badge > 99 ? '99+' : item.badge}
                    </Badge>
                  )}
                </HStack>
              </Button>
            ))}
          </VStack>
        )}

        {/* Settings */}
        {isOpen && (
          <VStack spacing={2} align="stretch" mt={6}>
            <Text
              fontSize="xs"
              fontWeight="semibold"
              color={textColor}
              textTransform="uppercase"
              letterSpacing="wider"
              px={2}
            >
              System
            </Text>
            
            {settingsItems.map((item) => (
              <Button
                key={item.href}
                onClick={() => handleNavigation(item.href)}
                variant="ghost"
                justifyContent="flex-start"
                w="full"
                h="10"
                borderRadius="md"
                bg={isActive(item.href) ? activeBg : 'transparent'}
                _hover={{ bg: isActive(item.href) ? activeBg : hoverBg }}
              >
                <HStack spacing={3}>
                  <Icon
                    as={item.icon}
                    color={isActive(item.href) ? activeColor : textColor}
                    fontSize="16"
                  />
                  <Text
                    fontSize="sm"
                    fontWeight="medium"
                    color={isActive(item.href) ? activeColor : textColor}
                  >
                    {item.label}
                  </Text>
                </HStack>
              </Button>
            ))}
          </VStack>
        )}

        {/* Collapsed State Icons */}
        {!isOpen && (
          <VStack spacing={4} align="center" mt={8}>
            {menuItems.map((item) => (
              <Tooltip
                key={item.href}
                label={item.label}
                placement="right"
                hasArrow
              >
                <Button
                  onClick={() => handleNavigation(item.href)}
                  variant="ghost"
                  w="12"
                  h="12"
                  borderRadius="md"
                  bg={isActive(item.href) ? activeBg : 'transparent'}
                  _hover={{ bg: isActive(item.href) ? activeBg : hoverBg }}
                  position="relative"
                >
                  <Icon
                    as={item.icon}
                    color={isActive(item.href) ? activeColor : textColor}
                    fontSize="18"
                  />
                  
                  {item.badge && (
                    <Badge
                      colorScheme="red"
                      variant="solid"
                      fontSize="xs"
                      minW="16px"
                      h="16px"
                      borderRadius="full"
                      position="absolute"
                      top="-2px"
                      right="-2px"
                      display="flex"
                      alignItems="center"
                      justifyContent="center"
                    >
                      {item.badge > 9 ? '9+' : item.badge}
                    </Badge>
                  )}
                </Button>
              </Tooltip>
            ))}
          </VStack>
        )}
      </VStack>

      {/* Footer */}
      {isOpen && (
        <Box mt="auto" p={4}>
          <VStack spacing={2} align="center">
            <Text
              fontSize="xs"
              color={textColor}
              opacity={0.7}
            >
              Unified DevSecOps Platform
            </Text>
            <Text
              fontSize="xs"
              color={textColor}
              opacity={0.5}
            >
              v1.0.0
            </Text>
          </VStack>
        </Box>
      )}
    </Box>
  );
};

export default Sidebar;
