import { useEffect, useRef, useState } from "react";

import { useQueryClient, useIsMutating } from "@tanstack/react-query";

import { API_URL } from "../api/axios";

import { BOARD_KEY, MUTATION_KEY } from "./useTask";

export const useSSE = () => {
  const queryClient = useQueryClient();

  const [isConnected, setIsConnected] = useState(false);

  const pendingRefresh = useRef(false);
  const hasConnectedOnce = useRef(false);
  const wasDisconnected = useRef(false);

  const pendingMutations = useIsMutating({
    mutationKey: MUTATION_KEY,
  });

  useEffect(() => {
    let eventSource: EventSource | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let reconnectDelay = 1000;
    let isDisposed = false;

    const refreshBoard = () => {
      const activeMutations = queryClient.isMutating({
        mutationKey: MUTATION_KEY,
      });

      // Protect pending optimistic updates
      if (activeMutations > 0) {
        pendingRefresh.current = true;
        return;
      }

      queryClient.invalidateQueries({
        queryKey: BOARD_KEY,
      });
    };

    const handleConnected = () => {
      setIsConnected(true);
      reconnectDelay = 1000;

      // Refetch board on reconnection (or subsequent connects) to sync missed updates
      if (hasConnectedOnce.current && wasDisconnected.current) {
        refreshBoard();
      }

      hasConnectedOnce.current = true;
      wasDisconnected.current = false;
    };

    const connect = () => {
      if (isDisposed) return;

      eventSource = new EventSource(`${API_URL}/events`);

      eventSource.onopen = handleConnected;
      eventSource.addEventListener("connected", handleConnected);
      eventSource.addEventListener("task:created", refreshBoard);
      eventSource.addEventListener("board:updated", refreshBoard);
      eventSource.addEventListener("task:deleted", refreshBoard);

      eventSource.onerror = () => {
        setIsConnected(false);
        wasDisconnected.current = true;

        // If the browser permanently closed the EventSource, reconnect manually
        if (eventSource && eventSource.readyState === EventSource.CLOSED) {
          eventSource.close();
          eventSource = null;

          if (!isDisposed && reconnectTimer === null) {
            reconnectTimer = setTimeout(() => {
              reconnectTimer = null;
              reconnectDelay = Math.min(reconnectDelay * 2, 10000);
              connect();
            }, reconnectDelay);
          }
        }
      };
    };

    connect();

    // Cleanup when component unmounts
    return () => {
      isDisposed = true;
      if (reconnectTimer !== null) {
        clearTimeout(reconnectTimer);
      }
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [queryClient]);

  // Process deferred events after mutations finish
  useEffect(() => {
    if (pendingMutations === 0 && pendingRefresh.current) {
      pendingRefresh.current = false;

      queryClient.invalidateQueries({
        queryKey: BOARD_KEY,
      });
    }
  }, [pendingMutations, queryClient]);

  return { isConnected };
};
