import { queryOptions } from "@tanstack/react-query";
import { getWorkspace } from "./workspace.functions";

export const workspaceQueryOptions = queryOptions({
  queryKey: ["workspace"],
  queryFn: () => getWorkspace(),
  staleTime: 15_000,
});
