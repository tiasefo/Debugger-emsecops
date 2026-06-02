'use client';

import { useState } from 'react';
import {
  Box,
  VStack,
  HStack,
  Heading,
  Text,
  Button,
  Card,
  CardHeader,
  CardBody,
  FormControl,
  FormLabel,
  Input,
  Textarea,
  Switch,
  Select,
  Slider,
  SliderTrack,
  SliderFilledTrack,
  SliderThumb,
  useColorModeValue,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Divider,
  Alert,
  AlertIcon,
  SimpleGrid,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  Badge,
  IconButton,
  Tooltip,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  TableContainer,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  useDisclosure,
  Spinner,
  useToast,
} from '@chakra-ui/react';
import {
  FiSettings,
  FiDatabase,
  FiShield,
  FiBell,
  FiMail,
  FiSlack,
  FiMessageSquare,
  FiSave,
  FiRefreshCw,
  FiTrash2,
  FiPlus,
  FiEdit,
  FiTest,
  FiActivity,
  FiHardDrive,
  FiCpu,
  FiWifi,
  FiKey,
  FiUsers,
  FiClock,
  FiCheckCircle,
  FiAlertTriangle,
} from 'react-icons/fi';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

const SettingsPage = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const toast = useToast();
  
  const { isOpen: isTestModalOpen, onOpen: onOpenTestModal, onClose: onCloseTestModal } = useDisclosure();
  const { isOpen: isKeyModalOpen, onOpen: onOpenKeyModal, onClose: onCloseKeyModal } = useDisclosure();
  
  const queryClient = useQueryClient();
  
  const cardBg = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  const textColor = useColorModeValue('gray.700', 'gray.200');

  // Fetch system settings
  const { data: settingsData, isLoading: settingsLoading } = useQuery({
    queryKey: ['system-settings'],
    queryFn: () => api.get('/api/v1/settings'),
  });

  // Fetch system status
  const { data: statusData } = useQuery({
    queryKey: ['system-status'],
    queryFn: () => api.get('/health'),
    refetchInterval: 30000,
  });

  // Fetch API keys
  const { data: apiKeysData } = useQuery({
    queryKey: ['api-keys'],
    queryFn: () => api.get('/api/v1/api-keys'),
  });

  // Update settings mutation
  const updateSettingsMutation = useMutation({
    mutationFn: (data) => api.put('/api/v1/settings', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['system-settings'] });
      toast({
        title: 'Settings updated',
        description: 'System settings have been saved successfully',
        status: 'success',
        duration: 3000,
      });
      setIsSaving(false);
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to update settings',
        status: 'error',
        duration: 3000,
      });
      setIsSaving(false);
    },
  });

  // Test notification mutation
  const testNotificationMutation = useMutation({
    mutationFn: (data) => api.post('/api/v1/test', data),
    onSuccess: () => {
      toast({
        title: 'Test notification sent',
        description: 'Test notification has been sent successfully',
        status: 'success',
        duration: 3000,
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to send test notification',
        status: 'error',
        duration: 3000,
      });
    },
  });

  const settings = settingsData?.settings || {};
  const status = statusData || {};
  const apiKeys = apiKeysData?.apiKeys || [];

  const handleSaveSettings = async (section, data) => {
    setIsSaving(true);
    updateSettingsMutation.mutate({ section, ...data });
  };

  const handleTestNotification = (channels) => {
    testNotificationMutation.mutate({ channels });
  };

  const getSystemHealthColor = () => {
    if (status.status === 'healthy') return 'green';
    if (status.status === 'degraded') return 'yellow';
    return 'red';
  };

  return (
    <VStack spacing={6} align="stretch">
      {/* Header */}
      <Flex justify="space-between" align="center">
        <VStack align="start" spacing={1}>
          <Heading size="lg" fontWeight="semibold">
            System Settings
          </Heading>
          <Text color={textColor} fontSize="sm">
            Configure system-wide settings and integrations
          </Text>
        </VStack>
      </Flex>

      {/* System Status Overview */}
      <Card bg={cardBg} border="1px" borderColor={borderColor}>
        <CardHeader>
          <HStack justify="space-between">
            <Heading size="md" fontWeight="semibold">System Status</Heading>
            <IconButton
              icon={<FiRefreshCw />}
              variant="ghost"
              size="sm"
              onClick={() => queryClient.invalidateQueries({ queryKey: ['system-status'] })}
              isLoading={settingsLoading}
            />
          </HStack>
        </CardHeader>
        <CardBody>
          <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing={6}>
            <Stat>
              <Flex justify="space-between" align="center">
                <StatLabel fontSize="sm" color={textColor}>System Health</StatLabel>
                <Icon as={FiActivity} color={getSystemHealthColor()} />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                <Badge colorScheme={getSystemHealthColor()} variant="subtle">
                  {status.status || 'Unknown'}
                </Badge>
              </StatNumber>
              <StatHelpText>
                <Text fontSize="sm">Overall system status</Text>
              </StatHelpText>
            </Stat>

            <Stat>
              <Flex justify="space-between" align="center">
                <StatLabel fontSize="sm" color={textColor}>Uptime</StatLabel>
                <Icon as={FiClock} color="blue.500" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {status.uptime ? `${Math.floor(status.uptime / 3600)}h` : 'N/A'}
              </StatNumber>
              <StatHelpText>
                <Text fontSize="sm">System uptime</Text>
              </StatHelpText>
            </Stat>

            <Stat>
              <Flex justify="space-between" align="center">
                <StatLabel fontSize="mm" color={textColor}>Memory</StatLabel>
                <Icon as={FiCpu} color="purple.500" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {status.memory ? `${Math.round(status.memory.heapUsed / 1024 / 1024)}MB` : 'N/A'}
              </StatNumber>
              <StatHelpText>
                <Text fontSize="sm">Memory usage</Text>
              </StatHelpText>
            </Stat>

            <Stat>
              <Flex justify="space-between" align="center">
                <StatLabel fontSize="sm" color={textColor}>Services</StatLabel>
                <Icon as={FiWifi} color="green.500" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {status.services ? Object.values(status.services).filter(s => s === 'connected').length : 0}
              </StatNumber>
              <StatHelpText>
                <Text fontSize="sm">Connected services</Text>
              </StatHelpText>
            </Stat>
          </SimpleGrid>
        </CardBody>
      </Card>

      {/* Settings Tabs */}
      <Card bg={cardBg} border="1px" borderColor={borderColor}>
        <CardBody>
          <Tabs index={activeTab} onChange={setActiveTab}>
            <TabList>
              <Tab>General</Tab>
              <Tab>Notifications</Tab>
              <Tab>Security</Tab>
              <Tab>API Keys</Tab>
              <Tab>Database</Tab>
              <Tab>Performance</Tab>
            </TabList>

            <TabPanels>
              {/* General Settings */}
              <TabPanel>
                <VStack spacing={6} align="stretch">
                  <GeneralSettings
                    settings={settings}
                    onSave={handleSaveSettings}
                    isLoading={isSaving}
                  />
                </VStack>
              </TabPanel>

              {/* Notification Settings */}
              <TabPanel>
                <VStack spacing={6} align="stretch">
                  <NotificationSettings
                    settings={settings}
                    onSave={handleSaveSettings}
                    onTest={handleTestNotification}
                    isLoading={isSaving}
                  />
                </VStack>
              </TabPanel>

              {/* Security Settings */}
              <TabPanel>
                <VStack spacing={6} align="stretch">
                  <SecuritySettings
                    settings={settings}
                    onSave={handleSaveSettings}
                    isLoading={isSaving}
                  />
                </VStack>
              </TabPanel>

              {/* API Keys */}
              <TabPanel>
                <VStack spacing={6} align="stretch">
                  <ApiKeysManagement
                    apiKeys={apiKeys}
                    onRefresh={() => queryClient.invalidateQueries({ queryKey: ['api-keys'] })}
                  />
                </VStack>
              </TabPanel>

              {/* Database Settings */}
              <TabPanel>
                <VStack spacing={6} align="stretch">
                  <DatabaseSettings
                    settings={settings}
                    onSave={handleSaveSettings}
                    isLoading={isSaving}
                  />
                </VStack>
              </TabPanel>

              {/* Performance Settings */}
              <TabPanel>
                <VStack spacing={6} align="stretch">
                  <PerformanceSettings
                    settings={settings}
                    onSave={handleSaveSettings}
                    isLoading={isSaving}
                  />
                </VStack>
              </TabPanel>
            </TabPanels>
          </Tabs>
        </CardBody>
      </Card>
    </VStack>
  );
};

