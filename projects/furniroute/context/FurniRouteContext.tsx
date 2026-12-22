'use client';

import React, { createContext, useContext, useState } from 'react';
import { DeliveryOrder, DeliveryRoute, Vehicle, ActiveRole, ConsolidationSuggestion } from '../lib/types';
import { INITIAL_ORDERS, INITIAL_ROUTES, INITIAL_VEHICLES, PARTICIPATING_SHOPS } from '../lib/mockData';
import { VEHICLE_CONFIG, calculateDashboardMetrics } from '../lib/calculations';
import { analyzeConsolidationCandidates, createRouteFromSuggestion } from '../lib/consolidationEngine';

interface FurniRouteContextType {
  role: ActiveRole;
  setRole: (role: ActiveRole) => void;
  activeShopId: string;
  setActiveShopId: (id: string) => void;
  orders: DeliveryOrder[];
  routes: DeliveryRoute[];
  vehicles: Vehicle[];
  shopPrice: number;
  setShopPrice: (price: number) => void;
  addOrder: (order: Omit<DeliveryOrder, 'id' | 'status' | 'sizeUnits'>) => DeliveryOrder;
  updateOrderStatus: (orderId: string, status: DeliveryOrder['status']) => void;
  attachProofOfDelivery: (
    orderId: string,
    pod: NonNullable<DeliveryOrder['proofOfDelivery']>
  ) => void;
  createNewRoute: (suggestion: ConsolidationSuggestion, vehicleId?: string) => DeliveryRoute;
  dispatchRoute: (routeId: string) => void;
  completeRoute: (routeId: string) => void;
  resetAllData: () => void;
  dashboardMetrics: ReturnType<typeof calculateDashboardMetrics>;
  activeConsolidationSuggestions: ConsolidationSuggestion[];

  isPresentationOpen: boolean;
  setIsPresentationOpen: (open: boolean) => void;
  currentSlideIndex: number;
  setCurrentSlideIndex: (index: number | ((prev: number) => number)) => void;

  isDemoModeRunning: boolean;
  demoStep: number;
  startDemoScenario: () => void;
  stopDemoScenario: () => void;
  runNextDemoStep: () => void;
}

const FurniRouteContext = createContext<FurniRouteContextType | undefined>(undefined);

