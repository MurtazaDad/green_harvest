import React, { createContext, useContext, useState, useMemo, useEffect, useCallback } from 'react';
import * as orderService from '../services/orderService';
import * as returnService from '../services/returnService';
import * as complaintService from '../services/complaintService';
import { useAuthContext } from './AuthContext';

const OrderContext = createContext(null);

export const OrderProvider = ({ children }) => {
  const { user } = useAuthContext();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);

  // Fetch orders on mount and when user changes
  const fetchOrders = useCallback(async (params = {}) => {
    try {
      setLoading(true);
      const fetchedOrders = await orderService.getOrders(params);
      setOrders(fetchedOrders || []);
    } catch (error) {
      console.error('Error fetching orders:', error);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchOrders();
    }
  }, [user, fetchOrders]);

  const createOrder = async (orderData) => {
    try {
      const newOrder = await orderService.createOrder(orderData);
      setOrders(prev => [newOrder, ...prev]);
      return newOrder;
    } catch (error) {
      throw error;
    }
  };

  const updateOrderStatus = async (orderId, status, notes) => {
    try {
      const updatedOrder = await orderService.updateOrderStatus(orderId, status, notes);
      setOrders(prev =>
        prev.map(order =>
          order._id === orderId || order.id === orderId ? updatedOrder : order
        )
      );
      return updatedOrder;
    } catch (error) {
      throw error;
    }
  };

  const getOrderById = async (orderId) => {
    try {
      const order = await orderService.getOrder(orderId);
      // Update local state if order exists
      setOrders(prev => {
        const existing = prev.find(o => (o._id || o.id) === orderId);
        if (existing) {
          return prev.map(o => (o._id || o.id) === orderId ? order : o);
        }
        return [order, ...prev];
      });
      return order;
    } catch (error) {
      // Try to find in local state
      return orders.find(order => (order._id || order.id) === orderId);
    }
  };

  const submitReturnRequest = async (orderId, returnData) => {
    try {
      const updatedOrder = await returnService.requestReturn(orderId, returnData);
      setOrders(prev =>
        prev.map(order =>
          (order._id || order.id) === orderId ? updatedOrder : order
        )
      );
      return updatedOrder;
    } catch (error) {
      throw error;
    }
  };

  const updateReturnStatus = async (orderId, returnStatus, rejectionReason) => {
    try {
      let updatedOrder;
      if (returnStatus === 'approved') {
        updatedOrder = await returnService.approveReturn(orderId, {});
      } else if (returnStatus === 'rejected') {
        updatedOrder = await returnService.rejectReturn(orderId, rejectionReason || '');
      }
      
      if (updatedOrder) {
        setOrders(prev =>
          prev.map(order =>
            (order._id || order.id) === orderId ? updatedOrder : order
          )
        );
      }
      return updatedOrder;
    } catch (error) {
      throw error;
    }
  };

  const submitComplaint = async (orderId, complaintData) => {
    try {
      const updatedOrder = await complaintService.submitComplaint(orderId, complaintData);
      setOrders(prev =>
        prev.map(order =>
          (order._id || order.id) === orderId ? updatedOrder : order
        )
      );
      return updatedOrder;
    } catch (error) {
      throw error;
    }
  };

  const resolveComplaint = async (orderId, resolution) => {
    try {
      const updatedOrder = await complaintService.resolveComplaint(orderId, resolution);
      setOrders(prev =>
        prev.map(order =>
          (order._id || order.id) === orderId ? updatedOrder : order
        )
      );
      return updatedOrder;
    } catch (error) {
      throw error;
    }
  };

  const cancelOrder = async (orderId, reason) => {
    try {
      const updatedOrder = await orderService.cancelOrder(orderId, reason);
      setOrders(prev =>
        prev.map(order =>
          (order._id || order.id) === orderId ? updatedOrder : order
        )
      );
      return updatedOrder;
    } catch (error) {
      throw error;
    }
  };

  const ordersByStatus = useMemo(() => {
    return {
      all: orders,
      pending: orders.filter(o => o.status === 'pending'),
      confirmed: orders.filter(o => o.status === 'confirmed'),
      processing: orders.filter(o => o.status === 'processing'),
      shipped: orders.filter(o => o.status === 'shipped'),
      delivered: orders.filter(o => o.status === 'delivered'),
      cancelled: orders.filter(o => o.status === 'cancelled'),
      returned: orders.filter(o => o.status === 'returned' || o.status === 'return_approved'),
      complaint: orders.filter(o => o.status === 'complaint'),
      return_requested: orders.filter(o => o.status === 'return_requested'),
      return_approved: orders.filter(o => o.status === 'return_approved'),
      return_rejected: orders.filter(o => o.status === 'return_rejected'),
    };
  }, [orders]);

  const value = useMemo(
    () => ({
      orders,
      loading,
      createOrder,
      updateOrderStatus,
      getOrderById,
      ordersByStatus,
      submitReturnRequest,
      updateReturnStatus,
      submitComplaint,
      resolveComplaint,
      cancelOrder,
      refreshOrders: fetchOrders,
    }),
    [orders, ordersByStatus, loading, fetchOrders]
  );

  return <OrderContext.Provider value={value}>{children}</OrderContext.Provider>;
};

export const useOrder = () => {
  const ctx = useContext(OrderContext);
  if (!ctx) throw new Error('useOrder must be used within OrderProvider');
  return ctx;
};
