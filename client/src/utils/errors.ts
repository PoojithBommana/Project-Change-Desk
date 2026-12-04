import axios from 'axios';

export function getErrorMessage(error: unknown) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || 'The request could not be completed';
  }
  if (error instanceof Error) return error.message;
  return 'Something went wrong';
}