// General Settings Component
const GeneralSettings = ({ settings, onSave, isLoading }) => {
  const [formData, setFormData] = useState({
    platform_name: settings.platform_name || 'Unified DevSecOps Sentinel',
    support_email: settings.support_email || 'support@devsecops.com',
    max_file_size: settings.max_file_size || 50,
    default_scan_timeout: settings.default_scan_timeout || 300,
    retention_days: settings.retention_days || 30,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave('general', formData);
  };

  return (
    <form onSubmit={handleSubmit}>
      <VStack spacing={6} align="stretch">
        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6}>
          <FormControl>
            <FormLabel>Platform Name</FormLabel>
            <Input
              value={formData.platform_name}
              onChange={(e) => setFormData({ ...formData, platform_name: e.target.value })}
              placeholder="Unified DevSecOps Sentinel"
            />
          </FormControl>

          <FormControl>
            <FormLabel>Support Email</FormLabel>
            <Input
              value={formData.support_email}
              onChange={(e) => setFormData({ ...formData, support_email: e.target.value })}
              type="email"
              placeholder="support@devsecops.com"
            />
          </FormControl>

          <FormControl>
            <FormLabel>Max File Size (MB)</FormLabel>
            <Slider
              value={formData.max_file_size}
              onChange={(value) => setFormData({ ...formData, max_file_size: value })}
              min={1}
              max={100}
              step={1}
            >
              <SliderTrack>
                <SliderFilledTrack />
              </SliderTrack>
              <SliderThumb />
            </Slider>
            <Text fontSize="sm" color="gray.500">
              {formData.max_file_size} MB
            </Text>
          </FormControl>

          <FormControl>
            <FormLabel>Default Scan Timeout (seconds)</FormLabel>
            <Slider
              value={formData.default_scan_timeout}
              onChange={(value) => setFormData({ ...formData, default_scan_timeout: value })}
              min={30}
              max={1800}
              step={30}
            >
              <SliderTrack>
                <SliderFilledTrack />
              </SliderTrack>
              <SliderThumb />
            </Slider>
            <Text fontSize="sm" color="gray.500">
              {formData.default_scan_timeout} seconds
            </Text>
          </FormControl>

          <FormControl>
            <FormLabel>Data Retention Days</FormLabel>
            <Slider
              value={formData.retention_days}
              onChange={(value) => setFormData({ ...formData, retention_days: value })}
              min={7}
              max={365}
              step={1}
            >
              <SliderTrack>
                <SliderFilledTrack />
              </SliderTrack>
              <SliderThumb />
            </Slider>
            <Text fontSize="sm" color="gray.500">
              {formData.retention_days} days
            </Text>
          </FormControl>
        </SimpleGrid>

        <HStack justify="end" spacing={4}>
          <Button
            type="submit"
            colorScheme="blue"
            isLoading={isLoading}
            leftIcon={<FiSave />}
          >
            Save Settings
          </Button>
        </HStack>
      </VStack>
    </form>
  );
};

