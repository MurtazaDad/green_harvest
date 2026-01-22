import React, { createContext, useContext, useMemo, useState, useEffect, useRef, useCallback } from 'react';
import * as reviewService from '../services/reviewService';

const ReviewContext = createContext(null);

export const ReviewProvider = ({ children }) => {
  // Map of productId -> { rating: number, count: number, reviews: Array }
  const [store, setStore] = useState({});
  const storeRef = useRef(store);
  // Track which products are currently being fetched to prevent duplicate calls
  const fetchingProducts = useRef(new Set());

  useEffect(() => {
    storeRef.current = store;
  }, [store]);

  const refreshReviews = useCallback(async (productId) => {
    const response = await reviewService.getProductReviews(productId);
    if (response.reviews && response.summary) {
      setStore(prev => ({
        ...prev,
        [productId]: {
          rating: response.summary.averageRating,
          count: response.summary.totalReviews,
          reviews: response.reviews.map(r => {
            const farmerInfo = r.farmerId;
            const farmerName = typeof farmerInfo === 'object' && farmerInfo !== null
              ? farmerInfo.name
              : null;
            const farmerAvatar = typeof farmerInfo === 'object' && farmerInfo !== null
              ? farmerInfo.avatar
              : null;

            return {
              id: r._id || r.id,
              rating: r.rating,
              text: r.text,
              createdAt: r.createdAt,
              farmerId: farmerInfo?._id || farmerInfo || null,
              farmerName: farmerName || 'Anonymous',
              farmerAvatar: farmerAvatar || null,
            };
          }),
        },
      }));
    }
  }, []);

  const addReview = useCallback(async (productId, rating, text, orderId) => {
    try {
      const review = await reviewService.createReview({
        productId,
        rating,
        text,
        orderId
      });
      
      // Refetch reviews to get properly populated farmer info
      // This ensures we have the latest data with farmer name and avatar
      setTimeout(async () => {
        try {
          await refreshReviews(productId);
        } catch (error) {
          console.error('Error refreshing reviews after add:', error);
          // Fallback: update local store with available data
          const existing = storeRef.current[productId] || { rating: 0, count: 0, reviews: [] };
          const newCount = existing.count + 1;
          const newAvg = (existing.rating * existing.count + rating) / newCount;

          // Extract farmer info from response if available
          const farmerInfo = review.farmerId;
          const farmerName = typeof farmerInfo === 'object' && farmerInfo !== null 
            ? farmerInfo.name 
            : null;
          const farmerAvatar = typeof farmerInfo === 'object' && farmerInfo !== null 
            ? farmerInfo.avatar 
            : null;

          const newReview = {
            id: review._id || review.id,
            rating,
            text: text?.trim() || '',
            createdAt: review.createdAt || new Date().toISOString(),
            farmerId: farmerInfo?._id || farmerInfo || null,
            farmerName: farmerName || 'Anonymous',
            farmerAvatar: farmerAvatar || null,
          };

          setStore(prev => ({
            ...prev,
            [productId]: {
              rating: newAvg,
              count: newCount,
              reviews: [newReview, ...existing.reviews],
            },
          }));
        }
      }, 500);

      return review;
    } catch (error) {
      throw error;
    }
  }, [refreshReviews]);

  const updateReview = useCallback(async (reviewId, productId, rating, text) => {
    await reviewService.updateReview(reviewId, { rating, text });
    await refreshReviews(productId);
  }, [refreshReviews]);

  const deleteReview = useCallback(async (reviewId, productId) => {
    await reviewService.deleteReview(reviewId);
    await refreshReviews(productId);
  }, [refreshReviews]);

  const getProductReviews = useCallback((productId, forceFetch = false) => {
    // Return cached data immediately if available and not forcing fetch
    if (!forceFetch && storeRef.current[productId]) {
      return storeRef.current[productId];
    }
    
    // Prevent duplicate API calls for the same product
    if (!forceFetch && fetchingProducts.current.has(productId)) {
      return storeRef.current[productId] || { rating: 0, count: 0, reviews: [] };
    }
    
    // Fetch from API only if not cached or forceFetch is true
    // This is async but we return cached data immediately
    fetchingProducts.current.add(productId);
    (async () => {
      try {
        const response = await reviewService.getProductReviews(productId);
        
        if (response.reviews && response.summary) {
          setStore(prev => ({
            ...prev,
            [productId]: {
              rating: response.summary.averageRating,
              count: response.summary.totalReviews,
              reviews: response.reviews.map(r => {
                // Extract farmer info (can be populated object or just ID)
                const farmerInfo = r.farmerId;
                const farmerName = typeof farmerInfo === 'object' && farmerInfo !== null 
                  ? farmerInfo.name 
                  : null;
                const farmerAvatar = typeof farmerInfo === 'object' && farmerInfo !== null 
                  ? farmerInfo.avatar 
                  : null;

                return {
                  id: r._id || r.id,
                  rating: r.rating,
                  text: r.text,
                  createdAt: r.createdAt,
                  farmerId: farmerInfo?._id || farmerInfo || null,
                  farmerName: farmerName || 'Anonymous',
                  farmerAvatar: farmerAvatar || null,
                };
              }),
            },
          }));
        }
      } catch (error) {
        console.error('Error fetching reviews:', error);
        // Keep cached data if API fails
      } finally {
        fetchingProducts.current.delete(productId);
      }
    })();
    
    // Return cached data immediately (will be updated when API call completes)
    return storeRef.current[productId] || { rating: 0, count: 0, reviews: [] };
  }, []);

  const value = useMemo(
    () => ({
      addReview,
      updateReview,
      deleteReview,
      getProductReviews,
      store,
    }),
    [addReview, updateReview, deleteReview, getProductReviews, store],
  );

  return (
    <ReviewContext.Provider value={value}>{children}</ReviewContext.Provider>
  );
};

export const useReviews = () => {
  const ctx = useContext(ReviewContext);
  if (!ctx) throw new Error('useReviews must be used within ReviewProvider');
  return ctx;
};
