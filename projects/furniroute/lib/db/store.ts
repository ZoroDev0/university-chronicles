import {
  User,
  Shop,
  Order,
  Vehicle,
  Driver,
  Route,
  ProofOfDelivery,
  Invoice,
  Notification,
  AuditLog,
} from './schema';

/**
 * ============================================================================
 * FURNIROUTE RELATIONAL DATA REPOSITORY & IN-MEMORY/PERSISTENT STORE
 * Designed for Neon PostgreSQL and in-browser state synchronization
 * ============================================================================
 */

export interface DatabaseState {
  users: User[];
  shops: Shop[];
  orders: Order[];
  vehicles: Vehicle[];
  drivers: Driver[];
  routes: Route[];
  pods: ProofOfDelivery[];
  invoices: Invoice[];
  notifications: Notification[];
  auditLogs: AuditLog[];
}

export const INITIAL_USERS: User[] = [
  {
    id: 'usr_owner_1',
    name: 'Vikram Singhania',
    email: 'owner@furniroute.com',
    role: 'OWNER',
    phone: '+91 98200 11001',
    createdAt: '2026-09-01T08:00:00Z',
  },
  {
    id: 'usr_ops_1',
    name: 'Priya Deshmukh',
    email: 'ops@furniroute.com',
    role: 'OPERATIONS',
    phone: '+91 98200 22002',
    createdAt: '2026-09-01T08:00:00Z',
  },
  {
    id: 'usr_shop_1',
    name: 'Rajesh Sharma',
    email: 'sharma@royalfurniture.com',
    role: 'SHOP_ADMIN',
    shopId: 'shp_royal',
    phone: '+91 98200 33003',
    createdAt: '2026-09-05T09:00:00Z',
  },
  {
    id: 'usr_staff_1',
    name: 'Amit Roy',
    email: 'staff@royalfurniture.com',
    role: 'SHOP_STAFF',
    shopId: 'shp_royal',
    phone: '+91 98200 33004',
    createdAt: '2026-09-10T10:00:00Z',
  },
  {
    id: 'usr_driver_1',
    name: 'Sanjay Yadav',
    email: 'sanjay@furniroute.com',
    role: 'DRIVER',
    phone: '+91 98200 44004',
    createdAt: '2026-09-01T08:00:00Z',
  },
  {
    id: 'usr_finance_1',
    name: 'Ananya Mehta',
    email: 'finance@furniroute.com',
    role: 'FINANCE',
    phone: '+91 98200 55005',
    createdAt: '2026-09-01T08:00:00Z',
  },
];

export const INITIAL_SHOPS: Shop[] = [
  {
    id: 'shp_royal',
    name: 'Royal Furniture',
    cluster: 'Turbhe MIDC Sector 19',
    address: 'Plot 42, Furniture Lane, Turbhe MIDC, Navi Mumbai, MH 400705',
    phone: '+91 22 2789 4410',
    email: 'orders@royalfurniture.com',
    activeDeliveriesCount: 4,
    totalMonthlySpend: 24700,
    createdAt: '2026-09-01T10:00:00Z',
  },
  {
    id: 'shp_urban',
    name: 'Urban Living Concepts',
    cluster: 'Turbhe Timber Market',
    address: 'Shops 11-14, Timber Hub, Turbhe, Navi Mumbai, MH 400705',
    phone: '+91 22 2789 8820',
    email: 'dispatch@urbanliving.in',
    activeDeliveriesCount: 3,
    totalMonthlySpend: 19500,
    createdAt: '2026-09-02T11:00:00Z',
  },
  {
    id: 'shp_homecraft',
    name: 'HomeCraft Teak Studio',
    cluster: 'Vashi Sector 17',
    address: 'Commercial Galleria, Sector 17, Vashi, Navi Mumbai, MH 400703',
    phone: '+91 22 2788 1234',
    email: 'sales@homecraftteak.com',
    activeDeliveriesCount: 3,
    totalMonthlySpend: 16900,
    createdAt: '2026-09-03T11:30:00Z',
  },
  {
    id: 'shp_woodco',
    name: 'Wood & Co. Custom Joinery',
    cluster: 'Nerul Industrial Enclave',
    address: 'Unit 5, Nerul MIDC Spine, Navi Mumbai, MH 400706',
    phone: '+91 22 2770 9988',
    email: 'desk@woodandco.in',
    activeDeliveriesCount: 2,
    totalMonthlySpend: 13000,
    createdAt: '2026-09-05T14:00:00Z',
  },
];

export const INITIAL_VEHICLES: Vehicle[] = [
  {
    id: 'veh_001',
    code: 'FR-001',
    vehicleType: '14_FT_CONTAINER',
    registrationNumber: 'MH-43-AK-2901',
    capacityUnitsMax: 8,
    dailyOperatingCost: 3200,
    driverId: 'drv_sanjay',
    driverName: 'Sanjay Yadav',
    status: 'ACTIVE',
    currentRouteId: 'rt_101',
  },
  {
    id: 'veh_002',
    code: 'FR-002',
    vehicleType: '14_FT_CONTAINER',
    registrationNumber: 'MH-43-AK-5820',
    capacityUnitsMax: 8,
    dailyOperatingCost: 3200,
    driverId: 'drv_ramesh',
    driverName: 'Ramesh Gaikwad',
    status: 'ACTIVE',
    currentRouteId: 'rt_102',
  },
  {
    id: 'veh_003',
    code: 'FR-003',
    vehicleType: '14_FT_CONTAINER',
    registrationNumber: 'MH-43-BF-1092',
    capacityUnitsMax: 8,
    dailyOperatingCost: 3200,
    status: 'ACTIVE',
  },
];

