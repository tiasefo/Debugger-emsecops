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
} from '@chakra-ui/react';
import {
  FiPlus,
  FiEdit,
  FiTrash2,
  FiSearch,
  FiFilter,
  FiFolder,
  FiActivity,
  FiShield,
  FiTrendingUp,
  FiTrendingDown,
  FiEye,
  FiSettings,
  FiCopy,
  FiKey,
  FiDatabase,
} from 'react-icons/fi';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { api } from '@/lib/api';

const ProjectsPage = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterTenant, setFilterTenant] = useState('all');
  const [selectedProject, setSelectedProject] = useState(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [copiedApiKey, setCopiedApiKey] = useState(null);
  
  const { isOpen: isCreateModalOpen, onOpen: onOpenCreateModal, onClose: onCloseCreateModal } = useDisclosure();
  const { isOpen: isEditModalOpen, onOpen: onOpenEditModal, onClose: onCloseEditModal } = useDisclosure();
  const cancelRef = React.useRef();
  
  const queryClient = useQueryClient();
  
  const cardBg = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  const textColor = useColorModeValue('gray.700', 'gray.200');

  // Fetch projects
  const { data: projectsData, isLoading, error } = useQuery({
    queryKey: ['projects', { search: searchTerm, status: filterStatus, tenant: filterTenant }],
    queryFn: () => api.get('/api/v1/projects', {
      params: {
        search: searchTerm,
        status: filterStatus === 'all' ? undefined : filterStatus,
        tenant_id: filterTenant === 'all' ? undefined : filterTenant,
      },
    }),
  });

  // Fetch tenants for filter
  const { data: tenantsData } = useQuery({
    queryKey: ['tenants'],
    queryFn: () => api.get('/api/v1/tenants'),
  });

  // Fetch project statistics
  const { data: statsData } = useQuery({
    queryKey: ['project-stats'],
    queryFn: () => api.get('/api/v1/projects/stats'),
  });

  // Create project mutation
  const createProjectMutation = useMutation({
    mutationFn: (data) => api.post('/api/v1/projects', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['project-stats'] });
      onCloseCreateModal();
    },
  });

  // Update project mutation
  const updateProjectMutation = useMutation({
    mutationFn: ({ id, data }) => api.put(`/api/v1/projects/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['project-stats'] });
      onCloseEditModal();
    },
  });

  // Delete project mutation
  const deleteProjectMutation = useMutation({
    mutationFn: (id) => api.delete(`/api/v1/projects/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['project-stats'] });
      setIsDeleteDialogOpen(false);
      setSelectedProject(null);
    },
  });

  const projects = projectsData?.projects || [];
  const tenants = tenantsData?.tenants || [];
  const stats = statsData?.stats || {};

  const filteredProjects = projects.filter(project => {
    const matchesSearch = project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         project.repository_url?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || project.status === filterStatus;
    const matchesTenant = filterTenant === 'all' || project.tenant_id === filterTenant;
    return matchesSearch && matchesStatus && matchesTenant;
  });

  const handleCreateProject = (data) => {
    createProjectMutation.mutate(data);
  };

  const handleUpdateProject = (data) => {
    updateProjectMutation.mutate({ id: selectedProject.id, data });
  };

  const handleDeleteProject = () => {
    if (selectedProject) {
      deleteProjectMutation.mutate(selectedProject.id);
    }
  };

  const handleCopyApiKey = (apiKey) => {
    navigator.clipboard.writeText(apiKey);
    setCopiedApiKey(apiKey);
    setTimeout(() => setCopiedApiKey(null), 2000);
  };

  const getEnvironmentColor = (environment) => {
    const colors = {
      production: 'red',
      staging: 'orange',
      development: 'blue',
      testing: 'purple',
    };
    return colors[environment] || 'gray';
  };

  const getHealthScoreColor = (score) => {
    if (score >= 80) return 'green';
    if (score >= 60) return 'yellow';
    return 'red';
  };

  if (error) {
    return (
      <Alert status="error">
        <AlertIcon />
        Failed to load projects. Please try again.
      </Alert>
    );
  }

  return (
    <VStack spacing={6} align="stretch">
      {/* Header */}
      <Flex justify="space-between" align="center">
        <VStack align="start" spacing={1}>
          <Heading size="lg" fontWeight="semibold">
            Project Management
          </Heading>
          <Text color={textColor} fontSize="sm">
            Monitor and manage code analysis projects
          </Text>
        </VStack>
        
        <Button
          leftIcon={<FiPlus />}
          colorScheme="blue"
          onClick={onOpenCreateModal}
        >
          Add Project
        </Button>
      </Flex>

      {/* Statistics */}
      <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing={6}>
        <Card bg={cardBg} border="1px" borderColor={borderColor}>
          <CardBody>
            <Stat>
              <Flex justify="space-between" align="center">
                <StatLabel fontSize="sm" color={textColor}>Total Projects</StatLabel>
                <Icon as={FiFolder} color="blue.500" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {stats.totalProjects || 0}
              </StatNumber>
              <StatHelpText>
                <HStack spacing={1}>
                  <FiTrendingUp />
                  <Text fontSize="sm">15% from last month</Text>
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
                <Icon as={FiActivity} color="green.500" />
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
                  <Text fontSize="sm">8% from last week</Text>
                </HStack>
              </StatHelpText>
            </Stat>
          </CardBody>
        </Card>

        <Card bg={cardBg} border="1px" borderColor={borderColor}>
          <CardBody>
            <Stat>
              <Flex justify="space-between" align="center">
                <StatLabel fontSize="sm" color={textColor}>Avg Health Score</StatLabel>
                <Icon as={FiTrendingUp} color="green.500" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {stats.avgHealthScore || 0}%
              </StatNumber>
              <StatHelpText>
                <Text fontSize="sm">Across all projects</Text>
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
                placeholder="Search projects..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                variant="outline"
              />
            </HStack>
            
            <Select
              placeholder="Filter by tenant"
              value={filterTenant}
              onChange={(e) => setFilterTenant(e.target.value)}
              w="200px"
            >
              <option value="all">All Tenants</option>
              {tenants.map((tenant) => (
                <option key={tenant.id} value={tenant.id}>
                  {tenant.name}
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
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="archived">Archived</option>
            </Select>
          </HStack>
        </CardBody>
      </Card>

      {/* Projects Table */}
      <Card bg={cardBg} border="1px" borderColor={borderColor}>
        <CardHeader>
          <Heading size="md" fontWeight="semibold">
            Projects ({filteredProjects.length})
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
                    <Th>Name</Th>
                    <Th>Tenant</Th>
                    <Th>Environment</Th>
                    <Th>Health Score</Th>
                    <Th>Last Scan</Th>
                    <Th>Findings</Th>
                    <Th>API Key</Th>
                    <Th>Actions</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {filteredProjects.map((project) => (
                    <Tr key={project.id}>
                      <Td>
                        <VStack align="start" spacing={1}>
                          <Text fontWeight="medium">{project.name}</Text>
                          {project.repository_url && (
                            <Text fontSize="xs" color={textColor} opacity={0.7} noOfLines={1}>
                              {project.repository_url}
                            </Text>
                          )}
                        </VStack>
                      </Td>
                      <Td>
                        <Text fontSize="sm">{project.tenant_name || 'N/A'}</Text>
                      </Td>
                      <Td>
                        <Badge
                          colorScheme={getEnvironmentColor(project.environment)}
                          variant="subtle"
                        >
                          {project.environment}
                        </Badge>
                      </Td>
                      <Td>
                        <VStack align="start" spacing={1}>
                          <Text fontSize="sm" fontWeight="medium">
                            {project.health_score || 0}%
                          </Text>
                          <Progress
                            value={project.health_score || 0}
                            size="xs"
                            colorScheme={getHealthScoreColor(project.health_score)}
                            w="60px"
                          />
                        </VStack>
                      </Td>
                      <Td>
                        <Text fontSize="sm">
                          {project.last_scan_at 
                            ? formatDistanceToNow(new Date(project.last_scan_at), { addSuffix: true })
                            : 'Never'
                          }
                        </Text>
                      </Td>
                      <Td>
                        <HStack spacing={1}>
                          <Badge colorScheme="red" variant="subtle">
                            {project.critical_findings || 0}
                          </Badge>
                          <Badge colorScheme="orange" variant="subtle">
                            {project.high_findings || 0}
                          </Badge>
                          <Badge colorScheme="blue" variant="subtle">
                            {project.medium_findings || 0}
                          </Badge>
                        </HStack>
                      </Td>
                      <Td>
                        <HStack spacing={2}>
                          <Tooltip
                            label={copiedApiKey === project.api_key ? 'Copied!' : 'Copy API key'}
                            placement="top"
                          >
                            <IconButton
                              icon={<FiCopy />}
                              variant="ghost"
                              size="sm"
                              onClick={() => handleCopyApiKey(project.api_key)}
                            />
                          </Tooltip>
                          <Tooltip label="Regenerate API key" placement="top">
                            <IconButton
                              icon={<FiKey />}
                              variant="ghost"
                              size="sm"
                            />
                          </Tooltip>
                        </HStack>
                      </Td>
                      <Td>
                        <HStack spacing={2}>
                          <IconButton
                            icon={<FiEye />}
                            variant="ghost"
                            size="sm"
                            aria-label="View project"
                          />
                          <IconButton
                            icon={<FiEdit />}
                            variant="ghost"
                            size="sm"
                            aria-label="Edit project"
                            onClick={() => {
                              setSelectedProject(project);
                              onOpenEditModal();
                            }}
                          />
                          <IconButton
                            icon={<FiTrash2 />}
                            variant="ghost"
                            size="sm"
                            colorScheme="red"
                            aria-label="Delete project"
                            onClick={() => {
                              setSelectedProject(project);
                              setIsDeleteDialogOpen(true);
                            }}
                          />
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

      {/* Create Project Modal */}
      <Modal isOpen={isCreateModalOpen} onClose={onCloseCreateModal} size="lg">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Create New Project</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <ProjectForm
              tenants={tenants}
              onSubmit={handleCreateProject}
              isLoading={createProjectMutation.isPending}
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" onClick={onCloseCreateModal}>
              Cancel
            </Button>
            <Button
              colorScheme="blue"
              onClick={() => document.getElementById('create-project-form').requestSubmit()}
              isLoading={createProjectMutation.isPending}
            >
              Create Project
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Edit Project Modal */}
      <Modal isOpen={isEditModalOpen} onClose={onCloseEditModal} size="lg">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Edit Project</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <ProjectForm
              project={selectedProject}
              tenants={tenants}
              onSubmit={handleUpdateProject}
              isLoading={updateProjectMutation.isPending}
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" onClick={onCloseEditModal}>
              Cancel
            </Button>
            <Button
              colorScheme="blue"
              onClick={() => document.getElementById('edit-project-form').requestSubmit()}
              isLoading={updateProjectMutation.isPending}
            >
              Update Project
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        isOpen={isDeleteDialogOpen}
        leastDestructiveRef={cancelRef}
        onClose={() => setIsDeleteDialogOpen(false)}
      >
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader fontSize="lg" fontWeight="bold">
              Delete Project
            </AlertDialogHeader>

            <AlertDialogBody>
              Are you sure you want to delete "{selectedProject?.name}"? This action cannot be undone and will also delete all associated scans, findings, and data.
            </AlertDialogBody>

            <AlertDialogFooter>
              <Button
                ref={cancelRef}
                onClick={() => setIsDeleteDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                colorScheme="red"
                onClick={handleDeleteProject}
                isLoading={deleteProjectMutation.isPending}
                ml={3}
              >
                Delete
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </VStack>
  );
};

// Project Form Component
const ProjectForm = ({ project, tenants, onSubmit, isLoading }) => {
  const [formData, setFormData] = useState({
    name: project?.name || '',
    tenant_id: project?.tenant_id || '',
    repository_url: project?.repository_url || '',
    environment: project?.environment || 'development',
    status: project?.status || 'active',
    description: project?.description || '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form id={project ? 'edit-project-form' : 'create-project-form'} onSubmit={handleSubmit}>
      <VStack spacing={4}>
        <FormControl isRequired>
          <FormLabel>Project Name</FormLabel>
          <Input
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="Enter project name"
          />
        </FormControl>

        <FormControl isRequired>
          <FormLabel>Tenant</FormLabel>
          <Select
            value={formData.tenant_id}
            onChange={(e) => setFormData({ ...formData, tenant_id: e.target.value })}
            placeholder="Select tenant"
          >
            {tenants.map((tenant) => (
              <option key={tenant.id} value={tenant.id}>
                {tenant.name}
              </option>
            ))}
          </Select>
        </FormControl>

        <FormControl>
          <FormLabel>Repository URL</FormLabel>
          <Input
            value={formData.repository_url}
            onChange={(e) => setFormData({ ...formData, repository_url: e.target.value })}
            placeholder="https://github.com/user/repo"
          />
        </FormControl>

        <FormControl>
          <FormLabel>Environment</FormLabel>
          <Select
            value={formData.environment}
            onChange={(e) => setFormData({ ...formData, environment: e.target.value })}
          >
            <option value="development">Development</option>
            <option value="testing">Testing</option>
            <option value="staging">Staging</option>
            <option value="production">Production</option>
          </Select>
        </FormControl>

        <FormControl>
          <FormLabel>Status</FormLabel>
          <Select
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="archived">Archived</option>
          </Select>
        </FormControl>

        <FormControl>
          <FormLabel>Description</FormLabel>
          <Textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Enter project description"
            rows={3}
          />
        </FormControl>
      </VStack>
    </form>
  );
};

export default ProjectsPage;
