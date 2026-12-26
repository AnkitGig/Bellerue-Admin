import type { ApiResponse } from './apiTypes';
// Simulates network delay. An action returns an error message, or nothing on success.
export async function mockRequest(action: () => string | void, message: string): Promise<ApiResponse<null>> {
  await new Promise((resolve) => setTimeout(resolve, 300));
  const error = action();
  if (error) throw new Error(error);
  return { data: null, message };
}
