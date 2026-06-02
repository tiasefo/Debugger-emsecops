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
} from '@chakra-ui/react';
import {
  FiPlus,
  FiSearch,
  FiFilter,
  FiActivity,
  FiShield,
  FiTrendingUp,
  FiTrendingDown,
  FiEye,
  FiSettings,
  FiPlay,
  FiPause,
  FiStop,
  FiRefreshCw,
  FiDownload,
  FiClock,
  FiCheckCircle,
  FiXCircle,
  FiAlertTriangle,
  FiFileText,
  FiCode,
  FiZap,
  FiTool,
  FiChevronRight,
  FiChevronDown,
} from 'react-icons/fi';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { api } from '@/lib/api';

const ScansPage = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterProject, setFilterProject] = useState('all');
  const [filterSeverity, setFilterSeverity] = useState('all');
  const [selectedScan, setSelectedScan] = useState(null);
  const [selectedFinding, setSelectedFinding] = useState(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isFixDialogOpen, setIsFixDialogOpen] = useState(false);
  
  const { isOpen: isCreateModalOpen, onOpen: onOpenCreateModal, onClose: onCloseCreateModal } = useDisclosure();
  const { isOpen: isDetailsModalOpen, onOpen: onOpenDetailsModal, onClose: onCloseDetailsModal } = useDisclosure();
  const { isOpen: isFindingModalOpen, onOpen: onOpenFindingModal, onClose: onCloseFindingModal } = useDisclosure();
  const cancelRef = React.useRef();
  
  const queryClient = useQueryClient();
  
  const cardBg = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  const textColor = useColorModeValue('gray.700', 'gray.200');

  // Fetch scans
  const { data: scansData, isLoading, error } = useQuery({
    queryKey: ['scans', { search: searchTerm, status: filterStatus, project: filterProject, severity: filterSeverity }],
    queryFn: () => api.get('/api/v1/scans', {
      params: {
        search: searchTerm,
        status: filterStatus === 'all' ? undefined : filterStatus,
        project_id: filterProject === 'all' ? undefined : filterProject,
        severity: filterSeverity === 'all' ? undefined : filterSeverity,
      },
    }),
  });

  // Fetch projects for filter
  const { data: projectsData } = useQuery({
    queryKey: ['projects'],
    queryFn: () => api.get('/api/v1/projects'),
  });

  // Fetch scan statistics
  const { data: statsData } = useQuery({
    queryKey: ['scan-stats'],
    queryFn: () => api.get('/api/v1/scans/stats'),
  });

  // Create scan mutation
  const createScanMutation = useMutation({
    mutationFn: (data) => api.post('/api/v1/scans', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scans'] });
      queryClient.invalidateQueries({ queryKey: ['scan-stats'] });
      onCloseCreateModal();
    },
  });

  // Cancel scan mutation
  const cancelScanMutation = useMutation({
    mutationFn: (id) => api.post(`/api/v1/scans/${id}/cancel`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scans'] });
      queryClient.invalidateQueries({ queryKey: ['scan-stats'] });
    },
  });

  // Apply fix mutation
  const applyFixMutation = useMutation({
    mutationFn: ({ scanId, findingId, data }) => api.post(`/api/v1/fix/${scanId}/${findingId}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scans'] });
      queryClient.invalidateQueries({ queryKey: ['findings'] });
      setIsFixDialogOpen(false);
      setSelectedFinding(null);
    },
  });

  const scans = scansData?.scans || [];
  const projects = projectsData?.projects || [];
  const stats = statsData?.stats || {};

  const filteredScans = scans.filter(scan => {
    const matchesSearch = scan.project_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         scan.scan_type?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || scan.status === filterStatus;
    const matchesProject = filterProject === 'all' || scan.project_id === filterProject;
    const matchesSeverity = filterSeverity === 'all' || scan.max_severity === filterSeverity;
    return matchesSearch && matchesStatus && matchesProject && matchesSeverity;
  });

  const handleCreateScan = (data) => {
    createScanMutation.mutate(data);
  };

  const handleCancelScan = (scanId) => {
    cancelScanMutation.mutate(scanId);
  };

  const handleApplyFix = (applyFix) => {
    if (selectedFinding && selectedScan) {
      applyFixMutation.mutate({
        scanId: selectedScan.id,
        findingId: selectedFinding.id,
        data: { applyFix }
      });
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'yellow',
      processing: 'blue',
      completed: 'green',
      failed: 'red',
      cancelled: 'gray',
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

  const getScanTypeIcon = (type) => {
    const icons = {
      security: FiShield,
      observability: FiActivity,
      combined: FiZap,
    };
    return icons[type] || FiFileText;
  };

  if (error) {
    return (
      <Alert status="error">
        <AlertIcon />
        Failed to load scans. Please try again.
      </Alert>
    );
  }

  return (
    <VStack spacing={6} align="stretch">
      {/* Header */}
      <Flex justify="space-between" align="center">
        <VStack align="start" spacing={1}>
          <Heading size="lg" fontWeight="semibold">
            Scan Management
          </Heading>
          <Text color={textColor} fontSize="sm">
            Monitor and manage code security scans
          </Text>
        </VStack>
        
        <Button
          leftIcon={<FiPlus />}
          colorScheme="blue"
          onClick={onOpenCreateModal}
        >
          New Scan
        </Button>
      </Flex>

      {/* Statistics */}
      <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing={6}>
        <Card bg={cardBg} border="1px" borderColor={borderColor}>
          <CardBody>
            <Stat>
              <Flex justify="space-between" align="center">
                <StatLabel fontSize="sm" color={textColor}>Total Scans</StatLabel>
                <Icon as={FiActivity} color="blue.500" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {stats.totalScans || 0}
              </StatNumber>
              <StatHelpText>
                <HStack spacing={1}>
                  <FiTrendingUp />
                  <Text fontSize="sm">18% from last week</Text>
                </HStack>
              </StatHelpText>
            </Stat>
          </CardBody>
        </Card>

        <Card bg={cardBg} border="1px" borderColor={borderColor}>
          <CardBody>
            <Stat>
              <Flex justify="space-between" align="center">
                <StatLabel fontSize="sm" color={textColor}>Active Scans</StatLabel>
                <Icon as={FiPlay} color="green.500" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {stats.activeScans || 0}
              </StatNumber>
              <StatHelpText>
                <Text fontSize="sm">Currently running</Text>
              </StatHelpText>
            </Stat>
          </CardBody>
        </Card>

        <Card bg={cardBg} border="1px" borderColor={borderColor}>
          <CardBody>
            <Stat>
              <Flex justify="space-between" align="center">
                <StatLabel fontSize="sm" color={textColor}>Total Findings</StatLabel>
                <Icon as={FiShield} color="orange.500" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {stats.totalFindings || 0}
              </StatNumber>
              <StatHelpText>
                <HStack spacing={1}>
                  <FiTrendingDown />
                  <Text fontSize="sm">12% from last week</Text>
                </HStack>
              </StatHelpText>
            </Stat>
          </CardBody>
        </Card>

        <Card bg={cardBg} border="1px" borderColor={borderColor}>
          <CardBody>
            <Stat>
              <Flex justify="space-between" align="center">
                <StatLabel fontSize="sm" color={textColor}>Success Rate</StatLabel>
                <Icon as={FiCheckCircle} color="green.500" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {stats.successRate || 0}%
              </StatNumber>
              <StatHelpText>
                <Text fontSize="sm">Completed successfully</Text>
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
                placeholder="Search scans..."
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
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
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

      {/* Scans Table */}
      <Card bg={cardBg} border="1px" borderColor={borderColor}>
        <CardHeader>
          <Heading size="md" fontWeight="semibold">
            Scans ({filteredScans.length})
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
                    <Th>Project</Th>
                    <Th>Type</Th>
                    <Th>Status</Th>
                    <Th>Files</Th>
                    <Th>Findings</Th>
                    <Th>Duration</Th>
                    <Th>Started</Th>
                    <Th>Actions</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {filteredScans.map((scan) => (
                    <Tr key={scan.id}>
                      <Td>
                        <VStack align="start" spacing={1}>
                          <Text fontWeight="medium">{scan.project_name}</Text>
                          <Text fontSize="xs" color={textColor} opacity={0.7}>
                            ID: {scan.id.substring(0, 8)}...
                          </Text>
                        </VStack>
                      </Td>
                      <Td>
                        <HStack spacing={2}>
                          <Icon as={getScanTypeIcon(scan.scan_type)} />
                          <Text fontSize="sm" textTransform="capitalize">
                            {scan.scan_type}
                          </Text>
                        </HStack>
                      </Td>
                      <Td>
                        <Badge
                          colorScheme={getStatusColor(scan.status)}
                          variant="subtle"
                        >
                          {scan.status}
                        </Badge>
                      </Td>
                      <Td>
                        <Text fontSize="sm">{scan.total_files || 0}</Text>
                      </Td>
                      <Td>
                        <HStack spacing={1}>
                          <Badge colorScheme="red" variant="subtle">
                            {scan.critical_findings || 0}
                          </Badge>
                          <Badge colorScheme="orange" variant="subtle">
                            {scan.high_findings || 0}
                          </Badge>
                          <Badge colorScheme="blue" variant="subtle">
                            {scan.medium_findings || 0}
                          </Badge>
                        </HStack>
                      </Td>
                      <Td>
                        <Text fontSize="sm">
                          {scan.duration ? `${Math.round(scan.duration / 1000)}s` : '-'}
                        </Text>
                      </Td>
                      <Td>
                        <Text fontSize="sm">
                          {formatDistanceToNow(new Date(scan.started_at), { addSuffix: true })}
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
                                setSelectedScan(scan);
                                onOpenDetailsModal();
                              }}
                            />
                          </Tooltip>
                          
                          {scan.status === 'processing' && (
                            <Tooltip label="Cancel scan" placement="top">
                              <IconButton
                                icon={<FiStop />}
                                variant="ghost"
                                size="sm"
                                colorScheme="red"
                                onClick={() => handleCancelScan(scan.id)}
                                isLoading={cancelScanMutation.isPending}
                              />
                            </Tooltip>
                          )}
                          
                          {scan.status === 'completed' && (
                            <Tooltip label="Download report" placement="top">
                              <IconButton
                                icon={<FiDownload />}
                                variant="ghost"
                                size="sm"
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

      {/* Create Scan Modal */}
      <Modal isOpen={isCreateModalOpen} onClose={onCloseCreateModal} size="lg">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Create New Scan</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <ScanForm
              projects={projects}
              onSubmit={handleCreateScan}
              isLoading={createScanMutation.isPending}
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" onClick={onCloseCreateModal}>
              Cancel
            </Button>
            <Button
              colorScheme="blue"
              onClick={() => document.getElementById('create-scan-form').requestSubmit()}
              isLoading={createScanMutation.isPending}
            >
              Start Scan
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Scan Details Modal */}
      <Modal isOpen={isDetailsModalOpen} onClose={onCloseDetailsModal} size="6xl">
        <ModalOverlay />
        <ModalContent maxW="90vw">
          <ModalHeader>Scan Details</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            {selectedScan && (
              <ScanDetails scan={selectedScan} onFindingClick={setSelectedFinding} />
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" onClick={onCloseDetailsModal}>
              Close
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Finding Details Modal */}
      <Modal isOpen={isFindingModalOpen} onClose={onCloseFindingModal} size="4xl">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Finding Details</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            {selectedFinding && (
              <FindingDetails
                finding={selectedFinding}
                onApplyFix={handleApplyFix}
                isLoading={applyFixMutation.isPending}
              />
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" onClick={onCloseFindingModal}>
              Close
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Apply Fix Confirmation Dialog */}
      <AlertDialog
        isOpen={isFixDialogOpen}
        leastDestructiveRef={cancelRef}
        onClose={() => setIsFixDialogOpen(false)}
      >
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader fontSize="lg" fontWeight="bold">
              Apply Auto-Fix
            </AlertDialogHeader>

            <AlertDialogBody>
              {selectedFinding?.fix_suggestion && (
                <VStack spacing={4} align="stretch">
                  <Alert status="warning">
                    <AlertIcon />
                    <Box>
                      <Text fontWeight="medium">⚠️ Automated Fix Warning</Text>
                      <Text fontSize="sm" mt={2}>
                        This fix was automatically generated. Please review carefully before applying:
                      </Text>
                      <UnorderedList fontSize="sm" mt={2} pl={4}>
                        <ListItem>Verify logic remains correct</ListItem>
                        <ListItem>Ensure no new vulnerabilities are introduced</ListItem>
                        <ListItem>Test that the code still functions properly</ListItem>
                        <ListItem>Run existing tests to verify compatibility</ListItem>
                      </UnorderedList>
                    </Box>
                  </Alert>
                  
                  <Box>
                    <Text fontWeight="medium" mb={2}>Original Code:</Text>
                    <Code p={3} bg="gray.100" borderRadius="md" display="block" whiteSpace="pre-wrap">
                      {selectedFinding.code_snippet}
                    </Code>
                  </Box>
                  
                  <Box>
                    <Text fontWeight="medium" mb={2}>Suggested Fix:</Text>
                    <Code p={3} bg="green.50" borderRadius="md" display="block" whiteSpace="pre-wrap">
                      {selectedFinding.fix_suggestion}
                    </Code>
                  </Box>
                </VStack>
              )}
            </AlertDialogBody>

            <AlertDialogFooter>
              <Button
                ref={cancelRef}
                onClick={() => setIsFixDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                colorScheme="green"
                onClick={() => handleApplyFix(true)}
                isLoading={applyFixMutation.isPending}
                ml={3}
              >
                Apply Fix
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </VStack>
  );
};

// Scan Form Component
const ScanForm = ({ projects, onSubmit, isLoading }) => {
  const [formData, setFormData] = useState({
    project_id: '',
    scan_type: 'security',
    analyzers: ['semgrep', 'eslint', 'bandit'],
    auto_fix: false,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form id="create-scan-form" onSubmit={handleSubmit}>
      <VStack spacing={4}>
        <FormControl isRequired>
          <FormLabel>Project</FormLabel>
          <Select
            value={formData.project_id}
            onChange={(e) => setFormData({ ...formData, project_id: e.target.value })}
            placeholder="Select project"
          >
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </Select>
        </FormControl>

        <FormControl isRequired>
          <FormLabel>Scan Type</FormLabel>
          <Select
            value={formData.scan_type}
            onChange={(e) => setFormData({ ...formData, scan_type: e.target.value })}
          >
            <option value="security">Security Scan</option>
            <option value="observability">Observability Scan</option>
            <option value="combined">Combined Scan</option>
          </Select>
        </FormControl>

        <FormControl>
          <FormLabel>Analyzers</FormLabel>
          <VStack align="start" spacing={2}>
            {['semgrep', 'eslint', 'bandit', 'codeql', 'pmd'].map((analyzer) => (
              <label key={analyzer} style={{ display: 'flex', alignItems: 'center' }}>
                <input
                  type="checkbox"
                  checked={formData.analyzers.includes(analyzer)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setFormData({ ...formData, analyzers: [...formData.analyzers, analyzer] });
                    } else {
                      setFormData({ ...formData, analyzers: formData.analyzers.filter(a => a !== analyzer) });
                    }
                  }}
                  style={{ marginRight: '8px' }}
                />
                <Text textTransform="capitalize">{analyzer}</Text>
              </label>
            ))}
          </VStack>
        </FormControl>

        <FormControl>
          <label style={{ display: 'flex', alignItems: 'center' }}>
            <input
              type="checkbox"
              checked={formData.auto_fix}
              onChange={(e) => setFormData({ ...formData, auto_fix: e.target.checked })}
              style={{ marginRight: '8px' }}
            />
            <Text>Enable auto-fix for applicable findings</Text>
          </label>
        </FormControl>
      </VStack>
    </form>
  );
};

// Scan Details Component
const ScanDetails = ({ scan, onFindingClick }) => {
  const [activeTab, setActiveTab] = useState(0);
  const cardBg = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');

  return (
    <VStack spacing={6} align="stretch">
      {/* Scan Overview */}
      <Card bg={cardBg} border="1px" borderColor={borderColor}>
        <CardBody>
          <SimpleGrid columns={{ base: 1, md: 3 }} spacing={6}>
            <VStack align="start">
              <Text fontSize="sm" color="gray.500">Project</Text>
              <Text fontWeight="medium">{scan.project_name}</Text>
            </VStack>
            <VStack align="start">
              <Text fontSize="sm" color="gray.500">Scan Type</Text>
              <Text fontWeight="medium" textTransform="capitalize">{scan.scan_type}</Text>
            </VStack>
            <VStack align="start">
              <Text fontSize="sm" color="gray.500">Status</Text>
              <Badge colorScheme={getStatusColor(scan.status)} variant="subtle">
                {scan.status}
              </Badge>
            </VStack>
            <VStack align="start">
              <Text fontSize="sm" color="gray.500">Duration</Text>
              <Text fontWeight="medium">
                {scan.duration ? `${Math.round(scan.duration / 1000)}s` : 'N/A'}
              </Text>
            </VStack>
            <VStack align="start">
              <Text fontSize="sm" color="gray.500">Files Scanned</Text>
              <Text fontWeight="medium">{scan.total_files || 0}</Text>
            </VStack>
            <VStack align="start">
              <Text fontSize="sm" color="gray.500">Findings</Text>
              <Text fontWeight="medium">{scan.findings_count || 0}</Text>
            </VStack>
          </SimpleGrid>
        </CardBody>
      </Card>

      {/* Findings Tabs */}
      <Tabs index={activeTab} onChange={setActiveTab}>
        <TabList>
          <Tab>Critical ({scan.critical_findings || 0})</Tab>
          <Tab>High ({scan.high_findings || 0})</Tab>
          <Tab>Medium ({scan.medium_findings || 0})</Tab>
          <Tab>Low ({scan.low_findings || 0})</Tab>
        </TabList>

        <TabPanels>
          {['critical', 'high', 'medium', 'low'].map((severity, index) => (
            <TabPanel key={severity}>
              <VStack spacing={4} align="stretch">
                {scan.findings?.filter(f => f.severity === severity).map((finding) => (
                  <Card key={finding.id} bg={cardBg} border="1px" borderColor={borderColor}>
                    <CardBody>
                      <HStack justify="space-between" align="start">
                        <VStack align="start" spacing={2} flex="1">
                          <HStack spacing={2}>
                            <Badge colorScheme={getSeverityColor(severity)} variant="subtle">
                              {severity}
                            </Badge>
                            <Text fontWeight="medium">{finding.rule_id}</Text>
                            {finding.can_auto_fix && (
                              <Tag colorScheme="green" variant="subtle">
                                <TagLeftIcon as={FiTool} />
                                <TagLabel>Auto-fix Available</TagLabel>
                              </Tag>
                            )}
                          </HStack>
                          
                          <Text>{finding.message}</Text>
                          
                          <HStack spacing={4} fontSize="sm" color="gray.500">
                            <Text>Line {finding.line_number}</Text>
                            <Text>•</Text>
                            <Text>{finding.tool_name}</Text>
                            <Text>•</Text>
                            <Text>{finding.category}</Text>
                          </HStack>
                          
                          {finding.code_snippet && (
                            <Box>
                              <Text fontSize="sm" fontWeight="medium" mb={2}>Code:</Text>
                              <Code p={2} bg="gray.100" borderRadius="md" display="block" fontSize="sm" whiteSpace="pre-wrap">
                                {finding.code_snippet}
                              </Code>
                            </Box>
                          )}
                        </VStack>
                        
                        <VStack spacing={2}>
                          <Button
                            size="sm"
                            onClick={() => onFindingClick(finding)}
                          >
                            View Details
                          </Button>
                          {finding.can_auto_fix && (
                            <Button
                              size="sm"
                              colorScheme="green"
                              onClick={() => onFindingClick(finding)}
                            >
                              Auto-Fix
                            </Button>
                          )}
                        </VStack>
                      </HStack>
                    </CardBody>
                  </Card>
                ))}
              </VStack>
            </TabPanel>
          ))}
        </TabPanels>
      </Tabs>
    </VStack>
  );
};

// Finding Details Component
const FindingDetails = ({ finding, onApplyFix, isLoading }) => {
  const cardBg = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');

  return (
    <VStack spacing={6} align="stretch">
      <Card bg={cardBg} border="1px" borderColor={borderColor}>
        <CardBody>
          <VStack spacing={4} align="stretch">
            <HStack justify="space-between" align="start">
              <VStack align="start" spacing={2}>
                <HStack spacing={2}>
                  <Badge colorScheme={getSeverityColor(finding.severity)} variant="subtle">
                    {finding.severity}
                  </Badge>
                  <Text fontWeight="medium">{finding.rule_id}</Text>
                  {finding.can_auto_fix && (
                    <Tag colorScheme="green" variant="subtle">
                      <TagLeftIcon as={FiTool} />
                      <TagLabel>Auto-fix Available</TagLabel>
                    </Tag>
                  )}
                </HStack>
                
                <Text fontSize="lg">{finding.message}</Text>
                
                <HStack spacing={4} fontSize="sm" color="gray.500">
                  <Text>Line {finding.line_number}</Text>
                  <Text>•</Text>
                  <Text>{finding.tool_name}</Text>
                  <Text>•</Text>
                  <Text>{finding.category}</Text>
                </HStack>
              </VStack>
            </HStack>
            
            <Divider />
            
            <VStack align="start" spacing={4}>
              <Box w="full">
                <Text fontWeight="medium" mb={2}>File: {finding.file_path}</Text>
                <Text fontSize="sm" color="gray.500">
                  Line {finding.line_number}, Column {finding.column_number}
                </Text>
              </Box>
              
              {finding.code_snippet && (
                <Box w="full">
                  <Text fontWeight="medium" mb={2}>Code:</Text>
                  <Code p={3} bg="gray.100" borderRadius="md" display="block" whiteSpace="pre-wrap">
                    {finding.code_snippet}
                  </Code>
                </Box>
              )}
              
              {finding.fix_suggestion && (
                <Box w="full">
                  <Text fontWeight="medium" mb={2}>Suggested Fix:</Text>
                  <Code p={3} bg="green.50" borderRadius="md" display="block" whiteSpace="pre-wrap">
                    {finding.fix_suggestion}
                  </Code>
                </Box>
              )}
            </VStack>
            
            {finding.can_auto_fix && (
              <HStack spacing={4} justify="center">
                <Button
                  onClick={() => onApplyFix(false)}
                  variant="outline"
                >
                  View Fix Details
                </Button>
                <Button
                  onClick={() => onApplyFix(true)}
                  colorScheme="green"
                  isLoading={isLoading}
                >
                  Apply Auto-Fix
                </Button>
              </HStack>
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
    pending: 'yellow',
    processing: 'blue',
    completed: 'green',
    failed: 'red',
    cancelled: 'gray',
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

export default ScansPage;