export const INITIAL_DRIVERS: Driver[] = [
  {
    id: 'drv_sanjay',
    name: 'Sanjay Yadav',
    phone: '+91 98200 44004',
    licenseNumber: 'MH43-2018-009182',
    assignedVehicleId: 'veh_001',
    assignedVehicleCode: 'FR-001',
    status: 'IN_TRANSIT',
    activeRouteId: 'rt_101',
    deliveriesCompletedCount: 218,
    rating: 4.95,
  },
  {
    id: 'drv_ramesh',
    name: 'Ramesh Gaikwad',
    phone: '+91 98200 77112',
    licenseNumber: 'MH43-2019-008271',
    assignedVehicleId: 'veh_002',
    assignedVehicleCode: 'FR-002',
    status: 'ON_DUTY',
    activeRouteId: 'rt_102',
    deliveriesCompletedCount: 184,
    rating: 4.9,
  },
  {
    id: 'drv_mahesh',
    name: 'Mahesh Shinde',
    phone: '+91 98200 88223',
    licenseNumber: 'MH43-2021-004819',
    status: 'ON_DUTY',
    deliveriesCompletedCount: 92,
    rating: 4.88,
  },
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'ord_101',
    orderNumber: 'FR-10482',
    trackingCode: 'TRK-84920',
    shopId: 'shp_royal',
    shopName: 'Royal Furniture',
    customerName: 'Rahul Sharma',
    customerPhone: '+91 98191 00291',
    destinationArea: 'Kharghar',
    destinationAddress: 'Flat 1204, Sea Breeze Tower, Sector 19, Kharghar, Navi Mumbai 410210',
    deliveryWindow: 'MORNING_9_1',
    preferredDate: '2026-10-05',
    status: 'OUT_FOR_DELIVERY',
    items: [
      { id: 'itm_1', name: '3-Seater Fabric Recliner Sofa', size: 'MEDIUM', units: 1, fragile: false, declaredValue: 38000 },
    ],
    totalCapacityUnits: 1,
    deliveryFee: 650,
    routeId: 'rt_101',
    stopSequence: 1,
    isReadyForPickup: true,
    specialInstructions: 'Ring bell twice. Service elevator available on 3rd basement.',
    createdAt: '2026-10-04T15:20:00Z',
    updatedAt: '2026-10-05T09:30:00Z',
  },
  {
    id: 'ord_102',
    orderNumber: 'FR-10483',
    trackingCode: 'TRK-84921',
    shopId: 'shp_urban',
    shopName: 'Urban Living Concepts',
    customerName: 'Meera Kulkarni',
    customerPhone: '+91 98204 11827',
    destinationArea: 'Belapur',
    destinationAddress: 'Row House 4, Palm View Estate, Sector 15, CBD Belapur 400614',
    deliveryWindow: 'MORNING_9_1',
    preferredDate: '2026-10-05',
    status: 'OUT_FOR_DELIVERY',
    items: [
      { id: 'itm_2', name: 'Solid Teakwood Dining Table + 6 Chairs', size: 'MEDIUM', units: 1, fragile: true, declaredValue: 54000 },
    ],
    totalCapacityUnits: 1,
    deliveryFee: 650,
    routeId: 'rt_101',
    stopSequence: 2,
    isReadyForPickup: true,
    specialInstructions: 'Glass tabletop wrapped with foam corners. Place in dining area.',
    createdAt: '2026-10-04T16:10:00Z',
    updatedAt: '2026-10-05T09:30:00Z',
  },
  {
    id: 'ord_103',
    orderNumber: 'FR-10484',
    trackingCode: 'TRK-84922',
    shopId: 'shp_homecraft',
    shopName: 'HomeCraft Teak Studio',
    customerName: 'Aditya Nair',
    customerPhone: '+91 98331 44910',
    destinationArea: 'Seawoods',
    destinationAddress: 'Apt 802, Grand Arch, Sector 42, Seawoods West 400706',
    deliveryWindow: 'MORNING_9_1',
    preferredDate: '2026-10-05',
    status: 'OUT_FOR_DELIVERY',
    items: [
      { id: 'itm_3', name: 'King Size Box Storage Bed', size: 'MEDIUM', units: 1, fragile: false, declaredValue: 42000 },
    ],
    totalCapacityUnits: 1,
    deliveryFee: 650,
    routeId: 'rt_101',
    stopSequence: 3,
    isReadyForPickup: true,
    specialInstructions: 'Assembly hardware in box 2.',
    createdAt: '2026-10-04T17:00:00Z',
    updatedAt: '2026-10-05T09:30:00Z',
  },
  {
    id: 'ord_104',
    orderNumber: 'FR-10485',
    trackingCode: 'TRK-84923',
    shopId: 'shp_woodco',
    shopName: 'Wood & Co. Custom Joinery',
    customerName: 'Sunita Patel',
    customerPhone: '+91 98211 77334',
    destinationArea: 'Nerul',
    destinationAddress: 'Penthouse 14, Palm Beach Heights, Nerul 400706',
    deliveryWindow: 'MORNING_9_1',
    preferredDate: '2026-10-05',
    status: 'OUT_FOR_DELIVERY',
    items: [
      { id: 'itm_4', name: '3-Door Sliding Modular Wardrobe', size: 'MEDIUM', units: 1, fragile: true, declaredValue: 68000 },
    ],
    totalCapacityUnits: 1,
    deliveryFee: 650,
    routeId: 'rt_101',
    stopSequence: 4,
    isReadyForPickup: true,
    specialInstructions: 'Master bedroom on 14th floor. Large freight lift booked.',
    createdAt: '2026-10-04T17:45:00Z',
    updatedAt: '2026-10-05T09:30:00Z',
  },
  {
    id: 'ord_105',
    orderNumber: 'FR-10486',
    trackingCode: 'TRK-84924',
    shopId: 'shp_royal',
    shopName: 'Royal Furniture',
    customerName: 'Anil Desai',
    customerPhone: '+91 98201 88472',
    destinationArea: 'Kharghar',
    destinationAddress: 'B-403, Valley View, Sector 20, Kharghar 410210',
    deliveryWindow: 'MORNING_9_1',
    preferredDate: '2026-10-05',
    status: 'OUT_FOR_DELIVERY',
    items: [
      { id: 'itm_5', name: 'Sheesham Coffee Table + 2 Stools', size: 'MEDIUM', units: 1, fragile: false, declaredValue: 18000 },
    ],
    totalCapacityUnits: 1,
    deliveryFee: 650,
    routeId: 'rt_101',
    stopSequence: 5,
    isReadyForPickup: true,
    createdAt: '2026-10-04T18:15:00Z',
    updatedAt: '2026-10-05T09:30:00Z',
  },
  {
    id: 'ord_106',
    orderNumber: 'FR-10487',
    trackingCode: 'TRK-84925',
    shopId: 'shp_urban',
    shopName: 'Urban Living Concepts',
    customerName: 'Rohan Joshi',
    customerPhone: '+91 98330 99481',
    destinationArea: 'Belapur',
    destinationAddress: 'Wing C, Horizon Enclave, Sector 11, CBD Belapur 400614',
    deliveryWindow: 'MORNING_9_1',
    preferredDate: '2026-10-05',
    status: 'OUT_FOR_DELIVERY',
    items: [
      { id: 'itm_6', name: 'Ergonomic Executive Desk + Credenza', size: 'MEDIUM', units: 1, fragile: false, declaredValue: 34000 },
    ],
    totalCapacityUnits: 1,
    deliveryFee: 650,
    routeId: 'rt_101',
    stopSequence: 6,
    isReadyForPickup: true,
    createdAt: '2026-10-04T18:40:00Z',
    updatedAt: '2026-10-05T09:30:00Z',
  },
  {
    id: 'ord_107',
    orderNumber: 'FR-10488',
    trackingCode: 'TRK-84926',
    shopId: 'shp_homecraft',
    shopName: 'HomeCraft Teak Studio',
    customerName: 'Sneha Rao',
    customerPhone: '+91 98199 44810',
    destinationArea: 'Seawoods',
    destinationAddress: 'Villa 18, Gulmohar Woods, Sector 48, Seawoods 400706',
    deliveryWindow: 'MORNING_9_1',
    preferredDate: '2026-10-05',
    status: 'OUT_FOR_DELIVERY',
    items: [
      { id: 'itm_7', name: 'Teak Bookcase with Glass Shutters', size: 'MEDIUM', units: 1, fragile: true, declaredValue: 29000 },
    ],
    totalCapacityUnits: 1,
    deliveryFee: 650,
    routeId: 'rt_101',
    stopSequence: 7,
    isReadyForPickup: true,
    createdAt: '2026-10-04T19:00:00Z',
    updatedAt: '2026-10-05T09:30:00Z',
  },
  {
    id: 'ord_108',
    orderNumber: 'FR-10489',
    trackingCode: 'TRK-84927',
    shopId: 'shp_woodco',
    shopName: 'Wood & Co. Custom Joinery',
    customerName: 'Deepak Varma',
    customerPhone: '+91 98200 66291',
    destinationArea: 'Nerul',
    destinationAddress: 'Flat 502, Sagar View, Sector 28, Nerul West 400706',
    deliveryWindow: 'MORNING_9_1',
    preferredDate: '2026-10-05',
    status: 'OUT_FOR_DELIVERY',
    items: [
      { id: 'itm_8', name: 'Leatherette Accent Lounge Chair', size: 'MEDIUM', units: 1, fragile: false, declaredValue: 22000 },
    ],
    totalCapacityUnits: 1,
    deliveryFee: 650,
    routeId: 'rt_101',
    stopSequence: 8,
    isReadyForPickup: true,
    createdAt: '2026-10-04T19:30:00Z',
    updatedAt: '2026-10-05T09:30:00Z',
  },
  // Order Pool: Waiting to be consolidated into afternoon run
  {
    id: 'ord_201',
    orderNumber: 'FR-10490',
    trackingCode: 'TRK-84928',
    shopId: 'shp_royal',
    shopName: 'Royal Furniture',
    customerName: 'Pooja Bhatt',
    customerPhone: '+91 98212 99011',
    destinationArea: 'Kharghar',
    destinationAddress: 'Block D-202, Hyde Park, Sector 35G, Kharghar 410210',
    deliveryWindow: 'AFTERNOON_2_6',
    preferredDate: '2026-10-05',
    status: 'POOLED',
    items: [
      { id: 'itm_9', name: 'L-Shaped Sectional Sofa', size: 'MEDIUM', units: 1, fragile: false, declaredValue: 48000 },
    ],
    totalCapacityUnits: 1,
    deliveryFee: 650,
    isReadyForPickup: true,
    createdAt: '2026-10-05T07:30:00Z',
    updatedAt: '2026-10-05T08:15:00Z',
  },
  {
    id: 'ord_202',
    orderNumber: 'FR-10491',
    trackingCode: 'TRK-84929',
    shopId: 'shp_urban',
    shopName: 'Urban Living Concepts',
    customerName: 'Gaurav Sawant',
    customerPhone: '+91 98334 11200',
    destinationArea: 'Belapur',
    destinationAddress: 'Flat 701, Green Heights, Sector 8B, CBD Belapur 400614',
    deliveryWindow: 'AFTERNOON_2_6',
    preferredDate: '2026-10-05',
    status: 'POOLED',
    items: [
      { id: 'itm_10', name: 'Queen Bed with Hydraulic Storage', size: 'MEDIUM', units: 1, fragile: false, declaredValue: 36000 },
    ],
    totalCapacityUnits: 1,
    deliveryFee: 650,
    isReadyForPickup: true,
    createdAt: '2026-10-05T07:50:00Z',
    updatedAt: '2026-10-05T08:20:00Z',
  },
  {
    id: 'ord_203',
    orderNumber: 'FR-10492',
    trackingCode: 'TRK-84930',
    shopId: 'shp_homecraft',
    shopName: 'HomeCraft Teak Studio',
    customerName: 'Kavita Chawla',
    customerPhone: '+91 98208 44719',
    destinationArea: 'Seawoods',
    destinationAddress: 'Row House 12, Seawoods Estate NRI Complex 400706',
    deliveryWindow: 'AFTERNOON_2_6',
    preferredDate: '2026-10-05',
    status: 'POOLED',
    items: [
      { id: 'itm_11', name: '6-Seater Solid Marble Dining Table', size: 'MEDIUM', units: 1, fragile: true, declaredValue: 62000 },
    ],
    totalCapacityUnits: 1,
    deliveryFee: 650,
    isReadyForPickup: true,
    createdAt: '2026-10-05T08:10:00Z',
    updatedAt: '2026-10-05T08:30:00Z',
  },
  {
    id: 'ord_204',
    orderNumber: 'FR-10493',
    trackingCode: 'TRK-84931',
    shopId: 'shp_woodco',
    shopName: 'Wood & Co. Custom Joinery',
    customerName: 'Nikhil Rane',
    customerPhone: '+91 98190 33819',
    destinationArea: 'Nerul',
    destinationAddress: 'Tower 3, Greenspan Apartments, Sector 20, Nerul 400706',
    deliveryWindow: 'AFTERNOON_2_6',
    preferredDate: '2026-10-05',
    status: 'READY_FOR_POOL',
    items: [
      { id: 'itm_12', name: 'Wall Entertainment Console', size: 'MEDIUM', units: 1, fragile: true, declaredValue: 27000 },
    ],
    totalCapacityUnits: 1,
    deliveryFee: 650,
    isReadyForPickup: true,
    createdAt: '2026-10-05T08:30:00Z',
    updatedAt: '2026-10-05T08:45:00Z',
  },
  {
    id: 'ord_205',
    orderNumber: 'FR-10494',
    trackingCode: 'TRK-84932',
    shopId: 'shp_royal',
    shopName: 'Royal Furniture',
    customerName: 'Varun Grover',
    customerPhone: '+91 98205 77190',
    destinationArea: 'Kharghar',
    destinationAddress: 'Apt 1102, Regency Park, Sector 21, Kharghar 410210',
    deliveryWindow: 'AFTERNOON_2_6',
    preferredDate: '2026-10-05',
    status: 'READY_FOR_POOL',
    items: [
      { id: 'itm_13', name: 'Study Table + Ergonomic Office Chair', size: 'MEDIUM', units: 1, fragile: false, declaredValue: 21000 },
    ],
    totalCapacityUnits: 1,
    deliveryFee: 650,
    isReadyForPickup: true,
    createdAt: '2026-10-05T08:50:00Z',
    updatedAt: '2026-10-05T09:00:00Z',
  },
  {
    id: 'ord_206',
    orderNumber: 'FR-10495',
    trackingCode: 'TRK-84933',
    shopId: 'shp_urban',
    shopName: 'Urban Living Concepts',
    customerName: 'Shalini Nambiar',
    customerPhone: '+91 98339 00192',
    destinationArea: 'Belapur',
    destinationAddress: 'Sector 19, Sea Queen Valley, CBD Belapur 400614',
    deliveryWindow: 'AFTERNOON_2_6',
    preferredDate: '2026-10-05',
    status: 'READY_FOR_POOL',
    items: [
      { id: 'itm_14', name: 'Solid Wood Shoe Rack + Entry Bench', size: 'MEDIUM', units: 1, fragile: false, declaredValue: 16000 },
    ],
    totalCapacityUnits: 1,
    deliveryFee: 650,
    isReadyForPickup: true,
    createdAt: '2026-10-05T09:10:00Z',
    updatedAt: '2026-10-05T09:15:00Z',
  },
  // Recently Delivered Orders with PODs
  {
    id: 'ord_completed_1',
    orderNumber: 'FR-10475',
    trackingCode: 'TRK-84910',
    shopId: 'shp_royal',
    shopName: 'Royal Furniture',
    customerName: 'Tariq Merchant',
    customerPhone: '+91 98200 44919',
    destinationArea: 'Vashi',
    destinationAddress: 'Sector 14, Palm View Apartments, Vashi 400703',
    deliveryWindow: 'MORNING_9_1',
    preferredDate: '2026-10-04',
    status: 'DELIVERED',
    items: [
      { id: 'itm_comp_1', name: '4-Seater Fabric Sofa', size: 'MEDIUM', units: 1, fragile: false, declaredValue: 32000 },
    ],
    totalCapacityUnits: 1,
    deliveryFee: 650,
    isReadyForPickup: true,
    createdAt: '2026-10-03T14:00:00Z',
    updatedAt: '2026-10-04T12:15:00Z',
  },
  {
    id: 'ord_completed_2',
    orderNumber: 'FR-10476',
    trackingCode: 'TRK-84911',
    shopId: 'shp_homecraft',
    shopName: 'HomeCraft Teak Studio',
    customerName: 'Ritu Sen',
    customerPhone: '+91 98199 88120',
    destinationArea: 'Kharghar',
    destinationAddress: 'Sector 12, Jalvayu Vihar, Kharghar 410210',
    deliveryWindow: 'AFTERNOON_2_6',
    preferredDate: '2026-10-04',
    status: 'DELIVERED',
    items: [
      { id: 'itm_comp_2', name: 'Solid Teak Bed Frame', size: 'MEDIUM', units: 1, fragile: false, declaredValue: 39000 },
    ],
    totalCapacityUnits: 1,
    deliveryFee: 650,
    isReadyForPickup: true,
    createdAt: '2026-10-03T16:00:00Z',
    updatedAt: '2026-10-04T16:40:00Z',
  },
];