// Notification Settings Component
const NotificationSettings = ({ settings, onSave, onTest, isLoading }) => {
  const [formData, setFormData] = useState({
    email_enabled: settings.email_enabled || false,
    smtp_host: settings.smtp_host || '',
    smtp_port: settings.smtp_port || 587,
    smtp_user: settings.smtp_user || '',
    smtp_secure: settings.smtp_secure || false,
    slack_enabled: settings.slack_enabled || false,
    slack_webhook_url: settings.slack_webhook_url || '',
    slack_channel: settings.slack_channel || '#alerts',
    discord_enabled: settings.discord_enabled || false,
    discord_webhook_url: settings.discord_webhook_url || '',
    webhook_enabled: settings.webhook_enabled || false,
    webhook_url: settings.webhook_url || '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave('notifications', formData);
  };

  const handleTest = () => {
    const channels = [];
    if (formData.email_enabled) channels.push('email');
    if (formData.slack_enabled) channels.push('slack');
    if (formData.discord_enabled) channels.push('discord');
    if (formData.webhook_enabled) channels.push('webhook');
    
    if (channels.length > 0) {
      onTest({ channels });
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <VStack spacing={6} align="stretch">
        {/* Email Settings */}
        <Card>
          <CardHeader>
            <HStack justify="space-between">
              <Heading size="md" fontWeight="semibold">Email Notifications</Heading>
              <Switch
                isChecked={formData.email_enabled}
                onChange={(e) => setFormData({ ...formData, email_enabled: e.target.checked })}
              />
            </HStack>
          </CardHeader>
          <CardBody>
            <VStack spacing={4} align="stretch">
              <FormControl>
                <FormLabel>SMTP Host</FormLabel>
                <Input
                  value={formData.smtp_host}
                  onChange={(e) => setFormData({ ...formData, smtp_host: e.target.value })}
                  placeholder="smtp.gmail.com"
                  isDisabled={!formData.email_enabled}
                />
              </FormControl>

              <HStack spacing={4}>
                <FormControl>
                  <FormLabel>Port</FormLabel>
                  <Input
                    value={formData.smtp_port}
                    onChange={(e) => setFormData({ ...formData, smtp_port: parseInt(e.target.value) })}
                    type="number"
                    placeholder="587"
                    isDisabled={!formData.email_enabled}
                  />
                </FormControl>

                <FormControl>
                  <FormLabel>Secure</FormLabel>
                  <Switch
                    isChecked={formData.smtp_secure}
                    onChange={(e) => setFormData({ ...formData, smtp_secure: e.target.checked })}
                    isDisabled={!formData.email_enabled}
                  />
                </FormControl>
              </HStack>

              <FormControl>
                <FormLabel>Username</FormLabel>
                <Input
                  value={formData.smtp_user}
                  onChange={(e) => setFormData({ ...formData, smtp_user: e.target.value })}
                  placeholder="your-email@gmail.com"
                  isDisabled={!formData.email_enabled}
                />
              </FormControl>

              <FormControl>
                <FormLabel>Password</FormLabel>
                <Input
                  type="password"
                  placeholder="••••••••"
                  isDisabled={!formData.email_enabled}
                />
              </FormControl>
            </VStack>
          </CardBody>
        </Card>

        {/* Slack Settings */}
        <Card>
          <CardHeader>
            <HStack justify="space-between">
              <Heading size="md" fontWeight="semibold">Slack Notifications</Heading>
              <Switch
                isChecked={formData.slack_enabled}
                onChange={(e) => setFormData({ ...formData, slack_enabled: e.target.checked })}
              />
            </HStack>
          </CardHeader>
          <CardBody>
            <VStack spacing={4} align="stretch">
              <FormControl>
                <FormLabel>Webhook URL</FormLabel>
                <Input
                  value={formData.slack_webhook_url}
                  onChange={(e) => setFormData({ ...formData, slack_webhook_url: e.target.value })}
                  placeholder="https://hooks.slack.com/services/..."
                  isDisabled={!formData.slack_enabled}
                />
              </FormControl>

              <FormControl>
                <FormLabel>Default Channel</FormLabel>
                <Input
                  value={formData.slack_channel}
                  onChange={(e) => setFormData({ ...formData, slack_channel: e.target.value })}
                  placeholder="#alerts"
                  isDisabled={!formData.slack_enabled}
                />
              </FormControl>
            </VStack>
          </CardBody>
        </Card>

        {/* Discord Settings */}
        <Card>
          <CardHeader>
            <HStack justify="space-between">
              <Heading size="md" fontWeight="semibold">Discord Notifications</Heading>
              <Switch
                isChecked={formData.discord_enabled}
                onChange={(e) => setFormData({ ...formData, discord_enabled: e.target.checked })}
              />
            </HStack>
          </CardHeader>
          <CardBody>
            <VStack spacing={4} align="stretch">
              <FormControl>
                <FormLabel>Webhook URL</FormLabel>
                <Input
                  value={formData.discord_webhook_url}
                  onChange={(e) => setFormData({ ...formData, discord_webhook_url: e.target.value })}
                  placeholder="https://discord.com/api/webhooks/..."
                  isDisabled={!formData.discord_enabled}
                />
              </FormControl>
            </VStack>
          </CardBody>
        </Card>

        {/* Webhook Settings */}
        <Card>
          <CardHeader>
            <HStack justify="space-between">
              <Heading size="md" fontWeight="semibold">Webhook Notifications</Heading>
              <Switch
                isChecked={formData.webhook_enabled}
                onChange={(e) => setFormData({ ...formData, webhook_enabled: e.target.checked })}
              />
            </HStack>
          </CardHeader>
          <CardBody>
            <VStack spacing={4} align="stretch">
              <FormControl>
                <FormLabel>Webhook URL</FormLabel>
                <Input
                  value={formData.webhook_url}
                  onChange={(e) => setFormData({ ...formData, webhook_url: e.target.value })}
                  placeholder="https://your-webhook-endpoint.com/api/notifications"
                  isDisabled={!formData.webhook_enabled}
                />
              </FormControl>
            </VStack>
          </CardBody>
        </Card>

        <HStack justify="space-between" spacing={4}>
          <Button
            onClick={handleTest}
            leftIcon={<FiTest />}
            variant="outline"
          >
            Test Notifications
          </Button>
          
          <Button
            type="submit"
            colorScheme="blue"
            isLoading={isLoading}
            leftIcon={<FiSave />}
          >
            Save Settings
          </Button>
        </HStack>
      </VStack>
    </form>
  );
};

// Security Settings Component
const SecuritySettings = ({ settings, onSave, isLoading }) => {
  const [formData, setFormData] = useState({
    jwt_expiry: settings.jwt_expiry || '24h',
    api_key_expiry: settings.api_key_expiry || '365d',
    max_login_attempts: settings.max_login_attempts || 5,
    session_timeout: settings.session_timeout || 3600,
    enforce_2fa: settings.enforce_2fa || false,
    password_min_length: settings.password_min_length || 8,
    require_special_chars: settings.require_special_chars || true,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave('security', formData);
  };

  return (
    <form onSubmit={handleSubmit}>
      <VStack spacing={6} align="stretch">
        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6}>
          <FormControl>
            <FormLabel>JWT Expiry</FormLabel>
            <Select
              value={formData.jwt_expiry}
              onChange={(e) => setFormData({ ...formData, jwt_expiry: e.target.value })}
            >
              <option value="1h">1 Hour</option>
              <option value="8h">8 Hours</option>
              <option value="24h">24 Hours</option>
              <option value="7d">7 Days</option>
              <option value="30d">30 Days</option>
            </Select>
          </FormControl>

          <FormControl>
            <FormLabel>API Key Expiry</FormLabel>
            <Select
              value={formData.api_key_expiry}
              onChange={(e) => setFormData({ ...formData, api_key_expiry: e.target.value })}
            >
              <option value="30d">30 Days</option>
              <option value="90d">90 Days</option>
              <option value="365d">1 Year</option>
              <option value="never">Never</option>
            </Select>
          </FormControl>

          <FormControl>
            <FormLabel>Max Login Attempts</FormLabel>
            <Slider
              value={formData.max_login_attempts}
              onChange={(value) => setFormData({ ...formData, max_login_attempts: value })}
              min={3}
              max={10}
              step={1}
            >
              <SliderTrack>
                <SliderFilledTrack />
              </SliderTrack>
              <SliderThumb />
            </Slider>
            <Text fontSize="sm" color="gray.500">
              {formData.max_login_attempts} attempts
            </Text>
          </FormControl>

          <FormControl>
            <FormLabel>Session Timeout (seconds)</FormLabel>
            <Slider
              value={formData.session_timeout}
              onChange={(value) => setFormData({ ...formData, session_timeout: value })}
              min={900}
              max={86400}
              step={900}
            >
              <SliderTrack>
                <SliderFilledTrack />
              </SliderTrack>
              <SliderThumb />
            </Slider>
            <Text fontSize="sm" color="gray.500">
              {formData.session_timeout} seconds
            </Text>
          </FormControl>

          <FormControl>
            <FormLabel>Password Min Length</FormLabel>
            <Slider
              value={formData.password_min_length}
              onChange={(value) => setFormData({ ...formData, password_min_length: value })}
              min={6}
              max={32}
              step={1}
            >
              <SliderTrack>
                <SliderFilledTrack />
              </SliderTrack>
              <SliderThumb />
            </Slider>
            <Text fontSize="sm" color="gray.500">
              {formData.password_min_length} characters
            </Text>
          </FormControl>

          <FormControl display="flex" alignItems="center">
            <FormLabel mb="0">Enforce 2FA</FormLabel>
            <Switch
              isChecked={formData.enforce_2fa}
              onChange={(e) => setFormData({ ...formData, enforce_2fa: e.target.checked })}
              ml="auto"
            />
          </FormControl>

          <FormControl display="flex" alignItems="center">
            <FormLabel mb="0">Require Special Characters</FormLabel>
            <Switch
              isChecked={formData.require_special_chars}
              onChange={(e) => setFormData({ ...formData, require_special_chars: e.target.checked })}
              ml="auto"
            />
          </FormControl>
        </SimpleGrid>

        <HStack justify="end" spacing={4}>
          <Button
            type="submit"
            colorScheme="blue"
            isLoading={isLoading}
            leftIcon={<FiSave />}
          >
            Save Settings
          </Button>
        </HStack>
      </VStack>
    </form>
  );
};

// API Keys Management Component
const ApiKeysManagement = ({ apiKeys, onRefresh }) => {
  const { isOpen: isCreateModalOpen, onOpen: onOpenCreateModal, onClose: onCloseCreateModal } = useDisclosure();
  
  return (
    <VStack spacing={6} align="stretch">
      <HStack justify="space-between">
        <Heading size="md" fontWeight="semibold">API Keys</Heading>
        <Button
          leftIcon={<FiPlus />}
          colorScheme="blue"
          onClick={onOpenCreateModal}
        >
          Create API Key
        </Button>
      </HStack>

      <TableContainer>
        <Table variant="simple">
          <Thead>
            <Tr>
              <Th>Name</Th>
              <Th>Project</Th>
              <Th>Created</Th>
              <Th>Last Used</Th>
              <Th>Status</Th>
              <Th>Actions</Th>
            </Tr>
          </Thead>
          <Tbody>
            {apiKeys.map((apiKey) => (
              <Tr key={apiKey.id}>
                <Td>
                  <VStack align="start" spacing={1}>
                    <Text fontWeight="medium">{apiKey.name}</Text>
                    <Text fontSize="xs" color="gray.500">
                      {apiKey.api_key.substring(0, 8)}...
                    </Text>
                  </VStack>
                </Td>
                <Td>
                  <Text fontSize="sm">{apiKey.project_name || 'N/A'}</Text>
                </Td>
                <Td>
                  <Text fontSize="sm">
                    {formatDistanceToNow(new Date(apiKey.created_at), { addSuffix: true })}
                  </Text>
                </Td>
                <Td>
                  <Text fontSize="sm">
                    {apiKey.last_used_at 
                      ? formatDistanceToNow(new Date(apiKey.last_used_at), { addSuffix: true })
                      : 'Never'
                    }
                  </Text>
                </Td>
                <Td>
                  <Badge colorScheme={apiKey.active ? 'green' : 'red'} variant="subtle">
                    {apiKey.active ? 'Active' : 'Inactive'}
                  </Badge>
                </Td>
                <Td>
                  <HStack spacing={2}>
                    <IconButton
                      icon={<FiRefreshCw />}
                      variant="ghost"
                      size="sm"
                      aria-label="Regenerate API key"
                    />
                    <IconButton
                      icon={<FiTrash2 />}
                      variant="ghost"
                      size="sm"
                      colorScheme="red"
                      aria-label="Revoke API key"
                    />
                  </HStack>
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      </TableContainer>

      {/* Create API Key Modal */}
      <Modal isOpen={isCreateModalOpen} onClose={onCloseCreateModal}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Create API Key</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack spacing={4}>
              <Text>API key creation functionality would be implemented here.</Text>
            </VStack>
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" onClick={onCloseCreateModal}>
              Cancel
            </Button>
            <Button colorScheme="blue">
              Create Key
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </VStack>
  );
};

// Placeholder components for other settings
const DatabaseSettings = ({ settings, onSave, isLoading }) => (
  <VStack spacing={6} align="stretch">
    <Alert status="info">
      <AlertIcon />
      Database settings would be implemented here
    </Alert>
  </VStack>
);

const PerformanceSettings = ({ settings, onSave, isLoading }) => (
  <VStack spacing={6} align="stretch">
    <Alert status="info">
      <AlertIcon />
      Performance settings would be implemented here
    </Alert>
  </VStack>
);

export default SettingsPage;
