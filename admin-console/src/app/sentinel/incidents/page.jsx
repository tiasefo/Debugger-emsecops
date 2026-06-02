'use client';

import { useState } from 'react';
import {
  Box,
  VStack,
  HStack,
  Heading,
  Text,
  Button,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  TableContainer,
  Card,
  CardHeader,
  CardBody,
  Badge,
  IconButton,
  Input,
  Select,
  Flex,
  useColorModeValue,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  FormControl,
  FormLabel,
  Textarea,
  useDisclosure,
  AlertDialog,
  AlertDialogBody,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogContent,
  AlertDialogOverlay,
  Spinner,
  Alert,
  AlertIcon,
  SimpleGrid,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  Progress,
  Tooltip,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Accordion,
  AccordionItem,
  AccordionButton,
  AccordionPanel,
  AccordionIcon,
  Code,
  HStack,
  Tag,
  TagLabel,
  TagLeftIcon,
  Divider,
  Textarea as ChakraTextarea,
} from '@chakra-ui/react';
import {
  FiPlus,
  FiSearch,
  FiFilter,
  FiActivity,
  FiAlertTriangle,
  FiTrendingUp,
  FiTrendingDown,
  FiEye,
  FiSettings,
  FiCheckCircle,
  FiXCircle,
  FiClock,
  FiUser,
  FiMessageSquare,
  FiExternalLink,
  FiChevronRight,
  FiChevronDown,
  FiBell,
  FiZap,
} from 'react-icons/fi';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { api } from '@/lib/api';

