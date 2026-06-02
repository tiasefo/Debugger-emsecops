'use client';

import { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  GridItem,
  Heading,
  Text,
  VStack,
  HStack,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  StatArrow,
  Card,
  CardHeader,
  CardBody,
  Progress,
  Badge,
  Icon,
  Spinner,
  Alert,
  AlertIcon,
  Flex,
  SimpleGrid,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  TableContainer,
  Button,
  useColorMode,
  useColorModeValue,
} from '@chakra-ui/react';
import {
  FiActivity,
  FiUsers,
  FiFolder,
  FiSearch,
  FiShield,
  FiDatabase,
  FiAlertTriangle,
  FiCheckCircle,
  FiTrendingUp,
  FiTrendingDown,
  FiClock,
  FiCpu,
  FiHardDrive,
  FiWifi,
  FiWifiOff,
  FiRefreshCw,
} from 'react-icons/fi';
import { useQuery } from '@tanstack/react-query';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { api } from '@/lib/api';
import { formatDistanceToNow } from 'date-fns';

const SentinelDashboard = () => {
  const [refreshInterval, setRefreshInterval] = useState(30000); // 30 seconds
  
  // Fetch system health
  const { data: healthData, isLoading: healthLoading, refetch: refetchHealth } = useQuery({
    queryKey: ['system-health'],
    queryFn: () => api.get('/health'),
    refetchInterval: refreshInterval,
  });

  // Fetch dashboard stats
  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => api.get('/api/v1/dashboard/stats'),
    refetchInterval: refreshInterval,
  });

  // Fetch recent scans
  const { data: recentScans } = useQuery({
    queryKey: ['recent-scans'],
    queryFn: () => api.get('/api/v1/scans?limit=10&sort=created_at:desc'),
    refetchInterval: refreshInterval,
  });

  // Fetch active incidents
  const { data: incidents } = useQuery({
    queryKey: ['active-incidents'],
    queryFn: () => api.get('/api/v1/incidents?status=open&limit=10'),
    refetchInterval: refreshInterval,
  });

  const { colorMode } = useColorMode();
  const cardBg = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  const textColor = useColorModeValue('gray.700', 'gray.200');

  // Mock data for charts (replace with real API calls)
  const metricsData = [
    { time: '00:00', value: 1000 },
    { time: '04:00', value: 1200 },
    { time: '08:00', value: 1800 },
    { time: '12:00', value: 2200 },
    { time: '16:00', value: 1900 },
    { time: '20:00', value: 1400 },
    { time: '24:00', value: 1100 },
  ];

  const scansData = [
    { date: 'Mon', completed: 45, failed: 5 },
    { date: 'Tue', completed: 52, failed: 3 },
    { date: 'Wed', completed: 48, failed: 7 },
    { date: 'Thu', completed: 61, failed: 4 },
    { date: 'Fri', completed: 55, failed: 6 },
    { date: 'Sat', completed: 38, failed: 2 },
    { date: 'Sun', completed: 42, failed: 3 },
  ];

  const severityData = [
    { name: 'Critical', value: incidents?.incidents?.filter(i => i.severity === 'critical').length || 0, color: '#ef4444' },
    { name: 'High', value: incidents?.incidents?.filter(i => i.severity === 'high').length || 0, color: '#f59e0b' },
    { name: 'Medium', value: incidents?.incidents?.filter(i => i.severity === 'medium').length || 0, color: '#3b82f6' },
    { name: 'Low', value: incidents?.incidents?.filter(i => i.severity === 'low').length || 0, color: '#10b981' },
  ];

  const getServiceStatus = (serviceName) => {
    const service = healthData?.services?.[serviceName];
    if (!service) return { status: 'unknown', color: 'gray' };
    
    return {
      status: service === 'connected' ? 'online' : 'offline',
      color: service === 'connected' ? 'green' : 'red'
    };
  };

  const getSeverityColor = (severity) => {
    const colors = {
      critical: 'red',
      high: 'orange',
      medium: 'blue',
      low: 'green',
      info: 'gray',
    };
    return colors[severity] || 'gray';
  };

  if (healthLoading || statsLoading) {
    return (
      <Flex align="center" justify="center" minH="400px">
        <VStack spacing={4}>
          <Spinner size="xl" />
          <Text>Loading dashboard...</Text>
        </VStack>
      </Flex>
    );
  }

  return (
    <VStack spacing={6} align="stretch">
      {/* Header */}
      <Flex justify="space-between" align="center">
        <VStack align="start" spacing={1}>
          <Heading size="lg" fontWeight="semibold">
            Unified DevSecOps Sentinel
          </Heading>
          <Text color={textColor} fontSize="sm">
            Real-time system overview and monitoring
          </Text>
        </VStack>
        
        <HStack spacing={3}>
          <Button
            leftIcon={<FiRefreshCw />}
            onClick={() => refetchHealth()}
            variant="outline"
            size="sm"
          >
            Refresh
          </Button>
        </HStack>
      </Flex>

      {/* System Status Alert */}
      {healthData?.status !== 'healthy' && (
        <Alert status="warning" borderRadius="md">
          <AlertIcon />
          <Box>
            <Text fontWeight="medium">System Status: {healthData?.status}</Text>
            <Text fontSize="sm" color={textColor}>
              Some services may be experiencing issues. Check the service status below.
            </Text>
          </Box>
        </Alert>
      )}

      {/* Key Metrics */}
      <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing={6}>
        <Card bg={cardBg} border="1px" borderColor={borderColor}>
          <CardBody>
            <Stat>
              <Flex justify="space-between" align="center">
                <StatLabel fontSize="sm" color={textColor}>Active Tenants</StatLabel>
                <Icon as={FiUsers} color="blue.500" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {statsData?.stats?.activeTenants || 0}
              </StatNumber>
              <StatHelpText>
                <HStack spacing={1}>
                  <StatArrow type="increase" />
                  <Text fontSize="sm">12% from last month</Text>
                </HStack>
              </StatHelpText>
            </Stat>
          </CardBody>
        </Card>

        <Card bg={cardBg} border="1px" borderColor={borderColor}>
          <CardBody>
            <Stat>
              <Flex justify="space-between" align="center">
                <StatLabel fontSize="sm" color={textColor}>Projects</StatLabel>
                <Icon as={FiFolder} color="purple.500" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {statsData?.stats?.totalProjects || 0}
              </StatNumber>
              <StatHelpText>
                <HStack spacing={1}>
                  <StatArrow type="increase" />
                  <Text fontSize="sm">8 new this week</Text>
                </HStack>
              </StatHelpText>
            </Stat>
          </CardBody>
        </Card>

        <Card bg={cardBg} border="1px" borderColor={borderColor}>
          <CardBody>
            <Stat>
              <Flex justify="space-between" align="center">
                <StatLabel fontSize="sm" color={textColor}>Scans Today</StatLabel>
                <Icon as={FiSearch} color="green.500" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {statsData?.stats?.scansToday || 0}
              </StatNumber>
              <StatHelpText>
                <HStack spacing={1}>
                  <StatArrow type="increase" />
                  <Text fontSize="sm">23% increase</Text>
                </HStack>
              </StatHelpText>
            </Stat>
          </CardBody>
        </Card>

        <Card bg={cardBg} border="1px" borderColor={borderColor}>
          <CardBody>
            <Stat>
              <Flex justify="space-between" align="center">
                <StatLabel fontSize="sm" color={textColor}>Active Alerts</StatLabel>
                <Icon as={FiAlertTriangle} color="orange.500" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {statsData?.stats?.activeAlerts || 0}
              </StatNumber>
              <StatHelpText>
                <HStack spacing={1}>
                  <StatArrow type="decrease" />
                  <Text fontSize="sm">5% from yesterday</Text>
                </HStack>
              </StatHelpText>
            </Stat>
          </CardBody>
        </Card>
      </SimpleGrid>

      {/* Charts Row */}
      <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={6}>
        {/* Metrics Chart */}
        <Card bg={cardBg} border="1px" borderColor={borderColor}>
          <CardHeader>
            <Heading size="md" fontWeight="semibold">System Metrics</Heading>
          </CardHeader>
          <CardBody>
            <Box h="300px">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={metricsData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="time" />
                  <YAxis />
                  <Tooltip />
                  <Area 
                    type="monotone" 
                    dataKey="value" 
                    stroke="#3b82f6" 
                    fill="#3b82f6" 
                    fillOpacity={0.3}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </Box>
          </CardBody>
        </Card>

        {/* Scans Chart */}
        <Card bg={cardBg} border="1px" borderColor={borderColor}>
          <CardHeader>
            <Heading size="md" fontWeight="semibold">Weekly Scans</Heading>
          </CardHeader>
          <CardBody>
            <Box h="300px">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={scansData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="completed" fill="#10b981" />
                  <Bar dataKey="failed" fill="#ef4444" />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </CardBody>
        </Card>
      </SimpleGrid>

      {/* Service Status and Incidents */}
      <SimpleGrid columns={{ base: 1, lg: 3 }} spacing={6}>
        {/* Service Status */}
        <Card bg={cardBg} border="1px" borderColor={borderColor}>
          <CardHeader>
            <Heading size="md" fontWeight="semibold">Service Status</Heading>
          </CardHeader>
          <CardBody>
            <VStack spacing={4} align="stretch">
              {[
                { name: 'Database', icon: FiDatabase, service: 'database' },
                { name: 'Redis', icon: FiCpu, service: 'redis' },
                { name: 'Ingest API', icon: FiWifi, service: 'ingest' },
                { name: 'Security Analyzer', icon: FiShield, service: 'security' },
                { name: 'Rules Engine', icon: FiActivity, service: 'rules' },
                { name: 'Notifier', icon: FiBell, service: 'notifier' },
              ].map(({ name, icon: Icon, service }) => {
                const status = getServiceStatus(service);
                return (
                  <HStack key={service} justify="space-between">
                    <HStack spacing={3}>
                      <Icon as={Icon} color={status.color === 'green' ? 'green.500' : 'red.500'} />
                      <Text fontSize="sm" fontWeight="medium">{name}</Text>
                    </HStack>
                    <Badge 
                      colorScheme={status.color}
                      variant="subtle"
                      fontSize="xs"
                    >
                      {status.status}
                    </Badge>
                  </HStack>
                );
              })}
            </VStack>
          </CardBody>
        </Card>

        {/* Recent Scans */}
        <Card bg={cardBg} border="1px" borderColor={borderColor}>
          <CardHeader>
            <Heading size="md" fontWeight="semibold">Recent Scans</Heading>
          </CardHeader>
          <CardBody>
            <VStack spacing={3} align="stretch">
              {recentScans?.scans?.slice(0, 5).map((scan) => (
                <HStack key={scan.id} justify="space-between">
                  <VStack align="start" spacing={1}>
                    <Text fontSize="sm" fontWeight="medium">{scan.projectName}</Text>
                    <Text fontSize="xs" color={textColor}>
                      {formatDistanceToNow(new Date(scan.createdAt), { addSuffix: true })}
                    </Text>
                  </VStack>
                  <HStack spacing={2}>
                    <Badge 
                      colorScheme={scan.status === 'completed' ? 'green' : scan.status === 'failed' ? 'red' : 'yellow'}
                      variant="subtle"
                      fontSize="xs"
                    >
                      {scan.status}
                    </Badge>
                    <Text fontSize="xs" color={textColor}>
                      {scan.findingsCount} findings
                    </Text>
                  </HStack>
                </HStack>
              ))}
            </VStack>
          </CardBody>
        </Card>

        {/* Active Incidents */}
        <Card bg={cardBg} border="1px" borderColor={borderColor}>
          <CardHeader>
            <Heading size="md" fontWeight="semibold">Active Incidents</Heading>
          </CardHeader>
          <CardBody>
            <VStack spacing={3} align="stretch">
              {incidents?.incidents?.slice(0, 5).map((incident) => (
                <HStack key={incident.id} justify="space-between">
                  <VStack align="start" spacing={1}>
                    <Text fontSize="sm" fontWeight="medium">{incident.title}</Text>
                    <Text fontSize="xs" color={textColor}>
                      {formatDistanceToNow(new Date(incident.createdAt), { addSuffix: true })}
                    </Text>
                  </VStack>
                  <Badge 
                    colorScheme={getSeverityColor(incident.severity)}
                    variant="subtle"
                    fontSize="xs"
                  >
                    {incident.severity}
                  </Badge>
                </HStack>
              ))}
            </VStack>
          </CardBody>
        </Card>
      </SimpleGrid>

      {/* Incident Severity Distribution */}
      <Card bg={cardBg} border="1px" borderColor={borderColor}>
        <CardHeader>
          <Heading size="md" fontWeight="semibold">Incident Severity Distribution</Heading>
        </CardHeader>
        <CardBody>
          <Box h="300px">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={severityData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {severityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Box>
        </CardBody>
      </Card>
    </VStack>
  );
};

export default SentinelDashboard;
