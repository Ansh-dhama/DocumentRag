import axios from 'axios';

// Call the Spring Boot backend directly at http://localhost:8081
// CORS is enabled on the backend for all origins ('*').
const apiClient = axios.create({
  baseURL: 'http://localhost:8081',
});

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred';
    return Promise.reject(new Error(message));
  }
);

export default apiClient;