const IncidentsPage = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterSeverity, setFilterSeverity] = useState('all');
  const [filterProject, setFilterProject] = useState('all');
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [isResolveDialogOpen, setIsResolveDialogOpen] = useState(false);
  const [resolutionNote, setResolutionNote] = useState('');
  
  const { isOpen: isDetailsModalOpen, onOpen: onOpenDetailsModal, onClose: onCloseDetailsModal } = useDisclosure();
  const cancelRef = React.useRef();
  
  const queryClient = useQueryClient();
  
  const cardBg = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  const textColor = useColorModeValue('gray.700', 'gray.200');

  // Fetch incidents
  const { data: incidentsData, isLoading, error } = useQuery({
    queryKey: ['incidents', { search: searchTerm, status: filterStatus, severity: filterSeverity, project: filterProject }],
    queryFn: () => api.get('/api/v1/incidents', {
      params: {
        search: searchTerm,
        status: filterStatus === 'all' ? undefined : filterStatus,
        severity: filterSeverity === 'all' ? undefined : filterSeverity,
        project_id: filterProject === 'all' ? undefined : filterProject,
      },
    }),
  });

  // Fetch projects for filter
  const { data: projectsData } = useQuery({
    queryKey: ['projects'],
    queryFn: () => api.get('/api/v1/projects'),
  });

  // Fetch incident statistics
  const { data: statsData } = useQuery({
    queryKey: ['incident-stats'],
    queryFn: () => api.get('/api/v1/incidents/stats'),
  });

  // Update incident mutation
  const updateIncidentMutation = useMutation({
    mutationFn: ({ id, data }) => api.put(`/api/v1/incidents/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
      queryClient.invalidateQueries({ queryKey: ['incident-stats'] });
      setIsResolveDialogOpen(false);
      setSelectedIncident(null);
      setResolutionNote('');
    },
  });

  const incidents = incidentsData?.incidents || [];
  const projects = projectsData?.projects || [];
  const stats = statsData?.stats || {};

  const filteredIncidents = incidents.filter(incident => {
    const matchesSearch = incident.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         incident.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         incident.rule_name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || incident.status === filterStatus;
    const matchesSeverity = filterSeverity === 'all' || incident.severity === filterSeverity;
    const matchesProject = filterProject === 'all' || incident.project_id === filterProject;
    return matchesSearch && matchesStatus && matchesSeverity && matchesProject;
  });

  const handleUpdateIncidentStatus = (status, note = '') => {
    if (selectedIncident) {
      updateIncidentMutation.mutate({
        id: selectedIncident.id,
        data: { status, resolution_note: note, resolved_by: 'admin' }
      });
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      open: 'red',
      acknowledged: 'orange',
      resolved: 'green',
      closed: 'gray',
    };
    return colors[status] || 'gray';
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

  const getStatusIcon = (status) => {
    const icons = {
      open: FiAlertTriangle,
      acknowledged: FiClock,
      resolved: FiCheckCircle,
      closed: FiXCircle,
    };
    return icons[status] || FiAlertTriangle;
  };

  if (error) {
    return (
      <Alert status="error">
        <AlertIcon />
        Failed to load incidents. Please try again.
      </Alert>
    );
  }

  return (
    <VStack spacing={6} align="stretch">
      {/* Header */}
      <Flex justify="space-between" align="center">
        <VStack align="start" spacing={1}>
          <Heading size="lg" fontWeight="semibold">
            Incident Management
          </Heading>
          <Text color={textColor} fontSize="sm">
            Monitor and manage security incidents and alerts
          </Text>
        </VStack>
      </Flex>

      {/* Statistics */}
      <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing={6}>
        <Card bg={cardBg} border="1px" borderColor={borderColor}>
          <CardBody>
            <Stat>
              <Flex justify="space-between" align="center">
                <StatLabel fontSize="sm" color={textColor}>Total Incidents</StatLabel>
                <Icon as={FiActivity} color="blue.500" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {stats.totalIncidents || 0}
              </StatNumber>
              <StatHelpText>
                <HStack spacing={1}>
                  <FiTrendingUp />
                  <Text fontSize="sm">15% from last week</Text>
                </HStack>
              </StatHelpText>
            </Stat>
          </CardBody>
        </Card>

        <Card bg={cardBg} border="1px" borderColor={borderColor}>
          <CardBody>
            <Stat>
              <Flex justify="space-between" align="center">
                <StatLabel fontSize="sm" color={textColor}>Open Incidents</StatLabel>
                <Icon as={FiAlertTriangle} color="red.500" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {stats.openIncidents || 0}
              </StatNumber>
              <StatHelpText>
                <Text fontSize="sm">Require attention</Text>
              </StatHelpText>
            </Stat>
          </CardBody>
        </Card>

        <Card bg={cardBg} border="1px" borderColor={borderColor}>
          <CardBody>
            <Stat>
              <Flex justify="space-between" align="center">
                <StatLabel fontSize="sm" color={textColor}>Critical</StatLabel>
                <Icon as={FiZap} color="red.500" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {stats.criticalIncidents || 0}
              </StatNumber>
              <StatHelpText>
                <Text fontSize="sm">High priority</Text>
              </StatHelpText>
            </Stat>
          </CardBody>
        </Card>

        <Card bg={cardBg} border="1px" borderColor={borderColor}>
          <CardBody>
            <Stat>
              <Flex justify="space-between" align="center">
                <StatLabel fontSize="sm" color={textColor}>Avg Resolution</StatLabel>
                <Icon as={FiClock} color="green.500" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {stats.avgResolutionTime || 0}h
              </StatNumber>
              <StatHelpText>
                <HStack spacing={1}>
                  <FiTrendingDown />
                  <Text fontSize="sm">12% faster</Text>
                </HStack>
              </StatHelpText>
            </Stat>
          </CardBody>
        </Card>
      </SimpleGrid>

      {/* Filters */}
      <Card bg={cardBg} border="1px" borderColor={borderColor}>
        <CardBody>
          <HStack spacing={4} flexWrap="wrap">
            <HStack spacing={2} flex="1" minW="200px">
              <Icon as={FiSearch} color={textColor} />
              <Input
                placeholder="Search incidents..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                variant="outline"
              />
            </HStack>
            
            <Select
              placeholder="Filter by project"
              value={filterProject}
              onChange={(e) => setFilterProject(e.target.value)}
              w="200px"
            >
              <option value="all">All Projects</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </Select>
            
            <Select
              placeholder="Filter by status"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              w="150px"
            >
              <option value="all">All Status</option>
              <option value="open">Open</option>
              <option value="acknowledged">Acknowledged</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </Select>

            <Select
              placeholder="Filter by severity"
              value={filterSeverity}
              onChange={(e) => setFilterSeverity(e.target.value)}
              w="150px"
            >
              <option value="all">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </Select>
          </HStack>
        </CardBody>
      </Card>

      {/* Incidents Table */}
      <Card bg={cardBg} border="1px" borderColor={borderColor}>
        <CardHeader>
          <Heading size="md" fontWeight="semibold">
            Incidents ({filteredIncidents.length})
          </Heading>
        </CardHeader>
        <CardBody>
          {isLoading ? (
            <Flex justify="center" py={8}>
              <Spinner size="xl" />
            </Flex>
          ) : (
            <TableContainer>
              <Table variant="simple">
                <Thead>
                  <Tr>
                    <Th>Incident</Th>
                    <Th>Project</Th>
                    <Th>Severity</Th>
                    <Th>Status</Th>
                    <Th>Rule</Th>
                    <Th>Created</Th>
                    <Th>Duration</Th>
                    <Th>Actions</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {filteredIncidents.map((incident) => (
                    <Tr key={incident.id}>
                      <Td>
                        <VStack align="start" spacing={1}>
                          <Text fontWeight="medium">{incident.title}</Text>
                          {incident.description && (
                            <Text fontSize="xs" color={textColor} opacity={0.7} noOfLines={1}>
                              {incident.description}
                            </Text>
                          )}
                        </VStack>
                      </Td>
                      <Td>
                        <Text fontSize="sm">{incident.project_name || 'N/A'}</Text>
                      </Td>
                      <Td>
                        <Badge
                          colorScheme={getSeverityColor(incident.severity)}
                          variant="subtle"
                        >
                          {incident.severity}
                        </Badge>
                      </Td>
                      <Td>
                        <HStack spacing={2}>
                          <Icon
                            as={getStatusIcon(incident.status)}
                            color={`${getStatusColor(incident.status)}.500`}
                            fontSize="14"
                          />
                          <Badge
                            colorScheme={getStatusColor(incident.status)}
                            variant="subtle"
                          >
                            {incident.status}
                          </Badge>
                        </HStack>
                      </Td>
                      <Td>
                        <Text fontSize="sm">{incident.rule_name || 'N/A'}</Text>
                      </Td>
                      <Td>
                        <Text fontSize="sm">
                          {formatDistanceToNow(new Date(incident.created_at), { addSuffix: true })}
                        </Text>
                      </Td>
                      <Td>
                        <Text fontSize="sm">
                          {incident.resolved_at 
                            ? formatDistanceToNow(
                                new Date(incident.resolved_at), 
                                { addSuffix: false }
                              )
                            : formatDistanceToNow(new Date(incident.created_at), { addSuffix: false })
                          }
                        </Text>
                      </Td>
                      <Td>
                        <HStack spacing={2}>
                          <Tooltip label="View details" placement="top">
                            <IconButton
                              icon={<FiEye />}
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedIncident(incident);
                                onOpenDetailsModal();
                              }}
                            />
                          </Tooltip>
                          
                          {incident.status === 'open' && (
                            <Tooltip label="Acknowledge" placement="top">
                              <IconButton
                                icon={<FiClock />}
                                variant="ghost"
                                size="sm"
                                colorScheme="orange"
                                onClick={() => {
                                  setSelectedIncident(incident);
                                  handleUpdateIncidentStatus('acknowledged');
                                }}
                                isLoading={updateIncidentMutation.isPending}
                              />
                            </Tooltip>
                          )}
                          
                          {(incident.status === 'open' || incident.status === 'acknowledged') && (
                            <Tooltip label="Resolve" placement="top">
                              <IconButton
                                icon={<FiCheckCircle />}
                                variant="ghost"
                                size="sm"
                                colorScheme="green"
                                onClick={() => {
                                  setSelectedIncident(incident);
                                  setIsResolveDialogOpen(true);
                                }}
                              />
                            </Tooltip>
                          )}
                        </HStack>
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </TableContainer>
          )}
        </CardBody>
      </Card>

      {/* Incident Details Modal */}
      <Modal isOpen={isDetailsModalOpen} onClose={onCloseDetailsModal} size="4xl">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Incident Details</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            {selectedIncident && (
              <IncidentDetails incident={selectedIncident} />
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" onClick={onCloseDetailsModal}>
              Close
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Resolve Incident Dialog */}
      <AlertDialog
        isOpen={isResolveDialogOpen}
        leastDestructiveRef={cancelRef}
        onClose={() => setIsResolveDialogOpen(false)}
      >
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader fontSize="lg" fontWeight="bold">
              Resolve Incident
            </AlertDialogHeader>

            <AlertDialogBody>
              <VStack spacing={4} align="stretch">
                <Text>
                  Are you sure you want to resolve "{selectedIncident?.title}"?
                </Text>
                
                <FormControl>
                  <FormLabel>Resolution Note (Optional)</FormLabel>
                  <ChakraTextarea
                    value={resolutionNote}
                    onChange={(e) => setResolutionNote(e.target.value)}
                    placeholder="Add notes about how this incident was resolved..."
                    rows={3}
                  />
                </FormControl>
              </VStack>
            </AlertDialogBody>

            <AlertDialogFooter>
              <Button
                ref={cancelRef}
                onClick={() => setIsResolveDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                colorScheme="green"
                onClick={() => handleUpdateIncidentStatus('resolved', resolutionNote)}
                isLoading={updateIncidentMutation.isPending}
                ml={3}
              >
                Resolve
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </VStack>
  );
};

// Incident Details Component
const IncidentDetails = ({ incident }) => {
  const cardBg = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');

  return (
    <VStack spacing={6} align="stretch">
      {/* Incident Overview */}
      <Card bg={cardBg} border="1px" borderColor={borderColor}>
        <CardBody>
          <SimpleGrid columns={{ base: 1, md: 3 }} spacing={6}>
            <VStack align="start">
              <Text fontSize="sm" color="gray.500">Project</Text>
              <Text fontWeight="medium">{incident.project_name}</Text>
            </VStack>
            <VStack align="start">
              <Text fontSize="sm" color="gray.500">Severity</Text>
              <Badge colorScheme={getSeverityColor(incident.severity)} variant="subtle">
                {incident.severity}
              </Badge>
            </VStack>
            <VStack align="start">
              <Text fontSize="sm" color="gray.500">Status</Text>
              <HStack spacing={2}>
                <Icon
                  as={getStatusIcon(incident.status)}
                  color={`${getStatusColor(incident.status)}.500`}
                  fontSize="14"
                />
                <Badge colorScheme={getStatusColor(incident.status)} variant="subtle">
                  {incident.status}
                </Badge>
              </HStack>
            </VStack>
            <VStack align="start">
              <Text fontSize="sm" color="gray.500">Rule</Text>
              <Text fontWeight="medium">{incident.rule_name || 'N/A'}</Text>
            </VStack>
            <VStack align="start">
              <Text fontSize="sm" color="gray.500">Created</Text>
              <Text fontWeight="medium">
                {formatDistanceToNow(new Date(incident.created_at), { addSuffix: true })}
              </Text>
            </VStack>
            <VStack align="start">
              <Text fontSize="sm" color="gray.500">Duration</Text>
              <Text fontWeight="medium">
                {incident.resolved_at 
                  ? formatDistanceToNow(new Date(incident.resolved_at), { addSuffix: false })
                  : formatDistanceToNow(new Date(incident.created_at), { addSuffix: false })
                }
              </Text>
            </VStack>
          </SimpleGrid>
        </CardBody>
      </Card>

      {/* Description and Metadata */}
      <Card bg={cardBg} border="1px" borderColor={borderColor}>
        <CardBody>
          <VStack spacing={4} align="stretch">
            <Box>
              <Text fontWeight="medium" mb={2}>Description</Text>
              <Text>{incident.description || 'No description available'}</Text>
            </Box>
            
            {incident.metadata && (
              <Box>
                <Text fontWeight="medium" mb={2}>Metadata</Text>
                <Accordion allowMultiple>
                  {Object.entries(incident.metadata).map(([key, value]) => (
                    <AccordionItem key={key}>
                      <h2>
                        <AccordionButton>
                          <Box flex="1" textAlign="left">
                            <Text fontWeight="medium" textTransform="capitalize">
                              {key.replace(/_/g, ' ')}
                            </Text>
                          </Box>
                          <AccordionIcon />
                        </AccordionButton>
                      </h2>
                      <AccordionPanel pb={4}>
                        <Code p={2} bg="gray.100" borderRadius="md" display="block">
                          {typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)}
                        </Code>
                      </AccordionPanel>
                    </AccordionItem>
                  ))}
                </Accordion>
              </Box>
            )}
          </VStack>
        </CardBody>
      </Card>
    </VStack>
  );
};

// Helper functions
const getStatusColor = (status) => {
  const colors = {
    open: 'red',
    acknowledged: 'orange',
    resolved: 'green',
    closed: 'gray',
  };
  return colors[status] || 'gray';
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

const getStatusIcon = (status) => {
  const icons = {
    open: FiAlertTriangle,
    acknowledged: FiClock,
    resolved: FiCheckCircle,
    closed: FiXCircle,
  };
  return icons[status] || FiAlertTriangle;
};

export default IncidentsPage;