export const INITIAL_ROUTES: Route[] = [
  {
    id: 'rt_101',
    routeCode: 'FR-R101',
    corridorName: 'Sion-Panvel Highway Spine (Morning Run)',
    date: '2026-10-05',
    departureWindow: 'MORNING_9_1',
    vehicleId: 'veh_001',
    vehicleCode: 'FR-001',
    driverId: 'drv_sanjay',
    driverName: 'Sanjay Yadav',
    ordersCount: 8,
    capacityUnitsLoaded: 8,
    utilizationPercentage: 100,
    fixedVehicleCost: 3200,
    costPerOrder: 400,
    totalMerchantRevenue: 5200, // 8 * ₹650
    netContribution: 2000, // ₹5,200 - ₹3,200
    status: 'IN_PROGRESS',
    stops: [
      {
        id: 'stp_1',
        sequence: 1,
        orderId: 'ord_101',
        orderNumber: 'FR-10482',
        shopName: 'Royal Furniture',
        customerName: 'Rahul Sharma',
        destinationArea: 'Kharghar',
        destinationAddress: 'Flat 1204, Sea Breeze Tower, Sector 19',
        estimatedArrival: '10:15 AM',
        itemSummary: '3-Seater Recliner Sofa',
        status: 'DELIVERED',
      },
      {
        id: 'stp_2',
        sequence: 2,
        orderId: 'ord_102',
        orderNumber: 'FR-10483',
        shopName: 'Urban Living Concepts',
        customerName: 'Meera Kulkarni',
        destinationArea: 'Belapur',
        destinationAddress: 'Row House 4, Palm View Estate, Sector 15',
        estimatedArrival: '11:00 AM',
        itemSummary: 'Teak Dining Table + 6 Chairs',
        status: 'ARRIVED',
      },
      {
        id: 'stp_3',
        sequence: 3,
        orderId: 'ord_103',
        orderNumber: 'FR-10484',
        shopName: 'HomeCraft Teak Studio',
        customerName: 'Aditya Nair',
        destinationArea: 'Seawoods',
        destinationAddress: 'Apt 802, Grand Arch, Sector 42',
        estimatedArrival: '11:45 AM',
        itemSummary: 'King Size Box Bed',
        status: 'PENDING',
      },
      {
        id: 'stp_4',
        sequence: 4,
        orderId: 'ord_104',
        orderNumber: 'FR-10485',
        shopName: 'Wood & Co.',
        customerName: 'Sunita Patel',
        destinationArea: 'Nerul',
        destinationAddress: 'Penthouse 14, Palm Beach Heights',
        estimatedArrival: '12:30 PM',
        itemSummary: '3-Door Sliding Wardrobe',
        status: 'PENDING',
      },
    ],
    createdAt: '2026-10-04T20:00:00Z',
  },
  {
    id: 'rt_102',
    routeCode: 'FR-R102',
    corridorName: 'Old Mumbai-Pune Spine (Afternoon Run)',
    date: '2026-10-05',
    departureWindow: 'AFTERNOON_2_6',
    vehicleId: 'veh_002',
    vehicleCode: 'FR-002',
    driverId: 'drv_ramesh',
    driverName: 'Ramesh Gaikwad',
    ordersCount: 6,
    capacityUnitsLoaded: 6,
    utilizationPercentage: 75,
    fixedVehicleCost: 3200,
    costPerOrder: 533.33,
    totalMerchantRevenue: 3900, // 6 * ₹650
    netContribution: 700,
    status: 'READY',
    stops: [],
    createdAt: '2026-10-05T08:30:00Z',
  },
];

