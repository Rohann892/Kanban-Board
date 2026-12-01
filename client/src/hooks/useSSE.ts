import { useEffect, useRef, useState } from "react";

import { useQueryClient, useIsMutating } from "@tanstack/react-query";

import { API_URL } from "../api/axios";

import { BOARD_KEY, MUTATION_KEY } from "./useTask";

export const useSSE = () => {
  const queryClient = useQueryClient();

  const [isConnected, setIsConnected] = useState(false);

  const pendingRefresh = useRef(false);

  const pendingMutations = useIsMutating({
    mutationKey: MUTATION_KEY,
  });

  useEffect(() => {
    const eventSource = new EventSource(`${API_URL}/events`);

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

    eventSource.onopen = () => {
      setIsConnected(true);

      console.log("SSE connected successfully");

      // Synchronize after connection or reconnection
      refreshBoard();
    };

    eventSource.addEventListener("task:created", refreshBoard);

    eventSource.addEventListener("board:updated", refreshBoard);

    eventSource.addEventListener("task:deleted", refreshBoard);

    eventSource.onerror = () => {
      setIsConnected(false);

      console.warn("SSE connection interrupted");
    };

    // Cleanup when component unmounts
    return () => {
      eventSource.close();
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