export function FurniRouteProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<ActiveRole>('ops');
  const [activeShopId, setActiveShopId] = useState<string>(PARTICIPATING_SHOPS[0].id);
  const [orders, setOrders] = useState<DeliveryOrder[]>(INITIAL_ORDERS);
  const [routes, setRoutes] = useState<DeliveryRoute[]>(INITIAL_ROUTES);
  const [vehicles, setVehicles] = useState<Vehicle[]>(INITIAL_VEHICLES);
  const [shopPrice, setShopPrice] = useState<number>(VEHICLE_CONFIG.DEFAULT_SHOP_FEE);

  const [isPresentationOpen, setIsPresentationOpen] = useState(false);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);

  const [isDemoModeRunning, setIsDemoModeRunning] = useState(false);
  const [demoStep, setDemoStep] = useState(0);

  const activeConsolidationSuggestions = analyzeConsolidationCandidates(orders);
  const dashboardMetrics = calculateDashboardMetrics(orders, routes, shopPrice);

  const addOrder = (newOrderData: Omit<DeliveryOrder, 'id' | 'status' | 'sizeUnits'>): DeliveryOrder => {
    const nextNum = 260000 + orders.length + 1;
    const newId = `FR-${nextNum}`;
    const sizeUnits = newOrderData.orderSize === 'Small' ? 0.5 : newOrderData.orderSize === 'Large' ? 2 : 1;

    const createdOrder: DeliveryOrder = {
      ...newOrderData,
      id: newId,
      status: 'Ready',
      sizeUnits,
      deliveryFee: shopPrice,
    };

    setOrders((prev) => [createdOrder, ...prev]);
    return createdOrder;
  };

  const updateOrderStatus = (orderId: string, status: DeliveryOrder['status']) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id === orderId) {
          return {
            ...order,
            status,
            deliveredAt: status === 'Delivered' ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : order.deliveredAt,
          };
        }
        return order;
      })
    );
  };

  const attachProofOfDelivery = (
    orderId: string,
    pod: NonNullable<DeliveryOrder['proofOfDelivery']>
  ) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id === orderId) {
          return {
            ...order,
            status: 'Delivered',
            deliveredAt: pod.timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            proofOfDelivery: pod,
          };
        }
        return order;
      })
    );
  };

  const createNewRoute = (suggestion: ConsolidationSuggestion, vehicleId = 'FR-V002'): DeliveryRoute => {
    const newRoute = createRouteFromSuggestion(
      suggestion,
      vehicleId,
      vehicleId === 'FR-V001' ? 'Rajesh Kumar' : 'Sanjay Yadav',
      vehicleId === 'FR-V001' ? '+91 98201 44512' : '+91 98204 77102'
    );

    const consolidatedOrderIds = suggestion.recommendedOrders.map((o) => o.id);
    setOrders((prev) =>
      prev.map((order) => {
        if (consolidatedOrderIds.includes(order.id)) {
          const stopIndex = consolidatedOrderIds.indexOf(order.id) + 1;
          return {
            ...order,
            status: 'Consolidated',
            routeId: newRoute.id,
            stopSequence: stopIndex,
            allocatedCost: newRoute.costPerOrder,
          };
        }
        return order;
      })
    );

    setVehicles((prev) =>
      prev.map((v) => (v.id === vehicleId ? { ...v, status: 'Assigned' } : v))
    );

    setRoutes((prev) => [newRoute, ...prev]);
    return newRoute;
  };

  const dispatchRoute = (routeId: string) => {
    setRoutes((prev) =>
      prev.map((r) =>
        r.id === routeId
          ? { ...r, status: 'Dispatched', dispatchedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
          : r
      )
    );

    setOrders((prev) =>
      prev.map((o) => {
        if (o.routeId === routeId && o.status !== 'Delivered') {
          return { ...o, status: 'Out for Delivery' };
        }
        return o;
      })
    );
  };

  const completeRoute = (routeId: string) => {
    setRoutes((prev) =>
      prev.map((r) =>
        r.id === routeId
          ? { ...r, status: 'Completed', completedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
          : r
      )
    );

    setOrders((prev) =>
      prev.map((o) => {
        if (o.routeId === routeId && o.status !== 'Delivered') {
          return {
            ...o,
            status: 'Delivered',
            deliveredAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          };
        }
        return o;
      })
    );
  };

  const resetAllData = () => {
    setOrders(INITIAL_ORDERS);
    setRoutes(INITIAL_ROUTES);
    setVehicles(INITIAL_VEHICLES);
    setShopPrice(VEHICLE_CONFIG.DEFAULT_SHOP_FEE);
    setIsDemoModeRunning(false);
    setDemoStep(0);
  };

  const startDemoScenario = () => {
    setIsDemoModeRunning(true);
    setDemoStep(1);
    setRole('ops');
  };

  const stopDemoScenario = () => {
    setIsDemoModeRunning(false);
    setDemoStep(0);
  };

  const runNextDemoStep = () => {
    if (demoStep === 1) {
      setDemoStep(2);
    } else if (demoStep === 2) {
      const targetSuggestion = activeConsolidationSuggestions.find((s) => s.totalUnits >= 8) || activeConsolidationSuggestions[0];
      if (targetSuggestion) {
        createNewRoute(targetSuggestion, 'FR-V002');
      }
      setDemoStep(3);
    } else if (demoStep === 3) {
      const r = routes.find((rt) => rt.id !== 'FR-R101') || routes[0];
      if (r) dispatchRoute(r.id);
      setDemoStep(4);
      setRole('driver');
    } else if (demoStep === 4) {
      orders.forEach((o) => {
        if (o.status !== 'Delivered') {
          attachProofOfDelivery(o.id, {
            recipientName: o.customerName,
            notes: 'Delivered in mint condition. Customer verified receipt.',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            signatureUrl: 'demo_signature',
            photoUrl: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=600&q=80',
            receiverRating: 5,
          });
        }
      });
      routes.forEach((r) => completeRoute(r.id));
      setDemoStep(5);
      setRole('ops');
    } else if (demoStep === 5) {
      stopDemoScenario();
    }
  };

  return (
    <FurniRouteContext.Provider
      value={{
        role,
        setRole,
        activeShopId,
        setActiveShopId,
        orders,
        routes,
        vehicles,
        shopPrice,
        setShopPrice,
        addOrder,
        updateOrderStatus,
        attachProofOfDelivery,
        createNewRoute,
        dispatchRoute,
        completeRoute,
        resetAllData,
        dashboardMetrics,
        activeConsolidationSuggestions,

        isPresentationOpen,
        setIsPresentationOpen,
        currentSlideIndex,
        setCurrentSlideIndex,

        isDemoModeRunning,
        demoStep,
        startDemoScenario,
        stopDemoScenario,
        runNextDemoStep,
      }}
    >
      {children}
    </FurniRouteContext.Provider>
  );
}

export function useFurniRoute() {
  const context = useContext(FurniRouteContext);
  if (!context) {
    throw new Error('useFurniRoute must be used within a FurniRouteProvider');
  }
  return context;
}