export const INITIAL_PODS: ProofOfDelivery[] = [
  {
    id: 'pod_001',
    orderId: 'ord_completed_1',
    orderNumber: 'FR-10475',
    recipientName: 'Tariq Merchant',
    recipientSignatureUrl: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="40"><path d="M10 20 Q 30 5, 50 20 T 90 20" fill="none" stroke="black" stroke-width="2"/></svg>',
    photoEvidenceUrl: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=600&q=80',
    itemConditionNotes: 'Placed in living room. Packaging removed and cartoned away by movers. Zero scratches.',
    deliveredAt: '2026-10-04T12:14:22Z',
    verifiedByDriverId: 'drv_sanjay',
    verifiedByDriverName: 'Sanjay Yadav',
  },
  {
    id: 'pod_002',
    orderId: 'ord_completed_2',
    orderNumber: 'FR-10476',
    recipientName: 'Ritu Sen',
    recipientSignatureUrl: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="40"><path d="M10 25 Q 40 10, 60 25 T 90 20" fill="none" stroke="black" stroke-width="2"/></svg>',
    photoEvidenceUrl: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=600&q=80',
    itemConditionNotes: 'Solid Teak Bed assembled in master bedroom. Customer checked hydraulic lift operation.',
    deliveredAt: '2026-10-04T16:38:10Z',
    verifiedByDriverId: 'drv_ramesh',
    verifiedByDriverName: 'Ramesh Gaikwad',
  },
];

