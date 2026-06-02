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
  HStack,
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
} from '@chakra-ui/react';
import {
  FiPlus,
  FiEdit,
  FiTrash2,
  FiSearch,
  FiFilter,
  FiUsers,
  FiFolder,
  FiActivity,
  FiTrendingUp,
  FiTrendingDown,
  FiMoreVertical,
  FiEye,
  FiSettings,
} from 'react-icons/fi';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { api } from '@/lib/api';

const TenantsPage = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPlan, setFilterPlan] = useState('all');
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  
  const { isOpen: isCreateModalOpen, onOpen: onOpenCreateModal, onClose: onCloseCreateModal } = useDisclosure();
  const { isOpen: isEditModalOpen, onOpen: onOpenEditModal, onClose: onCloseEditModal } = useDisclosure();
  const cancelRef = React.useRef();
  
  const queryClient = useQueryClient();
  
  const cardBg = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  const textColor = useColorModeValue('gray.700', 'gray.200');

  // Fetch tenants
  const { data: tenantsData, isLoading, error } = useQuery({
    queryKey: ['tenants', { search: searchTerm, status: filterStatus, plan: filterPlan }],
    queryFn: () => api.get('/api/v1/tenants', {
      params: {
        search: searchTerm,
        status: filterStatus === 'all' ? undefined : filterStatus,
        plan: filterPlan === 'all' ? undefined : filterPlan,
      },
    }),
  });

  // Fetch tenant statistics
  const { data: statsData } = useQuery({
    queryKey: ['tenant-stats'],
    queryFn: () => api.get('/api/v1/tenants/stats'),
  });

  // Create tenant mutation
  const createTenantMutation = useMutation({
    mutationFn: (data) => api.post('/api/v1/tenants', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] });
      queryClient.invalidateQueries({ queryKey: ['tenant-stats'] });
      onCloseCreateModal();
    },
  });

  // Update tenant mutation
  const updateTenantMutation = useMutation({
    mutationFn: ({ id, data }) => api.put(`/api/v1/tenants/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] });
      queryClient.invalidateQueries({ queryKey: ['tenant-stats'] });
      onCloseEditModal();
    },
  });

  // Delete tenant mutation
  const deleteTenantMutation = useMutation({
    mutationFn: (id) => api.delete(`/api/v1/tenants/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] });
      queryClient.invalidateQueries({ queryKey: ['tenant-stats'] });
      setIsDeleteDialogOpen(false);
      setSelectedTenant(null);
    },
  });

  const tenants = tenantsData?.tenants || [];
  const stats = statsData?.stats || {};

  const filteredTenants = tenants.filter(tenant => {
    const matchesSearch = tenant.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         tenant.domain?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || tenant.status === filterStatus;
    const matchesPlan = filterPlan === 'all' || tenant.plan === filterPlan;
    return matchesSearch && matchesStatus && matchesPlan;
  });

  const handleCreateTenant = (data) => {
    createTenantMutation.mutate(data);
  };

  const handleUpdateTenant = (data) => {
    updateTenantMutation.mutate({ id: selectedTenant.id, data });
  };

  const handleDeleteTenant = () => {
    if (selectedTenant) {
      deleteTenantMutation.mutate(selectedTenant.id);
    }
  };

  const getPlanColor = (plan) => {
    const colors = {
      free: 'gray',
      starter: 'blue',
      pro: 'purple',
      enterprise: 'green',
    };
    return colors[plan] || 'gray';
  };

  const getStatusColor = (status) => {
    const colors = {
      active: 'green',
      inactive: 'red',
      suspended: 'yellow',
      trial: 'blue',
    };
    return colors[status] || 'gray';
  };

  if (error) {
    return (
      <Alert status="error">
        <AlertIcon />
        Failed to load tenants. Please try again.
      </Alert>
    );
  }

  return (
    <VStack spacing={6} align="stretch">
      {/* Header */}
      <Flex justify="space-between" align="center">
        <VStack align="start" spacing={1}>
          <Heading size="lg" fontWeight="semibold">
            Tenant Management
          </Heading>
          <Text color={textColor} fontSize="sm">
            Manage organizations and their access to the platform
          </Text>
        </VStack>
        
        <Button
          leftIcon={<FiPlus />}
          colorScheme="blue"
          onClick={onOpenCreateModal}
        >
          Add Tenant
        </Button>
      </Flex>

      {/* Statistics */}
      <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing={6}>
        <Card bg={cardBg} border="1px" borderColor={borderColor}>
          <CardBody>
            <Stat>
              <Flex justify="space-between" align="center">
                <StatLabel fontSize="sm" color={textColor}>Total Tenants</StatLabel>
                <Icon as={FiUsers} color="blue.500" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {stats.totalTenants || 0}
              </StatNumber>
              <StatHelpText>
                <HStack spacing={1}>
                  <FiTrendingUp />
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
                <StatLabel fontSize="sm" color={textColor}>Active Tenants</StatLabel>
                <Icon as={FiActivity} color="green.500" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {stats.activeTenants || 0}
              </StatNumber>
              <StatHelpText>
                <Text fontSize="sm">Currently active</Text>
              </StatHelpText>
            </Stat>
          </CardBody>
        </Card>

        <Card bg={cardBg} border="1px" borderColor={borderColor}>
          <CardBody>
            <Stat>
              <Flex justify="space-between" align="center">
                <StatLabel fontSize="sm" color={textColor}>Total Projects</StatLabel>
                <Icon as={FiFolder} color="purple.500" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {stats.totalProjects || 0}
              </StatNumber>
              <StatHelpText>
                <HStack spacing={1}>
                  <FiTrendingUp />
                  <Text fontSize="sm">8% from last month</Text>
                </HStack>
              </StatHelpText>
            </Stat>
          </CardBody>
        </Card>

        <Card bg={cardBg} border="1px" borderColor={borderColor}>
          <CardBody>
            <Stat>
              <Flex justify="space-between" align="center">
                <StatLabel fontSize="sm" color={textColor}>Enterprise</StatLabel>
                <Icon as={FiTrendingUp} color="green.500" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {stats.enterpriseTenants || 0}
              </StatNumber>
              <StatHelpText>
                <Text fontSize="sm">Enterprise plans</Text>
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
                placeholder="Search tenants..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                variant="outline"
              />
            </HStack>
            
            <Select
              placeholder="Filter by status"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              w="150px"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="suspended">Suspended</option>
              <option value="trial">Trial</option>
            </Select>
            
            <Select
              placeholder="Filter by plan"
              value={filterPlan}
              onChange={(e) => setFilterPlan(e.target.value)}
              w="150px"
            >
              <option value="all">All Plans</option>
              <option value="free">Free</option>
              <option value="starter">Starter</option>
              <option value="pro">Pro</option>
              <option value="enterprise">Enterprise</option>
            </Select>
          </HStack>
        </CardBody>
      </Card>

      {/* Tenants Table */}
      <Card bg={cardBg} border="1px" borderColor={borderColor}>
        <CardHeader>
          <Heading size="md" fontWeight="semibold">
            Tenants ({filteredTenants.length})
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
                    <Th>Domain</Th>
                    <Th>Plan</Th>
                    <Th>Status</Th>
                    <Th>Projects</Th>
                    <Th>Created</Th>
                    <Th>Actions</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {filteredTenants.map((tenant) => (
                    <Tr key={tenant.id}>
                      <Td>
                        <VStack align="start" spacing={1}>
                          <Text fontWeight="medium">{tenant.name}</Text>
                          <Text fontSize="xs" color={textColor} opacity={0.7}>
                            ID: {tenant.id.substring(0, 8)}...
                          </Text>
                        </VStack>
                      </Td>
                      <Td>
                        <Text fontSize="sm">{tenant.domain || 'N/A'}</Text>
                      </Td>
                      <Td>
                        <Badge
                          colorScheme={getPlanColor(tenant.plan)}
                          variant="subtle"
                        >
                          {tenant.plan}
                        </Badge>
                      </Td>
                      <Td>
                        <Badge
                          colorScheme={getStatusColor(tenant.status)}
                          variant="subtle"
                        >
                          {tenant.status}
                        </Badge>
                      </Td>
                      <Td>
                        <Text fontSize="sm">{tenant.projectCount || 0}</Text>
                      </Td>
                      <Td>
                        <Text fontSize="sm">
                          {formatDistanceToNow(new Date(tenant.createdAt), { addSuffix: true })}
                        </Text>
                      </Td>
                      <Td>
                        <HStack spacing={2}>
                          <IconButton
                            icon={<FiEye />}
                            variant="ghost"
                            size="sm"
                            aria-label="View tenant"
                          />
                          <IconButton
                            icon={<FiEdit />}
                            variant="ghost"
                            size="sm"
                            aria-label="Edit tenant"
                            onClick={() => {
                              setSelectedTenant(tenant);
                              onOpenEditModal();
                            }}
                          />
                          <IconButton
                            icon={<FiTrash2 />}
                            variant="ghost"
                            size="sm"
                            colorScheme="red"
                            aria-label="Delete tenant"
                            onClick={() => {
                              setSelectedTenant(tenant);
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

      {/* Create Tenant Modal */}
      <Modal isOpen={isCreateModalOpen} onClose={onCloseCreateModal} size="lg">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Create New Tenant</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <TenantForm onSubmit={handleCreateTenant} isLoading={createTenantMutation.isPending} />
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" onClick={onCloseCreateModal}>
              Cancel
            </Button>
            <Button
              colorScheme="blue"
              onClick={() => document.getElementById('create-tenant-form').requestSubmit()}
              isLoading={createTenantMutation.isPending}
            >
              Create Tenant
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Edit Tenant Modal */}
      <Modal isOpen={isEditModalOpen} onClose={onCloseEditModal} size="lg">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Edit Tenant</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <TenantForm
              tenant={selectedTenant}
              onSubmit={handleUpdateTenant}
              isLoading={updateTenantMutation.isPending}
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" onClick={onCloseEditModal}>
              Cancel
            </Button>
            <Button
              colorScheme="blue"
              onClick={() => document.getElementById('edit-tenant-form').requestSubmit()}
              isLoading={updateTenantMutation.isPending}
            >
              Update Tenant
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
              Delete Tenant
            </AlertDialogHeader>

            <AlertDialogBody>
              Are you sure you want to delete "{selectedTenant?.name}"? This action cannot be undone and will also delete all associated projects and data.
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
                onClick={handleDeleteTenant}
                isLoading={deleteTenantMutation.isPending}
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

// Tenant Form Component
const TenantForm = ({ tenant, onSubmit, isLoading }) => {
  const [formData, setFormData] = useState({
    name: tenant?.name || '',
    domain: tenant?.domain || '',
    plan: tenant?.plan || 'free',
    status: tenant?.status || 'active',
    description: tenant?.description || '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form id={tenant ? 'edit-tenant-form' : 'create-tenant-form'} onSubmit={handleSubmit}>
      <VStack spacing={4}>
        <FormControl isRequired>
          <FormLabel>Name</FormLabel>
          <Input
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="Enter tenant name"
          />
        </FormControl>

        <FormControl>
          <FormLabel>Domain</FormLabel>
          <Input
            value={formData.domain}
            onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
            placeholder="example.com"
          />
        </FormControl>

        <FormControl>
          <FormLabel>Plan</FormLabel>
          <Select
            value={formData.plan}
            onChange={(e) => setFormData({ ...formData, plan: e.target.value })}
          >
            <option value="free">Free</option>
            <option value="starter">Starter</option>
            <option value="pro">Pro</option>
            <option value="enterprise">Enterprise</option>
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
            <option value="suspended">Suspended</option>
            <option value="trial">Trial</option>
          </Select>
        </FormControl>

        <FormControl>
          <FormLabel>Description</FormLabel>
          <Textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Enter tenant description"
            rows={3}
          />
        </FormControl>
      </VStack>
    </form>
  );
};

export default TenantsPage;
