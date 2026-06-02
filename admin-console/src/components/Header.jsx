'use client';

import {
  Box,
  Flex,
  HStack,
  VStack,
  Heading,
  Text,
  Button,
  Icon,
  Avatar,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  MenuDivider,
  Badge,
  IconButton,
  useColorMode,
  useColorModeValue,
  Spinner,
  Tooltip,
  BellIcon,
  SunIcon,
  MoonIcon,
  ChevronDownIcon,
  CheckCircleIcon,
  WarningIcon,
  XCircleIcon,
} from '@chakra-ui/react';
import {
  FiBell,
  FiSun,
  FiMoon,
  FiChevronDown,
  FiUser,
  FiSettings,
  FiLogOut,
  FiMenu,
  FiActivity,
  FiDatabase,
  FiCpu,
  FiWifi,
  FiWifiOff,
} from 'react-icons/fi';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

const Header = ({
  sidebarOpen,
  onSidebarToggle,
  healthData,
  healthLoading,
  unreadNotifications,
  toggleColorMode,
  colorMode,
}) => {
  const router = useRouter();
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  const textColor = useColorModeValue('gray.700', 'gray.200');

  const getServiceStatus = (serviceName) => {
    const service = healthData?.services?.[serviceName];
    if (!service) return { status: 'unknown', color: 'gray', icon: FiWifiOff };
    
    return {
      status: service === 'connected' ? 'online' : 'offline',
      color: service === 'connected' ? 'green' : 'red',
      icon: service === 'connected' ? FiWifi : FiWifiOff
    };
  };

  const getSystemStatusColor = () => {
    if (healthLoading) return 'gray';
    if (healthData?.status === 'healthy') return 'green';
    if (healthData?.status === 'degraded') return 'yellow';
    return 'red';
  };

  const getSystemStatusIcon = () => {
    if (healthLoading) return FiActivity;
    if (healthData?.status === 'healthy') return CheckCircleIcon;
    if (healthData?.status === 'degraded') return WarningIcon;
    return XCircleIcon;
  };

  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('api_key');
    router.push('/login');
  };

  return (
    <Box
      bg={bgColor}
      borderBottom="1px"
      borderColor={borderColor}
      px={6}
      py={4}
    >
      <Flex justify="space-between" align="center">
        {/* Left side */}
        <HStack spacing={4}>
          {/* Mobile menu toggle */}
          <IconButton
            display={{ base: 'flex', lg: 'none' }}
            onClick={onSidebarToggle}
            variant="ghost"
            icon={<FiMenu />}
            aria-label="Toggle sidebar"
          />

          {/* System Status */}
          <HStack spacing={3}>
            <Icon
              as={getSystemStatusIcon()}
              color={getSystemStatusColor()}
              fontSize="20"
            />
            <VStack align="start" spacing={0}>
              <Text fontSize="xs" color={textColor} opacity={0.7}>
                System Status
              </Text>
              <HStack spacing={2}>
                <Text
                  fontSize="sm"
                  fontWeight="medium"
                  color={getSystemStatusColor()}
                >
                  {healthLoading ? 'Loading...' : healthData?.status || 'Unknown'}
                </Text>
                {!healthLoading && healthData?.services && (
                  <Text fontSize="xs" color={textColor} opacity={0.7}>
                    ({Object.values(healthData.services).filter(s => s === 'connected').length}/
                    {Object.keys(healthData.services).length} services)
                  </Text>
                )}
              </HStack>
            </VStack>
          </HStack>
        </HStack>

        {/* Right side */}
        <HStack spacing={4}>
          {/* Service Status Indicators */}
          <HStack spacing={2} display={{ base: 'none', md: 'flex' }}>
            {healthData?.services && Object.entries(healthData.services).slice(0, 3).map(([name, status]) => {
              const serviceStatus = getServiceStatus(name);
              return (
                <Tooltip
                  key={name}
                  label={`${name}: ${serviceStatus.status}`}
                  placement="bottom"
                >
                  <Icon
                    as={serviceStatus.icon}
                    color={`${serviceStatus.color}.500`}
                    fontSize="16"
                  />
                </Tooltip>
              );
            })}
            {healthData?.services && Object.keys(healthData.services).length > 3 && (
              <Text fontSize="xs" color={textColor} opacity={0.7}>
                +{Object.keys(healthData.services).length - 3}
              </Text>
            )}
          </HStack>

          {/* Notifications */}
          <Menu>
            <MenuButton
              as={Button}
              variant="ghost"
              position="relative"
              p={2}
            >
              <Icon as={FiBell} fontSize="20" color={textColor} />
              {unreadNotifications.length > 0 && (
                <Badge
                  colorScheme="red"
                  variant="solid"
                  fontSize="xs"
                  minW="18px"
                  h="18px"
                  borderRadius="full"
                  position="absolute"
                  top="-2px"
                  right="-2px"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                >
                  {unreadNotifications.length > 99 ? '99+' : unreadNotifications.length}
                </Badge>
              )}
            </MenuButton>
            
            <MenuList placement="bottom-end" maxW="400px">
              <VStack align="stretch" spacing={0}>
                <Box px={4} py={2} borderBottom="1px" borderColor={borderColor}>
                  <Text fontWeight="medium">Notifications</Text>
                  <Text fontSize="xs" color={textColor} opacity={0.7}>
                    {unreadNotifications.length} unread
                  </Text>
                </Box>
                
                {unreadNotifications.length > 0 ? (
                  unreadNotifications.slice(0, 5).map((notification) => (
                    <MenuItem
                      key={notification.id}
                      onClick={() => router.push('/sentinel/notifications')}
                    >
                      <VStack align="start" spacing={1} w="full">
                        <Text fontSize="sm" fontWeight="medium" noOfLines={1}>
                          {notification.title}
                        </Text>
                        <Text fontSize="xs" color={textColor} opacity={0.7} noOfLines={2}>
                          {notification.description}
                        </Text>
                      </VStack>
                    </MenuItem>
                  ))
                ) : (
                  <Box px={4} py={6} textAlign="center">
                    <Text fontSize="sm" color={textColor} opacity={0.7}>
                      No unread notifications
                    </Text>
                  </Box>
                )}
                
                {unreadNotifications.length > 0 && (
                  <Box borderTop="1px" borderColor={borderColor} p={2}>
                    <MenuItem
                      onClick={() => router.push('/sentinel/notifications')}
                      justifyContent="center"
                    >
                      <Text fontSize="sm" color="blue.500">
                        View all notifications
                      </Text>
                    </MenuItem>
                  </Box>
                )}
              </VStack>
            </MenuList>
          </Menu>

          {/* Theme Toggle */}
          <Tooltip
            label={`Switch to ${colorMode === 'light' ? 'dark' : 'light'} mode`}
            placement="bottom"
          >
            <IconButton
              onClick={toggleColorMode}
              variant="ghost"
              icon={colorMode === 'light' ? <FiMoon /> : <FiSun />}
              aria-label="Toggle theme"
            />
          </Tooltip>

          {/* User Menu */}
          <Menu>
            <MenuButton
              as={Button}
              variant="ghost"
              rightIcon={<FiChevronDown />}
              px={3}
            >
              <HStack spacing={2}>
                <Avatar
                  size="sm"
                  name="Admin User"
                  src="/api/placeholder/32/32"
                  bg="blue.500"
                />
                <VStack align="start" spacing={0} display={{ base: 'none', md: 'flex' }}>
                  <Text fontSize="sm" fontWeight="medium">
                    Admin User
                  </Text>
                  <Text fontSize="xs" color={textColor} opacity={0.7}>
                    admin@devsecops.com
                  </Text>
                </VStack>
              </HStack>
            </MenuButton>
            
            <MenuList placement="bottom-end">
              <MenuItem onClick={() => router.push('/sentinel/profile')}>
                <HStack spacing={2}>
                  <FiUser />
                  <Text>Profile</Text>
                </HStack>
              </MenuItem>
              
              <MenuItem onClick={() => router.push('/sentinel/settings')}>
                <HStack spacing={2}>
                  <FiSettings />
                  <Text>Settings</Text>
                </HStack>
              </MenuItem>
              
              <MenuDivider />
              
              <MenuItem onClick={handleLogout} color="red.500">
                <HStack spacing={2}>
                  <FiLogOut />
                  <Text>Logout</Text>
                </HStack>
              </MenuItem>
            </MenuList>
          </Menu>
        </HStack>
      </Flex>
    </Box>
  );
};

export default Header;