export const INITIAL_INVOICES: Invoice[] = [
  {
    id: 'inv_001',
    invoiceNumber: 'INV-2026-081',
    shopId: 'shp_royal',
    shopName: 'Royal Furniture',
    billingMonth: 'September 2026',
    deliveriesCount: 38,
    ratePerDelivery: 650,
    subtotal: 24700,
    tax: 4446,
    totalAmount: 29146,
    status: 'PAID',
    dueDate: '2026-10-10',
    paidAt: '2026-10-03T11:00:00Z',
  },
  {
    id: 'inv_002',
    invoiceNumber: 'INV-2026-082',
    shopId: 'shp_urban',
    shopName: 'Urban Living Concepts',
    billingMonth: 'September 2026',
    deliveriesCount: 30,
    ratePerDelivery: 650,
    subtotal: 19500,
    tax: 3510,
    totalAmount: 23010,
    status: 'ISSUED',
    dueDate: '2026-10-12',
  },
];

export const INITIAL_NOTIFICATIONS: Notification[] = [
  {
    id: 'notif_1',
    title: 'Corridor FR-R101 Dispatched',
    message: 'Vehicle FR-001 has departed Turbhe Hub with 8 orders. Driver Sanjay Yadav is en route to Kharghar.',
    category: 'ROUTE',
    isRead: false,
    timestamp: '2026-10-05T09:35:00Z',
  },
  {
    id: 'notif_2',
    title: 'Order Pool Density Reached',
    message: '6 compatible orders ready for Afternoon corridor. 2 more slots available for 100% capacity.',
    category: 'ORDER',
    isRead: false,
    timestamp: '2026-10-05T09:15:00Z',
  },
  {
    id: 'notif_3',
    title: 'POD Completed for FR-10482',
    message: 'Rahul Sharma (Kharghar) has signed for 3-Seater Recliner. Photo proof verified.',
    category: 'POD',
    isRead: true,
    timestamp: '2026-10-05T10:18:00Z',
  },
];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'aud_1',
    userId: 'usr_ops_1',
    userName: 'Priya Deshmukh',
    action: 'ROUTE_DISPATCHED',
    entity: 'Route',
    entityId: 'rt_101',
    timestamp: '2026-10-05T09:30:00Z',
    metadata: { ordersCount: 8, vehicleCode: 'FR-001', driverName: 'Sanjay Yadav' },
  },
  {
    id: 'aud_2',
    userId: 'usr_shop_1',
    userName: 'Rajesh Sharma',
    action: 'ORDER_CREATED',
    entity: 'Order',
    entityId: 'ord_201',
    timestamp: '2026-10-05T07:30:00Z',
    metadata: { shopName: 'Royal Furniture', customer: 'Pooja Bhatt', destination: 'Kharghar' },
  },
];

/**
 * In-Memory & LocalStorage Synchronized Relational Store
 */
class FurniRouteStore {
  private state: DatabaseState;

  constructor() {
    this.state = {
      users: [...INITIAL_USERS],
      shops: [...INITIAL_SHOPS],
      orders: [...INITIAL_ORDERS],
      vehicles: [...INITIAL_VEHICLES],
      drivers: [...INITIAL_DRIVERS],
      routes: [...INITIAL_ROUTES],
      pods: [...INITIAL_PODS],
      invoices: [...INITIAL_INVOICES],
      notifications: [...INITIAL_NOTIFICATIONS],
      auditLogs: [...INITIAL_AUDIT_LOGS],
    };
    this.loadFromStorage();
  }

  private loadFromStorage() {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('furniroute_db_state');
        if (stored) {
          const parsed = JSON.parse(stored);
          this.state = { ...this.state, ...parsed };
        }
      } catch (e) {
        console.warn('Error loading FurniRoute store from localStorage:', e);
      }
    }
  }

  private saveToStorage() {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('furniroute_db_state', JSON.stringify(this.state));
      } catch (e) {
        console.warn('Error saving FurniRoute store to localStorage:', e);
      }
    }
  }

  // --- Users & Auth ---
  getUsers(): User[] {
    return this.state.users;
  }

  getUserByEmail(email: string): User | undefined {
    return this.state.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  }

  getUserById(id: string): User | undefined {
    return this.state.users.find((u) => u.id === id);
  }

  // --- Shops ---
  getShops(): Shop[] {
    return this.state.shops;
  }

  getShopById(id: string): Shop | undefined {
    return this.state.shops.find((s) => s.id === id);
  }

  // --- Orders ---
  getOrders(filters?: { shopId?: string; status?: string; destination?: string }): Order[] {
    let res = [...this.state.orders];
    if (filters?.shopId) {
      res = res.filter((o) => o.shopId === filters.shopId);
    }
    if (filters?.status && filters.status !== 'ALL') {
      res = res.filter((o) => o.status === filters.status);
    }
    if (filters?.destination && filters.destination !== 'ALL') {
      res = res.filter((o) => o.destinationArea.toLowerCase() === filters.destination.toLowerCase());
    }
    return res;
  }

  getOrderById(id: string): Order | undefined {
    return this.state.orders.find((o) => o.id === id);
  }

  getOrderByTrackingCode(code: string): Order | undefined {
    return this.state.orders.find(
      (o) => o.trackingCode.toLowerCase() === code.toLowerCase() || o.orderNumber.toLowerCase() === code.toLowerCase()
    );
  }

  createOrder(orderData: Omit<Order, 'id' | 'orderNumber' | 'trackingCode' | 'createdAt' | 'updatedAt'>, user?: User): Order {
    const id = `ord_${Date.now()}`;
    const orderNumber = `FR-${Math.floor(10000 + Math.random() * 90000)}`;
    const trackingCode = `TRK-${Math.floor(10000 + Math.random() * 90000)}`;
    const now = new Date().toISOString();

    const newOrder: Order = {
      ...orderData,
      id,
      orderNumber,
      trackingCode,
      createdAt: now,
      updatedAt: now,
    };

    this.state.orders.unshift(newOrder);

    // Update shop stats
    const shop = this.state.shops.find((s) => s.id === orderData.shopId);
    if (shop) {
      shop.activeDeliveriesCount += 1;
      shop.totalMonthlySpend += newOrder.deliveryFee;
    }

    // Add Audit Log
    this.addAuditLog(user?.id || 'system', user?.name || 'System', 'ORDER_CREATED', 'Order', id, {
      orderNumber,
      shop: newOrder.shopName,
      destination: newOrder.destinationArea,
    });

    // Add Notification
    this.addNotification(
      `New Order Booked: ${orderNumber}`,
      `${newOrder.shopName} submitted delivery for ${newOrder.customerName} (${newOrder.destinationArea}).`,
      'ORDER',
      'OPERATIONS',
      newOrder.shopId
    );

    this.saveToStorage();
    return newOrder;
  }

  updateOrderStatus(orderId: string, status: Order['status'], user?: User): Order | undefined {
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!order) return undefined;

    order.status = status;
    order.updatedAt = new Date().toISOString();

    this.addAuditLog(user?.id || 'system', user?.name || 'System', `STATUS_CHANGED_${status}`, 'Order', orderId, {
      orderNumber: order.orderNumber,
      newStatus: status,
    });

    this.saveToStorage();
    return order;
  }

  // --- Vehicles & Drivers ---
  getVehicles(): Vehicle[] {
    return this.state.vehicles;
  }

  getDrivers(): Driver[] {
    return this.state.drivers;
  }

  // --- Routes & Consolidation Engine ---
  getRoutes(): Route[] {
    return this.state.routes;
  }

  getRouteById(id: string): Route | undefined {
    return this.state.routes.find((r) => r.id === id);
  }

  consolidateAndCreateRoute(
    orderIds: string[],
    vehicleId: string,
    driverId: string,
    corridorName: string,
    window: Route['departureWindow'],
    user?: User
  ): Route {
    const orders = this.state.orders.filter((o) => orderIds.includes(o.id));
    if (orders.length === 0) throw new Error('No orders selected for consolidation.');
    if (orders.length > 8) throw new Error('Cannot consolidate more than 8 orders onto one 14-ft vehicle.');

    const vehicle = this.state.vehicles.find((v) => v.id === vehicleId) || this.state.vehicles[0];
    const driver = this.state.drivers.find((d) => d.id === driverId) || this.state.drivers[0];

    const routeId = `rt_${Date.now()}`;
    const routeCode = `FR-R${Math.floor(100 + Math.random() * 900)}`;
    const now = new Date().toISOString();

    const ordersCount = orders.length;
    const fixedVehicleCost = 3200;
    const costPerOrder = fixedVehicleCost / ordersCount;
    const totalMerchantRevenue = ordersCount * 650;
    const netContribution = totalMerchantRevenue - fixedVehicleCost;
    const utilizationPercentage = Math.round((ordersCount / 8) * 100);

    const stops = orders.map((o, idx) => ({
      id: `stp_${routeId}_${idx + 1}`,
      sequence: idx + 1,
      orderId: o.id,
      orderNumber: o.orderNumber,
      shopName: o.shopName,
      customerName: o.customerName,
      destinationArea: o.destinationArea,
      destinationAddress: o.destinationAddress,
      estimatedArrival: `${10 + idx}:${idx % 2 === 0 ? '15' : '45'} AM`,
      itemSummary: o.items.map((i) => i.name).join(', '),
      status: 'PENDING' as const,
    }));

    const newRoute: Route = {
      id: routeId,
      routeCode,
      corridorName,
      date: '2026-10-05',
      departureWindow: window,
      vehicleId: vehicle.id,
      vehicleCode: vehicle.code,
      driverId: driver.id,
      driverName: driver.name,
      ordersCount,
      capacityUnitsLoaded: ordersCount,
      utilizationPercentage,
      fixedVehicleCost,
      costPerOrder,
      totalMerchantRevenue,
      netContribution,
      status: 'READY',
      stops,
      createdAt: now,
    };

    this.state.routes.unshift(newRoute);

    // Update orders to ROUTE_ASSIGNED
    orders.forEach((o, idx) => {
      o.status = 'ROUTE_ASSIGNED';
      o.routeId = routeId;
      o.stopSequence = idx + 1;
      o.updatedAt = now;
    });

    // Update vehicle & driver
    vehicle.currentRouteId = routeId;
    driver.activeRouteId = routeId;
    driver.status = 'IN_TRANSIT';

    this.addAuditLog(user?.id || 'system', user?.name || 'System', 'ROUTE_CREATED', 'Route', routeId, {
      routeCode,
      ordersCount,
      utilization: `${utilizationPercentage}%`,
      vehicle: vehicle.code,
      driver: driver.name,
    });

    this.addNotification(
      `Route ${routeCode} Assembled (${utilizationPercentage}% Utilized)`,
      `${ordersCount} orders consolidated for ${corridorName}. Assigned to ${vehicle.code} (${driver.name}).`,
      'ROUTE',
      'OPERATIONS'
    );

    this.saveToStorage();
    return newRoute;
  }

  // --- Proof of Delivery ---
  submitProofOfDelivery(podData: Omit<ProofOfDelivery, 'id' | 'deliveredAt'>, user?: User): ProofOfDelivery {
    const id = `pod_${Date.now()}`;
    const now = new Date().toISOString();

    const newPod: ProofOfDelivery = {
      ...podData,
      id,
      deliveredAt: now,
    };

    this.state.pods.unshift(newPod);

    // Update Order to DELIVERED
    const order = this.state.orders.find((o) => o.id === podData.orderId);
    if (order) {
      order.status = 'DELIVERED';
      order.updatedAt = now;
    }

    // Update route stop if found
    this.state.routes.forEach((r) => {
      const stop = r.stops.find((s) => s.orderId === podData.orderId);
      if (stop) {
        stop.status = 'DELIVERED';
        stop.actualArrival = now;
      }
    });

    this.addAuditLog(user?.id || podData.verifiedByDriverId, user?.name || podData.verifiedByDriverName, 'POD_SUBMITTED', 'ProofOfDelivery', id, {
      orderNumber: podData.orderNumber,
      recipient: podData.recipientName,
    });

    this.addNotification(
      `Delivered: Order ${podData.orderNumber}`,
      `Customer ${podData.recipientName} signed. Unboxing photo verified with zero damage.`,
      'POD',
      'SHOP_ADMIN',
      order?.shopId
    );

    this.saveToStorage();
    return newPod;
  }

  getPods(): ProofOfDelivery[] {
    return this.state.pods;
  }

  getPodByOrderId(orderId: string): ProofOfDelivery | undefined {
    return this.state.pods.find((p) => p.orderId === orderId);
  }

  // --- Finance & Invoices ---
  getInvoices(shopId?: string): Invoice[] {
    if (shopId) {
      return this.state.invoices.filter((i) => i.shopId === shopId);
    }
    return this.state.invoices;
  }

  // --- Notifications & Audit ---
  getNotifications(role?: string, shopId?: string): Notification[] {
    let res = [...this.state.notifications];
    if (role) {
      res = res.filter((n) => !n.targetRole || n.targetRole === role);
    }
    if (shopId) {
      res = res.filter((n) => !n.targetShopId || n.targetShopId === shopId);
    }
    return res;
  }

  addNotification(
    title: string,
    message: string,
    category: Notification['category'],
    targetRole?: Notification['targetRole'],
    targetShopId?: string
  ) {
    const notif: Notification = {
      id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      title,
      message,
      category,
      targetRole,
      targetShopId,
      isRead: false,
      timestamp: new Date().toISOString(),
    };
    this.state.notifications.unshift(notif);
    this.saveToStorage();
  }

  getAuditLogs(): AuditLog[] {
    return this.state.auditLogs;
  }

  addAuditLog(userId: string, userName: string, action: string, entity: string, entityId: string, metadata?: Record<string, any>) {
    const log: AuditLog = {
      id: `aud_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      userId,
      userName,
      action,
      entity,
      entityId,
      timestamp: new Date().toISOString(),
      metadata,
    };
    this.state.auditLogs.unshift(log);
    this.saveToStorage();
  }

  // Reset database state to clean initial seed
  resetToInitialSeed() {
    this.state = {
      users: [...INITIAL_USERS],
      shops: [...INITIAL_SHOPS],
      orders: [...INITIAL_ORDERS],
      vehicles: [...INITIAL_VEHICLES],
      drivers: [...INITIAL_DRIVERS],
      routes: [...INITIAL_ROUTES],
      pods: [...INITIAL_PODS],
      invoices: [...INITIAL_INVOICES],
      notifications: [...INITIAL_NOTIFICATIONS],
      auditLogs: [...INITIAL_AUDIT_LOGS],
    };
    this.saveToStorage();
  }
}

// Singleton global store instance
export const db = new FurniRouteStore();
